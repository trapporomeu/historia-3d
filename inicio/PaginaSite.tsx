/**
 * Páginas de navegação do site da matéria, em React com componentes do Astryx:
 * - página inicial (/): vitrine 3D e os projetos em abas, uma por submatéria;
 * - página de submatéria (/<submateria>/): a mesma página com aquela aba aberta.
 * Cada projeto é independente: esta página só aponta para a pasta dele.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs';
import { Button } from '@astryxdesign/core/Button';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { TextInput } from '@astryxdesign/core/TextInput';
import { normalizar } from './comum/dom';
import { urlIcone, urlSubmateria, type NomeIcone } from './comum/icones';
import { aoMudarPreferencias, mudarPreferencias, temaEfetivo } from './comum/preferencias';
import { MATERIA } from './catalogo';
import type { InfoVitrine } from './montar-vitrine';
import type { Materia, Projeto, Submateria } from './tipos-catalogo';

/** Dica que aparece sobre a vitrine 3D de cada matéria. */
const DICA: Record<Materia, string> = {
  ciencias: 'Arraste para girar a célula',
  geografia: 'Arraste para girar o terreno',
  historia: 'Toque na ampulheta para virar',
  matematica: 'Arraste para girar o sólido',
};

const nomeSite = `${MATERIA.nome} 3D`;
const prontos = new Set(__PROJETOS_PRONTOS__);
const estaPronto = (sub: Submateria, p: Projeto): boolean => prontos.has(`${sub.slug}/${p.slug}`);
const subPorSlug = (slug: string | undefined): Submateria | undefined => MATERIA.submaterias.find((s) => s.slug === slug);

// ---------- Peças pequenas ----------

function Icone({ url, className = '' }: { url: string; className?: string }) {
  return <span className={`icone ${className}`.trim()} aria-hidden="true" style={{ '--icone': `url("${url}")` } as CSSProperties} />;
}
const IconeNome = ({ nome, className }: { nome: NomeIcone; className?: string }) => <Icone url={urlIcone(nome)} className={className} />;
const IconeSub = ({ slug, className }: { slug: string; className?: string }) => <Icone url={urlSubmateria(slug)} className={className} />;

function useTema(): 'claro' | 'escuro' {
  return useSyncExternalStore(aoMudarPreferencias, temaEfetivo);
}

const LOGO = (
  <svg viewBox="0 0 512 512" aria-hidden="true">
    <g strokeLinejoin="round" strokeWidth="26" stroke="currentColor">
      <path d="M256 72 424 166 256 260 88 166Z" fill="var(--destaque)" />
      <path d="M88 166 256 260 256 448 88 354Z" fill="var(--acento)" />
      <path d="M424 166 256 260 256 448 424 354Z" fill="var(--superficie)" />
    </g>
  </svg>
);

function Topo({ raiz }: { raiz: string }) {
  const escuro = useTema() === 'escuro';
  const rotulo = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  return (
    <header className="topo">
      <a className="marca" href={raiz}>
        <span className="marca-logo">{LOGO}</span>
        <span className="marca-nome">{nomeSite}</span>
      </a>
      <IconButton
        variant="ghost"
        label={rotulo}
        tooltip={rotulo}
        icon={<IconeNome nome={escuro ? 'sol' : 'lua'} />}
        onClick={() => mudarPreferencias({ tema: escuro ? 'claro' : 'escuro' })}
      />
    </header>
  );
}

// ---------- Vitrine 3D ----------

function Vitrine() {
  const palco = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<InfoVitrine | null | undefined>(undefined);
  const [escolhido, setEscolhido] = useState({ i: 0, texto: '' });

  useEffect(() => {
    let vivo = true;
    void import('./montar-vitrine')
      .then(({ montarVitrine }) => montarVitrine(palco.current!, MATERIA.id, DICA[MATERIA.id]))
      .then((i) => {
        if (!vivo) return;
        setInfo(i);
        i?.escolha?.aoMudar((indice, texto) => setEscolhido({ i: indice, texto }));
      });
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <figure className={`vitrine vitrine-${MATERIA.id}${info === null ? ' sem-3d' : ''}`}>
      <div className="vitrine-palco" ref={palco} />
      <figcaption className="vitrine-legenda">
        {info === null && <p className="vitrine-texto">Este navegador não conseguiu mostrar a cena 3D.</p>}
        {info && (
          <>
            <p className="vitrine-titulo">{info.titulo}</p>
            {info.texto && <p className="vitrine-texto">{info.texto}</p>}
            {info.escolha && (
              <>
                <p className="vitrine-texto">{escolhido.texto}</p>
                <div className="vitrine-escolha">
                  <SegmentedControl
                    size="sm"
                    label={info.escolha.rotulo}
                    value={String(escolhido.i)}
                    onChange={(v) => info.escolha!.escolher(Number(v))}
                    className="vitrine-escolha-controle"
                  >
                    {info.escolha.opcoes.map((nome, i) => (
                      <SegmentedControlItem key={nome} value={String(i)} label={nome} />
                    ))}
                  </SegmentedControl>
                </div>
              </>
            )}
            {info.legenda && (
              <ul className="vitrine-cores">
                {info.legenda.map(([nome, cor]) => (
                  <li key={nome}>
                    <span className="ponto" style={{ background: cor }} />
                    {nome}
                  </li>
                ))}
              </ul>
            )}
            {info.nota && <p className="vitrine-nota">{info.nota}</p>}
            {info.acao && <Button variant="secondary" label={info.acao.rotulo} icon={<IconeNome nome="reiniciar" />} onClick={info.acao.fazer} />}
          </>
        )}
      </figcaption>
    </figure>
  );
}

// ---------- Projetos ----------

function ItemProjeto({ sub, projeto, raiz, mostrarSub }: { sub: Submateria; projeto: Projeto; raiz: string; mostrarSub?: boolean }) {
  const corpo = (
    <>
      {mostrarSub && (
        <span className="projeto-sub">
          <IconeSub slug={sub.slug} />
          {sub.nome}
        </span>
      )}
      <h3 className="projeto-titulo">{projeto.titulo}</h3>
      <p className="projeto-texto">{projeto.descricao}</p>
    </>
  );
  if (estaPronto(sub, projeto)) {
    return (
      <li className="projeto pronto">
        <ClickableCard label={`Abrir ${projeto.titulo}`} href={`${raiz}${sub.slug}/${projeto.slug}/`} padding={5} className="projeto-cartao">
          {corpo}
          <span className="projeto-abrir">
            Abrir
            <IconeNome nome="avancar" />
          </span>
        </ClickableCard>
      </li>
    );
  }
  return (
    <li className="projeto breve">
      {corpo}
      <Badge label="Em breve" variant="neutral" className="projeto-breve" />
    </li>
  );
}

/** Prontos primeiro, na ordem do catálogo. */
const ordenar = (sub: Submateria, lista: Projeto[]): Projeto[] => [...lista].sort((a, b) => Number(estaPronto(sub, b)) - Number(estaPronto(sub, a)));

function Painel({ sub, raiz }: { sub: Submateria; raiz: string }) {
  return (
    <div className="painel" key={sub.slug} role="tabpanel" id={`painel-${sub.slug}`} aria-label={sub.nome}>
      <ul className="projetos">
        {ordenar(sub, sub.projetos).map((p) => (
          <ItemProjeto key={p.slug} sub={sub} projeto={p} raiz={raiz} />
        ))}
      </ul>
    </div>
  );
}

/** Projetos de todas as submatérias que combinam com a busca. */
function buscar(busca: string) {
  return MATERIA.submaterias
    .map((sub) => ({ sub, lista: sub.projetos.filter((p) => normalizar(`${p.titulo} ${p.descricao} ${sub.nome}`).includes(busca)) }))
    .filter((g) => g.lista.length);
}

function Resultados({ grupos, termo, raiz, limpar }: { grupos: ReturnType<typeof buscar>; termo: string; raiz: string; limpar(): void }) {
  if (!grupos.length) {
    return (
      <div className="painel">
        <EmptyState
          title={`Nenhum projeto com “${termo}”`}
          description="Tente outra palavra, como o nome do assunto da aula."
          actions={<Button variant="secondary" label="Limpar a busca" onClick={limpar} />}
        />
      </div>
    );
  }
  return (
    <div className="painel" role="region" aria-label="Resultados da busca">
      <ul className="projetos">
        {grupos.flatMap(({ sub, lista }) => ordenar(sub, lista).map((p) => <ItemProjeto key={`${sub.slug}/${p.slug}`} sub={sub} projeto={p} raiz={raiz} mostrarSub />))}
      </ul>
    </div>
  );
}

function Projetos({ subAtual, raiz }: { subAtual?: Submateria; raiz: string }) {
  const inicial = subAtual ?? subPorSlug(location.hash.slice(1)) ?? MATERIA.submaterias[0];
  const [aba, setAba] = useState(inicial.slug);
  const [termo, setTermo] = useState('');
  const busca = useMemo(() => normalizar(termo.trim()), [termo]);

  // Na página inicial, a aba aberta fica no endereço (#submatéria), para dar para mandar o link.
  useEffect(() => {
    if (subAtual) return;
    const aoMudarEndereco = (): void => {
      const s = subPorSlug(location.hash.slice(1));
      if (s) setAba(s.slug);
    };
    addEventListener('hashchange', aoMudarEndereco);
    return () => removeEventListener('hashchange', aoMudarEndereco);
  }, [subAtual]);

  const abrir = (slug: string): void => {
    if (subAtual) return; // na submatéria, as abas são links para as outras páginas
    setAba(slug);
    history.replaceState(null, '', `#${slug}`);
  };

  const sub = subPorSlug(aba) ?? MATERIA.submaterias[0];
  const grupos = busca ? buscar(busca) : [];
  const total = grupos.reduce((n, g) => n + g.lista.length, 0);

  return (
    <section className="caderno" aria-label="Projetos">
      <div className="caderno-barra">
        {busca ? (
          <div className="caderno-busca">
            <p>Busca em todo o {nomeSite}</p>
            <Button variant="ghost" label="Voltar às submatérias" icon={<IconeNome nome="voltar" />} onClick={() => setTermo('')} />
          </div>
        ) : (
          <TabList value={sub.slug} onChange={abrir} role={subAtual ? undefined : 'tablist'} aria-label="Submatérias" className="abas">
            {MATERIA.submaterias.map((s) => (
              <Tab
                key={s.slug}
                value={s.slug}
                label={s.nome}
                icon={<IconeSub slug={s.slug} />}
                href={subAtual ? `${raiz}${s.slug}/` : undefined}
                panelId={subAtual ? undefined : `painel-${s.slug}`}
              />
            ))}
          </TabList>
        )}
      </div>
      <div className="caderno-topo">
        <p className="caderno-descricao" role={busca ? 'status' : undefined}>
          {busca ? (total ? `${total === 1 ? '1 projeto' : `${total} projetos`} com “${termo.trim()}”` : '') : sub.descricao}
        </p>
        <TextInput
          type="search"
          label="Buscar projeto"
          isLabelHidden
          placeholder="Buscar projeto"
          value={termo}
          onChange={(v) => setTermo(v)}
          startIcon={<IconeNome nome="buscar" />}
          hasClear
          enterKeyHint="search"
          containerClassName="busca"
        />
      </div>
      {busca ? <Resultados grupos={grupos} termo={termo.trim()} raiz={raiz} limpar={() => setTermo('')} /> : <Painel sub={sub} raiz={raiz} />}
    </section>
  );
}

// ---------- Página ----------

export function Pagina({ slugSub }: { slugSub?: string }) {
  const subAtual = subPorSlug(slugSub);
  /** Caminho até a página inicial: '../' numa submatéria, './' na inicial. */
  const raiz = subAtual ? '../' : './';
  const abertura = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = subAtual ? `${subAtual.nome} · ${nomeSite}` : nomeSite;
    // Fundo com curvas de nível (Geografia, só na inicial).
    if (MATERIA.id === 'geografia' && !subAtual && abertura.current) {
      const alvo = abertura.current;
      void import('./vitrines/curvas').then(({ fundoCurvasDeNivel }) => {
        if (!alvo.querySelector('.curvas-de-nivel')) fundoCurvasDeNivel(alvo);
      });
    }
  }, [subAtual]);

  return (
    <div className="portal">
      <Topo raiz={raiz} />
      <main>
        {subAtual ? (
          <section className="abertura compacta">
            <Breadcrumbs label="Você está em">
              <BreadcrumbItem href={raiz}>{nomeSite}</BreadcrumbItem>
              <BreadcrumbItem isCurrent>{subAtual.nome}</BreadcrumbItem>
            </Breadcrumbs>
            <h1>
              <IconeSub slug={subAtual.slug} className="abertura-icone" />
              {subAtual.nome}
            </h1>
          </section>
        ) : (
          <section className="abertura" ref={abertura}>
            <div className="abertura-texto">
              <h1>
                {MATERIA.chamada[0]}
                <em>{MATERIA.chamada[1]}</em>
                {MATERIA.chamada[2]}
              </h1>
              <p>{MATERIA.frase}</p>
            </div>
            <Vitrine />
          </section>
        )}
        <Projetos subAtual={subAtual} raiz={raiz} />
      </main>
      <footer className="rodape">Depois de aberto uma vez, o site funciona sem internet.</footer>
    </div>
  );
}
