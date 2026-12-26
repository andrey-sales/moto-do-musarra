import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import pecas from './pecas-originais.json';

const P = (x, y, f) => new THREE.Vector3(x, y, -f);

const M = {
  pintura: new THREE.MeshPhysicalMaterial({ color: 0x0a5a66, metalness: .55, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 }),
  cromo: new THREE.MeshStandardMaterial({ color: 0xe4e6e8, metalness: 1, roughness: .13 }),
  aluminio: new THREE.MeshStandardMaterial({ color: 0xa9adb0, metalness: .9, roughness: .38 }),
  preto: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: .6, roughness: .42 }),
  couro: new THREE.MeshStandardMaterial({ color: 0x6b371c, roughness: .62 }),
  borracha: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .92 }),
  lente: new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe9b8, emissiveIntensity: .5, roughness: .2 }),
  lanterna: new THREE.MeshStandardMaterial({ color: 0x8c0b0b, emissive: 0xff1a10, emissiveIntensity: .7, roughness: .3 }),
  jaqueta: new THREE.MeshStandardMaterial({ color: 0x24211f, roughness: .55 }),
  jeans: new THREE.MeshStandardMaterial({ color: 0x33465f, roughness: .9 }),
  bota: new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: .7 }),
  capacete: new THREE.MeshPhysicalMaterial({ color: 0xf0e6d0, roughness: .3, clearcoat: 1 }),
  viseira: new THREE.MeshStandardMaterial({ color: 0x0c0e12, metalness: .8, roughness: .12 }),
};

function original(nome, angulo = .6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pecas[nome].p, 3));
  g.setIndex(pecas[nome].i);
  return toCreasedNormals(g, angulo);
}
function por(pai, geo, mat, x = 0, y = 0, f = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.copy(P(x, y, f)); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
}
const tuboGeo = (pts, r, n = 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n, r, 10);
function hasteGeo(a, b, r1, r2 = r1, seg = 14) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const c = a.clone().add(b).multiplyScalar(.5); return g.translate(c.x, c.y, c.z);
}
const eixoX = (r, l, seg = 28) => new THREE.CylinderGeometry(r, r, l, seg).rotateZ(Math.PI / 2);

function roda(raio, largura) {
  const g = new THREE.Group(), t = largura / 2, R = raio - t * .9;
  const anel = (rr, tt, sx) => new THREE.TorusGeometry(rr, tt, 14, 56).scale(1, 1, sx).rotateY(Math.PI / 2);
  por(g, anel(R, t * .9, 1.1), M.borracha);
  const sulcos = [];
  for (let i = 0; i < 44; i++) for (const l of [-1, 1])
    sulcos.push(new THREE.BoxGeometry(t * .75, .012, .012).rotateY(l * .5).translate(l * t * .4, raio - .0125, 0).rotateX(i / 44 * Math.PI * 2 + (l > 0 ? .07 : 0)));
  por(g, mergeGeometries(sulcos), M.borracha);
  const ra = R - t * .72;
  por(g, mergeGeometries([-1, 1].map(l => anel(ra, .014, 1).translate(l * t * .5, 0, 0))), M.cromo);
  por(g, new THREE.CylinderGeometry(ra, ra, t * 1.1, 48, 1, true).rotateZ(Math.PI / 2), M.cromo).material = M.aroInterno ??= Object.assign(M.cromo.clone(), { side: THREE.DoubleSide });
  const raios = [];
  for (let i = 0; i < 40; i++) {
    const l = i % 2 ? 1 : -1, a = i / 40 * Math.PI * 2, b = a + (i % 4 < 2 ? .42 : -.42);
    raios.push(hasteGeo(new THREE.Vector3(l * t * .55, Math.cos(b) * .05, Math.sin(b) * .05), new THREE.Vector3(l * t * .1, Math.cos(a) * ra, Math.sin(a) * ra), .0032, .0032, 5));
  }
  por(g, mergeGeometries(raios), M.cromo);
  por(g, eixoX(.05, t * 1.3), M.aluminio);
  por(g, new THREE.RingGeometry(.08, .15, 40, 1).rotateY(Math.PI / 2).translate(-t * .95, 0, 0), M.disco ??= new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 1, roughness: .35, side: THREE.DoubleSide }));
  return g;
}

function paralama(R, larg, a0, a1) {
  const pos = [], idx = [], N = 36, K = 12;
  for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, ponta = .75 + .25 * Math.sin(Math.PI * i / N) ** .5;
    for (let k = 0; k <= K; k++) { const b = (k / K - .5) * Math.PI, r = R - .075 * (1 - Math.cos(b) ** .7);
      pos.push(Math.sin(b) * larg / 2 * ponta, Math.sin(a) * r, -Math.cos(a) * r); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function criarMoto() {
  const moto = new THREE.Group();
  const pinturaDupla = M.pintura.clone(); pinturaDupla.side = THREE.DoubleSide;

  const tanque = por(moto, original('Tanque', 1.2), M.pintura); tanque.scale.x = .5;
  const banco = por(moto, original('Banco', 1.2), M.couro); banco.scale.x = .6;
  for (const n of ['Moto1', 'Moto2']) por(moto, original(n), M.aluminio).scale.x = 1.35;

  const TRAS = { y: .33, f: -.8 }, FRENTE = { y: .36, f: 1.04 };
  const rodaT = roda(.33, .2); rodaT.position.copy(P(0, TRAS.y, TRAS.f)); moto.add(rodaT);
  por(moto, paralama(.405, .25, .25, 2.95), pinturaDupla, 0, TRAS.y, TRAS.f);

  por(moto, eixoX(.17, .26), M.aluminio, 0, .4, .09);
  por(moto, eixoX(.13, .33), M.cromo, 0, .4, .12);
  por(moto, new THREE.SphereGeometry(.12, 28, 16).scale(.35, 1, 1), M.cromo, .16, .4, .12);
  por(moto, new THREE.CapsuleGeometry(.12, .26, 8, 24).rotateX(Math.PI / 2).scale(.5, 1, 1), M.cromo, -.14, .39, -.06);
  por(moto, new THREE.BoxGeometry(.2, .2, .24), M.preto, 0, .42, -.17);
  por(moto, eixoX(.085, .07), M.cromo, .17, .72, .09);
  por(moto, eixoX(.055, .08), M.preto, .175, .72, .09);

  const quadro = [tuboGeo([P(0, 1.08, .52), P(0, .9, .3), P(0, .84, 0), P(0, .74, -.3), P(0, .7, -.42)], .026)];
  for (const l of [-1, 1]) {
    quadro.push(tuboGeo([P(l * .03, 1.0, .55), P(l * .09, .72, .5), P(l * .12, .3, .38), P(l * .13, .22, .2), P(l * .13, .22, -.2), P(l * .13, .32, -.42), P(l * .145, TRAS.y, TRAS.f)], .019, 48));
    quadro.push(tuboGeo([P(l * .05, .76, -.25), P(l * .11, .7, -.4), P(l * .145, .5, -.62), P(l * .145, TRAS.y, TRAS.f)], .017));
    quadro.push(hasteGeo(P(l * .15, .74, -.78), P(l * .145, .34, -.8), .01));
  }
  por(moto, mergeGeometries(quadro.map(g => g.toNonIndexed())), M.preto);
  por(moto, eixoX(.022, .34), M.cromo, 0, TRAS.y, TRAS.f);

  for (const l of [-1, 1]) { const pts = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 14; pts.push(P(l * .085 + Math.cos(a) * .026, .7 + i / 90 * .24, -.72 + Math.sin(a) * .026)); } por(moto, tuboGeo(pts, .006, 150), M.cromo); }

  por(moto, mergeGeometries([hasteGeo(P(-.13, .47, -.02), P(-.13, .42, -.8), .008), hasteGeo(P(-.13, .32, -.02), P(-.13, .24, -.8), .008)]), M.borracha);
  por(moto, eixoX(.095, .02), M.aluminio, -.13, TRAS.y, TRAS.f);

  por(moto, mergeGeometries([
    tuboGeo([P(.1, .74, .36), P(.19, .68, .42), P(.21, .48, .4), P(.2, .32, .26), P(.2, .27, -.05), P(.2, .27, -.4)], .025, 44),
    tuboGeo([P(.1, .74, -.18), P(.19, .68, -.2), P(.21, .52, -.2), P(.2, .4, -.3), P(.2, .37, -.42)], .025, 32),
  ]), M.cromo);
  por(moto, mergeGeometries([hasteGeo(P(.2, .27, -.36), P(.21, .3, -1.08), .036, .044, 22), hasteGeo(P(.2, .375, -.4), P(.21, .405, -1.02), .036, .044, 22)]), M.cromo);
  por(moto, mergeGeometries([hasteGeo(P(.21, .3, -1.07), P(.21, .3, -1.085), .035), hasteGeo(P(.21, .405, -1.01), P(.21, .405, -1.025), .035)]), M.preto);

  for (const l of [-1, 1]) por(moto, eixoX(.018, .13), M.borracha, l * .22, .33, .33);
  por(moto, new THREE.SphereGeometry(.05, 20, 14).scale(1.1, .8, .7), M.lanterna, 0, .67, -1.06);
  const placa = document.createElement('canvas'); placa.width = 256; placa.height = 192;
  const c = placa.getContext('2d'); c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#17419b'; c.fillRect(0, 0, 256, 38);
  c.fillStyle = '#fff'; c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.fillText('BRASIL', 128, 28);
  c.fillStyle = '#111'; c.font = 'bold 66px sans-serif'; c.fillText('MUS', 128, 106); c.fillText('2A13', 128, 172);
  const tp = new THREE.CanvasTexture(placa); tp.colorSpace = THREE.SRGBColorSpace;
  por(moto, new THREE.PlaneGeometry(.17, .13), new THREE.MeshStandardMaterial({ map: tp, roughness: .6, side: THREE.DoubleSide }), 0, .55, -1.2).rotation.x = -.15;
  por(moto, hasteGeo(P(0, .62, -1.1), P(0, .55, -1.19), .012), M.preto);

  const O = { y: 1.2, f: .5 }, inclinacao = Math.atan((FRENTE.f - O.f) / (O.y - FRENTE.y));
  const mesa = new THREE.Group(); mesa.position.copy(P(0, O.y, O.f)); mesa.rotation.x = inclinacao; moto.add(mesa);
  const giro = new THREE.Group(); mesa.add(giro);
  const dir = new THREE.Group(); dir.rotation.x = -inclinacao; giro.add(dir);
  const L = new THREE.Group(); L.position.copy(P(0, -O.y, -O.f)); dir.add(L);
  const rodaF = roda(.36, .13); rodaF.position.copy(P(0, FRENTE.y, FRENTE.f)); L.add(rodaF);
  por(L, paralama(.405, .16, .75, 2.5), pinturaDupla, 0, FRENTE.y, FRENTE.f);
  const noGarfo = (x, y) => P(x, y, FRENTE.f + (O.f - FRENTE.f) * (y - FRENTE.y) / (O.y - FRENTE.y));
  por(L, mergeGeometries([-1, 1].map(l => hasteGeo(noGarfo(l * .1, .7), noGarfo(l * .1, 1.27), .021))), M.cromo);
  por(L, mergeGeometries([-1, 1].map(l => hasteGeo(noGarfo(l * .1, .33), noGarfo(l * .1, .76), .031, .028))), M.aluminio);
  for (const y of [1.0, 1.24]) { const m = por(L, new THREE.BoxGeometry(.27, .035, .08), M.preto); m.position.copy(noGarfo(0, y)); m.rotation.x = inclinacao; }
  por(L, eixoX(.018, .25), M.cromo, 0, FRENTE.y, FRENTE.f);
  por(L, tuboGeo([P(-.43, 1.4, .13), P(-.3, 1.42, .22), P(-.17, 1.4, .36), P(-.08, 1.29, .46), P(.08, 1.29, .46), P(.17, 1.4, .36), P(.3, 1.42, .22), P(.43, 1.4, .13)], .014, 60), M.cromo);
  const punhos = [], cromados = [];
  for (const l of [-1, 1]) {
    punhos.push(hasteGeo(P(l * .32, 1.42, .205), P(l * .45, 1.396, .115), .021));
    cromados.push(hasteGeo(P(l * .29, 1.415, .26), P(l * .45, 1.39, .19), .007));
    cromados.push(hasteGeo(P(l * .29, 1.42, .23), P(l * .37, 1.56, .25), .006));
    const e = por(L, new THREE.SphereGeometry(.06, 24, 12).scale(1.15, .8, .25), M.cromo, l * .38, 1.58, .25); e.rotation.y = -l * .15;
  }
  por(L, mergeGeometries(punhos), M.borracha); por(L, mergeGeometries(cromados), M.cromo);
  por(L, new THREE.CylinderGeometry(.05, .045, .05, 28).rotateX(.7), M.cromo, 0, 1.32, .47);
  const farol = original('Farol', 1.2); farol.computeBoundingBox();
  const cx = farol.boundingBox.getCenter(new THREE.Vector3()); farol.translate(-cx.x, -cx.y, -cx.z).scale(.72, .72, .72);
  por(L, farol, M.cromo, 0, 1.2, .67);
  farol.computeBoundingBox();
  const lente = por(L, new THREE.SphereGeometry(.105, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .22, 1).rotateX(-Math.PI / 2), M.lente, 0, 1.2, .67 - farol.boundingBox.min.z - .008);
  lente.castShadow = false;
  por(L, hasteGeo(P(0, 1.08, .56), P(0, 1.12, .66), .018), M.preto);

  const luz = new THREE.SpotLight(0xffe2b0, 0, 95, .42, .7, 1.1);
  luz.position.copy(P(0, 1.25, .8)); luz.target.position.copy(P(0, -.6, 26)); L.add(luz, luz.target);

  const piloto = criarPiloto(moto);
  return { grupo: moto, giro, rodaF, rodaT, luz, piloto, materiais: M, motor: tanque };
}

function criarPiloto(moto) {
  const g = new THREE.Group(); moto.add(g);
  const membro = (a, b, r1, r2, mat) => {
    por(g, hasteGeo(a, b, r1, r2, 18), mat);
    por(g, new THREE.SphereGeometry(r1, 18, 12).translate(a.x, a.y, a.z), mat); por(g, new THREE.SphereGeometry(r2, 18, 12).translate(b.x, b.y, b.z), mat);
  };
  const secoes = [[.9, -.46, .15, .13], [1.0, -.47, .165, .13], [1.12, -.45, .155, .115], [1.28, -.39, .195, .125], [1.4, -.34, .2, .11], [1.47, -.31, .1, .075], [1.52, -.29, .06, .06]];
  const pos = [], idx = [], K = 24;
  for (const [y, f, rx, rz] of secoes) for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2; pos.push(Math.cos(a) * rx, y, -f + Math.sin(a) * rz); }
  for (let i = 0; i < secoes.length - 1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(idx); t.computeVertexNormals();
  por(g, t, M.jaqueta);
  por(g, new THREE.SphereGeometry(.15, 24, 14).scale(1.15, .8, 1), M.jeans, 0, .94, -.44);
  por(g, new THREE.TorusGeometry(.176, .012, 8, 40).rotateX(Math.PI / 2).scale(1.02, 1, .69), M.capacete, 0, 1.2, -.42);
  for (const l of [-1, 1]) {
    membro(P(l * .1, .95, -.42), P(l * .25, .86, .04), .088, .066, M.jeans);
    membro(P(l * .25, .86, .04), P(l * .235, .47, .22), .066, .05, M.jeans);
    membro(P(l * .235, .56, .18), P(l * .235, .4, .24), .06, .052, M.bota);
    por(g, new THREE.CapsuleGeometry(.045, .15, 6, 14).rotateX(Math.PI / 2), M.bota, l * .235, .385, .3);
    membro(P(l * .19, 1.39, -.34), P(l * .37, 1.21, -.13), .066, .052, M.jaqueta);
    membro(P(l * .37, 1.21, -.13), P(l * .385, 1.4, .13), .052, .038, M.jaqueta);
    por(g, new THREE.SphereGeometry(.046, 16, 12), M.bota, l * .385, 1.412, .16);
  }
  const cabeca = new THREE.Group(); cabeca.position.copy(P(0, 1.63, -.25)); g.add(cabeca);
  por(cabeca, new THREE.SphereGeometry(.135, 36, 24).scale(.94, 1.05, 1.06), M.capacete);
  por(cabeca, new THREE.SphereGeometry(.138, 32, 12, Math.PI * 1.08, Math.PI * .84, Math.PI * .34, Math.PI * .27).scale(.94, 1.05, 1.06), M.viseira).castShadow = false;
  por(cabeca, new THREE.TorusGeometry(.136, .006, 6, 48, Math.PI).rotateY(Math.PI / 2).scale(1, 1.06, 1.07), M.pintura);
  return { grupo: g, cabeca };
}
