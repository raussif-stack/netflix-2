/* NETFLIX 2% — efeitos sonoros originais gerados pela Web Audio API.
   Não baixa áudio externo e não adiciona controles visíveis. */
(() => {
  let contexto = null;
  function obterContexto() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    try { if (!contexto) contexto = new AudioContextCtor(); return contexto; }
    catch { return null; }
  }
  function tom(ctx, frequencia, inicio, duracao, tipo = "sine", volume = .12, destino = null, finalFreq = null) {
    const osc = ctx.createOscillator(), ganho = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(Math.max(20, frequencia), inicio);
    if (finalFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, finalFreq), inicio + duracao);
    ganho.gain.setValueAtTime(.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), inicio + Math.min(.045, duracao * .2));
    ganho.gain.exponentialRampToValueAtTime(.0001, inicio + duracao);
    osc.connect(ganho); ganho.connect(destino || ctx.destination);
    osc.start(inicio); osc.stop(inicio + duracao + .03);
  }
  function ruido(ctx, inicio, duracao, volume = .1, filtroTipo = "bandpass", freq = 1100) {
    const tamanho = Math.max(1, Math.floor(ctx.sampleRate * duracao));
    const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / tamanho) ** 1.4;
    const fonte = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), ganho = ctx.createGain();
    fonte.buffer = buffer; filtro.type = filtroTipo;
    filtro.frequency.setValueAtTime(freq, inicio);
    filtro.frequency.exponentialRampToValueAtTime(Math.max(100, freq * .22), inicio + duracao);
    ganho.gain.setValueAtTime(.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(volume, inicio + .08);
    ganho.gain.exponentialRampToValueAtTime(.0001, inicio + duracao);
    fonte.connect(filtro); filtro.connect(ganho); ganho.connect(ctx.destination);
    fonte.start(inicio); fonte.stop(inicio + duracao + .02);
  }
  function tocar(ctx, tipo) {
    if (ctx.state !== "running") return;
    const t = ctx.currentTime + .035;
    if (tipo === "main") {
      tom(ctx,58,t,1.25,"sine",.24,null,34); ruido(ctx,t+.12,1.6,.09,"lowpass",2400);
      tom(ctx,190,t+.45,1.05,"triangle",.08,null,760); ruido(ctx,t+2.15,.95,.075,"bandpass",2600);
      tom(ctx,880,t+2.42,.55,"sine",.045,null,440); tom(ctx,72,t+3.45,.85,"sine",.19,null,42);
    } else if (tipo === "episode-open") {
      tom(ctx,48,t,1.2,"sine",.25,null,29); ruido(ctx,t+.15,2.4,.11,"bandpass",1800);
      tom(ctx,110,t+1.4,2.5,"triangle",.07,null,520); ruido(ctx,t+3.65,1.1,.18,"highpass",900);
      tom(ctx,64,t+4.15,.9,"sine",.22,null,34); tom(ctx,440,t+6.1,1.5,"sine",.035,null,660);
      tom(ctx,78,t+10.4,.9,"sine",.14,null,42);
    } else if (tipo === "episode-close") {
      tom(ctx,62,t,1.1,"sine",.2,null,36); ruido(ctx,t+.18,2.5,.12,"bandpass",1700);
      tom(ctx,330,t+1.1,1.7,"triangle",.055,null,110); tom(ctx,52,t+3.1,1.2,"sine",.2,null,30);
    }
  }
  function play(tipo = "main") {
    const ctx = obterContexto();
    if (!ctx) return false;
    if (ctx.state === "running") { tocar(ctx, tipo); return true; }
    // Alguns navegadores suspendem Web Audio até a primeira interação. Não há
    // botão de som; tentamos a reprodução automática e falhamos silenciosamente.
    try {
      const retomada = ctx.resume();
      if (retomada && typeof retomada.then === "function") {
        retomada.then(() => { if (ctx.state === "running") tocar(ctx, tipo); }).catch(() => {});
        return true;
      }
    } catch {}
    return false;
  }
  window.Netflix2CinematicAudio = { play };
})();
