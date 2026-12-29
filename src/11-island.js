/* ============ Elementals Regime: the island (terrain, biomes, scatter, water, sky, shrines, wildlife) ============ */
const ISL = { on: false, SN: { x: 0, z: -165 }, VO: { x: 0, z: 165 }, FO: { x: -165, z: 0 }, DE: { x: 165, z: 0 }, WATER: -2 };
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash2(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) { return vnoise(x, z) * 0.55 + vnoise(x * 2.03 + 17, z * 2.03 + 5) * 0.3 + vnoise(x * 4.1 + 3, z * 4.1 + 11) * 0.15; }
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));

/* zone weights 0..1 at a point: snow / forest / desert / volcano */
function zoneW(x, z) {
  const s = 92;
  return { sn: gauss(Math.hypot(x - ISL.SN.x, z - ISL.SN.z), s), fo: gauss(Math.hypot(x - ISL.FO.x, z - ISL.FO.z), s), de: gauss(Math.hypot(x - ISL.DE.x, z - ISL.DE.z), s), vo: gauss(Math.hypot(x - ISL.VO.x, z - ISL.VO.z), s) };
}
const ZONE_NAMES = { sn: 'FROSTPEAK', fo: 'GREENWOOD', de: 'SUNSCAR DESERT', vo: 'EMBER CRATER' };
function zoneAt(x, z) { const w = zoneW(x, z); let k = 'hub', b = 0.28; for (const q in w) if (w[q] > b) { b = w[q]; k = q; } return k; }

const HF = { n: 200, half: 300, d: null };
function terrainH(x, z) {   // runtime height: bilinear on the same 3 m grid the mesh is built from (so physics matches what you see)
  if (!ISL.on) return 0; if (!HF.d) return terrainRaw(x, z);
  const n = HF.n, k = n / (HF.half * 2), u = clamp((x + HF.half) * k, 0, n - 0.001), v = clamp((z + HF.half) * k, 0, n - 0.001), i = u | 0, j = v | 0, fu = u - i, fv = v - j, w = n + 1, d = HF.d, a = d[j * w + i], b = d[j * w + i + 1], c = d[(j + 1) * w + i], e = d[(j + 1) * w + i + 1];
  return a + (b - a) * fu + (c - a) * fv + (a - b - c + e) * fu * fv;
}
function terrainRaw(x, z) {
  const r = Math.hypot(x, z);
  const rag = (vnoise(x * 0.012 + 9, z * 0.012 + 4) - 0.5) * 70;
  const m = 1 - sst(175, 255, r + rag);                         // 1 inland → 0 at sea
  const w = zoneW(x, z);
  let land = 3 + (fbm(x * 0.009, z * 0.009) - 0.5) * 14 + (fbm(x * 0.035 + 50, z * 0.035) - 0.5) * 3;
  land += w.fo * (fbm(x * 0.02 + 7, z * 0.02) - 0.3) * 16;     // rolling forest hills
  land += w.de * (Math.sin(x * 0.045 + z * 0.018) * 2.4 + Math.sin(z * 0.07 - x * 0.01) * 1.5);   // dunes
  const sd = Math.hypot(x - ISL.SN.x, z - ISL.SN.z);
  land += 44 * Math.pow(Math.max(0, 1 - sd / 100), 1.5) * (0.55 + 0.9 * fbm(x * 0.022 + 2, z * 0.022));   // snow mountain
  const vd = Math.hypot(x - ISL.VO.x, z - ISL.VO.z);
  land += 40 * Math.pow(Math.max(0, 1 - vd / 118), 1.25) - 20 * (1 - sst(6, 22, vd));   // volcano with crater
  land = Math.max(0.4, land);
  const hub = 1 - sst(26, 70, r); land = land * (1 - hub) + 0 * hub;   // flat meadow at the crossroads
  const c = sst(0.0, 0.34, m);
  return -8 + (land + 8) * c;
}

let ISLAND = null;
function slopeAt(x, z) { const e = 1.5; return Math.hypot(terrainH(x + e, z) - terrainH(x - e, z), terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e); }

function terrainColor(x, z, h, sl, out) {
  const w = zoneW(x, z), r = Math.hypot(x, z), hubK = 0.18 + (1 - sst(30, 75, r)) * 1.2;
  const C = { sn: [0.91, 0.95, 0.98], fo: [0.27, 0.52, 0.2], de: [0.87, 0.71, 0.42], vo: [0.26, 0.21, 0.21], hub: [0.45, 0.72, 0.32] };
  let sum = hubK + w.sn + w.fo + w.de + w.vo, rr = 0, gg = 0, bb = 0;
  const add = (c, k) => { rr += c[0] * k; gg += c[1] * k; bb += c[2] * k; };
  add(C.hub, hubK); add(C.sn, w.sn); add(C.fo, w.fo); add(C.de, w.de); add(C.vo, w.vo); rr /= sum; gg /= sum; bb /= sum;
  const n = (vnoise(x * 0.09, z * 0.09) - 0.5) * 0.12; rr += n; gg += n; bb += n;
  const rock = w.sn > 0.4 ? [0.55, 0.58, 0.63] : [0.49, 0.45, 0.41], rk = sst(0.55, 1.05, sl) * (w.sn > 0.4 && h < 14 ? 0.5 : 1);
  rr += (rock[0] - rr) * rk; gg += (rock[1] - gg) * rk; bb += (rock[2] - bb) * rk;
  const sn = w.sn * sst(10, 22, h) * (1 - sst(0.7, 1.2, sl)); rr += (0.95 - rr) * sn; gg += (0.97 - gg) * sn; bb += (1 - bb) * sn;   // snowcaps
  const sand = 1 - sst(0.6, 2.4, h); rr += (0.91 - rr) * sand; gg += (0.85 - gg) * sand; bb += (0.64 - bb) * sand;                  // beaches
  const deep = 1 - sst(-4.5, -1.2, h); rr += (0.28 - rr) * deep * 0.8; gg += (0.45 - gg) * deep * 0.8; bb += (0.55 - bb) * deep * 0.8;
  const vd = Math.hypot(x - ISL.VO.x, z - ISL.VO.z); if (vd < 13) { const k = 1 - sst(4, 13, vd); rr += (1 - rr) * k; gg += (0.4 - gg) * k; bb += (0.1 - bb) * k; }   // lava floor
  out[0] = rr; out[1] = gg; out[2] = bb;
}

function srand(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---- the zone anchors: shrines + enemy camps are placed once, deterministic ---- */
function pickSpot(rng, cx, cz, rad, minH, maxSl, tries) {
  for (let i = 0; i < (tries || 60); i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, h = terrainH(x, z);
    if (h > minH && slopeAt(x, z) < maxSl) return { x, z, y: h };
  }
  return { x: cx, z: cz, y: terrainH(cx, cz) };
}

function buildIsland() {
  ISL.on = true;
  const S = W.scene, grp = new THREE.Group(); S.add(grp); ISLAND = { grp, shrines: [], camps: [], crit: [], tick: 0 };
  /* terrain mesh */
  const SZ = 300, N = 200, geo = new THREE.PlaneGeometry(SZ * 2, SZ * 2, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), tmp = [0, 0, 0];
  HF.d = null; const hd = new Float32Array((N + 1) * (N + 1));   // sample the height field once; everything else reads this grid
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) hd[j * (N + 1) + i] = terrainRaw(-SZ + i * (SZ * 2 / N), -SZ + j * (SZ * 2 / N));
  HF.d = hd;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = terrainH(x, z); pos.setY(i, h);
    terrainColor(x, z, h, slopeAt(x, z), tmp); col[i * 3] = tmp[0]; col[i * 3 + 1] = tmp[1]; col[i * 3 + 2] = tmp[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ter = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradTex() })); ter.receiveShadow = true; grp.add(ter);
  /* water */
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshToonMaterial({ color: '#2f86b8', transparent: true, opacity: 0.82, gradientMap: gradTex() }));
  wm.rotation.x = -Math.PI / 2; wm.position.y = ISL.WATER; grp.add(wm); ISLAND.water = wm;
  /* sky dome that follows the camera */
  const sg = new THREE.SphereGeometry(700, 20, 12), sc = new Float32Array(sg.attributes.position.count * 3), top = new THREE.Color('#3f7fd0'), hor = new THREE.Color('#d9ecf7'), c3 = new THREE.Color();
  for (let i = 0; i < sg.attributes.position.count; i++) { const k = clamp(sg.attributes.position.getY(i) / 700, 0, 1); c3.copy(hor).lerp(top, Math.pow(k, 0.55)); sc[i * 3] = c3.r; sc[i * 3 + 1] = c3.g; sc[i * 3 + 2] = c3.b; }
  sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; S.add(sky); ISLAND.sky = sky;
  const sun = new THREE.Mesh(new THREE.CircleGeometry(34, 24), new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false, depthWrite: false })); sun.position.set(-300, 330, 260); sun.lookAt(0, 0, 0); sky.add(sun);
  /* clouds: a few flat toon puffs drifting */
  ISLAND.clouds = []; const cm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, fog: false });
  const rngC = srand(77);
  for (let i = 0; i < 16; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(GS, cm); b.scale.set(14 + rngC() * 10, 5 + rngC() * 3, 10 + rngC() * 6); b.position.set(k * 12 - 18, rngC() * 3, rngC() * 8 - 4); c.add(b); } c.position.set((rngC() - 0.5) * 700, 120 + rngC() * 60, (rngC() - 0.5) * 700); S.add(c); ISLAND.clouds.push(c); }

  /* ---- scatter: trees, cacti, rocks (instanced) ---- */
  const rng = srand(2024), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler(), cc = new THREE.Color();
  const trunkG = new THREE.CylinderGeometry(0.28, 0.42, 1, 6), pineG = new THREE.ConeGeometry(1, 1, 7), leafG = new THREE.DodecahedronGeometry(1, 0), cactG = new THREE.CylinderGeometry(0.5, 0.6, 1, 8), rockG = new THREE.DodecahedronGeometry(1, 0);
  const lit = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: gradTex() });
  const pines = [], leafs = [], cacti = [], rocks = [];
  for (let i = 0; i < 9000 && (pines.length < 760 || leafs.length < 240 || cacti.length < 170 || rocks.length < 300); i++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * 250, x = Math.cos(a) * d, z = Math.sin(a) * d, h = terrainH(x, z); if (h < 1.0 || Math.hypot(x, z) < 22) continue;
    const w = zoneW(x, z), sl = slopeAt(x, z), vd = Math.hypot(x - ISL.VO.x, z - ISL.VO.z), q = rng();
    if (sl < 0.62) {
      if (w.sn > 0.35 && h < 24 && q < w.sn * 0.9 && pines.length < 760) pines.push({ x, y: h, z, s: 0.8 + rng() * 0.9, snow: 1 });
      else if (w.fo > 0.3 && q < w.fo * 0.95) { if (rng() < 0.62 && pines.length < 760) pines.push({ x, y: h, z, s: 0.9 + rng() * 1.2, snow: 0 }); else if (leafs.length < 240) leafs.push({ x, y: h, z, s: 0.9 + rng() * 0.9 }); }
      else if (w.de > 0.4 && q < w.de * 0.16 && cacti.length < 170) cacti.push({ x, y: h, z, s: 0.7 + rng() * 1.2 });
      else if (w.sn < 0.3 && w.fo < 0.3 && w.de < 0.3 && vd > 40 && q < 0.05 && leafs.length < 240) leafs.push({ x, y: h, z, s: 0.8 + rng() * 0.6 });
    }
    if (rng() < 0.2 && rocks.length < 300 && h > 0.8 && Math.hypot(x, z) > 30) rocks.push({ x, y: h, z, s: 0.7 + Math.pow(rng(), 2.2) * 4.2, w });
  }
  const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.castShadow = !TOUCH; im.receiveShadow = false; im.frustumCulled = false; grp.add(im); return im; };
  const place = (im, i, x, y, z, sx, sy, sz, ry) => { E.set(0, ry, 0); Q.setFromEuler(E); V.set(x, y, z); Sc.set(sx, sy, sz); M4.compose(V, Q, Sc); im.setMatrixAt(i, M4); };
  const trunks = mk(trunkG, lit('#6b4a2e'), pines.length + leafs.length), pineIM = mk(pineG, lit('#ffffff'), pines.length), leafIM = mk(leafG, lit('#ffffff'), leafs.length), cactIM = mk(cactG, lit('#3f8a52'), cacti.length), rockIM = mk(rockG, lit('#ffffff'), rocks.length);
  let ti = 0;
  pines.forEach((t, i) => {
    const s = t.s; place(trunks, ti++, t.x, t.y + 1.2 * s, t.z, s, 2.6 * s, s, 0); place(pineIM, i, t.x, t.y + 4.2 * s, t.z, 2.1 * s, 6.5 * s, 2.1 * s, rng() * 6);
    cc.set(t.snow ? '#dfeaf2' : '#2f6b32').offsetHSL(0, 0, (rng() - 0.5) * 0.08); pineIM.setColorAt(i, cc);
  });
  leafs.forEach((t, i) => {
    const s = t.s; place(trunks, ti++, t.x, t.y + 1.5 * s, t.z, s * 1.1, 3 * s, s * 1.1, 0); place(leafIM, i, t.x, t.y + 4.2 * s, t.z, 2.1 * s, 1.8 * s, 2.1 * s, rng() * 6);
    cc.set('#5a9e3a').offsetHSL((rng() - 0.5) * 0.05, 0, (rng() - 0.5) * 0.1); leafIM.setColorAt(i, cc);
  });
  cacti.forEach((t, i) => { place(cactIM, i, t.x, t.y + 1.8 * t.s, t.z, 0.9 * t.s, 3.6 * t.s, 0.9 * t.s, 0); });
  rocks.forEach((r, i) => {
    place(rockIM, i, r.x, r.y + r.s * 0.25, r.z, r.s * 1.2, r.s * 0.85, r.s, rng() * 6);
    cc.set(r.w.vo > 0.35 ? '#2b2528' : r.w.de > 0.35 ? '#b9966a' : r.w.sn > 0.35 ? '#8b95a3' : '#7b766e'); rockIM.setColorAt(i, cc);
    if (r.s > 2.2) { const hx = r.s * 0.95; const c = addColl(r.x, r.z, hx * 1.5, hx * 1.5, r.y + r.s * 0.95, null); c.bot = r.y - 3; }
  });
  [trunks, pineIM, leafIM, cactIM, rockIM].forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });

  /* ---- lava in the crater ---- */
  const lava = new THREE.Mesh(new THREE.CircleGeometry(11, 24), new THREE.MeshBasicMaterial({ color: '#ff5a14', fog: false })); lava.rotation.x = -Math.PI / 2; lava.position.set(ISL.VO.x, terrainH(ISL.VO.x, ISL.VO.z) + 0.4, ISL.VO.z); grp.add(lava); ISLAND.lava = lava;
  const lglow = new THREE.PointLight('#ff6a20', 2.2, 70); lglow.position.set(lava.position.x, lava.position.y + 4, lava.position.z); grp.add(lglow);

  /* ---- shrines: one per zone, a glowing beam you can see from far away ---- */
  const rs = srand(99), SH = [
    { z: 'sn', el: 'water', name: 'TIDE SHRINE', col: '#6cc4ff', at: pickSpot(rs, 18, -105, 14, 2, 0.35), up: '+40 max HP' },
    { z: 'fo', el: 'earth', name: 'ROOT SHRINE', col: '#9be05a', at: pickSpot(rs, -118, 28, 14, 2, 0.35), up: '+18% power damage' },
    { z: 'de', el: 'wind', name: 'GALE SHRINE', col: '#f4f0c8', at: pickSpot(rs, 122, -22, 14, 2, 0.35), up: '+25% flow regen' },
    { z: 'vo', el: 'fire', name: 'EMBER SHRINE', col: '#ff8a2a', at: pickSpot(rs, -22, 112, 14, 2, 0.35), up: '+30% rifle damage' },
  ];
  for (const s of SH) {
    const g = new THREE.Group(), y = s.at.y; g.position.set(s.at.x, y, s.at.z);
    const base = solid(GC, toonMat('#8b8579'), 4.2, 1.0, 4.2, 0.06); base.position.y = 0.1; g.add(base);
    for (let k = 0; k < 4; k++) { const p = solid(GB, toonMat('#a49d90'), 0.6, 3.2, 0.6, 0.05); const a = k * TAU / 4 + 0.78; p.position.set(Math.cos(a) * 1.9, 1.6, Math.sin(a) * 1.9); g.add(p); }
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: s.col })); cr.position.y = 2.6; cr.scale.y = 1.5; g.add(cr);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.6, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 45; g.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.0, 40), new THREE.MeshBasicMaterial({ color: s.col, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.7; g.add(ring);
    S.add(g); Object.assign(s, { g, cr, beam, ring, x: s.at.x, zz: s.at.z, y, prog: 0, done: false }); ISLAND.shrines.push(s);
  }

  /* ---- enemy camps: 3 per zone, bots spawn near them when the player gets close ---- */
  const rc = srand(555), ZC = [['sn', ISL.SN, 'water', 70], ['fo', ISL.FO, 'earth', 70], ['de', ISL.DE, 'wind', 70], ['vo', ISL.VO, 'fire', 62]];
  for (const [z, c, el, rad] of ZC) for (let i = 0; i < 3; i++) {
    const sp = pickSpot(rc, c.x * 0.8, c.z * 0.8, rad, 1.5, 0.3, 80);
    { const l = Math.hypot(sp.x, sp.z); if (l < 90) { sp.x = sp.x / l * 95; sp.z = sp.z / l * 95; sp.y = terrainH(sp.x, sp.z); } }   // keep the crossroads safe
    if (z === 'vo' && Math.hypot(sp.x - ISL.VO.x, sp.z - ISL.VO.z) < 30) { sp.x += 30; sp.z -= 30; sp.y = terrainH(sp.x, sp.z); }
    if (z === 'sn' && sp.y > 18) { sp.z += 40; sp.y = terrainH(sp.x, sp.z); }
    ISLAND.camps.push({ z, el, x: sp.x, zz: sp.z, n: 2 + (i === 2 ? 1 : 0), bots: [], cool: 0 });
    /* a small fire pit marks the camp */
    const fp = solid(GC, toonMat('#3a332e'), 1.2, 0.3, 1.2, 0.05); fp.position.set(sp.x, terrainH(sp.x, sp.z) + 0.1, sp.z); grp.add(fp);
    const fl = new THREE.Mesh(GK, new THREE.MeshBasicMaterial({ color: '#ff9a2a' })); fl.scale.set(0.5, 1.1, 0.5); fl.position.set(sp.x, terrainH(sp.x, sp.z) + 0.8, sp.z); grp.add(fl);
  }

  /* ---- wildlife: wandering animals that bolt when you get close ---- */
  const rw = srand(31), KIND = [['fo', '#a0693b', 11], ['sn', '#f2f4f7', 8], ['de', '#c9a15d', 9]];
  for (const [z, colr, n] of KIND) for (let i = 0; i < n; i++) {
    const c = z === 'fo' ? ISL.FO : z === 'sn' ? ISL.SN : ISL.DE, sp = pickSpot(rw, c.x * 0.75, c.z * 0.75, 65, 1.5, 0.25, 50);
    const a = new THREE.Group(), mat = toonMat(colr), body = solid(GS, mat, 0.55, 0.45, 0.95, 0.03), neck = solid(GS, mat, 0.22, 0.45, 0.22, 0.03), head = solid(GS, mat, 0.2, 0.2, 0.34, 0.03);
    body.position.y = 1.0; neck.position.set(0, 1.35, 0.65); neck.rotation.x = 0.6; head.position.set(0, 1.62, 0.92); a.add(body, neck, head);
    const legs = []; for (const [lx, lz] of [[-0.25, 0.55], [0.25, 0.55], [-0.25, -0.55], [0.25, -0.55]]) { const l = new THREE.Group(), lm = solid(GC, mat, 0.08, 0.9, 0.08, 0.02); lm.position.y = -0.45; l.add(lm); l.position.set(lx, 0.95, lz); a.add(l); legs.push(l); }
    a.position.set(sp.x, sp.y, sp.z); grp.add(a); ISLAND.crit.push({ g: a, legs, x: sp.x, z: sp.z, hx: sp.x, hz: sp.z, ry: rw() * TAU, sp: 0, ph: rw() * 6, tm: 0, zone: z });
  }
  /* ---- birds circling high ---- */
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.5, -1.6, 0, -0.4, 0, 0.1, -0.1, 0, 0, 0.5, 0, 0.1, -0.1, 1.6, 0, -0.4]), 3)); bg.computeVertexNormals();
  ISLAND.birds = []; const bm = new THREE.MeshBasicMaterial({ color: '#1d2430', side: THREE.DoubleSide });
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(bg, bm); b.userData = { cx: (Math.random() - 0.5) * 360, cz: (Math.random() - 0.5) * 360, r: 20 + Math.random() * 40, a: Math.random() * TAU, sp: 0.15 + Math.random() * 0.2, h: 28 + Math.random() * 30 }; grp.add(b); ISLAND.birds.push(b); }
  /* ---- falling snow around the camera (only visible on the mountain) ---- */
  const SN = 420, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp[i * 3] = (Math.random() - 0.5) * 50; sp[i * 3 + 1] = Math.random() * 30; sp[i * 3 + 2] = (Math.random() - 0.5) * 50; }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  ISLAND.snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.28, transparent: true, opacity: 0.85, depthWrite: false })); ISLAND.snow.frustumCulled = false; ISLAND.snow.visible = false; S.add(ISLAND.snow);
}

/* per-frame life of the island: sky/cloud/bird/water motion, shrine spin, wildlife, snow, lighting that follows the player */
function updateIsland(dt, px, pz) {
  const I = ISLAND; if (!I) return; const t = G.t;
  I.sky.position.copy(W.cam.position);
  for (const c of I.clouds) { c.position.x += dt * 2.2; if (c.position.x > 400) c.position.x = -400; }
  for (const b of I.birds) { const u = b.userData; u.a += dt * u.sp; b.position.set(u.cx + Math.cos(u.a) * u.r, u.h + Math.sin(u.a * 3) * 2, u.cz + Math.sin(u.a) * u.r); b.rotation.y = -u.a; b.scale.y = 1; b.rotation.z = Math.sin(t * 7 + u.a * 9) * 0.35; }
  I.water.position.y = ISL.WATER + Math.sin(t * 0.8) * 0.12;
  I.lava.material.color.setHSL(0.045 + Math.sin(t * 2) * 0.01, 1, 0.5 + Math.sin(t * 3.1) * 0.06);
  for (const s of I.shrines) {
    s.cr.rotation.y += dt * (s.done ? 0.6 : 1.6); s.cr.position.y = 2.6 + Math.sin(t * 1.6 + s.x) * 0.25; s.ring.rotation.z += dt * 0.5;
    s.beam.material.opacity = s.done ? 0.07 : 0.22 + s.prog * 0.3 + Math.sin(t * 3) * 0.04; s.cr.material.color.set(s.done ? '#555a60' : s.col);
  }
  for (const c of I.crit) {
    const dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz); c.tm -= dt;
    if (d < 14) { c.ry = Math.atan2(dx, dz); c.sp = 7; c.tm = 1.5; } else if (c.tm <= 0) { c.tm = 2 + Math.random() * 4; if (Math.random() < 0.5) { c.sp = 0; } else { c.sp = 1.4; c.ry += (Math.random() - 0.5) * 2.2; } }
    if (Math.hypot(c.x - c.hx, c.z - c.hz) > 40 && d >= 14) { c.ry = Math.atan2(c.hx - c.x, c.hz - c.z); c.sp = 1.4; }
    const nx = c.x + Math.sin(c.ry) * c.sp * dt, nz = c.z + Math.cos(c.ry) * c.sp * dt, nh = terrainH(nx, nz);
    if (nh > 0.6 && Math.abs(nh - terrainH(c.x, c.z)) < 0.9) { c.x = nx; c.z = nz; } else { c.ry += 1.8; }
    c.g.position.set(c.x, terrainH(c.x, c.z), c.z); c.g.rotation.y = c.ry; c.ph += dt * c.sp * 3.2;
    c.legs.forEach((l, i) => { l.rotation.x = Math.sin(c.ph + (i % 2 ? 0 : Math.PI) + (i > 1 ? Math.PI / 2 : 0)) * Math.min(0.9, c.sp * 0.25); });
  }
  const zone = zoneAt(px, pz), sn = zone === 'sn' && terrainH(px, pz) > 6; I.snow.visible = sn;
  if (sn) { const a = I.snow.geometry.attributes.position, cam = W.cam.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (3 + (i % 5)), x = a.getX(i) + Math.sin(t + i) * dt * 0.6; if (y < 0) y += 30; a.setXYZ(i, x, y, a.getZ(i)); } I.snow.position.set(cam.x, cam.y - 8, cam.z); a.needsUpdate = true; }
  /* shadows follow the player so the island can use one small shadow map */
  if (W.sun) { W.sun.position.set(px - 16, terrainH(px, pz) + 38, pz + 12); W.sun.target.position.set(px, terrainH(px, pz), pz); W.sun.target.updateMatrixWorld(); }
  /* fog colour tints with the zone */
  const fc = zone === 'vo' ? '#9a7a68' : zone === 'sn' ? '#cfe0ee' : zone === 'de' ? '#e8d6ae' : '#bcd8ea'; I.fogT = I.fogT || new THREE.Color(fc); I.fogT.set(fc); W.scene.fog.color.lerp(I.fogT, Math.min(1, dt * 0.8)); W.scene.background.copy(W.scene.fog.color);
}
