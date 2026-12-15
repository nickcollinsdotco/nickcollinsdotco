// First-screen background effect: BG 04 redrawn as ascii characters inside a soft lens that follows the cursor,
// over a grid of blocks that slide with the cursor (with a colour split and grain while they move) and settle back.
// Click/tap sends a ring of ascii out from the pointer. An optional dot grid can sit on top.
// The ascii lens, the block split, grain and load scramble are adapted from Canvas UI "Asciify" and "Displacement"
// (canvasui.dev, © 2026 David Haz, MIT + Commons Clause: assets/vendor/canvas-ui/LICENSE.md); the blocks and dots
// come from reactbits.dev "Grid distortion" and "Dot grid" ideas, own code.
// One WebGL2 canvas inside .bg, under its shading. No WebGL2 or no GPU: the plain CSS background stays.
// Settings are S below; open the page with ?tune for the DialKit panel (assets/tune.js), then Copy to paste back here.
(() => {
const S = {
  ascii: {
    on: true,
    radius: .22,      // lens radius (share of the screen height)
    softness: 1,      // lens edge feather (share of the radius)
    scale: 2,         // CSS px per glyph pixel; characters are 5×5 glyph pixels
    spacing: 1,       // empty glyph pixels round each character
    charset: "ascii",
    contrast: 1.35,
    brightness: .52,
    invert: 0,
    strength: .98,    // share of cells drawn as characters inside the lens
    base: 0,          // share of cells drawn as characters across the whole screen
    paper: .65,       // how much the paper colour fills between characters
    paperColor: "#000000", // any CSS colour; also what counts as "empty" (glyph density = distance from it)
    follow: 8,        // how fast the lens follows the cursor
    aberration: 1,    // colour fringe toward the lens edge
  },
  blocks: {
    on: true,         // blocks slide with the cursor
    grid: 16,         // blocks per side
    shift: .035,      // how far a block can slide (share of the screen)
    radius: .16,      // cursor reach (share of the screen)
    force: 2,         // how hard the cursor drags blocks
    relax: .93,       // per-frame settle (higher = slower)
    threshold: 0,     // cursor speed (px/s) before blocks react; 0 = any movement
    split: 1.5,       // colour split inside moving blocks
    grain: .1,        // film grain over moving blocks
    grainSize: 1,
    grainSpeed: 1,
    scramble: .6,     // blocks start scattered and settle when the effect fades in
  },
  dots: {
    on: false,
    gap: 24,          // px between dots
    size: 1,          // dot radius, px
    base: .2,         // dot opacity at rest
    peak: .7,         // dot opacity at the cursor
    pushRadius: 150,  // px
    push: 18,         // px a dot moves away (max: the gap)
    lag: .2,          // how fast the push follows the cursor
    wave: 0,          // slow ripple of dot brightness from the centre
  },
  ripple: true,       // click/tap sends a ring through the ascii and dots
  ghost: true,        // slow wandering cursor when idle (phones, still mouse)
  ghostSpeed: .5,
};
const SCHEMA = {
  ascii: { radius:[.05, .8, .01], softness:[0, 1, .01], scale:[1, 6, .25], spacing:[0, 3, 1], charset:["ascii", "blocks", "binary"],
    contrast:[0, 3, .05], brightness:[-1, 1, .01], invert:[0, 1, .01], strength:[0, 1, .01], base:[0, 1, .01],
    paper:[0, 1, .01], follow:[.5, 12, .1], aberration:[0, 1, .01] },
  blocks: { grid:[4, 40, 1], shift:[0, .2, .005], radius:[.02, .5, .01], force:[0, 10, .1], relax:[.8, .99, .005],
    threshold:[0, 3000, 50], split:[0, 3, .05], grain:[0, 1, .01], grainSize:[.5, 4, .1], grainSpeed:[0, 4, .1], scramble:[0, 1, .05] },
  dots: { gap:[10, 60, 1], size:[.5, 4, .1], base:[0, 1, .01], peak:[0, 1, .01], pushRadius:[20, 400, 5], push:[0, 60, 1],
    lag:[.02, 1, .01], wave:[0, 1, .01] },
  ghostSpeed:[0, 3, .05],
};
// 5×5 glyph bitmaps, dark to bright (bit (4 - x) + 5y, y from the bottom row).
const CHARSETS = {
  ascii: [0, 128, 131200, 14336, 459200, 469440, 4357252, 18157905, 11512810, 15724526],
  blocks: [0, 328000, 22041621, 22369621, 11512810, 33554431],
  binary: [0, 4591758, 15324974],
};

const base = document.currentScript.src.replace(/[^/]*$/, "");
if (new URLSearchParams(location.search).has("tune")) {
  const go = () => tune(S, SCHEMA, { title:"Orbital hero" });
  if (window.tune) go();
  else { let s = document.querySelector("script[data-tune]");
    if (!s) { s = document.createElement("script"); s.src = base + "tune.js"; s.dataset.tune = ""; document.head.append(s); }
    s.addEventListener("load", go); }
}

const stage = document.querySelector(".stage"), bg = stage && stage.querySelector(".bg");
if (!bg || !window.WebGL2RenderingContext) return;
const cv = document.createElement("canvas"); let gl;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, mob = matchMedia("(max-width:700px)").matches;
const POS = mob ? [.1, .5] : [.1, .65]; // background-position, as in the CSS

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D T, D;
uniform vec2 R, I, POS, M, CK, LENS;
uniform float t, dpr, ckT, shift, split, grain, grainPx, tick;
uniform float aOn, aR, aSoft, gPx, aPad, aStr, aBase, aAct, contrast, bright, invert, paper, paperLum, aAb;
uniform vec3 paperCol;
uniform uint G[16];
uniform int GN;
uniform float dots, gap, size, base, peak, pushR, push, wave;
out vec4 o;
float px2tx;                                                            // image texels per device px
vec2 imgUV(vec2 p) { float s = max(R.x / I.x, R.y / I.y); vec2 S = I * s; return (p - (R - S) * POS) / S; }
vec2 offAt(vec2 p) { return (texture(D, p / R).rg - .5) * 2. * R * shift; } // how far the block at p has slid
float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 img(vec2 p, float lod) { return textureLod(T, imgUV(p), lod).rgb; }
// Content at p after its block slid by off, with red and blue pulled apart along the slide (and by fr).
vec3 slid(vec2 p, vec2 off, float lod, vec2 fr) {
  float ab = split * .08;
  return vec3(img(p - off * (1. + ab) + fr, lod).r, img(p - off, lod).g, img(p - off * (1. - ab) - fr, lod).b);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);                 // device px, top-left origin
  px2tx = 1. / max(R.x / I.x, R.y / I.y);
  vec2 off = offAt(p), q = p - off;
  vec3 col = slid(p, off, max(0., log2(px2tx)), vec2(0.));
  float gate = smoothstep(1.5, 18., length(off) / dpr);
  col += (hash(floor(gl_FragCoord.xy / grainPx) + tick * vec2(.37, .113)) - .5) * .3 * grain * gate;

  float ring = ckT < 1. ? 1. - ckT : 0.;                                // click ring strength
  if (aOn > .5) {
    float cpx = (5. + 2. * aPad) * gPx;
    vec2 cell = floor(p / cpx), cc = (cell + .5) * cpx;
    float dist = length(cc - LENS) / R.y, rad = max(aR * aAct, 1e-4);
    float lens = (1. - smoothstep(rad * (1. - aSoft), rad, dist)) * aAct;
    float rk = ring * max(0., 1. - abs(length(cc - CK) - ckT * 900. * dpr) / (70. * dpr));
    float mask = clamp(max(max(lens, rk), aBase), 0., 1.) * aStr;
    if (mask > .003 && hash(cell + 17.) < mask) {
      vec2 fr = normalize(cc - LENS + 1e-5) * aAb * .005 * R.y * smoothstep(aR * .15, aR, dist) * aAct;
      vec3 c = slid(cc, offAt(cc), max(0., log2(cpx * px2tx) - 1.), fr); // cell average, via the mipmaps
      float lum = dot(c, vec3(.299, .587, .114)), amt = abs(lum - paperLum);
      amt = clamp((amt - .5) * contrast + .5 + bright, 0., 1.);
      amt = mix(amt, 1. - amt, invert);
      int gi = min(int(amt * float(GN)), GN - 1);
      ivec2 lc = ivec2(floor((p - cell * cpx) / gPx)) - int(aPad);
      float on = 0.;
      if (lc.x >= 0 && lc.x <= 4 && lc.y >= 0 && lc.y <= 4) on = float((G[gi] >> uint((4 - lc.x) + 5 * (4 - lc.y))) & 1u);
      vec3 ink = clamp(paperCol + (c - paperCol) / max(abs(lum - paperLum), .2), 0., 1.);
      col = mix(mix(col, paperCol, paper), ink, on);
    }
  }

  if (dots > .5) {
    float g = gap * dpr, a = 0.; vec2 cell = floor(q / g);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = (cell + vec2(i, j) + .5) * g, d = c - M; float dl = length(d) + .001;
      float near = pow(max(0., 1. - dl / (pushR * dpr)), 2.);
      vec2 pos = c + d / dl * near * min(push * dpr, g * .9);
      float k = 0.;
      if (ckT < 1.) { vec2 e = c - CK; float el = length(e) + .001;
        k = max(0., 1. - abs(el - ckT * 900. * dpr) / (40. * dpr)) * ring;
        pos += e / el * k * min(14. * dpr, g * .5); }
      float amb = .5 + .5 * sin(length(c - R * vec2(.5, .55)) / dpr / 60. - t * 1.1);
      float lvl = clamp(near + k + amb * wave, 0., 1.), r = (size + lvl * 1.2) * dpr;
      a = max(a, mix(base, peak, lvl) * (1. - smoothstep(r - .5, r + .8, length(q - pos))));
    }
    col = mix(col, vec3(1.), a);
  }
  o = vec4(clamp(col, 0., 1.), 1.);
}`;
let pr;
function compile() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw "shader";
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
const L = {}, u = n => L[n] || (L[n] = gl.getUniformLocation(pr, n));
const set = (n, ...v) => gl["uniform" + v.length + "f"](u(n), ...v);
function texture(unit, name, filter) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter[0]], [gl.TEXTURE_MAG_FILTER, filter[1]], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(u(name), unit);
}
const swatch = document.createElement("canvas").getContext("2d", { willReadFrequently:true }), rgbs = {};
const rgb = css => rgbs[css] || (rgbs[css] = (() => { // any CSS colour (hex, oklch…) to 0–1 sRGB
  swatch.clearRect(0, 0, 1, 1); swatch.fillStyle = "#000"; swatch.fillStyle = css; swatch.fillRect(0, 0, 1, 1);
  return [...swatch.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(v => v / 255); })());

// Pointer, with a slow ghost when idle.
const P = { x:0, y:0, vx:0, vy:0, last:-1e9, live:false, click:null }, G = {}, Ms = { x:-1e4, y:-1e4 };
const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener("pointermove", e => {
  const [x, y] = local(e);
  if (P.live) { P.vx += x - P.x; P.vy += y - P.y; }
  Object.assign(P, { x, y, live:true, last:performance.now() });
});
stage.addEventListener("pointerleave", () => P.live = false);
stage.addEventListener("pointerdown", e => { const [x, y] = local(e); P.click = { x, y, t:performance.now() }; });
function pointer(t, W, H) {
  if (P.live && t - P.last < 2500) { const p = { x:P.x, y:P.y, vx:P.vx, vy:P.vy }; P.vx = P.vy = 0; return p; }
  if (!S.ghost) { G.x = G.y = null; return { x:-1e4, y:-1e4, vx:0, vy:0, none:true }; }
  G.s = (G.s || 0) + (t - (G.t || t)) / 1000 * S.ghostSpeed; G.t = t;
  const x = W * (.5 + .34 * Math.sin(G.s * .37)), y = H * (.5 + .26 * Math.sin(G.s * .61 + 1));
  const p = { x, y, vx:G.x == null ? 0 : x - G.x, vy:G.y == null ? 0 : y - G.y, ghost:true }; G.x = x; G.y = y; return p;
}

// Block offsets, N×N, stored as bytes round 128 in a nearest-filtered texture.
let N = 0, V, data, scrambled = false;
function field() { N = S.blocks.grid; V = new Float32Array(N * N * 2); data = new Uint8Array(N * N * 4).fill(128);
  if (!scrambled && !reduce) for (let i = 0; i < V.length; i++) V[i] = (Math.random() * 2 - 1) * S.blocks.scramble;
  scrambled = true;
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); }

let W, H, dpr, vis = true, lastT = 0, speed = 0;
const lens = { x:0, y:0, act:0, placed:false }, glyphs = new Uint32Array(16);
function size() {
  W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.5);
  cv.width = W * dpr | 0; cv.height = H * dpr | 0; gl.viewport(0, 0, cv.width, cv.height);
  set("R", cv.width, cv.height); set("dpr", dpr);
}
function frame(t) {
  const A = S.ascii, B = S.blocks, D = S.dots, dt = Math.min(Math.max((t - (lastT || t)) / 1000, 1 / 240), .1); lastT = t;
  if (N !== B.grid) field();
  const p = pointer(t, W, H), rad = Math.max(W, H) * B.radius;
  // Speed gate (live cursor only): blocks ignore slow moves below the threshold.
  speed += (Math.hypot(p.vx, p.vy) / dt - speed) * Math.min(dt * 25, 1);
  const ramp = Math.min(Math.max((speed - B.threshold) / Math.max(B.threshold, 1), 0), 1);
  const gate = p.ghost || B.threshold <= 0 ? 1 : ramp * ramp * (3 - 2 * ramp);
  const k = (p.ghost ? .6 : 1) * (B.on ? B.force : 0) * gate;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const n = j * N + i, f = Math.max(0, 1 - Math.hypot((i + .5) / N * W - p.x, (j + .5) / N * H - p.y) / rad) ** 2;
    V[n * 2] = Math.max(-1, Math.min(1, (V[n * 2] + p.vx / W * f * k) * B.relax));
    V[n * 2 + 1] = Math.max(-1, Math.min(1, (V[n * 2 + 1] + p.vy / H * f * k) * B.relax));
    data[n * 4] = 128 + V[n * 2] * 127; data[n * 4 + 1] = 128 + V[n * 2 + 1] * 127;
  }
  gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, data);
  Ms.x = Ms.x < -1e3 ? p.x : Ms.x + (p.x - Ms.x) * D.lag; Ms.y = Ms.y < -1e3 ? p.y : Ms.y + (p.y - Ms.y) * D.lag;

  // Lens follows the pointer (or ghost) and fades out when there is neither.
  const ease = 1 - Math.exp(-dt * Math.max(A.follow, .5));
  if (!p.none) { if (!lens.placed) Object.assign(lens, { x:p.x, y:p.y, placed:true });
    lens.x += (p.x - lens.x) * ease; lens.y += (p.y - lens.y) * ease; }
  lens.act += ((p.none ? 0 : 1) - lens.act) * ease;
  const chars = CHARSETS[A.charset] || CHARSETS.ascii; glyphs.fill(0); glyphs.set(chars);
  const paper = rgb(A.paperColor);

  const ck = P.click, ckT = S.ripple && ck ? (t - ck.t) / 1400 : 2;
  set("t", t / 1000); set("M", Ms.x * dpr, Ms.y * dpr); set("CK", ck ? ck.x * dpr : 0, ck ? ck.y * dpr : 0); set("ckT", ckT);
  set("shift", B.shift); set("split", B.split); set("grain", B.grain);
  set("grainPx", Math.max(1, B.grainSize * dpr * 1.5)); set("tick", Math.floor(t / 1000 * B.grainSpeed * 18));
  set("aOn", A.on ? 1 : 0); set("aR", A.radius); set("aSoft", A.softness); set("gPx", Math.max(1, Math.round(A.scale * dpr)));
  set("aPad", Math.round(A.spacing)); set("aStr", A.strength); set("aBase", A.base); set("aAct", lens.act);
  set("LENS", lens.x * dpr, lens.y * dpr); set("contrast", A.contrast); set("bright", A.brightness); set("invert", A.invert);
  set("paper", A.paper); set("paperCol", ...paper); set("paperLum", .299 * paper[0] + .587 * paper[1] + .114 * paper[2]);
  set("aAb", A.aberration); gl.uniform1uiv(u("G"), glyphs); gl.uniform1i(u("GN"), chars.length);
  set("dots", D.on ? 1 : 0); set("gap", D.gap); set("size", D.size); set("base", D.base); set("peak", D.peak);
  set("pushR", D.pushRadius); set("push", D.push); set("wave", D.wave);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Start on the first mouse move, touch, scroll or key (or after 5s), so the page itself loads as before;
// then go in small steps so no single task blocks: decode, context, compile, resize off the main thread, upload, draw.
const later = v => new Promise(r => setTimeout(() => r(v), 30));
const EV = ["pointermove", "pointerdown", "wheel", "scroll", "keydown"];
let started = false;
function go() {
  if (started) return; started = true; EV.forEach(e => removeEventListener(e, go)); start();
}
EV.forEach(e => addEventListener(e, go, { passive:true }));
setTimeout(go, 5000);

function start() {
const img = new Image();
img.src = base + (mob ? "bg-portrait.webp" : "bg-2560.webp");
img.decode().then(later)
  .then(() => { gl = cv.getContext("webgl2", { antialias:false, alpha:false, failIfMajorPerformanceCaveat:true }); if (!gl) throw "no GPU"; })
  .then(later).then(compile).then(later)
  .then(() => window.createImageBitmap ? createImageBitmap(img, { resizeWidth:Math.min(img.naturalWidth, mob ? 900 : 1920), resizeQuality:"high" }) : img)
  .then(later).then(src => {
    texture(0, "T", [gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    texture(1, "D", [gl.NEAREST, gl.NEAREST]); field();
    set("I", src.width, src.height); set("POS", POS[0], POS[1]);
  }).then(later).then(() => {
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 1.2s";
    bg.prepend(cv); size(); addEventListener("resize", () => { size(); if (reduce) frame(performance.now()); });
    frame(performance.now()); requestAnimationFrame(() => cv.style.opacity = 1);
    if (reduce) return;
    new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(stage);
    requestAnimationFrame(function loop(t) { if (vis && !document.hidden) frame(t); else lastT = 0; requestAnimationFrame(loop); });
  }).catch(() => {});
}
})();
