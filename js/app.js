/* Marble Shift — UI, input, modes, persistence. */
(function () {
  'use strict';

  const E = window.Engine;
  const Sfx = window.Sfx;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;

  // ====================================================================
  // Data
  // ====================================================================
  const PALETTES = {
    toy: { name: 'Toy box', colors: ['#ef5b8c', '#2f9fe6', '#c8322f', '#1f8a55', '#f6a823', '#7c5cd6', '#16b0b0', '#ece6d8', '#4a525d'],
      names: ['Pink', 'Blue', 'Red', 'Green', 'Amber', 'Violet', 'Teal', 'Ivory', 'Slate'] },
    vivid: { name: 'Vivid', colors: ['#ff3b5c', '#2d7dff', '#ffd60a', '#00c46a', '#ff7a00', '#b14cff', '#00d1d1', '#f5f5f5', '#2b2b2b'],
      names: ['Red', 'Blue', 'Yellow', 'Green', 'Orange', 'Purple', 'Cyan', 'White', 'Black'] },
    pastel: { name: 'Pastel', colors: ['#f49ac1', '#8ec5f5', '#f7d488', '#9fdcb0', '#f7b199', '#c3aef2', '#94dcd8', '#f3eee6', '#b4bac5'],
      names: ['Rose', 'Sky', 'Butter', 'Mint', 'Peach', 'Lilac', 'Aqua', 'Cream', 'Fog'] },
    okabe: { name: 'Colour-blind safe', colors: ['#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7', '#1a1a1a', '#bdbdbd'],
      names: ['Orange', 'Sky blue', 'Bluish green', 'Yellow', 'Blue', 'Vermilion', 'Reddish purple', 'Black', 'Grey'] },
    gems: { name: 'Gemstones', colors: ['#d4145a', '#1f4fbf', '#2fb36b', '#f2b84b', '#8e5bd1', '#2ccfc0', '#f1ece4', '#2e3236', '#ff7f50'],
      names: ['Ruby', 'Sapphire', 'Emerald', 'Topaz', 'Amethyst', 'Turquoise', 'Pearl', 'Onyx', 'Coral'] },
    snooker: { name: 'Snooker', colors: ['#c8102e', '#f2d100', '#0a7c3a', '#7b4a2a', '#1d4fc4', '#f08ab4', '#151515', '#f5f2e8', '#ff7a1a'],
      names: ['Red', 'Yellow', 'Green', 'Brown', 'Blue', 'Pink', 'Black', 'White', 'Orange'] },
    custom: { name: 'Custom', colors: null, names: null },
  };

  const SKINS = [
    { id: 'auto', name: 'Automatic', bg: 'linear-gradient(90deg,#0f1216 50%,#e9ece8 50%)', tray: '#14181d', edge: 'rgba(255,255,255,.15)', accent: '#f6a823' },
    { id: 'smoke', name: 'Smoke', bg: '#0f1216', tray: '#0b0d10', edge: 'rgba(255,255,255,.14)', accent: '#f6a823' },
    { id: 'daylight', name: 'Daylight', bg: '#e9ece8', tray: '#1c2128', edge: 'rgba(0,0,0,.2)', accent: '#2563d6' },
    { id: 'baize', name: 'Baize', bg: '#0d3324', tray: '#5a2c1a', edge: 'rgba(255,220,170,.2)', accent: '#d9ad52' },
    { id: 'arcade', name: 'Arcade', bg: '#0a0616', tray: '#0d0820', edge: '#38e1ff', accent: '#ff3ea5' },
    { id: 'sorbet', name: 'Sorbet', bg: '#fbe8e4', tray: '#fff7f3', edge: 'rgba(150,80,90,.3)', accent: '#c23a6b' },
    { id: 'zellige', name: 'Zellige', bg: '#efe6d6', tray: '#154c5a', edge: 'rgba(20,76,90,.28)', accent: '#c75a2a' },
    { id: 'abyss', name: 'Abyss', bg: '#06131f', tray: '#091c2b', edge: 'rgba(45,226,198,.28)', accent: '#2de2c6' },
    { id: 'orbit', name: 'Orbit', bg: '#0b0a12', tray: '#171522', edge: 'rgba(233,180,86,.3)', accent: '#e9b456' },
  ];
  const THEME_COLOR = { smoke: '#0f1216', daylight: '#e9ece8', baize: '#0d3324', arcade: '#0a0616', sorbet: '#fbe8e4', zellige: '#efe6d6', abyss: '#06131f', orbit: '#0b0a12' };

  // Symbols for colour-blind mode (24×24 viewBox)
  const SYMBOLS = [
    'M12 5a7 7 0 1 1 0 14a7 7 0 1 1 0-14z',
    'M12 4l8 15H4z',
    'M5 5h14v14H5z',
    'M12 3l9 9-9 9-9-9z',
    'M12 3l2.6 6.1 6.4.5-4.9 4.2 1.5 6.4L12 16.8 6.4 20.2l1.5-6.4L3 9.6l6.4-.5z',
    'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    'M12 3l8 4.5v9L12 21l-8-4.5v-9z',
    'M12 20s-8-5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20z',
    'M6 4l6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6-6-6z',
  ];

  const SIZES = [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9]];

  const WORLDS = window.Worlds;
  const LEVELS = WORLDS.flatMap((w, wi) => w.levels.map((l, i) => Object.assign({ world: wi, place: i }, l)));

  const MODES = {
    journey: { name: 'Journey' },
    classic: { name: 'Classic' },
    rush: { name: 'Rush' },
    daily: { name: 'Daily' },
    zen: { name: 'Zen' },
  };

  const DEFAULT_SETTINGS = {
    skin: 'auto',
    ballStyle: 'glass',
    speed: 150,
    rails: true,
    reducedMotion: false,
    palette: 'toy',
    custom: PALETTES.toy.colors.slice(),
    symbols: false,
    goal: 'any',
    shuffle: 'full',
    rushSeconds: 120,
    undoCost: true,
    arrows: 'ball',
    sound: true,
    music: false,
    volume: 70,
    haptics: true,
  };

  // ====================================================================
  // Storage (all reads and writes guarded: private windows can throw)
  // ====================================================================
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('marbleshift:' + key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('marbleshift:' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    },
    del(key) {
      try { localStorage.removeItem('marbleshift:' + key); } catch (e) { /* ignore */ }
    },
  };

  const emptyStats = () => ({ played: 0, solved: 0, moves: 0, seconds: 0, bySize: {}, rush: {}, daily: {}, streak: 0, lastDaily: null });

  // v2: the goal used to default to rows only. Columns now count too.
  const storedSettings = store.get('settings', {});
  if (!storedSettings.v || storedSettings.v < 2) {
    if (storedSettings.goal === 'rows') storedSettings.goal = 'any';
    storedSettings.v = 2;
  }
  // v3: marbles are drawn in glass. Glossy was the old default, so move it over.
  if (storedSettings.v < 3) {
    if (storedSettings.ballStyle === 'glossy') storedSettings.ballStyle = 'glass';
    storedSettings.v = 3;
  }
  const settings = Object.assign({}, DEFAULT_SETTINGS, storedSettings, { v: 3 });
  store.set('settings', settings);
  let stats = Object.assign(emptyStats(), store.get('stats', {}));
  // at: the level picked on the menu. done: best stars and moves for each level.
  const journey = Object.assign({ at: 1, done: {} }, store.get('journey', {}));
  const saveJourney = () => store.set('journey', journey);
  // Three unsolved levels are always open, so one hard board never blocks you.
  function levelOpen(n) {
    let waiting = 0;
    for (let k = 1; k < n; k++) if (!journey.done[k]) waiting++;
    return waiting < 3;
  }
  const nextLevel = () => { for (let k = 1; k <= LEVELS.length; k++) if (!journey.done[k]) return k; return LEVELS.length; };
  const saveSettings = () => store.set('settings', settings);
  const saveStats = () => store.set('stats', stats);

  // ====================================================================
  // Helpers
  // ====================================================================
  const fmtTime = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
  };
  const fmtNum = (n) => Number(n).toLocaleString('en-US');
  const sizeKey = (r, c) => `${r}×${c}`;
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reducedMotion = () => settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paletteColors() {
    return settings.palette === 'custom' ? settings.custom : PALETTES[settings.palette].colors;
  }
  function colorName(i) {
    const p = PALETTES[settings.palette];
    return p && p.names ? p.names[i] : `Colour ${i + 1}`;
  }
  function isLight(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 170;
  }

  function haptic(ms) {
    if (settings.haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  }

  function announce(text) {
    const sr = $('#sr');
    sr.textContent = '';
    setTimeout(() => { sr.textContent = text; }, 30);
  }

  function toast(text, ms = 1800) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, ms);
  }

  // ====================================================================
  // Board view (used by the game and by the home-screen demo)
  // ====================================================================
  const PAD = 0.24; // tray margin around the marbles, in slots
  const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const light = { x: 0, y: 0, tx: 0, ty: 0 };
  let trayRgb = [0.04, 0.05, 0.06];

  class BoardView {
    constructor(el, opts = {}) {
      this.el = el;
      this.interactive = !!opts.interactive;
      this.onPush = opts.onPush || null;
      this.onSwipe = opts.onSwipe || null;
      this.canDrag = opts.canDrag || (() => true);
      this.balls = new Map();
      this.motion = new Map();
      this.sockets = [];
      this.state = null;
      this.cursorId = null;
      this.pitch = 60;
      this.drag = null;
      this.running = false;
      this.last = 0;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'glass';
      this.canvas.setAttribute('aria-hidden', 'true');
      this.glass = null;
      this.glassTried = false;
      el.dataset.interactive = String(this.interactive);
      el.setAttribute('role', 'group');
      if (this.interactive) this.bindPointer();
    }

    // Switch between drawn glass and the plain CSS finishes.
    applyFinish() {
      const want = settings.ballStyle === 'glass';
      if (want && !this.glassTried) {
        this.glassTried = true;
        this.glass = window.Glass ? window.Glass.create(this.canvas, () => this.wake()) : null;
      }
      this.useGlass = want && !!this.glass;
      this.el.dataset.glass = this.useGlass ? 'on' : 'off';
      this.wake();
    }

    setPitch(pitch) {
      this.pitch = pitch;
      this.wake();
    }

    build(state, opts = {}) {
      this.state = state;
      this.drag = null;
      this.el.innerHTML = '';
      this.balls.clear();
      this.motion.clear();
      this.sockets = [];
      this.cursorId = null;
      this.el.style.setProperty('--rows', state.rows);
      this.el.style.setProperty('--cols', state.cols);
      const frag = document.createDocumentFragment();
      for (let i = 0; i < state.cells.length; i++) {
        const [r, c] = E.toRC(state, i);
        const s = document.createElement('div');
        s.className = E.isPeg(state, i) ? 'socket peg' : 'socket';
        s.style.setProperty('--x', c);
        s.style.setProperty('--y', r);
        this.sockets.push(s);
        frag.appendChild(s);
      }
      frag.appendChild(this.canvas);
      state.cells.forEach((b, i) => {
        if (!b) return;
        const [r, c] = E.toRC(state, i);
        const el = document.createElement(this.interactive ? 'button' : 'div');
        el.className = 'ball';
        if (this.interactive) { el.type = 'button'; el.tabIndex = -1; }
        el.dataset.id = b.id;
        el.style.setProperty('--c', `var(--p${b.color})`);
        el.innerHTML = '<span class="orb"><span class="mark"></span></span>';
        this.balls.set(b.id, el);
        this.motion.set(b.id, {
          x: c, y: r, fx: c, fy: r, tx: c, ty: r, lx: c, ly: r, t0: 0, dur: 0, moving: false,
          q: window.Glass ? window.Glass.randomTurn(Math.random) : null,
          seed: Math.random(), hot: 0, frost: b.frost ? 1 : 0, thaw: 0, effects: [],
        });
        frag.appendChild(el);
      });
      this.el.appendChild(frag);
      this.sync();
      this.refreshMarks();
      if (opts.deal && !reducedMotion()) {
        const ids = [...this.motion.keys()];
        this.animateClass(ids, 'deal', (id) => {
          const m = this.motion.get(id);
          return (m.tx + m.ty) * 28;
        }, 1000);
      }
      this.wake();
    }

    refreshMarks() {
      const colors = paletteColors();
      const show = settings.symbols;
      for (const [id, el] of this.balls) {
        const b = this.findBall(id);
        const mark = el.querySelector('.mark');
        if (!b || !show || b.frost) { mark.innerHTML = ''; continue; }
        mark.className = 'mark' + (isLight(colors[b.color]) ? ' dark' : '');
        mark.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SYMBOLS[b.color]}"/></svg>`;
      }
      this.wake();
    }

    findBall(id) {
      for (const b of this.state.cells) if (b && b.id === id) return b;
      return null;
    }

    indexOf(id) {
      return this.state.cells.findIndex((b) => b && b.id === id);
    }

    // Send every marble to where the board says it belongs.
    sync() {
      const s = this.state;
      const now = performance.now();
      const movable = this.interactive ? new Set(E.movableIndices(s)) : null;
      s.cells.forEach((b, i) => {
        if (!b) return;
        const el = this.balls.get(b.id);
        const m = this.motion.get(b.id);
        const [r, c] = E.toRC(s, i);
        if (m.tx !== c || m.ty !== r || Math.abs(m.x - c) + Math.abs(m.y - r) > 1e-4) {
          const far = Math.abs(m.x - c) + Math.abs(m.y - r);
          Object.assign(m, { fx: m.x, fy: m.y, tx: c, ty: r, t0: now, moving: true });
          m.dur = reducedMotion() ? 1 : settings.speed * Math.max(0.45, Math.min(1, far));
        }
        el.classList.toggle('frosted', !!b.frost);
        if (!b.frost && m.frost === 1 && !m.thaw) m.thaw = now;
        if (this.interactive) {
          const can = movable.has(i);
          el.classList.toggle('can', can);
          el.setAttribute('aria-label', `${b.frost ? 'Frosted' : colorName(b.color)} marble, row ${r + 1}, column ${c + 1}${can ? ', can slide' : ''}`);
          el.setAttribute('aria-disabled', String(!can));
        }
      });
      this.sockets.forEach((sk, i) => sk.classList.toggle('gap', i === s.hole));
      if (this.cursorId != null) {
        const idx = this.indexOf(this.cursorId);
        if (idx < 0 || !E.canPush(s, idx)) this.setCursor(null);
      }
      this.wake();
    }

    // ---------- movement: one loop drives both the glass and the plain finishes ----------
    wake() {
      if (this.running || !this.state) return;
      this.running = true;
      this.last = 0;
      requestAnimationFrame((t) => this.step(t));
    }

    step(now) {
      this.running = false;
      if (!this.state || !this.el.offsetParent) return;
      const dt = this.last ? Math.min(50, now - this.last) : 16;
      let busy = false;
      const still = reducedMotion();

      light.x += (light.tx - light.x) * Math.min(1, dt * 0.008);
      light.y += (light.ty - light.y) * Math.min(1, dt * 0.008);
      if (this.useGlass && Math.abs(light.tx - light.x) + Math.abs(light.ty - light.y) > 0.004) busy = true;

      const colors = this.useGlass ? paletteColors().map(hexRgb) : null;
      const list = [];
      for (const [id, m] of this.motion) {
        const el = this.balls.get(id);
        if (m.moving) {
          const t = Math.max(0, Math.min(1, (now - m.t0) / m.dur));
          // quick off the mark, then it drops into the socket with a small rock
          const k = t >= 1 ? 1 : 1 + 1.9 * Math.pow(t - 1, 3) + 0.9 * Math.pow(t - 1, 2);
          m.x = m.fx + (m.tx - m.fx) * k;
          m.y = m.fy + (m.ty - m.fy) * k;
          if (t >= 1) m.moving = false; else busy = true;
        }
        const dx = m.x - m.lx, dy = m.y - m.ly;
        if (dx || dy) {
          if (m.q) m.q = window.Glass.roll(m.q, dx, dy);
          m.lx = m.x; m.ly = m.y;
          el.style.setProperty('--x', m.x.toFixed(4));
          el.style.setProperty('--y', m.y.toFixed(4));
        } else if (!m.placed) {
          el.style.setProperty('--x', m.x);
          el.style.setProperty('--y', m.y);
          m.placed = true;
        }
        if (m.thaw) {
          m.frost = still ? 0 : Math.max(0.001, 1 - (now - m.thaw) / 650);
          if (m.frost <= 0.001) { m.frost = 0; m.thaw = 0; } else busy = true;
        }
        if (!this.useGlass) continue;

        const want = el.classList.contains('will-move') ? 1 : 0;
        m.hot += (want - m.hot) * Math.min(1, dt * 0.02);
        if (Math.abs(want - m.hot) > 0.01) busy = true; else m.hot = want;
        let { x, y } = m, scale = 1, lift = 0, glow = m.hot * 0.28;
        if (el.classList.contains('hint')) { glow += 0.3 + 0.3 * Math.sin(now / 220); busy = !still || busy; }
        m.effects = m.effects.filter((fx) => now < fx.t0 + fx.dur);
        for (const fx of m.effects) {
          busy = true;
          const t = (now - fx.t0) / fx.dur;
          if (t < 0) { if (fx.type === 'deal') scale = 0; continue; }
          const arc = Math.sin(Math.PI * t);
          if (fx.type === 'cheer') { lift = arc * 0.24; scale = 1 + arc * 0.1; m.q = window.Glass.roll(m.q, 0.03, -0.02); }
          if (fx.type === 'line-done') { glow += arc * 0.9; scale = 1 + arc * 0.05; }
          if (fx.type === 'bump') x += Math.sin(t * Math.PI * 3) * 0.05 * (1 - t);
          if (fx.type === 'deal') { lift = (1 - t) * (1 - t) * 0.7; scale = Math.min(1, 0.4 + t * 1.4); }
        }
        const b = this.findBall(id);
        if (scale > 0) list.push({ x, y, scale, lift, rgb: colors[b.color], seed: m.seed, q: m.q, glow, frost: m.frost, dim: 0 });
      }
      if (this.useGlass) {
        this.glass.draw(list, { rows: this.state.rows, cols: this.state.cols, pitch: this.pitch, pad: PAD, light: [light.x, light.y], tray: trayRgb });
      }
      if (busy) {
        this.last = now;
        this.running = true;
        requestAnimationFrame((t) => this.step(t));
      }
    }

    setCursor(id) {
      if (this.cursorId != null) {
        const prev = this.balls.get(this.cursorId);
        if (prev) prev.classList.remove('cursor');
      }
      this.cursorId = id;
      if (id != null) {
        const el = this.balls.get(id);
        el.classList.add('cursor');
        el.focus({ preventScroll: true });
      }
    }

    cycleCursor(dir) {
      const movable = E.movableIndices(this.state);
      if (!movable.length) return;
      // order: by distance to the gap, then reading order, so Tab starts with the neighbours
      const [hr, hc] = E.toRC(this.state, this.state.hole);
      movable.sort((a, b) => {
        const [ar, ac] = E.toRC(this.state, a);
        const [br, bc] = E.toRC(this.state, b);
        const da = Math.abs(ar - hr) + Math.abs(ac - hc);
        const db = Math.abs(br - hr) + Math.abs(bc - hc);
        return da - db || a - b;
      });
      const ids = movable.map((i) => this.state.cells[i].id);
      let pos = ids.indexOf(this.cursorId);
      pos = pos < 0 ? (dir > 0 ? 0 : ids.length - 1) : (pos + dir + ids.length) % ids.length;
      this.setCursor(ids[pos]);
      this.previewLine(this.indexOf(ids[pos]));
      Sfx.tick();
    }

    // Every marble that would roll if the one at idx were pushed, nearest the hand first.
    lineFrom(idx) {
      const s = this.state;
      if (idx < 0 || !E.canPush(s, idx)) return [];
      const [r, c] = E.toRC(s, idx);
      const [hr, hc] = E.toRC(s, s.hole);
      const step = r === hr ? Math.sign(hc - c) : Math.sign(hr - r) * s.cols;
      const ids = [];
      for (let k = idx; k !== s.hole; k += step) ids.push(s.cells[k].id);
      return ids;
    }

    previewLine(idx) {
      this.clearPreview();
      for (const id of this.lineFrom(idx)) this.balls.get(id).classList.add('will-move');
      this.wake();
    }

    clearPreview() {
      for (const el of this.el.querySelectorAll('.will-move')) el.classList.remove('will-move');
      this.wake();
    }

    showHint(idx) {
      this.clearHint();
      const line = this.lineFrom(idx);
      if (line.length) this.balls.get(line[0]).classList.add('hint');
      this.sockets[this.state.hole].classList.add('hint-to');
      this.wake();
    }

    clearHint() {
      for (const el of this.el.querySelectorAll('.hint, .hint-to')) el.classList.remove('hint', 'hint-to');
    }

    animateClass(ids, cls, delayFn, duration) {
      const length = { cheer: 620, 'line-done': 560, bump: 260, deal: 380 }[cls];
      const now = performance.now();
      ids.forEach((id, n) => {
        const el = this.balls.get(id);
        if (!el) return;
        const delay = delayFn ? delayFn(id, n) : 0;
        if (this.useGlass) {
          this.motion.get(id).effects.push({ type: cls, t0: now + delay, dur: length });
          return;
        }
        el.style.setProperty('--d', `${delay}ms`);
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
        setTimeout(() => el.classList.remove(cls), duration);
      });
      this.wake();
    }

    // Press a marble and it follows your finger toward the gap, taking its line
    // with it. A tap pushes; letting go early rolls it back.
    bindPointer() {
      let start = null;
      const along = (e) => {
        const dx = (e.clientX - start.x) / this.pitch;
        const dy = (e.clientY - start.y) / this.pitch;
        return dx * start.dir[0] + dy * start.dir[1];
      };
      this.el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        Sfx.unlock();
        const ballEl = e.target.closest('.ball');
        try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        start = { x: e.clientX, y: e.clientY, id: ballEl ? Number(ballEl.dataset.id) : null, pid: e.pointerId, line: [], dir: [0, 0], far: 0, d: 0, v: 0, t: e.timeStamp };
        if (start.id == null || !this.canDrag()) return;
        const idx = this.indexOf(start.id);
        start.line = this.lineFrom(idx);
        if (!start.line.length) return;
        const [r, c] = E.toRC(this.state, idx);
        const [hr, hc] = E.toRC(this.state, this.state.hole);
        start.dir = [Math.sign(hc - c), Math.sign(hr - r)];
      });
      this.el.addEventListener('pointermove', (e) => {
        if (!start || e.pointerId !== start.pid) return;
        start.far = Math.max(start.far, Math.hypot(e.clientX - start.x, e.clientY - start.y));
        if (!start.line.length || start.far < 5) return;
        const d = clamp(along(e), 0, 1);
        const gap = Math.max(1, e.timeStamp - start.t);
        start.v = start.v * 0.6 + ((d - start.d) / gap) * 0.4;
        start.d = d;
        start.t = e.timeStamp;
        for (const id of start.line) {
          const m = this.motion.get(id);
          m.moving = false;
          m.x = m.tx + start.dir[0] * d;
          m.y = m.ty + start.dir[1] * d;
        }
        this.wake();
      });
      const finish = (e, cancelled) => {
        if (!start || e.pointerId !== start.pid) return;
        const s = start;
        start = null;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (cancelled) { this.sync(); return; }
        if (s.far < 8) {
          if (s.id != null && this.onPush) this.onPush(this.indexOf(s.id));
        } else if (s.d > 0.02) {
          if (s.d > 0.42 || (s.v > 0.0022 && s.d > 0.1)) this.onPush(this.indexOf(s.id));
        } else if (Math.hypot(dx, dy) > Math.max(18, this.pitch * 0.3) && this.onSwipe) {
          this.onSwipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        }
        this.sync();
      };
      this.el.addEventListener('pointerup', (e) => finish(e, false));
      this.el.addEventListener('pointercancel', (e) => finish(e, true));
      this.el.addEventListener('click', (e) => e.preventDefault());
      this.el.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'mouse' || start) return;
        const ballEl = e.target.closest('.ball');
        if (ballEl) this.previewLine(this.indexOf(Number(ballEl.dataset.id)));
      });
      this.el.addEventListener('pointerleave', () => this.clearPreview());
    }
  }

  // The window reflected in the glass leans a little toward the pointer.
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reducedMotion() || settings.ballStyle !== 'glass') return;
    light.tx = (e.clientX / innerWidth - 0.5) * 1.1;
    light.ty = (0.5 - e.clientY / innerHeight) * 0.8;
    const view = app.screen === 'game' ? gameView : demo.view;
    if (view) view.wake();
  }, { passive: true });

  // ====================================================================
  // Apply settings
  // ====================================================================
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  function resolvedSkin() {
    if (settings.skin !== 'auto') return settings.skin;
    // each Journey world has its own room
    if (app.screen === 'game' ? game && game.level : app.mode === 'journey') {
      return WORLDS[LEVELS[(game && game.level || journey.at) - 1].world].skin;
    }
    return systemDark.matches ? 'smoke' : 'daylight';
  }
  function applySkin() {
    const skin = resolvedSkin();
    root.dataset.skin = skin;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[skin]);
    trayRgb = hexRgb(getComputedStyle(root).getPropertyValue('--tray').trim() || '#0b0d10').map((v) => Math.pow(v, 2.2));
    if (gameView) gameView.wake();
    if (demo.view) demo.view.wake();
  }
  function applyPalette() {
    paletteColors().forEach((c, i) => root.style.setProperty(`--p${i}`, c));
    gameView && gameView.state && gameView.refreshMarks();
    demo.view && demo.view.state && demo.view.refreshMarks();
    if (gameView && gameView.state) gameView.sync();
  }
  function applyAll() {
    applySkin();
    applyPalette();
    if (gameView) gameView.applyFinish();
    if (demo.view) demo.view.applyFinish();
    const glassFailed = settings.ballStyle === 'glass' && gameView && !gameView.useGlass;
    root.dataset.balls = glassFailed ? 'glossy' : settings.ballStyle;
    root.style.setProperty('--speed', `${settings.speed}ms`);
    root.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
    Sfx.setEnabled(settings.sound);
    Sfx.setVolume(settings.volume / 100);
    syncMusic();
    if (game) { applyGoalToGame(); updateRails(); layoutGame(); }
    if (app.screen === 'home') refreshHome();
  }
  systemDark.addEventListener('change', applySkin);

  // ====================================================================
  // Screens & overlays
  // ====================================================================
  const app = { screen: 'home', mode: 'journey', size: { rows: 5, cols: 5, custom: false }, overlays: [], lastFocus: [] };

  function showScreen(name) {
    app.screen = name;
    $('#screen-home').hidden = name !== 'home';
    $('#screen-game').hidden = name !== 'game';
    if (name === 'home') { refreshHome(); startDemo(); }
    else stopDemo();
    applySkin();
    syncMusic();
  }

  function topOverlay() { return app.overlays[app.overlays.length - 1] || null; }

  function openOverlay(id, focusSel) {
    const el = $('#' + id);
    if (!el.hidden) return;
    app.lastFocus.push(document.activeElement);
    app.overlays.push(id);
    el.hidden = false;
    const target = (focusSel && $(focusSel, el)) || $('.menu-item.primary, [role="tab"][aria-selected="true"], button', el);
    if (target) target.focus({ preventScroll: true });
    Sfx.select();
  }

  function closeOverlay(id) {
    id = id || topOverlay();
    if (!id) return;
    const el = $('#' + id);
    el.hidden = true;
    app.overlays = app.overlays.filter((o) => o !== id);
    const prev = app.lastFocus.pop();
    if (prev && document.contains(prev) && !prev.closest('[hidden]')) prev.focus({ preventScroll: true });
    if (id === 'ov-pause' && game && !game.done) resumeGame();
    if (id === 'ov-settings' && game && !game.done && app.screen === 'game' && E.isSolved(game.state, game.goal)) {
      while (app.overlays.length) closeOverlay();
      setTimeout(() => { if (game && !game.done && E.isSolved(game.state, game.goal)) onSolved(); }, 250);
    }
  }

  let confirmResolve = null;
  function confirmAction({ title, text, yes }) {
    $('#confirm-title').textContent = title;
    $('#confirm-text').textContent = text;
    $('#confirm-yes').textContent = yes;
    openOverlay('ov-confirm', '[data-act="no"]');
    return new Promise((res) => { confirmResolve = res; });
  }
  function settleConfirm(v) {
    if (!confirmResolve) return;
    const r = confirmResolve;
    confirmResolve = null;
    closeOverlay('ov-confirm');
    r(v);
  }

  // ====================================================================
  // Home
  // ====================================================================
  const SIZE_KEYS = SIZES.map(([r, c]) => `${r}x${c}`).concat('custom');
  const MODE_ORDER = ['journey', 'classic', 'rush', 'daily', 'zen'];

  function bindHome() {
    $('#size-prev').addEventListener('click', () => cycleSize(-1));
    $('#size-next').addEventListener('click', () => cycleSize(1));
  }

  function setSize(rows, cols, custom) {
    rows = clamp(Math.round(rows) || 5, 3, 9);
    cols = clamp(Math.round(cols) || 5, 3, 10);
    app.size = { rows, cols, custom: !!custom };
    store.set('size', app.size);
    refreshHome();
  }

  function cycleSize(dir) {
    if (app.mode === 'daily') { Sfx.bump(); return; }
    if (app.mode === 'journey') {
      const n = journey.at + dir;
      if (n < 1 || n > LEVELS.length || !levelOpen(n)) { Sfx.bump(); return; }
      pickLevel(n);
      Sfx.tick();
      return;
    }
    const cur = app.size.custom ? 'custom' : `${app.size.rows}x${app.size.cols}`;
    let i = SIZE_KEYS.indexOf(cur);
    const next = clamp((i < 0 ? 2 : i) + dir, 0, SIZE_KEYS.length - 1);
    if (next === i) { Sfx.bump(); return; }
    const k = SIZE_KEYS[next];
    if (k === 'custom') setSize(+$('#custom-rows').value || 5, +$('#custom-cols').value || 6, true);
    else { const [r, c] = k.split('x').map(Number); setSize(r, c, false); }
    Sfx.tick();
  }

  function pickLevel(n) {
    journey.at = n;
    saveJourney();
    refreshHome();
    applySkin();
  }

  function setMode(mode) {
    app.mode = mode;
    $(`#mode-${mode}`).checked = true;
    store.set('mode', mode);
    refreshHome();
    applySkin();
  }

  function cycleMode(dir) {
    const i = MODE_ORDER.indexOf(app.mode);
    const next = MODE_ORDER[(i + dir + MODE_ORDER.length) % MODE_ORDER.length];
    setMode(next);
    Sfx.tick();
  }

  function homeSize() {
    return app.mode === 'daily' || app.mode === 'journey' ? { rows: 5, cols: 5 } : app.size;
  }

  function refreshHome() {
    const daily = app.mode === 'daily';
    const { rows, cols } = homeSize();
    const key = sizeKey(rows, cols);
    const cur = app.size.custom ? 'custom' : `${app.size.rows}x${app.size.cols}`;
    const idx = SIZE_KEYS.indexOf(cur);

    const trip = app.mode === 'journey';
    $('#size-label').textContent = trip ? 'Level' : 'Board';
    $('#size-value').textContent = trip ? journey.at : key;
    $('#size-prev').disabled = trip ? journey.at <= 1 : daily || idx <= 0;
    $('#size-next').disabled = trip ? journey.at >= LEVELS.length || !levelOpen(journey.at + 1) : daily || idx >= SIZE_KEYS.length - 1;
    $('#size-prev').setAttribute('aria-label', trip ? 'Previous level' : 'Smaller board');
    $('#size-next').setAttribute('aria-label', trip ? 'Next level' : 'Bigger board');
    $('#btn-levels').hidden = !trip;
    $('#size-row').classList.toggle('locked', daily);
    $('#size-custom').hidden = daily || trip || !app.size.custom;
    if (app.size.custom) { $('#custom-rows').value = app.size.rows; $('#custom-cols').value = app.size.cols; }

    const solvedLevels = Object.keys(journey.done).length;
    const here = LEVELS[journey.at - 1];
    $('#best-journey').textContent = solvedLevels
      ? `${solvedLevels} of ${LEVELS.length} solved · ${totalStars()} of ${LEVELS.length * 3} stars`
      : `World ${here.world + 1}: ${WORLDS[here.world].name}`;

    // a short record line under the selected mode
    const rec = stats.bySize[key];
    $('#best-classic').textContent = rec && rec.bestTime != null
      ? `Best on ${key}: ${fmtTime(rec.bestTime)} · ${fmtNum(rec.bestMoves)} moves`
      : `No ${key} record yet`;
    const rushRec = stats.rush[`${key} · ${settings.rushSeconds / 60}m`];
    $('#best-rush').textContent = rushRec
      ? `Best: ${fmtNum(rushRec.score)} points · ${rushRec.boards} boards`
      : `${settings.rushSeconds / 60} min clock · no record yet`;
    const done = stats.daily[todayKey()];
    $('#best-daily').textContent = done
      ? `Solved today in ${fmtTime(done.time)} · streak ${stats.streak}`
      : (stats.streak ? `Streak ${stats.streak}. Keep it going today.` : "Today's board is ready");
    $('#best-zen').textContent = stats.solved ? `${fmtNum(stats.solved)} boards solved so far` : '';

    const saved = store.get('save', null);
    const btn = $('#btn-continue');
    if (saved && saved.mode !== 'rush' && !(game && app.screen === 'game')) {
      btn.hidden = false;
      $('#continue-meta').textContent = `${saved.level ? `Level ${saved.level}` : `${MODES[saved.mode].name} · ${sizeKey(saved.board.rows, saved.board.cols)}`} · ${saved.moves} ${saved.moves === 1 ? 'move' : 'moves'}`;
    } else btn.hidden = true;

    if (app.screen === 'home') syncDemoSize();
  }

  // ---------- home demo: scrambles itself, then solves itself, on loop ----------
  // It alternates between finishing by rows and by columns on square boards,
  // so the goal is obvious before anyone reads a word.
  const demo = { view: null, timer: null, queue: [], phase: 'idle', axis: 'rows', rows: 0, cols: 0 };

  function demoCaption(text) {
    $('#demo-caption').innerHTML = text;
  }

  function syncDemoSize() {
    const { rows, cols } = homeSize();
    if (!demo.view) { demo.view = new BoardView($('#demo-board')); demo.view.applyFinish(); }
    const kind = app.mode === 'journey' ? 'journey' : 'plain';
    if (demo.kind !== kind) { demo.kind = kind; demo.rows = 0; }
    if (demo.rows !== rows || demo.cols !== cols) {
      demo.rows = rows;
      demo.cols = cols;
      startDemoRound(true);
      const dev = $('#demo-device');
      dev.classList.remove('swap');
      void dev.offsetWidth;
      dev.classList.add('swap');
    }
    layoutDemo();
  }

  function layoutDemo() {
    if (app.screen !== 'home' || !demo.rows) return;
    const stage = $('#home-stage');
    const rect = stage.getBoundingClientRect();
    const capH = 44;
    const w = rect.width * 0.86;
    const h = (rect.height - capH) * 0.86;
    const pitch = Math.floor(clamp(Math.min(w / (demo.cols + 0.5), h / (demo.rows + 0.5)), 22, 104));
    $('#demo-device').style.setProperty('--pitch', pitch + 'px');
    demo.view.setPitch(pitch);
  }

  // Build a scrambled board by walking away from a solved one, and queue the
  // exact reverse walk so the demo can play the solution back.
  function startDemoRound(fresh) {
    const { rows, cols } = demo;
    // alternate rows / columns on square boards; wide boards only sort by rows
    demo.axis = rows === cols && !fresh && demo.axis === 'rows' ? 'cols' : 'rows';
    // on the Journey menu it also paints pictures, which is where that mode goes
    const pictures = ['70707/00000/00000/70007/7707.', '44444/48484/44444/48884/4444.', '22222/27772/27272/27772/2222.'];
    demo.round = fresh ? 0 : (demo.round || 0) + 1;
    const picture = demo.kind === 'journey' && demo.round % 2 === 0 ? pictures[(demo.round / 2) % 3] : null;
    const s = picture ? E.fromText(picture, true) : E.createSolved(rows, cols, demo.axis);
    demo.picture = !!picture;
    const steps = Math.round(clamp(rows * cols * 0.55, 8, 22));
    const back = [];
    let last = -1;
    for (let n = 0; n < steps; n++) {
      const options = E.movableIndices(s).filter((i) => i !== last);
      const pick = options[Math.floor(Math.random() * options.length)];
      const res = E.push(s, pick);
      last = res.prevHole;
      back.push(res.prevHole);
    }
    demo.queue = back.reverse();
    demo.view.build(s);
    demo.phase = 'solve';
    demoCaption(picture ? 'Push marbles into the gap until they make the picture.' : 'Sort each row, or each column, into one colour.');
    scheduleDemo(900);
  }

  function scheduleDemo(ms) {
    clearTimeout(demo.timer);
    if (app.screen !== 'home') return;
    demo.timer = setTimeout(demoStep, reducedMotion() ? Math.max(ms, 900) : ms);
  }

  function demoStep() {
    if (app.screen !== 'home') return;
    if (document.hidden) { scheduleDemo(600); return; }
    const s = demo.view.state;
    if (demo.phase === 'solve') {
      const idx = demo.queue.shift();
      const res = E.push(s, idx);
            demo.view.sync();
      if (!demo.queue.length) {
        demo.phase = 'solved';
        const ids = [];
        s.cells.forEach((b) => b && ids.push(b.id));
        if (!reducedMotion()) {
          demo.view.animateClass(ids, 'cheer', (id) => {
            const [r, c] = E.toRC(s, demo.view.indexOf(id));
            return (r + c) * 45;
          }, 1400);
        }
        demoCaption(demo.picture ? '<b>Solved.</b> Some levels are pictures.' : demo.axis === 'cols'
          ? '<b>Solved by columns.</b> Each column holds one colour.'
          : '<b>Solved by rows.</b> Each row holds one colour.');
        scheduleDemo(2600);
      } else scheduleDemo(560);
    } else {
      startDemoRound(false);
    }
  }

  function startDemo() {
    demo.rows = 0; // force a rebuild at the current size
    syncDemoSize();
  }
  function stopDemo() { clearTimeout(demo.timer); demo.timer = null; }

  // ====================================================================
  // Game
  // ====================================================================
  let game = null;
  let gameView = null;

  function shuffleAmount(rows, cols) {
    const cells = rows * cols;
    if (settings.shuffle === 'light') return Math.round(cells * 0.7);
    if (settings.shuffle === 'medium') return Math.round(cells * 2.2);
    return 'full';
  }

  function rushAmount(level, rows, cols) {
    const cells = rows * cols;
    if (level >= 7) return 'full';
    return Math.max(4, Math.round(cells * (0.25 + level * 0.3)));
  }

  // Which lines count as finished. Columns only make sense on square boards.
  function goalFor(mode, rows, cols) {
    if (mode === 'journey') return 'any';
    if (rows !== cols) return 'rows';
    if (mode === 'daily') return 'any';
    return settings.goal;
  }

  function makeBoard(mode, rows, cols, goal, level) {
    if (mode === 'daily') {
      const rng = E.mulberry32(E.hashString('marble-shift-daily-' + todayKey()));
      return E.scramble(E.createSolved(5, 5), rng, 'full', 'any');
    }
    const amount = mode === 'rush' ? rushAmount(level || 0, rows, cols) : shuffleAmount(rows, cols);
    return E.scramble(E.createSolved(rows, cols), Math.random, amount, goal);
  }

  function dealLevel(n) {
    const l = LEVELS[n - 1];
    const board = E.fromText(l.start, false);
    if (l.goal) board.target = E.fromText(l.goal, true).target;
    (l.frost || []).forEach((i) => { board.cells[i].frost = true; });
    return board;
  }

  const starsForLevel = (n, moves, hinted) => {
    const { par } = LEVELS[n - 1];
    // frost means finding out as you go, so it gets a little slack
    const top = par + (LEVELS[n - 1].frost ? 2 : 0);
    if (moves <= top && !hinted) return 3;
    return moves <= par * 2 + 1 ? 2 : 1;
  };
  const totalStars = () => Object.values(journey.done).reduce((a, d) => a + d.stars, 0);

  function newGame(mode, opts = {}) {
    const daily = mode === 'daily';
    if (mode === 'journey') {
      opts = { level: opts.level || journey.at, board: dealLevel(opts.level || journey.at) };
      journey.at = opts.level;
      saveJourney();
    }
    const rows = daily ? 5 : (opts.board ? opts.board.rows : opts.rows || app.size.rows);
    const cols = daily ? 5 : (opts.board ? opts.board.cols : opts.cols || app.size.cols);
    const goal = goalFor(mode, rows, cols);
    const board = opts.board ? E.clone(opts.board) : makeBoard(mode, rows, cols, goal, 0);
    game = {
      mode, rows, cols, goal,
      level: opts.level || null,
      hinted: false,
      plan: null,
      initial: E.serialize(board),
      state: board,
      moves: 0,
      elapsed: 0,
      started: mode === 'rush',
      paused: false,
      done: false,
      locked: false,
      history: [],
      future: [],
      lastDone: {},
      rush: mode === 'rush' ? { timeLeft: settings.rushSeconds * 1000, boards: 0, points: 0, level: 0, boardStart: 0 } : null,
    };
    if (mode !== 'rush') { stats.played++; saveStats(); }
    showScreen('game');
    startBoard(true);
    if (game.level === 1 && !journey.done[1]) setTimeout(() => showHint(true), 900);
    if (mode === 'rush') rushCountdown();
  }

  function resumeSaved() {
    const saved = store.get('save', null);
    if (!saved) return;
    if (saved.mode === 'daily' && saved.day !== todayKey()) {
      store.del('save');
      refreshHome();
      toast("That daily board has expired. Today's board is ready.");
      return;
    }
    const board = E.deserialize(saved.board);
    game = {
      mode: saved.mode, rows: board.rows, cols: board.cols, goal: goalFor(saved.mode, board.rows, board.cols),
      level: saved.level || null,
      hinted: !!saved.hinted,
      plan: null,
      initial: saved.initial,
      state: board,
      moves: saved.moves,
      elapsed: saved.elapsed,
      started: saved.moves > 0,
      paused: false, done: false, locked: false,
      history: saved.history || [],
      future: [],
      lastDone: {},
      rush: null,
    };
    showScreen('game');
    startBoard(true);
    toast('Welcome back');
  }

  function startBoard(deal) {
    gameView.build(game.state, { deal });
    game.lastDone = currentDone();
    const level = game.level ? LEVELS[game.level - 1] : null;
    const world = level ? WORLDS[level.world] : null;
    $('#hud-mode').textContent = level ? `Level ${game.level}` : MODES[game.mode].name;
    updateGoalLabel();
    $('#pause-sub').textContent = level ? `Level ${game.level} · ${world.name}` : `${MODES[game.mode].name} · ${sizeKey(game.rows, game.cols)}`;
    $('#pause-new-label').textContent = level ? 'All levels' : 'New board';
    $('#stat-par').hidden = !level;
    if (level) $('#val-par').textContent = level.par;
    $('#btn-hint').hidden = !level;
    $('#btn-new').hidden = !!level;
    $('#rule').hidden = !(level && level.place < 3);
    if (level) $('#rule').textContent = world.rule;
    renderPicture(level);
    const zen = game.mode === 'zen';
    const rush = game.mode === 'rush';
    $('#stat-time').hidden = zen || !!level;
    $('#stat-time-label').textContent = rush ? 'Clock' : 'Time';
    $('#stat-score').hidden = !rush;
    $('#stat-lines-label').textContent = game.state.target ? 'Rows' : 'Lines';
    $('#rush-bar').hidden = !rush;
    $('#btn-new').disabled = game.mode === 'daily';
    $('#pause-veil').hidden = true;
    updateRails();
    layoutGame();
    updateHud();
  }

  function updateGoalLabel() {
    if (game.level) {
      const l = LEVELS[game.level - 1];
      $('#hud-sub').textContent = `${WORLDS[l.world].name}${l.name ? ` · ${l.name}` : ''}`;
      return;
    }
    const axes = E.goalAxes(game.state, game.goal);
    const goalText = axes.length === 2 ? 'rows or columns' : axes[0] === 'cols' ? 'columns' : 'rows';
    $('#hud-sub').textContent = game.mode === 'daily'
      ? `${todayKey()} · ${sizeKey(game.rows, game.cols)} · ${goalText}`
      : `${sizeKey(game.rows, game.cols)} · ${goalText}`;
  }

  // Picture levels show what to make beside the board.
  function renderPicture(level) {
    const card = $('#picture');
    card.hidden = !(level && level.goal);
    if (card.hidden) return;
    const rows = level.goal.split('/');
    const grid = $('#picture-grid');
    grid.style.setProperty('--n', rows[0].length);
    grid.innerHTML = rows.join('').split('').map((ch) =>
      ch === '.' ? '<i class="gap"></i>' : ch === '#' ? '<i class="peg"></i>' : `<i style="--c:var(--p${ch})"></i>`).join('');
    const names = rows.map((r) => r.split('').map((ch) => (ch === '.' ? 'gap' : ch === '#' ? 'peg' : colorName(Number(ch)))).join(', ')).join('; ');
    grid.setAttribute('aria-label', `Picture to make: ${level.name}. ${names}`);
  }

  // ---------- hints ----------
  // Ask the solver for the shortest way from here. If that is too far to see,
  // fall back to a way that certainly works: back to the start, then the known path.
  function showHint(free) {
    if (!game || !game.level || game.done || game.paused || app.overlays.length) return;
    const plan = game.plan;
    let idx;
    if (plan && plan.length) idx = plan[0];
    else {
      let path = E.solve(game.state, game.goal, 60000);
      if (!path) path = game.history.slice().reverse().concat(LEVELS[game.level - 1].path);
      game.plan = path;
      idx = path[0];
    }
    if (!free) game.hinted = true;
    game.guided = free;
    gameView.showHint(idx);
    const b = game.state.cells[idx];
    if (b) {
      const [r, c] = E.toRC(game.state, idx);
      announce(`Hint: push the ${b.frost ? 'frosted' : colorName(b.color)} marble in row ${r + 1}, column ${c + 1}`);
    }
    if (!free) Sfx.tick();
  }

  // The goal setting applies straight away, including to a board in progress.
  function applyGoalToGame() {
    if (!game || game.done) return;
    const goal = goalFor(game.mode, game.rows, game.cols);
    if (goal === game.goal) return;
    game.goal = goal;
    game.lastDone = currentDone();
    updateGoalLabel();
    updateRails();
    updateHud();
  }

  function currentDone() {
    const out = {};
    for (const axis of E.goalAxes(game.state, game.goal)) {
      out[axis] = E.lineStatus(game.state, axis).map((l) => l.done);
    }
    return out;
  }

  function doPush(idx, source) {
    if (!game || game.done || game.locked || game.paused || app.overlays.length) return false;
    if (idx < 0 || !E.canPush(game.state, idx)) {
      Sfx.bump();
      if (idx >= 0 && game.state.cells[idx]) gameView.animateClass([game.state.cells[idx].id], 'bump', null, 300);
      return false;
    }
    const res = E.push(game.state, idx);
    // a push that follows the hint keeps the plan; anything else needs a fresh look
    if (game.plan) { if (game.plan[0] === idx) game.plan.shift(); else game.plan = null; }
    game.history.push(res.prevHole);
    if (game.history.length > 2000) game.history.shift();
    game.future = [];
    afterMove(res, 1);
    return true;
  }

  function afterMove(res, delta) {
    game.moves = Math.max(0, game.moves + delta);
    if (!game.started) { game.started = true; }
    gameView.clearHint();
    let melted = 0;
    for (const m of res.moved) {
      const b = game.state.cells[m.to];
      if (b && b.frost) { delete b.frost; melted++; }
    }
    if (melted) { Sfx.melt(melted); gameView.refreshMarks(); }
    gameView.sync();
    Sfx.slide(res.moved.length, reducedMotion() ? 0 : settings.speed);
    haptic(6);
    pulseStat('#val-moves');
    checkLines();
    updateHud();
    if (E.isSolved(game.state, game.goal)) onSolved();
    else {
      scheduleSave();
      if (game.guided) setTimeout(() => showHint(true), 420);
    }
  }

  function undo() {
    if (!game || game.done || game.locked || game.paused || !game.history.length) return;
    const prevHole = game.history.pop();
    game.plan = null;
    const res = E.push(game.state, prevHole);
    game.future.push(res.prevHole);
    afterMove(res, settings.undoCost && !game.level ? 1 : -1);
  }

  function redo() {
    if (!game || game.done || game.locked || game.paused || !game.future.length) return;
    const idx = game.future.pop();
    game.plan = null;
    const res = E.push(game.state, idx);
    game.history.push(res.prevHole);
    afterMove(res, 1);
  }

  function pushDirection(dir, whole) {
    if (!game) return;
    if (settings.arrows === 'gap') dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[dir];
    let idx;
    if (whole) {
      idx = E.farthestForDirection(game.state, dir);
    } else idx = E.indexForDirection(game.state, dir);
    if (doPush(idx, 'key') && gameView.cursorId != null) gameView.sync();
  }

  function checkLines() {
    const now = currentDone();
    let newly = [];
    let lost = false;
    for (const axis of Object.keys(now)) {
      now[axis].forEach((d, l) => {
        const was = game.lastDone[axis] && game.lastDone[axis][l];
        if (d && !was) newly.push([axis, l]);
        if (!d && was) lost = true;
      });
    }
    game.lastDone = now;
    if (newly.length && !E.isSolved(game.state, game.goal)) {
      const s = game.state;
      newly.forEach(([axis, l], n) => {
        const ids = [];
        const len = axis === 'rows' ? s.cols : s.rows;
        for (let k = 0; k < len; k++) {
          const idx = axis === 'rows' ? l * s.cols + k : k * s.cols + l;
          if (s.cells[idx]) ids.push(s.cells[idx].id);
        }
        if (!reducedMotion()) gameView.animateClass(ids, 'line-done', (id, i) => i * 45 + n * 120, 900);
        setTimeout(() => Sfx.line(totalDone()), n * 120 + 60);
      });
      announce(`${totalDone()} of ${game.rows} lines complete`);
    } else if (lost) Sfx.unline();
    updateRails();
  }

  function totalDone() {
    return E.solvedLines(game.state, game.goal);
  }

  function updateRails() {
    if (!game) return;
    const axes = E.goalAxes(game.state, game.goal);
    // while marbles are frosted, the bars would give their colours away
    const show = settings.rails && !game.state.cells.some((b) => b && b.frost);
    const rowsRail = $('#rail-rows');
    const colsRail = $('#rail-cols');
    rowsRail.hidden = !(show && axes.includes('rows'));
    colsRail.hidden = !(show && axes.includes('cols'));
    const fill = (rail, axis) => {
      if (rail.hidden) return;
      const status = E.lineStatus(game.state, axis);
      if (rail.children.length !== status.length) {
        rail.innerHTML = status.map(() => '<div class="pip"><i></i></div>').join('');
      }
      status.forEach((st, i) => {
        const pip = rail.children[i];
        pip.style.setProperty('--p', st.need ? (st.count / st.need).toFixed(3) : 0);
        pip.style.setProperty('--c', st.color >= 0 ? `var(--p${st.color})` : game.state.target ? 'var(--accent)' : 'var(--muted)');
        pip.classList.toggle('done', st.done);
      });
    };
    fill(rowsRail, 'rows');
    fill(colsRail, 'cols');
  }

  function pulseStat(sel) {
    const stat = $(sel).closest('.stat');
    stat.classList.remove('pop');
    void stat.offsetWidth;
    stat.classList.add('pop');
  }

  function updateHud() {
    if (!game) return;
    $('#val-moves').textContent = fmtNum(game.moves);
    $('#val-lines').textContent = `${totalDone()}/${game.goal === 'cols' && game.rows === game.cols ? game.cols : game.rows}`;
    if (game.mode === 'rush') {
      $('#val-time').textContent = fmtTime(game.rush.timeLeft + 999);
      $('#val-score').textContent = fmtNum(game.rush.points);
      const frac = clamp(game.rush.timeLeft / (settings.rushSeconds * 1000), 0, 1);
      $('#rush-fill').style.setProperty('--t', frac);
      const low = game.rush.timeLeft < 10000;
      $('#rush-bar').classList.toggle('low', low);
      $('#stat-time').classList.toggle('warn', low);
    } else {
      $('#val-time').textContent = fmtTime(game.elapsed);
      $('#stat-time').classList.remove('warn');
    }
    $('#btn-undo').disabled = !game.history.length || game.done;
    $('#btn-redo').disabled = !game.future.length || game.done;
  }

  // ---------- clock ----------
  let lastFrame = 0;
  let lastWhole = -1;
  function frame(t) {
    const dt = lastFrame ? Math.min(250, t - lastFrame) : 0;
    lastFrame = t;
    pollPad(t);
    if (game && app.screen === 'game' && !game.paused && !game.done && !game.locked && game.started && !app.overlays.length) {
      if (game.mode === 'rush') {
        game.rush.timeLeft -= dt;
        const whole = Math.ceil(game.rush.timeLeft / 1000);
        if (whole !== lastWhole && whole <= 5 && whole > 0) Sfx.countdown();
        lastWhole = whole;
        if (game.rush.timeLeft <= 0) { game.rush.timeLeft = 0; rushOver(); }
        game.rush.boardStart += dt;
      } else {
        game.elapsed += dt;
      }
      updateHud();
    }
    requestAnimationFrame(frame);
  }

  // ---------- save ----------
  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveGame, 300);
  }
  function saveGame() {
    if (!game || game.done || game.mode === 'rush' || game.moves === 0) return;
    store.set('save', {
      mode: game.mode, level: game.level, hinted: game.hinted, goal: game.goal, initial: game.initial, day: todayKey(),
      board: E.serialize(game.state), moves: game.moves, elapsed: game.elapsed,
      history: game.history.slice(-400),
    });
  }
  window.addEventListener('pagehide', saveGame);

  // ---------- pause ----------
  function pauseGame(showMenu = true) {
    if (!game || game.done) return;
    game.paused = true;
    $('#pause-veil').hidden = false;
    saveGame();
    if (showMenu) openOverlay('ov-pause');
  }
  function resumeGame() {
    if (!game) return;
    game.paused = false;
    $('#pause-veil').hidden = true;
    lastFrame = 0;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game && app.screen === 'game' && !game.done && game.started && !app.overlays.length) pauseGame(true);
  });

  // ---------- restart / new / quit ----------
  function restartBoard() {
    if (!game) return;
    if (game.mode === 'rush') { newGame('rush', { rows: game.rows, cols: game.cols }); return; }
    const board = E.deserialize(game.initial);
    game.state = board;
    game.moves = 0;
    game.elapsed = 0;
    game.started = false;
    game.done = false;
    game.history = [];
    game.future = [];
    game.paused = false;
    game.plan = null;
    startBoard(true);
    store.del('save');
    if (game.guided) setTimeout(() => showHint(true), 900);
  }

  async function requestNewBoard() {
    if (!game || game.mode === 'daily') return;
    if (game.level) { openMap(); return; }
    if (game.mode === 'rush') {
      const ok = await confirmAction({ title: 'Start a new run?', text: 'Your current Rush score will be lost.', yes: 'New run' });
      if (ok) newGame('rush', { rows: game.rows, cols: game.cols });
      return;
    }
    if (game.moves > 0 && !game.done && game.mode !== 'zen') {
      const ok = await confirmAction({ title: 'Skip this board?', text: `You have made ${game.moves} moves. A new board counts as a fresh game.`, yes: 'New board' });
      if (!ok) return;
    }
    store.del('save');
    newGame(game.mode, { rows: game.rows, cols: game.cols });
  }

  async function quitToMenu() {
    if (game && game.mode === 'rush' && !game.done) {
      const ok = await confirmAction({ title: 'Leave this run?', text: 'Rush runs cannot be resumed.', yes: 'Leave' });
      if (!ok) return;
    }
    while (app.overlays.length) closeOverlay();
    if (game && !game.done) saveGame();
    if (game && game.done) store.del('save');
    game = null;
    showScreen('home');
    $('#btn-play').focus({ preventScroll: true });
  }

  // ---------- win ----------
  function onSolved() {
    if (game.mode === 'rush') return rushSolved();
    game.done = true;
    store.del('save');
    const seconds = game.elapsed / 1000;
    const solvedState = game.state;
    // celebration wave
    if (!reducedMotion()) {
      const ids = [];
      solvedState.cells.forEach((b) => b && ids.push(b.id));
      gameView.animateClass(ids, 'cheer', (id) => {
        const [r, c] = E.toRC(solvedState, gameView.indexOf(id));
        return (r + c) * 45;
      }, 1400);
      burst();
    }
    solvedState.cells.forEach((b) => { if (b) delete b.frost; });
    gameView.sync();
    Sfx.win();
    haptic([20, 40, 20]);
    announce('Solved!');
    updateHud();

    if (game.mode === 'zen') {
      toast(`Solved in ${game.moves} moves`);
      stats.solved++;
      stats.moves += game.moves;
      saveStats();
      setTimeout(() => { if (game && game.mode === 'zen' && app.screen === 'game') newGame('zen', { rows: game.rows, cols: game.cols }); }, 1600);
      return;
    }

    if (game.level) { levelSolved(); return; }

    const sc = E.scoreFor({ rows: game.rows, cols: game.cols, moves: game.moves, seconds });
    const stars = E.starsFor({ rows: game.rows, cols: game.cols, moves: game.moves });
    const key = sizeKey(game.rows, game.cols);
    const rec = stats.bySize[key] || { solved: 0, bestTime: null, bestMoves: null, bestScore: 0 };
    const best = {
      time: rec.bestTime == null || game.elapsed < rec.bestTime,
      moves: rec.bestMoves == null || game.moves < rec.bestMoves,
      score: sc.total > rec.bestScore,
    };
    const hadRecord = rec.solved > 0;
    rec.solved++;
    if (best.time) rec.bestTime = game.elapsed;
    if (best.moves) rec.bestMoves = game.moves;
    if (best.score) rec.bestScore = sc.total;
    stats.bySize[key] = rec;
    stats.solved++;
    stats.moves += game.moves;
    stats.seconds += Math.round(seconds);

    if (game.mode === 'daily') {
      const day = todayKey();
      const prev = stats.daily[day];
      if (!prev) {
        const y = new Date(); y.setDate(y.getDate() - 1);
        const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
        stats.streak = stats.lastDaily === yKey ? stats.streak + 1 : 1;
        stats.lastDaily = day;
      }
      if (!prev || sc.total > prev.score) stats.daily[day] = { time: game.elapsed, moves: game.moves, score: sc.total };
    }
    saveStats();

    setTimeout(() => {
      $('#win-retry-label').textContent = 'Replay this board';
      $('#win-quit-label').textContent = 'Main menu';
      $('#win-title').textContent = stars === 3 ? 'Flawless' : stars === 2 ? 'Solved' : 'Done';
      $('#win-sub').textContent = `${MODES[game.mode].name} · ${key}` + (game.mode === 'daily' ? ` · streak ${stats.streak}` : '');
      $('#win-stars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="--i:${i}"></span>`).join('');
      const fig = (label, value, isBest) => `<div class="fig${isBest && hadRecord ? ' best' : ''}"><span>${label}</span><b>${value}</b>${isBest && hadRecord ? '<em>New best</em>' : ''}</div>`;
      $('#win-figures').innerHTML = fig('Time', fmtTime(game.elapsed), best.time) + fig('Moves', fmtNum(game.moves), best.moves) + fig('Score', fmtNum(sc.total), best.score);
      $('#win-break').innerHTML =
        `<div><span>Board (${game.rows * game.cols} slots)</span><span>${fmtNum(sc.base)}</span></div>` +
        `<div><span>Move bonus</span><span>+${fmtNum(sc.moveBonus)}</span></div>` +
        `<div><span>Speed bonus</span><span>+${fmtNum(sc.timeBonus)}</span></div>` +
        `<div class="total"><span>Total</span><span>${fmtNum(sc.total)}</span></div>`;
      $('#win-next-label').textContent = game.mode === 'daily' ? 'Play Classic' : 'Next board';
      openOverlay('ov-win');
    }, reducedMotion() ? 200 : 950);
  }

  function levelSolved() {
    const n = game.level;
    const l = LEVELS[n - 1];
    const stars = starsForLevel(n, game.moves, game.hinted);
    const old = journey.done[n];
    const first = !old;
    journey.done[n] = { stars: Math.max(stars, old ? old.stars : 0), moves: Math.min(game.moves, old ? old.moves : Infinity) };
    stats.solved++;
    stats.moves += game.moves;
    stats.seconds += Math.round(game.elapsed / 1000);
    saveStats();
    if (n < LEVELS.length) journey.at = n + 1;
    saveJourney();

    const world = WORLDS[l.world];
    const from = LEVELS.findIndex((x) => x.world === l.world) + 1;
    const left = world.levels.filter((_, i) => !journey.done[from + i]).length;
    const everything = Object.keys(journey.done).length === LEVELS.length;
    const won = game;
    setTimeout(() => {
      if (game !== won) return;
      $('#win-title').textContent = everything && first ? 'Every level solved' : !left && first ? `${world.name} complete` : stars === 3 ? 'Perfect' : l.name || 'Solved';
      $('#win-sub').textContent = `Level ${n} · ${world.name}`;
      $('#win-stars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="--i:${i}"></span>`).join('');
      const fig = (label, value, hi) => `<div class="fig${hi ? ' best' : ''}"><span>${label}</span><b>${value}</b></div>`;
      $('#win-figures').innerHTML = fig('Your moves', game.moves, stars === 3) + fig('Fewest possible', l.par) + fig('Your best', journey.done[n].moves);
      const slack = l.frost ? l.par + 2 : l.par;
      $('#win-break').innerHTML = stars === 3 ? '' : `<p>${game.hinted ? `Finish without a hint in ${slack} moves for the third marble.` : stars === 2 ? `Finish in ${slack} moves for the third marble.` : `Finish in ${l.par * 2 + 1} moves for the second marble, or ${slack} for all three.`}</p>`;
      $('#win-next-label').textContent = n < LEVELS.length ? 'Next level' : 'All levels';
      $('#win-retry-label').textContent = 'Try again';
      $('#win-quit-label').textContent = 'Main menu';
      openOverlay('ov-win');
    }, reducedMotion() ? 300 : l.goal ? 1500 : 1050);
  }

  // ---------- level map ----------
  function openMap() {
    renderMap();
    if (game && !game.done && !game.paused) pauseGame(false);
    openOverlay('ov-map', '.level.at');
    const at = $('#ov-map .level.at');
    if (at) at.scrollIntoView({ block: 'center' });
  }

  function renderMap() {
    let n = 0;
    $('#map-total').textContent = `${totalStars()} of ${LEVELS.length * 3} stars`;
    $('#map-body').innerHTML = WORLDS.map((w, wi) => {
      const skin = SKINS.find((k) => k.id === w.skin);
      const marbles = w.levels.map((l) => {
        n++;
        const d = journey.done[n];
        const open = levelOpen(n) || !!d;
        const cls = ['level', d ? 'done' : '', n === journey.at ? 'at' : '', l.goal ? 'pic' : ''].join(' ');
        const label = `Level ${n}${l.name ? `, ${l.name}` : ''}, ${d ? `solved in ${d.moves}, ${d.stars} of 3 stars` : open ? `fewest possible ${l.par} moves` : 'locked'}`;
        return `<button class="${cls}" data-level="${n}" style="--c:var(--p${(n - 1) % 7})" ${open ? '' : 'disabled'} aria-label="${label}">
          <span class="level-marble">${n}</span><span class="level-stars">${[1, 2, 3].map((i) => `<i class="${d && d.stars >= i ? 'on' : ''}"></i>`).join('')}</span></button>`;
      }).join('');
      return `<section class="world" style="--w-bg:${skin.bg};--w-tray:${skin.tray};--w-edge:${skin.edge}">
        <h3>${wi + 1}. ${w.name}</h3><p>${w.rule}</p><div class="track">${marbles}</div></section>`;
    }).join('');
  }

  async function goToLevel(n) {
    closeOverlay('ov-map');
    while (app.overlays.length) closeOverlay();
    if (app.mode !== 'journey') setMode('journey');
    store.del('save');
    newGame('journey', { level: n });
  }

  // ---------- rush ----------
  function rushCountdown() {
    game.locked = true;
    const veil = $('#pause-veil');
    const label = $('span', veil);
    veil.hidden = false;
    let n = 3;
    const step = () => {
      if (!game || game.mode !== 'rush') return;
      if (n === 0) {
        label.textContent = 'Paused';
        veil.hidden = true;
        game.locked = false;
        lastFrame = 0;
        Sfx.select();
        return;
      }
      label.textContent = n;
      Sfx.countdown();
      n--;
      setTimeout(step, reducedMotion() ? 350 : 650);
    };
    step();
  }

  function rushSolved() {
    const r = game.rush;
    const cells = game.rows * game.cols;
    const secs = r.boardStart / 1000;
    const points = Math.round(cells * 20 * (1 + r.level * 0.25)) + Math.max(0, Math.round((cells * 1.6 - secs) * 10));
    const bonus = Math.round(cells * 0.6);
    r.points += points;
    r.boards++;
    r.level++;
    r.timeLeft += bonus * 1000;
    game.locked = true;
    stats.solved++;
    stats.moves += game.moves;
    saveStats();
    Sfx.win();
    haptic([15, 30, 15]);
    if (!reducedMotion()) {
      const ids = [];
      game.state.cells.forEach((b) => b && ids.push(b.id));
      gameView.animateClass(ids, 'cheer', (id) => { const [rr, cc] = E.toRC(game.state, gameView.indexOf(id)); return (rr + cc) * 35; }, 1000);
      burst(0.5);
    }
    toast(`+${fmtNum(points)} points · +${bonus}s`);
    pulseStat('#val-score');
    updateHud();
    setTimeout(() => {
      if (!game || game.mode !== 'rush' || game.done) return;
      game.state = makeBoard('rush', game.rows, game.cols, game.goal, r.level);
      game.initial = E.serialize(game.state);
      game.history = [];
      game.future = [];
      game.moves = 0;
      r.boardStart = 0;
      game.locked = false;
      lastFrame = 0;
      startBoard(true);
    }, reducedMotion() ? 300 : 1000);
  }

  function rushOver() {
    game.done = true;
    Sfx.over();
    const r = game.rush;
    const key = sizeKey(game.rows, game.cols) + ` · ${settings.rushSeconds / 60}m`;
    const prev = stats.rush[key];
    const isBest = !prev || r.points > prev.score;
    if (isBest) stats.rush[key] = { score: r.points, boards: r.boards };
    stats.played++;
    saveStats();
    updateHud();
    $('#win-title').textContent = "Time's up";
    $('#win-sub').textContent = `Rush · ${key}`;
    $('#win-stars').innerHTML = '';
    const fig = (label, value, hi) => `<div class="fig${hi ? ' best' : ''}"><span>${label}</span><b>${value}</b>${hi ? '<em>New best</em>' : ''}</div>`;
    $('#win-figures').innerHTML = fig('Boards', r.boards) + fig('Score', fmtNum(r.points), isBest && prev) + fig('Best', fmtNum(Math.max(r.points, prev ? prev.score : 0)));
    $('#win-break').innerHTML = `<div><span>Boards get harder after every solve. Each solve adds ${Math.round(game.rows * game.cols * 0.6)} seconds.</span></div>`;
    $('#win-next-label').textContent = 'New run';
    $('#win-retry-label').textContent = 'Try again';
    openOverlay('ov-win');
  }

  // ---------- layout ----------
  function layoutGame() {
    if (!game || app.screen !== 'game') return;
    const stage = $('#stage');
    const rect = stage.getBoundingClientRect();
    const gapPx = 14;
    const under = $('#rule').hidden ? 0 : $('#rule').offsetHeight + gapPx;
    // the picture sits beside the board, or above it on a narrow screen
    const card = $('#picture');
    const side = !card.hidden && getComputedStyle(stage).flexDirection === 'row';
    const over = card.hidden || side ? 0 : card.offsetHeight + gapPx;
    const beside = side ? (card.offsetWidth + 28) * 2 : 0;
    // the play area is [rail | device | spacer] so the device stays centred
    const cs = getComputedStyle($('#play-area'));
    const rail = (parseFloat(cs.getPropertyValue('--rail')) || 18) + (parseFloat(cs.columnGap) || 10);
    const w = rect.width - 2 * rail - beside;
    const h = rect.height - (!$('#rail-cols').hidden ? rail : 0) - 14 - over - under;
    const pitch = Math.floor(clamp(Math.min(w / (game.cols + 0.5), h / (game.rows + 0.5)), 26, 116));
    $('#play-area').style.setProperty('--pitch', pitch + 'px');
    gameView.setPitch(pitch);
  }
  window.addEventListener('resize', () => { layoutGame(); layoutDemo(); });

  // ---------- confetti ----------
  const fx = $('#fx');
  const fxCtx = fx.getContext('2d');
  let particles = [];
  let fxRunning = false;
  function burst(scale = 1) {
    const dpr = window.devicePixelRatio || 1;
    fx.width = innerWidth * dpr;
    fx.height = innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const box = $('#device').getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const colors = paletteColors().slice(0, game ? game.rows : 5);
    const n = Math.round(140 * scale);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 9;
      particles.push({
        x: cx + (Math.random() - 0.5) * box.width * 0.6,
        y: cy + (Math.random() - 0.5) * box.height * 0.6,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 6,
        r: 3 + Math.random() * 6,
        c: colors[i % colors.length],
        life: 1,
        decay: 0.008 + Math.random() * 0.01,
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxStep); }
  }
  function fxStep() {
    fxCtx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    for (const p of particles) {
      p.vy += 0.32;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      fxCtx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
      const g = fxCtx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, p.c);
      g.addColorStop(1, p.c);
      fxCtx.fillStyle = g;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;
    if (particles.length) requestAnimationFrame(fxStep);
    else { fxRunning = false; fxCtx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ====================================================================
  // Settings UI
  // ====================================================================
  function buildSettings() {
    // themes
    const skinGrid = $('#skin-grid');
    skinGrid.innerHTML = SKINS.map((s) => `
      <button class="skin" role="radio" data-skin="${s.id}" style="--sw-bg:${s.bg};--sw-tray:${s.tray};--sw-edge:${s.edge};--sw-accent:${s.accent}">
        <span class="skin-swatch"><i></i><i></i><i></i></span>${s.name}
      </button>`).join('');
    skinGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.skin');
      if (!b) return;
      settings.skin = b.dataset.skin;
      commit();
    });

    // palettes
    const palGrid = $('#palette-grid');
    const renderPalettes = () => {
      palGrid.innerHTML = Object.entries(PALETTES).map(([id, p]) => {
        const colors = id === 'custom' ? settings.custom : p.colors;
        return `<button class="palette" role="radio" data-palette="${id}">
          <span>${p.name}</span>
          <span class="palette-dots">${colors.map((c) => `<i style="--c:${c}"></i>`).join('')}</span>
        </button>`;
      }).join('');
    };
    renderPalettes();
    palGrid.addEventListener('click', (e) => {
      const b = e.target.closest('.palette');
      if (!b) return;
      settings.palette = b.dataset.palette;
      commit();
    });

    // swatch editor
    const sw = $('#swatch-edit');
    const renderSwatches = () => {
      sw.innerHTML = paletteColors().map((c, i) => `
        <label class="swatch" style="--c:${c}" title="${colorName(i)}">
          <span>${i + 1}</span>
          <input type="color" id="swatch-${i}" value="${c}" data-i="${i}" aria-label="Colour ${i + 1}: ${colorName(i)}">
        </label>`).join('');
    };
    renderSwatches();
    sw.addEventListener('input', (e) => {
      const input = e.target.closest('input[type="color"]');
      if (!input) return;
      if (settings.palette !== 'custom') {
        settings.custom = paletteColors().slice();
        settings.palette = 'custom';
      }
      settings.custom[+input.dataset.i] = input.value;
      input.parentElement.style.setProperty('--c', input.value);
      applyPalette();
      saveSettings();
      syncSettingsUI(true);
      $$('.palette[data-palette="custom"] .palette-dots i', palGrid).forEach((dot, i) => dot.style.setProperty('--c', settings.custom[i]));
    });

    // segmented controls
    $$('.seg[data-setting]').forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-value]');
        if (!b) return;
        const key = seg.dataset.setting;
        const raw = b.dataset.value;
        settings[key] = typeof DEFAULT_SETTINGS[key] === 'number' ? Number(raw) : raw;
        commit();
      });
    });

    // toggles & ranges
    const bindToggle = (id, key) => $(id).addEventListener('change', (e) => { settings[key] = e.target.checked; commit(); });
    bindToggle('#set-rails', 'rails');
    bindToggle('#set-motion', 'reducedMotion');
    bindToggle('#set-symbols', 'symbols');
    bindToggle('#set-undo-cost', 'undoCost');
    bindToggle('#set-sound', 'sound');
    bindToggle('#set-music', 'music');
    bindToggle('#set-haptics', 'haptics');
    $('#set-speed').addEventListener('input', (e) => { settings.speed = +e.target.value; commit(); });
    $('#set-volume').addEventListener('input', (e) => { settings.volume = +e.target.value; commit(); });
    $('#set-volume').addEventListener('change', () => Sfx.slide(2));

    $('#btn-reset-settings').addEventListener('click', async () => {
      const ok = await confirmAction({ title: 'Reset settings?', text: 'Theme, colours, controls and sound go back to their defaults. Records are kept.', yes: 'Reset' });
      if (!ok) return;
      Object.assign(settings, DEFAULT_SETTINGS, { custom: PALETTES.toy.colors.slice() });
      commit();
      toast('Settings reset');
    });

    // tabs
    const tabs = $$('#settings-tabs [role="tab"]');
    const selectTab = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      store.set('settingsTab', tab.id);
    };
    tabs.forEach((t) => t.addEventListener('click', () => { selectTab(t); Sfx.tick(); }));
    $('#settings-tabs').addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (n == null) return;
      e.preventDefault();
      e.stopPropagation();
      tabs[n].focus();
      selectTab(tabs[n]);
    });
    const savedTab = $('#' + store.get('settingsTab', 'tab-look'));
    if (savedTab) selectTab(savedTab);

    function commit() {
      saveSettings();
      applyAll();
      renderSwatches();
      syncSettingsUI();
      Sfx.tick();
    }
    buildSettings.renderSwatches = renderSwatches;
  }

  function syncSettingsUI(skipSwatches) {
    $$('#skin-grid .skin').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.skin === settings.skin)));
    $$('#palette-grid .palette').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.palette === settings.palette)));
    $$('.seg[data-setting]').forEach((seg) => {
      const v = String(settings[seg.dataset.setting]);
      $$('button[data-value]', seg).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.value === v)));
    });
    $('#set-rails').checked = settings.rails;
    $('#set-motion').checked = settings.reducedMotion;
    $('#set-symbols').checked = settings.symbols;
    $('#set-undo-cost').checked = settings.undoCost;
    $('#set-music').checked = settings.music;
    $('#set-sound').checked = settings.sound;
    $('#set-haptics').checked = settings.haptics;
    $('#set-speed').value = settings.speed;
    $('#out-speed').textContent = `${settings.speed} ms`;
    $('#set-volume').value = settings.volume;
    $('#out-volume').textContent = `${settings.volume}%`;
    $('#arrows-note').textContent = settings.arrows === 'ball'
      ? 'Press ↑ and the marble below the gap rolls up into it.'
      : 'Press ↑ and the gap moves up: the marble above it drops down.';
    renderKeymaps();
  }

  function renderKeymaps() {
    const k = (...keys) => keys.map((x) => `<kbd>${x}</kbd>`).join('');
    const row = (label, keys) => `<div class="keyrow"><span>${label}</span><span class="keys">${keys}</span></div>`;
    const arrowLabel = settings.arrows === 'ball' ? 'Roll a marble into the gap' : 'Move the gap';
    const html =
      '<h3>On the board</h3>' +
      row(arrowLabel, k('↑', '↓', '←', '→') + ' ' + k('W', 'A', 'S', 'D')) +
      row('Push the whole line', k('Shift') + ' + ' + k('↑')) +
      row('Pick a movable marble', k('Tab') + ' ' + k('Shift', 'Tab')) +
      row('Push the picked marble', k('Enter') + ' ' + k('Space')) +
      row('Undo / redo', k('Z') + ' ' + k('Y')) +
      row('Restart / new board or levels', k('R') + ' ' + k('N')) +
      row('Hint (Journey)', k('H')) +
      row('Pause', k('Esc') + ' ' + k('P')) +
      '<h3>Anywhere</h3>' +
      row('Sound on or off', k('M')) +
      row('Settings / help', k(',') + ' ' + k('?')) +
      row('Pick mode (menu)', k('↑', '↓') + ' ' + k('1', '2', '3', '4', '5')) +
      row('All levels (menu)', k('L')) +
      row('Full screen', k('F')) +
      row('Level or board size (menu)', k('←', '→') + ' ' + k('[', ']'));
    const pad = '<h3>Gamepad</h3>' +
      row('Roll a marble, or move in menus', 'Stick or D-pad') +
      row('Push the whole line', 'Hold a shoulder button') +
      row('Choose', k('A')) + row('Undo, or go back', k('B')) + row('Hint', k('X')) + row('Restart', k('Y')) + row('Pause', 'Start');
    $('#keymap-help').innerHTML = html;
    $('#keymap-settings').innerHTML = html + pad;
  }

  // ====================================================================
  // Records
  // ====================================================================
  function renderStats() {
    const body = $('#stats-body');
    const fig = (label, value) => `<div class="fig"><span>${label}</span><b>${value}</b></div>`;
    const rate = stats.played ? Math.round((stats.solved / Math.max(stats.played, stats.solved)) * 100) : 0;
    let html = `<div class="stat-grid">${fig('Solved', fmtNum(stats.solved))}${fig('Solve rate', rate + '%')}${fig('Daily streak', stats.streak || 0)}${fig('Total moves', fmtNum(stats.moves))}</div>`;
    html += `<p class="trip"><b>Journey</b> ${Object.keys(journey.done).length} of ${LEVELS.length} levels, ${totalStars()} of ${LEVELS.length * 3} stars</p>`;
    const sizes = Object.entries(stats.bySize).sort((a, b) => parseInt(a[0]) - parseInt(b[0]));
    if (sizes.length) {
      html += `<div class="table-wrap"><table class="records"><thead><tr><th>Board</th><th>Solved</th><th>Best time</th><th>Fewest moves</th><th>Best score</th></tr></thead><tbody>` +
        sizes.map(([k, r]) => `<tr><td>${k}</td><td>${r.solved}</td><td>${r.bestTime != null ? fmtTime(r.bestTime) : '–'}</td><td>${r.bestMoves != null ? fmtNum(r.bestMoves) : '–'}</td><td>${fmtNum(r.bestScore || 0)}</td></tr>`).join('') +
        `</tbody></table></div>`;
    } else {
      html += '<p class="empty-note">Solve a Classic or Daily board to set your first record.</p>';
    }
    const rush = Object.entries(stats.rush);
    if (rush.length) {
      html += `<div class="table-wrap" style="margin-top:18px"><table class="records"><thead><tr><th>Rush</th><th>Boards</th><th>Best score</th></tr></thead><tbody>` +
        rush.map(([k, r]) => `<tr><td>${k}</td><td>${r.boards}</td><td>${fmtNum(r.score)}</td></tr>`).join('') +
        `</tbody></table></div>`;
    }
    body.innerHTML = html;
  }

  // ====================================================================
  // Keyboard
  // ====================================================================
  const DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };

  function toggleSound() {
    settings.sound = !settings.sound;
    saveSettings();
    Sfx.setEnabled(settings.sound);
    syncMusic();
    syncSettingsUI(true);
    toast(settings.sound ? 'Sound on' : 'Sound off', 1200);
  }

  function focusables(container) {
    return $$('button:not([disabled]), input:not([disabled]), [tabindex="0"]', container)
      .filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
  }

  function onOverlayKey(e, id) {
    const el = $('#' + id);
    const key = e.key;
    if (id === 'ov-map' && moveOnMap(key)) { e.preventDefault(); return; }
    const typing = e.target.matches('input[type="number"], input[type="text"]');

    if (key === 'Tab') {
      const items = focusables(el);
      if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      const n = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
      e.preventDefault();
      items[n].focus();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      if (id === 'ov-confirm') return settleConfirm(false);
      if (id === 'ov-win') return winAction('quit');
      return closeOverlay(id);
    }
    // ↑/↓ move through menu buttons, like a console menu
    if ((key === 'ArrowDown' || key === 'ArrowUp') && !e.target.matches('input[type="range"]')) {
      const items = $$('.menu-item', el).filter((b) => !b.closest('[hidden]'));
      if (items.length && (items.includes(document.activeElement) || id === 'ov-pause' || id === 'ov-win' || id === 'ov-confirm')) {
        const i = items.indexOf(document.activeElement);
        const n = key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        e.preventDefault();
        items[n].focus();
        Sfx.tick();
        return;
      }
    }
    // radio groups inside settings: arrows move the selection
    const group = e.target.closest('[role="radiogroup"]');
    if (group && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      const opts = $$('[role="radio"]', group);
      const i = opts.indexOf(e.target);
      const n = (key === 'ArrowRight' || key === 'ArrowDown') ? (i + 1) % opts.length : (i - 1 + opts.length) % opts.length;
      e.preventDefault();
      opts[n].focus();
      opts[n].click();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

    const lower = key.toLowerCase();
    if (id === 'ov-pause') {
      const map = { p: 'resume', r: 'restart', n: 'new', q: 'quit', ',': 'settings', '?': 'help' };
      if (map[lower]) { e.preventDefault(); pauseAction(map[lower]); }
    } else if (id === 'ov-win') {
      if (lower === 'r') { e.preventDefault(); winAction('retry'); }
      else if (key === 'Enter' && !e.target.matches('button')) { e.preventDefault(); winAction('next'); }
    } else if (id === 'ov-confirm') {
      if (key === 'Enter' && !e.target.matches('button')) { e.preventDefault(); settleConfirm(true); }
    } else if (id === 'ov-settings' || id === 'ov-help' || id === 'ov-stats') {
      if (lower === 'm' && id === 'ov-settings') { e.preventDefault(); toggleSound(); }
    }
  }

  // Arrow keys walk the level map by position, not by order.
  function moveOnMap(key) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (!step) return false;
    const all = $$('#ov-map .level:not([disabled])');
    const here = document.activeElement.closest('.level') || $('#ov-map .level.at') || all[0];
    const a = here.getBoundingClientRect();
    let best = null, score = Infinity;
    for (const el of all) {
      if (el === here) continue;
      const b = el.getBoundingClientRect();
      const ahead = (b.left - a.left) * step[0] + (b.top - a.top) * step[1];
      const off = Math.abs((b.left - a.left) * step[1]) + Math.abs((b.top - a.top) * step[0]);
      if (ahead < 10) continue;
      const d = ahead + off * 3;
      if (d < score) { score = d; best = el; }
    }
    // end of a row: carry on to the next one
    if (step[0] && (!best || Math.abs(best.getBoundingClientRect().top - a.top) > 10)) best = all[all.indexOf(here) + step[0]] || null;
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); Sfx.tick(); }
    return true;
  }

  function onGameKey(e) {
    const key = e.key;
    const lower = key.toLowerCase();
    const mod = e.metaKey || e.ctrlKey;

    if (mod && lower === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && lower === 'y') { e.preventDefault(); redo(); return; }
    if (mod || e.altKey) return;

    const dir = DIRS[key] || DIRS[lower];
    if (dir) {
      e.preventDefault();
      gameView.setCursor(null);
      gameView.clearPreview();
      pushDirection(dir, e.shiftKey);
      return;
    }
    if (key === 'Tab') {
      e.preventDefault();
      gameView.cycleCursor(e.shiftKey ? -1 : 1);
      return;
    }
    if (key === 'Enter' || key === ' ') {
      if (gameView.cursorId != null) {
        e.preventDefault();
        const id = gameView.cursorId;
        doPush(gameView.indexOf(id), 'cursor');
        // keep the same marble picked if it can still move, so Enter-Enter feels natural
        if (gameView.cursorId === id) gameView.previewLine(gameView.indexOf(id));
        else gameView.clearPreview();
        return;
      }
      if (document.activeElement && document.activeElement.matches('button.tool, .icon-btn')) return;
      e.preventDefault();
      gameView.cycleCursor(1);
      return;
    }
    switch (lower) {
      case 'z': case 'backspace': e.preventDefault(); undo(); break;
      case 'y': e.preventDefault(); redo(); break;
      case 'r': e.preventDefault(); restartBoard(); break;
      case 'n': e.preventDefault(); requestNewBoard(); break;
      case 'escape': case 'p': e.preventDefault(); gameView.setCursor(null); gameView.clearPreview(); pauseGame(true); break;
      case 'h': e.preventDefault(); showHint(false); break;
      case 'f': e.preventDefault(); toggleFullscreen(); break;
      case 'm': e.preventDefault(); toggleSound(); break;
      case '?': case '/': e.preventDefault(); pauseGame(false); openOverlay('ov-help'); break;
      case ',': e.preventDefault(); pauseGame(false); openSettings(); break;
      default: break;
    }
  }

  function onHomeKey(e) {
    const key = e.key;
    const lower = key.toLowerCase();
    if (e.target.matches('input[type="number"]')) {
      if (key === 'Enter') { e.preventDefault(); e.target.blur(); play(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const modeKeys = { 1: 'journey', 2: 'classic', 3: 'rush', 4: 'daily', 5: 'zen' };
    if (modeKeys[key]) { e.preventDefault(); setMode(modeKeys[key]); Sfx.tick(); return; }
    // console-style menu: up/down picks the mode, left/right the board size
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      e.preventDefault();
      cycleMode(key === 'ArrowUp' ? -1 : 1);
      if (e.target.matches('#modes input')) $(`#mode-${app.mode}`).focus();
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      e.preventDefault();
      cycleSize(key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (key === '[') { e.preventDefault(); cycleSize(-1); return; }
    if (key === ']') { e.preventDefault(); cycleSize(1); return; }
    if (key === 'Enter') {
      const a = document.activeElement;
      if (a && a.matches('button') && !a.matches('#btn-play, .step')) return; // let the focused button act
      e.preventDefault();
      play();
      return;
    }
    if (lower === 'c' && !$('#btn-continue').hidden) { e.preventDefault(); resumeSaved(); return; }
    if (lower === 's') { e.preventDefault(); openStats(); return; }
    if (lower === 'l' && app.mode === 'journey') { e.preventDefault(); openMap(); return; }
    if (lower === 'f') { e.preventDefault(); toggleFullscreen(); return; }
    if (key === '?' || key === '/') { e.preventDefault(); openOverlay('ov-help'); return; }
    if (key === ',') { e.preventDefault(); openSettings(); return; }
    if (lower === 'm') { e.preventDefault(); toggleSound(); return; }
  }

  // ====================================================================
  // Full screen, music and gamepad
  // ====================================================================
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (root.requestFullscreen) root.requestFullscreen().catch(() => toast('Full screen is not available here'));
  }

  function syncMusic() {
    Sfx.music(settings.music && settings.sound && app.screen === 'game' && !document.hidden);
  }
  document.addEventListener('visibilitychange', syncMusic);

  const pad = { held: {}, next: 0 };
  function pollPad(now) {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    const g = Array.from(list).find((x) => x && x.connected);
    if (!g) return;
    const on = (i) => !!(g.buttons[i] && g.buttons[i].pressed);
    const [ax, ay] = [g.axes[0] || 0, g.axes[1] || 0];
    const wide = Math.abs(ax) > Math.abs(ay);
    const down = {
      ArrowUp: on(12) || (!wide && ay < -0.55), ArrowDown: on(13) || (!wide && ay > 0.55),
      ArrowLeft: on(14) || (wide && ax < -0.55), ArrowRight: on(15) || (wide && ax > 0.55),
      a: on(0), b: on(1), x: on(2), y: on(3), start: on(9),
    };
    const shift = on(4) || on(5) || on(6) || on(7);
    for (const [name, isDown] of Object.entries(down)) {
      const was = pad.held[name];
      pad.held[name] = isDown;
      const arrow = name.startsWith('Arrow');
      if (!isDown) continue;
      if (was && !(arrow && topOverlay() && now > pad.next)) continue;
      pad.next = now + (was ? 130 : 380);
      padPress(name, shift);
    }
  }

  function padPress(name, shift) {
    const ov = topOverlay();
    const inGame = app.screen === 'game' && !ov;
    const send = (key) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: shift, bubbles: true, cancelable: true }));
    if (name.startsWith('Arrow')) {
      // in a dialog without its own arrow keys, step through the buttons
      if (ov && !['ov-map', 'ov-pause', 'ov-win', 'ov-confirm'].includes(ov) && (name === 'ArrowUp' || name === 'ArrowDown')) {
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: name === 'ArrowUp', bubbles: true, cancelable: true }));
      } else send(name);
    } else if (name === 'a') {
      const el = document.activeElement;
      if (ov && el && el.matches('button, input')) el.click();
      else send('Enter');
    } else if (name === 'b') send(inGame ? 'z' : 'Escape');
    else if (name === 'x') { if (inGame) send('h'); }
    else if (name === 'y') { if (inGame) send('r'); }
    else if (name === 'start') send(app.screen === 'home' && !ov ? 'Enter' : 'Escape');
  }

  document.addEventListener('keydown', (e) => {
    Sfx.unlock();
    const ov = topOverlay();
    if (ov) return onOverlayKey(e, ov);
    if (app.screen === 'game') return onGameKey(e);
    return onHomeKey(e);
  });

  // ====================================================================
  // Actions
  // ====================================================================
  function play() {
    Sfx.unlock();
    Sfx.select();
    if (app.mode !== 'rush') {
      const saved = store.get('save', null);
      if (saved && saved.mode === app.mode && app.mode !== 'daily' && saved.board.rows === app.size.rows && saved.board.cols === app.size.cols) {
        // a game of the same kind is waiting: starting fresh replaces it
        store.del('save');
      }
    }
    if (app.mode === 'daily') store.del('save');
    newGame(app.mode);
  }

  function openSettings() {
    syncSettingsUI();
    openOverlay('ov-settings', '[role="tab"][aria-selected="true"]');
  }
  function openStats() {
    renderStats();
    openOverlay('ov-stats', '[data-close].primary');
  }

  function pauseAction(act) {
    switch (act) {
      case 'resume': closeOverlay('ov-pause'); break;
      case 'restart': closeOverlay('ov-pause'); restartBoard(); break;
      case 'new': closeOverlay('ov-pause'); requestNewBoard(); break;
      case 'settings': openSettings(); break;
      case 'help': openOverlay('ov-help'); break;
      case 'quit': quitToMenu(); break;
      default: break;
    }
  }

  function winAction(act) {
    const mode = game ? game.mode : app.mode;
    const level = game && game.level;
    closeOverlay('ov-win');
    if (level && act === 'next') {
      if (level < LEVELS.length) newGame('journey', { level: level + 1 });
      else quitToMenu().then(openMap);
    } else if (level && act === 'retry') newGame('journey', { level });
    else if (act === 'next') {
      if (mode === 'daily') { setMode('classic'); newGame('classic'); }
      else newGame(mode, { rows: game.rows, cols: game.cols });
    } else if (act === 'retry') {
      if (mode === 'rush') newGame('rush', { rows: game.rows, cols: game.cols });
      else { const board = E.deserialize(game.initial); newGame(mode, { board }); }
    } else quitToMenu();
  }

  function bindUI() {
    $('#btn-play').addEventListener('click', play);
    $('#btn-continue').addEventListener('click', resumeSaved);
    $('#btn-help').addEventListener('click', () => openOverlay('ov-help'));
    $('#btn-stats').addEventListener('click', openStats);
    $('#btn-settings').addEventListener('click', openSettings);
    $('#btn-levels').addEventListener('click', openMap);
    $('#btn-hint').addEventListener('click', () => showHint(false));
    $('#btn-full').hidden = !document.fullscreenEnabled;
    $('#btn-full').addEventListener('click', toggleFullscreen);
    $('#map-body').addEventListener('click', (e) => {
      const b = e.target.closest('.level');
      if (b && !b.disabled) goToLevel(Number(b.dataset.level));
    });
    $$('#modes input').forEach((input) => input.addEventListener('change', () => { setMode(input.value); Sfx.tick(); }));
    $('#modes').addEventListener('dblclick', (e) => { if (e.target.closest('.mode')) play(); });
    ['#custom-rows', '#custom-cols'].forEach((sel) => $(sel).addEventListener('change', () => setSize(+$('#custom-rows').value, +$('#custom-cols').value, true)));

    $('#btn-menu').addEventListener('click', () => pauseGame(true));
    $('#btn-undo').addEventListener('click', undo);
    $('#btn-redo').addEventListener('click', redo);
    $('#btn-restart').addEventListener('click', restartBoard);
    $('#btn-new').addEventListener('click', requestNewBoard);
    $('#btn-keys').addEventListener('click', () => { pauseGame(false); openOverlay('ov-help'); });

    $$('#ov-pause [data-act]').forEach((b) => b.addEventListener('click', () => pauseAction(b.dataset.act)));
    $$('#ov-win [data-act]').forEach((b) => b.addEventListener('click', () => winAction(b.dataset.act)));
    $$('#ov-confirm [data-act]').forEach((b) => b.addEventListener('click', () => settleConfirm(b.dataset.act === 'yes')));
    $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeOverlay(b.closest('.overlay').id)));
    $$('.overlay').forEach((ov) => ov.addEventListener('pointerdown', (e) => {
      if (e.target !== ov) return;
      if (ov.id === 'ov-confirm') settleConfirm(false);
      else if (ov.id !== 'ov-win') closeOverlay(ov.id);
    }));

    $('#btn-reset-stats').addEventListener('click', async () => {
      const ok = await confirmAction({ title: 'Clear all records?', text: 'Best times, scores and your daily streak are deleted from this browser. This cannot be undone. Journey levels are kept.', yes: 'Clear records' });
      if (!ok) return;
      stats = emptyStats();
      saveStats();
      renderStats();
      refreshHome();
      toast('Records cleared');
    });

    // closing help/settings during a game should resume when no menu is left
    const resumeIfClear = () => { if (game && !game.done && app.screen === 'game' && !app.overlays.length && game.paused) resumeGame(); };
    new MutationObserver(resumeIfClear).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

    document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
  }

  // ====================================================================
  // Boot
  // ====================================================================
  function boot() {
    gameView = new BoardView($('#board'), {
      interactive: true,
      canDrag: () => !!game && !game.done && !game.locked && !game.paused && !app.overlays.length,
      onPush: (idx) => { gameView.setCursor(null); doPush(idx, 'pointer'); },
      onSwipe: (dir) => { gameView.setCursor(null); pushDirection(dir, false); },
    });
    const savedSize = store.get('size', null);
    if (savedSize) app.size = { rows: clamp(savedSize.rows, 3, 9), cols: clamp(savedSize.cols, 3, 10), custom: !!savedSize.custom };
    app.mode = MODES[store.get('mode', 'journey')] ? store.get('mode', 'journey') : 'journey';
    if (!levelOpen(journey.at) || journey.at > LEVELS.length) journey.at = nextLevel();
    $(`#mode-${app.mode}`).checked = true;
    bindHome();
    buildSettings();
    applyAll();
    syncSettingsUI();
    bindUI();
    showScreen('home');
    requestAnimationFrame(frame);
    // Test hook, only with #debug in the URL: lets you jump to an almost-solved board.
    if (location.hash === '#debug') {
      window.__marble = {
        nearlySolved(axis) {
          if (!game) return;
          const s = E.createSolved(game.rows, game.cols, axis);
          E.push(s, s.hole - 1);
          game.state = s;
          game.initial = E.serialize(s);
          startBoard();
        },
        push: (i) => doPush(i),
        open(n) { for (let k = 1; k < n; k++) journey.done[k] = journey.done[k] || { stars: 1 + (k % 3), moves: LEVELS[k - 1].par }; journey.at = n; refreshHome(); applySkin(); },
        levels: LEVELS,
        view: gameView,
        get game() { return game; },
      };
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutGame(); layoutDemo(); });
  }

  boot();
})();
