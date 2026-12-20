/**
 * Veste uma pessoa com as peças do guarda-roupa do banco de assets (guarda-roupa.glb): corpo, cabelo, chapéu e
 * roupa saem de peças soltas e viram um corpo só, com ossos, uma malha e as cores pedidas. O jeito do corpo
 * (cabeça grande apoiada no tronco, sem pescoço, mãos em bola) foi medido nos vídeos e mora no Blender.
 *
 * Este arquivo é igual no banco (js/vestir.js, sem os tipos) e em cada projeto que tem gente.
 * Frente = +z. Esquerda da pessoa = +x. Altura em metros, do chão ao alto da cabeça.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type FormaDoCorpo = 'reto' | 'magro' | 'gordo';
/** Lado da própria pessoa: e = esquerdo (+x), d = direito (−x). */
export type Lado = 'e' | 'd';
export type Expressao = 'sorriso' | 'aberta' | 'triste' | 'seria';

export interface Visual {
  altura?: number;
  corpo?: FormaDoCorpo;
  /** Criança: cabeça maior em relação ao corpo (1,15 a 1,25). */
  cabecao?: number;
  manga?: 'sem' | 'curta' | 'comprida';
  perna?: 'comprida' | 'bermuda' | 'descoberta';
  pe?: 'sapato' | 'bota' | 'tenis' | 'descalco';
  /** curto, franja, comprido, rabo, coque, cacheado, trancas, lados, cuia, longo; sem isto, careca. */
  cabelo?: string | null;
  /** palha, feltro, bone, lenco, turbante, cocar, capacete, gorro, balde, quepe. */
  chapeu?: string | null;
  /** Outras peças do arquivo: 'saia-longa', 'avental', 'suspensorio', 'barba', 'colar'... */
  pecas?: string[];
  /** Cor de cada material: pele, camisa, calca (vale para a saia), sapato, cabelo, chapeu, detalhe (punho)... */
  cores?: Record<string, string>;
  /** Só estas partes do corpo (ex.: um par de braços); sem isto, o corpo todo. */
  so?: string[];
}

export interface Pessoa {
  grupo: THREE.Group;
  /** Os ossos: quadril, tronco, cabeca, braco_e/d, antebraco_e/d, mao_e/d, coxa_e/d, canela_e/d, pe_e/d. */
  ossos: Record<string, THREE.Bone>;
  corpo: THREE.SkinnedMesh;
  rosto: THREE.Mesh | null;
  expressao(qual: Expressao): void;
  /**
   * Leva a mão até um ponto da cena (o cabo de uma ferramenta, a beira de um balaio), dobrando o cotovelo. Vale para
   * este quadro: chame depois de `atualizar`. `cotovelo`: para que lado ele aponta (x para fora, y, z).
   */
  maoEm(lado: Lado, ponto: THREE.Vector3, cotovelo?: [number, number, number]): void;
  /** Pernas de quem está sentado num banco de `altura` metros (do chão), com os pés no chão. Chame depois de `atualizar`. */
  sentarEm(altura: number): void;
  /** Toca um movimento (andar, acenar, cavar...). Sem nome, para e volta à pose de pé. */
  tocar(nome: string | null, opcoes?: { velocidade?: number; inicio?: number; passagem?: number; repetir?: boolean }): void;
  /** A cada quadro: movimento e piscada. */
  atualizar(dt: number): void;
  jogarFora(): void;
}

export interface GuardaRoupa {
  vestir(v?: Visual): Pessoa;
  /** Nomes das peças do arquivo. */
  pecas: string[];
  movimentos: string[];
}

interface Medidas {
  ossos: Record<string, [string | null, [number, number, number]]>;
  troncos: Record<FormaDoCorpo, [number, number][]>;
  fundo: Record<FormaDoCorpo, number>;
  grossura: Record<FormaDoCorpo, number>;
  ombro: Record<FormaDoCorpo, number>;
  pescoco: number;
}

/** Um pedaço de uma peça: os pontos de uma cor só. */
interface Pedaco {
  cor: string;
  original: THREE.Color;
  pontos: THREE.BufferAttribute;
  osso: THREE.BufferAttribute | null;
  /** Saias: entre as pernas, dois ossos levam o mesmo ponto. */
  osso2: THREE.BufferAttribute | null;
  peso2: THREE.BufferAttribute | null;
  indice: THREE.BufferAttribute;
}

const ENCOLHEM = new Set(['curto', 'franja', 'comprido', 'rabo', 'coque', 'trancas', 'cuia', 'longo']);
const cor = new THREE.Color();

/** Raio do tronco na altura h, pelo perfil [raio, altura]. */
function raio(perfil: [number, number][], h: number): number {
  if (h <= perfil[0][1]) return perfil[0][0];
  for (let i = 1; i < perfil.length; i++) {
    const [r0, h0] = perfil[i - 1];
    const [r1, h1] = perfil[i];
    if (h <= h1) return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0);
  }
  return perfil[perfil.length - 1][0];
}

/** Material das peças: a cor vem de cada ponto, e quem acende a pessoa (emissive) acende cada parte na própria cor. */
function tinta(roughness: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;');
  };
  m.customProgramCacheKey = () => 'vestir';
  m.userData.propria = true; // já é só desta pessoa: não precisa de cópia para acender sozinha
  return m;
}

// ---------- As contas do braço ----------

const [alvo, polo, e1, e2, e3, punho, parado] = Array.from({ length: 7 }, () => new THREE.Vector3());
const [base1, base2] = [new THREE.Matrix4(), new THREE.Matrix4()];
const EIXO_X = new THREE.Vector3(1, 0, 0);

/** Os três eixos que têm `a` como primeiro e `perto` no plano dos dois primeiros. */
function eixos(m: THREE.Matrix4, a: THREE.Vector3, perto: THREE.Vector3): THREE.Matrix4 {
  e1.copy(a).normalize();
  e2.copy(perto).addScaledVector(e1, -perto.dot(e1)).normalize();
  return m.makeBasis(e1, e2, e3.crossVectors(e1, e2));
}

/** Junta vários atributos iguais num só. */
function juntar(partes: THREE.BufferAttribute[], tamanho: number): THREE.BufferAttribute {
  const tudo = new Float32Array(partes.reduce((n, a) => n + a.count * tamanho, 0));
  let i = 0;
  for (const a of partes) for (let k = 0; k < a.count; k++) for (let c = 0; c < tamanho; c++) tudo[i++] = a.getComponent(k, c);
  return new THREE.BufferAttribute(tudo, tamanho);
}

export async function abrirGuardaRoupa(url: string, urlMovimentos?: string): Promise<GuardaRoupa> {
  const leitor = new GLTFLoader();
  const [arquivo, mov] = await Promise.all([leitor.loadAsync(url), urlMovimentos ? leitor.loadAsync(urlMovimentos) : null]);
  const medidas = JSON.parse(arquivo.scene.userData.medidas as string) as Medidas;
  const nomesDosOssos = Object.keys(medidas.ossos);
  const numero = (nome: string): number => nomesDosOssos.indexOf(nome);
  const clipes = mov?.animations ?? [];

  const pecas = new Map<string, Pedaco[]>();
  const rostos = new Map<string, THREE.BufferGeometry>();
  for (const no of arquivo.scene.children) {
    const malhas: THREE.Mesh[] = [];
    no.traverse((o) => (o as THREE.Mesh).isMesh && malhas.push(o as THREE.Mesh));
    const nome = no.userData.name ?? no.name;
    if (nome.startsWith('rosto')) {
      rostos.set(nome, juntarRosto(malhas));
      continue;
    }
    pecas.set(
      nome,
      malhas.map((m) => ({
        cor: (m.material as THREE.Material).name,
        original: (m.material as THREE.MeshStandardMaterial).color,
        pontos: m.geometry.getAttribute('position') as THREE.BufferAttribute,
        osso: (m.geometry.getAttribute('_osso') as THREE.BufferAttribute) ?? null,
        osso2: (m.geometry.getAttribute('_osso2') as THREE.BufferAttribute) ?? null,
        peso2: (m.geometry.getAttribute('_peso2') as THREE.BufferAttribute) ?? null,
        indice: m.geometry.index!,
      })),
    );
  }

  /** Os três pedaços do rosto (boca, olho, brilho) numa malha só, com as expressões. */
  function juntarRosto(malhas: THREE.Mesh[]): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const geos = malhas.map((m) => m.geometry);
    g.setAttribute('position', juntar(geos.map((x) => x.getAttribute('position') as THREE.BufferAttribute), 3));
    const cores: number[] = [];
    const indice: number[] = [];
    let base = 0;
    malhas.forEach((m) => {
      const c = (m.material as THREE.MeshStandardMaterial).color;
      const n = m.geometry.getAttribute('position').count;
      for (let i = 0; i < n; i++) cores.push(c.r, c.g, c.b);
      const ix = m.geometry.index!;
      for (let i = 0; i < ix.count; i++) indice.push(ix.getX(i) + base);
      base += n;
    });
    g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
    g.setIndex(indice);
    g.morphAttributes.position = geos[0].morphAttributes.position!.map((_, k) => juntar(geos.map((x) => x.morphAttributes.position![k] as THREE.BufferAttribute), 3));
    g.morphTargetsRelative = geos[0].morphTargetsRelative;
    return g;
  }

  function malhaDoCorpo(v: Visual): THREE.BufferGeometry {
    const forma = v.corpo ?? 'reto';
    const cores = { ...v.cores };
    // Cores que seguem outra: a fita do chapéu e a dobra do gorro são mais escuras que ele.
    if (cores.chapeu && v.chapeu !== 'palha') cores.fita_chapeu ??= `#${cor.set(cores.chapeu).multiplyScalar(0.35).getHexString()}`;
    if (cores.camisa) {
      cores.gola ??= cores.camisa;
      cores.lapela ??= `#${cor.set(cores.camisa).multiplyScalar(0.6).getHexString()}`;
    }
    if (cores.chapeu) cores.dobra ??= `#${cor.set(cores.chapeu).multiplyScalar(0.7).getHexString()}`;
    // Debaixo da saia comprida vai só a canela: o joelho dobrado não fura o pano.
    const saiaComprida = v.pecas?.some((p) => /^(saia|vestido)-longa/.test(p));
    const doCorpo = [`tronco-${forma}`, `perna-${saiaComprida ? 'canela' : (v.perna ?? 'comprida')}`, `pe-${v.pe ?? 'sapato'}`, `manga-${v.manga ?? 'curta'}`, 'cabeca'];
    const lista = (v.so ? doCorpo.filter((n) => v.so!.some((q) => n.startsWith(q))) : doCorpo).slice();
    if (v.cabelo) lista.push(`cabelo-${v.cabelo}${v.chapeu && ENCOLHEM.has(v.cabelo) ? '-chapeu' : ''}`);
    if (v.chapeu) lista.push(`chapeu-${v.chapeu}`);
    lista.push(...(v.pecas ?? []));
    const pedacos = lista.flatMap((n) => {
      const p = pecas.get(n);
      if (!p) throw new Error(`O guarda-roupa não tem a peça "${n}"`);
      return p.map((q) => ({ ...q, peca: n }));
    });
    const n = pedacos.reduce((s, p) => s + p.pontos.count, 0);
    const pos = new Float32Array(n * 3);
    const tinta = new Float32Array(n * 3);
    const ossos = new Uint8Array(n * 4);
    const pesos = new Uint8Array(n * 4);
    const indice = new Uint32Array(pedacos.reduce((s, p) => s + p.indice.count, 0));
    const tronco = new Set([numero('tronco'), numero('quadril')]);
    const daCabeca = numero('cabeca');
    const k = v.cabecao ?? 1;
    const [reto, outro] = [medidas.troncos.reto, medidas.troncos[forma]];
    const fundo = medidas.fundo[forma] / medidas.fundo.reto;
    const grossura = medidas.grossura[forma];
    let i = 0;
    let t = 0;
    for (const p of pedacos) {
      const c = cores[p.cor] ? cor.set(cores[p.cor]) : cor.copy(p.original);
      for (let q = 0; q < p.indice.count; q++) indice[t++] = p.indice.getX(q) + i;
      for (let q = 0; q < p.pontos.count; q++, i++) {
        let [x, y, z] = [p.pontos.getX(q), p.pontos.getY(q), p.pontos.getZ(q)];
        const osso = Math.round(p.osso?.getX(q) ?? 0);
        if (osso === daCabeca && k !== 1) {
          [x, y, z] = [x * k, medidas.pescoco + (y - medidas.pescoco) * k, z * k];
        } else if (forma !== 'reto' && !p.peca.startsWith('tronco')) {
          if (tronco.has(osso) || p.osso2) {
            const h = Math.min(1.36, Math.max(0.9, y));
            const r = raio(outro, h) / raio(reto, h);
            x *= r;
            z *= r * fundo;
          } else if (osso !== daCabeca) {
            // Braços e pernas: a grossura muda em volta do eixo, e o ombro acompanha o tronco.
            const braco = /^(braco|antebraco|mao)/.test(nomesDosOssos[osso]);
            const lado = Math.sign(x);
            const eixo = lado * (braco ? 0.277 : 0.104);
            x = eixo + (x - eixo) * grossura + (braco ? lado * medidas.ombro[forma] : 0);
            z *= grossura;
          }
        }
        pos.set([x, y, z], i * 3);
        tinta.set([c.r, c.g, c.b], i * 3);
        ossos[i * 4] = osso;
        const segundo = Math.round((p.peso2?.getX(q) ?? 0) * 255);
        pesos[i * 4] = 255 - segundo;
        ossos[i * 4 + 1] = segundo ? Math.round(p.osso2!.getX(q)) : 0;
        pesos[i * 4 + 1] = segundo;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(tinta, 3));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(ossos, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(pesos, 4, true));
    g.setIndex(new THREE.BufferAttribute(indice, 1));
    return g;
  }

  function vestir(v: Visual = {}): Pessoa {
    const grupo = new THREE.Group();
    const ossos: Record<string, THREE.Bone> = {};
    let raiz!: THREE.Bone;
    for (const [nome, [pai, p]] of Object.entries(medidas.ossos)) {
      const b = new THREE.Bone();
      b.name = nome;
      b.position.set(...p);
      if (pai) {
        b.position.sub(new THREE.Vector3(...medidas.ossos[pai][1]));
        ossos[pai].add(b);
      } else raiz = b;
      ossos[nome] = b;
    }
    raiz.updateMatrixWorld(true);
    const material = tinta(0.85);
    const corpo = new THREE.SkinnedMesh(malhaDoCorpo(v), material);
    corpo.name = 'corpo';
    corpo.add(raiz);
    corpo.bind(new THREE.Skeleton(Object.values(ossos)), new THREE.Matrix4());
    corpo.castShadow = corpo.receiveShadow = true;
    // A pose sai da caixa medida em pé: uma esfera folgada serve para todas.
    corpo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5);
    grupo.add(corpo);
    grupo.scale.setScalar((v.altura ?? 1.75) / 1.75);

    let rosto: THREE.Mesh | null = null;
    if (!v.so) {
      const k = v.cabecao ?? 1;
      rosto = new THREE.Mesh(rostos.get(v.pecas?.includes('barba') ? 'rosto-barba' : 'rosto')!, tinta(0.45));
      rosto.name = 'rosto';
      rosto.position.y = -medidas.pescoco * k;
      rosto.scale.setScalar(k);
      ossos.cabeca.add(rosto);
    }

    const misturador = new THREE.AnimationMixer(corpo);
    let acao: THREE.AnimationAction | null = null;
    let tempo = Math.random() * 4;
    let piscada = tempo + 1 + Math.random() * 3;
    return {
      grupo,
      ossos,
      corpo,
      rosto,
      expressao: (qual) => {
        ['aberta', 'triste', 'seria'].forEach((e, i) => rosto && (rosto.morphTargetInfluences![i] = e === qual ? 1 : 0));
      },
      maoEm: (lado, ponto, [cx, cy, cz] = [0.4, -1, -0.5]) => {
        const [braco, ante, mao] = [ossos[`braco_${lado}`], ossos[`antebraco_${lado}`], ossos[`mao_${lado}`]];
        ossos.tronco.updateWorldMatrix(true, false);
        ossos.tronco.worldToLocal(alvo.copy(ponto)).sub(braco.position);
        const [a, f] = [ante.position.length(), mao.position.length()];
        const d = THREE.MathUtils.clamp(alvo.length(), Math.abs(a - f) + 0.02, a + f - 0.0004);
        // O cotovelo dobra até a mão ficar à distância certa; depois o braço inteiro gira para o alvo.
        ante.quaternion.setFromAxisAngle(EIXO_X, Math.acos(THREE.MathUtils.clamp((a * a + f * f - d * d) / (2 * a * f), -1, 1)) - Math.PI);
        punho.copy(mao.position).applyQuaternion(ante.quaternion).add(ante.position);
        polo.set(lado === 'e' ? cx : -cx, cy, cz);
        eixos(base1, alvo, polo).multiply(eixos(base2, punho, parado.copy(ante.position)).transpose());
        braco.quaternion.setFromRotationMatrix(base1);
      },
      sentarEm: (altura) => {
        const banco = altura / grupo.scale.y;
        const [quadril, coxa, canela] = [medidas.ossos.quadril[1][1], medidas.ossos.coxa_e[1][1], medidas.ossos.canela_e[1][1]];
        // O corpo desce até o banco (a coxa tem 8 cm de raio) e a coxa inclina para a canela ficar em pé, com o pé no chão.
        const junta = banco + 0.084;
        const sobe = Math.asin(THREE.MathUtils.clamp((canela - junta) / (coxa - canela), -0.5, 0.9));
        raiz.position.y = quadril - coxa + junta;
        for (const [l, s] of [['e', 1], ['d', -1]] as const) {
          ossos[`coxa_${l}`].rotation.set(-Math.PI / 2 - sobe, 0, 0.06 * s);
          ossos[`canela_${l}`].rotation.set(Math.PI / 2 + sobe, 0, 0);
          ossos[`pe_${l}`].rotation.set(0, 0, 0);
        }
      },
      tocar: (nome, { velocidade = 1, inicio = 0, passagem = 0.2, repetir = true } = {}) => {
        if (!nome) {
          misturador.stopAllAction();
          acao = null;
          return;
        }
        const clipe = THREE.AnimationClip.findByName(clipes, nome);
        if (!clipe) throw new Error(`Falta o movimento "${nome}"`);
        const nova = misturador.clipAction(clipe);
        if (nova === acao) {
          nova.setEffectiveTimeScale(velocidade);
          return;
        }
        nova.reset().setLoop(repetir ? THREE.LoopRepeat : THREE.LoopOnce, Infinity).setEffectiveTimeScale(velocidade);
        nova.clampWhenFinished = true;
        nova.time = inicio * clipe.duration;
        if (acao) nova.crossFadeFrom(acao, passagem, false);
        acao = nova.play();
        misturador.update(0);
      },
      atualizar: (dt) => {
        if (acao) misturador.update(dt);
        if (!rosto) return;
        tempo += dt;
        if (tempo > piscada + 0.14) piscada = tempo + 2 + Math.random() * 3.5;
        rosto.morphTargetInfluences![3] = tempo > piscada ? 1 : 0;
      },
      jogarFora: () => {
        misturador.stopAllAction();
        corpo.geometry.dispose();
        corpo.skeleton.dispose();
        material.dispose();
        (rosto?.material as THREE.Material | undefined)?.dispose();
      },
    };
  }

  return { vestir, pecas: [...pecas.keys()], movimentos: clipes.map((c) => c.name) };
}
