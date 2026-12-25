// The painting itself: every form is a dark underpainted mesh covered with thousands of oriented strokes.
const OB = {STAR:1, SHALO:2, LAMP:3, LHALO:4, SNOW:5, HEAD:6, HAT:7, LID:8, TRAIN:13, BALL:16, N:40};
const BALLS = 24, GIFTS = 5;
function rng(s){return () => {s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;};}
const R0 = rng(1889);
const rr = (a, b) => a + (b - a) * R0(), pickOf = a => a[R0() * a.length | 0];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => {const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t);};
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => {const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l];},
};
const hash2 = (x, y) => {const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s);};
function vnoise(x, y){const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(hash2(i, j), hash2(i + 1, j), u), mix(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), toLin = c => c.map(x => Math.pow(clamp(x), 2.2));
function pal(stops, t){t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, t | 0), f = t - i; return stops[i].map((v, k) => mix(v, stops[i + 1][k], f));}
const P = o => o.split(' ').map(hex);
const PAL = {
  sky: P('#0d1a55 #14318c #1f51b4 #3f86cf #86c4d8 #d5e6c0'), glow: P('#4f9fb4 #a3c266 #ecb92e #f8d550 #fdeb9c'),
  fir: P('#06202b #0b3a35 #17603f #3d8a3b #8fb33c #dcd55c'), firB: P('#123a63 #1f6f7c'), snow: P('#3a56ad #7d9fdb #b4cdee #e6eef2 #fffbe8'),
  wet: P('#0e1a40 #1d2f68 #33508f #5a5a86 #8a6a4c'), gold: P('#8a4a10 #d98a16 #f7c22e #fff0a0'), stone: P('#26336f #44569a #7d7fb0 #c0a877'),
  roof: P('#121d4a #22397c #3d63a6'), tower: P('#6e3a14 #c47a1c #f2b32c #ffe27a'), ink: P('#070d2c #101a48'), water: P('#07143c #0d2a66 #174a8c #2a7a9c'),
  red: P('#5f0a12 #b81c1a #e8432a #ff8d55'), cream: P('#b9a06a #ecd9a0 #fff6d8'), wood: P('#2a1408 #5c2f14 #9a5a26'),
};
const jig = (c, a = .06) => {const l = rr(-a, a); return c.map(v => v + l + rr(-a, a) * .5);};

// ---------- sky: a stream function; strokes run along its contour lines ----------
const Sky = {
  W: 640, H: 220, u0: -Math.PI, v0: -.12, v1: 1.5,
  init(starEl){
    const vx = this.vx = [[0, starEl, .125, .2], [-.23, .43, .06, -.075], [.21, .47, .065, -.08], [-.46, .3, .095, .13], [.47, .36, .1, -.14], [.84, .3, .12, .16], [-.86, .36, .12, -.16], [1.3, .34, .14, -.18], [-1.32, .32, .14, .18], [0, .72, .16, -.2]];
    this.st = [[-.125, .335, 1], [.105, .405, .8], [.155, .235, .7], [-.15, .19, .55], [.03, .475, .6], [-.36, .43, 1], [-.3, .24, .7], [.36, .25, .85], [.33, .46, .9], [.6, .3, .8], [-.6, .24, .9], [-.62, .46, .8], [.72, .47, 1], [1, .25, .8], [-1.05, .27, .9], [1.15, .48, .8], [-1.1, .5, .8], [1.5, .3, .8], [-1.5, .3, .8], [-.05, .6, .8], [.25, .64, .7], [-.28, .62, .8]];
    this.psi = (u, v) => {let p = v + .022 * Math.sin(u * 11 + v * 9 + 1) + .011 * Math.sin(u * 24 - v * 21) - .05 * Math.exp(-Math.pow((v - .13) / .05, 2)) * Math.sin(u * 5);
      for (const [a, b, s, A] of vx){const d = ((u - a) ** 2 + (v - b) ** 2) / (s * s); if (d < 9)p += A * Math.exp(-d);}
      for (const [a, b, s] of this.st){const r = s * .034, d = ((u - a) ** 2 + (v - b) ** 2) / (r * r); if (d < 9)p += .055 * s * Math.exp(-d);} return p;};
    const {W, H} = this, N = W * H; this.col = new Float32Array(N * 3); this.ang = new Float32Array(N); this.em = new Float32Array(N);
    const du = Math.PI * 2 / W, dv = (this.v1 - this.v0) / H, G = new Float32Array(N); for (let k = 0; k < N; k++)G[k] = this.psi(this.u0 + (k % W + .5) * du, this.v0 + ((k / W | 0) + .5) * dv);
    for (let j = 0; j < H; j++)for (let i = 0; i < W; i++){
      const u = this.u0 + (i + .5) * du, v = this.v0 + (j + .5) * dv, k = j * W + i;
      const p = G[k], dx = (G[j * W + Math.min(i + 1, W - 1)] - G[j * W + Math.max(i - 1, 0)]) / du, dy = (G[Math.min(j + 1, H - 1) * W + i] - G[Math.max(j - 1, 0) * W + i]) / dv;
      this.ang[k] = Math.atan2(-dx, dy) + .1 * Math.sin(u * 9);
      let t = .5 + .5 * Math.sin(p * 84 + vnoise(u * 14, v * 14) * 2.2); t = .04 + .66 * t * (.55 + .6 * vnoise(u * 7 + 9, v * 9)) + .28 * Math.exp(-Math.max(v, 0) * 9);
      let g = 0; for (const [a, b, s] of this.st){const r = Math.hypot(u - a, v - b) / (s * .034), ring = .72 + .28 * Math.cos(r * 9); g = Math.max(g, Math.exp(-r * r * 1.5) * 1.15 + .5 * Math.exp(-r * r * .42) * ring);}
      const rs = Math.hypot(u, v - starEl); g = Math.max(g, .86 * Math.exp(-Math.pow(rs / .05, 2)) + .46 * Math.exp(-Math.pow(rs / .115, 2)) * (.62 + .38 * Math.cos(rs * 230)));
      const a = pal(PAL.sky, t), b = pal(PAL.glow, clamp(g * .98 - .1 + .16 * vnoise(u * 60, v * 60))), w = sst(.1, .42, g), c = toLin(a.map((x, q) => mix(x, b[q], w)));
      this.col.set(c, k * 3); this.em[k] = .84 + 1.25 * Math.pow(clamp(g), 3);
    }
  },
  idx(u, v){const {W, H} = this; let i = Math.floor((u - this.u0) / (Math.PI * 2) * W); i = ((i % W) + W) % W; const j = clamp(Math.floor((v - this.v0) / (this.v1 - this.v0) * H), 0, H - 1); return j * W + i;},
  env(w, h){ // equirect HDR image used for image-based lighting and behind the strokes
    const o = new Float32Array(w * h * 4), gnd = [.05, .075, .17];
    for (let j = 0; j < h; j++)for (let i = 0; i < w; i++){const v = ((j + .5) / h - .5) * Math.PI, u = ((i + .5) / w - .5) * Math.PI * 2, k = this.idx(u, Math.max(v, -.1)), f = sst(-.16, -.02, v), q = (j * w + i) * 4, z = sst(1.1, 1.5, v);
      for (let c = 0; c < 3; c++)o[q + c] = mix(gnd[c], mix(this.col[k * 3 + c] * this.em[k], [.02, .05, .22][c], z), f); o[q + 3] = 1;}
    return o;},
};
function shCoef(env, w, h){ // irradiance as nine numbers, ordered as litF reads them
  const c = Array.from({length: 9}, () => [0, 0, 0]);
  for (let j = 0; j < h; j++)for (let i = 0; i < w; i++){const v = ((j + .5) / h - .5) * Math.PI, u = ((i + .5) / w - .5) * Math.PI * 2, x = Math.sin(u) * Math.cos(v), y = Math.sin(v), z = -Math.cos(u) * Math.cos(v), dw = Math.cos(v) * Math.PI * 2 * Math.PI / (w * h);
    const b = [.282095, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], q = (j * w + i) * 4;
    for (let k = 0; k < 9; k++)for (let m = 0; m < 3; m++)c[k][m] += Math.min(env[q + m], 6) * b[k] * dw;}
  const A = [1, .667, .667, .667, .25, .25, .25, .25, .25], B = [.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274];
  return new Float32Array(c.flatMap((k, i) => k.map(x => x * A[i] * B[i])));
}

// ---------- geometry buffers ----------
class Paint{
  constructor(){this.s = []; this.v = []; this.ix = []; this.n = 0;}
  stroke(p, t, n, len, wid, c1, c2, o = {}){
    this.s.push(p[0], p[1], p[2], R0(), t[0], t[1], t[2], len, n[0], n[1], n[2], wid, ...toLin(c1), o.em || 0, ...toLin(c2), o.bend ?? rr(-.25, .25), o.ro ?? .62, o.me || 0, o.ob || 0, o.k || 0);}
  vert(p, n, c, o){const q = toLin(c); this.v.push(...p, ...n, ...q, o.em || 0, o.ro ?? .8, o.me || 0, o.ob || 0, o.sway || 0); return this.n++;}
  tri(a, b, c){this.ix.push(a, b, c);}
  quad(a, b, c, d, col, o = {}){const n = V.norm(V.cross(V.sub(b, a), V.sub(d, a))), k = [a, b, c, d].map(p => this.vert(p, n, col, o)); this.tri(k[0], k[1], k[2]); this.tri(k[0], k[2], k[3]);}
  box(x0, x1, y0, y1, z0, z1, c, o = {}, M = p => p){const p = (x, y, z) => M([x, y, z]);
    this.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), c, o); this.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), c, o);
    this.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), c, o); this.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), c, o);
    this.quad(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), c, o);}
  lathe(prof, seg, c, o = {}, M = p => p, D = d => d){let prev = null; // profile of [radius, height]
    prof.forEach(([r, y], i) => {const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], nr = b[1] - a[1], ny = -(b[0] - a[0]), row = [];
      for (let k = 0; k <= seg; k++){const t = k / seg * Math.PI * 2, x = Math.sin(t), z = Math.cos(t); row.push(this.vert(M([x * r, y, z * r]), D(V.norm([x * nr, ny, z * nr])), c, o));}
      if (prev)for (let k = 0; k < seg; k++){this.tri(prev[k], prev[k + 1], row[k + 1]); this.tri(prev[k], row[k + 1], row[k]);} prev = row;});}
  ball(p, r, c, o = {}, seg = 20, sy = 1){const pr = []; for (let i = 0; i <= 10; i++){const a = -Math.PI / 2 + i / 10 * Math.PI; pr.push([Math.cos(a) * r + 1e-4, Math.sin(a) * r * sy]);} this.lathe(pr, seg, c, o, q => V.add(q, p));}
  // cover a parallelogram (origin, two edge vectors) with parallel strokes, then outline it
  panel(o0, e1, e2, n, dens, len, wid, pl, o = {}){const a = V.len(e1), b = V.len(e2), N = Math.ceil(a * b / (len * wid * 1.6) * dens), d1 = V.norm(e1), d2 = V.norm(e2), th = o.th ?? 0, d = V.add(V.mul(d1, Math.cos(th)), V.mul(d2, Math.sin(th)));
    const m1 = Math.min(.45, len * .42 * Math.abs(Math.cos(th)) / a + wid / a), m2 = Math.min(.45, len * .42 * Math.abs(Math.sin(th)) / b + wid / b);
    for (let i = 0; i < N; i++){const u = rr(m1, 1 - m1), v = rr(m2, 1 - m2), p = V.add(V.add(V.add(o0, V.mul(e1, u)), V.mul(e2, v)), V.mul(n, (o.lift ?? .006) * (1 + 2 * i / N))), t = o.tone ? o.tone(u, v) : .5;
      const s = d.map((x, k) => x + rr(-.12, .12) * d2[k]); this.stroke(p, V.norm(s), n, len * rr(.7, 1.15), wid * rr(.7, 1.2), jig(pal(pl, t + rr(-.22, .22))), jig(pal(pl, t + rr(-.1, .35))), o);}
    if (o.line)[[o0, e1], [V.add(o0, e2), e1], [o0, e2], [V.add(o0, e1), e2]].forEach(([p, e]) => this.line(p, V.add(p, e), n, o.line, o.lc || PAL.ink, {ob: o.ob, em: o.lem, lift: (o.lift ?? .006) * 4}));}
  line(a, b, n, w, pl, o = {}){const d = V.sub(b, a), L = V.len(d), k = Math.max(1, Math.round(L / (w * 9))), t = V.norm(d); for (let i = 0; i < k; i++){const p = V.add(V.add(a, V.mul(d, (i + .5) / k)), V.mul(n, o.lift ?? .02)); this.stroke(p, t, n, L / k * 1.25, w * rr(.8, 1.15), jig(pal(pl, R0())), jig(pal(pl, R0())), o);}}
  // strokes wrapped around a sphere
  round(p, r, N, len, wid, fn, o = {}){for (let i = 0; i < N; i++){const y = 1 - 2 * (i + .5) / N, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = [Math.sin(a) * q, y, Math.cos(a) * q]; let t = V.cross([0, 1, 0], n); if (V.len(t) < .05)t = [1, 0, 0]; t = V.norm(V.add(V.norm(t), [0, rr(-.25, .25), 0]));
      const c = fn(n, i / N), nn = n; this.stroke(V.add(p, [n[0] * r * 1.015, n[1] * r * (o.sy || 1) * 1.015, n[2] * r * 1.015]), t, nn, len * rr(.7, 1.1), wid * rr(.8, 1.15), jig(c[0], .04), jig(c[1], .04), {...o, bend: 0});}}
}

// ---------- layout ----------
const Tree = {H: 6, y0: .55, R: 1.78, T: 12};
Tree.top = Tree.y0 + Tree.H;
Tree.rad = y => Tree.R * Math.pow(clamp((Tree.top - y) / Tree.H), .92) + .03;
const Track = 2.42;
const wetAt = (x, z) => {const c = 5.35 + .5 * Math.sin(x * .7 + .5), d = Math.abs(z - c) / 1.75; return sst(1.12, .82, d + (vnoise(x * 1.6, z * 1.6) - .5) * .5);};
const groundY = (x, z) => {const r = Math.hypot(x, z), s = 1 - wetAt(x, z); return s * (.05 + .16 * vnoise(x * .55 + 3, z * .55) * sst(2.6, 4.2, r) + .03 * vnoise(x * 2, z * 2)) + .05 * Math.exp(-r * r * .3);};

function buildScene(aspect){
  const g = new Paint(), wide = clamp((aspect - .55) / .9), S = {wide}, UP = [0, 1, 0], FZ = [0, 0, 1];
  const lamp = S.lamp = [mix(1.98, 3.7, wide), 0, mix(.5, .6, wide)], man = S.man = [mix(-1.52, -3.5, wide), 0, mix(2.75, 2.3, wide)];
  // --- quay ---
  {const X = 15, Z0 = -7.6, Z1 = 12, nx = 76, nz = 60, id = []; for (let j = 0; j <= nz; j++)for (let i = 0; i <= nx; i++){const x = mix(-X, X, i / nx), z = mix(Z0, Z1, j / nz), w = sst(.4, .6, wetAt(x, z)), e = .1, n = V.norm([groundY(x - e, z) - groundY(x + e, z), 2 * e, groundY(x, z - e) - groundY(x, z + e)]); id.push(g.vert([x, groundY(x, z) - .055, z], n, pal(PAL.wet, .25).map((c, k) => mix(pal(PAL.snow, .42)[k], c, w)), {ro: mix(.85, .16, w)}));}
    for (let j = 0; j < nz; j++)for (let i = 0; i < nx; i++){const a = id[j * (nx + 1) + i], b = a + 1, c = a + nx + 1; g.tri(a, c, b); g.tri(b, c, c + 1);}
    g.box(-60, -X, -1.4, .05, Z0, Z1, pal(PAL.snow, .4), {}); g.box(X, 60, -1.4, .05, Z0, Z1, pal(PAL.snow, .4), {});
    const hw = mix(4.2, 13, wide), N = Math.round(mix(8600, 14500, wide));
    for (let i = 0; i < N; i++){const z = mix(9.6, Z0, Math.pow(R0(), .8)), x = rr(-1, 1) * Math.min(14.5, hw + (z < 0 ? -z * .5 : 0)), wa = wetAt(x, z), edge = wa > .04 && wa < .96, w = wa > rr(.35, .65), r = Math.hypot(x, z), y = groundY(x, z), e = .12, n = V.norm([groundY(x - e, z) - groundY(x + e, z) + rr(-.02, .02), 2 * e, groundY(x, z - e) - groundY(x, z + e) + rr(-.02, .02)]);
      const near = sst(-7, 8, z);
      if (w){const c = pal(PAL.wet, rr(0, .72)), row = Math.round(z / .24) * .24; g.stroke([x, y + .012 + R0() * .012, row + rr(-.03, .03)], V.norm([1, 0, rr(-.12, .12)]), V.norm([rr(-.07, .07), 1, rr(-.07, .07)]), rr(.24, .36) * (edge ? 1.35 : 1), rr(.085, .11) * (edge ? 1.3 : 1), jig(c), jig(pal(PAL.wet, rr(.3, 1))), {ro: rr(.13, .24), bend: rr(-.3, .3)});}
      else{const a = Math.atan2(x, z), m = sst(9, 3, r), t = V.norm([mix(1, Math.cos(a), m) + rr(-.15, .15), 0, mix(.18 * Math.sin(x * 1.3 + z), -Math.sin(a), m) + rr(-.15, .15)]), k = .42 + .5 * vnoise(x * .8, z * 1.7) + rr(-.22, .22) - .32 * sst(2, .9, r);
        g.stroke([x, y + .012 + R0() * .02, z], t, n, mix(.34, .46, near) * rr(.7, 1.25) * (edge ? 1.3 : 1), mix(.075, .1, near) * rr(.7, 1.2), jig(pal(PAL.snow, k)), jig(pal(PAL.snow, k + rr(-.1, .3))), {ro: rr(.55, .85)});}}
    // river wall edge with snow
    for (let i = 0; i < 260; i++){const x = rr(-24, 24); g.stroke([x, .14 + rr(-.05, .06), Z0 + rr(-.1, .2)], [1, 0, 0], V.norm([0, 1, .6]), rr(.5, 1), .12, jig(pal(PAL.snow, rr(.4, .9))), jig(pal(PAL.snow, rr(.6, 1))), {ro: .7});}
  }
  // --- Seine ---
  g.quad([-90, -1.2, -7], [90, -1.2, -7], [90, -1.2, -47], [-90, -1.2, -47], pal(PAL.water, .2), {ro: .1});
  {const N = Math.round(mix(1500, 3600, wide)); for (let i = 0; i < N; i++){const z = -8 - 38 * Math.pow(R0(), 1.4), x = rr(-1, 1) * (mix(5, 14, wide) + -z * mix(.34, .85, wide)), f = 1 + -z * .03; g.stroke([x, -1.19 + R0() * .02, z], V.norm([1, 0, rr(-.06, .06)]), V.norm([rr(-.05, .05), 1, rr(-.09, .09)]), rr(.7, 1.4) * f, .1 * f * rr(.8, 1.3), jig(pal(PAL.water, R0())), jig(pal(PAL.water, rr(.3, 1))), {ro: rr(.07, .2), k: 2, bend: rr(-.15, .15)});}
    // city lights drawn down the water in short dashes
    for (let x = -46; x < 46; x += rr(1.1, 2.6)){const L = rr(8, 30), s = rr(.5, 1), hot = R0() < .3; for (let z = -46; z < -46 + L; z += rr(.7, 1.3)){const f = 1 - (z + 46) / L; g.stroke([x * (z / -46 * .55 + .45) + rr(-.25, .25), -1.15, z], [1, 0, rr(-.08, .08)], V.norm([0, 1, .12]), rr(.5, 1.3), .085, jig(pal(PAL.gold, rr(.2, .7))), jig(pal(PAL.gold, rr(.5, 1))), {ro: .3, k: 2, em: s * (hot ? 3.4 : 1.5) * (.25 + .75 * f), bend: 0});}}}
  // --- Paris on the far bank ---
  const zb = -46, far = {em: .3};
  g.box(-90, 90, -1.5, .7, zb - 30, zb + 1, pal(PAL.stone, .2), {em: .1});
  for (let i = 0; i < 700; i++){const x = rr(-60, 60); g.stroke([x, rr(-1.2, .8), zb + 1.05], [1, 0, 0], FZ, rr(1, 2), .16, jig(pal(PAL.stone, rr(0, .6))), jig(pal(PAL.stone, R0())), {em: .22});}
  const tx = S.towerX = mix(8.7, 17, wide), roofs = [];
  for (let x = -62, i = 0; x < 62; i++){const w = rr(3, 5.6), h = rr(4.4, 7.4) * (Math.abs(x + w / 2 - tx) < 6.5 ? .62 : 1), z = zb - rr(0, 3), rf = rr(1.5, 2.6), warm = R0() < .38, pl = warm ? P('#3f3a78 #8a6a72 #d09a4e #efcf86') : PAL.stone, y0 = .6, x1 = x + w;
    g.box(x, x1, y0, y0 + h, z - 4, z, pal(pl, .25), {em: .12});
    g.panel([x, y0, z], [w, 0, 0], [0, h, 0], FZ, .85, 1.25, .2, pl, {th: Math.PI / 2, em: .3, tone: (u, v) => .25 + .4 * v, line: .11, lem: .1, lift: .02});
    const a = [x + .1, y0 + h, z], b = [x1 - .1, y0 + h, z], c = [x1 - .9, y0 + h + rf, z - 1.6], d = [x + .9, y0 + h + rf, z - 1.6], rn = V.norm([0, .6, .8]); g.quad(a, b, c, d, pal(PAL.roof, .3), {em: .1});
    for (let k = 0, n = w * rf * 4.2; k < n; k++){const v = R0(), u = mix(rr(0, 1), .5, v * .24); g.stroke([mix(x, x1, u), y0 + h + rf * v, z - 1.6 * v + .04], V.norm([rr(-.2, .2) + (u - .5) * .3, .75, -.62]), rn, rr(.5, .9), .14, jig(pal(PAL.roof, R0())), jig(pal(PAL.roof, rr(.4, 1))), {em: .28});}
    for (let k = 0, n = w * 2.4; k < n; k++)g.stroke([rr(x + .8, x1 - .8), y0 + h + rf + rr(-.08, .14), z - 1.5], [1, rr(-.1, .1), 0], V.norm([0, 1, .7]), rr(.6, 1), .13, jig(pal(PAL.snow, rr(.4, .9))), jig(pal(PAL.snow, rr(.6, 1))), {em: .3, ro: .8});
    g.line([x, y0 + h, z], [x1, y0 + h, z], FZ, .12, PAL.ink, {lift: .1, em: .1});
    const cols = Math.max(3, Math.round(w / 1.15)), rows = Math.max(2, Math.round(h / 1.6));
    for (let r = 0; r < rows; r++)for (let q = 0; q < cols; q++){const X = x + (q + .75) * w / (cols + .5), Y = y0 + (r + .62) * h / rows, lit = R0() < .52; g.stroke([X, Y, z + .09], [0, 1, 0], FZ, .95, .23, ...(lit ? [pal(PAL.gold, rr(.3, .8)), pal(PAL.gold, rr(.6, 1))] : [pal(PAL.ink, R0()), pal(PAL.roof, .5)]), {em: lit ? rr(2.2, 5) : .1, bend: 0}); if (lit)g.stroke([X + rr(-.2, .2), Y - .5, z + .1], [1, 0, 0], FZ, .6, .07, pal(PAL.ink, .5), pal(PAL.ink, 1), {em: .1});}
    for (let k = 0; k < 2; k++){const X = rr(x + 1, x1 - 1), Y = y0 + h + rf; g.box(X - .22, X + .22, Y - .3, Y + .8, z - 1.9, z - 1.5, pal(PAL.red, .2), {em: .1}); for (let q = 0; q < 5; q++)g.stroke([X + rr(-.15, .15), Y + rr(0, .65), z - 1.46], [0, 1, 0], FZ, .5, .09, jig(pal(PAL.red, rr(.1, .6))), jig(pal(PAL.wood, 1)), {em: .3}); g.stroke([X, Y + .85, z - 1.45], [1, 0, 0], FZ, .55, .09, pal(PAL.snow, .8), pal(PAL.snow, 1), {em: .35});}
    x = x1 + (R0() < .2 ? rr(.4, 1.4) : 0);}
  // white domes on their hill, left
  {const hx = mix(-9.2, -21, wide), hz = -66; g.ball([hx, -6, hz], 13.5, pal(PAL.roof, .2), {em: .1}, 28);
    for (let i = 0; i < 260; i++){const a = rr(-1.2, 1.2), b = rr(.35, 1.35), n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; g.stroke(V.add([hx, -6, hz], V.mul(n, 13.55)), V.norm([1, -n[0] * .8, 0]), n, rr(1, 2), .24, jig(pal(PAL.roof, R0())), jig(pal(PAL.firB, R0())), {em: .3});}
    const wh = P('#5a70b8 #a9bfe4 #e6e9e0 #fff3c8'), dome = (x, y, r, k) => {g.lathe([[r, y - r * 1.4], [r, y], [r * .93, y + r * .5], [r * .72, y + r], [r * .4, y + r * 1.45], [.05, y + r * 1.75]], 14, pal(wh, .3), {em: .25}, p => V.add(p, [hx + x, 0, hz + 1]));
      for (let i = 0; i < k; i++){const a = rr(-1.5, 1.5), v = R0(), q = v < .45, yy = q ? y - r * 1.4 * (1 - v / .45) : y + r * 1.7 * (v - .45) / .55, rad = q ? r : r * Math.pow(1 - (v - .45) / .55, .6); g.stroke([hx + x + Math.sin(a) * rad, yy, hz + 1.1 + Math.cos(a) * rad], V.norm([-(q ? 0 : Math.sin(a) * .9), 1, 0]), [Math.sin(a), .2, Math.cos(a)], r * .62, r * .1, jig(pal(wh, .55 - a * .25)), jig(pal(wh, .85 - a * .2)), {em: .75});}
      g.stroke([hx + x, y + r * 1.95, hz + 2], UP, FZ, r * .7, r * .07, pal(wh, 1), pal(wh, .6), {em: 1});};
    dome(-2.6, 8.4, .8, 34); dome(2.6, 8.4, .8, 34); dome(0, 9.6, 1.5, 90); g.box(hx - 3.2, hx + 3.2, 5, 7.6, hz - 1, hz + 1.6, pal(wh, .2), {em: .2}); g.panel([hx - 3.2, 5.2, hz + 1.7], [6.4, 0, 0], [0, 2.5, 0], FZ, 1, 1, .16, wh, {th: Math.PI / 2, em: .6});}
  // the iron tower, lit gold
  {const zt = -60, H = 25, hw = s => 4.3 * Math.exp(-3 * s) + .16, o = {em: 1.5, ro: .45, me: .3}, st = (a, b, w, e = 1.5) => g.line(a, b, FZ, w, PAL.tower, {em: e, ro: .45, lift: 0});
    const at = (s, k, d = 0) => [tx + k * hw(s), .6 + s * H, zt + d];
    for (let i = 0; i < 26; i++){const s = i / 26, e = (i + 1) / 26, w = mix(.36, .13, Math.sqrt(s)); for (const k of [-1, 1]){st(at(s, k), at(e, k), w); if (s < .5)st(at(s, k * .56), at(e, k * .56), w * .7, 1.1); st(V.add(at(s, k), [k * .25, 0, -.3]), V.add(at(e, k), [k * .18, 0, -.3]), w * .6, .1);}
      if (s < .52)for (const k of [-1, 1]){st(at(s, k), at(e, k * .56), w * .38, .9); st(at(s, k * .56), at(e, k), w * .38, 1.2);} else{st(at(s, -1), at(e, 1), w * .5, 1); st(at(s, 1), at(e, -1), w * .5, 1.3);}}
    for (const [s, e] of [[.22, 1.18], [.45, 1.35], [.93, 2.2]]){for (let q = 0; q < 3; q++)st(at(s, -e, .3 + q * .01), at(s, e, .3), .22 - q * .05, 1.6 + q);} 
    for (let a = 0; a < 12; a++){const p = t => [tx + Math.cos(t) * 2.3, .8 + Math.sin(t) * 3.5, zt + .4]; st(p(a / 12 * Math.PI), p((a + 1) / 12 * Math.PI), .22, 1.4);}
    st([tx, .6 + H, zt], [tx, 3.1 + H, zt], .11, 3); for (let i = 0; i < 26; i++){const a = i / 26 * 6.283, r = i % 2 ? 1.1 : 1.9; g.stroke([tx + Math.cos(a) * r, 2.6 + H + Math.sin(a) * r, zt], [-Math.sin(a), Math.cos(a), 0], FZ, .75, .13, pal(PAL.gold, .6), pal(PAL.gold, 1), {em: i % 2 ? 3 : 1.1, k: 4});}}
  // stone bridge
  {const z = -33, xs = 60, pl = PAL.stone, y = 1.25; g.box(-xs, xs, .75, y, z - 2, z, pal(pl, .2), {em: .1}); for (let x = -xs; x < xs; x += 9){g.box(x - .8, x + .8, -1.3, .8, z - 2, z, pal(pl, .15), {em: .08}); for (let i = 0; i < 10; i++)g.stroke([x + rr(-.6, .6), rr(-1, .7), z + .03], UP, FZ, .7, .14, jig(pal(pl, rr(0, .5))), jig(pal(pl, R0())), {em: .25});
      for (let k = 0; k < 9; k++){const a = k / 9 * Math.PI, b = (k + 1) / 9 * Math.PI, p = t => [x + 4.5 - Math.cos(t) * 3.7, -1.1 + Math.sin(t) * 1.75, z + .05]; g.line(p(a), p(b), FZ, .17, pl, {em: .35});}
      g.line([x + 4.5, y, z], [x + 4.5, y + 1.5, z], FZ, .06, PAL.ink, {em: .1}); for (let q = 0; q < 3; q++)g.stroke([x + 4.5, y + 1.65, z + .1 + q * .01], UP, FZ, .55, .2 - q * .05, pal(PAL.gold, .7), pal(PAL.gold, 1), {em: 7, k: 4});}
    for (let i = 0; i < 420; i++)g.stroke([rr(-xs, xs) * mix(.4, 1, wide), rr(.75, y), z + .04], [1, 0, 0], FZ, rr(.6, 1.2), .12, jig(pal(pl, rr(.1, .7))), jig(pal(pl, R0())), {em: .28}); for (let i = 0; i < 160; i++)g.stroke([rr(-xs, xs) * mix(.4, 1, wide), y + .08, z - .1], [1, 0, 0], V.norm([0, 1, .7]), 1, .11, pal(PAL.snow, .7), pal(PAL.snow, 1), {em: .3});}

  // --- the fir: twelve skirts of lobed boughs ---
  const lob = (k, a) => .87 + .13 * Math.cos(a * (7 + (k % 5)) + k * 2.1), tier = k => {const y1 = Tree.top - .12 - (k + 1.25) / (Tree.T + .25) * (Tree.H - .1); return {tip: y1, top: Math.min(Tree.top - .05, y1 + 1.12), r: Tree.rad(y1 + .16)};};
  for (let k = 0; k < Tree.T; k++){const t = tier(k), seg = 44, a = [], b = [], c = []; for (let i = 0; i <= seg; i++){const th = i / seg * 6.28319, r = t.r * lob(k, th) * .9, s = Math.sin(th), q = Math.cos(th), n = V.norm([s, .7, q]), y = t.tip + .06 + .1 * (1 - lob(k, th)) * 4, o = {ro: .85, sway: 1}; a.push(g.vert([s * r * .12, t.top - .12, q * r * .12], n, pal(PAL.fir, .05), o)); b.push(g.vert([s * r, y, q * r], n, pal(PAL.fir, .16), o)); c.push(g.vert([s * r * .4, y + .1, q * r * .4], [0, -1, 0], pal(PAL.fir, 0), o));}
    for (let i = 0; i < seg; i++){g.tri(a[i], b[i], b[i + 1]); g.tri(a[i], b[i + 1], a[i + 1]); g.tri(b[i], c[i], c[i + 1]); g.tri(b[i], c[i + 1], b[i + 1]);}
    const N = Math.round(150 + 860 * t.r / Tree.R);
    for (let i = 0; i < N; i++){const th = rr(-2.55, 2.55), v = Math.pow(R0(), .72), lb = lob(k, th), r = t.r * lb * mix(.14, 1.02, v), s = Math.sin(th), q = Math.cos(th), y = mix(t.top, t.tip, Math.pow(v, .85)) + .1 * v * v + .1 * (1 - lb) * 4 * v;
      const out = [s, 0, q], dn = V.norm(V.add(V.mul(out, t.r * .95 + .1), [0, -.92 + .55 * v * v, 0])), side = [q, 0, -s], tw = rr(-.42, .42) + .35 * Math.sin(th * (7 + k % 5)), d = V.norm(V.add(dn, V.mul(side, tw))), n = V.norm(V.add(V.add(V.mul(out, .75), [0, .55, 0]), V.mul(side, rr(-.35, .35))));
      const tone = -.02 + .62 * v + .16 * vnoise(th * 5, y * 4) + rr(-.12, .16), sz = mix(.62, 1.08, t.r / Tree.R), sn = v > .72 && vnoise(th * 4.3 + k * 7, k * 1.7) > .6 && R0() < .62, bl = R0() < .1;
      const c1 = sn ? pal(PAL.snow, rr(.45, .9)) : bl ? pal(PAL.firB, R0()) : pal(PAL.fir, tone), c2 = sn ? pal(PAL.snow, rr(.7, 1)) : pal(PAL.fir, tone + rr(.05, .3));
      g.stroke([s * r, y + (sn ? .05 : 0) + .02 * R0(), q * r], d, sn ? V.norm(V.add(n, [0, .8, 0])) : n, .33 * sz * rr(.75, 1.25), .052 * sz * rr(.75, 1.25), jig(c1, .04), jig(c2, .05), {ro: sn ? .7 : rr(.42, .7), k: 5, bend: rr(-.5, .5), em: .05});}}
  g.lathe([[.2, 0], [.17, .8]], 12, pal(PAL.wood, .2), {ro: .8}); for (let i = 0; i < 40; i++){const a = rr(-2, 2); g.stroke([Math.sin(a) * .2, rr(.05, .6), Math.cos(a) * .2], UP, [Math.sin(a), 0, Math.cos(a)], .3, .035, jig(pal(PAL.wood, R0())), jig(pal(PAL.wood, 1)));}
  // garland of gold beads
  for (let i = 0, N = 560; i < N; i++){const f = i / N, y = mix(Tree.top - .5, Tree.y0 + .5, Math.pow(f, .8)), th = f * 6.283 * 6.4 + 1, r = Tree.rad(y) * 1.0 + .07, sg = .07 * Math.sin(th * 5), s = Math.sin(th), q = Math.cos(th); if (Math.cos(th) < -.85)continue;
    g.stroke([s * r, y + sg, q * r], V.norm([q, -.07 + .05 * Math.cos(th * 5) * 5 / r, -s]), V.norm([s, .35, q]), .15, .034, jig(pal(PAL.gold, rr(.2, .7))), jig(pal(PAL.gold, rr(.6, 1))), {ro: .28, me: .85, em: i % 3 ? .12 : 1.5, k: 5});}
  // candles
  S.candles = []; for (let i = 0; i < 30; i++){const f = (i + .7) / 30, y = mix(Tree.top - .75, Tree.y0 + .42, Math.pow(f, .72)), th = i * 2.39996 + .4, r = Tree.rad(y) * .98 + .05, p = [Math.sin(th) * r, y + .12, Math.cos(th) * r], n = [Math.sin(th), 0, Math.cos(th)]; if (n[2] < -.55)continue;
    S.candles.push(p); g.stroke(V.add(p, [0, -.07, 0]), UP, n, .17, .026, pal(PAL.cream, .5), pal(PAL.cream, 1), {em: .35, bend: 0, k: 5}); g.stroke(V.add(p, V.add([0, .075, 0], V.mul(n, .01))), UP, n, .21, .045, pal(PAL.gold, .42), pal(PAL.gold, .75), {em: 8, k: 4, bend: 0}); g.stroke(V.add(p, V.add([0, .06, 0], V.mul(n, .02))), UP, n, .1, .019, [1, .97, .8], [1, 1, .9], {em: 16, k: 4, bend: 0});
    for (let q = 0; q < 7; q++){const a = q / 7 * 6.283 + i, R = .15; g.stroke(V.add(p, V.add(V.mul([n[2], 0, -n[0]], Math.cos(a) * R), V.add([0, .08 + Math.sin(a) * R, 0], V.mul(n, .03)))), V.norm(V.add(V.mul([n[2], 0, -n[0]], -Math.sin(a)), [0, Math.cos(a), 0])), n, .085, .013, pal(PAL.gold, .4), pal(PAL.gold, .8), {em: 1.6, k: 4});}}
  // baubles, each its own swinging object
  S.balls = []; const cols = [PAL.red, P('#5a2a08 #d9861a #ffc93c #fff0b0'), P('#0a1c66 #1c4cc4 #5aa0f0 #d0ecff'), P('#5a0f3a #c23a7a #f58ab0 #ffd9e4'), P('#07424a #119a98 #6fdcc4 #e0fff0'), P('#6a1c06 #e0561a #ff9a48 #ffe0a8')];
  for (let i = 0; i < BALLS; i++){const f = (i + .6) / BALLS, y = mix(Tree.top - 1.0, Tree.y0 + .28, Math.pow(f, .7)), th = -1.75 + 3.5 * ((i * .61803 + .13) % 1), rad = mix(.13, .185, f), r = Tree.rad(y) * 1.0 + rad * .55, ob = OB.BALL + i, pl = cols[i % cols.length], c = [0, -rad * 1.25, 0];
    S.balls.push({p: [Math.sin(th) * r, y + .12, Math.cos(th) * r], r: rad, ob, c: toLin(pal(pl, .65)), a: 0, v: 0, fl: 0, dir: th});
    g.ball(c, rad, pal(pl, .42), {ro: .16, me: .82, ob}, 22); g.round(c, rad, 38, rad * .95, rad * .16, n => {const t = .3 + .35 * n[1] + .2 * n[0]; return [pal(pl, t), pal(pl, t + .25)];}, {ro: .2, me: .78, ob, em: .06});
    g.stroke([0, -rad * .18, 0], UP, [Math.sin(th), 0, Math.cos(th)], rad * .5, rad * .2, pal(PAL.gold, .5), pal(PAL.gold, 1), {me: .9, ro: .25, ob, em: .2}); g.stroke(V.add(c, [-rad * .42, rad * .5, rad * .84]), V.norm([1, .5, 0]), V.norm([-.4, .5, .8]), rad * .5, rad * .13, [1, .97, .88], [1, 1, 1], {ob, em: .9, bend: .6});}
  // tree-top star
  {const ob = OB.STAR, pt = (i, z) => {const a = i / 10 * 6.28319 + Math.PI / 2, r = i % 2 ? .19 : .47; return [Math.cos(a) * r, Math.sin(a) * r, z];}; for (const d of [1, -1])for (let i = 0; i < 10; i++){const a = pt(i, 0), b = pt((i + 1) % 10, 0), c = [0, 0, .13 * d], n = V.norm(V.cross(V.sub(a, c), V.sub(b, c))), q = n[2] * d < 0 ? V.mul(n, -1) : n, k = [c, a, b].map(p => g.vert(p, q, pal(PAL.gold, .55), {ob, em: 1.5, ro: .3, me: .7})); g.tri(...k);
      for (let j = 0; j < 9; j++){let u = R0(), v = R0(); if (u + v > 1){u = 1 - u; v = 1 - v;} u *= .85; v *= .85; const tip = i % 2 ? b : a, p = V.add(V.add(V.mul(a, u), V.mul(b, v)), V.mul(c, 1 - u - v)); g.stroke(V.add(p, V.mul(q, .012 + j * .001)), V.norm(V.sub(tip, c)), q, .17, .026, jig(pal(PAL.gold, rr(.35, .8))), jig(pal(PAL.gold, rr(.7, 1))), {ob, em: rr(1.4, 4), me: .6, ro: .3});}}
    for (let r = 0; r < 4; r++){const n = 14 + r * 7, R = .68 + r * .2; for (let i = 0; i < n; i++){const a = i / n * 6.28319 + r * .3; g.stroke([Math.cos(a) * R, Math.sin(a) * R, -.02 * r], [-Math.sin(a), Math.cos(a), 0], FZ, .21, .03 - r * .003, jig(pal(PAL.gold, .75 - r * .15)), jig(pal(PAL.gold, 1 - r * .12)), {ob: OB.SHALO, em: [3, 1.7, 1, .65][r], bend: .5 / (r + 1.5)});}}}

  // --- gifts ---
  S.gifts = []; const GD = [[-.95, 1.55, .66, .5, .6, .3, PAL.red, PAL.gold], [.05, 1.83, .52, .38, .46, -.15, P('#0a1f66 #1f55c0 #58a0e8 #c4e4ff'), PAL.cream], [.95, 1.5, .72, .62, .62, -.35, P('#5e3a06 #d9941c #f9c93e #fff0a8'), PAL.red], [-.42, 1.32, .5, .78, .46, .1, P('#0a3f2c #1c8a50 #74c45a #e4f0a0'), PAL.red], [.52, 1.2, .44, .92, .42, -.1, P('#4a0f42 #a83a8e #e88ac4 #ffdcf0'), PAL.gold]];
  GD.forEach(([x, z, w, h, d, ry, pl, rb], i) => {const c = Math.cos(ry), s = Math.sin(ry), y0 = groundY(x, z) + .01, M = p => [x + p[0] * c + p[2] * s, y0 + p[1], z - p[0] * s + p[2] * c], D = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c], lid = OB.LID + i, lh = h * .22, bh = h - lh;
    S.gifts.push({p: [x, y0, z], ry, w, h, d, bh, lid, open: 0, to: 0, c: toLin(pal(pl, .7)), c2: toLin(pal(rb, .7))});
    const body = (hw, hd, a, b, T, O, o) => {g.box(-hw, hw, a, b, -hd, hd, pal(pl, .3), o, T); const fc = [[[-hw, a, hd], [2 * hw, 0, 0], [0, 0, 1]], [[hw, a, hd], [0, 0, -2 * hd], [1, 0, 0]], [[-hw, a, -hd], [0, 0, 2 * hd], [-1, 0, 0]]];
      for (const [o0, e, n] of fc){g.panel(T(o0), O(e), [0, b - a, 0], O(n), 1.5, .2, .03, pl, {...o, th: .35 * (i % 2 ? 1 : -1) + (i % 3 ? 0 : 1.2), tone: (u, v) => .38 + .25 * v, line: .017, lc: PAL.ink, ro: .42});
        const m = V.add(o0, V.mul(e, .5)); for (let k = 0; k < 5; k++)g.stroke(V.add(T([m[0] + n[2] * rr(-.02, .02), mix(a, b, (k + .5) / 5), m[2] + n[0] * rr(-.02, .02)]), V.mul(O(n), .03)), UP, O(n), (b - a) / 3.2, .05, jig(pal(rb, rr(.4, .8))), jig(pal(rb, rr(.7, 1))), {...o, ro: .25, em: .08, bend: 0});}};
    body(w / 2, d / 2, 0, bh, M, D, {});
    g.quad(M([-w * .46, bh + .002, d * .46]), M([w * .46, bh + .002, d * .46]), M([w * .46, bh + .002, -d * .46]), M([-w * .46, bh + .002, -d * .46]), pal(PAL.gold, .8), {em: 3});
    const I = p => p, L = {ob: lid}; body(w / 2 + .025, d / 2 + .025, 0, lh, I, I, L); g.panel([-w / 2 - .02, lh, d / 2 + .02], [w + .04, 0, 0], [0, 0, -d - .04], UP, 1.5, .2, .032, pl, {...L, tone: () => .7, ro: .42, line: .017});
    for (let k = 0; k < 12; k++){const a = k % 2; g.stroke(a ? [rr(-.5, .5) * w, lh + .03, rr(-.02, .02)] : [rr(-.02, .02), lh + .032, rr(-.5, .5) * d], a ? [1, 0, 0] : FZ, UP, .2, .042, jig(pal(rb, .6)), jig(pal(rb, 1)), {...L, ro: .25, em: .08});}
    for (const q of [-1, 1])for (let k = 0; k < 9; k++){const a = k / 9 * 6.283, r = .115; g.stroke([q * (.12 + Math.cos(a) * r), lh + .1 + Math.sin(a) * r * .75, .02 + rr(-.03, .03)], V.norm([-Math.sin(a), Math.cos(a) * .75, 0]), V.norm([0, .35, 1]), .12, .034, jig(pal(rb, .5)), jig(pal(rb, 1)), {...L, ro: .25, em: .1, bend: .5});}});

  // --- snowman (body / head / hat are separate objects) ---
  {const sn = (n, i) => {const t = .5 + .3 * n[1] - .24 * n[0]; return [pal(PAL.snow, t), pal(PAL.snow, t + .25)];}, B = {ob: OB.SNOW, ro: .7}, H = {ob: OB.HEAD, ro: .7}, T = {ob: OB.HAT, ro: .5};
    g.ball([0, .38, 0], .46, pal(PAL.snow, .5), B, 24, .92); g.round([0, .38, 0], .46, 210, .27, .05, sn, {...B, sy: .92}); g.ball([0, .97, 0], .33, pal(PAL.snow, .5), B, 24); g.round([0, .97, 0], .33, 130, .22, .043, sn, B);
    for (let i = 0; i < 26; i++){const a = i / 26 * 6.283, y = 1.225 + .02 * Math.sin(a * 3); for (let q = 0; q < 2; q++)g.stroke([Math.sin(a) * .265, y + q * .05, Math.cos(a) * .265], [Math.cos(a), .1, -Math.sin(a)], V.norm([Math.sin(a), .2, Math.cos(a)]), .13, .036, jig(pal(PAL.red, rr(.3, .7))), jig(pal(PAL.red, rr(.6, 1))), {...B, em: .06});}
    for (let i = 0; i < 9; i++)g.stroke([.13 + rr(-.035, .035), 1.18 - i * .042, .3 + i * .008], V.norm([.1, -1, .1]), FZ, .15, .034, jig(pal(PAL.red, i % 3 ? .6 : .2)), jig(pal(PAL.red, .9)), {...B, em: .06});
    for (const y of [.86, 1.02])for (let q = 0; q < 2; q++)g.stroke([-.02, y, .335 - Math.abs(y - .97) * .1], [1, .3, 0], FZ, .065, .03, pal(PAL.ink, 0), pal(PAL.ink, 1), B);
    for (const q of [-1, 1]){const a = [q * .3, 1.02, .05], b = [q * .72, 1.32, .16]; g.line(a, b, FZ, .022, PAL.wood, {...B, lift: 0}); g.line(b, [q * .78, 1.46, .17], FZ, .014, PAL.wood, {...B, lift: 0}); g.line([q * .66, 1.27, .15], [q * .86, 1.31, .17], FZ, .014, PAL.wood, {...B, lift: 0});}
    g.ball([0, .2, 0], .245, pal(PAL.snow, .55), H, 22); g.round([0, .2, 0], .245, 110, .18, .036, sn, H);
    for (const q of [-1, 1]){g.stroke([q * .085, .265, .235], [0, 1, 0], V.norm([q * .3, .2, 1]), .06, .024, pal(PAL.ink, 0), pal(PAL.ink, .6), H); g.stroke([q * .15, .15, .2], [1, .1, 0], V.norm([q * .6, 0, 1]), .08, .03, pal(PAL.red, .8), pal(PAL.red, 1), {...H, em: .08}); g.stroke([q * .085, .335, .215], V.norm([1, -q * .25, 0]), FZ, .07, .009, pal(PAL.ink, 0), pal(PAL.ink, 1), H);}
    for (let i = 0; i < 6; i++){const a = -1 + i * .4; g.stroke([Math.sin(a) * .09, .155 - Math.cos(a) * .055 + .02, .235], V.norm([Math.cos(a), Math.sin(a) * .7, 0]), FZ, .045, .013, pal(PAL.ink, 0), pal(PAL.ink, .5), H);}
    for (let i = 0; i < 14; i++){const f = i / 14, a = i * 2.4; g.stroke([Math.cos(a) * .028 * (1 - f), .205 + Math.sin(a) * .028 * (1 - f), .24 + f * .2], [0, 0, 1], [Math.cos(a), Math.sin(a), .1], .09, .02 * (1.1 - f), jig(pal(PAL.red, .75)), jig(P('#ff9a30')[0]), {...H, em: .12});}
    g.lathe([[.29, 0], [.29, .035], [.185, .04], [.175, .3], [.001, .305]], 22, pal(PAL.ink, .4), T); for (let i = 0; i < 90; i++){const a = i * 2.4, v = R0(), top = v > .8; g.stroke(v < .28 ? [Math.sin(a) * .24, .045, Math.cos(a) * .24] : top ? [Math.sin(a) * .1, .315, Math.cos(a) * .1] : [Math.sin(a) * .184, mix(.07, .28, (v - .28) / .52), Math.cos(a) * .184], v < .28 || top ? [Math.cos(a), 0, -Math.sin(a)] : UP, v < .28 || top ? UP : [Math.sin(a), 0, Math.cos(a)], .12, .026, jig(pal(P('#0b1238 #1c2c70 #3a56a8'), R0())), jig(pal(P('#1c2c70 #3a56a8 #7a96d8'), R0())), T);}
    for (let i = 0; i < 18; i++){const a = i / 18 * 6.283; g.stroke([Math.sin(a) * .19, .085, Math.cos(a) * .19], [Math.cos(a), 0, -Math.sin(a)], [Math.sin(a), 0, Math.cos(a)], .09, .03, pal(PAL.red, .5), pal(PAL.red, .9), {...T, em: .06});}}

  // --- street lamp with a wreath ---
  {const [x, , z] = lamp, y0 = groundY(x, z), O = p => [x + p[0], y0 + p[1], z + p[2]], ir = {ro: .38, me: .55}; S.lampTop = O([0, 3.52, 0]);
    g.lathe([[.24, 0], [.24, .1], [.16, .16], [.13, .5], [.075, .62], [.055, .7], [.045, 3.05], [.09, 3.1], [.04, 3.16], [.12, 3.24]], 12, pal(PAL.ink, .7), ir, O);
    for (let i = 0; i < 90; i++){const a = i * 2.4, y = Math.pow(R0(), 1.3) * 3.1, r = y < .14 ? .245 : y < .5 ? .15 : y < .68 ? .09 : .056; g.stroke(O([Math.sin(a) * r, y, Math.cos(a) * r]), UP, [Math.sin(a), 0, Math.cos(a)], .3, .028, jig(pal(P('#0c1640 #1d3a6e #3d7a86'), R0())), jig(pal(P('#1d3a6e #3d7a86 #8ab8a0'), R0())), ir);}
    g.lathe([[.115, 3.25], [.2, 3.72]], 6, pal(PAL.gold, .8), {ob: OB.LAMP, em: 5}, O); for (let i = 0; i < 50; i++){const a = i * 2.4, v = R0(), r = mix(.12, .205, v); g.stroke(O([Math.sin(a) * r, mix(3.27, 3.7, v), Math.cos(a) * r]), V.norm([Math.sin(a) * .18, 1, Math.cos(a) * .18]), [Math.sin(a), 0, Math.cos(a)], .2, .035, pal(PAL.gold, rr(.5, .9)), pal(PAL.gold, 1), {ob: OB.LAMP, em: rr(5, 10)});}
    g.lathe([[.25, 3.72], [.23, 3.76], [.07, 3.95], [.03, 4.06], [.001, 4.1]], 6, pal(PAL.ink, .8), ir, O); for (let i = 0; i < 30; i++){const a = i * 2.4, v = R0(), r = mix(.24, .07, v); g.stroke(O([Math.sin(a) * r, mix(3.77, 3.96, v), Math.cos(a) * r]), V.norm([-Math.sin(a), 1.1, -Math.cos(a)]), V.norm([Math.sin(a), .8, Math.cos(a)]), .15, .03, ...(R0() < .5 ? [pal(PAL.snow, .7), pal(PAL.snow, 1)] : [pal(PAL.ink, 1), pal(PAL.roof, 1)]), {ro: .6});}
    for (let k = 0; k < 6; k++){const a = k / 6 * 6.283; g.line(O([Math.sin(a) * .125, 3.24, Math.cos(a) * .125]), O([Math.sin(a) * .215, 3.74, Math.cos(a) * .215]), [Math.sin(a), 0, Math.cos(a)], .014, PAL.ink, {lift: .02});}
    for (let i = 0; i < 150; i++){const a = i * 2.39996, q = rr(0, 6.283), r = .235 + Math.cos(q) * .06; g.stroke(O([Math.sin(a) * r, 2.62 + Math.cos(a) * r, .11 + Math.sin(q) * .05]), V.norm([Math.cos(a) + rr(-.5, .5), -Math.sin(a) + rr(-.5, .5), 0]), V.norm([Math.sin(a) * Math.cos(q), Math.cos(a) * Math.cos(q), .7]), .14, .022, jig(pal(PAL.fir, rr(.15, .7))), jig(pal(PAL.fir, rr(.4, 1))));}
    for (let i = 0; i < 9; i++){const a = i / 9 * 6.283; for (let q = 0; q < 2; q++)g.stroke(O([Math.sin(a) * .235, 2.62 + Math.cos(a) * .235, .18 + q * .005]), [1, .5, 0], FZ, .055, .025, pal(PAL.red, .5), pal(PAL.red, .9), {ro: .2, em: .12});} for (const q of [-1, 1])for (let k = 0; k < 7; k++){const a = k / 7 * 6.283; g.stroke(O([q * (.09 + Math.cos(a) * .08), 2.39 + Math.sin(a) * .06, .2]), [-Math.sin(a), Math.cos(a), 0], FZ, .09, .026, pal(PAL.red, .5), pal(PAL.red, .9), {ro: .25, em: .1});}
    for (let r = 0; r < 4; r++){const n = 12 + r * 6, R = .4 + r * .2; for (let i = 0; i < n; i++){const a = i / n * 6.283 + r * .4; g.stroke([Math.cos(a) * R, Math.sin(a) * R, -.02 * r], [-Math.sin(a), Math.cos(a), 0], FZ, .2, .03 - r * .003, jig(pal(PAL.gold, .7 - r * .14)), jig(pal(PAL.gold, .95 - r * .12)), {ob: OB.LHALO, em: [2.4, 1.4, .85, .5][r], bend: .5 / (r + 1.2)});}}}

  // --- toy train and track ---
  for (let i = 0; i < 72; i++){const a = i / 72 * 6.283, s = Math.sin(a), c = Math.cos(a), y = groundY(s * Track, c * Track) + .02; g.stroke([s * Track, y, c * Track], [s, 0, c], UP, .42, .035, jig(pal(PAL.wood, .5)), jig(pal(PAL.wood, 1)), {bend: 0}); for (const q of [-.13, .13])g.stroke([s * (Track + q), y + .025, c * (Track + q)], [c, 0, -s], UP, .24, .014, pal(PAL.gold, .3), pal(PAL.gold, .7), {me: .9, ro: .22, bend: 0});}
  const car = (ob, L, W, y0, y1, pl, z = 0) => {const o = {ob, ro: .35}; g.box(-W / 2, W / 2, y0, y1, z - L / 2, z + L / 2, pal(pl, .4), o); for (const [p, e, n] of [[[-W / 2, y0, z + L / 2], [W, 0, 0], [0, 0, 1]], [[W / 2, y0, z + L / 2], [0, 0, -L], [1, 0, 0]], [[-W / 2, y0, z - L / 2], [0, 0, L], [-1, 0, 0]], [[W / 2, y0, z - L / 2], [-W, 0, 0], [0, 0, -1]]])g.panel(p, e, [0, y1 - y0, 0], n, 1.6, .15, .026, pl, {...o, line: .015, tone: (u, v) => .4 + .3 * v, em: .05}); g.panel([-W / 2, y1, z + L / 2], [W, 0, 0], [0, 0, -L], UP, 1.5, .15, .026, pl, {...o, tone: () => .75, line: .015, em: .05});};
  const wheels = (ob, zs, r) => {for (const z of zs)for (const q of [-1, 1]){for (let k = 0; k < 9; k++){const a = k / 9 * 6.283; g.stroke([q * .165, r + .04 + Math.sin(a) * r * .7, z + Math.cos(a) * r * .7], V.norm([0, Math.cos(a), -Math.sin(a)]), [q, 0, 0], r * .85, r * .27, pal(PAL.ink, .3), pal(PAL.roof, 1), {ob, me: .6, ro: .3});} g.stroke([q * .18, r + .04, z], [0, 1, 0], [q, 0, 0], r * .6, r * .24, pal(PAL.gold, .5), pal(PAL.gold, 1), {ob, me: .8, ro: .25, em: .15});}};
  {const ob = OB.TRAIN, o = {ob, ro: .3}, pl = PAL.red, RZ = p => [p[0], .3 + p[2], p[1]], DZ = d => [d[0], d[2], d[1]]; car(ob, .26, .32, .12, .58, pl, -.24); g.panel([-.2, .6, -.06], [.4, 0, 0], [0, 0, -.36], UP, 2, .16, .03, P('#0e2a66 #2a62b8 #7ab4e8'), {ob, line: .016, tone: () => .5});
    g.lathe([[.12, -.12], [.125, .28], [.1, .3], [.001, .305]], 16, pal(pl, .4), o, RZ, DZ); for (let i = 0; i < 80; i++){const a = i * 2.4, z = rr(-.1, .28); g.stroke([Math.sin(a) * .128, .3 + Math.cos(a) * .128, z], V.norm([Math.cos(a), -Math.sin(a), .1]), [Math.sin(a), Math.cos(a), 0], .11, .024, jig(pal(pl, .4 + .3 * Math.cos(a))), jig(pal(pl, .7 + .3 * Math.cos(a))), {...o, em: .05, me: .35});}
    for (const z of [0, .2])for (let i = 0; i < 14; i++){const a = i / 14 * 6.283; g.stroke([Math.sin(a) * .135, .3 + Math.cos(a) * .135, z], [Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], .08, .016, pal(PAL.gold, .5), pal(PAL.gold, 1), {ob, me: .9, ro: .2, em: .15});}
    g.lathe([[.035, .38], [.04, .52], [.07, .58], [.05, .6]], 12, pal(PAL.ink, .8), o, p => V.add(p, [0, 0, .18])); for (let i = 0; i < 22; i++){const a = i * 2.4; g.stroke([Math.sin(a) * .047, rr(.42, .57), .18 + Math.cos(a) * .047], UP, [Math.sin(a), 0, Math.cos(a)], .1, .018, pal(PAL.ink, 1), pal(PAL.gold, .4), {ob, me: .7, ro: .3});}
    for (let i = 0; i < 4; i++)g.stroke([0, .3, .315 + i * .004], [Math.cos(i), Math.sin(i), 0], FZ, .13 - i * .02, .045, pal(PAL.gold, .6), pal(PAL.gold, 1), {ob, em: 9}); g.box(-.15, .15, .1, .17, -.36, .32, pal(PAL.ink, .8), o); wheels(ob, [-.24, .02, .22], .085); for (const q of [-1, 1])for (let i = 0; i < 2; i++)g.stroke([q * .172, .46, -.24], UP, [q, 0, 0], .15, .055, pal(PAL.gold, .6), pal(PAL.gold, 1), {ob, em: 5, bend: 0});}
  [P('#0a3f2c #1c8a50 #74c45a #d0e890'), P('#0a1f66 #1f55c0 #58a0e8 #b8dcff')].forEach((pl, i) => {const ob = OB.TRAIN + 1 + i; car(ob, .5, .32, .13, .34, pl); wheels(ob, [-.16, .16], .075); const gp = i ? [[-.06, .1, .2, PAL.red], [.05, -.12, .17, PAL.gold]] : [[0, .1, .2, PAL.gold], [.02, -.13, .2, cols[3]]]; for (const [x, z, s, q] of gp){car(ob, s, s, .34, .34 + s, q, z); for (let k = 0; k < 4; k++)g.stroke([rr(-.02, .02), .36 + s, z + rr(-.06, .06)], k % 2 ? [1, 0, 0] : FZ, UP, s * .9, .022, pal(PAL.cream, .6), pal(PAL.cream, 1), {ob, em: .1});}});

  // --- candy canes along the path ---
  const cane = (x, z, h, f) => {const y = groundY(x, z) - .03, N = 26, pt = t => t < .7 ? [x, y + h * t / .7 * .78, z] : (a => [x + f * (.1 - Math.cos(a) * .1) * h * 1.15, y + h * .78 + Math.sin(a) * .13 * h, z])((t - .7) / .3 * Math.PI); for (let i = 0; i < N; i++){const a = pt(i / N), b = pt((i + 1) / N), d = V.norm(V.sub(b, a)), red = i % 4 < 2; for (let k = 0; k < 5; k++){const q = k / 5 * 6.283, e1 = V.norm(V.cross(d, [0, .01, 1])), e2 = V.cross(d, e1), n = V.add(V.mul(e1, Math.cos(q)), V.mul(e2, Math.sin(q))); g.stroke(V.add(a, V.mul(n, .034)), V.norm(V.add(V.cross(d, n), V.mul(d, .7))), n, .075, .021, ...(red ? [pal(PAL.red, .5), pal(PAL.red, .9)] : [pal(PAL.cream, .6), pal(PAL.cream, 1)]), {ro: .22, em: .08, bend: 0});}}};
  cane(mix(1.42, 2.55, wide), 3.35, .95, -1); cane(mix(1.62, 2.8, wide), 3.45, .75, 1); cane(-2.35 - wide * 2.4, 1.2, .9, 1); if (wide > .4){cane(5.2, 2.2, 1, 1); cane(-6, 2.8, 1, 1);}
  S.strokes = new Float32Array(g.s); S.verts = new Float32Array(g.v); S.index = new Uint32Array(g.ix); S.ns = g.s.length / 24;
  return S;
}

// ---------- brush maps: height -> normal map, roughness map, coverage; eight different brushes ----------
function brushMaps(){
  const W = 512, H = 512, RH = 64, R = rng(77), h = new Float32Array(W * H), cov = new Float32Array(W * H), stk = new Float32Array(W * H), nrm = new Uint8Array(W * H * 4), hgt = new Uint8Array(W * H * 4);
  for (let b = 0; b < 8; b++){const s = R() * 99, dry = b % 4 === 3 ? .55 : b % 4 === 1 ? .8 : .97;
    for (let y = 0; y < RH; y++)for (let x = 0; x < W; x++){const u = (x + .5) / W, v = (y + .5) / RH * 2 - 1, i = (b * RH + y) * W + x, vv = v / .9 + .1 * (vnoise(u * 4 + s, 3) - .5);
      const br = .5 * vnoise(u * 3 + s, v * 11 + s) + .32 * vnoise(u * 5 + s * 2, v * 24) + .18 * vnoise(u * 22, v * 30 + s), a = Math.abs(vv), edge = .93 - .16 * vnoise(u * 7 + s, v > 0 ? 9 : 5);
      const st = .035 + .1 * vnoise(v * 5 + s, 2) + .05 * a * a, en = 1 - .05 - .2 * vnoise(v * 9 + s, 7) - .08 * a * a; let c = Math.min((edge - a) * 9, (u - st) * 26, (en - u) * 26) + .5; if (u > dry * .62)c = Math.min(c, (br - .3 - (u - dry * .62) * .32) * 9 + .5 + (dry > .9 ? 3 : 0));
      cov[i] = clamp(c); stk[i] = clamp(.5 + (vnoise(u * 2 + s, v * 7 + s * 3) - .5) * 1.7); h[i] = clamp(br * .8 + .42 * sst(.55, .84, a) * (1 - u * .5) + .3 * sst(.72, .93, u) * (1 - a) + .1 - .5 * (1 - sst(0, .1, u)) * .3) * clamp(c * 1.2);}}
  const at = (x, y) => h[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
  for (let y = 0; y < H; y++)for (let x = 0; x < W; x++){const i = y * W + x, dx = (at(x + 2, y) - at(x - 2, y)) * .7, dy = (at(x, y + 1) - at(x, y - 1)) * 1.9, l = 1 / Math.hypot(dx, dy, 1);
    nrm[i * 4] = 127.5 - dx * l * 127; nrm[i * 4 + 1] = 127.5 - dy * l * 127; nrm[i * 4 + 2] = 255 * clamp(.85 - .6 * h[i] + .25 * stk[i]); nrm[i * 4 + 3] = 255 * cov[i]; hgt[i * 4] = 255 * h[i]; hgt[i * 4 + 1] = 255 * stk[i]; hgt[i * 4 + 3] = 255;}
  return {W, H, nrm, hgt};
}
