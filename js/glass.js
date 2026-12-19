/* Marble Shift — glass marbles drawn with WebGL2.

   One quad per marble. The shader works out the sphere itself, bends the view
   ray into the glass, and walks through the coloured ribbons inside it. Each
   marble carries its own rotation, so the ribbons really roll when it moves.
   Nothing is drawn while the board is still. */
(function (root) {
  'use strict';

  const VERT = `#version 300 es
  layout(location=0) in vec2 corner;
  layout(location=1) in vec4 place;   // x, y in slots; scale; lift
  layout(location=2) in vec4 tint;    // rgb, seed
  layout(location=3) in vec4 turn;    // rotation quaternion
  layout(location=4) in vec4 state;   // glow, frost, dim, unused
  uniform vec2 uBoard;                // slots across, down
  uniform float uPad;                 // margin around the board, in slots
  uniform float uPass;
  out vec2 vP;
  flat out vec4 vTint, vTurn, vState;
  flat out float vLift;
  void main() {
    float reach = uPass < 0.5 ? 1.75 : 1.04;
    vP = corner * reach;
    vTint = tint; vTurn = turn; vState = state; vLift = place.w;
    float r = 0.455 * place.z;
    vec2 c = place.xy + 0.5;
    if (uPass > 0.5) c.y -= place.w;
    vec2 at = c + vP * r * vec2(1.0, -1.0);
    vec2 full = uBoard + uPad * 2.0;
    vec2 clip = (at + uPad) / full * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }`;

  const FRAG = `#version 300 es
  precision highp float;
  in vec2 vP;
  flat in vec4 vTint, vTurn, vState;
  flat in float vLift;
  uniform float uPass, uPx;
  uniform vec2 uLight;
  uniform vec3 uTray;
  out vec4 color;

  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  // A studio: dark room, one big soft light up and to the left, a strip light on the right.
  vec3 room(vec3 d, float rough) {
    vec3 c = mix(uTray * 0.8, vec3(0.42, 0.46, 0.52), smoothstep(-0.6, 1.0, d.y));
    vec2 w = d.xy / max(0.22, d.z + 0.55) - (vec2(-0.52, 0.66) + uLight * 0.35);
    float s = 0.05 + rough;
    float win = smoothstep(0.3 + s, 0.3 - s * 0.3, abs(w.x)) * smoothstep(0.26 + s, 0.26 - s * 0.3, abs(w.y));
    win *= 0.7 + 0.5 * smoothstep(-0.3, 0.3, w.y - w.x);
    c += vec3(1.0, 0.97, 0.92) * win * 3.2;
    vec2 k = d.xy - (vec2(0.8, -0.25) - uLight * 0.2);
    c += vec3(0.75, 0.86, 1.0) * smoothstep(0.1 + s, 0.0, abs(k.x)) * smoothstep(0.5, 0.1, abs(k.y)) * 0.9;
    return c;
  }

  void main() {
    vec3 base = pow(vTint.rgb, vec3(2.2));
    float seed = vTint.a;
    float frost = vState.y;

    if (uPass < 0.5) {
      // on the tray: a soft shadow away from the light, and the coloured light
      // that a glass ball focuses inside it
      vec2 q = vP - (vec2(0.16, -0.2) - uLight * 0.12) * (1.0 + vLift * 5.0);
      float shade = smoothstep(1.35 + vLift * 2.0, 0.55, length(q)) * (0.62 - min(vLift, 0.3));
      vec2 k = vP - (vec2(0.36, -0.52) - uLight * 0.2) * (1.0 + vLift * 3.0);
      float spot = smoothstep(1.02, 0.1, length(k * vec2(1.0, 1.15))) * (1.0 - frost * 0.75);
      vec3 glow = pow(base * spot * 0.8 + base * spot * spot * 0.7, vec3(1.0 / 2.2)) * spot;
      color = vec4(glow, max(shade, 0.0));
      return;
    }

    float r = length(vP);
    float px = uPx;
    float edge = smoothstep(1.0 + px * 0.5, 1.0 - px * 1.0, r);
    if (edge <= 0.0) discard;
    vec3 n = vec3(vP, sqrt(max(0.0, 1.0 - r * r)));
    vec3 view = vec3(0.0, 0.0, -1.0);
    float fres = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);

    // walk through the inside
    vec3 ray = refract(view, n, 1.0 / 1.45);
    float far = -2.0 * dot(n, ray);
    vec3 ro = spin(vTurn, n), rd = spin(vTurn, ray);
    const int STEPS = 40;
    float dt = far / float(STEPS);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 lit = vec3(0.0);
    float clear = 1.0;
    float grey = 1.0 - (max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b))) / max(0.02, max(base.r, max(base.g, base.b)));
    vec3 pale = mix(base * 1.3, vec3(1.0), 0.13);
    pale = mix(pale, base * 0.62, smoothstep(0.6, 0.95, grey) * step(0.4, base.g));
    vec3 deep = base * base * 0.55 + base * 0.25;
    float twist = 1.6 + fract(seed * 7.31) * 2.4;
    float blades = 2.0 + floor(fract(seed * 3.77) * 2.0);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * dt * (float(i) + jitter);
      float rad = length(p.xy);
      float a = atan(p.y, p.x) + p.z * twist + seed * 6.28;
      // ribbons pinched at both poles, like a cat's eye
      float shell = smoothstep(0.86, 0.6, length(p)) * smoothstep(0.05, 0.22, rad);
      float wave = sin(a * blades + 0.7 * sin(p.z * 3.0 + seed * 9.0));
      float ribbon = smoothstep(0.78, 1.0, wave) * shell;
      float thread = smoothstep(0.955, 1.0, sin(a * blades + 2.1 + 0.4 * sin(p.z * 4.0))) * shell;
      float d = ribbon * 2.2 + thread * 3.4;
      float light = 0.62 + 0.5 * dot(normalize(n + vec3(-0.5, 0.7, 0.4)), vec3(-0.4, 0.55, 0.7));
      vec3 c = mix(pale, vec3(1.0, 0.98, 0.94), thread * 0.8) * light;
      float take = 1.0 - exp(-d * dt);
      lit += clear * take * c;
      clear *= 1.0 - take;
    }

    // light that crosses the ball and gathers on the side away from the light
    vec3 exitP = n + ray * far;
    float focus = smoothstep(0.1, 1.0, dot(normalize(exitP), normalize(vec3(0.5 - uLight.x * 0.3, -0.75 - uLight.y * 0.3, -0.25))));
    vec3 body = mix(deep, base, 0.55 + 0.3 * n.y * -1.0 + 0.2 * n.z);
    body *= 0.72 + 0.5 * n.z;
    body += base * focus * 1.5 + pale * pow(focus, 5.0) * 0.5;
    vec3 c = lit + clear * body;
    // thicker glass near the rim soaks up more light
    c *= mix(0.42, 1.0, smoothstep(0.0, 0.55, n.z));

    vec3 refl = reflect(view, n);
    c += room(refl, 0.0) * (fres * 0.8 + 0.045 * step(0.0, n.z));
    // the light, seen back through the far side, small and upside down
    c += base * room(vec3(-refl.xy * 0.9, 0.4), 0.12) * 0.05;

    if (frost > 0.0) {
      vec3 o = spin(vTurn, n);
      float g = noise(o * 5.0) * 0.5 + noise(o * 13.0) * 0.3 + noise(o * 34.0) * 0.2;
      float lam = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.65, 0.6)));
      vec3 ice = mix(vec3(0.30, 0.38, 0.46), vec3(0.86, 0.92, 0.96), lam * 0.8 + g * 0.28);
      ice += smoothstep(0.80, 0.9, noise(o * 48.0 + n)) * 0.5 * lam;
      ice += room(refl, 0.5) * 0.06 + vec3(0.6, 0.7, 0.8) * fres * 0.5;
      // it melts from the top down
      float line = smoothstep(0.0, 0.12, frost * 1.3 - 0.15 - (g - 0.5) * 0.5 - (0.5 - 0.5 * n.y) * (1.0 - frost) * 0.9);
      c = mix(c, ice, line);
    }

    c *= 1.0 + vState.x * 0.75;
    c += base * vState.x * 0.35;
    c *= 1.0 - vState.z;
    c = c / (1.0 + c * 0.16) * 1.1;
    color = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) * edge, edge);
  }`;

  const FLOATS = 16;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  class Glass {
    // Returns null when the browser cannot do WebGL2, so the caller can fall back.
    static create(canvas, onRestore) {
      try { return new Glass(canvas, onRestore); } catch (e) { console.warn('Glass marbles are off:', e.message); return null; }
    }

    constructor(canvas, onRestore) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('WebGL2 is not available');
      this.gl = gl;
      this.lost = false;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); onRestore(); });
      this.setup();
    }

    setup() {
      const gl = this.gl;
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      this.prog = prog;
      this.u = {};
      for (const n of ['uBoard', 'uPad', 'uPass', 'uPx', 'uLight', 'uTray']) this.u[n] = gl.getUniformLocation(prog, n);
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.data = new Float32Array(96 * FLOATS);
      this.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      for (let k = 0; k < 4; k++) {
        gl.enableVertexAttribArray(k + 1);
        gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, FLOATS * 4, k * 16);
        gl.vertexAttribDivisor(k + 1, 1);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    // marbles: [{ x, y, scale, lift, rgb: [r,g,b], seed, q: [x,y,z,w], glow, frost, dim }]
    draw(marbles, { rows, cols, pitch, pad, light, tray }) {
      if (this.lost) return;
      const gl = this.gl;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const w = Math.round((cols + pad * 2) * pitch * dpr);
      const h = Math.round((rows + pad * 2) * pitch * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      let o = 0;
      for (const m of marbles) {
        this.data.set([m.x, m.y, m.scale, m.lift, m.rgb[0], m.rgb[1], m.rgb[2], m.seed, m.q[0], m.q[1], m.q[2], m.q[3], m.glow, m.frost, m.dim, 0], o);
        o += FLOATS;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.prog);
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, o));
      gl.uniform2f(this.u.uBoard, cols, rows);
      gl.uniform1f(this.u.uPad, pad);
      gl.uniform2f(this.u.uLight, light[0], light[1]);
      gl.uniform3fv(this.u.uTray, tray);
      gl.uniform1f(this.u.uPx, 1 / (0.455 * pitch * dpr));
      for (let pass = 0; pass < 2; pass++) {
        gl.uniform1f(this.u.uPass, pass);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, marbles.length);
      }
    }
  }

  // Turn quaternion q by rolling dx, dy slots across the tray.
  // Colours are sampled in the marble's own space, so this keeps the inverse.
  Glass.roll = function (q, dx, dy) {
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-6) return q;
    const half = dist / 0.455 / 2;
    const s = Math.sin(half) / dist;
    // rolling right turns about the up axis; rolling down turns about the right axis
    const bx = -dy * s, by = -dx * s, bw = Math.cos(half);
    const [x, y, z, w] = q;
    const out = [
      w * bx + x * bw - z * by,
      w * by + y * bw + z * bx,
      z * bw + x * by - y * bx,
      w * bw - x * bx - y * by,
    ];
    const len = Math.hypot(...out) || 1;
    return out.map((v) => v / len);
  };

  Glass.randomTurn = function (rnd) {
    const a = rnd() * Math.PI * 2, b = rnd() * Math.PI * 2, c = rnd();
    return [Math.sqrt(1 - c) * Math.sin(a), Math.sqrt(1 - c) * Math.cos(a), Math.sqrt(c) * Math.sin(b), Math.sqrt(c) * Math.cos(b)];
  };

  root.Glass = Glass;
})(window);
