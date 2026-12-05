import * as THREE from 'three';
import gsap from 'gsap';
import { criarSite } from '../app';
import type { Conteudo } from '../tipos';
import conteudo from './conteudo.json';

void criarSite({
  conteudo: conteudo as Conteudo,
  raiz: '../../',
  cena: { camera: [6, 4, 8], alvo: [0, 0.6, 0], zoom: [2.5, 30] },
  montar(ctx) {
    const { scene } = ctx.cena;
    const material = (cor: number) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55 });

    const chao = new THREE.Mesh(new THREE.CircleGeometry(7, 64), material(0xd9cdb4));
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    scene.add(chao);

    const poliedros = new THREE.Group();
    const redondos = new THREE.Group();
    scene.add(poliedros, redondos);

    const cubo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), material(0x3550c8));
    cubo.position.set(-2.4, 0.7, 0);
    poliedros.add(cubo);

    const esfera = new THREE.Mesh(new THREE.SphereGeometry(0.85, 64, 32), material(0xf2b632));
    esfera.position.set(-0.4, 0.85, 1.4);
    redondos.add(esfera);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.7, 64), material(0xb0412c));
    cone.position.set(1.4, 0.85, -0.6);
    redondos.add(cone);

    const cilindro = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.5, 64), material(0x17836a));
    cilindro.position.set(2.8, 0.75, 1.2);
    redondos.add(cilindro);

    for (const [id, obj] of [['cubo', cubo], ['esfera', esfera], ['cone', cone], ['cilindro', cilindro]] as const) {
      ctx.peca(id, obj, { deslocamento: [0, 1.05, 0] });
    }
    ctx.camada('poliedros', poliedros);
    ctx.camada('redondos', redondos);
    ctx.cena.sombras(poliedros);
    ctx.cena.sombras(redondos);

    ctx.corte({ eixo: 'z', alvos: [esfera, cilindro], faixa: [-1, 2.5] });

    const tl = gsap.timeline();
    tl.addLabel('inicio')
      .from([cubo, esfera, cone, cilindro].map((o) => o.scale), { x: 0.01, y: 0.01, z: 0.01, duration: 0.6, stagger: 0.15, ease: 'back.out(2)' })
      .addLabel('rolar', '+=0.3')
      .to(esfera.position, { x: 1, duration: 1.2, ease: 'power1.inOut' }, 'rolar')
      .to(esfera.rotation, { z: -Math.PI * 0.55, duration: 1.2, ease: 'power1.inOut' }, 'rolar')
      .to(cubo.position, { y: 0.85, duration: 0.15, yoyo: true, repeat: 3 }, 'rolar')
      .addLabel('volta', '+=0.3')
      .to(esfera.position, { x: -0.4, duration: 1.2, ease: 'power1.inOut' }, 'volta')
      .to(esfera.rotation, { z: 0, duration: 1.2, ease: 'power1.inOut' }, 'volta');
    ctx.linhaDoTempo(tl, [
      { marcador: 'inicio', nome: 'Aparecer' },
      { marcador: 'rolar', nome: 'Rolar' },
      { marcador: 'volta', nome: 'Voltar' },
    ]);
    tl.progress(0.3);

    ctx.cena.aoQuadro((_dt, t) => {
      cone.rotation.y = t * 0.4;
    });
  },
});
