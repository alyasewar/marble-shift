/* Marble Shift — synthesised sound. Everything is generated with Web Audio, no files. */
(function (root) {
  'use strict';

  let ctx = null;
  let master = null;
  let volume = 0.7;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone({ freq, type = 'sine', dur = 0.15, gain = 0.3, delay = 0, slide = 0, attack = 0.004 }) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  let noiseBuf = null;
  function noise({ dur = 0.05, gain = 0.25, freq = 3000, q = 1.2, delay = 0 }) {
    const c = ensure();
    if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const jitter = (n) => n * (0.94 + Math.random() * 0.12);

  const Sfx = {
    unlock() { ensure(); },
    setVolume(v) { volume = v; if (master) master.gain.value = v; },
    setEnabled(on) { enabled = on; },

    // Marble clack: a bright click plus a short glassy ping. More balls = a rolling cluster.
    slide(count = 1) {
      const n = Math.min(count, 5);
      for (let i = 0; i < n; i++) {
        const d = i * 0.028;
        noise({ dur: 0.04, gain: 0.22 - i * 0.02, freq: jitter(3400), q: 2.5, delay: d });
        tone({ freq: jitter(1850), type: 'sine', dur: 0.07, gain: 0.09, delay: d });
      }
      tone({ freq: jitter(180), type: 'triangle', dur: 0.09, gain: 0.08, slide: 0.6 });
    },
    bump() {
      tone({ freq: 120, type: 'triangle', dur: 0.12, gain: 0.18, slide: 0.7 });
      noise({ dur: 0.05, gain: 0.08, freq: 600, q: 0.8 });
    },
    tick() { tone({ freq: 1400, type: 'sine', dur: 0.03, gain: 0.05 }); },
    select() {
      tone({ freq: 660, type: 'triangle', dur: 0.08, gain: 0.12 });
      tone({ freq: 990, type: 'sine', dur: 0.1, gain: 0.07, delay: 0.04 });
    },
    line(n = 0) {
      const base = 523.25 * Math.pow(2, (n % 7) / 12);
      tone({ freq: base, type: 'triangle', dur: 0.25, gain: 0.14 });
      tone({ freq: base * 1.5, type: 'sine', dur: 0.35, gain: 0.08, delay: 0.06 });
    },
    unline() { tone({ freq: 330, type: 'sine', dur: 0.12, gain: 0.06, slide: 0.8 }); },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.14, delay: i * 0.09 });
        tone({ freq: f * 2, type: 'sine', dur: 0.4, gain: 0.04, delay: i * 0.09 + 0.02 });
      });
      tone({ freq: 261.6, type: 'sine', dur: 1.2, gain: 0.12, delay: 0.1 });
    },
    countdown() { tone({ freq: 880, type: 'square', dur: 0.06, gain: 0.05 }); },
    over() {
      [392, 329.6, 261.6].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, gain: 0.12, delay: i * 0.14 }));
    },
  };

  root.Sfx = Sfx;
})(window);
