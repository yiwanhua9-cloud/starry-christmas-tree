// Renderer, interaction and sound. No library: plain WebGL 2.
const $ = i => document.getElementById(i);
const M4 = {
  mul(a, b){const o = new Float32Array(16); for (let c = 0; c < 4; c++)for (let r = 0; r < 4; r++){let s = 0; for (let k = 0; k < 4; k++)s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;} return o;},
  persp(f, a, n, z){const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]);},
  ortho(w, h, n, z){return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (z - n), 0, 0, 0, -(z + n) / (z - n), 1]);},
  look(e, t){const z = V.norm(V.sub(e, t)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);},
  inv(m){const o = new Float64Array(16), a = Array.from(m), I = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; // Gauss-Jordan, columns as rows of the transpose
    for (let i = 0; i < 4; i++){let p = i; for (let r = i + 1; r < 4; r++)if (Math.abs(a[r * 4 + i]) > Math.abs(a[p * 4 + i]))p = r;
      if (p !== i)for (let c = 0; c < 4; c++){[a[i * 4 + c], a[p * 4 + c]] = [a[p * 4 + c], a[i * 4 + c]]; [I[i * 4 + c], I[p * 4 + c]] = [I[p * 4 + c], I[i * 4 + c]];}
      const d = 1 / a[i * 4 + i]; for (let c = 0; c < 4; c++){a[i * 4 + c] *= d; I[i * 4 + c] *= d;}
      for (let r = 0; r < 4; r++)if (r !== i){const f = a[r * 4 + i]; for (let c = 0; c < 4; c++){a[r * 4 + c] -= f * a[i * 4 + c]; I[r * 4 + c] -= f * I[i * 4 + c];}}}
    return new Float32Array(I);},
};
const FOV = 40 * Math.PI / 180, SUN = V.norm([-.5, .82, .62]), SKYR = 180, NF = [.4, 420];
const TIER = [
  {name: '流畅', sc: .6, ao: 4, cs: 4, ssr: 10, dof: 6, mb: 4, nl: 11, sh: 1024, sky: .75},
  {name: '均衡', sc: .8, ao: 6, cs: 6, ssr: 16, dof: 10, mb: 6, nl: 12, sh: 1536, sky: 1},
  {name: '精细', sc: 1, ao: 10, cs: 10, ssr: 28, dof: 20, mb: 8, nl: 14, sh: 2048, sky: 1.15},
];
const FX = [['maps', '法线与粗糙度贴图'], ['ibl', 'HDR 环境光照'], ['shadow', '阴影与接触阴影'], ['ao', '环境光遮蔽'], ['ssr', '屏幕空间反射'], ['fog', '大气透视'], ['dof', '景深'], ['bloom', '辉光'], ['taa', '时间抗锯齿'], ['mb', '运动模糊'], ['tone', '电影色调']];
const fx = Object.fromEntries(FX.map(f => [f[0], true]));
const VIEWS = ['成品', '底色', '法线', '粗糙度', '遮蔽'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const E = {ds: 1, tier: 1, auto: true, view: 0, t: 0, frame: 0, fps: 0, grow: calm ? 9 : 0};
const cam = {az: 0, el: -.02, zoom: 1, taz: 0, tel: -.02, tzoom: 1};
const act = {sky: 0, lamp: 1, lampTo: 1, star: 0, man: 9, train: 0, trainV: .22, trainA: .5, note: 0, hold: 0, wind: [0, 0, 0], tried: new Set(), wink: 6};
const ptr = new Map(); let hold = null, pinch = 0, scene, gl, cv, G = {};

// ---------- GL helpers ----------
function prog(vs, fs){
  const mk = (t, s) => {const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h;}, p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))throw new Error('shader: ' + (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let unit = 0; gl.useProgram(p);
  for (let i = 0; i < n; i++){const f = gl.getActiveUniform(p, i), k = f.name.replace('[0]', ''), l = gl.getUniformLocation(p, f.name), T = f.type, smp = T === gl.SAMPLER_2D || T === gl.SAMPLER_CUBE || T === gl.SAMPLER_2D_SHADOW;
    if (smp){const q = unit++; gl.uniform1i(l, q); u[k] = x => {gl.activeTexture(gl.TEXTURE0 + q); gl.bindTexture(T === gl.SAMPLER_CUBE ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D, x);};}
    else u[k] = T === gl.FLOAT ? x => gl.uniform1f(l, x) : T === gl.INT ? x => gl.uniform1i(l, x) : T === gl.FLOAT_VEC2 ? x => gl.uniform2fv(l, x) : T === gl.FLOAT_VEC3 ? x => gl.uniform3fv(l, x) : T === gl.FLOAT_VEC4 ? x => gl.uniform4fv(l, x) : x => gl.uniformMatrix4fv(l, false, x);}
  return {p, u, use(o){gl.useProgram(p); for (const k in o)u[k]?.(o[k]); return this;}};
}
function tex(w, h, ifmt, fmt, type, filt, data = null, wrap = gl.CLAMP_TO_EDGE){const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;}
const hdr = (w, h) => tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
function fbo(cols, dep){const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); cols.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (dep)gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep, 0);
  gl.drawBuffers(cols.length ? cols.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)throw new Error('framebuffer'); return f;}
function pass(f, w, h, pr, o){gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); pr.use(o); gl.drawArrays(gl.TRIANGLES, 0, 3);}

// ---------- start-up ----------
function boot(canvas){
  cv = canvas; gl = cv.getContext('webgl2', {alpha: false, antialias: false, depth: false, powerPreference: 'high-performance'});
  if (!gl)throw new Error('no webgl2'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))throw new Error('no float targets');
  G = {}; G.emptyVAO = gl.createVertexArray(); gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER);
  for (const [k, v, f] of [['stroke', 'strokeV', 'strokeF'], ['mesh', 'meshV', 'meshF'], ['shad', 'shadV', 'shadF'], ['pref', 'quad', 'prefF'], ['ao', 'quad', 'aoF'], ['lit', 'quad', 'litF'], ['taa', 'quad', 'taaF'], ['dof', 'quad', 'dofF'], ['mb', 'quad', 'mbF'], ['down', 'quad', 'downF'], ['up', 'quad', 'upF'], ['fin', 'quad', 'finF']])G[k] = prog(SH[v], SH[f]);
  const b = brushMaps(); G.nrm = tex(b.W, b.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, b.nrm); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.generateMipmap(gl.TEXTURE_2D);
  G.hgt = tex(b.W, b.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, b.hgt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.generateMipmap(gl.TEXTURE_2D);
  // ribbon: four segments
  const rib = []; for (let i = 0; i <= 4; i++)rib.push(i / 4 - .5, -1, i / 4 - .5, 1); G.rib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, G.rib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rib), gl.STATIC_DRAW);
  G.obj = tex(7, OB.N, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST); G.objD = new Float32Array(7 * 4 * OB.N); for (let o = 0; o < OB.N; o++)setObj(o, [0, 0, 0]), setObj(o, [0, 0, 0]);
  shapeFor(); makeTargets(); G.hv = 0;
}
function strokeVAO(buf){const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, G.rib); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (let i = 0; i < 6; i++){gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(i + 1, 1);} gl.bindVertexArray(null); return a;}
function size(){const w = Math.max(1, cv.clientWidth || innerWidth), h = Math.max(1, cv.clientHeight || innerHeight); return [w, h];}
function shapeFor(){ // the composition is laid out for the shape of the window
  const [w, h] = size(), a = w / h; G.aspect = a; G.dist = clamp(5.25 / (.728 * a), 12.6, 19); G.ty = mix(3.25, 3.1, clamp((a - .5) / .8));
  Sky.init(Math.atan2(Tree.top - .05 - (G.ty + Math.sin(-.02) * G.dist), G.dist)); scene = buildScene(a);
  const env = Sky.env(256, 128); G.env = tex(256, 128, gl.RGBA16F, gl.RGBA, gl.FLOAT, gl.LINEAR_MIPMAP_LINEAR, env, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); G.sh = shCoef(env, 256, 128);
  // GGX-prefiltered cube
  G.cube = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, G.cube); for (let m = 0; m < 6; m++)for (let f = 0; f < 6; f++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, m, gl.RGBA16F, 64 >> m, 64 >> m, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAX_LEVEL, 5);
  const fb = gl.createFramebuffer(); gl.bindVertexArray(G.emptyVAO); gl.disable(gl.DEPTH_TEST); for (let m = 0; m < 6; m++)for (let f = 0; f < 6; f++){gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, G.cube, m); gl.viewport(0, 0, 64 >> m, 64 >> m); G.pref.use({uEnv: G.env, uFace: f, uRo: m / 5}); gl.drawArrays(gl.TRIANGLES, 0, 3);} gl.deleteFramebuffer(fb);
  const sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, scene.strokes, gl.STATIC_DRAW); G.sVAO = strokeVAO(sb);
  G.mVAO = gl.createVertexArray(); gl.bindVertexArray(G.mVAO); const mb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferData(gl.ARRAY_BUFFER, scene.verts, gl.STATIC_DRAW); [3, 3, 4, 4].reduce((o, n, i) => {gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, o * 4); return o + n;}, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, scene.index, gl.STATIC_DRAW); gl.bindVertexArray(null);
  Parts.init(a); G.dyn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, G.dyn); gl.bufferData(gl.ARRAY_BUFFER, Parts.buf.byteLength, gl.DYNAMIC_DRAW); G.dVAO = strokeVAO(G.dyn); G.pvp = null;
}
function makeTargets(){
  if (G.rt)for (const t of G.rt.all)gl.deleteTexture(t); if (G.rt)for (const f of G.rt.fb)gl.deleteFramebuffer(f);
  const [cw, ch] = size(), q = TIER[E.tier], s = Math.min(devicePixelRatio || 1, 2) * q.sc * E.ds * Math.min(1, 1500 / Math.max(cw, ch)), full = Math.min(devicePixelRatio || 1, 2) * Math.min(1, 1500 / Math.max(cw, ch)), w = Math.max(16, Math.round(cw * s)), h = Math.max(16, Math.round(ch * s)), hw = w + 1 >> 1, hh = h + 1 >> 1;
  cv.width = Math.round(cw * full); cv.height = Math.round(ch * full);
  const r = {w, h, hw, hh, all: [], fb: []}, T = t => (r.all.push(t), t), F = (c, d) => {const f = fbo(c, d); r.fb.push(f); return f;};
  r.g0 = T(tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST)); r.g1 = T(tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST)); r.g2 = T(tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST)); r.dep = T(tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST));
  r.gf = F([r.g0, r.g1, r.g2], r.dep); r.ao = T(tex(hw, hh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.NEAREST)); r.aof = F([r.ao]);
  for (const k of ['lit', 'h0', 'h1', 'a', 'b']){r[k] = T(hdr(w, h)); r[k + 'f'] = F([r[k]]);}
  r.down = []; r.up = []; let x = w, y = h; for (let i = 0; i < 5; i++){x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); const a = T(hdr(x, y)), b = T(hdr(x, y)); r.down.push({t: a, f: F([a]), w: x, h: y}); r.up.push({t: b, f: F([b]), w: x, h: y});}
  r.sh = T(tex(q.sh, q.sh, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); r.shf = F([], r.sh);
  G.rt = r; G.hv = 0;
}

// ---------- particles: sky strokes, snow, gold dust and sparks, all steered on the CPU ----------
const Parts = {
  init(a){
    this.nSky = Math.round(clamp(2900 * (.35 + a * 1.35), 2600, 8000)); this.nSnow = Math.round(clamp(420 + a * 330, 420, 900)); this.nDust = 260; this.nSp = 420;
    this.N = this.nSky + this.nSnow + this.nDust + this.nSp; this.buf = new Float32Array(this.N * 24); this.sky = new Float32Array(this.nSky * 5); // u v age life size
    for (let i = 0; i < this.nSky; i++){this.spawn(i, true);}
    const mk = (n, f) => Array.from({length: n}, (_, i) => f(i));
    this.snow = mk(this.nSnow, () => ({p: [rr(-5.5, 5.5) * (a > 1 ? 1.5 : .8), rr(0, 9.5), rr(-4, 9)], v: [0, -.5, 0], s: rr(.016, .036), q: rr(.4, .8), f: rr(0, 6.28)}));
    this.dust = mk(this.nDust, () => ({p: [0, 0, 0], v: [0, 0, 0], h: R0(), a: rr(0, 6.28), s: rr(.012, .026), q: rr(.5, 1), r: rr(.25, .95)})); for (const d of this.dust)d.p = this.home(d, 0);
    this.sp = mk(this.nSp, () => ({life: 0, max: 1, p: [0, 0, 0], v: [0, 0, 0], c: [1, 1, 1], s: .02, e: 1, g: 1, d: 1})); this.k = 0; this.bx = a > 1 ? 8.2 : 4.5; this.need = this.nSky;
    const B = this.buf; for (let i = 0; i < this.N; i++){B[i * 24 + 3] = R0(); B[i * 24 + 20] = .7; B[i * 24 + 23] = 1;}
  },
  win: [-.6, .6, -.05, .6],
  spawn(i, any){const w = this.win, S = this.sky, o = i * 5; S[o] = rr(w[0], w[1]); S[o + 1] = rr(w[2], w[3]); S[o + 3] = rr(5, 11); S[o + 2] = any ? rr(0, S[o + 3]) : 0; S[o + 4] = rr(.72, 1.25);},
  home(d, t){const h = (d.h + t * .018 * d.q) % 1, y = Tree.y0 + h * (Tree.H + .1), r = Tree.rad(y) + d.r * .75 * (1 - h * .6), a = d.a + t * .22 + h * 7; return [Math.sin(a) * r, y, Math.cos(a) * r];},
  burst(p, n, c, o = {}){for (let i = 0; i < n; i++){const s = this.sp[this.k = (this.k + 1) % this.nSp], a = rr(0, 6.283), z = rr(-1, 1), q = Math.sqrt(1 - z * z), v = (o.v || 2) * rr(.35, 1); s.p = [...p]; s.v = [Math.cos(a) * q * v * (o.w || 1), z * v * (o.w || 1) + (o.up || 0) * rr(.6, 1.1), Math.sin(a) * q * v * (o.w || 1)]; s.c = pickOf(c); s.max = s.life = rr(.7, 1.6) * (o.l || 1); s.s = rr(.016, .034) * (o.s || 1); s.e = o.e ?? 5; s.g = o.g ?? 1.6; s.d = o.d ?? 1.1; s.soft = o.soft;}},
  // the finger pushes nearby particles along with it; holding still gathers them into a vortex
  touch(p, v, dt, f){if (!hold)return; const w = V.sub(p, hold.o), b = V.dot(w, hold.d); if (b < .5)return; const c = V.sub(w, V.mul(hold.d, b)), r = V.len(c), R = 1.5 * b / G.dist * (1 + act.hold * .7); if (r > R)return; const k = 1 - r / R, m = hold.mv, T = V.cross(hold.d, c), l = r + .08;
    for (let i = 0; i < 3; i++)v[i] += dt * f * (m[i] * k * 7 + act.hold * (T[i] / l * 5.5 - c[i] / l * (r > .3 ? 7.5 : -2)) * (.3 + k));},
  step(dt, eye, bb){
    const B = this.buf, S = this.sky, sk = Sky, w = this.win, sp = (calm ? .15 : 1) * (.0125 + act.sky * .085); let n = 0;
    const cnt = Math.min(this.nSky, Math.round(this.nSky * TIER[E.tier].sky / 1.15));
    for (let i = 0; i < cnt; i++){const o = i * 5; S[o + 2] += dt * (1 + act.sky * 2); let u = S[o], v = S[o + 1]; if (S[o + 2] > S[o + 3] || u < w[0] - .06 || u > w[1] + .06 || v < w[2] - .03 || v > w[3] + .05){this.spawn(i, S[o + 2] <= S[o + 3]); u = S[o]; v = S[o + 1];}
      const k = sk.idx(u, v), a = sk.ang[k], ca = Math.cos(a), sa = Math.sin(a), cv_ = Math.cos(v), sv = Math.sin(v), su = Math.sin(u), cu = Math.cos(u), d = sp * dt; S[o] = u + ca * d / cv_; S[o + 1] = v + sa * d;
      const g = Math.min(1, S[o + 2] / .7, (S[o + 3] - S[o + 2]) / .9), z = S[o + 4], q = n++ * 24, dx = su * cv_, dy = sv, dz = -cu * cv_, sm = sk.em[k] > 1.15 ? .55 : 1;
      B[q] = eye[0] + dx * SKYR; B[q + 1] = eye[1] + dy * SKYR; B[q + 2] = eye[2] + dz * SKYR; B[q + 4] = cu * ca - su * sv * sa; B[q + 5] = cv_ * sa; B[q + 6] = su * ca + cu * sv * sa; B[q + 7] = .05 * z * SKYR * (.5 + .5 * g) * sm; B[q + 8] = -dx; B[q + 9] = -dy; B[q + 10] = -dz; B[q + 11] = .0052 * z * SKYR * g * (sm < 1 ? .8 : 1);
      const j = B[q + 3], l = .8 + .4 * j, k3 = k * 3; B[q + 12] = sk.col[k3] * l; B[q + 13] = sk.col[k3 + 1] * l; B[q + 14] = sk.col[k3 + 2] * l; B[q + 15] = sk.em[k]; const h = 1.05 + .75 * ((j * 7.3) % 1); B[q + 16] = Math.min(1, sk.col[k3] * h + .012); B[q + 17] = Math.min(1, sk.col[k3 + 1] * h + .012); B[q + 18] = Math.min(1, sk.col[k3 + 2] * h + .01);
      const kb = sk.idx(u + ca * .02, v + sa * .02); let da = sk.ang[kb] - a; if (da > 3.14)da -= 6.283; if (da < -3.14)da += 6.283; B[q + 19] = clamp(da * .8, -.6, .6); B[q + 21] = d * SKYR;}
    const [rt, up, fw] = bb, T = E.t, put = (p, v, s, ln, c, c2, em, ro) => {const q = n++ * 24; let x = V.dot(v, rt), y = V.dot(v, up); const l = Math.hypot(x, y); let t; if (l > .02){x /= l; y /= l; t = [rt[0] * x + up[0] * y, rt[1] * x + up[1] * y, rt[2] * x + up[2] * y];} else t = rt;
      B[q] = p[0]; B[q + 1] = p[1]; B[q + 2] = p[2]; B[q + 4] = t[0]; B[q + 5] = t[1]; B[q + 6] = t[2]; B[q + 7] = ln; B[q + 8] = -fw[0]; B[q + 9] = -fw[1]; B[q + 10] = -fw[2]; B[q + 11] = s; B[q + 12] = c[0]; B[q + 13] = c[1]; B[q + 14] = c[2]; B[q + 15] = em; B[q + 16] = c2[0]; B[q + 17] = c2[1]; B[q + 18] = c2[2]; B[q + 19] = .15; B[q + 20] = ro; B[q + 21] = l * dt; B[q + 22] = 1;};
    const X = this.bx, wd = act.wind, wh = [.95, .97, 1], wb = [.55, .72, .95], go = clamp(E.grow - .6);
    for (const f of this.snow){const p = f.p, v = f.v, k = Math.min(1, dt * 1.6); v[0] += (.22 * Math.sin(T * .6 + f.f) + wd[0] - v[0]) * k; v[1] += (-f.q + wd[1] - v[1]) * k; v[2] += (.15 * Math.cos(T * .5 + f.f * 2) + wd[2] - v[2]) * k; this.touch(p, v, dt, 1); for (let i = 0; i < 3; i++)p[i] += v[i] * dt;
      if (p[1] < .03){p[1] = 9.6; p[0] = rr(-X, X); p[2] = rr(-4, 9); v[0] = v[1] = v[2] = 0;} if (p[0] < -X)p[0] = X; if (p[0] > X)p[0] = -X; if (p[1] > 9.8)p[1] = 9.8; if (p[2] > 9.4)p[2] = -4; if (p[2] < -4.2)p[2] = 9.2; const nr = eye[2] - p[2] < 3.5 ? .4 : 1; put(p, v, f.s * go * nr, f.s * 2.7 * nr, wh, wb, .42, .8);}
    const g1 = [.98, .62, .1], g2 = [1, .88, .42]; for (const f of this.dust){const h = this.home(f, T), p = f.p, v = f.v; const jump = Math.abs(h[1] - p[1]) > 3; if (jump){f.p = h; f.v = [0, 0, 0]; continue;} const free = hold ? .35 : 1; for (let i = 0; i < 3; i++)v[i] += ((h[i] - p[i]) * 3.2 * free - v[i] * 1.9) * dt; this.touch(p, v, dt, 1.9); const l = V.len(v); if (l > 5)for (let i = 0; i < 3; i++)v[i] *= 5 / l; for (let i = 0; i < 3; i++)p[i] += v[i] * dt; put(p, v, f.s * go, f.s * (3.2 + Math.min(4, l)), g1, g2, 3.2 + 2 * Math.sin(T * 2.3 + f.a * 9), .5);}
    for (const s of this.sp){if (s.life <= 0)continue; s.life -= dt; const k = Math.exp(-s.d * dt); for (let i = 0; i < 3; i++){s.v[i] *= k; if (i === 1)s.v[1] -= s.g * dt; } this.touch(s.p, s.v, dt, 1.2); for (let i = 0; i < 3; i++)s.p[i] += s.v[i] * dt; if (s.p[1] < .04){s.p[1] = .04; s.v[1] *= -.35;} const f = clamp(s.life / s.max * 2.2), gsz = s.soft ? (2 - f) : f; put(s.p, s.v, s.s * gsz * (s.soft ? f : 1), s.s * (3 + (s.soft ? 0 : Math.min(5, V.len(s.v) * 1.4))) * gsz, s.c, s.c.map(x => Math.min(1, x * 1.35 + .05)), s.e * f, .6);}
    this.live = n;
  },
};

// ---------- moving objects ----------
function setObj(o, p, r = null, s = 1, em = 1, fl = 0){const D = G.objD, q = o * 28; for (let i = 0; i < 12; i++)D[q + 12 + i] = D[q + i]; const m = r || [1, 0, 0, 0, 1, 0, 0, 0, 1]; for (let i = 0; i < 3; i++){for (let k = 0; k < 3; k++)D[q + i * 4 + k] = m[i * 3 + k] * s; D[q + i * 4 + 3] = p[i];} D[q + 24] = em; D[q + 25] = fl;}
const rotY = a => {const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c];}, rotX = a => {const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c];}, rotZ = a => {const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1];};
const m3 = (a, b) => {const o = []; for (let r = 0; r < 3; r++)for (let c = 0; c < 3; c++)o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]); return o;}, ap = (m, v) => [0, 3, 6].map(i => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
function animate(dt, eye){
  const t = E.t, S = scene, bill = p => rotY(Math.atan2(eye[0] - p[0], eye[2] - p[2])), wink = t % 7 < .9 ? Math.sin(t % 7 / .9 * Math.PI) : 0, wk = Math.floor(t / 7) % 6;
  act.sky *= Math.exp(-dt * .55); act.star *= Math.exp(-dt * 1.4); act.lamp += (act.lampTo - act.lamp) * Math.min(1, dt * 7); act.trainV += ((calm ? .08 : .2) + act.train * 1.15 - act.trainV) * Math.min(1, dt * 2.5); act.train *= Math.exp(-dt * .45); act.trainA += act.trainV * dt; act.man += dt; act.hold += ((hold && hold.still ? 1 : 0) - act.hold) * Math.min(1, dt * 6); act.wind = act.wind.map(x => x * Math.exp(-dt * 1.3));
  if (hold)hold.mv = hold.mv.map(x => x * Math.exp(-dt * 7));
  const hint = k => act.tried.has(k) ? 0 : wink;
  const sp = [0, Tree.top + .12, 0]; S.starP = sp; setObj(OB.STAR, sp, m3(bill(sp), rotY(Math.sin(t * .6) * .5 + act.star * 7)), 1 + act.star * .35, 1 + act.star * 2.4 + (wk === 0 ? hint('star') : 0), 0); setObj(OB.SHALO, sp, m3(bill(sp), rotZ(t * .12 + act.star * 3)), 1 + act.star * .7, .75 + act.star * 1.6);
  const fl = act.lamp * (.94 + .06 * Math.sin(t * 13) * Math.sin(t * 7.3)); setObj(OB.LAMP, [0, 0, 0], null, 1, .02 + fl + (wk === 3 ? hint('lamp') * .6 : 0)); setObj(OB.LHALO, S.lampTop, m3(bill(S.lampTop), rotZ(-t * .1)), .05 + .95 * act.lamp, fl);
  // snowman: a hop, a nod and a tipped hat
  const a = act.man, m = S.man, hop = a < 1.5 ? Math.abs(Math.sin(a * Math.PI / .5)) * .22 * Math.exp(-a * 1.3) : 0, face = Math.atan2(eye[0] * .5 - m[0], eye[2] * .75 - m[2]), sway = Math.sin(t * 1.1) * .02 + (a < 2 ? Math.sin(a * 12) * .09 * Math.exp(-a * 1.8) : 0), y0 = groundY(m[0], m[2]), Rb = m3(rotY(face), rotZ(sway)), mh = wk === 2 ? hint('man') * .18 : 0;
  setObj(OB.SNOW, [m[0], y0 + hop, m[2]], Rb, 1, 1, mh); const hd = V.add([m[0], y0 + hop, m[2]], ap(Rb, [0, 1.24 + hop * .15, 0])), Rh = m3(Rb, m3(rotY(Math.sin(t * .5) * .25 + (a < 2 ? Math.sin(a * 5) * .5 * Math.exp(-a) : 0)), rotZ(Math.sin(t * .9) * .05))); setObj(OB.HEAD, hd, Rh, 1, 1, mh);
  const tip = a < 1.9 ? Math.sin(clamp(a / 1.9) * Math.PI) : 0; setObj(OB.HAT, V.add(hd, ap(Rh, [.12 * tip, .39 + .3 * tip, .06 * tip])), m3(Rh, rotZ(-.12 - .75 * tip)), 1, 1, mh);
  S.gifts.forEach((g, i) => {g.v = (g.v || 0) + ((g.to - g.open) * 60 - (g.v || 0) * 9) * dt; g.open += g.v * dt; const o = g.open, R = rotY(g.ry), L = [-.62 * g.w * o, .02 + .42 * o * g.h, 0]; setObj(g.lid, V.add(g.p, V.add([0, g.bh, 0], ap(R, L))), m3(R, rotZ(1.05 * o)), 1, 1, wk === 1 && i === 0 ? hint('gift') * .3 : 0);});
  for (let i = 0; i < 3; i++){const q = act.trainA - i * .272 * (i ? 1.02 : 1), x = Math.sin(q) * Track, z = Math.cos(q) * Track, sh = 1 + Math.min(.02, act.trainV * .01) * Math.sin(t * 31 + i); setObj(OB.TRAIN + i, [x, groundY(x, z) + .045 * sh, z], rotY(q + Math.PI / 2), 1.12, 1, wk === 4 ? hint('train') * .22 : 0); if (!i)S.trainP = [x, .5, z], S.trainD = [Math.cos(q), 0, -Math.sin(q)];}
  S.balls.forEach((b, i) => {b.v += (-b.a * 38 - b.v * 1.7) * dt; b.a += b.v * dt; b.fl *= Math.exp(-dt * 2.2); const idle = .035 * Math.sin(t * 1.2 + i * 1.9), k = .0045 * b.p[1] * Math.sin(t * .8 + b.p[1] * .9); setObj(b.ob, [b.p[0] + k, b.p[1], b.p[2] + k * .6], m3(rotY(b.dir), m3(rotX(-Math.abs(b.a) * .8), rotZ(b.a + idle))), 1 + b.fl * .12, 1, b.fl * 1.5 + (wk === 5 && i % 3 === 0 ? hint('ball') * .5 : 0));});
  act.puff = (act.puff || 0) + dt * (1.2 + act.trainV * 7); if (act.puff > 1 && S.trainP){act.puff = 0; Parts.burst(V.add(S.trainP, [S.trainD[0] * .2, .22, S.trainD[2] * .2]), 2, [[.75, .82, .95], [.95, .93, .85]], {v: .12, up: .55, e: .35, g: -.25, d: 1.2, s: 2, l: 1.3, soft: 1});}
  if (act.hold > .5 && hold && R0() < dt * 40){const c = V.add(hold.o, V.mul(hold.d, G.dist - 2.6)); Parts.burst(c, 1, [[1, .7, .15], [1, .9, .5]], {v: 1.6, e: 5, g: 0, l: .8});}
}
function lights(){
  const S = scene, P = new Float32Array(56), C = new Float32Array(56); let n = 0; const add = (p, r, c, k, s = 0) => {P.set([...p, r], n * 4); C.set([c[0] * k, c[1] * k, c[2] * k, s], n * 4); n++;}, W = [1, .56, .2], f = i => .86 + .14 * Math.sin(E.t * (7 + i) + i * 9), on = clamp(E.grow - .7);
  add(V.add(S.starP, [0, -.05, .45]), 7, [1, .8, .42], (9 + act.star * 26) * on); add(S.lampTop, 11, [1, .7, .32], 34 * act.lamp * on, 1);
  add([-1.2, .5, 2.6], 4.5, W, 1.7 * on); add([1.2, 1.2, 2.3], 4.5, W, 2 * on);
  const c = S.candles, cand = i => {const k = [0, 1, 2, 3, 4].map(j => c[(i * 5 + j) % c.length]).filter(p => p[2] > -.2), m = k[i % k.length]; add([m[0] * 1.16, m[1] + .1, m[2] * 1.16 + .12], 2.9, W, 2.7 * f(i) * on);}; for (let i = 0; i < 4; i++)cand(i);
  add([S.trainP[0] + S.trainD[0] * .75, .5, S.trainP[2] + S.trainD[2] * .75], 2.6, [1, .8, .45], 2.2 * on);
  let g = null; for (const q of S.gifts)if (q.open > .1 && (!g || q.open > g.open))g = q; add(g ? [g.p[0], g.p[1] + g.h + .35, g.p[2] + .2] : [0, -9, 0], 4, [1, .72, .3], g ? 6 * g.open : 0);
  let b = S.balls[0]; for (const q of S.balls)if (q.fl > b.fl)b = q; add([b.p[0] * 1.2, b.p[1], b.p[2] * 1.2 + .2], 2.6, b.c, 9 * b.fl);
  if (hold && act.hold > .02){const c = V.add(hold.o, V.mul(hold.d, G.dist - 2.7)); add(c, 5, [1, .74, .3], 9 * act.hold);} else add([0, -9, 0], 1, W, 0);
  for (let i = 4; i < 6; i++)cand(i); return {P, C, n};
}

// ---------- one frame ----------
const halton = (i, b) => {let f = 1, r = 0; while (i > 0){f /= b; r += f * (i % b); i = Math.floor(i / b);} return r;};
function camera(){const k = Math.cos(cam.el) * G.dist * cam.zoom, ty = mix(G.ty, 2.6, clamp(1 - cam.zoom) * 1.2), t = [0, ty, 0], e = [Math.sin(cam.az) * k, Math.max(.5, ty + Math.sin(cam.el) * G.dist * cam.zoom), Math.cos(cam.az) * k], Vw = M4.look(e, t); return {e, t, Vw, rt: [Vw[0], Vw[4], Vw[8]], up: [Vw[1], Vw[5], Vw[9]], fw: [-Vw[2], -Vw[6], -Vw[10]]};}
function render(dt){
  const r = G.rt, q = TIER[E.tier], idle = calm || ptr.size ? 0 : 1, ks = 1 - Math.exp(-dt * 7);
  E.t += dt; E.frame++; E.grow = Math.min(9, E.grow + dt * .5); cam.az += (cam.taz + idle * .1 * Math.sin(E.t * .16) - cam.az) * ks; cam.el += (cam.tel + idle * .012 * Math.sin(E.t * .21) - cam.el) * ks; cam.zoom += (cam.tzoom - cam.zoom) * ks;
  const c = camera(), pr = M4.persp(FOV, r.w / r.h, ...NF), VP = M4.mul(pr, c.Vw), jp = pr.slice(), jx = fx.taa ? (halton(E.frame % 16 + 1, 2) - .5) * 2 / r.w : 0, jy = fx.taa ? (halton(E.frame % 16 + 1, 3) - .5) * 2 / r.h : 0; jp[8] += jx; jp[9] += jy; const VPJ = M4.mul(jp, c.Vw), IVP = M4.inv(VPJ), PVP = G.pvp || VP;
  G.cam = c; const yaw = Math.atan2(c.fw[0], -c.fw[2]), pit = Math.asin(c.fw[1]), hx = Math.atan(Math.tan(FOV / 2) * r.w / r.h) + .06, hy = FOV / 2 + .05; Parts.win = [yaw - hx * 1.06, yaw + hx * 1.06, Math.max(-.06, pit - hy), Math.min(1.35, pit + hy)];
  Music.tick(); animate(dt, c.e); Parts.step(dt, c.e, [c.rt, c.up, c.fw]);
  gl.bindTexture(gl.TEXTURE_2D, G.obj); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 7, OB.N, gl.RGBA, gl.FLOAT, G.objD);
  gl.bindBuffer(gl.ARRAY_BUFFER, G.dyn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, Parts.buf, 0, Parts.live * 24);
  // shadow map
  const LV = M4.look(V.add(V.mul(SUN, 22), [0, 2, 0]), [0, 2, 0]), LVP = M4.mul(M4.ortho(9, 9, 2, 44), LV);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); if (fx.shadow){gl.bindFramebuffer(gl.FRAMEBUFFER, r.shf); gl.viewport(0, 0, q.sh, q.sh); gl.clear(gl.DEPTH_BUFFER_BIT); G.shad.use({uLVP: LVP, uObj: G.obj}); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); gl.bindVertexArray(G.mVAO); gl.drawElements(gl.TRIANGLES, scene.index.length, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL);}
  // G-buffer
  gl.bindFramebuffer(gl.FRAMEBUFFER, r.gf); gl.viewport(0, 0, r.w, r.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const U = {uObj: G.obj, uVPJ: VPJ, uVP: VP, uPVP: PVP, uT: E.t, uDt: dt, uCam: c.e, uGrow: E.grow, uNrm: G.nrm, uHgt: G.hgt, uMaps: fx.maps ? 1 : 0};
  G.mesh.use(U); gl.bindVertexArray(G.mVAO); gl.drawElements(gl.TRIANGLES, scene.index.length, gl.UNSIGNED_INT, 0);
  G.stroke.use(U); gl.bindVertexArray(G.sVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, scene.ns); gl.bindVertexArray(G.dVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, Parts.live);
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(G.emptyVAO);
  const L = lights(), hist = E.frame & 1 ? r.h0 : r.h1, cur = E.frame & 1 ? r.h1 : r.h0, curF = E.frame & 1 ? r.h1f : r.h0f, R2 = [r.w, r.h], C = {uG0: r.g0, uG1: r.g1, uG2: r.g2, uDep: r.dep, uIVP: IVP, uVPc: VPJ, uCam: c.e, uRes: R2, uNF: NF, uFr: E.frame};
  pass(r.aof, r.hw, r.hh, G.ao, {...C, uAO: fx.ao ? q.ao : 0, uCS: fx.shadow ? q.cs : 0, uSun: SUN, uLamp: scene.lampTop, uLampOn: act.lamp});
  const dbg = E.view; pass(r.litf, r.w, r.h, G.lit, {...C, uAOt: r.ao, uAOr: [r.hw, r.hh], uHist: hist, uEnv: G.env, uCube: G.cube, uSh: r.sh, uLVP: LVP, uSun: SUN, uSunC: [.95, 1.25, 1.75], uSH: G.sh, uLp: L.P, uLc: L.C, uNL: Math.min(L.n, q.nl + 0), uSSR: fx.ssr ? q.ssr : 0, uIBL: fx.ibl ? 1.35 : 0, uFog: fx.fog ? 1 : 0, uHV: G.hv, uShOn: fx.shadow ? 1 : 0, uDbg: dbg});
  pass(curF, r.w, r.h, G.taa, {uCur: r.lit, uHist: hist, uG2: r.g2, uDep: r.dep, uRes: R2, uHV: G.hv, uOn: fx.taa ? 1 : 0}); G.hv = 1; let src = cur;
  if (!dbg){const foc = V.len(V.sub(c.e, [0, 2, 1]));
    if (fx.dof){pass(r.af, r.w, r.h, G.dof, {uCur: src, uDep: r.dep, uRes: R2, uNF: NF, uFoc: foc, uAp: .035, uN: q.dof, uFr: E.frame}); src = r.a;}
    if (fx.mb){pass(r.bf, r.w, r.h, G.mb, {uCur: src, uG2: r.g2, uRes: R2, uN: q.mb, uShut: clamp(.5 * .0333 / Math.max(dt, .004), .3, 1.6), uFr: E.frame}); src = r.b;}
    if (fx.bloom){let s = src, px = [1 / r.w, 1 / r.h]; r.down.forEach((d, i) => {pass(d.f, d.w, d.h, G.down, {uCur: s, uPx: px, uFirst: i ? 0 : 1}); s = d.t; px = [1 / d.w, 1 / d.h];}); for (let i = 3; i >= 0; i--){const d = r.up[i], lo = r.down[i + 1]; pass(d.f, d.w, d.h, G.up, {uCur: s, uAdd: r.down[i].t, uPx: [1 / lo.w, 1 / lo.h]}); s = d.t;}}}
  pass(null, cv.width, cv.height, G.fin, {uCur: src, uBlm: r.up[0].t, uRes: R2, uExp: 1, uBloom: fx.bloom && !dbg ? .11 : 0, uTone: fx.tone ? 1 : 0, uFr: E.frame, uFx: 1, uDbgF: dbg ? 1 : 0});
  gl.bindVertexArray(null); G.pvp = VP;
}

// ---------- sound ----------
const Snd = {on: true, c: null,
  wake(force){if (force && !this.on)this.set(true); if (!this.on)return null; try{this.c ||= new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended')this.c.resume();}catch(e){this.on = false; return null;} return this.c;},
  out(){if (!this.bus){const c = this.c, k = this.lim = c.createDynamicsCompressor(), v = c.createConvolver(), w = c.createGain(), n = Math.floor(c.sampleRate * 1.6), b = c.createBuffer(2, n, c.sampleRate); // one limiter and a small hall for everything
      for (let q = 0; q < 2; q++){const d = b.getChannelData(q); for (let i = 0; i < n; i++)d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);} v.buffer = b; w.gain.value = .22; k.threshold.value = -14; k.ratio.value = 6; this.bus = c.createGain(); this.bus.gain.value = .9; this.bus.connect(k); this.bus.connect(v); v.connect(w); w.connect(k); k.connect(c.destination);} return this.bus;},
  noise(){if (!this.nb){const c = this.c, b = c.createBuffer(1, c.sampleRate * .2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1; this.nb = b;} return this.nb;},
  ring(f, at, g, d, parts, type, to){const c = this.c; for (const [m, a] of parts){const o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.value = f * m; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g * a, at + .006); v.gain.exponentialRampToValueAtTime(.0001, at + d / Math.sqrt(m)); o.connect(v); v.connect(to); o.start(at); o.stop(at + d);}},
  tone(f, t = 0, g = .16, d = 1.6, parts = [[1, 1], [2.76, .45], [5.4, .22], [8.9, .1]], type = 'sine'){const c = this.wake(); if (c)this.ring(f, c.currentTime + t, g, d, parts, type, this.out());},
  set(v){this.on = v; if (!v && Music.cur)Music.stop(); $('snd').setAttribute('aria-pressed', v); $('snd').textContent = v ? '声音：开' : '声音：关';}};
const hz = m => 440 * Math.pow(2, (m - 69) / 12), SONG = [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76, 77, 77, 77, 77, 77, 76, 76, 76, 76, 74, 74, 76, 74, 79, 76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76, 77, 77, 77, 77, 77, 76, 76, 76, 79, 79, 77, 74, 72]; // Jingle Bells, J. Pierpont, 1857

// ---------- interactions ----------
const GOLD = [[1, .6, .08], [1, .85, .35], [1, .95, .7]];
const Do = {
  ball(i){const b = scene.balls[i ?? act.note % BALLS]; b.v += (R0() < .5 ? -1 : 1) * 5.5; b.fl = 1; const tune = act.note++; Snd.tone(hz(Music.cur && Music.hum ? Music.hum[tune % 3] + 24 : SONG[tune % SONG.length]), 0, .17, 1.9); Parts.burst([b.p[0] * 1.12, b.p[1] - .15, b.p[2] * 1.12], 14, [b.c, b.c.map(x => Math.min(1, x * 1.6 + .1)), GOLD[1]], {v: 1.5, l: .8});},
  star(){act.sky = 1; act.star = 1; [72, 76, 79, 84, 88].forEach((n, i) => Snd.tone(hz(n), i * .09, .1, 2.6)); Parts.burst(scene.starP, 110, GOLD, {v: 4.2, l: 1.7, g: 1.1}); for (const d of Parts.dust){const l = V.norm(V.sub(d.p, [0, 3, 0])); d.v = V.add(d.v, V.mul(l, 3.4));}},
  gift(i){const g = scene.gifts[i ?? act.gi | 0]; act.gi = ((i ?? act.gi | 0) + 1) % GIFTS; g.to = g.to ? 0 : 1; const c = V.add(g.p, [0, g.h, 0]); if (g.to){Parts.burst(c, 80, [g.c, g.c2, ...GOLD], {v: 1.5, up: 4.4, w: .75, l: 1.5, g: 3.4}); [67, 72, 76, 79].forEach((n, k) => Snd.tone(hz(n + i % 3 * 2 || n), k * .07, .11, 1.3));} else Snd.tone(190, 0, .2, .22, [[1, 1], [1.5, .4]]);},
  man(){act.man = 0; Snd.tone(hz(60), 0, .16, .3, [[1, 1], [2, .4]], 'triangle'); Snd.tone(hz(67), .22, .16, .3, [[1, 1], [2, .4]], 'triangle'); Snd.tone(hz(72), .44, .16, .5, [[1, 1], [2, .4]], 'triangle'); Parts.burst(V.add(scene.man, [0, 1.6, 0]), 46, [[.8, .9, 1], [1, 1, 1]], {v: 1.7, up: 1.2, e: .8, g: 2.2, s: 1.2});},
  lamp(){act.lampTo = act.lampTo > .5 ? 0 : 1; Snd.tone(1250, 0, .07, .06, [[1, 1], [2.3, .7]]); if (act.lampTo)Parts.burst(scene.lampTop, 26, GOLD, {v: 1.3, l: .9});},
  train(){act.train = 1; [0, .3].forEach((t, i) => Snd.tone(i ? 740 : 698, t, .055, i ? .75 : .22, [[1, 1], [1.26, .9], [1.5, .8], [2, .35]], 'triangle')); Parts.burst(V.add(scene.trainP, [0, .3, 0]), 16, [[.8, .85, .95], [.95, .93, .85]], {v: .5, up: 1.1, e: .4, g: -.2, s: 2.6, l: 1.4, soft: 1});},
};
const NAMES = {ball: '敲彩球', gift: '拆礼物', man: '逗雪人', lamp: '点路灯', train: '催小火车', star: '转动星空'};
function doIt(k, i){Do[k](i); act.tried.add(k); $('hint').classList.toggle('done', act.tried.size > 2);}
function rayAt(x, y){const [w, h] = size(), c = G.cam || camera(), t = Math.tan(FOV / 2), nx = (x / w * 2 - 1) * t * w / h, ny = (1 - y / h * 2) * t; return {o: c.e, d: V.norm([0, 1, 2].map(i => c.fw[i] + c.rt[i] * nx + c.up[i] * ny))};}
function targets(){const S = scene, o = [{k: 'star', p: S.starP, r: .55}, {k: 'man', p: V.add(S.man, [0, .5, 0]), r: .5}, {k: 'man', p: V.add(S.man, [0, 1.35, 0]), r: .42}, {k: 'train', p: V.add(S.trainP, [0, -.12, 0]), r: .42}];
  for (const a of [.27, .55])o.push({k: 'train', p: [Math.sin(act.trainA - a) * Track, .35, Math.cos(act.trainA - a) * Track], r: .34}); for (let y = .4; y < 3.4; y += .5)o.push({k: 'lamp', p: V.add(S.lamp, [0, y, 0]), r: .2}); o.push({k: 'lamp', p: S.lampTop, r: .5});
  S.balls.forEach((b, i) => o.push({k: 'ball', i, p: [b.p[0], b.p[1] - b.r * 1.25, b.p[2]], r: b.r * 1.1})); S.gifts.forEach((g, i) => o.push({k: 'gift', i, p: V.add(g.p, [0, g.h * .5, 0]), r: Math.max(g.w, g.h) * .56})); return o;}
function pick(x, y){const R = rayAt(x, y); let best = null; for (const o of targets()){const w = V.sub(o.p, R.o), b = V.dot(w, R.d), d = V.len(V.sub(w, V.mul(R.d, b))), tol = o.r + 16 / size()[1] * .728 * b, s = d / tol; if (s < 1){const sc = s + b * .22; if (!best || sc < best.sc)best = {...o, sc};}} return best;}
function wireSound(){
  $('snd').onclick = () => Snd.set(!Snd.on);
  $('songs').innerHTML = Songs.map(s => `<button type="button" id="song-${s.id}" data-song="${s.id}" aria-pressed="false">${s.name}</button>`).join('');
  $('songs').onclick = e => {const k = e.target.dataset.song; if (k)Music.cur?.id === k ? Music.stop() : Music.play(k);};
  $('song').onclick = () => Music.cur ? Music.stop() : Music.play(Songs[0].id);
  document.addEventListener('visibilitychange', () => {if (Snd.c)document.hidden ? Snd.c.suspend() : Snd.c.resume();}); // quiet when the page is put away
}
function wire(){
  const at = e => {const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top];}, set = (x, y) => {const r = rayAt(x, y); hold ||= {mv: [0, 0, 0]}; hold.o = r.o; hold.d = r.d;};
  cv.addEventListener('pointerdown', e => {try{cv.setPointerCapture(e.pointerId);}catch(_){} const [x, y] = at(e); ptr.set(e.pointerId, {x, y, sx: x, sy: y, t: performance.now(), moved: false}); if (ptr.size === 1){set(x, y); hold.still = false; hold.timer = setTimeout(() => {if (hold){hold.still = true; Snd.tone(hz(64), 0, .05, 2.4);}}, 320);} else{clearTimeout(hold?.timer); hold = null; pinch = 0;}});
  cv.addEventListener('pointermove', e => {const p = ptr.get(e.pointerId); if (!p)return; const [x, y] = at(e), dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; if (!p.moved && Math.hypot(x - p.sx, y - p.sy) > 9){p.moved = true; if (hold && !hold.still)clearTimeout(hold.timer);} if (!p.moved)return;
    if (ptr.size === 1 && hold){set(x, y); const c = G.cam, s = 9 / size()[1], m = [0, 1, 2].map(i => (c.rt[i] * dx - c.up[i] * dy) * s); hold.mv = V.add(hold.mv, V.mul(m, 3.2)); if (!hold.still){act.wind = V.add(act.wind, V.mul(m, .55)); const l = V.len(act.wind); if (l > 2.6)act.wind = V.mul(act.wind, 2.6 / l); cam.taz = clamp(cam.taz - dx * .0045, -.95, .95); cam.tel = clamp(cam.tel + dy * .003, -.13, .42);}}
    else if (ptr.size === 2){const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch)cam.tzoom = clamp(cam.tzoom * pinch / d, .5, 1.12); pinch = d;}});
  const end = e => {const p = ptr.get(e.pointerId); if (!p)return; ptr.delete(e.pointerId); clearTimeout(hold?.timer); const was = hold; if (!ptr.size)hold = null; pinch = 0; if (e.type === 'pointercancel')return;
    if (was?.still){const c = V.add(was.o, V.mul(was.d, G.dist - 2.6)); for (const q of [Parts.dust, Parts.snow])for (const d of q){const l = V.sub(d.p, c), n = V.len(l); if (n < 2.4)d.v = V.add(d.v, V.mul(V.norm(l), 5 * (1 - n / 2.6)));} Parts.burst(c, 60, GOLD, {v: 3, l: 1.1}); [79, 84, 88].forEach((n, i) => Snd.tone(hz(n), i * .05, .08, 1.6));}
    else if (!p.moved){const o = pick(p.x, p.y); if (o)doIt(o.k, o.i); else if (was){Parts.burst(V.add(was.o, V.mul(was.d, G.dist - 2.4)), 18, GOLD, {v: 1.7, l: .8});}}};
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => {e.preventDefault(); cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * .0009), .5, 1.12);}, {passive: false});
  cv.addEventListener('keydown', e => {const k = {ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06]}[e.key]; if (k){e.preventDefault(); cam.taz = clamp(cam.taz + k[0], -.95, .95); cam.tel = clamp(cam.tel + k[1], -.13, .42);}});
  // panel
  $('acts').innerHTML = Object.entries(NAMES).map(([k, n]) => `<button type="button" id="do-${k}" data-do="${k}">${n}</button>`).join('');
  $('fx').innerHTML = FX.map(([k, n]) => `<label for="fx-${k}"><input type="checkbox" id="fx-${k}" checked>${n}</label>`).join('');
  $('tier').innerHTML = ['自动', ...TIER.map(t => t.name)].map((n, i) => `<button type="button" id="q-${i}" aria-pressed="${!i}">${n}</button>`).join('');
  $('view').innerHTML = VIEWS.map((n, i) => `<button type="button" id="v-${i}" aria-pressed="${!i}">${n}</button>`).join('');
  $('acts').onclick = e => {const k = e.target.dataset.do; if (k)doIt(k);};
  for (const [k] of FX)$('fx-' + k).onchange = e => {fx[k] = e.target.checked; G.hv = 0;};
  const press = (id, i) => [...$(id).children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  $('tier').onclick = e => {const i = [...$('tier').children].indexOf(e.target); if (i < 0)return; press('tier', i); E.auto = !i; E.ds = 1; if (i){E.tier = i - 1; makeTargets();} Rate.reset();};
  $('view').onclick = e => {const i = [...$('view').children].indexOf(e.target); if (i < 0)return; press('view', i); E.view = i; G.hv = 0;};
  $('open').onclick = () => {const s = $('panel').hidden; $('panel').hidden = !s; $('open').setAttribute('aria-expanded', s); $('open').textContent = s ? '收起' : '互动与画质';};
}

// ---------- quality follows the measured frame time ----------
const Rate = {n: 0, s: 0, cap: 2, skip: 20, reset(){this.n = this.s = 0; this.skip = 12;},
  tick(ms){if (this.skip-- > 0)return; if (ms > 400)return; this.n++; this.s += ms; if (this.n < 45)return; const a = this.s / this.n; E.fps = 1000 / a; $('fps').textContent = `这台设备 ${E.fps.toFixed(0)} 帧/秒，${TIER[E.tier].name}，${G.rt.w}×${G.rt.h}`; this.n = this.s = 0; if (!E.auto)return;
    if (a > 31 && E.tier > 0){E.tier--; this.cap = E.tier; makeTargets(); this.skip = 15;} else if (a > 31 && E.ds > .7){E.ds *= .82; makeTargets(); this.skip = 15;} else if (a < 18.5 && E.tier < this.cap){E.tier++; makeTargets(); this.skip = 15;}}};
let last = 0, dead = false, shapeT = 0;
function loop(now){if (dead)return; requestAnimationFrame(loop); const ms = last ? now - last : 16; last = now; Rate.tick(ms); render(Math.min(.05, Math.max(.001, ms / 1000)));}
function start(){
  const c = $('art'); E.tier = matchMedia('(pointer: coarse)').matches ? 1 : 2;
  wireSound();
  try{boot(c); render(.016);}catch(e){console.error(e); dead = true; $('hint').textContent = '这个浏览器跑不了实时 3D，先看这张静态画，圣诞歌照样能放。（' + String(e.message).slice(0, 160) + '）'; $('open').hidden = true; c.hidden = true; return;}
  wire(); document.body.classList.add('live'); requestAnimationFrame(loop);
  addEventListener('resize', () => {clearTimeout(shapeT); shapeT = setTimeout(() => {const [w, h] = size(); if (Math.abs(w / h / G.aspect - 1) > .12)shapeFor(); makeTargets(); Rate.reset();}, 180);});
  c.addEventListener('webglcontextlost', e => {e.preventDefault(); dead = true;}); c.addEventListener('webglcontextrestored', () => {boot(c); dead = false; last = 0; requestAnimationFrame(loop);});
}
