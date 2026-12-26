export function criarSom() {
  let ctx, saida, motor, ganhoMotor, filtro, ganhoVento, filtroVento, ruido, mudo = false;
  function iniciar() {
    if (ctx) return void ctx.resume();
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); saida = ctx.createGain(); saida.gain.value = mudo ? 0 : .7; const comp = ctx.createDynamicsCompressor(); saida.connect(comp).connect(ctx.destination);
    const sr = ctx.sampleRate, N = Math.floor(sr * .15) * 4, b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0), T = N / 4;
    for (let ciclo = 0; ciclo < 4; ciclo++) for (const [ini, amp] of [[0, 1], [.4375, .86]]) {
      const a = amp * (.93 + Math.random() * .14), i0 = Math.floor((ciclo + ini) * T);
      for (let i = 0; i < T * 1.5; i++) { const t = i / sr; d[(i0 + i) % N] += a * Math.exp(-t * 34) * (Math.sin(2 * Math.PI * (62 * t + 1.1 * (1 - Math.exp(-t * 60)))) * .75 + Math.sin(2 * Math.PI * 131 * t) * .3 + (Math.random() - .5) * .75 * Math.exp(-t * 70)); }
    }
    motor = ctx.createBufferSource(); motor.buffer = b; motor.loop = true; filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 600; ganhoMotor = ctx.createGain(); ganhoMotor.gain.value = 0;
    motor.connect(filtro).connect(ganhoMotor).connect(saida); motor.start();
    ruido = ctx.createBuffer(1, sr * 2, sr); const r = ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    const v = ctx.createBufferSource(); v.buffer = ruido; v.loop = true; filtroVento = ctx.createBiquadFilter(); filtroVento.type = 'bandpass'; filtroVento.Q.value = .5; ganhoVento = ctx.createGain(); ganhoVento.gain.value = 0; v.connect(filtroVento).connect(ganhoVento).connect(saida); v.start();
  }
  function rajada(freq0, freq1, dur, vol, pan = 0) {
    if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = ruido; f.type = 'bandpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(freq0, t); f.frequency.exponentialRampToValueAtTime(freq1, t + dur); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .15); g.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = pan;
    s.connect(f).connect(g).connect(p).connect(saida); s.start(t, Math.random()); s.stop(t + dur);
  }
  return {
    iniciar,
    quadro(rpm, acel, vel, ligado) { if (!ctx) return; const t = ctx.currentTime;
      motor.playbackRate.setTargetAtTime(rpm / 800, t, .05); filtro.frequency.setTargetAtTime(350 + rpm * .28 + acel * 900, t, .08); ganhoMotor.gain.setTargetAtTime(ligado ? .34 + acel * .28 : 0, t, .1);
      ganhoVento.gain.setTargetAtTime(ligado ? (vel / 55) ** 2 * .28 : 0, t, .15); filtroVento.frequency.setTargetAtTime(300 + vel * 16, t, .15); },
    fina(lado) { rajada(1900, 380, .4, .7, lado * .8); }, batida() { rajada(900, 90, .9, 1.4); rajada(3500, 700, .35, .8); },
    alternar() { mudo = !mudo; if (ctx) saida.gain.setTargetAtTime(mudo ? 0 : .7, ctx.currentTime, .02); return mudo; },
    suspender() { ctx?.suspend(); }, retomar() { ctx?.resume(); },
  };
}
