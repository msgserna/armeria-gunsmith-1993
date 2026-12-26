/* Shooting range in 3D: the game's own zombie (zombi.js), posed on the CPU and drawn with plain WebGL.
   World as in the game files: left-handed, y up, the zombie faces -z, 0.87 units tall; the game draws characters at 1.5 tiles per unit.
   Two cameras: straight ahead, and the game's own (a tile is 128 x 64 pixels and a floor 192 pixels at zoom 100 %). */
window.Tiro3D = function (canvas, Z) {
  'use strict';
  if (!Z || !Z.bones) return null;
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, f32 = s => new Float32Array(raw(s)), NB = Z.bones.length, NV = Z.nv;
  const POS = f32(Z.pos), UV = f32(Z.uv), TRI = new Uint16Array(raw(Z.tri)), BI = new Uint8Array(raw(Z.bi)), BW = new Uint8Array(raw(Z.bw)), OFF = f32(Z.off), NT = TRI.length / 3;
  const AN = {}; for (const k in Z.anims) { const a = Z.anims[k]; AN[k] = { n: a.n, s: a.s, q: new Int16Array(raw(a.q)), p: f32(a.p), mi: a.mi, pm: f32(a.pm) }; }
  /* which part of the body each vertex belongs to, by its strongest bone */
  const partOf = n => /Head|Neck/.test(n) ? 'head' : /UpperArm|Forearm|Hand|Finger|Thigh|Calf|Foot|Toe/.test(n) ? 'limb' : 'torso';
  const VB = Array.from({ length: NV }, (_, v) => Z.bones[BI[v * 4]]), VP = VB.map(partOf);
  const weld = {}, WD = new Uint16Array(NV); for (let v = 0; v < NV; v++) { const k = [0, 1, 2].map(j => POS[v * 3 + j].toFixed(4)).join(); WD[v] = weld[k] ??= v; }

  /* ---- pose ---- */
  const quat = new Float32Array(NB * 4), loc = new Float32Array(NB * 3), W = new Float32Array(NB * 16), V = new Float32Array(NV * 3), N = new Float32Array(NV * 3), acc = new Float32Array(NV * 3);
  function sample(a, t, q, p) {
    const x = Math.min(1, Math.max(0, t / a.s)) * (a.n - 1), i = Math.min(a.n - 2, Math.floor(x)), u = x - i;
    for (let b = 0; b < NB; b++) {
      let d = 0; const A = (i * NB + b) * 4, C = A + NB * 4; for (let j = 0; j < 4; j++) d += a.q[A + j] * a.q[C + j]; const g = d < 0 ? -1 : 1; let l = 0;
      for (let j = 0; j < 4; j++) { const v = a.q[A + j] * (1 - u) + a.q[C + j] * u * g; q[b * 4 + j] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) q[b * 4 + j] /= l;
      for (let j = 0; j < 3; j++) p[b * 3 + j] = a.p[b * 3 + j];
    }
    const m = a.mi.length; a.mi.forEach((b, k) => { for (let j = 0; j < 3; j++) p[b * 3 + j] = a.pm[(i * m + k) * 3 + j] * (1 - u) + a.pm[((i + 1) * m + k) * 3 + j] * u; });
  }
  const L = new Float32Array(16), S = new Float32Array(16), mul = (o, oi, a, ai, b, bi) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[oi + i * 4 + j] = a[ai + i * 4] * b[bi + j] + a[ai + i * 4 + 1] * b[bi + 4 + j] + a[ai + i * 4 + 2] * b[bi + 8 + j] + a[ai + i * 4 + 3] * b[bi + 12 + j]; };
  function skin() {
    const M = skin.m ||= new Float32Array(NB * 16);
    for (let b = 0; b < NB; b++) {
      const w = -quat[b * 4], x = quat[b * 4 + 1], y = quat[b * 4 + 2], z = quat[b * 4 + 3];
      L[0] = 1 - 2 * (y * y + z * z); L[1] = 2 * (x * y + z * w); L[2] = 2 * (x * z - y * w); L[4] = 2 * (x * y - z * w); L[5] = 1 - 2 * (x * x + z * z); L[6] = 2 * (y * z + x * w); L[8] = 2 * (x * z + y * w); L[9] = 2 * (y * z - x * w); L[10] = 1 - 2 * (x * x + y * y);
      L[12] = loc[b * 3]; L[13] = loc[b * 3 + 1]; L[14] = loc[b * 3 + 2]; L[15] = 1;
      if (Z.par[b] < 0) W.set(L, b * 16); else mul(W, b * 16, L, 0, W, Z.par[b] * 16);
      mul(M, b * 16, OFF, b * 16, W, b * 16);
    }
    for (let v = 0; v < NV; v++) {
      const x = POS[v * 3], y = POS[v * 3 + 1], z = POS[v * 3 + 2]; let a = 0, b = 0, c = 0;
      for (let j = 0; j < 4; j++) { const w = BW[v * 4 + j] / 255; if (!w) continue; const m = BI[v * 4 + j] * 16; a += w * (x * M[m] + y * M[m + 4] + z * M[m + 8] + M[m + 12]); b += w * (x * M[m + 1] + y * M[m + 5] + z * M[m + 9] + M[m + 13]); c += w * (x * M[m + 2] + y * M[m + 6] + z * M[m + 10] + M[m + 14]); }
      V[v * 3] = a; V[v * 3 + 1] = b; V[v * 3 + 2] = c;
    }
    acc.fill(0);
    for (let t = 0; t < NT; t++) {
      const i = TRI[t * 3] * 3, j = TRI[t * 3 + 1] * 3, k = TRI[t * 3 + 2] * 3, ax = V[j] - V[i], ay = V[j + 1] - V[i + 1], az = V[j + 2] - V[i + 2], bx = V[k] - V[i], by = V[k + 1] - V[i + 1], bz = V[k + 2] - V[i + 2], n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      for (const v of [i, j, k]) { const w = WD[v / 3] * 3; acc[w] += n[0]; acc[w + 1] += n[1]; acc[w + 2] += n[2]; }
    }
    for (let v = 0; v < NV; v++) { const w = WD[v] * 3, l = Math.hypot(acc[w], acc[w + 1], acc[w + 2]) || 1; for (let j = 0; j < 3; j++) N[v * 3 + j] = acc[w + j] / l; }
  }

  /* ---- drawing ---- */
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, `attribute vec3 p,n;attribute vec2 u;uniform mat4 m;uniform vec3 o,s;uniform float size;varying vec2 uv;varying float li;
    void main(){gl_Position=m*vec4(p*s+o,1.);gl_PointSize=size/gl_Position.w;uv=u;vec3 q=normalize(n*s);li=.50+.42*max(0.,dot(q,normalize(vec3(-.55,.75,-.6))))+.22*max(0.,dot(q,normalize(vec3(.8,.1,-.45))));}`));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 uv;varying float li;uniform sampler2D t;uniform vec4 tint;uniform float mode;
    void main(){if(mode>2.5){gl_FragColor=tint;return;}if(mode>1.5){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=tint;return;}vec4 c=texture2D(t,uv);if(mode>.5)gl_FragColor=vec4(c.rgb*tint.rgb,c.a*tint.a);else{if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*li*tint.rgb,1.);}}`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
  const U = {}; for (const k of ['m', 'o', 's', 'size', 't', 'tint', 'mode']) U[k] = gl.getUniformLocation(prog, k); const A = { p: gl.getAttribLocation(prog, 'p'), n: gl.getAttribLocation(prog, 'n'), u: gl.getAttribLocation(prog, 'u') };
  const buf = (d, t = gl.ARRAY_BUFFER, h = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, h); return b; };
  const bV = buf(V, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bN = buf(N, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bU = buf(UV), bT = buf(TRI, gl.ELEMENT_ARRAY_BUFFER), bP = buf(new Float32Array(3 * 200), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const attr = (a, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 0, 0); };
  const texture = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); fill(t, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const fill = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  const cv = (w, h, d) => { const c = document.createElement('canvas'); c.width = w; c.height = h; d?.(c.getContext('2d'), w, h); return c; };
  const quad = (a, b, c, d) => ({ p: buf(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d])), u: buf(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1])) });
  /* paper target behind, sandy floor, wall and a soft shadow */
  const BD = { x: .98, y0: .02, y1: 1.32, z: 1.15 }, paper = (g, w, h) => {
    g.fillStyle = '#e9e0c9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a26'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.fillStyle = '#2a2a26'; g.font = '700 24px sans-serif'; g.textAlign = 'center';
    for (let i = 1; i <= 6; i++) { g.beginPath(); g.arc(w / 2, h * .47, i * 74, 0, 7); g.globalAlpha = .55; g.stroke(); g.globalAlpha = .7; if (i < 6) { g.fillText(10 - i, w / 2 - i * 74 - 20 + 0, h * .47 + 8); g.fillText(10 - i, w / 2 + i * 74 + 20, h * .47 + 8); } } g.globalAlpha = 1; };
  const board = cv(1024, 680, paper), tBoard = texture(board), qBoard = quad([-BD.x, BD.y1, BD.z], [BD.x, BD.y1, BD.z], [BD.x, BD.y0, BD.z], [-BD.x, BD.y0, BD.z]);
  const tFloor = texture(cv(256, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#4b4a3d'); l.addColorStop(1, '#8a8164'); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? '#0001' : '#fff1'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } })), qFloor = quad([-9, 0, 4], [9, 0, 4], [9, 0, -9], [-9, 0, -9]);
  const tWall = texture(cv(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#20262a'); l.addColorStop(.75, '#3d4540'); l.addColorStop(1, '#4b4a3d'); g.fillStyle = l; g.fillRect(0, 0, w, h); })), qWall = quad([-9, 5, 4], [9, 5, 4], [9, 0, 4], [-9, 0, 4]);
  const tShade = texture(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#000c'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })), bShade = buf(new Float32Array(18), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const solid = (p, u, i, n) => { if (!n) { n = new Float32Array(p.length); for (let t = 0; t < i.length; t += 3) { const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3], x = [0, 1, 2].map(j => p[b + j] - p[a + j]), y = [0, 1, 2].map(j => p[c + j] - p[a + j]), v = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (const q of [a, b, c]) for (let j = 0; j < 3; j++) n[q + j] += v[j]; } for (let q = 0; q < n.length; q += 3) { const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1; for (let j = 0; j < 3; j++) n[q + j] /= l; } } return { p: buf(p), n: buf(n), u: buf(u), i: buf(i, gl.ELEMENT_ARRAY_BUFFER), c: i.length }; };
  const box = (() => { const p = [], n = [], i = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const k = p.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0], m = [0, 0, 0]; q[a] = s * .5; q[(a + 1) % 3] = u * .5; q[(a + 2) % 3] = v * .5; m[a] = s; p.push(...q); n.push(...m); } i.push(k, k + 1, k + 2, k, k + 2, k + 3); } return solid(new Float32Array(p), new Float32Array(p.length / 3 * 2), new Uint16Array(i), new Float32Array(n)); })();
  const drum = (() => { const p = [], n = [], i = [], S = 14; for (let k = 0; k < S; k++) { const a = k / S * 6.2832, b = (k + 1) / S * 6.2832, o = p.length / 3, P = [[Math.sin(a), Math.cos(a)], [Math.sin(b), Math.cos(b)]]; for (const x of [-.5, .5]) for (const q of P) { p.push(x, q[0], q[1]); n.push(0, q[0], q[1]); } i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); for (const x of [-.5, .5]) { const c = p.length / 3; p.push(x, 0, 0, x, ...P[0], x, ...P[1]); n.push(x * 2, 0, 0, x * 2, 0, 0, x * 2, 0, 0); i.push(c, c + 1, c + 2); } } return solid(new Float32Array(p), new Float32Array(p.length / 3 * 2), new Uint16Array(i), new Float32Array(n)); })();
  /* the car: 4.74 tiles long, as its script says; its mesh lies with z up */
  const T3L = 1 / 1.5, CARL = 4.74, car = (() => { const a = f32(Z.car.pos), p = new Float32Array(a.length), k = CARL / 327.08 * T3L; for (let i = 0; i < a.length; i += 3) { p[i] = a[i] * k; p[i + 1] = (a[i + 2] + 41.94) * k + .1; p[i + 2] = (a[i + 1] + .94) * k; } return solid(p, f32(Z.car.uv), new Uint16Array(raw(Z.car.tri))); })();
  const white = cv(4, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); }), tWhite = texture(white), tCar = texture(white), tMe = texture(white);
  const load = (u, t) => { const i = new Image(); i.src = u; return i.decode().then(() => fill(t, i)).catch(() => {}); }, extra = [load(Z.car.tex, tCar), load(Z.me, tMe)];
  const TN = 128, tTile = texture(cv(TN, TN, g => { g.fillStyle = '#565a52'; g.fillRect(0, 0, TN, TN); for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? '#0002' : '#fff1'; g.fillRect(Math.random() * TN, Math.random() * TN, 2, 2); } g.strokeStyle = '#ffffff38'; g.lineWidth = 2; g.strokeRect(0, 0, TN, TN); })); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
  const G = 60, g0 = -(G + .5) * T3L, g1 = (G + .5) * T3L, qTile = { p: buf(new Float32Array([g0, 0, g0, g1, 0, g0, g1, 0, g1, g0, 0, g0, g1, 0, g1, g0, 0, g1])), u: buf(new Float32Array([0, 0, 2 * G + 1, 0, 2 * G + 1, 2 * G + 1, 0, 0, 2 * G + 1, 2 * G + 1, 0, 2 * G + 1])) };
  /* the line of tiles between the two, painted and numbered from you */
  const tLine = texture(white), qLine = { p: buf(new Float32Array(18), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), u: qBoard.u }; let lined = 0;
  function line() { if (lined === dist) return; lined = dist; const c = 64, n = Math.max(1, dist); fill(tLine, cv(c, c * n, g => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#ff6a2b99' : '#ff6a2b55'; g.fillRect(3, i * c + 2, c - 6, c - 4); const k = n - i; if (k === n || k % 5 === 0) { g.save(); g.translate(c / 2, (i + .5) * c); g.rotate(-Math.PI / 2); g.scale(1, 1); g.fillStyle = '#fff'; g.font = '700 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, 0, 2); g.restore(); } } })); const a = .5 * T3L, z0 = .5 * T3L, z1 = (.5 - n) * T3L; gl.bindBuffer(gl.ARRAY_BUFFER, qLine.p); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([-a, .004, z0, a, .004, z0, a, .004, z1, -a, .004, z0, a, .004, z1, -a, .004, z1])); }
  /* you, aiming a long gun or a handgun */
  const ME = {}; let gun = 'AimR'; function person(k) { sample(AN[k], 0, quat, loc); skin(); const h = Z.bones.findIndex(b => /R_Hand$/.test(b)) * 16; ME[k] = { p: buf(V.slice()), n: buf(N.slice()), h: [W[h + 12], W[h + 13], W[h + 14]] }; }
  const SK = 512, skinC = cv(SK, SK), tSkin = texture(skinC), imgs = Z.tex.map(u => { const i = new Image(); i.src = u; i.decode?.().then(() => { if (look === imgs.indexOf(i)) dress(); }).catch(() => {}); return i; });
  let look = 0, dist = 8, D = 2.3, shake = 0, cur = 'Idle', from = null, t0 = 0, now = 0, hold = false, bits = [], dirty = true, cw = 1, ch = 1; const CY = .47, FOV = 1 / Math.tan(17.5 * Math.PI / 180);
  function dress() { const g = skinC.getContext('2d'); if (imgs[look].complete && imgs[look].naturalWidth) g.drawImage(imgs[look], 0, 0); fill(tSkin, skinC); dirty = true; }
  const f = () => [FOV * ch / cw, FOV];
  const cam = () => [0, CY + shake * .02 + D * .012, -D];
  /* game camera: x runs down-right, y down-left; the zombie looks along +y and you stand dist tiles down that line */
  let iso = false, zoom = 1, SW = 1920, SH = 1080, trace = null, marks = []; const LV = [.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5], K = z => Math.max(cw / SW, ch / SH) / z;
  function mat() {
    if (iso) { const k = K(zoom), a = 2 * k / cw, b = 2 * k / ch, d = 1 / 60; return [96 * a, -48 * b, -d, 0, 0, 117.57 * b, -.75 * d, 0, 96 * a, 48 * b, d, 0, 32 * dist * a, (16 * dist - 45 - shake * 3) * b, 0, 1]; }
    const c = cam(), g = f(); return [g[0], 0, 0, 0, 0, g[1], 0, 0, 0, 0, 1.0067, 1, -g[0] * c[0], -g[1] * c[1], -.4013 - 1.0067 * c[2], -c[2]];
  }
  let mt = null; const see = () => { mt = mat(); };
  function toScreen(x, y, z) { const m = mt, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, iso ? m[2] * x + m[6] * y + m[10] * z + m[14] : w]; }
  const ground = (x, y) => { const m = mt, a = (x - m[12]) / m[0], b = (y - m[13]) / m[9]; return [(a - b) / 2, 0, (a + b) / 2]; }, tall = () => iso ? 204 * K(zoom) / ch : 1.4;
  /* the closest zoom of the game, from the asked one out, where both of you fit */
  function setIso(on, z, sw, sh) { iso = on; SW = sw; SH = sh; cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; const k = Math.max(cw / SW, ch / SH); zoom = LV.find(l => l >= z && 64 * dist + 130 <= cw / k * l && 32 * dist + 120 <= ch / k * l * .86) || 2.5; see(); return zoom; }
  function step(ms) {
    const dt = Math.min(.05, (ms - now) / 1000 || 0); now = ms; const a = AN[cur]; let t = (now - t0) / 1000;
    if (t > a.s) { if (cur === 'Idle') t = t % (2 * a.s); else if (hold) t = a.s; else { play('Idle'); return step(ms); } } if (cur === 'Idle' && t > a.s) t = 2 * a.s - t;
    sample(a, t, quat, loc);
    if (from) { const u = Math.min(1, (now - t0) / 130); for (let b = 0; b < NB; b++) { let d = 0; for (let j = 0; j < 4; j++) d += from.q[b * 4 + j] * quat[b * 4 + j]; const g = d < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { const v = from.q[b * 4 + j] * (1 - u) * g + quat[b * 4 + j] * u; quat[b * 4 + j] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) quat[b * 4 + j] /= l; for (let j = 0; j < 3; j++) loc[b * 3 + j] = from.p[b * 3 + j] * (1 - u) + loc[b * 3 + j] * u; } if (u >= 1) from = null; }
    skin(); shake *= Math.pow(.0005, dt); D += (1.55 + dist * .095 - D) * Math.min(1, dt * 8);
    for (const b of bits) { b.v[1] -= 2.6 * dt; for (let j = 0; j < 3; j++) b.p[j] += b.v[j] * dt; if (b.p[1] < .004) { b.p[1] = .004; b.v = [0, 0, 0]; } b.t -= dt; } bits = bits.filter(b => b.t > 0);
  }
  function draw() {
    const r = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(canvas.clientWidth * r)), h = Math.max(1, Math.round(canvas.clientHeight * r)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } cw = w; ch = h;
    gl.viewport(0, 0, w, h); gl.clearColor(.13, .15, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    see(); gl.uniformMatrix4fv(U.m, false, mt); gl.uniform3f(U.o, 0, 0, 0); gl.uniform3f(U.s, 1, 1, 1); gl.disableVertexAttribArray(A.n);
    const flat = (q, t, a = 1) => { gl.uniform1f(U.mode, 1); gl.uniform4f(U.tint, 1, 1, 1, a); gl.bindTexture(gl.TEXTURE_2D, t); attr(A.p, q.p, 3); attr(A.u, q.u, 2); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    if (iso) { gl.disable(gl.DEPTH_TEST); flat(qTile, tTile); line(); flat(qLine, tLine); gl.enable(gl.DEPTH_TEST); } else { flat(qWall, tWall); flat(qFloor, tFloor); flat(qBoard, tBoard); }
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let v = 0; v < NV; v++) { x0 = Math.min(x0, V[v * 3]); x1 = Math.max(x1, V[v * 3]); z0 = Math.min(z0, V[v * 3 + 2]); z1 = Math.max(z1, V[v * 3 + 2]); } x0 -= .07; x1 += .07; z0 -= .07; z1 += .07;
    gl.bindBuffer(gl.ARRAY_BUFFER, bShade); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([x0, .003, z1, x1, .003, z1, x1, .003, z0, x0, .003, z1, x1, .003, z0, x0, .003, z0])); gl.depthMask(false); if (iso) gl.disable(gl.DEPTH_TEST); flat({ p: bShade, u: qBoard.u }, tShade, .75); if (iso) { scene(flat); gl.enable(gl.DEPTH_TEST); } gl.depthMask(true); if (iso) bodies();
    gl.uniform1f(U.mode, 0); gl.uniform4f(U.tint, 1, 1, 1, 1); gl.bindTexture(gl.TEXTURE_2D, tSkin); gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V); gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferSubData(gl.ARRAY_BUFFER, 0, N); attr(A.p, bV, 3); attr(A.n, bN, 3); attr(A.u, bU, 2); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bT); gl.drawElements(gl.TRIANGLES, TRI.length, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(A.n); gl.disableVertexAttribArray(A.u);
    const dots = (l, col, size) => { if (!l.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(l.slice(-190).flat())); attr(A.p, bP, 3); gl.uniform1f(U.mode, 2); gl.uniform1f(U.size, size); gl.uniform4f(U.tint, ...col); gl.drawArrays(gl.POINTS, 0, Math.min(190, l.length)); }, px = iso ? Math.max(2, 5 * K(zoom)) : h * .022;
    dots(bits.filter(b => !b.dust).map(b => b.p), [.42, .03, .03, .95], px); dots(bits.filter(b => b.dust).map(b => b.p), [.72, .68, .58, .8], px);
    if (iso) dots(marks, [.06, .06, .05, 1], px * 1.3);
    if (iso && trace && now < trace.t) { gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(trace.l.flatMap(q => [...trace.a, ...q]))); attr(A.p, bP, 3); gl.uniform1f(U.mode, 3); gl.uniform4f(U.tint, 1, .86, .5, .75); gl.drawArrays(gl.LINES, 0, trace.l.length * 2); dots([trace.a], [1, .8, .35, 1], px * 5); gl.enable(gl.DEPTH_TEST); }    dirty = false;
  }
  const thing = (q, t, o, s, tint = [1, 1, 1]) => { gl.uniform1f(U.mode, 0); gl.uniform3f(U.o, ...o); gl.uniform3f(U.s, ...s); gl.uniform4f(U.tint, ...tint, 1); gl.bindTexture(gl.TEXTURE_2D, t); attr(A.p, q.p, 3); attr(A.n, q.n, 3); attr(A.u, q.u, 2); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.i || bT); gl.drawElements(gl.TRIANGLES, q.c || TRI.length, gl.UNSIGNED_SHORT, 0); };
  const cars = () => { const n = Math.max(1, Math.floor(dist / CARL)); return Array.from({ length: n }, (_, i) => [-2.4 * T3L, 0, (CARL * (i + .5) - dist) * T3L]); };
  function scene(flat) { const sh = (x, z, w, l) => { gl.uniform3f(U.o, x, 0, z); gl.uniform3f(U.s, w, 1, l); flat(qUnit, tShade, .8); }; for (const c of cars()) sh(c[0], c[2], 1.62, 3.9); sh(0, -dist * T3L, .5, .5); gl.uniform3f(U.o, 0, 0, 0); gl.uniform3f(U.s, 1, 1, 1); }
  const qUnit = { p: buf(new Float32Array([-.5, .003, -.5, .5, .003, -.5, .5, .003, .5, -.5, .003, -.5, .5, .003, .5, -.5, .003, .5])), u: qBoard.u };
  function bodies() {
    for (const c of cars()) { thing(car, tCar, c, [1, 1, 1]); for (const x of [-1, 1]) for (const z of [-1, 1]) thing(drum, tWhite, [c[0] + x * .72 * T3L, .3 * T3L, c[2] + (z * 1.5 + .02) * T3L], [.2 * T3L, .3 * T3L, .3 * T3L], [.13, .13, .13]); }
    const z = -dist * T3L, m = ME[gun], l = gun === 'AimR' ? .5 : .13; thing({ p: m.p, n: m.n, u: bU }, tMe, [0, 0, z], [-1, 1, -1]);
    thing(box, tWhite, [-m.h[0], m.h[1] + .025, z - m.h[2] + l * .32], [.022, .035, l], [.12, .12, .13]); gl.uniform3f(U.o, 0, 0, 0); gl.uniform3f(U.s, 1, 1, 1);
  }
  /* flash at the muzzle and a line to every landing point */
  function shot(l) { const m = ME[gun]; trace = { t: now + 90, a: [-m.h[0], m.h[1] + .03, -dist * T3L - m.h[2] + (gun === 'AimR' ? .42 : .12)], l: l.slice(0, 20).map(q => q.pos || ground(q.x, q.y)) }; }
  /* ---- aiming: x and y from -1 to 1 ---- */
  function pick(x, y) {
    const P = []; for (let v = 0; v < NV; v++) P.push(toScreen(V[v * 3], V[v * 3 + 1], V[v * 3 + 2])); let best = null;
    for (let t = 0; t < NT; t++) {
      const i = TRI[t * 3], j = TRI[t * 3 + 1], k = TRI[t * 3 + 2], a = P[i], b = P[j], c = P[k], d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue;
      const v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d, u = 1 - v - w; if (u < 0 || v < 0 || w < 0) continue;
      const z = u * a[2] + v * b[2] + w * c[2]; if (!best || z < best.z) { const m = u >= v && u >= w ? i : v >= w ? j : k; best = { x, y, z, part: VP[m], bone: VB[m], uv: [0, 1].map(e => u * UV[i * 2 + e] + v * UV[j * 2 + e] + w * UV[k * 2 + e]), pos: [0, 1, 2].map(e => u * V[i * 3 + e] + v * V[j * 3 + e] + w * V[k * 3 + e]) }; }
    }
    return best;
  }
  /* a visible point of that part; near (x, y) if given */
  function spot(part, x, y, spread = .05) {
    spread *= tall() / 1.4;
    if (x !== undefined) for (let i = 0; i < 12; i++) { const r = spread * i / 12, a = Math.random() * 6.3, h = pick(x + Math.cos(a) * r * ch / cw, y + Math.sin(a) * r); if (h && (!part || h.part === part)) return h; }
    const T = []; for (let t = 0; t < NT; t++) if (VP[TRI[t * 3]] === part) T.push(t);
    for (let i = 0; i < 200; i++) { const t = T[Math.floor(Math.random() * T.length)] * 3, q = [0, 1, 2].map(e => (V[TRI[t] * 3 + e] + V[TRI[t + 1] * 3 + e] + V[TRI[t + 2] * 3 + e]) / 3), s = toScreen(...q), h = pick(s[0], s[1]); if (h && h.part === part) return h; }
    return null;
  }
  function middle(part) { let x = 0, y = 0, n = 0; for (let v = 0; v < NV; v++) if (part === 'limb' ? /_L_Thigh|_L_Calf/.test(VB[v]) : VP[v] === part) { const s = toScreen(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); x += s[0]; y += s[1]; n++; } return [x / n, y / n]; }
  function wound(h, big) {
    const g = skinC.getContext('2d'), x = h.uv[0] * SK, y = h.uv[1] * SK, R = big ? 15 : 9;
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3, r = Math.random() * R * 1.5; g.fillStyle = `rgba(${90 + Math.random() * 40 | 0},6,6,${.25 + Math.random() * .4})`; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1 + Math.random() * R * .4, 0, 7); g.fill(); }
    g.fillStyle = '#120202'; g.beginPath(); g.arc(x, y, big ? 4.5 : 3.2, 0, 7); g.fill(); fill(tSkin, skinC);
    for (let i = 0; i < (big ? 26 : 13); i++) bits.push({ p: [...h.pos], v: [(Math.random() - .5) * .9, Math.random() * .8, (Math.random() - .65) * .9], t: 1.2 + Math.random() });
  }
  /* a miss: a hole in the paper, close to where you aimed but clear of the body */
  function stray(x, y) {
    if (iso) { const s = tall(); for (let i = 0; i < 80; i++) { const r = s * (.12 + i * .012 + Math.random() * .2), a = Math.random() * 6.3, X = x + Math.cos(a) * r * ch / cw, Y = y + Math.sin(a) * r; if (pick(X, Y)) continue; const q = ground(X, Y); marks.push(q); if (marks.length > 150) marks.shift(); for (let j = 0; j < 7; j++) bits.push({ dust: 1, p: [...q], v: [(Math.random() - .5) * .5, .3 + Math.random() * .6, (Math.random() - .5) * .5], t: .5 }); return { x: X, y: Y }; } return { x, y }; }
    for (let i = 0; i < 60; i++) {
      const r = .08 + i * .012 + Math.random() * .12, a = Math.random() * 6.3, X = x + Math.cos(a) * r * ch / cw, Y = y + Math.sin(a) * r; if (pick(X, Y)) continue; const c = cam(), g = f(), k = BD.z - c[2], wx = X * k / g[0] + c[0], wy = Y * k / g[1] + c[1];
      if (Math.abs(wx) > BD.x * .96 || wy > BD.y1 * .97 || wy < BD.y0 + .04) continue; hole((wx + BD.x) / (2 * BD.x), (BD.y1 - wy) / (BD.y1 - BD.y0)); return { x: X, y: Y };
    }
    return { x, y };
  }
  function hole(u, v) { const g = board.getContext('2d'), x = u * board.width, y = v * board.height; g.fillStyle = '#b9ab88'; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(x + Math.cos(i * .7) * (8 + Math.random() * 5), y + Math.sin(i * .7) * (8 + Math.random() * 5)); g.fill(); g.fillStyle = '#17150f'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); fill(tBoard, board); dirty = true; }
  function play(n, keep) { from = { q: quat.slice(), p: loc.slice() }; cur = n; t0 = now; hold = !!keep; }
  function react(h, dead) {
    const side = /_L_/.test(h.bone) ? 'L' : /_R_/.test(h.bone) ? 'R' : h.pos[0] > .012 ? 'L' : h.pos[0] < -.012 ? 'R' : Math.random() < .5 ? 'L' : 'R', arm = /Arm|Hand|Finger|Forearm/.test(h.bone), leg = h.part === 'limb' && !arm;
    if (dead) return play(h.part === 'head' ? (Math.random() < .5 ? 'ShotHeadFallBwd' : 'ShotHeadFallFwd') : leg ? 'ShotLegFall_' + side : Math.random() < .3 ? 'Death' : 'ShotChestStepFall_' + side, true);
    play(h.part === 'head' ? (side === 'L' ? 'HitReact_HeadLeft' : 'HitReact_HeadRight') : leg ? 'ShotLeg_' + side : arm ? 'ShotShoulder_' + side : h.pos[1] < .56 ? (Math.random() < .5 ? 'ShotBelly' : 'ShotBellyStep') : 'ShotChest' + side);
  }
  function fresh() { look = (look + 1 + Math.floor(Math.random() * (imgs.length - 1))) % imgs.length; dress(); paper(board.getContext('2d'), board.width, board.height); fill(tBoard, board); bits = []; marks = []; trace = null; play('Idle'); from = null; }
  let raf = 0; const loop = ms => { raf = 0; if (!canvas.isConnected || !canvas.clientWidth) return; step(ms); draw(); raf = requestAnimationFrame(loop); }, start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  person('AimR'); person('AimP'); sample(AN.Idle, 0, quat, loc); skin(); dress(); cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; see();
  return { start, setIso, shot, me: k => { gun = k; }, get iso() { return iso; }, get zoom() { return zoom; }, fresh, pick, spot, middle, wound, stray, react, play, step, draw, anims: Object.keys(AN), setDist: d => { dist = d; }, kick: v => { shake = Math.min(3, shake + v); }, ready: Promise.all([...extra, ...imgs.map(i => i.decode?.().catch(() => {}))]), get look() { return look; }, set look(v) { look = v; dress(); }, screen: toScreen, warp: () => { D = 1.55 + dist * .095; see(); } };
};
