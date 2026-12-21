// Apex Drift: an open-wheel drift racing game. Plain script, uses three.js r128 (global THREE).
(function () {
'use strict';
const $ = id => document.getElementById(id);
const loading = $('loading');
if (!window.THREE) { loading.textContent = 'The 3D engine could not load. Check your internet connection, then reload the page.'; return; }
const T3 = window.THREE;

// ---------- helpers ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (dt, k) => 1 - Math.exp(-k * dt);
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmtInt = n => Math.round(n).toLocaleString('en-US');
const pad2 = n => (n < 10 ? '0' : '') + n;
function fmtTime(s) { if (!isFinite(s) || s < 0) return '–'; const cs = Math.round(s * 100); return Math.floor(cs / 6000) + ':' + pad2(Math.floor(cs / 100) % 60) + '.' + pad2(cs % 100); }
const slug = s => (String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)) || 'driver';
function setText(el, s) { if (el._t !== s) { el._t = s; el.textContent = s; } }

// ---------- game data ----------
const TRACKS = [
  { id: 'harbour', name: 'Harbour Loop', note: 'Fast sweepers by the water', scale: 1.25, width: 17,
    pts: [[0, 0], [150, 0], [260, 40], [300, 140], [250, 230], [140, 230], [90, 170], [20, 200], [-90, 230], [-180, 170], [-200, 60], [-130, -20]],
    th: { sky: ['#2a79cf', '#d7ecf8'], fog: '#d7ecf8', fogNear: 260, fogFar: 1500, ground: '#5d9e3d', runoff: '#86b765', asphalt: '#3c4047',
      sun: '#fff3df', sunI: 1.05, sunDir: [60, 90, 40], hemi: ['#e6f4ff', '#4c7a31', 0.72], wall: ['#e8392b', '#ffffff'], wallInk: ['#ffffff', '#e8392b'],
      mount: '#86a6bd', smoke: '#eef0f2', scenery: 'harbour' } },
  { id: 'canyon', name: 'Canyon Hairpins', note: 'Tight switchbacks at sunset', scale: 1.15, width: 16,
    pts: [[0, 0], [120, -10], [200, 40], [190, 120], [120, 140], [90, 200], [150, 260], [240, 280], [260, 360], [180, 400], [60, 380], [-20, 320], [-40, 220], [-110, 170], [-170, 100], [-140, 20], [-70, -10]],
    th: { sky: ['#e2694a', '#ffd7a0'], fog: '#f3bd8d', fogNear: 220, fogFar: 1350, ground: '#cf9459', runoff: '#e0b07a', asphalt: '#46413e',
      sun: '#ffc48a', sunI: 1.15, sunDir: [-120, 70, -40], hemi: ['#ffe2c4', '#8a4b2a', 0.62], wall: ['#1d2a3a', '#ffffff'], wallInk: ['#ffffff', '#1d2a3a'],
      mount: '#b45b36', smoke: '#f4e6d8', scenery: 'canyon' } },
  { id: 'night', name: 'Night Circuit', note: 'Floodlit city street loop', scale: 1.2, width: 16,
    pts: [[0, 0], [200, 0], [300, 60], [310, 160], [230, 200], [150, 160], [80, 200], [60, 280], [-40, 300], [-140, 260], [-185, 185], [-165, 120], [-105, 95], [-95, 45], [-60, -2]],
    th: { sky: ['#050918', '#26305f'], fog: '#1a2046', fogNear: 160, fogFar: 1150, ground: '#1f2b23', runoff: '#30383a', asphalt: '#30333a',
      sun: '#a8b8ff', sunI: 0.5, sunDir: [40, 100, -30], hemi: ['#6070b0', '#14181c', 0.6], wall: ['#13b5c8', '#ffffff'], wallInk: ['#ffffff', '#0b6b78'],
      mount: '#1d2747', smoke: '#cfd6ea', scenery: 'night' } },
  { id: 'alpine', name: 'Alpine Pass', note: 'Snowy hairpins between pine forests', scale: 1.15, width: 16,
    pts: [[0, 0], [160, 0], [240, 50], [250, 140], [190, 190], [130, 160], [70, 190], [60, 270], [120, 330], [60, 390], [-60, 380], [-120, 300], [-110, 200], [-170, 130], [-150, 40], [-80, 0]],
    th: { sky: ['#5f9bd8', '#eaf3fb'], fog: '#e6eef6', fogNear: 240, fogFar: 1400, ground: '#e9eff4', runoff: '#c3ccd4', asphalt: '#3a3e45',
      sun: '#ffffff', sunI: 0.95, sunDir: [80, 70, 60], hemi: ['#eef6ff', '#9aa8b6', 0.72], wall: ['#2f6df0', '#ffffff'], wallInk: ['#ffffff', '#2f6df0'],
      mount: '#7d8b99', cap: '#f4f8fb', smoke: '#f4f7fa', dust: '#f2f6fa', scenery: 'alpine' } },
  { id: 'autumn', name: 'Autumn Woods', note: 'Flowing curves through golden trees', scale: 1.15, width: 17,
    pts: [[0, 0], [180, -20], [300, 30], [330, 130], [270, 200], [300, 290], [220, 350], [100, 320], [30, 250], [-60, 300], [-170, 260], [-210, 160], [-150, 80], [-180, 10], [-100, -30]],
    th: { sky: ['#6d8fc7', '#f6dcb0'], fog: '#efd6ae', fogNear: 230, fogFar: 1400, ground: '#7a8a3a', runoff: '#a59a5a', asphalt: '#3d3f44',
      sun: '#ffd9a0', sunI: 1.1, sunDir: [-90, 60, 70], hemi: ['#fff0d8', '#5a4a24', 0.68], wall: ['#ff7a1a', '#ffffff'], wallInk: ['#ffffff', '#c2560c'],
      mount: '#7d6a4a', smoke: '#f1ece4', dust: '#8a6a3a', scenery: 'autumn' } },
  { id: 'airfield', name: 'Airfield Sprint', note: 'Long straights past the hangars', scale: 1.2, width: 18,
    pts: [[0, 0], [260, 0], [380, 20], [420, 90], [380, 150], [260, 160], [200, 200], [140, 160], [0, 160], [-120, 150], [-170, 90], [-140, 20], [-70, 0]],
    th: { sky: ['#3b86d6', '#dcebf6'], fog: '#dcebf6', fogNear: 300, fogFar: 1700, ground: '#8ea35a', runoff: '#a9b27a', asphalt: '#43464c',
      sun: '#fff6e6', sunI: 1.1, sunDir: [50, 95, -60], hemi: ['#e8f3ff', '#5e6e3a', 0.72], wall: ['#ffc81a', '#14161a'], wallInk: ['#14161a', '#ffc81a'],
      mount: '#9fb1c2', smoke: '#eef0f2', dust: '#b39a6a', scenery: 'airfield' } }
];
const COLORS = [['Red', '#e63329'], ['Blue', '#2f6df0'], ['Yellow', '#ffc81a'], ['Green', '#1fa85a'], ['Purple', '#8b4cf0'], ['White', '#f0f0f0'], ['Orange', '#ff7a1a'], ['Teal', '#11b3ae']];
const RIVALS = ['Kito Rae', 'Mara Voss', 'Dex Holm', 'Juno Park', 'Sami Arden'];
const MODES = {
  drift: { name: 'Drift Attack', desc: '90 seconds. Chain slides for a big score.', start: 'Start drift run' },
  race: { name: 'Grand Prix', desc: '3 laps vs 5 rivals. Drifting charges boost.', start: 'Start race' }
};
const ASSIST = {
  easy: { accel: 16, top: 74, maxYaw: 2.75, grip: 8, driftGrip: 1.8, powerOS: 1.3, autoCS: 1.6, cap: 0.95, flick: 23, flickRate: 2.4, slipLoss: 4.5,
    hint: 'Easy keeps the car from spinning and helps you hold a slide.' },
  pro: { accel: 17, top: 76, maxYaw: 2.6, grip: 7, driftGrip: 1.35, powerOS: 2.7, autoCS: 0.4, cap: 1.3, flick: 27, flickRate: 1.5, slipLoss: 6,
    hint: 'Pro allows bigger angles and needs real counter-steer.' }
};
// Rival difficulty (Grand Prix only): pace is a share of each corner's top speed; catchup is how much rivals ease off when ahead of you.
const RIVAL_LV = {
  easy: { name: 'Easy', pace: 0.8, catchup: 0.08, hint: 'Rivals take it gently. Good for learning a track.' },
  medium: { name: 'Medium', pace: 0.89, catchup: 0.05, hint: 'A fair fight. You need clean laps to win.' },
  hard: { name: 'Hard', pace: 0.95, catchup: 0.025, hint: 'Rivals drive near the limit. Use your boost well.' }
};
const DRIFT_TIME = 90, LAPS = 3, STEP = 1 / 120;

// ---------- settings (remembered on this device, and across page updates) ----------
const S0 = { name: '', mode: 'drift', track: 'harbour', color: 0, assist: 'easy', rivals: 'medium', muted: false, cam: 0 };
function cleanSettings(s) {
  s = s && typeof s === 'object' ? s : {};
  return { name: typeof s.name === 'string' ? s.name.slice(0, 16) : '', mode: s.mode === 'race' ? 'race' : 'drift',
    track: TRACKS.some(t => t.id === s.track) ? s.track : 'harbour', color: clamp(s.color | 0, 0, COLORS.length - 1),
    assist: s.assist === 'pro' ? 'pro' : 'easy', rivals: RIVAL_LV[s.rivals] && Object.prototype.hasOwnProperty.call(RIVAL_LV, s.rivals) ? s.rivals : 'medium', muted: !!s.muted, cam: s.cam === 1 ? 1 : 0 };
}
let settings = Object.assign({}, S0);
try { settings = cleanSettings(JSON.parse(localStorage.getItem('apexdrift.settings') || 'null')); } catch (e) { /* storage unavailable */ }
function saveSettings() { try { localStorage.setItem('apexdrift.settings', JSON.stringify(settings)); } catch (e) { /* ignore */ } }

// ---------- renderer ----------
const canvas = $('gl');
let renderer;
// Phones and tablets get lighter graphics so the frame rate holds up.
const LOW_GFX = matchMedia('(pointer: coarse)').matches;
try { renderer = new T3.WebGLRenderer({ canvas, antialias: !LOW_GFX, powerPreference: 'high-performance' }); }
catch (e) { loading.textContent = 'This device could not start 3D graphics (WebGL is off or unsupported).'; return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW_GFX ? 1.25 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LOW_GFX ? T3.PCFShadowMap : T3.PCFSoftShadowMap;
const scene = new T3.Scene();
const camera = new T3.PerspectiveCamera(62, 1, 0.5, 4000);
const hemi = new T3.HemisphereLight(0xffffff, 0x444444, 0.6);
const sun = new T3.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.set(LOW_GFX ? 1024 : 2048, LOW_GFX ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 420 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
const carFill = new T3.PointLight(0xfff1d6, 0, 34, 1.6);
scene.add(hemi, sun, sun.target, carFill);
const sunDir = new T3.Vector3(60, 90, 40);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

function ctex(w, h, draw, keep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T3.CanvasTexture(c);
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = maxAniso;
  if (keep) t._keep = true;
  return t;
}
function tint(hex, f) { const c = new T3.Color(hex); if (f < 1) c.multiplyScalar(f); else c.lerp(new T3.Color(0xffffff), f - 1); return '#' + c.getHexString(); }
function speckle(g, w, h, base, n, cols, size, seed) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed || 7);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(r() * w, r() * h, size, size); }
}
// shared textures
const noiseTex = ctex(256, 256, (g, w, h) => speckle(g, w, h, '#d8d8d8', 9000, ['#c4c4c4', '#ececec', '#b8b8b8', '#e2e2e2'], 3, 3), true);
const kerbTex = ctex(16, 64, (g, w, h) => { g.fillStyle = '#e23a2e'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f4f4f4'; g.fillRect(0, h / 2, w, h / 2); }, true);
const checkerTex = ctex(128, 32, (g, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 8, y * 8, 8, 8); } }, true);
const crowdTex = ctex(256, 64, (g, w, h) => speckle(g, w, h, '#2a2d33', 2600, ['#e8392b', '#ffffff', '#ffc81a', '#2f6df0', '#11b3ae', '#ff7a1a', '#f2c7a5', '#7a4a2a'], 4, 11), true);
const windowTex = ctex(64, 128, (g, w, h) => { g.fillStyle = '#0c1024'; g.fillRect(0, 0, w, h); const r = rng(5); for (let y = 2; y < h; y += 8) for (let x = 2; x < w; x += 8) { const v = r(); if (v > 0.55) { g.fillStyle = v > 0.9 ? '#9fd8ff' : v > 0.75 ? '#ffe7a8' : '#f7c56a'; g.fillRect(x, y, 4, 5); } } }, true);
function asphaltTex(base) {
  return ctex(256, 256, (g, w, h) => {
    speckle(g, w, h, base, 14000, [tint(base, 0.9), tint(base, 1.05), tint(base, 0.94), tint(base, 1.03)], 1.5, 9);
    g.fillStyle = '#f2f2f2'; g.fillRect(w * 0.012, 0, w * 0.022, h); g.fillRect(w * 0.966, 0, w * 0.022, h);
  });
}
function wallTex(a, b, ia, ib) {
  return ctex(1024, 96, (g, w, h) => {
    const words = ['APEX', 'DRIFT', 'SLIDE', 'SMOKE'];
    g.font = 'italic 800 64px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 4, 0, w / 4, h); g.fillStyle = i % 2 ? ib : ia; g.fillText(words[i], i * w / 4 + w / 8, h / 2 + 4); }
  });
}
function skyTex(top, hor) {
  const t = ctex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.58, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; return t;
}

// ---------- track data ----------
function buildTrackData(def) {
  const sc = def.scale;
  const curve = new T3.CatmullRomCurve3(def.pts.map(p => new T3.Vector3(p[0] * sc, 0, p[1] * sc)), true, 'centripetal');
  const len = curve.getLength();
  const N = Math.round(len / 2);
  const pts = curve.getSpacedPoints(N); pts.length = N;
  const ds = len / N;
  const S = new Array(N);
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    S[i] = { x: pts[i].x, z: pts[i].z, tx, tz, nx: -tz, nz: tx, ang: Math.atan2(tx, tz), k0: 0, k: 0 };
  }
  for (let i = 0; i < N; i++) S[i].k0 = wrapA(S[(i + 1) % N].ang - S[(i - 1 + N) % N].ang) / (2 * ds);
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -6; j <= 6; j++) s += S[(i + j + N) % N].k0; S[i].k = s / 13; }
  const half = def.width / 2, wallD = half + 6.5;
  const vmax = new Float32Array(N);
  for (let i = 0; i < N; i++) vmax[i] = Math.min(76, Math.sqrt(25 / Math.max(Math.abs(S[i].k), 1e-4)));
  for (let pass = 0; pass < 3; pass++) for (let i = N - 1; i >= 0; i--) { const nv = vmax[(i + 1) % N]; vmax[i] = Math.min(vmax[i], Math.sqrt(nv * nv + 2 * 19 * ds)); }
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const s of S) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z); }
  return { def, th: def.th, N, ds, len, S, half, wallD, vmax, minX, maxX, minZ, maxZ, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2 };
}
const TD = {};
TRACKS.forEach(t => { TD[t.id] = buildTrackData(t); });

function distTrack(T, x, z, skipFrom, skipTo) {
  let best = 1e12; const S = T.S;
  for (let i = 0; i < T.N; i += 2) {
    if (skipFrom !== undefined) { const di = Math.min(Math.abs(i - skipFrom), T.N - Math.abs(i - skipFrom)); if (di < skipTo) continue; }
    const dx = x - S[i].x, dz = z - S[i].z; const d = dx * dx + dz * dz; if (d < best) best = d;
  }
  return Math.sqrt(best);
}

// ---------- track scene ----------
let trackGroup = null;
const gantryLights = [];
function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map && !m.map._keep) m.map.dispose(); m.dispose(); }); }
  });
}
function ribbonGeo(T, a, b, y, vScale, mask) {
  const { S, N, ds } = T, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = S[i % N], v = i * ds / vScale;
    pos.push(s.x + s.nx * a, y, s.z + s.nz * a, s.x + s.nx * b, y, s.z + s.nz * b);
    uv.push(0, v, 1, v);
  }
  for (let i = 0; i < N; i++) { if (mask && !mask(i)) continue; const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function wallGeo(T, c, h, uScale, flip) {
  const { S, N, ds } = T, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = S[i % N], x = s.x + s.nx * c, z = s.z + s.nz * c, u = (flip ? -1 : 1) * i * ds / uScale;
    pos.push(x, 0, z, x, h, z); uv.push(u, 0, u, 1);
  }
  for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const std = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));

function buildTrackScene(T) {
  if (trackGroup) { scene.remove(trackGroup); disposeGroup(trackGroup); }
  const G0 = new T3.Group(); trackGroup = G0; scene.add(G0);
  const th = T.th, r = rng(T.def.id.length * 97 + 13);
  const night = th.scenery === 'night';
  if (scene.background && scene.background.dispose) scene.background.dispose();
  scene.background = skyTex(th.sky[0], th.sky[1]);
  scene.fog = new T3.Fog(th.fog, th.fogNear, th.fogFar);
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2];
  sun.color.set(th.sun); sun.intensity = th.sunI; sunDir.set(th.sunDir[0], th.sunDir[1], th.sunDir[2]).normalize().multiplyScalar(160);
  carFill.intensity = night ? 1.1 : 0;
  smokeColor.set(th.smoke || '#eeeeee'); dustColor.set(th.dust || '#a08060');

  // ground
  const gTex = noiseTex.clone(); gTex.needsUpdate = true; gTex.repeat.set(500, 500); gTex._keep = false;
  const ground = new T3.Mesh(new T3.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), std({ color: th.ground, map: gTex }));
  ground.position.set(T.cx, 0, T.cz); ground.receiveShadow = true; G0.add(ground);

  // runoff, road, kerbs, walls
  const rTex = noiseTex.clone(); rTex.needsUpdate = true; rTex.repeat.set(1, 1); rTex._keep = false;
  const runoffMat = std({ color: th.runoff, map: rTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: T3.DoubleSide });
  [[T.half + 1.2, T.wallD + 0.6], [-T.wallD - 0.6, -T.half - 1.2]].forEach(([a, b]) => {
    const m = new T3.Mesh(ribbonGeo(T, a, b, 0.03, 8), runoffMat); m.receiveShadow = true; G0.add(m);
  });
  const road = new T3.Mesh(ribbonGeo(T, -T.half, T.half, 0.05, 16), std({ map: asphaltTex(th.asphalt), roughness: 0.92, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  road.receiveShadow = true; G0.add(road);
  const kf = new Uint8Array(T.N);
  for (let i = 0; i < T.N; i++) if (Math.abs(T.S[i].k) > 0.0075) for (let j = -5; j <= 5; j++) kf[(i + j + T.N) % T.N] = 1;
  const kerbMat = std({ map: kerbTex, roughness: 0.7, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  [[T.half - 0.15, T.half + 1.3], [-T.half - 1.3, -T.half + 0.15]].forEach(([a, b]) => {
    const m = new T3.Mesh(ribbonGeo(T, a, b, 0.07, 4, i => kf[i]), kerbMat); m.receiveShadow = true; G0.add(m);
  });
  const wt = wallTex(th.wall[0], th.wall[1], th.wallInk[0], th.wallInk[1]);
  const wMatR = std({ map: wt, roughness: 0.6, side: T3.DoubleSide });
  const wt2 = wt.clone(); wt2.needsUpdate = true;
  const wMatL = std({ map: wt2, roughness: 0.6, side: T3.DoubleSide });
  G0.add(new T3.Mesh(wallGeo(T, T.wallD, 1.25, 30, true), wMatR));
  G0.add(new T3.Mesh(wallGeo(T, -T.wallD, 1.25, 30, false), wMatL));

  // start line, grid marks, gantry
  const s0 = T.S[0];
  const line = new T3.Mesh(new T3.PlaneGeometry(T.half * 2, 2).rotateX(-Math.PI / 2), new T3.MeshStandardMaterial({ map: checkerTex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  line.position.set(s0.x, 0.06, s0.z); line.rotation.y = s0.ang; G0.add(line);
  const markMat = new T3.MeshBasicMaterial({ color: 0xf2f2f2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const markGeo = new T3.PlaneGeometry(2.4, 0.3).rotateX(-Math.PI / 2);
  for (let slot = 0; slot < 6; slot++) {
    const g = gridSlot(T, slot), s = T.S[g.idx];
    const m = new T3.Mesh(markGeo, markMat);
    m.position.set(s.x + s.nx * g.lat + s.tx * 2.9, 0.065, s.z + s.nz * g.lat + s.tz * 2.9); m.rotation.y = s.ang; G0.add(m);
  }
  const gantry = new T3.Group(); gantry.position.set(s0.x, 0, s0.z); gantry.rotation.y = s0.ang;
  const metal = std({ color: '#2b2f36', roughness: 0.5, metalness: 0.4 });
  const postGeo = new T3.BoxGeometry(0.8, 7.6, 0.8);
  [-1, 1].forEach(sd => { const p = new T3.Mesh(postGeo, metal); p.position.set(sd * (T.half + 2.2), 3.8, 0); p.castShadow = true; gantry.add(p); });
  const beam = new T3.Mesh(new T3.BoxGeometry(T.half * 2 + 5.2, 1.4, 0.8), metal); beam.position.y = 7; gantry.add(beam);
  const ban = new T3.Mesh(new T3.PlaneGeometry(T.half * 2 + 5, 0.7), new T3.MeshBasicMaterial({ map: checkerTex }));
  ban.position.set(0, 7.25, 0.41); gantry.add(ban);
  gantryLights.length = 0;
  for (let j = 0; j < 5; j++) {
    const lm = new T3.MeshBasicMaterial({ color: 0x3a1010 });
    const l = new T3.Mesh(new T3.CircleGeometry(0.36, 20), lm); l.rotation.y = Math.PI; l.position.set((j - 2) * 1.05, 6.85, -0.42);
    gantry.add(l); gantryLights.push(lm);
  }
  G0.add(gantry);

  // grandstands near the start
  [-30, 34].forEach(off => {
    const i = (off + T.N) % T.N, s = T.S[i];
    for (const side of [1, -1]) {
      const cx = s.x + s.nx * side * (T.wallD + 12), cz = s.z + s.nz * side * (T.wallD + 12);
      if (distTrack(T, cx, cz, i, 45) < T.wallD + 22) continue;
      if (th.scenery === 'harbour' && side * s.nz < 0 && cz < T.minZ - 20) continue;
      const st = makeStand(th, 36); st.position.set(s.x + s.nx * side * (T.wallD + 3), 0, s.z + s.nz * side * (T.wallD + 3));
      st.rotation.y = s.ang + (side > 0 ? 0 : Math.PI); G0.add(st); break;
    }
  });

  // scenery
  const spanX = T.maxX - T.minX + 700, spanZ = T.maxZ - T.minZ + 700;
  const M4 = new T3.Matrix4(), Q = new T3.Quaternion(), V = new T3.Vector3(), SC = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0), COL = new T3.Color();
  const waterZ = T.minZ - 70, runZ = T.minZ - 120;
  function scatter(count, minClear, fn) {
    let n = 0, tries = 0;
    while (n < count && tries < count * 25) {
      tries++;
      const x = T.cx + (r() - 0.5) * spanX, z = T.cz + (r() - 0.5) * spanZ;
      if (th.scenery === 'harbour' && z < waterZ + 25) continue;
      if (th.scenery === 'airfield' && Math.abs(z - runZ) < 60) continue;
      if (distTrack(T, x, z) < T.wallD + minClear) continue;
      fn(n, x, z); n++;
    }
    return n;
  }
  if (th.scenery === 'harbour') {
    const crownGeo = new T3.ConeGeometry(3.2, 8.5, 7); crownGeo.translate(0, 7.2, 0);
    const trunkGeo = new T3.CylinderGeometry(0.35, 0.5, 3.2, 6); trunkGeo.translate(0, 1.6, 0);
    const NT = 320;
    const crowns = new T3.InstancedMesh(crownGeo, std({ flatShading: true }), NT);
    const trunks = new T3.InstancedMesh(trunkGeo, std({ color: '#6b4a2f' }), NT);
    const greens = ['#2f6b2a', '#3d7f2f', '#285c2a', '#4a8a36'];
    const n = scatter(NT, 9, (k, x, z) => {
      const s = 0.8 + r() * 0.8; Q.setFromAxisAngle(UP, r() * TAU); M4.compose(V.set(x, 0, z), Q, SC.set(s, s * (0.85 + r() * 0.4), s));
      crowns.setMatrixAt(k, M4); trunks.setMatrixAt(k, M4); crowns.setColorAt(k, COL.set(greens[(r() * 4) | 0]));
    });
    crowns.count = trunks.count = n; crowns.castShadow = true; G0.add(crowns, trunks);
    const water = new T3.Mesh(new T3.PlaneGeometry(5000, 2400).rotateX(-Math.PI / 2), std({ color: '#2272ad', roughness: 0.18, metalness: 0.15 }));
    water.position.set(T.cx, 0.12, waterZ - 1200); G0.add(water);
    const hullM = std({ color: '#f4f4f4', roughness: 0.5 }), sailM = std({ color: '#ffffff', side: T3.DoubleSide, roughness: 0.6 }), hullD = std({ color: '#1d2a3a' });
    for (let b = 0; b < 9; b++) {
      const boat = new T3.Group(); const L = 8 + r() * 10;
      const hull = new T3.Mesh(new T3.BoxGeometry(L * 0.32, 1.4, L), b % 3 ? hullM : hullD); hull.position.y = 0.6; boat.add(hull);
      const mast = new T3.Mesh(new T3.CylinderGeometry(0.12, 0.12, L * 1.2, 5), hullD); mast.position.y = L * 0.6; boat.add(mast);
      const sail = new T3.Mesh(new T3.ConeGeometry(L * 0.32, L * 1.05, 3, 1, true), sailM); sail.scale.z = 0.15; sail.position.set(0, L * 0.62, -L * 0.18); boat.add(sail);
      boat.position.set(T.cx + (r() - 0.5) * 900, 0, waterZ - 60 - r() * 500); boat.rotation.y = r() * TAU; G0.add(boat);
    }
  }
  if (th.scenery === 'canyon') {
    const rocks = new T3.InstancedMesh(new T3.DodecahedronGeometry(1, 0), std({ flatShading: true }), 220);
    const browns = ['#a14f2c', '#b8673a', '#8c4426', '#c9814c'];
    const n = scatter(220, 6, (k, x, z) => {
      Q.setFromEuler(new T3.Euler(r() * 0.4, r() * TAU, r() * 0.4)); const s = 2 + r() * 6;
      M4.compose(V.set(x, s * 0.4, z), Q, SC.set(s, s * (1 + r() * 2.2), s)); rocks.setMatrixAt(k, M4); rocks.setColorAt(k, COL.set(browns[(r() * 4) | 0]));
    });
    rocks.count = n; rocks.castShadow = true; G0.add(rocks);
    const cactM = std({ color: '#3f7a3a', flatShading: true });
    const cacti = new T3.InstancedMesh(new T3.CylinderGeometry(0.5, 0.6, 1, 7).translate(0, 0.5, 0), cactM, 80);
    const nc = scatter(80, 5, (k, x, z) => { M4.compose(V.set(x, 0, z), Q.identity(), SC.set(1, 3 + r() * 4, 1)); cacti.setMatrixAt(k, M4); });
    cacti.count = nc; G0.add(cacti);
    const mesaM = std({ color: '#b45b36', flatShading: true });
    for (let m = 0; m < 16; m++) {
      const a = (m / 16) * TAU + r() * 0.3, d = 520 + r() * 300, rad = 40 + r() * 60, h = 50 + r() * 110;
      const mesa = new T3.Mesh(new T3.CylinderGeometry(rad * 0.75, rad, h, 7), mesaM); mesa.position.set(T.cx + Math.cos(a) * d, h / 2, T.cz + Math.sin(a) * d); G0.add(mesa);
    }
  }
  function trees(NT, minClear, crownGeo, trunkGeo, cols, trunkCol) {
    const crowns = new T3.InstancedMesh(crownGeo, std({ flatShading: true }), NT);
    const trunks = new T3.InstancedMesh(trunkGeo, std({ color: trunkCol }), NT);
    const n = scatter(NT, minClear, (k, x, z) => {
      const s = 0.8 + r() * 0.8; Q.setFromAxisAngle(UP, r() * TAU); M4.compose(V.set(x, 0, z), Q, SC.set(s, s * (0.85 + r() * 0.4), s));
      crowns.setMatrixAt(k, M4); trunks.setMatrixAt(k, M4); crowns.setColorAt(k, COL.set(cols[(r() * cols.length) | 0]));
    });
    crowns.count = trunks.count = n; crowns.castShadow = true; G0.add(crowns, trunks);
  }
  if (th.scenery === 'alpine') {
    trees(LOW_GFX ? 300 : 420, 8, new T3.ConeGeometry(2.6, 11, 7).translate(0, 8, 0), new T3.CylinderGeometry(0.3, 0.45, 3, 6).translate(0, 1.5, 0),
      ['#1f4a2c', '#24563a', '#1a3f27', '#2d5e3a'], '#5a4030');
    const rocks = new T3.InstancedMesh(new T3.DodecahedronGeometry(1, 0), std({ color: '#8a939c', flatShading: true }), 60);
    const n = scatter(60, 6, (k, x, z) => { Q.setFromEuler(new T3.Euler(r() * 0.4, r() * TAU, r() * 0.4)); const s = 1.5 + r() * 3.5; M4.compose(V.set(x, s * 0.3, z), Q, SC.set(s, s * (0.7 + r()), s)); rocks.setMatrixAt(k, M4); });
    rocks.count = n; rocks.castShadow = true; G0.add(rocks);
  }
  if (th.scenery === 'autumn') {
    trees(LOW_GFX ? 280 : 380, 8, new T3.IcosahedronGeometry(3.6, 0).translate(0, 6.6, 0), new T3.CylinderGeometry(0.35, 0.5, 4.6, 6).translate(0, 2.3, 0),
      ['#d9531e', '#e88a1a', '#f2b62a', '#b83a1f', '#8a9a2a', '#e0a020'], '#5b3d26');
    const bales = new T3.InstancedMesh(new T3.CylinderGeometry(1.3, 1.3, 1.6, 14).rotateZ(Math.PI / 2).translate(0, 1.3, 0), std({ color: '#d8b25a', roughness: 1 }), 50);
    const nb = scatter(50, 4, (k, x, z) => { Q.setFromAxisAngle(UP, r() * TAU); M4.compose(V.set(x, 0, z), Q, SC.set(1, 1, 1)); bales.setMatrixAt(k, M4); });
    bales.count = nb; bales.castShadow = true; G0.add(bales);
  }
  if (th.scenery === 'airfield') {
    const runway = new T3.Mesh(new T3.PlaneGeometry(1500, 46).rotateX(-Math.PI / 2), std({ color: '#3a3d42', roughness: 0.95 }));
    runway.position.set(T.cx, 0.04, runZ); G0.add(runway);
    const dashGeo = new T3.PlaneGeometry(26, 1.4).rotateX(-Math.PI / 2), dashM = new T3.MeshBasicMaterial({ color: 0xf2f2f2 });
    const dashes = new T3.InstancedMesh(dashGeo, dashM, 25);
    for (let d = 0; d < 25; d++) { M4.compose(V.set(T.cx - 720 + d * 60, 0.06, runZ), Q.identity(), SC.set(1, 1, 1)); dashes.setMatrixAt(d, M4); }
    G0.add(dashes);
    const shedM = std({ color: '#aeb6bf', roughness: 0.55, metalness: 0.3 }), roofM = std({ color: '#8d969f', roughness: 0.5, metalness: 0.35, side: T3.DoubleSide }), doorM = std({ color: '#2b2f36' });
    let placed = 0;
    for (let h = 0; h < 14 && placed < 6; h++) {
      const x = T.cx - 330 + h * 60, z = T.maxZ + 95;
      if (distTrack(T, x, z) < T.wallD + 30) continue;
      const g = new T3.Group();
      const body = new T3.Mesh(new T3.BoxGeometry(40, 10, 30), shedM); body.position.y = 5; g.add(body);
      const roof = new T3.Mesh(new T3.CylinderGeometry(20, 20, 30, 18, 1, true, -Math.PI / 2, Math.PI), roofM); roof.rotation.x = -Math.PI / 2; roof.scale.set(1, 1, 0.45); roof.position.y = 10; g.add(roof);
      const door = new T3.Mesh(new T3.PlaneGeometry(30, 8.5), doorM); door.position.set(0, 4.25, -15.05); door.rotation.y = Math.PI; g.add(door);
      body.castShadow = roof.castShadow = true;
      g.position.set(x, 0, z); G0.add(g); placed++;
    }
    const towerX = T.cx + 360, towerZ = T.maxZ + 70;
    if (distTrack(T, towerX, towerZ) > T.wallD + 15) {
      const tower = new T3.Mesh(new T3.CylinderGeometry(2.6, 3.2, 22, 10), shedM); tower.position.set(towerX, 11, towerZ); tower.castShadow = true; G0.add(tower);
      const cab = new T3.Mesh(new T3.CylinderGeometry(6, 5, 5, 8), std({ color: '#2a4a6a', roughness: 0.2, metalness: 0.5 })); cab.position.set(towerX, 24.5, towerZ); G0.add(cab);
    }
    const planeM = std({ color: '#f4f4f4', roughness: 0.5 }), stripeM = std({ color: '#e8392b' });
    for (let pl = 0; pl < 3; pl++) {
      const g = new T3.Group();
      const fus = new T3.Mesh(new T3.CylinderGeometry(0.8, 1.2, 14, 10).rotateX(Math.PI / 2), planeM); fus.position.y = 2.2; g.add(fus);
      const wing = new T3.Mesh(new T3.BoxGeometry(17, 0.3, 3), planeM); wing.position.set(0, 2.6, 0.5); g.add(wing);
      const tail = new T3.Mesh(new T3.BoxGeometry(5, 0.25, 1.8), stripeM); tail.position.set(0, 2.4, -6.3); g.add(tail);
      const fin = new T3.Mesh(new T3.BoxGeometry(0.25, 3, 2), stripeM); fin.position.set(0, 3.8, -6.3); g.add(fin);
      fus.castShadow = wing.castShadow = true;
      g.position.set(T.cx - 200 + pl * 140, 0, runZ + 45); g.rotation.y = 0.4 + pl * 0.5; G0.add(g);
    }
    trees(LOW_GFX ? 70 : 110, 20, new T3.ConeGeometry(3.2, 8.5, 7).translate(0, 7.2, 0), new T3.CylinderGeometry(0.35, 0.5, 3.2, 6).translate(0, 1.6, 0),
      ['#2f6b2a', '#3d7f2f', '#4a8a36'], '#6b4a2f');
  }
  if (th.scenery === 'night') {
    const bm = new T3.MeshBasicMaterial({ map: windowTex });
    windowTex.repeat.set(3, 8);
    for (let b = 0; b < 70; b++) {
      const a = (b / 70) * TAU + r() * 0.05, d = 560 + r() * 380, w = 30 + r() * 40, h = 60 + r() * 190;
      const box = new T3.Mesh(new T3.BoxGeometry(w, h, w), bm); box.position.set(T.cx + Math.cos(a) * d, h / 2, T.cz + Math.sin(a) * d); box.rotation.y = r() * TAU; G0.add(box);
    }
    const poleM = std({ color: '#2a2e36', metalness: 0.4, roughness: 0.5 }), headM = new T3.MeshBasicMaterial({ color: '#fffbe6' });
    const poolM = new T3.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: 0.13, blending: T3.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    const poleGeo = new T3.CylinderGeometry(0.25, 0.35, 18, 6), headGeo = new T3.BoxGeometry(3, 1.2, 1.2), poolGeo = new T3.CircleGeometry(17, 28).rotateX(-Math.PI / 2);
    const stepI = Math.round(70 / T.ds);
    for (let i = 0, k = 0; i < T.N; i += stepI, k++) {
      const s = T.S[i], sd = k % 2 ? 1 : -1;
      const px = s.x + s.nx * sd * (T.wallD + 3), pz = s.z + s.nz * sd * (T.wallD + 3);
      if (distTrack(T, px, pz, i, 30) < T.wallD + 2) continue;
      const pole = new T3.Mesh(poleGeo, poleM); pole.position.set(px, 9, pz); G0.add(pole);
      const head = new T3.Mesh(headGeo, headM); head.position.set(px - s.nx * sd * 1.2, 18, pz - s.nz * sd * 1.2); head.rotation.y = s.ang; G0.add(head);
      const pool = new T3.Mesh(poolGeo, poolM); pool.position.set(s.x + s.nx * sd * T.half * 0.35, 0.09, s.z + s.nz * sd * T.half * 0.35); G0.add(pool);
    }
    const sp = []; const sr = rng(99);
    for (let i = 0; i < 700; i++) { const a = sr() * TAU, e = 0.12 + sr() * 1.3, R = 1800; sp.push(T.cx + Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, T.cz + Math.sin(a) * Math.cos(e) * R); }
    const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.Float32BufferAttribute(sp, 3));
    G0.add(new T3.Points(sg, new T3.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
  } else {
    const mm = std({ color: th.mount, flatShading: true }), capM = th.cap ? std({ color: th.cap, flatShading: true }) : null;
    for (let m = 0; m < 26; m++) {
      const a = (m / 26) * TAU + r() * 0.2, d = 1150 + r() * 250, rad = 140 + r() * 160, h = 140 + r() * 220;
      const cone = new T3.Mesh(new T3.ConeGeometry(rad, h, 6), mm); cone.position.set(T.cx + Math.cos(a) * d, h / 2 - 5, T.cz + Math.sin(a) * d); cone.rotation.y = r() * TAU; G0.add(cone);
      if (th.cap) { const hc = h * 0.42, cap = new T3.Mesh(new T3.ConeGeometry(rad * 0.42 * 1.03, hc * 1.01, 6), capM); cap.position.set(cone.position.x, h - 5 - hc / 2, cone.position.z); cap.rotation.y = cone.rotation.y; G0.add(cap); }
    }
  }
  buildMini(T);
}
function makeStand(th, L) {
  const g = new T3.Group();
  const conc = std({ color: '#9aa0a8' }), crowdM = new T3.MeshStandardMaterial({ map: crowdTex, roughness: 0.9 });
  for (let k = 0; k < 4; k++) {
    const h = 1.3 * (k + 1);
    const step = new T3.Mesh(new T3.BoxGeometry(3.2, h, L), conc); step.position.set(-k * 3.2 - 1.6, h / 2, 0); step.castShadow = true; g.add(step);
    const crowd = new T3.Mesh(new T3.BoxGeometry(1.4, 0.9, L - 0.4), crowdM); crowd.position.set(-k * 3.2 - 1.1, h + 0.45, 0); g.add(crowd);
  }
  const roof = new T3.Mesh(new T3.BoxGeometry(15, 0.35, L + 2), std({ color: th.wall[0], roughness: 0.6 })); roof.position.set(-6.4, 8.6, 0); roof.castShadow = true; g.add(roof);
  [-1, 1].forEach(sd => { const c = new T3.Mesh(new T3.BoxGeometry(0.4, 8.6, 0.4), conc); c.position.set(-13.2, 4.3, sd * L / 2); g.add(c); });
  return g;
}

// ---------- car model ----------
function taperBox(w, h, l, fx, fy) {
  const g = new T3.BoxGeometry(w, h, l, 1, 1, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { p.setX(i, p.getX(i) * fx); p.setY(i, p.getY(i) * fy - (1 - fy) * h * 0.3); }
  g.computeVertexNormals(); return g;
}
const CG = {
  tub: taperBox(0.84, 0.5, 2.3, 0.72, 0.82), nose: taperBox(0.62, 0.36, 1.55, 0.42, 0.55), pod: taperBox(0.56, 0.48, 1.8, 0.85, 0.8),
  cover: taperBox(0.72, 0.56, 1.9, 0.35, 0.5), floor: new T3.BoxGeometry(1.55, 0.08, 4.3), fwing: new T3.BoxGeometry(2.05, 0.05, 0.55),
  fflap: new T3.BoxGeometry(1.95, 0.04, 0.26), fend: new T3.BoxGeometry(0.04, 0.24, 0.6), rwing: new T3.BoxGeometry(1.42, 0.05, 0.44),
  rflap: new T3.BoxGeometry(1.42, 0.04, 0.26), rend: new T3.BoxGeometry(0.05, 0.6, 0.66), fin: new T3.BoxGeometry(0.04, 0.34, 1.3),
  airbox: new T3.BoxGeometry(0.34, 0.36, 0.38), scoop: new T3.BoxGeometry(0.22, 0.2, 0.04), cockpit: new T3.BoxGeometry(0.52, 0.1, 0.8),
  helmet: new T3.SphereGeometry(0.2, 14, 10), halo: new T3.TorusGeometry(0.36, 0.035, 6, 18, Math.PI), pillar: new T3.BoxGeometry(0.06, 0.28, 0.06),
  pylon: new T3.BoxGeometry(0.08, 0.5, 0.12), arm: new T3.BoxGeometry(0.6, 0.04, 0.06), light: new T3.BoxGeometry(0.16, 0.1, 0.04),
  tyreF: new T3.CylinderGeometry(0.36, 0.36, 0.38, 22).rotateZ(Math.PI / 2), tyreR: new T3.CylinderGeometry(0.38, 0.38, 0.46, 22).rotateZ(Math.PI / 2),
  rimF: new T3.CylinderGeometry(0.21, 0.21, 0.4, 12).rotateZ(Math.PI / 2), rimR: new T3.CylinderGeometry(0.22, 0.22, 0.48, 12).rotateZ(Math.PI / 2),
  stripe: new T3.BoxGeometry(0.02, 0.07, 0.42), flame: new T3.ConeGeometry(0.14, 0.9, 8).rotateX(-Math.PI / 2)
};
const SHARED_M = {
  carbon: new T3.MeshStandardMaterial({ color: 0x1c1e23, metalness: 0.25, roughness: 0.5 }),
  tyre: new T3.MeshStandardMaterial({ color: 0x151515, roughness: 0.92 }),
  rim: new T3.MeshStandardMaterial({ color: 0xc6c9cf, metalness: 0.7, roughness: 0.3 }),
  dark: new T3.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.6 }),
  light: new T3.MeshBasicMaterial({ color: 0xff2a1a }),
  flame: new T3.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.85, blending: T3.AdditiveBlending, depthWrite: false })
};
function makeCar(hex, helmetHex) {
  const root = new T3.Group(), body = new T3.Group(); root.add(body);
  const paint = new T3.MeshStandardMaterial({ color: hex, metalness: 0.35, roughness: 0.36 });
  const helm = new T3.MeshStandardMaterial({ color: helmetHex || '#ffe14d', metalness: 0.2, roughness: 0.3 });
  const M = SHARED_M;
  const add = (geo, mat, x, y, z, rx, ry, rz, shadow = true) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = shadow; body.add(m); return m; };
  add(CG.floor, M.carbon, 0, 0.16, -0.15);
  add(CG.tub, paint, 0, 0.5, 0.5);
  add(CG.nose, paint, 0, 0.36, 2.35);
  add(CG.pod, paint, 0.72, 0.42, -0.1, 0, Math.PI); add(CG.pod, paint, -0.72, 0.42, -0.1, 0, Math.PI);
  add(CG.cover, paint, 0, 0.62, -1.15, 0, Math.PI);
  add(CG.fin, paint, 0, 0.96, -1.5);
  add(CG.airbox, paint, 0, 1.02, -0.28); add(CG.scoop, M.dark, 0, 1.04, -0.08, 0, 0, 0, false);
  add(CG.cockpit, M.dark, 0, 0.76, 0.35, 0, 0, 0, false);
  add(CG.helmet, helm, 0, 0.9, 0.2);
  add(CG.halo, M.carbon, 0, 0.99, 0.22, Math.PI / 2); add(CG.pillar, M.carbon, 0, 0.88, 0.6, 0.4);
  add(CG.fwing, M.carbon, 0, 0.14, 2.85); add(CG.fflap, paint, 0, 0.22, 2.7, -0.32);
  add(CG.fend, paint, 1.02, 0.2, 2.8); add(CG.fend, paint, -1.02, 0.2, 2.8);
  add(CG.rwing, M.carbon, 0, 0.96, -2.6); add(CG.rflap, paint, 0, 1.1, -2.5, 0.38);
  add(CG.rend, paint, 0.73, 0.86, -2.55); add(CG.rend, paint, -0.73, 0.86, -2.55);
  add(CG.pylon, M.carbon, 0, 0.7, -2.55);
  [[0.55, 1.75], [-0.55, 1.75], [0.55, -1.55], [-0.55, -1.55]].forEach(([x, z]) => add(CG.arm, M.carbon, x, 0.4, z, 0, 0, 0, false));
  add(CG.light, M.light, 0, 0.44, -2.48, 0, 0, 0, false);
  const flame = add(CG.flame, M.flame, 0, 0.62, -2.62, 0, 0, 0, false); flame.visible = false;
  const wheels = [[0.97, 1.75, 0.36, 'F'], [-0.97, 1.75, 0.36, 'F'], [0.97, -1.55, 0.38, 'R'], [-0.97, -1.55, 0.38, 'R']].map(([x, z, rad, t]) => {
    const pivot = new T3.Group(); pivot.position.set(x, rad, z);
    const spin = new T3.Group(); pivot.add(spin);
    const ty = new T3.Mesh(t === 'F' ? CG.tyreF : CG.tyreR, M.tyre); ty.castShadow = true; spin.add(ty);
    spin.add(new T3.Mesh(t === 'F' ? CG.rimF : CG.rimR, M.rim));
    const st = new T3.Mesh(CG.stripe, paint); st.position.set(x > 0 ? 0.21 + (t === 'R' ? 0.04 : 0) : -0.21 - (t === 'R' ? 0.04 : 0), 0.27, 0); spin.add(st);
    body.add(pivot); return { pivot, spin, rad };
  });
  return { root, body, paint, wheels, flame };
}

// ---------- particles: tyre smoke and dust ----------
const SMOKE_N = 600;
const sPos = new Float32Array(SMOKE_N * 3), sSize = new Float32Array(SMOKE_N), sAlpha = new Float32Array(SMOKE_N), sCol = new Float32Array(SMOKE_N * 3);
const sVel = new Float32Array(SMOKE_N * 3), sLife = new Float32Array(SMOKE_N), sMax = new Float32Array(SMOKE_N), sS0 = new Float32Array(SMOKE_N), sGrow = new Float32Array(SMOKE_N), sStr = new Float32Array(SMOKE_N);
let sHead = 0;
const smokeGeo = new T3.BufferGeometry();
smokeGeo.setAttribute('position', new T3.BufferAttribute(sPos, 3));
smokeGeo.setAttribute('aSize', new T3.BufferAttribute(sSize, 1));
smokeGeo.setAttribute('aAlpha', new T3.BufferAttribute(sAlpha, 1));
smokeGeo.setAttribute('aCol', new T3.BufferAttribute(sCol, 3));
const smokeMat = new T3.ShaderMaterial({
  uniforms: { uScale: { value: 400 } },
  vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale;' +
    'void main(){ vA=aAlpha; vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aSize*uScale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-0.5); float a=vA*smoothstep(0.5,0.08,d); if(a<0.01) discard; gl_FragColor=vec4(vC,a); }',
  transparent: true, depthWrite: false
});
const smoke = new T3.Points(smokeGeo, smokeMat); smoke.frustumCulled = false; scene.add(smoke);
const smokeColor = new T3.Color('#eeeeee'), dustColor = new T3.Color('#a08060');
function spawnSmoke(x, y, z, vx, vz, str, col, big) {
  const i = sHead; sHead = (sHead + 1) % SMOKE_N;
  sPos[i * 3] = x + (Math.random() - 0.5) * 0.4; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
  sVel[i * 3] = vx * 0.25 + (Math.random() - 0.5) * 2.2; sVel[i * 3 + 1] = 0.6 + Math.random() * 1.2; sVel[i * 3 + 2] = vz * 0.25 + (Math.random() - 0.5) * 2.2;
  sLife[i] = 0; sMax[i] = (big ? 2.2 : 1.5) + Math.random() * 0.8; sS0[i] = 0.8 + Math.random() * 0.6; sGrow[i] = big ? 3.4 : 2.4; sStr[i] = str;
  sCol[i * 3] = col.r; sCol[i * 3 + 1] = col.g; sCol[i * 3 + 2] = col.b;
}
function clearSmoke() { sAlpha.fill(0); sLife.fill(99); smokeGeo.attributes.aAlpha.needsUpdate = true; }
function updateSmoke(dt) {
  const damp = Math.exp(-dt * 1.6);
  for (let i = 0; i < SMOKE_N; i++) {
    if (sLife[i] >= sMax[i]) { sAlpha[i] = 0; continue; }
    sLife[i] += dt; const t = sLife[i] / sMax[i];
    sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
    sVel[i * 3] *= damp; sVel[i * 3 + 2] *= damp;
    sSize[i] = sS0[i] + sGrow[i] * Math.sqrt(sLife[i]) * 1.6;
    sAlpha[i] = sStr[i] * Math.pow(Math.max(0, 1 - t), 1.6) * 0.5;
  }
  smokeGeo.attributes.position.needsUpdate = true; smokeGeo.attributes.aSize.needsUpdate = true; smokeGeo.attributes.aAlpha.needsUpdate = true; smokeGeo.attributes.aCol.needsUpdate = true;
}
clearSmoke();

// ---------- skid marks ----------
const SKID_N = 3000;
const skids = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new T3.MeshBasicMaterial({ color: 0x0d0d0d, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }), SKID_N);
skids.count = 0; skids.frustumCulled = false; scene.add(skids);
let skidHead = 0, skidFilled = 0;
const _m = new T3.Matrix4(), _q = new T3.Quaternion(), _v = new T3.Vector3(), _s = new T3.Vector3(), _up = new T3.Vector3(0, 1, 0);
function addSkid(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.05 || L > 4) return;
  _q.setFromAxisAngle(_up, Math.atan2(dx, dz));
  _m.compose(_v.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2), _q, _s.set(0.34, 1, L + 0.05));
  skids.setMatrixAt(skidHead, _m); skidHead = (skidHead + 1) % SKID_N; skidFilled = Math.min(SKID_N, skidFilled + 1);
  skids.count = skidFilled; skids.instanceMatrix.needsUpdate = true;
}
function clearSkids() { skidHead = 0; skidFilled = 0; skids.count = 0; }

// ---------- audio ----------
const AU = { ctx: null };
function initAudio() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {}); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = new C(); AU.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = settings.muted ? 0 : 0.5; master.connect(ctx.destination); AU.master = master;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 2;
    const eg = ctx.createGain(); eg.gain.value = 0; lp.connect(eg); eg.connect(master);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; const o2 = ctx.createOscillator(); o2.type = 'square';
    const g2 = ctx.createGain(); g2.gain.value = 0.45; o1.connect(lp); o2.connect(g2); g2.connect(lp); o1.start(); o2.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 4;
    const sq = ctx.createOscillator(); sq.type = 'triangle'; sq.frequency.value = 980; const sqg = ctx.createGain(); sqg.gain.value = 0.25;
    const sg = ctx.createGain(); sg.gain.value = 0; ns.connect(bp); bp.connect(sg); sq.connect(sqg); sqg.connect(sg); sg.connect(master); ns.start(); sq.start();
    Object.assign(AU, { lp, eg, o1, o2, sg, sq, noise: buf });
  } catch (e) { AU.ctx = null; }
}
function setMuted(m) {
  settings.muted = m; saveSettings();
  if (AU.master) AU.master.gain.setTargetAtTime(m ? 0 : 0.5, AU.ctx.currentTime, 0.02);
  setText($('pSound'), 'Sound: ' + (m ? 'off' : 'on'));
}
function beep(freq, dur, vol) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  const o = AU.ctx.createOscillator(), g = AU.ctx.createGain(); o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.02);
}
function thump(str) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  const s = AU.ctx.createBufferSource(); s.buffer = AU.noise; const f = AU.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
  const g = AU.ctx.createGain(); g.gain.setValueAtTime(clamp(str, 0.1, 1) * 0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t); s.stop(t + 0.4);
}
const GEARS = [0, 80, 120, 155, 188, 218, 246, 272, 999];
function gearOf(kmh) { let g = 1; while (g < 8 && kmh > GEARS[g]) g++; return { g, f: clamp((kmh - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]), 0, 1) }; }

// ---------- state ----------
const G = { state: 'boot', mode: 'drift', assist: 'easy', rivals: 'medium', track: null, time: 0, cd: 0, goAt: 3.6, score: 0, chain: null, bestChain: 0, boost: 0, shake: 0, results: null, finishT: 0 };
function newCar() { return { x: 0, z: 0, h: 0, vx: 0, vz: 0, yaw: 0, steer: 0, drift: 0, beta: 0, vF: 0, speed: 0, idx: 0, lastIdx: 0, total: 0, d: 0, off: false, offT: 0, boosting: false, laps: 0, lapStart: 0, best: Infinity, wrongT: 0, skL: null, skR: null, slip: 0 }; }
const P = newCar();
let playerMesh = null;
const AIS = [];
const inp = { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false };

function gridSlot(T, slot) { return { idx: (T.N - 5 - slot * 7 + T.N) % T.N, lat: slot % 2 ? 3.4 : -3.4 }; }
function placeCar(c, idx, lat) {
  const T = G.track, s = T.S[idx];
  c.x = s.x + s.nx * lat; c.z = s.z + s.nz * lat; c.h = s.ang; c.vx = c.vz = 0; c.yaw = 0; c.drift = 0; c.beta = 0; c.steer = 0; c.speed = 0; c.vF = 0;
  c.idx = c.lastIdx = idx; c.total = idx > T.N / 2 ? idx - T.N : idx; c.d = lat; c.skL = c.skR = null;
}
function locate(c, full) {
  const T = G.track, N = T.N, S = T.S;
  let best = c.idx, bd = Infinity;
  if (full) { for (let i = 0; i < N; i++) { const dx = c.x - S[i].x, dz = c.z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } }
  else for (let k = -30; k <= 30; k++) { const i = ((c.idx + k) % N + N) % N; const dx = c.x - S[i].x, dz = c.z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
  c.idx = best; const s = S[best];
  c.d = (c.x - s.x) * s.nx + (c.z - s.z) * s.nz;
  let delta = best - c.lastIdx; if (delta > N / 2) delta -= N; if (delta < -N / 2) delta += N;
  c.total += delta; c.lastIdx = best;
}

// ---------- player physics ----------
function stepPlayer(c, dt) {
  const A = ASSIST[G.assist], T = G.track;
  const thr = inp.throttle, brk = inp.brake, hb = inp.handbrake;
  c.steer = inp.steer;
  let sp = Math.hypot(c.vx, c.vz);
  const phi = sp > 0.3 ? Math.atan2(c.vx, c.vz) : c.h;
  let vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
  const beta = sp > 0.5 ? wrapA(c.h - phi) : 0;
  const back = Math.abs(beta) > Math.PI / 2;
  const betaD = back ? wrapA(beta - Math.PI) : beta;
  c.off = Math.abs(c.d) > T.half + 1.4;

  // drift state: handbrake, power-over, brake-flick
  if (hb && sp > 6 && !back) c.drift = Math.min(1, c.drift + dt * 5);
  else if (!back && vF > 8 && Math.abs(betaD) > 0.18 && thr > 0.4) c.drift = Math.min(1, c.drift + dt * 1.6);
  else if (!back && vF > A.flick && Math.abs(c.steer) > 0.8 && (thr > 0.9 || brk > 0.5)) c.drift = Math.min(1, c.drift + dt * A.flickRate);
  else c.drift = Math.max(0, c.drift - dt * (Math.abs(betaD) < 0.1 ? 3.5 : 1.2));

  // yaw
  const dir = vF >= -0.5 ? 1 : -1;
  const gS = Math.min(1, sp / 6) / (1 + sp / 26);
  let yawT = -c.steer * A.maxYaw * gS * dir * (1 + 0.75 * c.drift);
  if (!back) yawT += (Math.sin(betaD) * thr * A.powerOS - betaD * A.autoCS) * c.drift;
  c.yaw += (yawT - c.yaw) * ease(dt, lerp(10, 3.2, c.drift));
  c.h += c.yaw * dt;
  let b2 = sp > 0.5 ? wrapA(c.h - phi) : 0;
  if (!back && sp > 3 && Math.abs(b2) > A.cap) { c.h = phi + Math.sign(b2) * A.cap; c.yaw *= 0.6; b2 = Math.sign(b2) * A.cap; }

  // velocity turns toward where the car points (grip)
  const k = lerp(A.grip, A.driftGrip, c.drift) * (c.off ? 0.55 : 1) * (hb ? 0.6 : 1);
  if (sp > 0.05) {
    const target = back ? c.h + Math.PI : c.h;
    const nphi = phi + wrapA(target - phi) * ease(dt, k);
    c.vx = Math.sin(nphi) * sp; c.vz = Math.cos(nphi) * sp;
  }
  // forces
  const sh = Math.sin(c.h), ch = Math.cos(c.h);
  vF = c.vx * sh + c.vz * ch;
  const top = A.top + (c.boosting ? 16 : 0);
  let accF = 0, dec = 0.5 + 0.011 * sp;
  if (thr > 0) { if (vF >= -1) accF += thr * (A.accel + (c.boosting ? 9 : 0)) * Math.max(0, 1 - (vF / top) * Math.abs(vF / top)); else dec += thr * 26; }
  if (brk > 0) { if (vF > 1) dec += brk * 30; else if (vF > -13) accF -= brk * 8; }
  if (hb) dec += 6;
  if (c.off) dec += 0.45 * sp + 2;
  dec += Math.abs(Math.sin(b2)) * A.slipLoss * Math.min(1, sp / 10);
  c.vx += sh * accF * dt; c.vz += ch * accF * dt;
  sp = Math.hypot(c.vx, c.vz);
  if (sp > 0) { const ns = Math.max(0, sp - dec * dt); c.vx *= ns / sp; c.vz *= ns / sp; sp = ns; }

  // move, then walls
  c.x += c.vx * dt; c.z += c.vz * dt;
  locate(c);
  const lim = T.wallD - 1.35;
  if (Math.abs(c.d) > lim) {
    const s = T.S[c.idx], sg = Math.sign(c.d), push = Math.abs(c.d) - lim;
    c.x -= s.nx * sg * push; c.z -= s.nz * sg * push; c.d = sg * lim;
    const vn = (c.vx * s.nx + c.vz * s.nz) * sg;
    if (vn > 0) {
      c.vx -= s.nx * sg * vn * 1.35; c.vz -= s.nz * sg * vn * 1.35;
      const fr = 1 - Math.min(0.45, vn * 0.025); c.vx *= fr; c.vz *= fr; c.yaw *= 0.5;
      // nudge the nose along the wall so you don't get stuck
      const ta = Math.cos(wrapA(c.h - s.ang)) >= 0 ? s.ang : s.ang + Math.PI;
      c.h += wrapA(ta - c.h) * Math.min(0.5, vn * 0.03);
      if (vn > 3.5) onCrash(vn);
    }
  }
  c.speed = Math.hypot(c.vx, c.vz);
  c.vF = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
  c.beta = c.speed > 0.5 ? wrapA(c.h - Math.atan2(c.vx, c.vz)) : 0;
  if (Math.abs(c.beta) > Math.PI / 2) c.beta = 0;
  c.slip = clamp((Math.abs(c.beta) - 0.12) / 0.45, 0, 1) * Math.min(1, c.speed / 10);
  if (hb && c.speed > 4) c.slip = Math.max(c.slip, 0.6);
  // wrong way
  const s = T.S[c.idx], along = c.vx * s.tx + c.vz * s.tz;
  c.wrongT = along < -4 ? c.wrongT + dt : Math.max(0, c.wrongT - dt * 2);
}
function onCrash(vn) {
  G.shake = Math.min(1, G.shake + vn * 0.05); thump(vn / 18);
  if (G.mode === 'drift' && G.chain && G.chain.pts > 30) loseChain('Wall! Slide lost');
}

// ---------- AI ----------
function makeAIs() {
  AIS.forEach(a => { scene.remove(a.mesh.root); a.mesh.paint.dispose(); }); AIS.length = 0;
  const pc = COLORS[settings.color][1];
  const pool = ['#11b3ae', '#ff7a1a', '#8b4cf0', '#f0f0f0', '#1fa85a', '#2f6df0', '#ffc81a', '#e63329'].filter(c => c !== pc);
  const helmets = ['#ffffff', '#ffe14d', '#14161a', '#ff7a1a', '#7fd3ff'];
  for (let i = 0; i < 5; i++) {
    const mesh = makeCar(pool[i], helmets[i]); scene.add(mesh.root);
    AIS.push({ name: RIVALS[i], color: pool[i], mesh, s: 0, total: 0, v: 0, lat: 0, dodge: 0, skill: 1, x: 0, z: 0, h: 0, slide: 0, speed: 0, finished: 0, skL: null, skR: null, wheelRot: 0, steerVis: 0 });
  }
}
function placeAI(a, idx, lat) {
  const T = G.track;
  a.s = idx; a.total = idx > T.N / 2 ? idx - T.N : idx; a.lat = lat; a.dodge = lat; a.v = 0; a.speed = 0; a.finished = 0; a.skL = a.skR = null;
  aiPose(a);
}
function aiPose(a) {
  const T = G.track, N = T.N; const i0 = ((Math.floor(a.s) % N) + N) % N, i1 = (i0 + 1) % N, f = a.s - Math.floor(a.s);
  const s0 = T.S[i0], s1 = T.S[i1];
  const x = lerp(s0.x, s1.x, f), z = lerp(s0.z, s1.z, f), nx = lerp(s0.nx, s1.nx, f), nz = lerp(s0.nz, s1.nz, f);
  a.x = x + nx * a.lat; a.z = z + nz * a.lat;
  const ang = s0.ang + wrapA(s1.ang - s0.ang) * f, kap = lerp(s0.k, s1.k, f);
  const latAcc = a.v * a.v * kap;
  a.slide += (clamp(latAcc * 0.014, -0.5, 0.5) - a.slide) * 0.08;
  a.h = ang + a.slide; a.kap = kap; a.idx = i0; a.tx = s0.tx; a.tz = s0.tz;
}
function stepAI(a, dt) {
  const T = G.track, N = T.N, half = T.half;
  const i = ((Math.floor(a.s) % N) + N) % N;
  const LV = RIVAL_LV[G.rivals];
  const rub = 1 - clamp((a.total - P.total) * T.ds, -350, 350) / 350 * LV.catchup;
  let target = T.vmax[(i + 10) % N] * a.skill * rub * LV.pace;
  if (a.finished) target *= 0.6;
  // racing line: drift to the inside of the next corner
  const kAhead = T.S[(i + 18) % N].k;
  const line = -clamp(kAhead * 260, -1, 1) * (half - 2.6);
  // traffic
  const cars = [P].concat(AIS);
  for (const o of cars) {
    if (o === a) continue;
    const gap = (o.total - a.total) * T.ds; if (gap <= 0 || gap > 16) continue;
    const olat = o === P ? P.d : o.lat;
    if (Math.abs(olat - a.lat) < 2.7) {
      const ospeed = o === P ? P.speed : o.v;
      if (ospeed < a.v + 2) { a.dodge = olat > 0 ? olat - 4.4 : olat + 4.4; a.dodgeT = 2.5; }
      if (gap < 8) target = Math.min(target, ospeed - 0.5);
    }
  }
  a.v += clamp(target - a.v, -24 * dt, 10.5 * dt); a.v = Math.max(0, a.v);
  const adv = a.v * dt / T.ds; a.s += adv; a.total += adv; if (a.s >= N) a.s -= N;
  a.dodgeT = Math.max(0, (a.dodgeT || 0) - dt);
  const want = clamp(a.dodgeT > 0 ? a.dodge : line, -(half - 1.6), half - 1.6);
  a.lat += (want - a.lat) * ease(dt, 1.3);
  a.speed = a.v;
  aiPose(a);
  if (!a.finished && a.total >= N * LAPS) a.finished = G.time;
}
function collideCars() {
  const T = G.track;
  const pf = [Math.sin(P.h), Math.cos(P.h)];
  for (const a of AIS) {
    const dx0 = P.x - a.x, dz0 = P.z - a.z; if (dx0 * dx0 + dz0 * dz0 > 40) continue;
    const af = [Math.sin(a.h), Math.cos(a.h)];
    for (const po of [1.3, -1.3]) for (const ao of [1.3, -1.3]) {
      const px = P.x + pf[0] * po, pz = P.z + pf[1] * po, ax = a.x + af[0] * ao, az = a.z + af[1] * ao;
      let dx = px - ax, dz = pz - az; const d = Math.hypot(dx, dz), R = 2.15;
      if (d >= R || d < 1e-3) continue;
      dx /= d; dz /= d; const pen = R - d;
      P.x += dx * pen * 0.6; P.z += dz * pen * 0.6;
      const s = T.S[a.idx]; a.lat -= (dx * s.nx + dz * s.nz) * pen * 0.4;
      const avx = a.tx * a.v, avz = a.tz * a.v;
      const rel = (P.vx - avx) * dx + (P.vz - avz) * dz;
      if (rel < 0) {
        P.vx -= dx * rel * 0.85; P.vz -= dz * rel * 0.85;
        a.v = Math.max(0, a.v + rel * 0.25 * (a.tx * dx + a.tz * dz));
        if (rel < -4) { thump(-rel / 20); G.shake = Math.min(1, G.shake - rel * 0.03); }
      }
    }
  }
}

// ---------- scoring ----------
function chainMult(pts) { return Math.min(5, 1 + Math.floor(Math.sqrt(pts / 250))); }
function updateDrift(dt) {
  const c = P, ang = Math.abs(c.beta);
  const sliding = c.vF > 9 && ang > 0.2 && !c.off;
  if (sliding) {
    if (!G.chain) G.chain = { pts: 0, grace: 0 };
    G.chain.grace = 1.6;
    G.chain.pts += Math.min(ang, 1.3) * 57.3 * c.speed * 0.09 * dt;
  } else if (G.chain) { G.chain.grace -= dt; if (G.chain.grace <= 0) bankChain(); }
  c.offT = c.off ? c.offT + dt : 0;
  if (c.offT > 0.45 && G.chain && G.chain.pts > 30) loseChain('Off track! Slide lost');
}
function bankChain() {
  if (!G.chain) return;
  const total = Math.round(G.chain.pts * chainMult(G.chain.pts)); G.chain = null;
  if (total < 20) return;
  G.score += total; G.bestChain = Math.max(G.bestChain, total);
  const word = total >= 8000 ? 'Legendary' : total >= 4000 ? 'Insane' : total >= 1500 ? 'Great' : total >= 400 ? 'Nice' : 'Drift';
  flash('+' + fmtInt(total) + ' ' + word, 1.6, 'good');
}
function loseChain(text) { G.chain = null; flash(text, 1.4, 'bad'); }

// ---------- input ----------
const keys = {};
const touchK = { left: false, right: false, gas: false, brake: false, drift: false, boost: false };
let padPrevStart = false, padActive = false;
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
function typing(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }
addEventListener('keydown', e => {
  if (typing(e)) { if (e.key === 'Enter' && G.state === 'menu') { e.preventDefault(); startGame(); } return; }
  keys[e.code] = true;
  const playing = G.state === 'running' || G.state === 'countdown';
  if (playing && GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  if ((e.code === 'Escape' || e.code === 'KeyP') && (playing || G.state === 'paused')) { G.state === 'paused' ? resumeGame() : pauseGame(); }
  else if (e.code === 'KeyR' && G.state === 'running') resetToTrack();
  else if (e.code === 'KeyC' && playing) { settings.cam = settings.cam ? 0 : 1; saveSettings(); }
  else if (e.code === 'KeyM') { initAudio(); setMuted(!settings.muted); }
  else if (e.code === 'Enter' && G.state === 'menu' && !e.target.closest('button')) startGame();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (G.state === 'running' || G.state === 'countdown') pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && (G.state === 'running' || G.state === 'countdown')) pauseGame(); });
function btn(p, i) { const b = p.buttons[i]; return b ? (typeof b === 'object' ? b.value || (b.pressed ? 1 : 0) : b) : 0; }
function readInput(dt) {
  let steerT = 0, thr = 0, brk = 0, hb = false, boost = false, analog = false;
  if (keys.ArrowLeft || keys.KeyA || touchK.left) steerT -= 1;
  if (keys.ArrowRight || keys.KeyD || touchK.right) steerT += 1;
  if (keys.ArrowUp || keys.KeyW || touchK.gas) thr = 1;
  if (keys.ArrowDown || keys.KeyS || touchK.brake) brk = 1;
  if (keys.Space || touchK.drift) hb = true;
  if (keys.ShiftLeft || keys.ShiftRight || keys.KeyE || touchK.boost) boost = true;
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const ax = p.axes[0] || 0;
      if (Math.abs(ax) > 0.12) { steerT = Math.sign(ax) * (Math.abs(ax) - 0.12) / 0.88; analog = true; }
      thr = Math.max(thr, btn(p, 7)); brk = Math.max(brk, btn(p, 6));
      if (btn(p, 0) > 0.5 || btn(p, 5) > 0.5) hb = true;
      if (btn(p, 2) > 0.5 || btn(p, 1) > 0.5) boost = true;
      const st = btn(p, 9) > 0.5;
      if (st && !padPrevStart) { if (G.state === 'running' || G.state === 'countdown') pauseGame(); else if (G.state === 'paused') resumeGame(); else if (G.state === 'menu') startGame(); }
      padPrevStart = st; padActive = true;
      break;
    }
  } catch (e) { /* gamepads unavailable here */ }
  if (analog) inp.steer += (steerT - inp.steer) * ease(dt, 20);
  else inp.steer += (steerT - inp.steer) * ease(dt, steerT === 0 ? 11 : 6.5);
  inp.throttle = thr; inp.brake = brk; inp.handbrake = hb; inp.boost = boost;
}
// touch buttons
const touchEl = $('touch');
const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
touchEl.querySelectorAll('button').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } touchK[k] = true; b.classList.add('down'); };
  const off = e => { touchK[k] = false; b.classList.remove('down'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

// ---------- leaderboard ----------
const LB = { db: null, remote: [], local: [], writable: true, status: 'local' };
try { const raw = JSON.parse(localStorage.getItem('apexdrift.scores.v1') || '[]'); if (Array.isArray(raw)) LB.local = raw.map(cleanEntry).filter(Boolean); } catch (e) { /* ignore */ }
function cleanEntry(d) {
  if (!d || typeof d !== 'object') return null;
  const mode = d.mode === 'race' ? 'race' : d.mode === 'drift' ? 'drift' : null;
  const track = TRACKS.some(t => t.id === d.track) ? d.track : null;
  const value = Number(d.value);
  if (!mode || !track || !isFinite(value) || value <= 0) return null;
  return { mode, track, name: String(d.name || 'Driver').slice(0, 16), value: Math.round(value), pos: clamp(Number(d.pos) | 0, 0, 6), assist: d.assist === 'pro' ? 'pro' : 'easy', rivals: Object.prototype.hasOwnProperty.call(RIVAL_LV, d.rivals) ? d.rivals : '', color: clamp(Number(d.color) | 0, 0, COLORS.length - 1), at: Number(d.at) || 0 };
}
const keyOf = e => e.mode + '-' + e.track + '-' + slug(e.name);
const better = (mode, a, b) => mode === 'drift' ? a > b : a < b;
function entries(mode, track) {
  const best = new Map();
  for (const e of LB.local.concat(LB.remote)) {
    if (e.mode !== mode || e.track !== track) continue;
    const k = keyOf(e), cur = best.get(k);
    if (!cur || better(mode, e.value, cur.value)) best.set(k, e);
  }
  return Array.from(best.values()).sort((a, b) => mode === 'drift' ? b.value - a.value : a.value - b.value);
}
function saveLocal(entry) {
  const i = LB.local.findIndex(e => keyOf(e) === keyOf(entry));
  if (i >= 0) { if (!better(entry.mode, entry.value, LB.local[i].value)) return; LB.local[i] = entry; } else LB.local.push(entry);
  try { localStorage.setItem('apexdrift.scores.v1', JSON.stringify(LB.local.slice(-300))); } catch (e) { /* ignore */ }
}
async function submitScore(entry) {
  saveLocal(entry);
  if (!LB.db || !LB.writable) return;
  const ref = LB.db.collection('scores').doc(keyOf(entry));
  try {
    const snap = await ref.get();
    const cur = snap.exists ? cleanEntry(snap.data()) : null;
    if (!cur || better(entry.mode, entry.value, cur.value)) await ref.set(entry);
  } catch (e) {
    if (e && (e.code === 'invalid_argument' || e.code === 'not_granted' || e.code === 'revoked')) LB.writable = false;
  }
  renderBoards();
}
async function initDB() {
  try {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    const db = await window.claude.use('db');
    if (!db) return;
    LB.db = db; LB.status = 'loading'; renderBoards();
    const timer = setTimeout(() => { if (LB.status === 'loading') { LB.status = 'slow'; renderBoards(); } }, 10000);
    db.collection('scores').onSnapshot(snap => {
      if (!snap.metadata.fromCache) { clearTimeout(timer); LB.status = 'shared'; }
      LB.remote = snap.docs.map(d => cleanEntry(d.data())).filter(Boolean);
      renderBoards();
    }, () => { clearTimeout(timer); LB.status = 'error'; renderBoards(); });
  } catch (e) { /* stay local */ }
}
function statusText() {
  if (LB.status === 'shared') return LB.writable ? 'Shared leaderboard: everyone who can open this game sees these scores.' : 'You can see the shared board, but your scores only save on this device. The game\u2019s owner can invite you as an Editor so yours post too.';
  if (LB.status === 'loading') return 'Loading the shared leaderboard…';
  if (LB.status === 'slow') return 'Can\u2019t reach the shared leaderboard yet. Showing scores saved on this device.';
  if (LB.status === 'error') return 'The shared leaderboard isn\u2019t available right now. Showing scores saved on this device.';
  return 'Scores are saved on this device.';
}
function renderList(ol, mode, track, me) {
  ol.replaceChildren();
  const list = entries(mode, track).slice(0, 10);
  if (!list.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'No scores yet. Set the first one.'; ol.append(li); return; }
  list.forEach((e, i) => {
    const li = document.createElement('li'); if (me && slug(e.name) === slug(me)) li.className = 'me';
    const rk = document.createElement('b'); rk.textContent = String(i + 1);
    const dot = document.createElement('i'); dot.style.background = COLORS[e.color][1];
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = e.name;
    const tg = document.createElement('small'); tg.textContent = (e.assist === 'pro' ? 'Pro' : 'Easy') + (mode === 'race' && e.pos ? ' · P' + e.pos + (e.rivals ? ' vs ' + RIVAL_LV[e.rivals].name : '') : '');
    const v = document.createElement('strong'); v.textContent = mode === 'drift' ? fmtInt(e.value) : fmtTime(e.value / 1000);
    li.append(rk, dot, nm, tg, v); ol.append(li);
  });
}
const boardSel = { mode: 'drift', track: 'harbour' };
function renderBoards() {
  if (!$('board').hidden) {
    $('bMode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === boardSel.mode));
    $('bTrack').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === boardSel.track));
    renderList($('bList'), boardSel.mode, boardSel.track, settings.name);
    setText($('bStatus'), statusText());
  }
  if (!$('results').hidden && G.results) { renderList($('rList'), G.results.mode, G.results.track, G.results.name); setText($('rStatus'), statusText()); }
}

// ---------- minimap ----------
const mini = $('mini'), mctx = mini.getContext('2d');
let miniBg = null, miniTf = null;
function buildMini(T) {
  const W = mini.width, pad = 26, span = Math.max(T.maxX - T.minX, T.maxZ - T.minZ);
  const sc = (W - pad * 2) / span, ox = pad + ((W - pad * 2) - (T.maxX - T.minX) * sc) / 2, oz = pad + ((W - pad * 2) - (T.maxZ - T.minZ) * sc) / 2;
  miniTf = (x, z) => [ox + (x - T.minX) * sc, oz + (z - T.minZ) * sc];
  const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d');
  g.fillStyle = 'rgba(15,17,21,0.5)'; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, TAU); g.fill();
  g.lineJoin = 'round'; g.beginPath();
  T.S.forEach((s, i) => { const [x, y] = miniTf(s.x, s.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 14; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.stroke();
  const [sx, sy] = miniTf(T.S[0].x, T.S[0].z); g.fillStyle = '#e8392b'; g.fillRect(sx - 6, sy - 6, 12, 12);
  miniBg = c;
}
function drawMini() {
  if (!miniBg) return;
  mctx.clearRect(0, 0, mini.width, mini.height); mctx.drawImage(miniBg, 0, 0);
  const dot = (x, z, col, r) => { const [px, py] = miniTf(x, z); mctx.beginPath(); mctx.arc(px, py, r, 0, TAU); mctx.fillStyle = col; mctx.fill(); mctx.lineWidth = 3; mctx.strokeStyle = '#111'; mctx.stroke(); };
  if (G.mode === 'race') AIS.forEach(a => dot(a.x, a.z, a.color, 7));
  dot(P.x, P.z, COLORS[settings.color][1], 11);
}
function trackSVG(T) {
  const span = Math.max(T.maxX - T.minX, (T.maxZ - T.minZ) * 10 / 7), sc = 88 / span;
  const ox = 50 - (T.maxX - T.minX) * sc / 2, oz = 35 - (T.maxZ - T.minZ) * sc / 2;
  let d = '';
  for (let i = 0; i < T.N; i += 4) { const s = T.S[i]; d += (i ? 'L' : 'M') + (ox + (s.x - T.minX) * sc).toFixed(1) + ' ' + (oz + (s.z - T.minZ) * sc).toFixed(1); }
  return '<svg viewBox="0 0 100 70" aria-hidden="true"><path d="' + d + 'Z" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/></svg>';
}

// ---------- HUD ----------
const H = { hud: $('hud'), tag: $('hTag'), big: $('hBig'), sub: $('hSub'), chain: $('chain'), cp: $('chainPts'), cm: $('chainMul'), msg: $('msg'), lights: $('lights'),
  spd: $('spd'), gear: $('gear'), rpm: $('rpm'), boost: $('boost'), boostWrap: $('boostWrap'), tBoost: $('tBoost') };
let msgT = 0;
function flash(text, dur, cls) { H.msg.textContent = text; H.msg.className = 'msg show ' + (cls || ''); msgT = dur || 1.4; }
function positionOf() { return 1 + AIS.filter(a => a.total > P.total).length; }
function updateHUD(dt) {
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) H.msg.className = 'msg'; }
  if (H.hud.hidden) return;
  const kmh = P.speed * 3.6, gr = gearOf(kmh);
  setText(H.spd, String(Math.round(kmh))); setText(H.gear, String(gr.g));
  H.rpm.style.width = (20 + gr.f * 80).toFixed(1) + '%';
  if (G.mode === 'drift') {
    setText(H.big, fmtInt(G.score));
    const left = Math.max(0, DRIFT_TIME - G.time);
    setText(H.sub, 'Time left ' + fmtTime(left).replace(/\.\d\d$/, ''));
    if (G.chain && G.chain.pts > 5) { H.chain.style.opacity = '1'; setText(H.cp, fmtInt(G.chain.pts)); setText(H.cm, '×' + chainMult(G.chain.pts)); }
    else H.chain.style.opacity = '0';
  } else {
    H.chain.style.opacity = '0';
    setText(H.big, 'P' + positionOf() + ' / 6');
    const lap = clamp(P.laps + 1, 1, LAPS);
    setText(H.sub, 'Lap ' + lap + ' / ' + LAPS + ' · ' + fmtTime(G.state === 'countdown' ? 0 : G.time - P.lapStart) + (isFinite(P.best) ? ' · Best ' + fmtTime(P.best) : ''));
    H.boost.style.width = (G.boost * 100).toFixed(1) + '%';
    H.boostWrap.classList.toggle('on', P.boosting);
  }
  if (P.wrongT > 1.2 && G.state === 'running' && msgT <= 0) flash('Wrong way', 0.6, 'bad');
}

// ---------- camera ----------
const camS = { ang: 0, orbit: 0, y: 3.3 };
function viewShift() {
  const W = canvas.clientWidth, Hh = canvas.clientHeight, m = $('menu');
  if (m.hidden || !W || !Hh) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); return; }
  if (m.offsetTop < 2) camera.setViewOffset(W, Hh, W / 2 - (m.offsetWidth + (W - m.offsetWidth) / 2), 0, W, Hh);
  else camera.setViewOffset(W, Hh, 0, Hh / 2 - m.offsetTop / 2, W, Hh);
}
function updateCamera(dt) {
  const c = P;
  if (G.state === 'menu' || G.state === 'finished' || G.state === 'boot') {
    camS.orbit += dt * 0.16;
    const r = 10.5, tx = c.x + Math.sin(c.h + camS.orbit) * r, tz = c.z + Math.cos(c.h + camS.orbit) * r;
    const k = camS.snap ? 1 : ease(dt, 3); camS.snap = false;
    camera.position.x += (tx - camera.position.x) * k; camera.position.z += (tz - camera.position.z) * k;
    camera.position.y += (3.0 - camera.position.y) * k;
    camera.lookAt(c.x, 0.8, c.z);
    if (camera.fov !== 48) { camera.fov = 48; camera.updateProjectionMatrix(); }
    viewShift();
    camS.ang = c.h;
    return;
  }
  if (camera.view && camera.view.enabled) camera.clearViewOffset();
  const sp = c.speed;
  let ta = c.h;
  if (sp > 3 && c.vF > 0) ta = c.h + wrapA(Math.atan2(c.vx, c.vz) - c.h) * 0.6;
  camS.ang += wrapA(ta - camS.ang) * ease(dt, 6);
  const close = settings.cam === 1;
  const dist = (close ? 6.4 : 9.2) + Math.min(sp, 80) * 0.035, hgt = close ? 2.2 : 3.3;
  camS.y += (hgt - camS.y) * ease(dt, 4);
  let x = c.x - Math.sin(camS.ang) * dist, z = c.z - Math.cos(camS.ang) * dist, y = camS.y;
  if (G.shake > 0.01) { x += (Math.random() - 0.5) * G.shake * 0.8; y += (Math.random() - 0.5) * G.shake * 0.5; z += (Math.random() - 0.5) * G.shake * 0.8; G.shake *= Math.exp(-dt * 5); }
  camera.position.set(x, y, z);
  camera.lookAt(c.x + Math.sin(camS.ang) * 4, 1.0, c.z + Math.cos(camS.ang) * 4);
  const fov = 60 + Math.min(sp, 85) * 0.2 + (c.boosting ? 6 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * ease(dt, 4); camera.updateProjectionMatrix(); }
}

// ---------- visuals per frame ----------
function poseMesh(m, x, z, h, vF, steer, roll, dt) {
  m.root.position.set(x, 0, z); m.root.rotation.y = h;
  m.body.rotation.z = roll;
  const rv = vF * dt;
  m.wheels.forEach(w => { w.spin.rotation.x += rv / w.rad; });
  m.wheels[0].pivot.rotation.y = m.wheels[1].pivot.rotation.y = -steer * 0.42;
}
function wheelFx(c, slip, dt, col, dusty) {
  const sh = Math.sin(c.h), ch = Math.cos(c.h);
  const rx = -ch, rz = sh;
  const bx = c.x - sh * 1.55, bz = c.z - ch * 1.55;
  const L = [bx - rx * 0.97, bz - rz * 0.97], R = [bx + rx * 0.97, bz + rz * 0.97];
  if (slip > 0.12 && c.speed > 3) {
    if (!dusty) {
      if (c.skL) { if (Math.hypot(L[0] - c.skL[0], L[1] - c.skL[1]) > 0.5) { addSkid(c.skL[0], c.skL[1], L[0], L[1]); c.skL = L; } } else c.skL = L;
      if (c.skR) { if (Math.hypot(R[0] - c.skR[0], R[1] - c.skR[1]) > 0.5) { addSkid(c.skR[0], c.skR[1], R[0], R[1]); c.skR = R; } } else c.skR = R;
    } else c.skL = c.skR = null;
    const n = slip * dt * 55;
    for (let k = 0; k < 2; k++) {
      const w = k ? R : L;
      let cnt = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      while (cnt-- > 0) spawnSmoke(w[0], 0.4, w[1], c.vx || 0, c.vz || 0, 0.4 + slip * 0.6, col, slip > 0.6);
    }
  } else { c.skL = c.skR = null; }
}
function updateVisuals(dt) {
  const T = G.track; if (!T || !playerMesh) return;
  const roll = clamp(-P.yaw * P.speed * 0.0016, -0.06, 0.06);
  poseMesh(playerMesh, P.x, P.z, P.h, G.state === 'running' ? P.vF : 0, P.steer, roll, dt);
  playerMesh.flame.visible = P.boosting; if (P.boosting) playerMesh.flame.scale.set(1, 1, 0.7 + Math.random() * 0.6);
  const live = G.state === 'running' || G.state === 'countdown';
  if (live) {
    let slip = P.slip;
    if (G.state === 'countdown' && inp.throttle > 0) slip = 0;
    if (G.state === 'running' && inp.throttle > 0.9 && P.speed < 14 && P.speed > 0.5) slip = Math.max(slip, 0.5 * (1 - P.speed / 14));
    if (P.off && P.speed > 8) wheelFx(P, 0.55, dt, dustColor, true); else wheelFx(P, slip, dt, smokeColor, false);
  }
  if (G.mode === 'race') AIS.forEach(a => {
    poseMesh(a.mesh, a.x, a.z, a.h, G.state === 'running' ? a.v : 0, clamp(-a.kap * 9 + a.slide * 1.4, -1, 1), clamp(-a.slide * 0.08, -0.05, 0.05), dt);
    if (live) wheelFx(a, clamp((Math.abs(a.slide) - 0.18) * 2.4, 0, 1) * Math.min(1, a.v / 10), dt, smokeColor, false);
  });
  // lights + shadow follow the player
  sun.position.set(P.x + sunDir.x, sunDir.y, P.z + sunDir.z); sun.target.position.set(P.x, 0, P.z);
  carFill.position.set(P.x, 7, P.z);
}

// ---------- audio per frame ----------
function updateAudio() {
  if (!AU.ctx || !AU.lp) return;
  const t = AU.ctx.currentTime, live = G.state === 'running' || G.state === 'countdown';
  const kmh = P.speed * 3.6, gr = gearOf(kmh);
  let rpm = 4200 + gr.f * 7600;
  if (G.state === 'countdown') rpm = 4000 + inp.throttle * 7500;
  const f = 38 + rpm / 24;
  AU.o1.frequency.setTargetAtTime(f, t, 0.03); AU.o2.frequency.setTargetAtTime(f * 0.5, t, 0.03);
  AU.lp.frequency.setTargetAtTime(400 + rpm * 0.14 + (P.boosting ? 600 : 0), t, 0.05);
  AU.eg.gain.setTargetAtTime(live ? 0.045 + 0.08 * inp.throttle : 0, t, 0.08);
  const sq = live && G.state === 'running' ? clamp(P.slip, 0, 1) * (P.off ? 0.2 : 1) : 0;
  AU.sg.gain.setTargetAtTime(sq * 0.11, t, 0.05);
  AU.sq.frequency.setTargetAtTime(900 + Math.abs(P.beta) * 260, t, 0.05);
}

// ---------- game flow ----------
function ensureTrack(id) {
  if (G.track && G.track.def.id === id) return;
  G.track = TD[id]; buildTrackScene(G.track); clearSkids(); clearSmoke();
}
function buildPlayerMesh() {
  if (playerMesh) scene.remove(playerMesh.root);
  playerMesh = makeCar(COLORS[settings.color][1], '#ffe14d'); scene.add(playerMesh.root);
}
function stageMenuCar() {
  ensureTrack(settings.track);
  placeCar(P, 2, 0); camS.snap = true;
  AIS.forEach(a => { a.mesh.root.visible = false; });
  G.mode = settings.mode;
}
function setupRun() {
  ensureTrack(settings.track); clearSkids(); clearSmoke();
  G.mode = settings.mode; G.assist = settings.assist; G.rivals = settings.rivals;
  G.time = 0; G.cd = 0; G.goAt = 3.3 + 0.2 + Math.random() * 0.6; G.score = 0; G.chain = null; G.bestChain = 0; G.boost = 0.25; G.shake = 0; G.results = null; G.lit = 0;
  Object.assign(P, newCar());
  const T = G.track;
  if (G.mode === 'race') {
    makeAIs();
    AIS.forEach((a, i) => { const g = gridSlot(T, i); placeAI(a, g.idx, g.lat); a.skill = 1 + (2 - i) * 0.012 + (Math.random() - 0.5) * 0.02; a.mesh.root.visible = true; });
    const g = gridSlot(T, 5); placeCar(P, g.idx, g.lat);
  } else {
    AIS.forEach(a => { a.mesh.root.visible = false; });
    placeCar(P, (T.N - 4) % T.N, 0);
  }
  camS.ang = P.h; camS.y = 3.3;
  gantryLights.forEach(m => m.color.set(0x3a1010));
  H.lights.querySelectorAll('i').forEach(i => i.classList.remove('on'));
  H.lights.hidden = false;
  setText(H.tag, MODES[G.mode].name + ' · ' + T.def.name + (G.assist === 'pro' ? ' · Pro' : '') + (G.mode === 'race' ? ' · ' + RIVAL_LV[G.rivals].name + ' rivals' : ''));
  H.boostWrap.hidden = G.mode !== 'race'; H.tBoost.hidden = G.mode !== 'race';
  G.state = 'countdown';
}
function startGame() {
  initAudio();
  settings.name = ($('name').value || '').trim().slice(0, 16); saveSettings();
  $('menu').hidden = true; $('results').hidden = true; $('pause').hidden = true; $('board').hidden = true; $('help').hidden = true;
  H.hud.hidden = false; touchEl.hidden = !isTouch;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  try { canvas.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  setupRun();
}
function pauseGame() { if (G.state !== 'running' && G.state !== 'countdown') return; G.prev = G.state; G.state = 'paused'; $('pause').hidden = false; setTimeout(() => $('pResume').focus(), 0); }
function resumeGame() { if (G.state !== 'paused') return; $('pause').hidden = true; G.state = G.prev || 'running'; for (const k in keys) keys[k] = false; initAudio(); try { canvas.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
function toMenu() {
  G.state = 'menu'; $('pause').hidden = true; $('results').hidden = true; H.hud.hidden = true; touchEl.hidden = true; H.lights.hidden = true;
  $('menu').hidden = false; stageMenuCar(); renderMenu();
}
function resetToTrack() {
  locate(P, true); const s = G.track.S[P.idx];
  P.x = s.x; P.z = s.z; P.h = s.ang; P.vx = P.vz = 0; P.yaw = 0; P.drift = 0; P.d = 0; P.skL = P.skR = null;
  if (G.mode === 'drift' && G.chain) loseChain('Reset');
}
function countdown(dt) {
  G.cd += dt;
  const lit = Math.min(5, Math.floor(G.cd / 0.62));
  if (lit !== G.lit && G.cd < G.goAt) {
    G.lit = lit;
    H.lights.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < lit));
    gantryLights.forEach((m, i) => m.color.set(i < lit ? 0xff2a1a : 0x3a1010));
    if (lit > 0) beep(520, 0.16, 0.2);
  }
  if (G.cd >= G.goAt) {
    G.state = 'running'; G.time = 0; P.lapStart = 0;
    H.lights.querySelectorAll('i').forEach(el => el.classList.remove('on'));
    gantryLights.forEach(m => m.color.set(0x3a1010));
    setTimeout(() => { if (G.state !== 'countdown') H.lights.hidden = true; }, 700);
    beep(1040, 0.4, 0.25); flash('Go!', 0.9, 'good');
  }
}
function fixedUpdate(dt) {
  if (G.state === 'countdown') { countdown(dt); return; }
  if (G.state !== 'running') return;
  G.time += dt;
  P.boosting = G.mode === 'race' && inp.boost && G.boost > 0.01 && inp.throttle > 0;
  if (P.boosting) G.boost = Math.max(0, G.boost - dt * 0.3);
  stepPlayer(P, dt);
  if (G.mode === 'drift') {
    updateDrift(dt);
    if (G.time >= DRIFT_TIME) finishDrift();
  } else {
    if (Math.abs(P.beta) > 0.2 && P.vF > 9 && !P.off) G.boost = Math.min(1, G.boost + Math.abs(P.beta) * P.speed * dt * 0.0035);
    AIS.forEach(a => stepAI(a, dt));
    collideCars();
    const lapI = Math.floor(P.total / G.track.N);
    if (lapI > P.laps) {
      const lt = G.time - P.lapStart; P.lapStart = G.time; P.laps = lapI;
      const isBest = lt < P.best; P.best = Math.min(P.best, lt);
      if (P.laps >= LAPS) finishRace();
      else flash(P.laps === LAPS - 1 ? 'Final lap' : 'Lap ' + (P.laps + 1) + ' · ' + fmtTime(lt) + (isBest && P.laps > 1 ? ' best' : ''), 1.6, 'good');
    }
  }
}
function finishDrift() {
  if (G.chain) bankChain();
  endRun({ mode: 'drift', value: G.score, pos: 0, big: fmtInt(G.score), sub: 'points · best single slide ' + fmtInt(G.bestChain) });
}
function finishRace() {
  const pos = positionOf();
  flash(pos === 1 ? 'You win!' : 'Finished P' + pos, 2, 'good');
  endRun({ mode: 'race', value: Math.round(G.time * 1000), pos, big: 'P' + pos, sub: 'Race ' + fmtTime(G.time) + ' · best lap ' + fmtTime(P.best) });
}
function endRun(r) {
  G.state = 'finished'; camS.orbit = Math.PI * 0.85;
  P.vx = P.vz = 0; P.speed = 0; P.boosting = false;
  const name = settings.name || 'Driver';
  const prev = entries(r.mode, settings.track).find(e => slug(e.name) === slug(name));
  const isPB = r.value > 0 && (!prev || better(r.mode, r.value, prev.value));
  const entry = { mode: r.mode, track: settings.track, name, value: r.value, pos: r.pos, assist: G.assist, rivals: r.mode === 'race' ? G.rivals : '', color: settings.color, at: Date.now() };
  G.results = { mode: r.mode, track: settings.track, name };
  if (r.value > 0) submitScore(entry);
  setTimeout(() => {
    if (G.state !== 'finished') return;
    H.hud.hidden = true; touchEl.hidden = true;
    setText($('rTitle'), r.mode === 'drift' ? 'Time\u2019s up' : (r.pos === 1 ? 'Victory' : 'Race finished'));
    setText($('rBig'), r.big); setText($('rSub'), r.sub + ' · ' + G.track.def.name);
    $('rPB').hidden = !isPB;
    $('results').hidden = false; renderBoards();
    setTimeout(() => $('rRetry').focus(), 0);
  }, 1300);
}

// ---------- menu ----------
function renderMenu() {
  $('name').value = settings.name;
  $('modes').innerHTML = Object.keys(MODES).map(k => '<button class="opt" data-v="' + k + '" aria-pressed="' + (settings.mode === k) + '"><b>' + MODES[k].name + '</b><span>' + MODES[k].desc + '</span></button>').join('');
  $('tracks').innerHTML = TRACKS.map(t => '<button class="opt trk" data-v="' + t.id + '" aria-pressed="' + (settings.track === t.id) + '">' + trackSVG(TD[t.id]) + '<b>' + t.name + '</b><span>' + (TD[t.id].len / 1000).toFixed(1) + ' km · ' + t.note + '</span></button>').join('');
  $('swatches').innerHTML = COLORS.map((c, i) => '<button class="sw" data-v="' + i + '" aria-label="' + c[0] + '" title="' + c[0] + '" aria-pressed="' + (settings.color === i) + '" style="background:' + c[1] + '"></button>').join('');
  $('assist').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === settings.assist));
  setText($('assistHint'), ASSIST[settings.assist].hint);
  $('rivalsWrap').hidden = settings.mode !== 'race';
  $('rivals').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === settings.rivals));
  setText($('rivalsHint'), RIVAL_LV[settings.rivals].hint);
  setText($('start'), MODES[settings.mode].start);
}
function focusIn(id, v) { const b = $(id).querySelector('[data-v="' + v + '"]'); if (b) b.focus(); }
function bindMenu() {
  $('modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.mode = b.dataset.v; saveSettings(); renderMenu(); G.mode = settings.mode; focusIn('modes', settings.mode); });
  $('tracks').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.track = b.dataset.v; saveSettings(); renderMenu(); stageMenuCar(); focusIn('tracks', settings.track); });
  $('swatches').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.color = +b.dataset.v; saveSettings(); renderMenu(); playerMesh.paint.color.set(COLORS[settings.color][1]); focusIn('swatches', settings.color); });
  $('assist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.assist = b.dataset.v; saveSettings(); renderMenu(); focusIn('assist', settings.assist); });
  $('rivals').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; settings.rivals = b.dataset.v; saveSettings(); renderMenu(); focusIn('rivals', settings.rivals); });
  $('name').addEventListener('input', () => { settings.name = $('name').value.slice(0, 16); saveSettings(); });
  $('start').addEventListener('click', startGame);
  $('openBoard').addEventListener('click', () => { boardSel.mode = settings.mode; boardSel.track = settings.track; $('board').hidden = false; renderBoards(); $('bClose').focus(); });
  $('openHelp').addEventListener('click', () => { $('help').hidden = false; $('hClose').focus(); });
  $('bClose').addEventListener('click', () => { $('board').hidden = true; $('openBoard').focus(); });
  $('hClose').addEventListener('click', () => { $('help').hidden = true; $('openHelp').focus(); });
  ['board', 'help'].forEach(id => $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).hidden = true; }));
  $('bTrack').innerHTML = TRACKS.map(t => '<button data-v="' + t.id + '">' + t.name + '</button>').join('');
  $('bMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; boardSel.mode = b.dataset.v; renderBoards(); });
  $('bTrack').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; boardSel.track = b.dataset.v; renderBoards(); });
  $('pResume').addEventListener('click', resumeGame);
  $('pRestart').addEventListener('click', () => { $('pause').hidden = true; startGame(); });
  $('pQuit').addEventListener('click', toMenu);
  $('pSound').addEventListener('click', () => { initAudio(); setMuted(!settings.muted); });
  $('rRetry').addEventListener('click', startGame);
  $('rMenu').addEventListener('click', toMenu);
  $('pauseBtn').addEventListener('click', () => { if (G.state === 'paused') resumeGame(); else pauseGame(); });
  addEventListener('keydown', e => { if (e.code === 'Escape') { if (!$('board').hidden) $('board').hidden = true; if (!$('help').hidden) $('help').hidden = true; } });
}

// ---------- loop ----------
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
  H.hud.classList.toggle('touchmode', isTouch);
}
addEventListener('resize', resize);
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  readInput(dt);
  if (G.state === 'running' || G.state === 'countdown') { acc += dt; let n = 0; while (acc >= STEP && n < 20) { fixedUpdate(STEP); acc -= STEP; n++; } } else acc = 0;
  updateVisuals(dt); updateSmoke(dt); updateCamera(dt); updateHUD(dt); updateAudio();
  if (!H.hud.hidden) drawMini();
  smokeMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  renderer.render(scene, camera);
}

// ---------- boot ----------
let booted = false;
function boot(data) {
  if (booted) return; booted = true;
  if (data && data.settings) settings = cleanSettings(data.settings);
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(() => ({ settings })); } catch (e) { /* ignore */ } }
  bindMenu(); renderMenu(); setMuted(settings.muted);
  buildPlayerMesh(); stageMenuCar();
  resize();
  G.state = 'menu'; $('menu').hidden = false; loading.hidden = true;
  requestAnimationFrame(t => { last = t; frame(t); });
  initDB();
  // test hook: run the simulation without waiting for real frames
  window.apexDrift = { G, P, AIS, TD, inp, settings: () => settings,
    sim(sec, fn) {
      const out = [], n = Math.round(sec / STEP);
      for (let i = 0; i < n; i++) {
        if (fn) fn(inp, P, G);
        if (G.state === 'running' || G.state === 'countdown') fixedUpdate(STEP);
        if (i % 4 === 0) { updateVisuals(STEP * 4); updateSmoke(STEP * 4); }
        if (i % 60 === 0) out.push([G.state[0], +G.time.toFixed(1), Math.round(P.speed * 3.6), Math.round(P.beta * 57.3), +P.d.toFixed(1), +P.drift.toFixed(2), G.score, G.chain ? Math.round(G.chain.pts) : 0, P.laps, positionOf()]);
      }
      updateCamera(0.016); updateHUD(0.016); drawMini(); renderer.render(scene, camera);
      return out;
    } };
}
function go() {
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.ready === 'function') { try { hot.ready(d => boot(d || {})); } catch (e) { boot({}); } setTimeout(() => boot({}), 1500); }
  else boot((hot && hot.data) || {});
}
const fontsReady = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('italic 800 64px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontsReady.then(go, go);
})();
