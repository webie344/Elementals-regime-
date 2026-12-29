/* ============ Elementals Regime: open-world mode — bots, rifle, shrines, boss, respawn ============ */
const WLD = { on: false, bots: [], dummy: null, tgt: null, t: 0, deadT: 0, shrines: 0, boss: null, bossDone: false, kills: 0,
  up: { hp: 0, dmg: 0, flow: 0, gun: 0 }, gun: { on: true, mag: 30, size: 30, rel: 0, cd: 0, drawT: 0, ads: false, mesh: null, fl: null, rec: 0 }, tr: [], zone: 'hub', sT: 0 };
const GUN = { dmg: 12, rate: 0.095, reload: 1.55, range: 170 };

/* ---------- the rifle (JS-built, barrel along +Z) ---------- */
function buildRifle() {
  const g = new THREE.Group(), dark = toonMat('#2c3138'), mid = toonMat('#4a525c'), acc = toonMat('#d9822b');
  const part = (geo, mat, sx, sy, sz, x, y, z, w) => { const m = solid(geo, mat, sx, sy, sz, w == null ? 0.012 : w); m.position.set(x, y, z); g.add(m); return m; };
  part(GB, dark, 0.075, 0.1, 0.55, 0, 0, 0.05);            // receiver
  part(GB, mid, 0.06, 0.07, 0.3, 0, 0.005, 0.42);          // handguard
  part(GC, dark, 0.022, 0.4, 0.022, 0, 0.012, 0.78).rotation.x = Math.PI / 2;   // barrel
  part(GC, acc, 0.03, 0.07, 0.03, 0, 0.012, 0.97).rotation.x = Math.PI / 2;     // muzzle brake
  const st = part(GB, mid, 0.06, 0.11, 0.3, 0, -0.03, -0.33); st.rotation.x = -0.12;   // stock
  const mg = part(GB, dark, 0.05, 0.18, 0.08, 0, -0.13, 0.12); mg.rotation.x = 0.18;   // magazine
  part(GB, dark, 0.045, 0.1, 0.06, 0, -0.09, -0.08).rotation.x = -0.25;                  // grip
  part(GB, acc, 0.045, 0.05, 0.16, 0, 0.075, 0.1);          // sight rail glow
  part(GB, dark, 0.04, 0.05, 0.04, 0, 0.1, -0.02, 0.006); part(GB, dark, 0.012, 0.05, 0.012, 0, 0.1, 0.28, 0.004);   // iron sights
  g.userData.muzzle = new THREE.Vector3(0, 0.012, 1.02);
  g.scale.setScalar(1.15); g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

/* ---------- start / end ---------- */
function startWorld(el) {
  M.net = null; clearField(); for (const f of [M.p, M.e]) if (f) W.scene.remove(f.av.root);
  endWorld(true); G.world = true; WLD.on = true; M.p = new Fighter(true, el, LOOKS[el]); applyProg(M.p);
  WLD.up = { hp: 0, dmg: 0, flow: 0, gun: 0 }; WLD.shrines = 0; WLD.boss = null; WLD.bossDone = false; WLD.kills = 0; WLD.t = 0; WLD.deadT = 0; WLD.bots = [];
  ISLAND.camps = ISLAND.camps.filter((c) => !c.boss); for (const s of ISLAND.shrines) { s.done = false; s.prog = 0; } for (const c of ISLAND.camps) { c.bots = []; c.cool = 0; }
  if (!WLD.dummy) { const d = new Fighter(false, 'earth', LOOKS.earth); d.reset(0, 0, 0); d.ko = true; d.y = -500; d.av.root.visible = false; WLD.dummy = d; }
  WLD.dummy.x = 0; WLD.dummy.z = 0; WLD.dummy.y = -500; M.e = WLD.dummy; WLD.tgt = null;
  const g = WLD.gun; g.on = true; g.mag = g.size; g.rel = 0; g.cd = 0; g.drawT = 0; g.ads = false; if (!g.mesh) { g.mesh = buildRifle(); W.scene.add(g.mesh); } g.mesh.visible = true;
  if (!WLD.tr.length) for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; W.scene.add(m); WLD.tr.push({ m, t: 0 }); }
  if (!g.fl) { g.fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); g.fl.visible = false; W.scene.add(g.fl); }
  M.st = 'fight'; M.stT = 0; M.roundT = 999; M.round = 1; M.wins = [0, 0];
  M.p.reset(0, 6, Math.PI); M.p.y = terrainH(0, 6); CAM.yaw = Math.PI; CAM.pitch = 0.18; CAM.snap = true; CAM.dist = 4.0; CAM.sh = 0.8; G.adsK = 0;
  UI.banner('ELEMENTALS REGIME', 2.2); Net.toast(TOUCH ? 'Find the 4 glowing shrines. Free the island.' : 'Follow the light beams to the 4 shrines · X swaps rifle / fists');
}
function endWorld(quiet) {
  for (const b of WLD.bots) W.scene.remove(b.av.root); WLD.bots = []; if (WLD.boss) { WLD.boss = null; }
  if (WLD.gun.mesh) WLD.gun.mesh.visible = false; if (WLD.gun.fl) WLD.gun.fl.visible = false; for (const t of WLD.tr) t.m.visible = false;
  if (ISLAND) { ISLAND.snow.visible = false; for (const c of ISLAND.camps) c.bots = []; }
  if (!quiet) { WLD.on = false; G.world = false; G.gunFace = false; G.adsK = 0; if (WLD.dummy) { W.scene.remove(WLD.dummy.av.root); WLD.dummy = null; } }
}
function applyUps(p) { p.maxHp += WLD.up.hp; p.hp = p.maxHp; p.dmgMul += WLD.up.dmg; p.flowMul += WLD.up.flow; }

/* ---------- bots ---------- */
function spawnBot(camp, i, boss) {
  const el = camp.el, look = Object.assign({}, LOOKS[el], { skin: ['#6b4228', '#8a5a3b', '#4e3020', '#a0704c'][i % 4] });
  const b = new Fighter(false, el, look); b.camp = camp; b.stance = (Math.random() * 4) | 0; const lv = Prog.level;
  b.maxHp = boss ? 900 + lv * 30 : 80 + lv * 4 + (camp.z === 'vo' ? 30 : 0); b.hp = b.maxHp; b.dmgMul = boss ? 1.5 : 0.75 + lv * 0.02; b.name = boss ? 'EMBER WARDEN' : '';
  const a = Math.random() * TAU, d = boss ? 0 : 3 + Math.random() * 7, x = camp.x + Math.cos(a) * d, z = camp.zz + Math.sin(a) * d;
  b.reset(x, z, Math.random() * TAU); b.y = terrainH(x, z); b.home = { x: camp.x, z: camp.zz }; b.wt = 0; b.wd = { x: 0, z: 0 }; b.agro = false; b.deadT = 0; b.boss = !!boss; b.lastHp = b.hp;
  WLD.bots.push(b); camp.bots.push(b); return b;
}
function removeBot(b) { W.scene.remove(b.av.root); const i = WLD.bots.indexOf(b); if (i >= 0) WLD.bots.splice(i, 1); if (b.camp) { const j = b.camp.bots.indexOf(b); if (j >= 0) b.camp.bots.splice(j, 1); } }
function keepOnLand(f) { if (terrainH(f.x, f.z) < -2.8) { const l = Math.hypot(f.x, f.z) || 1; f.x -= f.x / l * 0.8; f.z -= f.z / l * 0.8; f.vx = f.vz = 0; } }

/* ---------- rifle ---------- */
function rayWorld(ox, oy, oz, dx, dy, dz, maxT, hitBots) {
  let hit = null, hb = null, t = 0.6;
  for (; t < maxT; t += 0.5) {
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
    if (y < terrainH(x, z) || hitsColl(x, y, z, 0)) { hit = { x, y, z, kind: 'ground' }; break; }
    if (hitBots) for (const b of WLD.bots) { if (b.ko) continue; if (Math.abs(x - b.x) < 0.62 && Math.abs(z - b.z) < 0.62 && y > b.y && y < b.y + 1.95) { hb = b; hit = { x, y, z, kind: 'bot' }; break; } }
    if (hb) break;
  }
  if (!hit) hit = { x: ox + dx * maxT, y: oy + dy * maxT, z: oz + dz * maxT, kind: 'air' };
  return { hit, bot: hb };
}
function fireRifle(p) {
  const g = WLD.gun; g.cd = GUN.rate; g.mag--; g.drawT = 1.3; g.rec = 1;
  const sp = g.ads ? 0.004 : 0.016, f = camFwd(); let dx = f.x + rnd(-sp, sp), dy = f.y + rnd(-sp, sp), dz = f.z + rnd(-sp, sp); const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  const r = rayWorld(CAM.x, CAM.y, CAM.z, dx, dy, dz, GUN.range, true), h = r.hit;
  const mz = g.mesh.userData.mzW || { x: p.x, y: p.y + 1.4, z: p.z };
  const tr = WLD.tr.find((q) => q.t <= 0) || WLD.tr[0]; tr.t = 0.07; const len = Math.hypot(h.x - mz.x, h.y - mz.y, h.z - mz.z); tr.m.visible = true; tr.m.position.set((mz.x + h.x) / 2, (mz.y + h.y) / 2, (mz.z + h.z) / 2); tr.m.scale.set(1, 1, len); tr.m.lookAt(h.x, h.y, h.z);
  g.fl.visible = true; g.fl.position.set(mz.x, mz.y, mz.z); g.fl.scale.setScalar(0.7 + Math.random() * 0.8); g.flT = 0.04;
  CAM.pitch = clamp(CAM.pitch + (g.ads ? 0.0045 : 0.007), -0.85, 1.15); CAM.yaw += rnd(-0.0025, 0.0025); G.shake = Math.max(G.shake, 0.12);
  Snd.play('shot');
  if (r.bot) {
    const b = r.bot, head = h.y > b.y + 1.5, dm = GUN.dmg * (1 + WLD.up.gun) * (head ? 2 : 1) * (p.dmgMul || 1);
    b.hurt(p, dm, dx * 2.2, dz * 2.2, { stun: 0, keep: true }); b.agro = true; M.hitMark = head ? 0.28 : 0.15; FX.emit(h.x, h.y, h.z, head ? 6 : 3, { kind: 'ember', spd: 3 });
  } else if (h.kind === 'ground') FX.emit(h.x, h.y, h.z, 2, { kind: 'dust', spd: 1.6, size: 0.5, life: 0.5 });
}
function updateGun(dt, p, I) {
  const g = WLD.gun; if (g.cd > 0) g.cd -= dt; if (g.drawT > 0) g.drawT -= dt; if (g.rec > 0) g.rec = Math.max(0, g.rec - dt * 9);
  if (IN.take('gun')) { g.on = !g.on; g.ads = false; Net.toast(g.on ? 'RIFLE · LMB shoot · RMB aim · R reload' : 'POWERS · LMB combo · RMB shot'); }
  if (!g.on || p.ko) { g.ads = false; G.gunFace = false; return I; }
  if (TOUCH) { if (IN.take('rmb')) g.ads = !g.ads; } else g.ads = !!IN.held.rmb;
  const wantR = I.r; I.rmb = false; I.r = false; const fire = I.lmb; I.lmb = false;
  if (wantR && g.rel <= 0 && g.mag < g.size) { g.rel = GUN.reload; Net.toast('RELOADING'); }
  if (g.rel > 0) { g.rel -= dt; if (g.rel <= 0) g.mag = g.size; }
  const busy = p.act && (p.act.type === 'cast' || p.act.type === 'atk' || p.act.type === 'jet' || p.act.type === 'dash');
  if (fire && g.cd <= 0 && g.rel <= 0 && !busy && !p.rag.on && !p.mantle && !p.cling) { if (g.mag > 0) fireRifle(p); else { g.rel = GUN.reload; g.cd = 0.2; } }
  G.gunFace = g.ads || g.drawT > 0; return I;
}
/* place the rifle: aimed at the crosshair when drawn, slung diagonally across the back when not */
const _gq = new THREE.Quaternion(), _gv = new THREE.Vector3(), _gt = new THREE.Vector3();
function placeGun(dt, p) {
  const g = WLD.gun, m = g.mesh; if (!m) return; const drawn = g.on && (g.ads || g.drawT > 0) && !p.ko && !p.rag.on;
  if (g.flT > 0) { g.flT -= dt; if (g.flT <= 0) g.fl.visible = false; }
  const f = camFwd(), face = p.face, fx = Math.sin(face), fz = Math.cos(face), rx = Math.cos(face), rz = -Math.sin(face);
  if (drawn) {
    const sh = { x: p.x + rx * 0.22 + fx * 0.1, y: p.y + 1.38, z: p.z + rz * 0.22 + fz * 0.1 }, back = g.rec * 0.07;
    m.position.set(sh.x + f.x * (0.3 - back), sh.y + f.y * 0.3, sh.z + f.z * (0.3 - back)); _gt.set(m.position.x + f.x, m.position.y + f.y, m.position.z + f.z); m.lookAt(_gt); m.rotateX(-g.rec * 0.05);
  } else {
    const a = g.on || true; m.position.set(p.x - fx * 0.26 + rx * 0.05, p.y + 1.2, p.z - fz * 0.26 + rz * 0.05); m.rotation.set(-1.15, face + Math.PI, 0.5, 'YXZ'); void a;
  }
  m.visible = !p.ko; m.updateMatrixWorld(true); _gv.copy(m.userData.muzzle); m.localToWorld(_gv); m.userData.mzW = { x: _gv.x, y: _gv.y, z: _gv.z };
  for (const t of WLD.tr) if (t.t > 0) { t.t -= dt; if (t.t <= 0) t.m.visible = false; }
}

/* ---------- the per-frame world update ---------- */
function updateWorld(dt) {
  const p = M.p, S = ISLAND; WLD.t += dt; M.stT += dt; M.st = 'fight'; M.roundT = 999; if (M.hitMark > 0) M.hitMark -= dt;
  /* nearest live bot becomes "the foe" for aim assist, melee targeting and spell auto-aim */
  let near = null, nd = 1e9; for (const b of WLD.bots) { if (b.ko) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < nd) { nd = d; near = b; } }
  M.e = near || WLD.dummy; WLD.tgt = near && nd < 45 ? near : null;
  const idle = { mx: 0, mz: 0, faceYaw: p.face, aimDir: V3(0, 0, 1), aimPt: V3(), fwdIntent: false };
  let I = p.ko ? idle : playerIntent(); I = updateGun(dt, p, I);
  /* aim zoom */
  const g = WLD.gun, adsT = g.on && g.ads ? 1 : 0; G.adsK = damp(G.adsK || 0, adsT, 14, dt); CAM.dist = lerp(4.0, 1.6, G.adsK); CAM.sh = lerp(0.8, 0.5, G.adsK);
  p.update(dt, I, M.e); keepOnLand(p);
  /* bots */
  for (const b of WLD.bots.slice()) {
    if (b.ko) { b.deadT += dt; b.update(dt, idle, p); if (b.deadT > 3.2) { WLD.kills++; const lv = Prog.add((b.boss ? 400 : 14) * xpMul()); if (lv) UI.levelUp(lv); if (b.boss) { WLD.bossDone = true; WLD.boss = null; UI.banner('THE ISLAND IS FREE', 4); Snd.play('win'); } else { b.camp.cool = 70; if (Math.random() < 0.35) { p.hp = Math.min(p.maxHp, p.hp + 18); } } removeBot(b); } continue; }
    if (b.hp < b.lastHp - 0.5) b.agro = true; b.lastHp = b.hp;
    const dp = Math.hypot(b.x - p.x, b.z - p.z); let EI;
    if (!p.ko && (b.agro || dp < 38)) { b.agro = true; EI = aiIntent(b, p, dt); }
    else { b.wt -= dt; if (b.wt <= 0) { b.wt = 2 + Math.random() * 3; const a = Math.random() * TAU, r = Math.random() * 9; b.wd = { x: b.home.x + Math.cos(a) * r, z: b.home.z + Math.sin(a) * r }; if (Math.random() < 0.4) b.wd = { x: b.x, z: b.z }; } const dx = b.wd.x - b.x, dz = b.wd.z - b.z, dl = Math.hypot(dx, dz);
      EI = Object.assign({}, idle, { mx: dl > 1 ? dx / dl * 0.4 : 0, mz: dl > 1 ? dz / dl * 0.4 : 0, faceYaw: dl > 1 ? Math.atan2(dx, dz) : b.face, fwdIntent: dl > 1 }); }
    if (b.agro && dp > 90 && !b.boss) { b.agro = false; }
    b.update(dt, EI, p); keepOnLand(b);
  }
  updateProjs(dt); updateSpires(dt); updateRuns(dt); updateStrips(dt); updateVorts(dt); updateMoves(dt);
  placeGun(dt, p);
  /* camp spawning / despawning by distance, checked a few times a second */
  WLD.sT -= dt; if (WLD.sT <= 0) { WLD.sT = 0.4;
    for (const c of S.camps) {
      const d = Math.hypot(c.x - p.x, c.zz - p.z); if (c.cool > 0) c.cool -= 0.4;
      if (!c.bots.length && c.cool <= 0 && d < 95 && WLD.bots.length < 9) for (let i = 0; i < c.n; i++) spawnBot(c, i);
      else if (c.bots.length && d > 150) for (const b of c.bots.slice()) if (!b.ko) removeBot(b);
    }
  }
  /* shrines: stand in the ring for ~2.5s to claim it */
  for (const s of S.shrines) {
    if (s.done) continue; const d = Math.hypot(s.x - p.x, s.zz - p.z);
    if (d < 4.2 && !p.ko && Math.abs(p.y - s.y) < 3) { s.prog += dt / 2.5; if (s.prog >= 1) claimShrine(s, p); } else s.prog = Math.max(0, s.prog - dt * 0.6);
  }
  if (WLD.shrines >= 4 && !WLD.boss && !WLD.bossDone) { // the warden wakes at the crater rim
    const camp = { z: 'vo', el: 'fire', x: 0, zz: 128, n: 1, bots: [], cool: 0, boss: true }; S.camps.push(camp); const b = spawnBot(camp, 0, true); b.agro = true; WLD.boss = b; UI.banner('THE EMBER WARDEN WAKES', 3.5); Net.toast('Go to the Ember Crater and end it');
  }
  /* death → respawn at the crossroads */
  if (p.ko) { WLD.deadT += dt; if (WLD.deadT > 1.2 && WLD.deadT - dt <= 1.2) UI.banner('DOWN — RESPAWNING', 2); if (WLD.deadT > 3.6) { WLD.deadT = 0; p.reset(0, 6, Math.PI); p.y = terrainH(0, 6); applyProg(p); applyUps(p); CAM.snap = true; WLD.gun.mag = WLD.gun.size; for (const b of WLD.bots) b.agro = false; } }
  updateIsland(dt, p.x, p.z); WLD.zone = zoneAt(p.x, p.z);
}
function claimShrine(s, p) {
  s.done = true; WLD.shrines++; Snd.play('win'); UI.banner(s.name + ' AWAKENED', 2.4); Net.toast(s.up);
  if (s.z === 'sn') WLD.up.hp += 40; else if (s.z === 'fo') WLD.up.dmg += 0.18; else if (s.z === 'de') WLD.up.flow += 0.25; else WLD.up.gun += 0.3;
  const hp0 = p.hp / p.maxHp; applyProg(p); applyUps(p); p.hp = p.maxHp; void hp0; FX.ring(s.x, s.y + 0.4, s.zz, 0.5, 6, 0.6, s.col);
}
/* HUD pieces for world mode: zone name, ammo, shrine progress and a pointer to the nearest unclaimed shrine */
function worldHudTop() {
  const p = M.p, g = WLD.gun; let near = null, nd = 1e9; for (const s of ISLAND.shrines) if (!s.done) { const d = Math.hypot(s.x - p.x, s.zz - p.z); if (d < nd) { nd = d; near = s; } }
  let tx = ''; if (WLD.boss) { tx = 'EMBER WARDEN  ' + Math.max(0, Math.ceil(WLD.boss.hp)); }
  else if (near) { const ang = Math.atan2(near.x - p.x, near.zz - p.z) - CAM.yaw, a = ((ang % TAU) + TAU) % TAU, arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'], ar = arrows[Math.round(a / (TAU / 8)) % 8]; tx = near.name + ' ' + ar + ' ' + Math.round(nd) + 'm'; }
  else if (!WLD.bossDone) tx = 'FIND THE WARDEN'; else tx = 'ISLAND FREE';
  $('rnd').textContent = (ZONE_NAMES[WLD.zone] || 'CROSSROADS') + ' · SHRINES ' + WLD.shrines + '/4';
  $('timer').textContent = g.on ? (g.rel > 0 ? 'RELOAD' : g.mag + ' / ' + g.size) : 'POWERS'; $('pips').textContent = tx;
}
