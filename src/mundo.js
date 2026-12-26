import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MEIA_PISTA = 8.2, GUARDA = 8.75, FAIXAS = [-5.1, -1.7, 1.7, 5.1];
export const curva = { value: new THREE.Vector2() };
export function curvar(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.uCurva = curva;
    s.vertexShader = 'uniform vec2 uCurva;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 cw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cw = instanceMatrix * cw;
      #endif
      cw = modelMatrix * cw; float cd = max(0.0, -cw.z); cw.xy += uCurva * cd * cd;
      mvPosition = viewMatrix * cw; gl_Position = projectionMatrix * mvPosition; }`);
  };
  mat.customProgramCacheKey = () => 'curva';
  return mat;
}
export function sorteio(semente) { let s = semente >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function pintar(g, cor) {
  if (g.index) g = g.toNonIndexed(); const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

const DIA = [
  { topo: 0x2f7fb8, meio: 0x9fd0dc, hor: 0xf3e3bd, sol: 0xfff0cc, forca: 3.0, amb: 1.15, chao: 0x7a6a45, alt: .34, noite: 0 },
  { topo: 0x34406f, meio: 0xc8716a, hor: 0xffb066, sol: 0xff9a50, forca: 2.3, amb: .75, chao: 0x5c3f38, alt: .09, noite: .45 },
  { topo: 0x050a1c, meio: 0x0f1d3c, hor: 0x24365a, sol: 0x8fb0ff, forca: .5, amb: .36, chao: 0x10141f, alt: .5, noite: 1 },
  { topo: 0x3f6aa0, meio: 0xd9a5a8, hor: 0xffd3a8, sol: 0xffc48c, forca: 2.0, amb: .8, chao: 0x5e4c48, alt: .13, noite: .3 },
].map(d => ({ ...d, ...Object.fromEntries(['topo', 'meio', 'hor', 'sol', 'chao'].map(k => [k, new THREE.Color(d[k])])) }));

function tela(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t;
}

export function criarMundo(cena, renderer) {
  const r = sorteio(2013), COMP = 640, Z0 = 40;
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { topo: { value: new THREE.Color() }, meio: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, corSol: { value: new THREE.Color() }, dirSol: { value: new THREE.Vector3() }, noite: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 topo,meio,hor,corSol,dirSol; uniform float noite;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5); }
      void main(){ vec3 n=normalize(d); float y=max(0.,n.y);
        vec3 c=mix(hor,meio,smoothstep(0.,.2,y)); c=mix(c,topo,smoothstep(.12,.62,y));
        float s=max(0.,dot(n,dirSol)); c+=corSol*(pow(s,900.)*2.+pow(s,40.)*.16*(1.-noite*.7)); c=mix(c,vec3(1.,.98,.92)*mix(1.6,1.,noite),smoothstep(.9991,.9994,s));
        vec3 g=floor(n*170.); float e=h(g); c+=step(.9965,e)*noite*noite*smoothstep(.06,.3,y)*(.35+.65*h(g+3.))*smoothstep(.5,.1,length(fract(n*170.)-.5));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })); ceu.renderOrder = 10; ceu.frustumCulled = false; cena.add(ceu);
  cena.fog = new THREE.Fog(0xffffff, 70, 560);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x554433, 1); cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 50 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .012; sol.shadow.radius = 4;
  cena.add(sol, sol.target);

  const serras = [[-760, 105, 7, .62], [-660, 58, 13, .3]].map(([z, alt, k, mist]) => {
    const T = 1200, N = 160, pos = [], idx = [];
    const f = x => { const a = x / T * Math.PI * 2; return .45 + .24 * Math.sin(a * 3 + k) + .16 * Math.sin(a * 7 + k * 2) + .1 * Math.sin(a * 17 + k) + .05 * Math.abs(Math.sin(a * 31)); };
    for (let i = 0; i <= N * 3; i++) { const x = (i / N - 1.5) * T; pos.push(x, -140, 0, x, 4 + f(x) * alt, 0); if (i) { const j = i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide })); m.position.z = z; m.renderOrder = 8 + (z < -700); m.frustumCulled = false; cena.add(m); return { m, T, mist };
  });

  const plano = (w, sw, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, COMP, sw, 220).rotateX(-Math.PI / 2).translate(0, y, Z0 - COMP / 2), curvar(mat)); m.frustumCulled = false; m.receiveShadow = true; cena.add(m); return m; };
  const manchas = (cores, n, tam) => (c, w, h) => { c.fillStyle = cores[0]; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { c.globalAlpha = .1 + r() * .35; c.fillStyle = cores[1 + Math.floor(r() * (cores.length - 1))]; const x = r() * w, y = r() * h, s = tam * (.3 + r()); for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) { c.beginPath(); c.ellipse(x + a, y + b, s, s * .6, 0, 0, 7); c.fill(); } } c.globalAlpha = 1; };
  const tMato = tela(512, 512, manchas(['#6f7c3a', '#7f8a42', '#5b6c33', '#97934f', '#4e6130', '#a08a4c'], 1500, 16), [900 / 24, COMP / 24]);
  const tTerra = tela(256, 512, manchas(['#a3623c', '#8d5232', '#b57248', '#7c4a2f', '#c08656'], 1400, 7), [4, COMP / 12]);
  const tPista = tela(1024, 1024, (c, w, h) => {
    c.fillStyle = '#4b4c4f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 42000; i++) { const v = 45 + r() * 65 | 0; c.fillStyle = `rgba(${v},${v},${v + 3},.5)`; c.fillRect(r() * w, r() * h, 1.5, 2.5); }
    const X = x => (x + MEIA_PISTA) / (2 * MEIA_PISTA) * w;
    for (const f of FAIXAS) for (const l of [-.8, .8]) { const g = c.createLinearGradient(X(f + l - .45), 0, X(f + l + .45), 0); g.addColorStop(0, 'rgba(25,25,28,0)'); g.addColorStop(.5, 'rgba(25,25,28,.32)'); g.addColorStop(1, 'rgba(25,25,28,0)'); c.fillStyle = g; c.fillRect(X(f + l - .45), 0, X(.9) - X(0), h); }
    c.strokeStyle = 'rgba(20,20,22,.5)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += (r() - .5) * 60, y += r() * 24); c.stroke(); }
    const faixa = (x, cor, y0 = 0, y1 = h, l = .14) => { c.fillStyle = cor; c.fillRect(X(x - l / 2), y0, X(l) - X(0), y1 - y0); };
    faixa(-.16, '#e8b52a'); faixa(.16, '#e8b52a'); faixa(-6.95, '#e9e9e4'); faixa(6.95, '#e9e9e4');
    faixa(-3.4, '#e9e9e4', 0, h / 3); faixa(3.4, '#e9e9e4', 0, h / 3);
  }, [1, COMP / 12]);
  const mPista = new THREE.MeshStandardMaterial({ map: tPista, roughness: .82 });
  plano(900, 12, -.3, new THREE.MeshStandardMaterial({ map: tMato, roughness: 1 })).renderOrder = 7;
  plano(30, 2, -.12, new THREE.MeshStandardMaterial({ map: tTerra, roughness: 1 })).renderOrder = 6;
  plano(MEIA_PISTA * 2, 8, 0, mPista).renderOrder = 5;

  const mCor = curvar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }));
  const mMetal = curvar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5 }));
  const inst = (g, mat, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; cena.add(m); return m; };
  const cx = (w, h, d, x, y, z, cor) => pintar(new THREE.BoxGeometry(w, h, d).translate(x, y, z), cor);
  const guarda = inst(mergeGeometries([cx(.05, .11, 4, 0, .72, 0, 0xb9bec0), cx(.09, .05, 4, 0, .64, 0, 0x7f8587), cx(.05, .11, 4, 0, .56, 0, 0xb9bec0), cx(.1, .8, .12, .08, .3, 0, 0x8a8f90), cx(.03, .09, .08, -.05, .64, 0, 0xffb020)]), mMetal, 320);
  const postes = 160, mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), esc = new THREE.Vector3();
  for (let i = 0; i < 320; i++) { const l = i < postes ? 1 : -1; mat4.compose(v.set(l * GUARDA, 0, Z0 - (i % postes) * 4), q.setFromEuler(e.set(0, l < 0 ? Math.PI : 0, 0)), esc.set(1, 1, 1)); guarda.setMatrixAt(i, mat4); }

  const copa = (cores, bolas) => bolas.map(([x, y, z, s], i) => { const g = new THREE.IcosahedronGeometry(s, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), n = 1 + .16 * Math.sin(a * 5 + i * 3 + b * 4) * Math.cos(c * 5 + i); p.setXYZ(k, a * n, b * n * .82, c * n); }
    return pintar(g.translate(x, y, z), cores[i % cores.length]); });
  const tronco = (h, rr, cor = 0x5d4330) => pintar(new THREE.CylinderGeometry(rr * .6, rr, h, 7).translate(0, h / 2, 0), cor);
  const ipe = mergeGeometries([tronco(3.6, .2), ...copa([0xf2b90f, 0xffcf2e, 0xe0a00a], [[0, 4.6, 0, 1.5], [1.2, 4.1, .3, 1.05], [-1.15, 4.2, -.3, 1.15], [.2, 5.4, .5, 1.05], [-.2, 4, 1.1, .95]])]);
  const arvore = mergeGeometries([tronco(3, .26), ...copa([0x3f6330, 0x527a38, 0x355628], [[0, 4.3, 0, 1.8], [1.4, 3.6, .3, 1.25], [-1.4, 3.7, .2, 1.3], [0, 5.3, -.5, 1.3], [.2, 3.5, 1.3, 1.15]])]);
  const folhas = []; for (let i = 0; i < 11; i++) { const g = new THREE.ConeGeometry(.3, 2.5, 4).scale(1, 1, .22).translate(0, 1.2, 0).rotateX(1.25 + (i % 3) * .28).rotateY(i / 11 * Math.PI * 2).translate(0, 7.1, 0); folhas.push(pintar(g, i % 2 ? 0x55803a : 0x42692f)); }
  const palmeira = mergeGeometries([tronco(7.1, .19, 0x83715a), ...folhas]);
  const moita = mergeGeometries(copa([0x5f7a36, 0x73863c, 0x4b662f], [[0, .3, 0, .65], [.6, .2, .1, .45], [-.55, .22, .2, .5]]));
  const cupim = pintar(new THREE.ConeGeometry(.55, 1.2, 7, 2).translate(0, .4, 0), 0xa9603a);
  const plantas = [[ipe, 34, 13, 75], [arvore, 95, 14, 150], [palmeira, 26, 13, 60], [moita, 190, 10.3, 60], [cupim, 26, 12, 50]].map(([g, n, a, b]) => {
    const m = inst(g, mCor, n), itens = Array.from({ length: n }, () => ({ s: r() * COMP }));
    const sortear = o => { o.x = (r() < .5 ? -1 : 1) * (a + r() ** 1.7 * (b - a)); o.e = .75 + r() * .6; o.g = r() * 7; }; itens.forEach(sortear); return { m, itens, sortear };
  });

  const placas = [0, 1].map(() => { const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 256; c.height = 320; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), curvar(new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .12 }))); p.position.y = 2.5;
    const h = new THREE.Mesh(mergeGeometries([cx(.08, 3.4, .06, 0, 1.6, -.06, 0x8c9090)]), mMetal); p.frustumCulled = h.frustumCulled = false; g.add(p, h); g.position.x = 9.9; cena.add(g); return { g, c, t, km: -1 }; });
  const pintarPlaca = (p, km) => { p.km = km; const c = p.c.getContext('2d'); c.fillStyle = '#0b6a3f'; c.fillRect(0, 0, 256, 320); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(13, 13, 230, 294); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 74px Bahnschrift, "Arial Narrow", sans-serif'; c.fillText('KM', 128, 118); c.font = 'bold 128px Bahnschrift, "Arial Narrow", sans-serif'; c.fillText(km, 128, 252); p.t.needsUpdate = true; };

  const pm = new THREE.PMREMGenerator(renderer), ce = new THREE.Scene();
  const faixaEnv = (cor, y, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, h, 32, 1, true).translate(0, y, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(...cor), side: THREE.DoubleSide })); ce.add(m); };
  ce.background = new THREE.Color(.3, .55, .8); faixaEnv([1.1, 1, .85], 3, 6); faixaEnv([.13, .1, .07], -10, 20); faixaEnv([.7, .8, .9], 9, 6);
  const sl = new THREE.Mesh(new THREE.SphereGeometry(2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 12, 9) })); sl.position.set(-9, 9, -12); ce.add(sl);
  const chaoE = new THREE.Mesh(new THREE.CircleGeometry(20, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.09, .085, .08) })); chaoE.position.y = -2; ce.add(chaoE);
  cena.environment = pm.fromScene(ce, .01).texture;

  let rumo = 0; const est = { noite: 0 }, A = {};
  function atualizar(S, dS, camX) {
    const ini = Math.min(1, Math.max(0, (S - 250) / 400));
    curva.value.set(ini * (.00036 * Math.sin(S / 410) + .00022 * Math.sin(S / 173 + 1)), ini * (.0001 * Math.sin(S / 530 + 2)));
    rumo += curva.value.x * dS;
    tPista.offset.y = (S / 12) % 1; tTerra.offset.y = (S / 12) % 1; tMato.offset.y = (S / 24) % 1;
    guarda.position.z = S % 4;
    for (const p of plantas) { p.itens.forEach((o, i) => { if (o.s < S - 25) { o.s += COMP * Math.ceil((S - 25 - o.s) / COMP); p.sortear(o); } else if (o.s > S + COMP) o.s -= COMP * Math.ceil((o.s - S - COMP) / COMP);
      mat4.compose(v.set(o.x, -.25, S - o.s), q.setFromEuler(e.set(0, o.g, 0)), esc.setScalar(o.e)); p.m.setMatrixAt(i, mat4); }); p.m.instanceMatrix.needsUpdate = true; }
    const k0 = Math.max(1, Math.ceil((S - 15) / 1000)); placas.forEach((p, i) => { const km = k0 + i; if (p.km !== km) pintarPlaca(p, km); p.g.position.z = S - km * 1000; p.g.visible = km * 1000 - S < 620; });

    const t = (S / 1900) % DIA.length, i = Math.floor(t), u = THREE.MathUtils.smoothstep(t - i, .35, 1), a = DIA[i], b = DIA[(i + 1) % DIA.length];
    for (const k of ['topo', 'meio', 'hor', 'sol', 'chao']) A[k] = (A[k] ?? new THREE.Color()).lerpColors(a[k], b[k], u);
    for (const k of ['forca', 'amb', 'alt', 'noite']) A[k] = a[k] + (b[k] - a[k]) * u;
    const U = ceu.material.uniforms; U.topo.value.copy(A.topo); U.meio.value.copy(A.meio); U.hor.value.copy(A.hor); U.corSol.value.copy(A.sol); U.noite.value = A.noite;
    U.dirSol.value.set(-.42 - Math.sin(rumo) * .3, A.alt, -1).normalize();
    ceu.position.x = camX; cena.fog.color.copy(A.hor); hemi.color.copy(A.meio).lerp(A.topo, .3); hemi.groundColor.copy(A.chao); hemi.intensity = A.amb * 1.7;
    sol.color.copy(A.sol); sol.intensity = A.forca; sol.position.set(camX - 9, 8 + A.alt * 22, -9); sol.target.position.set(camX, .5, 0);
    cena.environmentIntensity = .12 + .8 * (1 - A.noite);
    for (const s of serras) { s.m.material.color.copy(A.topo).multiplyScalar(.55).lerp(A.hor, s.mist); s.m.position.x = -(((rumo * 420 * (1 - s.mist * .4)) % s.T) + s.T) % s.T + s.T / 2; }
    est.noite = A.noite;
  }
  return { atualizar, est, densidade(d) { if (d < .6) for (const t of [tPista, tTerra, tMato]) if (t.anisotropy !== 2) { t.anisotropy = 2; t.needsUpdate = true; } plantas.forEach(p => { p.m.count = Math.ceil(p.itens.length * d); }); } };
}
