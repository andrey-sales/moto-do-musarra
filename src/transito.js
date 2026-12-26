import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { curvar, pintar, sorteio, FAIXAS } from './mundo.js';

const CORES = [0xd9dadb, 0x9a1f1c, 0x23262a, 0x7d8a94, 0x1f4f86, 0xe7e2d2, 0xc98a1b];
const cx = (w, h, d, x, y, z, cor) => pintar(new THREE.BoxGeometry(w, h, d).translate(x, y, z), cor);
function perfil(pts, larg, cor, topo = 1) {
  const s = new THREE.Shape(pts.map(([f, y]) => new THREE.Vector2(f, y))), b = .05;
  const g = new THREE.ExtrudeGeometry(s, { depth: larg - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }).translate(0, 0, -(larg - 2 * b) / 2).rotateY(Math.PI / 2);
  if (topo < 1) { g.computeBoundingBox(); const { min, max } = g.boundingBox, p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - (1 - topo) * (p.getY(i) - min.y) / (max.y - min.y))); }
  return pintar(g, cor);
}
function rodas(larg, fs, r) { return fs.flatMap(f => [-1, 1].flatMap(l => [pintar(new THREE.CylinderGeometry(r, r, .24, 20).rotateZ(Math.PI / 2).translate(l * (larg / 2 - .1), r, -f), 0x17181a), pintar(new THREE.CylinderGeometry(r * .58, r * .58, .26, 12).rotateZ(Math.PI / 2).translate(l * (larg / 2 - .1), r, -f), 0xa4a8aa)])); }
const VIDRO = 0x10161c, luzes = (larg, comp, y, yt = y) => [-1, 1].flatMap(l => [cx(.34, .15, .06, l * (larg / 2 - .27), y, -comp / 2 - .01, 0xfff2cf), cx(.26, .18, .06, l * (larg / 2 - .2), yt, comp / 2 + .01, 0xd01810)]);
const carro = (corpo, cabine, teto) => cor => [perfil(corpo, 1.78, cor), perfil(cabine, 1.6, VIDRO, .8), perfil(teto, 1.3, cor), cx(1.5, .16, .08, 0, .36, -2.02, 0x1b1d1f), cx(1.5, .16, .08, 0, .36, 2.02, 0x1b1d1f), ...[-1, 1].map(l => cx(.16, .12, .1, l * .95, .98, -.72, cor))];

const TIPOS = {
  hatch: { l: 1.8, c: 4.1, peso: 4, corpo: carro([[-2, .3], [2, .3], [2, .66], [1.75, .8], [.95, .93], [-1.85, .98], [-2, .8]], [[-1.8, .95], [1.0, .92], [.3, 1.42], [-1.35, 1.44]], [[-1.4, 1.44], [.3, 1.42], [.15, 1.47], [-1.2, 1.49]]), rodas: [1.8, [1.28, -1.28], .31], luz: [1.8, 4.05, .7, .86] },
  seda: { l: 1.8, c: 4.5, peso: 4, corpo: carro([[-2.2, .3], [2.2, .3], [2.2, .62], [1.95, .76], [1.05, .9], [-1.35, .95], [-2.15, .93], [-2.2, .75]], [[-1.65, .93], [1.1, .89], [.35, 1.36], [-.95, 1.38]], [[-1.0, 1.38], [.33, 1.36], [.15, 1.42], [-.8, 1.44]]), rodas: [1.8, [1.38, -1.35], .31], luz: [1.8, 4.45, .68, .8] },
  picape: { l: 1.9, c: 5, peso: 2, corpo: c => [perfil([[-2.45, .45], [2.45, .45], [2.45, .95], [1.4, 1.08], [-2.45, 1.08]], 1.88, c), perfil([[-.65, 1.05], [1.4, 1.05], [.75, 1.62], [-.55, 1.64]], 1.7, VIDRO, .84), perfil([[-.58, 1.64], [.75, 1.62], [.6, 1.68], [-.45, 1.7]], 1.42, c), cx(1.5, .04, 1.6, 0, 1.14, 1.55, 0x1c1d1f)], rodas: [1.9, [1.6, -1.55], .4], luz: [1.9, 5, .85] },
  caminhao: { l: 2.5, c: 10, peso: 2, corpo: c => [perfil([[2.75, .55], [4.95, .55], [4.95, 1.6], [4.75, 2.75], [2.75, 2.85]], 2.4, c), cx(2.15, .72, .1, 0, 2.12, -4.93, VIDRO), cx(2.44, .5, .8, 0, 2.15, -4.15, VIDRO), cx(2.5, 2.7, 7.5, 0, 2.35, 1.2, 0xe9e6dc), cx(2.52, .5, 7.52, 0, 1.5, 1.2, c),  cx(.05, 2.5, .06, 0, 2.35, 4.96, 0x8b8a84), ...[-.55, .55].map(x => cx(.04, 2.3, .07, x, 2.35, 4.97, 0xa3a29b)), cx(2.3, .14, .05, 0, 1.12, 4.97, 0xc22a1c), cx(1.1, .3, 9.4, 0, .8, .1, 0x222326), cx(2.4, .12, .08, 0, .6, 4.95, 0xd8b323), ...[-1, 1].map(l => cx(.12, .5, .16, l * 1.36, 2.1, -4.7, 0x1b1d1f))], rodas: [2.4, [4, -2.6, -3.7], .5], luz: [2.4, 9.96, .85] },
  onibus: { l: 2.5, c: 11, peso: 1, corpo: c => [perfil([[-5.45, .45], [5.45, .45], [5.45, 1.5], [5.2, 3.1], [-5.35, 3.15], [-5.45, 1.5]], 2.5, 0xeceae2), cx(2.54, .8, 9.6, 0, 2.2, .2, VIDRO), cx(2.54, .3, 10.6, 0, 1.25, 0, c), cx(2.2, 1.1, .12, 0, 2.15, -5.37, VIDRO), cx(1.8, .7, .1, 0, 2.3, 5.43, VIDRO), cx(1.7, .25, 2.4, 0, 3.27, .5, 0xcfcdc6)], rodas: [2.5, [3.6, -3.4], .5], luz: [2.5, 10.98, .85] },
};
const sacola = Object.entries(TIPOS).flatMap(([n, t]) => Array(t.peso).fill(n));

export function criarTransito(cena) {
  const r = sorteio(Date.now()), cache = {};
  const mCorpo = curvar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .25 }));
  const mLuz = curvar(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const degrade = (paradas) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); paradas.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
  const mSombra = curvar(new THREE.MeshBasicMaterial({ map: degrade([[0, 'rgba(0,0,0,.85)'], [.6, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  const tBrilho = degrade([[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,255,255,.6)'], [.4, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  const mk = cor => curvar(new THREE.MeshBasicMaterial({ map: tBrilho, color: cor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const mFarol = mk(0xffefc8), mTras = mk(0xff2a18);
  const plano = new THREE.PlaneGeometry(1, 1), chao = new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-Math.PI / 2);
  const geo = (tipo, cor) => (cache[tipo + cor] ??= mergeGeometries([...TIPOS[tipo].corpo(cor), ...rodas(...TIPOS[tipo].rodas)]));
  const geoLuz = tipo => (cache['luz' + tipo] ??= mergeGeometries(luzes(...TIPOS[tipo].luz)));

  const frota = [];
  function novo() {
    const g = new THREE.Group(), corpo = new THREE.Mesh(plano, mCorpo), luz = new THREE.Mesh(plano, mLuz), sombra = new THREE.Mesh(chao, mSombra); sombra.position.y = .025;
    const br = [-1, 1].flatMap(l => [mFarol, mTras].map((m, k) => { const b = new THREE.Mesh(plano, m); b.userData = { l, k }; return b; }));
    g.add(corpo, luz, sombra, ...br); g.traverse(o => { o.frustumCulled = false; }); g.visible = false; cena.add(g);
    const c = { g, corpo, luz, sombra, br, ativo: false }; frota.push(c); return c;
  }
  function colocar(S, z, vJog) {
    const f = Math.floor(r() * 4), tipo = sacola[Math.floor(r() * sacola.length)], T = TIPOS[tipo], s = S + z;
    if (frota.some(c => c.ativo && c.f === f && Math.abs(c.s - s) < 26 + (c.c + T.c) / 2)) return;
    const c = frota.find(k => !k.ativo) ?? (frota.length < 40 ? novo() : null); if (!c) return;
    const mao = f > 1, pesado = T.c > 8;
    Object.assign(c, { ativo: true, f, x: FAIXAS[f] + (r() - .5) * .5, s, l: T.l, c: T.c, tipo, mao, passou: false, folga: 9, alvo: (mao ? (f === 3 ? 18 : 23) : (f === 0 ? -18 : -22)) * (pesado ? .85 : 1) + (r() - .5) * 4 }); c.v = c.alvo;
    c.corpo.geometry = geo(tipo, CORES[Math.floor(r() * CORES.length)]); c.luz.geometry = geoLuz(tipo); c.g.rotation.y = mao ? 0 : Math.PI; c.g.position.x = c.x; c.g.visible = true;
    c.sombra.scale.set(T.l * 1.35, 1, T.c * 1.16);
    for (const b of c.br) { const { l, k } = b.userData, L = T.luz; b.position.set(l * (L[0] / 2 - .25), k ? (L[3] ?? L[2]) : L[2], (k ? 1 : -1) * (T.c / 2 + .12)); b.rotation.y = k ? 0 : Math.PI; }
  }
  let falta = 0;
  return {
    frota,
    limpar(S) { frota.forEach(c => { c.ativo = c.g.visible = false; }); falta = 0; for (let z = 110; z < 560; z += 34) colocar(S, z, 0); },
    passo(dt, S, x, v) {
      falta -= (v + 4) * dt; const dens = Math.max(17, 40 - S / 260);
      if (falta <= 0) { falta = dens * (.6 + r() * .8); colocar(S, 565 + r() * 30, v); }
      for (const c of frota) { if (!c.ativo) continue;
        let alvo = c.alvo; const d = Math.sign(c.v || c.alvo);
        for (const o of frota) if (o !== c && o.ativo && o.f === c.f) { const g = (o.s - c.s) * d - (o.c + c.c) / 2; if (g > -2 && g < 16 && Math.abs(o.v) < Math.abs(alvo)) alvo = o.v * (g < 7 ? .9 : 1); }
        if (c.mao && Math.abs(c.x - x) < c.l / 2 + .5) { const g = S - c.s - c.c / 2 - 1.1; if (g > 0 && g < 22) alvo = Math.min(alvo, Math.max(0, v - (g < 8 ? 3 : 0))); }
        c.v += THREE.MathUtils.clamp(alvo - c.v, -14 * dt, 4 * dt); c.s += c.v * dt;
        if (c.s < S - 60 || c.s > S + 640) c.ativo = c.g.visible = false; }
    },
    desenhar(S, noite) {
      for (const c of frota) if (c.ativo) { c.g.position.z = S - c.s; c.g.visible = S - c.s < 14; for (const b of c.br) { const k = b.userData.k; b.visible = noite > .12; b.scale.setScalar((k ? .9 : 2.4) * (.3 + noite * .7)); } }
      mFarol.opacity = noite; mTras.opacity = noite * .8; mSombra.opacity = 1 - noite * .5;
    },
  };
}
