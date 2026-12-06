/**
 * Vitrine de Ciências: célula animal em corte, vista "pelo microscópio".
 * Modelo didático, fora de escala, com as cores usuais dos livros escolares.
 * Organelas presentes em células animais: membrana plasmática, núcleo e nucléolo,
 * retículo endoplasmático rugoso (com ribossomos), complexo golgiense,
 * mitocôndrias, lisossomos e centríolos.
 */
import * as THREE from 'three';
import type { Vitrine } from '../vitrine';
import { aleatorio, ruido2d } from './util';

export const LEGENDA: [string, string][] = [
  ['Membrana plasmática', '#e8957a'],
  ['Núcleo e nucléolo', '#7c55d6'],
  ['Retículo endoplasmático', '#3f7fd9'],
  ['Complexo golgiense', '#e3b12a'],
  ['Mitocôndria', '#e0582f'],
  ['Lisossomo', '#3fa364'],
];

export function montar(v: Vitrine): void {
  const rnd = aleatorio(7);
  const ruido = ruido2d(3);
  v.camera.position.set(3.4, 2.3, 4.3);
  v.camera.lookAt(0, -0.05, 0);
  v.inclinacao.atual = 0.12;
  v.objeto.rotation.y = -0.4;

  // Corte em cunha: some a parte com x > 0 e z > 0, para ver o interior.
  const planos = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  const cortado = (m: THREE.Material): THREE.Material => {
    m.clippingPlanes = planos;
    m.clipIntersection = true;
    return m;
  };
  const fosco = (cor: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4, ...extra });

  // Membrana: esfera levemente irregular, com a face interna mais clara (citoplasma).
  const geoMembrana = new THREE.SphereGeometry(1.6, 128, 96);
  const pos = geoMembrana.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const deform = 1 + (ruido(p.x * 0.9 + 4, p.y * 0.9 + p.z * 0.7) - 0.5) * 0.16;
    p.multiplyScalar(deform);
    p.y *= 0.86;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geoMembrana.computeVertexNormals();
  v.objeto.add(
    new THREE.Mesh(geoMembrana, cortado(fosco('#e8957a', { side: THREE.FrontSide, sheen: 0.6, sheenColor: new THREE.Color('#ffd2c2') }))),
    new THREE.Mesh(geoMembrana, cortado(fosco('#f7d9c8', { side: THREE.BackSide, roughness: 0.8, clearcoat: 0 }))),
  );
  // Borda da membrana no corte (espessura aparente).
  const geoBorda = geoMembrana.clone().scale(0.97, 0.97, 0.97);
  v.objeto.add(new THREE.Mesh(geoBorda, cortado(fosco('#d97b63', { side: THREE.BackSide }))));

  // Núcleo com envelope cortado e nucléolo dentro.
  const nucleo = new THREE.Group();
  nucleo.position.set(-0.15, 0.05, -0.1);
  nucleo.add(
    new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 48), cortado(fosco('#7c55d6', { side: THREE.DoubleSide }))),
    new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), cortado(fosco('#b9a2f0', { side: THREE.BackSide, roughness: 0.9 }))),
    new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), fosco('#4a2a9e')),
  );
  nucleo.children[2].position.set(0.12, 0.05, 0.12);
  v.objeto.add(nucleo);

  // Retículo endoplasmático rugoso: arcos em volta do núcleo, com ribossomos.
  const matRe = cortado(fosco('#3f7fd9'));
  const ribossomos: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const raio = 0.78 + i * 0.09;
    const arco = 2.6 + rnd() * 1.4;
    const toro = new THREE.Mesh(new THREE.TorusGeometry(raio, 0.028, 10, 90, arco), matRe);
    toro.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.6, rnd() * Math.PI * 2);
    toro.position.copy(nucleo.position);
    toro.updateMatrix();
    v.objeto.add(toro);
    for (let k = 0; k < 26; k++) {
      const ang = (k / 26) * arco;
      ribossomos.push(new THREE.Vector3(Math.cos(ang) * (raio + 0.04), Math.sin(ang) * (raio + 0.04), 0).applyMatrix4(toro.matrix));
    }
  }
  // Ribossomos livres no citoplasma.
  while (ribossomos.length < 330) {
    const q = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).multiplyScalar(1.3);
    if (q.length() < 1.35 && q.distanceTo(nucleo.position) > 0.75) ribossomos.push(q);
  }
  const instRibo = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), cortado(fosco('#3b2a6e')), ribossomos.length);
  const m4 = new THREE.Matrix4();
  ribossomos.forEach((q, i) => instRibo.setMatrixAt(i, m4.makeTranslation(q.x, q.y, q.z)));
  v.objeto.add(instRibo);

  // Complexo golgiense: pilha de cisternas curvas.
  const golgi = new THREE.Group();
  const matGolgi = cortado(fosco('#e3b12a'));
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.025, 0.045, 10, 40, 2.3), matGolgi);
    c.scale.set(1, 1, 0.55);
    c.position.y = i * 0.085;
    c.rotation.x = Math.PI / 2;
    golgi.add(c);
  }
  golgi.position.set(0.35, -0.55, -0.85);
  golgi.rotation.set(0.5, 0.9, 0.2);
  v.objeto.add(golgi);

  // Mitocôndrias, lisossomos e o par de centríolos, espalhados fora do núcleo.
  const lugarLivre = (raioMin: number, raioMax: number): THREE.Vector3 => {
    for (;;) {
      const q = new THREE.Vector3(rnd() * 2 - 1, (rnd() * 2 - 1) * 0.8, rnd() * 2 - 1).normalize().multiplyScalar(raioMin + rnd() * (raioMax - raioMin));
      if (q.distanceTo(nucleo.position) > 0.95 && q.distanceTo(golgi.position) > 0.45) return q;
    }
  };
  const mitocondrias: THREE.Mesh[] = [];
  const geoMito = new THREE.CapsuleGeometry(0.1, 0.34, 8, 20);
  const matMito = cortado(fosco('#e0582f'));
  const geoCrista = new THREE.TorusGeometry(0.1, 0.012, 6, 24);
  const matCrista = cortado(fosco('#f7a37f'));
  for (let i = 0; i < 8; i++) {
    const mito = new THREE.Mesh(geoMito, matMito);
    for (let k = -1; k <= 1; k++) {
      const crista = new THREE.Mesh(geoCrista, matCrista);
      crista.rotation.x = Math.PI / 2;
      crista.position.y = k * 0.11;
      mito.add(crista);
    }
    mito.position.copy(lugarLivre(0.95, 1.3));
    mito.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    mito.userData.fase = rnd() * Math.PI * 2;
    mitocondrias.push(mito);
    v.objeto.add(mito);
  }
  const geoLiso = new THREE.SphereGeometry(0.075, 20, 14);
  const matLiso = cortado(fosco('#3fa364'));
  for (let i = 0; i < 7; i++) {
    const liso = new THREE.Mesh(geoLiso, matLiso);
    liso.position.copy(lugarLivre(0.9, 1.3));
    v.objeto.add(liso);
  }
  const centriolos = new THREE.Group();
  const geoCent = new THREE.CylinderGeometry(0.045, 0.045, 0.2, 12);
  const matCent = cortado(fosco('#8a8f99'));
  const c1 = new THREE.Mesh(geoCent, matCent);
  const c2 = new THREE.Mesh(geoCent, matCent);
  c2.rotation.z = Math.PI / 2;
  c2.position.x = 0.13;
  centriolos.add(c1, c2);
  centriolos.position.copy(lugarLivre(0.85, 1.0));
  v.objeto.add(centriolos);

  // Um pouco de vida: as mitocôndrias balançam de leve.
  v.aoQuadro((_dt, t) => {
    for (const m of mitocondrias) m.rotation.z += Math.sin(t * 0.8 + m.userData.fase) * 0.0015;
  });
}
