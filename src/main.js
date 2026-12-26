import * as THREE from 'three';
import { criarMoto } from './moto.js';
import { criarMundo, curva, curvar, GUARDA } from './mundo.js';
import { criarTransito } from './transito.js';
import { criarSom } from './som.js';

const $ = id => document.getElementById(id), { clamp, damp, lerp } = THREE.MathUtils;
const VMAX = 56, PASSO = 1 / 120, MEIA_MOTO = .36, COMP_MOTO = 1.05;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('toque', toque);

const semPlaca = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /basic render|swiftshader|llvmpipe|software|svga/i.test(n); } catch { return false; } })();
const renderer = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: !semPlaca, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 3000);
const mundo = criarMundo(cena, renderer), transito = criarTransito(cena), som = criarSom(), moto = criarMoto();
const raiz = new THREE.Group(), inclina = new THREE.Group(); raiz.add(inclina); inclina.add(moto.grupo); cena.add(raiz);
const contato = new THREE.Group(); raiz.add(contato);
{
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  for (const [z, w] of [[.8, .42], [-1.04, .32]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, .62).rotateX(-Math.PI / 2), m); s.position.set(0, .012, z); contato.add(s); }
}

let nivel = -1; const simples = new Map(), sombra = cena.children.find(o => o.isDirectionalLight);
function qualidade(n) {
  nivel = n; const pr = Math.min(devicePixelRatio, toque ? 1.5 : 2);
  renderer.setPixelRatio([pr, Math.min(pr, 1), Math.min(pr, .85), .6, .45, .34][n]); sombra.castShadow = n < 2;
  if (n >= 3) cena.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial) return; let noJog = false; o.traverseAncestors(a => { if (a === raiz) noJog = true; }); if (noJog) return;
    if (!simples.has(m)) simples.set(m, curvar(new THREE.MeshLambertMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, flatShading: m.flatShading }))); o.material = simples.get(m); });
  mundo.densidade([1, 1, .8, .5, .4, .3][n]); tamanho();
}
const lerRecorde = () => { try { return +localStorage.getItem('musarra-recorde') || 0; } catch { return 0; } };
const J = { fase: 'inicio', S: 0, x: 1.7, v: 0, vx: 0, inc: 0, dir: 0, pontos: 0, combo: 0, tCombo: 0, finas: 0, vTop: 0, t: 0, tQueda: 0, camera: 0, pausado: false, marcha: 1, rpm: 900, tremor: 0, recorde: lerRecorde() };
const T = {}; let queda = null;

function iniciar() {
  Object.assign(J, { fase: 'jogo', S: 0, x: 1.7, v: 0, vx: 0, inc: 0, dir: 0, pontos: 0, combo: 0, tCombo: 0, finas: 0, vTop: 0, tQueda: 0, pausado: false, tremor: 0 });
  queda = null; inclina.position.set(0, 0, 0); inclina.rotation.set(0, 0, 0); const p = moto.piloto.grupo; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0);
  transito.limpar(0); som.iniciar(); $('inicio').hidden = $('fim').hidden = $('pausa').hidden = true; $('hud').hidden = false; $('toque').hidden = !toque; document.activeElement?.blur();
}
function pausar(p) { if (J.fase !== 'jogo') return; J.pausado = p; $('pausa').hidden = !p; p ? som.suspender() : som.retomar(); if (p) { for (const k in T) T[k] = false; $('voltar').focus(); } else document.activeElement?.blur(); }
function aviso(t) { const a = $('aviso'); a.textContent = t; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); }

function bater(c) {
  J.fase = 'queda'; J.tQueda = 0; J.tremor = calmo ? 0 : 1; som.batida();
  const lado = c ? Math.sign(J.x - c.x) || 1 : -Math.sign(J.x), v = J.v;
  J.v = c ? Math.max(4, Math.min(v * .45, c.mao ? c.v + (v - c.v) * .3 : v * .3)) : v * .6;
  queda = { lado, giro: lado * (2 + v * .05), vy: 1.5 + v * .03, y: 0, py: 0, pvy: 3 + v * .07, pz: 0, pvz: 1.5 + v * .16, px: 0, gira: 0 };
}
function passo(dt) {
  J.t += dt;
  if (J.fase === 'jogo') {
    const acel = T.cima || (toque && !T.baixo) ? 1 : 0, freio = T.baixo ? 1 : 0, lado = (T.dir ? 1 : 0) - (T.esq ? 1 : 0);
    J.v += (acel * 13 * (1 - (J.v / VMAX) ** 1.6) - freio * 24 - (acel ? 0 : 1.2 + J.v * .035)) * dt; J.v = Math.max(0, J.v);
    J.dir = damp(J.dir, lado, 7, dt);
    const agil = Math.min(1, J.v / 9) * (7.5 + J.v * .09), deriva = -curva.value.x * J.v * J.v * 1.1;
    J.vx = damp(J.vx, J.dir * agil + deriva, 8, dt); J.x += J.vx * dt;
    J.inc = damp(J.inc, clamp(J.dir * .5 * Math.min(1, J.v / 14) + curva.value.x * J.v * J.v * .22, -.68, .68), 7, dt);
    const lim = GUARDA - .5; if (Math.abs(J.x) > lim) { const forte = Math.abs(J.vx); J.x = Math.sign(J.x) * lim; if (forte > 8.6 && J.v > 32) return bater(null); J.vx = 0; J.v -= Math.min(J.v, 16 * dt); J.tremor = Math.max(J.tremor, calmo ? 0 : .22); }
    const contra = J.x < -.2 && J.v > 8, ds = J.v * dt; J.S += ds; J.pontos += ds * .1 * (contra ? 2 : 1) * Math.max(1, J.v / 25); J.vTop = Math.max(J.vTop, J.v);
    if (J.combo && (J.tCombo -= dt) <= 0) J.combo = 0;
    transito.passo(dt, J.S, J.x, J.v);
    for (const c of transito.frota) { if (!c.ativo) continue;
      const dz = c.s - J.S, junto = Math.abs(dz) < c.c / 2 + COMP_MOTO, folga = Math.abs(c.x - J.x) - c.l / 2 - MEIA_MOTO;
      if (junto) { if (folga < 0) return bater(c); c.folga = Math.min(c.folga, folga); c.dentro = true; }
      else if (c.dentro) { c.dentro = false; if (c.folga < .85 && dz < 0 && J.v - c.v > 5) { J.combo++; J.tCombo = 4.5; J.finas++; const p = Math.round((c.folga < .35 ? 100 : 50) * Math.min(J.combo, 10) * (contra ? 2 : 1)); J.pontos += p; aviso(`${c.folga < .35 ? 'Tirou tinta!' : 'Fina!'} +${p}${J.combo > 1 ? `  ×${Math.min(J.combo, 10)}` : ''}`); som.fina(Math.sign(c.x - J.x)); } c.folga = 9; } }
    const lims = [0, 13, 23, 33, 43, 60]; if (J.v > lims[J.marcha] && J.marcha < 5) J.marcha++; if (J.marcha > 1 && J.v < lims[J.marcha - 1] - 2.5) J.marcha--;
    const base = J.marcha === 1 ? 0 : lims[J.marcha - 1] * .5; J.rpm = damp(J.rpm, 900 + clamp((J.v - base) / (lims[J.marcha] - base), 0, 1) * 4300 * (J.v > .5 ? 1 : 0) + (acel && J.v < 3 ? 900 : 0), 10, dt); J.acel = acel;
  } else if (J.fase === 'queda') {
    J.tQueda += dt; const q = queda; J.v = Math.max(0, J.v - 11 * dt); J.S += J.v * dt; J.x = clamp(J.x + q.lado * J.v * .06 * dt, -GUARDA + .8, GUARDA - .8); transito.passo(dt, J.S, J.x, J.v);
    q.y = Math.max(0, q.y + (q.vy -= 9.8 * dt) * dt); q.giro *= Math.exp(-dt * 1.3); inclina.rotation.y += q.giro * dt; inclina.rotation.z = damp(inclina.rotation.z, -q.lado * 1.36, 7, dt); inclina.position.y = q.y + .16 * Math.min(1, J.tQueda * 3);
    const sobe = q.py > 0 || q.pvy > 0; if (sobe) { q.py = Math.max(0, q.py + (q.pvy -= 9.8 * dt) * dt); q.gira += dt * 4.2; } else { q.pvz *= Math.exp(-dt * 2.6); q.gira = damp(q.gira, Math.max(1, Math.round((q.gira + .64) / 6.283)) * 6.283 - .64, 5, dt); } q.pz += q.pvz * dt;
    J.rpm = damp(J.rpm, 700, 3, dt); J.acel = 0;
    if (J.tQueda > 2.3) acabar();
  }
  J.tremor = Math.max(0, J.tremor - dt * 1.4);
}
const num = n => Math.floor(n).toLocaleString('pt-BR'), km = m => (m / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' km';
function acabar() {
  J.fase = 'fim'; const p = Math.floor(J.pontos), novo = p > J.recorde; if (novo) { J.recorde = p; try { localStorage.setItem('musarra-recorde', p); } catch {} }
  $('fimTitulo').textContent = novo ? 'Novo recorde!' : 'Você caiu'; $('fPontos').textContent = num(p); $('fRecorde').textContent = num(J.recorde); $('fDist').textContent = km(J.S); $('fVel').textContent = Math.round(J.vTop * 3.6) + ' km/h'; $('fFinas').textContent = J.finas;
  $('fim').hidden = false; $('hud').hidden = true; $('toque').hidden = true; $('denovo').focus({ preventScroll: true });
}

const olho = new THREE.Vector3(1, 2, 5), alvo = new THREE.Vector3(), tmp = new THREE.Vector3(); let Sant = 0, faseAnt = '';
function desenhar(dt) {
  const dS = J.S - Sant; Sant = J.S; mundo.atualizar(J.S, Math.max(0, dS), J.x); const noite = mundo.est.noite; transito.desenhar(J.S, noite);
  raiz.position.x = J.x; moto.rodaT.rotation.x -= Math.max(0, dS) / .33; moto.rodaF.rotation.x -= Math.max(0, dS) / .36;
  const p = moto.piloto;
  contato.visible = J.fase === 'jogo' || J.fase === 'inicio';
  if (J.fase === 'jogo' || J.fase === 'inicio') {
    inclina.rotation.z = -J.inc; inclina.rotation.y = -J.dir * .05; moto.giro.rotation.y = -J.dir * lerp(.4, .05, Math.min(1, J.v / 14));
    moto.grupo.position.y = calmo ? 0 : Math.sin(J.t * J.rpm / 60 * 6.283) * .0016 + (J.v > 1 ? Math.sin(J.S * .9) * .003 : 0); p.grupo.rotation.z = J.inc * .16; p.cabeca.rotation.z = J.inc * .5; p.cabeca.rotation.y = -J.dir * .22;
  } else if (queda) {
    if (p.grupo.parent !== raiz) raiz.attach(p.grupo);
    const h = 1; p.grupo.rotation.set(-queda.gira, 0, queda.lado * .2); tmp.set(0, h, 0).applyEuler(p.grupo.rotation); p.grupo.position.set(-tmp.x + queda.lado * Math.min(1.1, J.tQueda), lerp(h, .46, Math.min(1, J.tQueda * 1.2)) + queda.py - tmp.y, -queda.pz - tmp.z);
  }
  if (J.fase !== 'queda' && J.fase !== 'fim' && p.grupo.parent !== moto.grupo) { moto.grupo.add(p.grupo); p.grupo.position.set(0, 0, 0); p.grupo.rotation.set(0, 0, 0); p.grupo.scale.set(1, 1, 1); }
  moto.luz.intensity = noite * 260; moto.materiais.lente.emissiveIntensity = .5 + noite * 5; moto.materiais.lanterna.emissiveIntensity = T.baixo && J.fase === 'jogo' ? 6 : .6 + noite * 1.6;

  const k = J.v / VMAX; let fov = 58 + k * k * 24, suave = 9; const retrato = innerWidth < innerHeight; p.cabeca.visible = !(J.fase === 'jogo' && J.camera === 2);
  if (J.fase === 'inicio') { const a = calmo ? 1.1 : 1.0 + Math.sin(J.t * .22) * .45, d = retrato ? 4.6 : 3.7; olho.set(J.x + Math.sin(a) * d, 1.35, -Math.cos(a) * d); alvo.set(J.x + (retrato ? 0 : .95 * Math.cos(a)), retrato ? .1 : .85, retrato ? 0 : .95 * Math.sin(a)); fov = 42; suave = 1e3; }
  else if (J.fase === 'jogo' && J.camera === 2) { olho.set(J.x + J.inc * 1.5, 1.72, .12); alvo.set(J.x + J.inc * 1.7, 1.25, -9); fov += 6; suave = 1e3; }
  else if (J.fase === 'jogo') { const b = J.camera === 1; tmp.set(J.x * .94, (b ? 1.05 : 2.15) - k * .15, (b ? 3.1 : 4.6) - k * .7); alvo.set(J.x * .97 + J.vx * .05, b ? .95 : 1.15, -7); if (faseAnt !== 'jogo') olho.copy(tmp); olho.x = damp(olho.x, tmp.x, suave, dt); olho.y = damp(olho.y, tmp.y, 5, dt); olho.z = damp(olho.z, tmp.z, 5, dt); }
  else { olho.x = damp(olho.x, J.x * .7, 2, dt); olho.y = damp(olho.y, 2.7, 2, dt); olho.z = damp(olho.z, 5.4, 2, dt); alvo.set(J.x, .6, -2.5); fov = 58; }
  faseAnt = J.fase; cam.position.copy(olho); const tr = J.tremor * .12 + (calmo ? 0 : k ** 3 * .008); cam.position.x += (Math.random() - .5) * tr; cam.position.y += (Math.random() - .5) * tr;
  cam.up.set(J.fase === 'jogo' ? J.inc * (J.camera === 2 ? .55 : .14) : 0, 1, 0).normalize(); cam.lookAt(alvo); cam.fov = J.fase === 'inicio' ? fov : damp(cam.fov, fov, 5, dt); cam.updateProjectionMatrix();
  if (J.fase === 'jogo') { $('pontos').textContent = num(J.pontos); $('dist').textContent = km(J.S); $('kmh').textContent = Math.round(J.v * 3.6); $('giro').firstChild.style.transform = `scaleX(${clamp(J.rpm / 5600, 0, 1)})`; $('marcha').textContent = J.marcha + 'ª marcha'; $('contra').hidden = !(J.x < -.2 && J.v > 8); }
  if (J.fase === 'queda') { $('kmh').textContent = Math.round(J.v * 3.6); $('contra').hidden = true; }
  som.quadro(J.rpm, J.acel || 0, J.v, J.fase === 'jogo' || J.fase === 'queda');
  renderer.render(cena, cam);
}
function tamanho() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', tamanho); qualidade(semPlaca ? 3 : 0);

const TECLA = { ArrowUp: 'cima', KeyW: 'cima', ArrowDown: 'baixo', KeyS: 'baixo', ArrowLeft: 'esq', KeyA: 'esq', ArrowRight: 'dir', KeyD: 'dir', Space: 'baixo' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = TECLA[e.code];
  if (k && J.fase === 'jogo' && !J.pausado) { T[k] = true; e.preventDefault(); } if (e.repeat) return;
  if (e.code === 'KeyC') J.camera = (J.camera + 1) % 3; if (e.code === 'KeyM') { const m = som.alternar(); if (J.fase === 'jogo') aviso(m ? 'Som desligado' : 'Som ligado'); } if (e.code === 'KeyP' || e.code === 'Escape') pausar(!J.pausado);
});
addEventListener('keyup', e => { const k = TECLA[e.code]; if (k) T[k] = false; });
addEventListener('blur', () => { for (const k in T) T[k] = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
for (const [id, k] of [['te', 'esq'], ['td', 'dir'], ['tf', 'baixo']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); T[k] = true; }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { T[k] = false; }); }
$('jogar').onclick = $('denovo').onclick = iniciar; $('voltar').onclick = () => pausar(false);

let antes = performance.now(), resto = 0;
function avancar(dt) { if (!J.pausado) { resto += dt; while (resto >= PASSO) { passo(PASSO); resto -= PASSO; } } desenhar(dt); }
function quadro(t) { requestAnimationFrame(quadro); if (window.jogo.manual) return; const dt = Math.min(.05, (t - antes) / 1000); medir(t - antes); antes = t; avancar(Math.max(0, dt)); }
let soma = 0, quadros = 0;
function medir(ms) { if (ms > 1500 || document.hidden || performance.now() < 2500) return; soma += ms; quadros++; if (soma < 1500) return; if (soma / quadros > 31 && nivel < 5) qualidade(nivel + 1); soma = quadros = 0; }
window.jogo = { qualidade, get nivel() { return nivel; }, J, T, iniciar, avancar, transito, cam, olho, renderer, cena, manual: false };
transito.limpar(0); requestAnimationFrame(quadro);
