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

  // ---------- music ----------
  // A slow pattern that never repeats: soft bell notes from a five-note scale
  // over a low chord that changes every eight beats.
  const CHORDS = [[0, 7, 16], [-3, 4, 12], [-7, 5, 9], [-5, 2, 11]];
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  let timer = null, beat = 0, when = 0, step = 4, bus = null;
  const hz = (semi) => 261.63 * Math.pow(2, semi / 12);

  function voice(freq, t, dur, gain, type) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + (dur > 2 ? dur * 0.35 : 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function music(on) {
    if (!on) {
      clearInterval(timer);
      timer = null;
      if (bus) { bus.gain.setTargetAtTime(0, ctx.currentTime, 0.3); bus = null; }
      return;
    }
    if (timer || !ensure()) return;
    bus = ctx.createGain();
    bus.gain.value = 0.5;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 1800;
    bus.connect(soft).connect(master);
    when = ctx.currentTime + 0.3;
    beat = 0;
    const fill = () => {
      while (when < ctx.currentTime + 0.6) {
        const chord = CHORDS[Math.floor(beat / 16) % CHORDS.length];
        if (beat % 16 === 0) chord.forEach((n) => voice(hz(n - 12), when, 9, 0.045, 'triangle'));
        if (Math.random() < (beat % 4 === 0 ? 0.75 : 0.28)) {
          step = Math.max(0, Math.min(SCALE.length - 1, step + Math.floor(Math.random() * 5) - 2));
          const f = hz(SCALE[step] + (beat % 32 > 23 ? 12 : 0));
          voice(f, when, 1.6, 0.09, 'sine');
          voice(f * 3.98, when, 0.25, 0.012, 'sine');
        }
        beat++;
        when += 0.46;
      }
    };
    fill();
    timer = setInterval(fill, 200);
  }

  const Sfx = {
    music,
    unlock() { ensure(); },
    setVolume(v) { volume = v; if (master) master.gain.value = v; },
    setEnabled(on) { enabled = on; },

    // A short roll on the tray, then glass touching glass. More marbles make a longer rattle.
    slide(count = 1, ms = 0) {
      const n = Math.min(count, 5);
      const land = (ms / 1000) * 0.62;
      if (ms) noise({ dur: land + 0.05, gain: 0.035 + n * 0.008, freq: jitter(420), q: 0.9 });
      for (let i = 0; i < n; i++) {
        const d = land + i * 0.024;
        const g = 1 - i * 0.14;
        noise({ dur: 0.018, gain: 0.2 * g, freq: jitter(5200), q: 1.6, delay: d });
        // glass rings at uneven intervals, unlike a string
        tone({ freq: jitter(2350), type: 'sine', dur: 0.075, gain: 0.075 * g, delay: d, attack: 0.001 });
        tone({ freq: jitter(4480), type: 'sine', dur: 0.04, gain: 0.032 * g, delay: d, attack: 0.001 });
      }
      tone({ freq: jitter(170), type: 'sine', dur: 0.07, gain: 0.1, slide: 0.6, delay: land });
    },
    melt(n = 1) {
      for (let i = 0; i < Math.min(n, 4); i++) {
        tone({ freq: jitter(2093 * Math.pow(2, [0, 4, 7, 12][i] / 12)), type: 'sine', dur: 0.45, gain: 0.045, delay: 0.08 + i * 0.07 });
        noise({ dur: 0.12, gain: 0.03, freq: 7000, q: 0.7, delay: 0.06 + i * 0.07 });
      }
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
