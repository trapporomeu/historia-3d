/**
 * Página inicial do site: o índice dos projetos, separados por submatéria.
 * Cada projeto é um site independente na própria pasta (/<submatéria>/<projeto>/);
 * esta página só aponta para eles. Os que ainda não existem aparecem apagados.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { MATERIA } from './catalogo';
import { urlIcone } from './comum/icones';
import { aoMudarPreferencias, mudarPreferencias, temaEfetivo } from './comum/preferencias';
import type { Projeto, Submateria } from './tipos-catalogo';

const PRONTOS = new Set(__PROJETOS_PRONTOS__);

/** Capa de cada projeto pronto: a imagem da peça 3D (capa.webp, .png ou .jpg na pasta dele). */
const CAPAS: Record<string, string> = {};
for (const [caminho, url] of Object.entries(
  import.meta.glob<string>('../*/*/capa.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }),
)) {
  const [, sub, projeto] = caminho.split('/').slice(-4);
  CAPAS[`${sub}/${projeto}`] = url;
}

const normalizar = (t: string): string =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function Icone({ nome }: { nome: string }) {
  return <span className="icone" aria-hidden="true" style={{ '--icone': `url("${urlIcone(nome)}")` } as CSSProperties} />;
}

function BotaoTema() {
  const escuro = useSyncExternalStore(aoMudarPreferencias, temaEfetivo) === 'escuro';
  const rotulo = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  return (
    <button type="button" className="botao-icone" title={rotulo} aria-label={rotulo} onClick={() => mudarPreferencias({ tema: escuro ? 'claro' : 'escuro' })}>
      <Icone nome={escuro ? 'sol' : 'lua'} />
    </button>
  );
}

function BotaoProjeto({ sub, projeto }: { sub: Submateria; projeto: Projeto }) {
  const chave = `${sub.slug}/${projeto.slug}`;
  const capa = CAPAS[chave];
  if (!PRONTOS.has(chave)) {
    return (
      <div className="projeto breve" aria-disabled="true">
        <span className="projeto-texto">
          <span className="projeto-selo">Em breve{projeto.medio && ' · Ensino médio'}</span>
          <span className="projeto-nome">{projeto.titulo}</span>
          <span className="projeto-linha">{projeto.descricao}</span>
        </span>
      </div>
    );
  }
  return (
    <a className="projeto" href={`./${chave}/`}>
      {capa && <img className="projeto-capa" src={capa} alt="" loading="lazy" decoding="async" />}
      <span className="projeto-texto">
        {projeto.medio && <span className="projeto-selo projeto-nivel">Ensino médio</span>}
        <span className="projeto-nome">{projeto.titulo}</span>
        <span className="projeto-linha">{projeto.descricao}</span>
      </span>
    </a>
  );
}

function Secao({ sub, projetos }: { sub: Submateria; projetos: Projeto[] }) {
  return (
    <section className="secao" id={sub.slug} aria-labelledby={`titulo-${sub.slug}`}>
      <h2 className="secao-titulo" id={`titulo-${sub.slug}`}>
        <Icone nome={`sub-${sub.slug}`} />
        {sub.nome}
      </h2>
      <ul className="projetos">
        {projetos.map((p) => (
          <li key={p.slug}>
            <BotaoProjeto sub={sub} projeto={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Mede a altura do cabeçalho preso no alto e guarda em --topo-fixo, para as
 * seções não ficarem escondidas atrás dele ao pular para uma submatéria.
 */
function useTopoFixo(): React.RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const cabecalho = ref.current;
    if (!cabecalho) return;
    const medir = (): void => {
      document.documentElement.style.setProperty('--topo-fixo', `${cabecalho.offsetHeight}px`);
    };
    const obs = new ResizeObserver(medir);
    obs.observe(cabecalho);
    addEventListener('resize', medir);
    medir();
    return () => {
      obs.disconnect();
      removeEventListener('resize', medir);
    };
  }, []);
  return ref;
}

/**
 * Marca na faixa a submatéria que está na tela: a última seção cujo topo já
 * passou da borda de baixo do cabeçalho preso (no fim da página, a última).
 * Calcula pela posição de rolagem, não por IntersectionObserver: assim já vem
 * marcada no primeiro quadro e nunca fica sem nenhuma marcada.
 */
function useSecaoAtual(ativo: boolean): string | null {
  const [atual, setAtual] = useState<string | null>(null);
  useEffect(() => {
    if (!ativo) return;
    const calcular = (): void => {
      const secoes = [...document.querySelectorAll<HTMLElement>('.secao')];
      if (!secoes.length) return;
      const topo = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topo-fixo')) || 0;
      const linha = topo + 24;
      const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      let escolhida = secoes[0];
      if (noFim) {
        // No fim da página a última está à vista; mas se a pessoa clicou numa
        // submatéria que não tem como subir até o topo, mantém a que ela clicou.
        const clicada = secoes.find((s) => `#${s.id}` === decodeURIComponent(location.hash));
        escolhida = clicada && clicada.getBoundingClientRect().top < innerHeight ? clicada : secoes[secoes.length - 1];
      }
      else for (const s of secoes) if (s.getBoundingClientRect().top <= linha) escolhida = s;
      setAtual(escolhida.id);
    };
    calcular();
    addEventListener('scroll', calcular, { passive: true });
    addEventListener('resize', calcular);
    return () => {
      removeEventListener('scroll', calcular);
      removeEventListener('resize', calcular);
    };
  }, [ativo]);
  return atual;
}

export function Indice() {
  const [busca, setBusca] = useState('');
  const termo = normalizar(busca);
  const buscando = termo.length > 0;

  const grupos = useMemo(
    () =>
      MATERIA.submaterias
        .map((sub) => ({
          sub,
          projetos: buscando
            ? sub.projetos.filter((p) => normalizar(`${p.titulo} ${p.descricao} ${sub.nome}${p.medio ? ' ensino medio' : ''}`).includes(termo))
            : sub.projetos,
        }))
        .filter((g) => g.projetos.length),
    [termo, buscando],
  );
  const cabecalho = useTopoFixo();
  const atual = useSecaoAtual(!buscando);

  // No celular a faixa rola de lado: mantém à vista a submatéria marcada.
  useEffect(() => {
    const link = document.querySelector<HTMLElement>('.faixa a[aria-current]');
    const lista = link?.closest('ul');
    if (!link || !lista) return;
    const esq = link.offsetLeft - lista.offsetLeft;
    if (esq < lista.scrollLeft || esq + link.offsetWidth > lista.scrollLeft + lista.clientWidth) {
      lista.scrollTo({ left: esq - 16, behavior: 'smooth' });
    }
  }, [atual]);

  // Quem chega por /<submatéria>/ (ou por um link com #) vai direto para a seção.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="pagina">
      <div className="cabecalho" ref={cabecalho}>
      <header className="topo limite">
        <a className="marca" href="./" aria-label={`${MATERIA.nome} 3D, início`}>
          <Icone nome={MATERIA.id} />
          <h1>{MATERIA.nome} 3D</h1>
        </a>
        <div className="busca" role="search">
          <Icone nome="buscar" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setBusca('')}
            placeholder="Buscar projeto"
            aria-label="Buscar projeto"
            autoComplete="off"
            spellCheck={false}
          />
          {buscando && (
            <button type="button" className="busca-limpar" aria-label="Limpar a busca" onClick={() => setBusca('')}>
              ×
            </button>
          )}
        </div>
        <BotaoTema />
      </header>

      {!buscando && (
        <nav className="faixa" aria-label="Submatérias">
          <ul className="limite">
            {MATERIA.submaterias.map((s) => (
              <li key={s.slug}>
                <a href={`#${s.slug}`} aria-current={atual === s.slug ? 'true' : undefined}>
                  {s.nome}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      </div>

      <main className="secoes limite">
        {grupos.length ? (
          grupos.map(({ sub, projetos }) => <Secao key={sub.slug} sub={sub} projetos={projetos} />)
        ) : (
          <div className="vazio">
            <p>Nenhum projeto com “{busca.trim()}”.</p>
            <button type="button" className="botao" onClick={() => setBusca('')}>
              Limpar a busca
            </button>
          </div>
        )}
      </main>

      <footer className="rodape limite">
        <a className="marca" href="./" aria-label={`${MATERIA.nome} 3D, voltar ao topo`}>
          <Icone nome={MATERIA.id} />
          <span className="marca-nome">{MATERIA.nome} 3D</span>
        </a>
        <p className="rodape-credito">
          Criado por <a href="https://github.com/trapporomeu">Romeu Carvalho</a>
        </p>
      </footer>
    </div>
  );
}
