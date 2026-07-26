/* sound.js — âm thanh 8-bit tổng hợp bằng WebAudio, không cần file ngoài */

window.Sfx = (function () {
  let ctx = null;
  let enabled = true;

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Một nốt vuông/tam giác ngắn kiểu chip-tune
  function tone(freq, dur = 0.08, type = 'square', vol = 0.16, slide = 0) {
    if (!enabled) return;
    const a = ac();
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, a.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
    gain.gain.setValueAtTime(vol, a.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    osc.connect(gain).connect(a.destination);
    osc.start();
    osc.stop(a.currentTime + dur);
  }

  function noise(dur = 0.15, vol = 0.12) {
    if (!enabled) return;
    const a = ac();
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    const gain = a.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(vol, a.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(gain).connect(a.destination);
    src.start();
  }

  return {
    setEnabled(v) { enabled = v; },
    get enabled() { return enabled; },

    coin()   { tone(988, 0.07); setTimeout(() => tone(1319, 0.22), 70); },
    select() { tone(660, 0.06, 'square', 0.12); },
    move()   { tone(220, 0.03, 'square', 0.05); },
    eat()    { tone(523, 0.05); setTimeout(() => tone(784, 0.08), 50); },
    bounce() { tone(330, 0.05, 'triangle', 0.14); },
    brick()  { tone(440 + Math.random() * 220, 0.06, 'square', 0.12); },
    drop()   { tone(196, 0.09, 'triangle', 0.16); },
    line()   { tone(523, 0.07); setTimeout(() => tone(659, 0.07), 70); setTimeout(() => tone(784, 0.14), 140); },
    score()  { tone(784, 0.08); setTimeout(() => tone(1047, 0.16), 80); },
    over()   { tone(330, 0.16, 'sawtooth', 0.14, -180); setTimeout(() => noise(0.35, 0.08), 120); },
    boom()   { noise(0.2, 0.14); tone(110, 0.18, 'sawtooth', 0.12, -60); }
  };
})();
