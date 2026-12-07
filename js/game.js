'use strict';
/* ============================================================
   CAMPO INICIAL · lógica e desenho
   ============================================================ */
const TAU = Math.PI * 2, IA = .7071, IB = .3536, FOG = 80, FONT = 'ui-monospace,Menlo,Consolas,monospace';
const iso = (x, y) => [(x - y) * IA, (x + y) * IB];
const uniso = (u, v) => { const a = u / IA, b = v / IB; return [(a + b) / 2, (b - a) / 2]; };
const KB = v => v * Math.log(1000);
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function pickW(o) { let r = Math.random() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; }

// ================= MAPAS: gerar grupos de mobs =================
for (const id in MAPS) {
  const M = MAPS[id]; M.id = id; M.spawns = []; M.drops = []; M.npcs = M.npcs || []; M.portals = M.portals || [];
  const R = rng(M.seed || 1);
  if (M.mob) {
    let pk = 0;
    for (let gx = M.cols[0]; gx < M.w - 250; gx += M.cols[1]) for (const gy0 of M.rows) {
      const cx = gx + (R() - .5) * 140, cy = gy0 + (R() - .5) * 140, f = (cx - M.cols[0]) / (M.w - M.cols[0] - 250);
      const sz = M.size(f), n = sz[0] + Math.floor(R() * (sz[1] - sz[0] + 1)); pk++;
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, r = i ? 28 + R() * (n > 3 ? 50 : 30) : 0, sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r;
        if (Math.hypot(sx - M.start.x, sy - M.start.y) < M.safe) continue;
        if (M.arena && Math.hypot(sx - M.arena.x, sy - M.arena.y) < M.arena.r + 60) continue;
        M.spawns.push({ x: sx, y: sy, cx, cy, pack: pk, mob: null, t: 0, type: M.mob });
      }
    }
  }
  if (M.boss) M.spawns.push({ x: M.arena.x, y: M.arena.y, cx: M.arena.x, cy: M.arena.y, pack: 999, mob: null, t: 0, type: M.boss, boss: true, wait: true });
  M.deco = []; for (let i = 0; i < Math.round(M.w * M.h / (M.city ? 14000 : 7000)); i++) M.deco.push({ x: R() * M.w, y: R() * M.h, k: R() < .8 ? 0 : 1, s: R() });
  M.FW = Math.ceil(M.w / FOG); M.FH = Math.ceil(M.h / FOG); M.seen = new Uint8Array(M.FW * M.FH);
}

// ================= ITENS =================
let UID = 1;
const isEquip = it => EQUIP_SLOTS.includes(BASES[it.base].slot);
function bandOf(f, bands) { let q = 0; while (q < 3 && f >= bands[q]) q++; return q; }
function rollQ() { return +pickW({ 0: 25, 1: 45, 2: 22, 3: 8 }); }
function mkItem(base, il = 7, forceQ = null, prof = null) {
  const B = BASES[base], it = { uid: UID++, base, n: 1 };
  if (!EQUIP_SLOTS.includes(B.slot)) return it;
  const m = ilvlMult(il); it.il = il;
  if (B.slot === 'arma') {
    const bands = [.94, 1.06, 1.13]; let f, q, tries = 0;
    do { f = .8 + .4 * (Math.random() + Math.random() + Math.random()) / 3; q = bandOf(f, bands); } while (forceQ !== null && q !== forceQ && ++tries < 200);
    it.q = q; it.st = { dmg: [Math.max(1, Math.round(B.dmg[0] * f * m)), Math.max(2, Math.round(B.dmg[1] * f * m))] };
    it.afx = [];
    if (Math.random() < AFX_CHANCE[q]) { const ks = Object.keys(AFX); const n = q === 3 && Math.random() < AFX_TWO ? 2 : 1;
      while (it.afx.length < n) { const k = ks[rint(0, ks.length - 1)]; if (!it.afx.find(a => a.k === k)) it.afx.push({ k, v: AFX[k].v }); } }
  } else {
    const profs = Object.keys(B.prof); it.prof = prof && B.prof[prof] ? prof : profs[rint(0, profs.length - 1)];
    const bands = [.9, 1.08, 1.2]; let fs, q, tries = 0;
    do { fs = B.prof[it.prof].map(() => rnd(.6, 1.4)); q = bandOf(fs.reduce((a, b) => a + b, 0) / fs.length, bands); } while (forceQ !== null && q !== forceQ && ++tries < 300);
    it.q = q; it.st = {};
    B.prof[it.prof].forEach((k, i) => { const S0 = STAT[k], v = S0.base * fs[i] * m; it.st[k] = S0.base >= 1 ? Math.max(1, Math.round(v)) : Math.round(v * 1000) / 1000; });
  }
  return it;
}
function itemName(it) { const B = BASES[it.base]; return it.q == null ? B.name : `${B.name} ${QUAL_G[B.g][it.q]}`; }
function itemValue(it) { return BASES[it.base].value * (it.il ? ilvlMult(it.il) : 1); }
function sellPrice(it) { return it.q == null ? Math.max(1, Math.round(itemValue(it) * .3)) * it.n : Math.round(itemValue(it) * QUAL_SELL[it.q]); }
function buyPrice(it) { return it.q == null ? BASES[it.base].value : Math.round(itemValue(it) * QUAL_BUY[it.q]); }
function itemLines(it) {
  const B = BASES[it.base], L = [itemName(it)];
  if (B.slot === 'arma') { L.push(`Dano ${it.st.dmg[0]}–${it.st.dmg[1]} · ${B.kind === 'bow' ? 'à distância' : 'corpo a corpo'}`); if (B.cls) L.push(`Skills de ${CLS[B.cls].name}`); for (const a of it.afx || []) L.push(AFX[a.k].fmt(a.v)); }
  else if (it.st) { if (it.prof && it.prof !== 'todos') L.push(`Perfil ${CLS[it.prof].name}`); for (const k in it.st) L.push(STAT[k].fmt(it.st[k])); }
  else if (B.use === 'hp') L.push(`Cura ${BAL.potNow} na hora e mais ${BAL.potHot} em ${BAL.potHotT} s (Q)`); else if (B.use === 'mp') L.push(`Recupera ${BAL.mpHeal} de mana (E)`); else if (B.use === 'perg') L.push(`Volta para a Vila (${BAL.scrollChannel}s parado)`);
  if (it.il) L.push(`Nível do item ${it.il}`);
  return L;
}

// ================= GRADES (inventário, baú, loja) =================
const mkGrid = (w, h) => ({ w, h, items: [] });
function gridFits(g, w, h, x, y, skip) {
  if (x < 0 || y < 0 || x + w > g.w || y + h > g.h) return false;
  for (const e of g.items) { if (e === skip) continue; const [ew, eh] = SIZE[BASES[e.it.base].slot];
    if (x < e.x + ew && x + w > e.x && y < e.y + eh && y + h > e.y) return false; }
  return true;
}
function gridAdd(g, it) {
  const B = BASES[it.base];
  if (B.stack) for (const e of g.items) if (e.it.base === it.base && e.it.n < B.stack) { const t = Math.min(it.n, B.stack - e.it.n); e.it.n += t; it.n -= t; if (!it.n) return true; }
  const [w, h] = SIZE[B.slot];
  for (let y = 0; y <= g.h - h; y++) for (let x = 0; x <= g.w - w; x++) if (gridFits(g, w, h, x, y)) { g.items.push({ it, x, y }); return true; }
  return false;
}
const gridRemove = (g, uid) => { const i = g.items.findIndex(e => e.it.uid === uid); return i >= 0 ? g.items.splice(i, 1)[0].it : null; };
const gridCount = (g, base) => g.items.filter(e => e.it.base === base).reduce((a, e) => a + e.it.n, 0);
function gridTake(g, base) { const e = g.items.find(e => e.it.base === base); if (!e) return false; if (--e.it.n <= 0) g.items.splice(g.items.indexOf(e), 1); return true; }

// ================= ESTADO =================
const S = {
  map: 'm1', inv: mkGrid(BAL.invW, BAL.invH), bau: mkGrid(12, 6), shop: mkGrid(12, 6), shopLv: 0, buyback: [],
  qs: {}, track: [], visited: ['m1'], kills: {}, intro: [], cityReached: false, bossDone: false,
  autopot: { hp: { on: true, pct: 35, item: 'pot_hp' }, mp: { on: false, pct: 30, item: 'pot_mp' } }
};
const p = { x: 0, y: 0, s: 16, v: 200, lv: 1, xp: 0, hp: 40, mp: 40, gold: 0, dir: 0, inv: 0, lastHit: 99, dead: false,
  ap: 0, vit: 0, str: 0, ssp: 0, gsk: { esq: 0, rhp: 0, rmp: 0 }, cls: null, sp: 0, sk: {}, cd: {},
  eq: { arma: null, capacete: null, macacao: null, luvas: null, botas: null },
  kx: 0, ky: 0, stun: 0, potCd: 0, dashCd: 0, dashT: 0, dvx: 0, dvy: 0, atkCd: 0, pending: [], chan: 0, st: {} };
let map = MAPS.m1;
const sw = { t: 0, dur: .18, big: false, arc: Math.PI * .75, reach: 40 };
const fx = [], arrows = [], keys = {}, stats = { kills: 0, taken: 0, deaths: 0 };
let auto = false, manualT = 9, mouseDown = false, started = -1, W = 0, H = 0, VH = 0, portalLock = 0, shake = 0, stop = 0, SIM = false;
const mouse = { x: 0, y: 0 }, cam = { u: 0, v: 0 };

// ================= STATUS DO PERSONAGEM =================
const skl = id => p.sk[id] || 0;
const skDef = id => p.cls && SK[p.cls].find(s => s.id === id);
const skV = id => { const d = skDef(id), l = skl(id); return d && l ? d.v(l) : null; };
function weapon() {
  const it = p.eq.arma; if (!it) return { kind: 'melee', dmg: [2, 4], cd: .45, reach: 30, arc: .7, cls: null, base: null };
  const B = BASES[it.base]; return { ...B, dmg: it.st.dmg, base: it.base };
}
const classWeapon = () => p.cls && p.eq.arma && BASES[p.eq.arma.base].cls === p.cls;
function recalc() {
  const e = { vida: 0, defesa: 0, mana: 0, crit: 0, esq: 0, dano: 0, vel: 0 };
  for (const s of EQUIP_SLOTS) { const it = p.eq[s]; if (!it) continue;
    if (it.st && s !== 'arma') for (const k in it.st) e[k] += it.st[k];
    for (const a of it.afx || []) e[a.k === 'vida' ? 'vida' : a.k] += a.v; }
  const st = p.st, oldMax = st.maxHp || 0, oldMp = st.maxMp || 0;
  st.maxHp = BAL.hpBase + BAL.hpPerLv * (p.lv - 1) + BAL.hpPerPt * p.vit + (p.cls ? CLS[p.cls].hpLv * Math.max(0, p.lv - 10) : 0) + e.vida;
  st.maxMp = BAL.mpBase + BAL.mpPerLv * (p.lv - 1) + e.mana;
  const w = weapon(); st.w = w;
  st.dmgFlat = (Math.floor((p.lv - 1) / 2) * BAL.dmgEvery2Lv + BAL.dmgPerPt * p.str + e.dano) * (w.cd / .45);
  st.def = e.defesa + ((skV('pele') || {}).flat || 0);
  st.dodge = Math.min(.6, e.esq + ((skV('reflexos') || {}).dodge || 0));
  st.crit = BAL.critChance + e.crit + ((skV('falcao') || {}).crit || 0);
  st.atkCd = w.cd / (1 + e.vel);
  st.regenHp = BAL.regenHpBase + p.gsk.rhp * BAL.regenHpPerPt;
  st.regenMp = BAL.regenMpBase + p.gsk.rmp * BAL.regenMpPerPt;
  st.dashCost = BAL.dashCost - Math.max(0, p.gsk.esq - 1) * BAL.dashCostPerPt;
  if (oldMax && st.maxHp > oldMax) p.hp += st.maxHp - oldMax;
  if (oldMp && st.maxMp > oldMp) p.mp += st.maxMp - oldMp;
  p.hp = Math.min(p.hp, st.maxHp); p.mp = Math.min(p.mp, st.maxMp);
  if (typeof uiDirty === 'function') uiDirty();
}
function xpNeed(lv = p.lv) { return BAL.xpTable[lv] || Math.round(BAL.xpTable[BAL.xpTable.length - 1] * Math.pow(BAL.xpGrowth, lv - BAL.xpTable.length + 1)); }

// ================= MOBS =================
function newMob(sp) {
  const T = MOBT[sp.type];
  return { type: sp.type, boss: !!T.boss, x: sp.x, y: sp.y, hx: sp.x, hy: sp.y, cx: sp.cx, cy: sp.cy, tx: sp.x, ty: sp.y, wait: Math.random() * 2, r: T.r, pack: sp.pack,
    hp: T.hp, max: T.hp, flash: 0, state: 'idle', atk: 0, kx: 0, ky: 0, sp, born: .35, t: 0, aim: 0, lcd: 1, hitP: false,
    style: 'bote', stuck: 0, need: 0, close: false, stun: 0, dis: 0, pois: 0, poisT: 0, poisAcc: 0, enr: false };
}
for (const id in MAPS) for (const s of MAPS[id].spawns) if (!s.boss) s.mob = newMob(s);
const mobs = () => map.spawns.filter(s => s.mob).map(s => s.mob);

// ================= TELA =================
const c = document.getElementById('c'), x = c.getContext('2d', { alpha: false });
const DPR = () => Math.min(devicePixelRatio || 1, 1.5);
function fit() { const d = DPR(); W = innerWidth; H = innerHeight; VH = H - 56; c.width = W * d; c.height = H * d; }
addEventListener('resize', fit); fit();
function snapCam() { const s = iso(p.x, p.y); cam.u = s[0]; cam.v = s[1]; }
function screenToWorld(sx, sy) { const Z = BAL.zoom; return uniso((sx - W / 2) / Z + cam.u, (sy - VH / 2) / Z + cam.v); }
function worldToScreen(wx, wy) { const s = iso(wx, wy), Z = BAL.zoom; return [(s[0] - cam.u) * Z + W / 2, (s[1] - cam.v) * Z + VH / 2]; }
function aimMouse() { const w = screenToWorld(mouse.x, mouse.y); p.dir = Math.atan2(w[1] - p.y, w[0] - p.x); }

// ================= COMBATE =================
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function rollDmg(mult) {
  const w = p.st.w; let d = (w.dmg[0] + Math.random() * (w.dmg[1] - w.dmg[0]) + p.st.dmgFlat) * mult;
  const crit = Math.random() < p.st.crit; if (crit) d *= BAL.critMult; return [d, crit];
}
function meleeTargets(reach, arc, n) {
  const out = [];
  for (const m of mobs()) { if (m.born > 0 || m.state === 'back') continue; const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d <= reach + m.r && Math.abs(angDiff(Math.atan2(m.y - p.y, m.x - p.x), p.dir)) <= arc / 2 + .2) out.push([d, m]); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(e => e[1]);
}
function damageMob(m, dmg, crit, kb, big) {
  if (m.dis > 0) dmg *= 1.2; dmg = Math.max(1, Math.round(dmg));
  if (m.state === 'back') { float(m.x, m.y, 'imune', false, 'info'); return; }
  m.hp -= dmg; m.flash = .12; if (m.state === 'idle') aggro(m);
  if (kb && !m.boss) { const ka = Math.atan2(m.y - p.y, m.x - p.x), v = KB(kb); m.kx = Math.cos(ka) * v; m.ky = Math.sin(ka) * v; }
  float(m.x, m.y, String(dmg), crit || big, 'dmg'); if (big) stop = Math.max(stop, .04); shake = Math.max(shake, big ? 2.5 : 1);
  if (m.hp <= 0) killMob(m);
}
function killMob(m) {
  if (!m.sp.mob) return;
  const T = MOBT[m.type]; m.sp.mob = null;
  m.sp.t = m.boss ? BOSS.respawn : map.respawn[0] + Math.random() * (map.respawn[1] - map.respawn[0]);
  stats.kills++; S.kills[map.id] = (S.kills[map.id] || 0) + 1;
  fx.push({ x: m.x, y: m.y, t: 0, pop: 1 });
  if (m.boss) bossReward(m); else { gainXp(T.xp); drop(m, T); }
  for (const id in S.qs) { const Q = QUESTS[id], st = S.qs[id]; if (st.state === 'active' && Q.kill === m.type && st.k < Q.n) { st.k++; if (st.k >= Q.n) toast(`Missão completa: ${Q.title}`, 2.4); } }
}
function bossReward(m) {
  S.bossDone = true;
  if (S.qs.covil && S.qs.covil.state === 'active') { S.qs.covil.k = 1; S.qs.covil.state = 'done'; S.track = S.track.filter(t => t !== 'covil'); toast('Rei Gosma derrotado! O portal para a Vila abriu.', 3); }
  const xp = Math.round(xpNeed() / 2); gainXp(xp);
  const g = MOBT.rei.gold[0]; p.gold += g; logGain(`+${g} Gold`);
  const it = mkItem(p.cls ? CLS[p.cls].wpn : 'espada', 10);
  dropItem(m.x, m.y, it);
}
function weaponPick(T) {
  const w = { ...T.drop }, tot = Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) w[k] /= tot;
  if (p.cls) { const mine = CLS[p.cls].wpn; w[mine] += .15; }   // a arma da sua classe ganha +15 pontos
  return pickW(w);
}
function dropItem(x0, y0, it) { const a = Math.random() * TAU; map.drops.push({ it, x: x0, y: y0, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0 }); }
function drop(m, T) {
  const a = Math.random() * TAU;
  map.drops.push({ gold: rint(T.gold[0], T.gold[1]), x: m.x, y: m.y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0 });
  if (Math.random() < BAL.drop.pot_hp) dropItem(m.x, m.y, mkItem('pot_hp'));
  if (Math.random() < BAL.drop.pot_mp) dropItem(m.x, m.y, mkItem('pot_mp'));
  if (Math.random() < BAL.drop.arma) dropItem(m.x, m.y, mkItem(weaponPick(T), T.lv));
  if (Math.random() < BAL.drop.armadura) { const sl = ['capacete', 'macacao', 'luvas', 'botas'][rint(0, 3)]; dropItem(m.x, m.y, mkItem(sl, T.lv, null, Math.random() < .5 && p.cls ? p.cls : null)); }
}
function basic() {
  if (p.dead || p.atkCd > 0 || p.chan > 0) return false; const w = p.st.w; p.atkCd = p.st.atkCd;
  if (w.kind === 'bow') { shoot(1, null); return true; }
  sw.t = sw.dur; sw.reach = w.reach; sw.arc = Math.PI * w.arc; sw.big = false;
  const t = meleeTargets(w.reach, Math.PI * w.arc, 1)[0];
  if (t) { const [d, cr] = rollDmg(1); damageMob(t, d, cr, BAL.kbSword); }
  return true;
}
function shoot(mult, pois) {
  const w = p.st.w, [d, cr] = rollDmg(mult);
  arrows.push({ x: p.x, y: p.y, vx: Math.cos(p.dir) * w.speed, vy: Math.sin(p.dir) * w.speed, life: w.range / w.speed, dmg: d, crit: cr, pois });
}
function useSlot(key) {
  if (!p.cls || p.dead || started < 0 || p.chan > 0) return;
  const d = SK[p.cls].find(s => s.key === key); if (!d) return;
  const l = skl(d.id);
  if (!l) { toast(p.lv < d.req ? `${d.name} libera no nível ${d.req}` : `${d.name} sem pontos · aperte K`, 1.4); return; }
  if (!classWeapon()) { toast(`${d.name} precisa de ${BASES[CLS[p.cls].wpn].name} equipada`, 1.6); return; }
  if (p.cd[d.id] > 0) return;
  if (!auto || manualT < 2) aimMouse();
  const v = d.v(l); let used = true;
  if (d.id === 'pesado') { sw.t = .24; sw.reach = 52; sw.arc = Math.PI * .6; sw.big = true; const t = meleeTargets(52, Math.PI * .6, 1)[0]; if (t) { const [dm, cr] = rollDmg(v.mult); damageMob(t, dm, cr, 80, true); } }
  if (d.id === 'largo') { sw.t = .24; sw.reach = 50; sw.arc = Math.PI * .95; sw.big = true; for (const t of meleeTargets(50, Math.PI * .95, v.n)) { const [dm, cr] = rollDmg(v.mult); damageMob(t, dm, cr, 110, true); } }
  if (d.id === 'veneno') shoot(1, v.pois);
  if (d.id === 'empurrao') { let t = null, b = 60; for (const m of mobs()) { const dd = Math.hypot(m.x - p.x, m.y - p.y); if (dd < b && m.born <= 0 && !m.boss) { b = dd; t = m; } }
    if (t) { const [dm, cr] = rollDmg(.5); t.stun = v.stun; if (t.state === 'wind') { t.state = 'chase'; t.lcd = 1; } damageMob(t, dm, cr, v.kb, true); } else used = false; }
  if (d.id === 'duplo') { const w = p.st.w; sw.t = .12; sw.reach = w.reach; sw.arc = Math.PI * w.arc; sw.big = false;
    const hit = () => { const t = meleeTargets(w.reach + 4, Math.PI * w.arc, 1)[0]; if (t) { const [dm, cr] = rollDmg(v.mult); damageMob(t, dm, cr, 40); } };
    hit(); p.pending.push({ t: .12, fn: () => { sw.t = .12; hit(); } }); }
  if (d.id === 'desor') { const near = mobs().filter(m => m.born <= 0 && Math.hypot(m.x - p.x, m.y - p.y) < 95).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, v.n);
    if (!near.length) used = false;
    for (const m of near) { m.dis = v.t; if (!m.boss && (m.state === 'wind' || m.state === 'lunge')) { m.state = 'recover'; m.t = .4; } if (m.state === 'idle') aggro(m); }
    if (used) fx.push({ x: p.x, y: p.y, t: 0, ring: 1 }); }
  if (used) p.cd[d.id] = d.cd(l);
}
function dash() {
  if (p.dead || started < 0 || p.dashCd > 0 || p.chan > 0) return;
  if (!p.gsk.esq) { toast('Libere a Esquiva na janela de skills (K)', 1.4); return; }
  if (p.mp < p.st.dashCost) { toast('Sem mana', .8); return; }
  manualT = 0; p.mp -= p.st.dashCost;
  let a = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), b = (keys.s ? 1 : 0) - (keys.w ? 1 : 0), dx, dy;
  if (a || b) { dx = (a + b) * IA; dy = (b - a) * IA; } else { const w = screenToWorld(mouse.x, mouse.y); dx = w[0] - p.x; dy = w[1] - p.y; }
  const l = Math.hypot(dx, dy) || 1, v = BAL.dashDist / BAL.dashTime;
  p.dvx = dx / l * v; p.dvy = dy / l * v; p.dashT = BAL.dashTime; p.dashCd = BAL.dashCd; p.stun = 0; p.kx = p.ky = 0;   // vulnerável no dash
}
function usePot(kind, quiet) {
  const base = kind === 'hp' ? S.autopot.hp.item : S.autopot.mp.item;
  if (p.dead || p.potCd > 0) return false;
  if (kind === 'hp' && p.hp >= p.st.maxHp) return false; if (kind === 'mp' && p.mp >= p.st.maxMp) return false;
  if (!gridTake(S.inv, base)) { if (!quiet) toast(`Sem ${BASES[base].name}`, 1); return false; }
  p.potCd = BAL.potCd;
  if (kind === 'hp') { const h = Math.min(BAL.potNow, p.st.maxHp - p.hp); p.hp += h; p.hotT = BAL.potHotT; float(p.x, p.y, '+' + Math.round(h + BAL.potHot) + ' HP', false, 'heal'); }
  else { const h = Math.min(BAL.mpHeal, p.st.maxMp - p.mp); p.mp += h; float(p.x, p.y, '+' + Math.round(h) + ' MP', false, 'mp'); }
  uiDirty(); return true;
}
function useScroll() {
  if (!S.cityReached) { toast('Você ainda não conhece a Vila', 1.6); return; }
  if (map.id === 'vila' || p.chan > 0 || p.dead) return;
  if (!gridCount(S.inv, 'perg')) return;
  p.chan = BAL.scrollChannel; toast('Lendo o pergaminho... não tome dano', BAL.scrollChannel);
}
function hurt(n, from, lunge) {
  const why = `${MOBT[from.type] ? MOBT[from.type].name : 'mob'} · ${lunge ? 'bote' : 'encostada'}`;
  if (Math.random() < p.st.dodge) { p.inv = .2; float(p.x, p.y, 'esquiva', false, 'info'); return; }
  if (from.dis > 0) n *= .8;
  n -= p.st.def; n = Math.max(1, Math.round(n));
  p.hp = Math.max(0, p.hp - n); p.inv = .35; p.lastHit = 0; shake = Math.max(shake, lunge ? 7 : 4); stats.taken += n;
  float(p.x, p.y, '-' + n, lunge, 'hurt');
  if (p.chan > 0) { p.chan = 0; toast('Leitura interrompida', 1); }
  const d = Math.hypot(p.x - from.x, p.y - from.y) || 1, v = KB(lunge ? BAL.kbLunge : BAL.kbTouch);
  p.kx = (p.x - from.x) / d * v; p.ky = (p.y - from.y) / d * v; p.stun = lunge ? BAL.stunLunge : BAL.stunTouch; p.dashT = 0;
  if (p.hp <= 0) {
    p.dead = true; p.kx = p.ky = 0; stats.deaths++; if (auto && !SIM) setAuto(false);
    const loss = Math.round(xpNeed() * BAL.deathXpLoss), lost = Math.min(p.xp, loss); p.xp -= lost;
    toast(`Morreu para ${why} · ${n} de dano` + (lost > 0 ? ` · -${lost} EXP` : '') + ' · aperte R para renascer', 99);
  }
}
function revive() {
  p.dead = false; p.hp = Math.round(p.st.maxHp * .5); p.mp = Math.round(p.st.maxMp * .5); p.inv = 1.5;
  for (const m of mobs()) if (m.state !== 'idle') giveUp(m);
  if (S.cityReached) switchMap('vila'); else { p.x = map.start.x; p.y = map.start.y; snapCam(); }
  toast('Você renasceu', 2);
}

// ================= EXP / NÍVEL =================
function gainXp(n) {
  if (BAL.testNoXp) return;
  p.xp += n; logGain(`+${n} EXP`);
  while (p.xp >= xpNeed()) {
    p.xp -= xpNeed(); p.lv++; p.ap += BAL.apPerLv;
    if (p.lv >= BAL.sspFrom && p.lv <= BAL.sspTo) p.ssp++;
    if (p.cls) p.sp += BAL.spPerLv;
    recalc(); p.hp = p.st.maxHp; p.mp = p.st.maxMp; p.inv = Math.max(p.inv, 1.5);
    fx.push({ x: p.x, y: p.y, t: 0, ring: 1 }); toast(`LEVEL UP!  Nível ${p.lv}`, 2.2); logGain(`Nível ${p.lv}!`);
  }
  uiDirty();
}

// ================= MISSÕES / NPCs =================
function questStart(id) { S.qs[id] = { state: 'active', k: 0 }; if (S.track.length < 3 && !S.track.includes(id)) S.track.push(id); toast(`Nova missão: ${QUESTS[id].title}`, 2); uiDirty(); }
function questDone(id) { const Q = QUESTS[id]; S.qs[id].state = 'done'; S.track = S.track.filter(t => t !== id);
  if (Q.reward.xp) gainXp(Q.reward.xp); if (Q.reward.gold) { p.gold += Q.reward.gold; logGain(`+${Q.reward.gold} Gold`); } uiDirty(); }
const questReady = id => S.qs[id] && S.qs[id].state === 'active' && S.qs[id].k >= QUESTS[id].n;
function nextInstQuest() { for (const id of INST_CHAIN) if (!S.qs[id] || S.qs[id].state !== 'done') return id; return null; }
function npcMark(id) {
  const N = NPCS[id];
  if (N.intro && !S.intro.includes(id) && !(N.cls && p.cls && N.cls !== p.cls)) return '!';
  if (id === 'guarda') { if (!S.qs.guarda) return '!'; if (questReady('guarda') || S.qs.guarda.state === 'reward') return '?'; return ''; }
  if (N.cls && N.cls === p.cls) { const q = nextInstQuest(); if (!q || q === 'job2') return ''; if (!S.qs[q] && p.lv >= QUESTS[q].lv) return '!'; if (questReady(q)) return '?'; }
  return '';
}
function nearNpc() { let best = null, bd = 80; for (const n of map.npcs) { const d = Math.hypot(p.x - n.x, p.y - n.y); if (d < bd) { bd = d; best = n; } } return best; }

// ================= MAPAS: troca =================
function switchMap(id, at) {
  map = MAPS[id]; S.map = id; p.x = at ? at.x : map.start.x; p.y = at ? at.y : map.start.y; p.kx = p.ky = 0; p.dashT = 0; p.chan = 0; arrows.length = 0; snapCam(); portalLock = 1;
  if (!S.visited.includes(id)) S.visited.push(id);
  if (id === 'vila' && !S.cityReached) { S.cityReached = true; toast('Bem-vindo à Vila · a partir de agora você renasce aqui', 3); }
  document.getElementById('zone').textContent = map.name; document.title = map.name;
  if (!SIM && id !== 'vila') toast(map.name + (map.lv ? ` · nível ${map.lv}` : ''), 1.6);
  uiDirty();
}

// ================= CAÇA AUTOMÁTICA =================
function autoPilot() {
  // sem poção e com pouca vida: para de caçar e corre para a área segura até se recuperar
  const pots = gridCount(S.inv, S.autopot.hp.item), hpPct = p.hp / p.st.maxHp;
  if (!p.fleeing && !pots && hpPct < BAL.autoFlee && !map.city) { p.fleeing = true; toast('Sem poção · o automático foi se recuperar na área segura', 2.4); }
  if (p.fleeing && (pots || hpPct >= BAL.autoBack)) p.fleeing = false;
  if (p.fleeing) { const dx = map.start.x - p.x, dy = map.start.y - p.y, d = Math.hypot(dx, dy); return d > map.safe * .5 ? [dx / d, dy / d] : [0, 0]; }
  // o automático nunca ataca mob voltando para casa (e, no online, mob que outro jogador já está batendo)
  const all = mobs().filter(m => m.born <= 0 && m.state !== 'back');
  if (!all.length) return [0, 0];
  let tgt = null, best = 1e9;
  for (const m of all) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < best) { best = d; tgt = m; } }
  let mx = 0, my = 0, threat = null;
  for (const m of all) {
    if (m.state !== 'wind' && m.state !== 'lunge') continue;
    const A = m.boss ? BOSS : BAL.ai, L = A.lungeSpeed * A.lungeTime + m.r + 20, ca = Math.cos(m.aim), sa = Math.sin(m.aim);
    const rx = p.x - m.x, ry = p.y - m.y, along = rx * ca + ry * sa, side = -rx * sa + ry * ca;
    if (along > -10 && along < L && Math.abs(side) < (m.boss ? BOSS.lineW / 2 : m.r) + p.s / 2 + 10) { threat = { side, ca, sa }; break; }
  }
  const ux = (tgt.x - p.x) / (best || 1), uy = (tgt.y - p.y) / (best || 1), w = p.st.w, bow = w.kind === 'bow';
  const atkR = bow ? w.range - 40 : w.reach + tgt.r;
  if (threat) { const sgn = threat.side >= 0 ? 1 : -1; mx = -threat.sa * sgn; my = threat.ca * sgn; }
  else if (bow) { const tg = tgt.pack % 2 ? 1 : -1;
    if (best > 220) { mx = ux; my = uy; } else if (best < 150) { mx = -uy * tg - ux * .5; my = ux * tg - uy * .5; } else { mx = -uy * tg * .6; my = ux * tg * .6; }
    for (const m of all) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < 90) { mx -= (m.x - p.x) / d; my -= (m.y - p.y) / d; } } }
  else { const want = p.atkCd <= .08 ? atkR - 8 : atkR + 6;
    if (best > want + 4) { mx = ux; my = uy; } else if (best < want - 4) { mx = -ux; my = -uy; }
    for (const m of all) { if (m === tgt) continue; const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < 40) { mx -= (m.x - p.x) / d; my -= (m.y - p.y) / d; } } }
  if (!threat && best > (bow ? 260 : atkR + 20)) { let cb = null, cd = 150; for (const o of map.drops) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < cd) { cd = d; cb = o; } } if (cb) { mx = (cb.x - p.x) / cd; my = (cb.y - p.y) / cd; } }
  if (best < atkR + 4) {
    p.dir = Math.atan2(uy, ux);
    // o automático só usa o ataque básico; skills e esquiva ficam para quem joga na mão
    basic();
  }
  const l = Math.hypot(mx, my); return l ? [mx / l, my / l] : [0, 0];
}

// ================= ATUALIZAÇÃO =================
function aggro(m) { for (const o of mobs()) if (o.pack === m.pack && o.state === 'idle' && o.born <= 0 && Math.hypot(o.x - m.x, o.y - m.y) < BAL.ai.packCall) startChase(o); if (m.state === 'idle') startChase(m); }
function giveUp(m) { m.state = 'back'; m.pois = m.poisT = 0; m.dis = 0; m.stun = 0; }
function startChase(o) { o.state = 'chase'; o.style = o.boss || Math.random() < .5 ? 'bote' : 'gruda'; o.stuck = 0; o.close = false; o.need = BAL.ai.stick[0] + Math.random() * (BAL.ai.stick[1] - BAL.ai.stick[0]); }
function update(dt) {
  let a = p.dead ? 0 : (keys.d ? 1 : 0) - (keys.a ? 1 : 0), b = p.dead ? 0 : (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
  let dx = (a + b) * IA, dy = (b - a) * IA; { const l = Math.hypot(dx, dy); if (l) { dx /= l; dy /= l; } }
  manualT += dt;
  if (mouseDown && !p.dead && !auto && p.atkCd <= 0) { aimMouse(); basic(); }
  if (auto && !p.dead && manualT >= 2) { const r = autoPilot(); dx = r[0]; dy = r[1]; }
  // poção automática (jogando na mão e no automático)
  if (!p.dead && p.potCd <= 0) { const A = S.autopot;
    if (A.hp.on && p.hp < p.st.maxHp * A.hp.pct / 100) usePot('hp', true);
    else if (A.mp.on && p.mp < p.st.maxMp * A.mp.pct / 100) usePot('mp', true); }
  if (p.chan > 0) { dx = dy = 0; p.chan -= dt; if (p.chan <= 0) { p.chan = 0; if (gridTake(S.inv, 'perg')) switchMap('vila'); } }
  p.stun = Math.max(0, p.stun - dt); if (p.stun > 0) { dx = dy = 0; }
  p.dashCd = Math.max(0, p.dashCd - dt); p.atkCd = Math.max(0, p.atkCd - dt);
  for (const id in p.cd) p.cd[id] = Math.max(0, p.cd[id] - dt);
  for (let i = p.pending.length - 1; i >= 0; i--) { const e = p.pending[i]; e.t -= dt; if (e.t <= 0) { p.pending.splice(i, 1); if (!p.dead) e.fn(); } }
  if (p.dashT > 0) { p.dashT -= dt; dx = dy = 0; p.x += p.dvx * dt; p.y += p.dvy * dt; if (!SIM) fx.push({ x: p.x, y: p.y, t: 0, trail: 1 }); }
  p.x += dx * p.v * dt + p.kx * dt; p.y += dy * p.v * dt + p.ky * dt;
  p.kx *= Math.pow(.001, dt); p.ky *= Math.pow(.001, dt);
  p.x = Math.max(p.s / 2, Math.min(map.w - p.s / 2, p.x)); p.y = Math.max(p.s / 2, Math.min(map.h - p.s / 2, p.y));
  p.inv = Math.max(0, p.inv - dt); p.lastHit += dt; p.potCd = Math.max(0, p.potCd - dt);
  if (p.hotT > 0 && !p.dead) { const k = Math.min(dt, p.hotT); p.hotT -= k; p.hp = Math.min(p.st.maxHp, p.hp + BAL.potHot / BAL.potHotT * k); }
  if (!p.dead) { if (p.hp < p.st.maxHp && p.lastHit >= BAL.oocDelay) p.hp = Math.min(p.st.maxHp, p.hp + p.st.maxHp * p.st.regenHp * dt);
    p.mp = Math.min(p.st.maxMp, p.mp + p.st.regenMp * dt); }
  sw.t = Math.max(0, sw.t - dt); shake = Math.max(0, shake - dt * 24);
  { const s = iso(p.x, p.y), f = Math.min(1, dt * 8); cam.u += (s[0] - cam.u) * f; cam.v += (s[1] - cam.v) * f; }
  { const rr = 440, x0 = Math.max(0, Math.floor((p.x - rr) / FOG)), x1 = Math.min(map.FW - 1, Math.floor((p.x + rr) / FOG)), y0 = Math.max(0, Math.floor((p.y - rr) / FOG)), y1 = Math.min(map.FH - 1, Math.floor((p.y + rr) / FOG));
    for (let fy = y0; fy <= y1; fy++) for (let fx2 = x0; fx2 <= x1; fx2++) { const i = fy * map.FW + fx2; if (!map.seen[i] && Math.hypot((fx2 + .5) * FOG - p.x, (fy + .5) * FOG - p.y) < rr) { map.seen[i] = 1; (map.fresh || (map.fresh = [])).push(i); } } }

  // respawn (boss só aparece quando você entra na arena)
  for (const sp of map.spawns) { if (sp.mob) continue; sp.t -= dt;
    if (sp.boss) { if (sp.t <= 0 && p.cls && Math.hypot(p.x - map.arena.x, p.y - map.arena.y) < map.arena.r) { sp.mob = newMob(sp); sp.mob.x = map.arena.x + 120; aggro(sp.mob); toast('O Rei Gosma acordou!', 2); } continue; }
    if (sp.t <= 0 && Math.hypot(sp.x - p.x, sp.y - p.y) > 120) { sp.mob = newMob(sp); if (!SIM) fx.push({ x: sp.x, y: sp.y, t: 0, spawn: 1 }); } }

  for (let i = arrows.length - 1; i >= 0; i--) {
    const ar = arrows[i]; ar.x += ar.vx * dt; ar.y += ar.vy * dt; ar.life -= dt; let hit = null;
    for (const m of mobs()) if (m.born <= 0 && m.state !== 'back' && Math.hypot(m.x - ar.x, m.y - ar.y) < m.r + 6) { hit = m; break; }
    if (hit) { if (ar.pois) { for (const m of mobs()) if (m.born <= 0 && Math.hypot(m.x - hit.x, m.y - hit.y) < 70) { m.pois = ar.dmg * ar.pois / 3; m.poisT = 3; if (m.state === 'idle') aggro(m); } if (!SIM) fx.push({ x: hit.x, y: hit.y, t: 0, ring: 1, pois: 1 }); }
      damageMob(hit, ar.dmg, ar.crit, 15); arrows.splice(i, 1); continue; }
    if (ar.life <= 0 || ar.x < 0 || ar.y < 0 || ar.x > map.w || ar.y > map.h) arrows.splice(i, 1);
  }

  const all = mobs();
  for (const m of all) {
    const T = MOBT[m.type], A = m.boss ? { ...BAL.ai, ...BOSS } : BAL.ai, spd0 = m.enr ? BOSS.enrageMult : 1;
    m.born = Math.max(0, m.born - dt); m.lcd = Math.max(0, m.lcd - dt * spd0); m.stun = Math.max(0, m.stun - dt); m.dis = Math.max(0, m.dis - dt);
    if (m.boss && !m.enr && m.hp <= m.max * BOSS.enrage) { m.enr = true; toast('O Rei Gosma ficou enfurecido!', 2); shake = 8; }
    if (m.poisT > 0) { const t2 = Math.min(dt, m.poisT); m.poisT -= t2; m.poisAcc += m.pois * t2; m.hp -= m.pois * t2;
      if (m.poisAcc >= 4 || m.poisT <= 0) { if (m.poisAcc >= 1) float(m.x, m.y, String(Math.round(m.poisAcc)), false, 'pois'); m.poisAcc = 0; }
      if (m.hp <= 0) { killMob(m); continue; } }
    const dp = Math.hypot(p.x - m.x, p.y - m.y);
    if (!p.dead && m.state === 'idle' && dp < A.sight && m.born <= 0) aggro(m);
    if (m.state === 'chase' && !m.boss && (p.dead || dp > A.lose || Math.hypot(m.x - m.cx, m.y - m.cy) > A.home || (Math.hypot(p.x - map.start.x, p.y - map.start.y) < map.safe && Math.hypot(m.x - map.start.x, m.y - map.start.y) < map.safe))) giveUp(m);
    if (m.boss && m.state === 'chase' && (p.dead || Math.hypot(p.x - map.arena.x, p.y - map.arena.y) > map.arena.r + 150)) giveUp(m);
    let gx = m.x, gy = m.y, spd = 0;
    if (m.stun > 0) { }
    else if (m.state === 'chase') {
      gx = p.x; gy = p.y; spd = (m.boss ? BOSS.chase : A.chase) * spd0;
      let can = m.style === 'bote';
      if (m.style === 'gruda') { if (dp < 34) { m.stuck += dt; m.close = true; } if (m.stuck >= m.need || (m.close && dp > 70)) can = true; }
      if (m.dis > 0) can = false;
      if (can && dp < A.lungeRange && dp > 30 && m.lcd <= 0 && !p.dead) { m.state = 'wind'; m.t = A.wind / spd0; m.aim = Math.atan2(p.y - m.y, p.x - m.x); }
    } else if (m.state === 'wind') { m.t -= dt; if (m.t > .2) m.aim = Math.atan2(p.y - m.y, p.x - m.x); if (m.t <= 0) { m.state = 'lunge'; m.t = A.lungeTime; m.hitP = false; } }
    else if (m.state === 'lunge') {
      m.t -= dt; m.x += Math.cos(m.aim) * A.lungeSpeed * dt; m.y += Math.sin(m.aim) * A.lungeSpeed * dt;
      if (!m.hitP && !p.dead && dp < m.r + p.s / 2 + 3 && p.inv <= 0) { m.hitP = true; m.atk = A.touchCd; hurt(T.lunge, m, true); }
      if (m.t <= 0) { m.state = 'recover'; m.t = A.recover; }
    } else if (m.state === 'recover') { m.t -= dt; if (m.t <= 0) { m.state = 'chase'; m.lcd = A.lungeCd[0] + Math.random() * (A.lungeCd[1] - A.lungeCd[0]);
        if (m.style === 'gruda') { m.stuck = 0; m.close = false; m.need = A.stick[0] + Math.random() * (A.stick[1] - A.stick[0]); } } }
    else if (m.state === 'back') { gx = m.hx; gy = m.hy; spd = A.back; m.hp = Math.min(m.max, m.hp + m.max * BAL.ai.backRegen * dt); if (Math.hypot(gx - m.x, gy - m.y) < 4) { m.state = 'idle'; m.wait = .5; m.hp = m.max; m.pois = m.poisT = 0; m.enr = false; } }
    else if (!m.boss) {
      if (m.wait > 0) m.wait -= dt;
      else { gx = m.tx; gy = m.ty; spd = A.wander; if (Math.hypot(gx - m.x, gy - m.y) < 3) { m.wait = .4 + Math.random() * 1.2; const a2 = Math.random() * TAU, r = Math.random() * A.roam;
          m.tx = Math.max(20, Math.min(map.w - 20, m.cx + Math.cos(a2) * r)); m.ty = Math.max(20, Math.min(map.h - 20, m.cy + Math.sin(a2) * r));
          const sd = Math.hypot(m.tx - map.start.x, m.ty - map.start.y); if (sd < map.safe + 20) { const k2 = (map.safe + 20) / (sd || 1); m.tx = map.start.x + (m.tx - map.start.x) * k2; m.ty = map.start.y + (m.ty - map.start.y) * k2; } } }
    }
    if (m.born > 0) spd = 0;
    const ex = gx - m.x, ey = gy - m.y, el = Math.hypot(ex, ey);
    if (el > .5 && spd > 0) { const st = Math.min(el, spd * dt); m.x += ex / el * st; m.y += ey / el * st; }
    m.x += m.kx * dt; m.y += m.ky * dt; m.kx *= Math.pow(.001, dt); m.ky *= Math.pow(.001, dt);
    for (const o of all) { if (o === m) continue; const ox = m.x - o.x, oy = m.y - o.y, od = Math.hypot(ox, oy) || 1; if (od < m.r + o.r) { const push = (m.r + o.r - od) / 2; if (!m.boss) { m.x += ox / od * push; m.y += oy / od * push; } } }
    m.x = Math.max(m.r, Math.min(map.w - m.r, m.x)); m.y = Math.max(m.r, Math.min(map.h - m.r, m.y));
    m.atk = Math.max(0, m.atk - dt); m.flash = Math.max(0, m.flash - dt);
    if (!p.dead && m.born <= 0 && m.stun <= 0 && m.state !== 'lunge' && dp < m.r + p.s / 2 + 2 && m.atk <= 0 && p.inv <= 0) { m.atk = A.touchCd; hurt(T.touch, m, false); }
  }

  // drops
  for (let i = map.drops.length - 1; i >= 0; i--) {
    const o = map.drops[i]; o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= Math.pow(.01, dt); o.vy *= Math.pow(.01, dt);
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (!p.dead && d < BAL.magnet && o.t > .3) { const sp = 260 + (BAL.magnet - d) * 6; o.x += (p.x - o.x) / (d || 1) * sp * dt; o.y += (p.y - o.y) / (d || 1) * sp * dt; }
    if (!p.dead && d < 12 && o.t > .3) {
      if (o.gold) { p.gold += o.gold; logGain(`+${o.gold} Gold`); map.drops.splice(i, 1); uiDirty(); continue; }
      const name = itemName(o.it);
      if (gridAdd(S.inv, o.it)) { logGain(name); map.drops.splice(i, 1); uiDirty(); continue; }
      else if (!o.full) { o.full = true; toast('Inventário cheio', 1.2); }
    }
    if (o.t > BAL.dropLife && !o.it) map.drops.splice(i, 1);
    else if (o.t > BAL.dropLife * 3) map.drops.splice(i, 1);
  }

  // portais
  portalLock = Math.max(0, portalLock - dt);
  if (!p.dead && portalLock <= 0) for (const po of map.portals) if (Math.hypot(p.x - po.x, p.y - po.y) < 30) {
    if (po.locked) { toast(po.locked, 1.6); portalLock = 1.5; break; }
    if (po.needClass && !p.cls) { toast('O Guarda só deixa passar quem já escolheu um caminho', 2); portalLock = 1.5; break; }
    if (po.needBoss && !S.bossDone) { portalLock = .5; break; }
    if (po.warn && p.lv < po.warn && !SIM) setTimeout(() => toast(`Cuidado: área para nível ${po.warn}+`, 2.4), 400);
    switchMap(po.to, po.arrive); break;
  }
  if (!SIM) { for (const f of fx) f.t += dt; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t > (fx[i].trail ? .25 : fx[i].ring || fx[i].spawn ? .7 : 1)) fx.splice(i, 1); }
}

// ================= DESENHO =================
function draw(n) {
  const t = n / 1000, Z = BAL.zoom, d = DPR();
  x.setTransform(d, 0, 0, d, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const shx = shake ? (Math.random() - .5) * shake : 0, shy = shake ? (Math.random() - .5) * shake : 0;
  const camT = () => { x.setTransform(d * Z, 0, 0, d * Z, d * (W / 2 + shx - cam.u * Z), d * (VH / 2 + shy - cam.v * Z)); };
  const view = Math.hypot(W, VH) / Z / IB * .6;
  camT(); x.transform(IA, IB, -IA, IB, 0, 0);
  x.fillStyle = map.city ? '#f4f1ea' : '#fff'; x.fillRect(0, 0, map.w, map.h);
  if (map.city) { x.strokeStyle = '#ddd6c8'; x.lineWidth = 2; x.beginPath(); for (let gx = 0; gx <= map.w; gx += 100) { x.moveTo(gx, 0); x.lineTo(gx, map.h); } for (let gy = 0; gy <= map.h; gy += 100) { x.moveTo(0, gy); x.lineTo(map.w, gy); } x.stroke(); }
  if (map.arena) { x.strokeStyle = '#000'; x.lineWidth = 3; x.setLineDash([12, 10]); x.beginPath(); x.arc(map.arena.x, map.arena.y, map.arena.r, 0, TAU); x.stroke(); x.setLineDash([]); }
  x.strokeStyle = '#c4c4c4'; x.lineWidth = 1.5; x.beginPath();
  for (const o of map.deco) { if (o.k !== 1 || Math.abs(o.x - p.x) > view || Math.abs(o.y - p.y) > view) continue; const rx = 6 + o.s * 6, a = o.s * 3; x.moveTo(o.x + Math.cos(a) * rx, o.y + Math.sin(a) * rx); x.ellipse(o.x, o.y, rx, 4 + o.s * 3, a, 0, TAU); }
  x.stroke();
  for (const po of map.portals) {
    const off = po.locked || (po.needBoss && !S.bossDone);
    x.strokeStyle = off ? '#aaa' : '#000'; x.lineWidth = 3; x.beginPath(); x.arc(po.x, po.y, 30, 0, TAU); x.stroke();
    if (!off) { x.lineWidth = 1.5; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(po.x, po.y, 30 * (.35 + .2 * i) + Math.sin(t * 3 + i) * 3, t * (1 + i * .5), t * (1 + i * .5) + Math.PI * 1.2); x.stroke(); } }
  }
  for (const m of mobs()) {
    if (m.state !== 'wind') continue;
    const A = m.boss ? BOSS : BAL.ai, L = A.lungeSpeed * A.lungeTime + m.r, w = m.boss ? BOSS.lineW : m.r * 2 + 4, prog = 1 - m.t / (A.wind / (m.enr ? BOSS.enrageMult : 1));
    x.save(); x.translate(m.x, m.y); x.rotate(m.aim);
    x.fillStyle = 'rgba(200,0,0,.12)'; x.fillRect(0, -w / 2, L, w); x.fillStyle = 'rgba(200,0,0,.32)'; x.fillRect(0, -w / 2, L * Math.min(1, prog), w);
    x.strokeStyle = 'rgba(200,0,0,.75)'; x.lineWidth = 1.2; x.setLineDash([5, 5]); x.strokeRect(0, -w / 2, L, w); x.setLineDash([]); x.restore();
  }
  for (const f of fx) {
    if (f.ring) { x.strokeStyle = f.pois ? '#3a8a2a' : '#000'; x.lineWidth = 2; x.globalAlpha = 1 - f.t / .7; x.beginPath(); x.arc(f.x, f.y, 10 + f.t * 80, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    if (f.spawn) { x.strokeStyle = '#000'; x.lineWidth = 1.5; x.setLineDash([4, 4]); x.globalAlpha = 1 - f.t / .7; x.beginPath(); x.arc(f.x, f.y, 26 - f.t * 22, 0, TAU); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
  }
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath();
  const sh = (cx, cy, r) => { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, TAU); };
  for (const m of mobs()) { if (Math.abs(m.x - p.x) > view || Math.abs(m.y - p.y) > view) continue; sh(m.x, m.y, m.r * (m.born > 0 ? 1 - m.born / .35 : 1)); }
  for (const o of map.drops) sh(o.x, o.y, 5);
  for (const nn of map.npcs) sh(nn.x, nn.y, 12);
  if (!p.dead) sh(p.x, p.y, 10);
  x.fill();
  x.strokeStyle = '#000'; x.lineWidth = 2.5; x.lineCap = 'round';
  for (const ar of arrows) { const l = Math.hypot(ar.vx, ar.vy); x.beginPath(); x.moveTo(ar.x - ar.vx / l * 14, ar.y - ar.vy / l * 14); x.lineTo(ar.x, ar.y); x.stroke(); if (ar.pois) { x.fillStyle = '#3a8a2a'; x.beginPath(); x.arc(ar.x, ar.y, 3, 0, TAU); x.fill(); } }
  if (!p.dead) { x.fillStyle = '#000'; x.beginPath(); x.arc(p.x + Math.cos(p.dir) * 16, p.y + Math.sin(p.dir) * 16, 2.6, 0, TAU); x.fill(); }
  if (sw.t > 0) { const dur = sw.big ? .24 : sw.dur, k0 = Math.min(1, 1 - sw.t / dur), a0 = p.dir - sw.arc / 2, a1 = a0 + sw.arc * k0;
    x.strokeStyle = '#000'; x.lineWidth = sw.big ? 6 : 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x + Math.cos(a1) * 10, p.y + Math.sin(a1) * 10); x.lineTo(p.x + Math.cos(a1) * sw.reach, p.y + Math.sin(a1) * sw.reach); x.stroke();
    x.lineWidth = 1.5; x.globalAlpha = .5; x.beginPath(); x.arc(p.x, p.y, sw.reach, a0, a1); x.stroke(); x.globalAlpha = 1; }

  // ===== de pé, do fundo para a frente =====
  camT();
  for (const f of fx) { if (!f.trail) continue; const s = iso(f.x, f.y); x.globalAlpha = .35 * (1 - f.t / .25); x.fillStyle = '#000'; x.fillRect(s[0] - 8, s[1] - 18, 16, 16); x.globalAlpha = 1; }
  x.strokeStyle = '#bdbdbd'; x.lineWidth = 1.3; x.beginPath();
  for (const q2 of map.deco) { if (q2.k !== 0 || Math.abs(q2.x - p.x) > view || Math.abs(q2.y - p.y) > view) continue; const s = iso(q2.x, q2.y);
    x.moveTo(s[0] - 4, s[1]); x.lineTo(s[0] - 2, s[1] - 6); x.moveTo(s[0], s[1]); x.lineTo(s[0], s[1] - 8); x.moveTo(s[0] + 4, s[1]); x.lineTo(s[0] + 2, s[1] - 6); }
  x.stroke();
  const list = [];
  for (const m of mobs()) if (Math.abs(m.x - p.x) < view && Math.abs(m.y - p.y) < view) list.push({ z: m.x + m.y, m });
  for (const o of map.drops) list.push({ z: o.x + o.y, o });
  list.push({ z: p.x + p.y, pl: 1 });
  for (const po of map.portals) list.push({ z: po.x + po.y, po });
  for (const nn of map.npcs) list.push({ z: nn.x + nn.y, npc: nn });
  list.sort((a, b) => a.z - b.z);
  const near = nearNpc();
  for (const e of list) {
    if (e.po) { const s = iso(e.po.x, e.po.y), off = e.po.locked || (e.po.needBoss && !S.bossDone); if (e.po.needBoss && !S.bossDone) continue;
      x.fillStyle = off ? '#888' : '#000'; x.textAlign = 'center'; x.font = 'bold 11px ' + FONT; x.fillText(e.po.locked ? 'FECHADO' : 'PORTAL', s[0], s[1] - 24); x.font = '9px ' + FONT; x.fillText('→ ' + e.po.label, s[0], s[1] + 24); continue; }
    if (e.npc) { const nn = e.npc, N = NPCS[nn.id], s = iso(nn.x, nn.y); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2;
      if (N.look === 'bau') { x.fillRect(s[0] - 14, s[1] - 18, 28, 16); x.strokeRect(s[0] - 14, s[1] - 18, 28, 16); x.beginPath(); x.moveTo(s[0] - 14, s[1] - 12); x.lineTo(s[0] + 14, s[1] - 12); x.stroke(); }
      else if (N.look === 'quadro') { x.fillRect(s[0] - 16, s[1] - 40, 32, 24); x.strokeRect(s[0] - 16, s[1] - 40, 32, 24); x.beginPath(); x.moveTo(s[0] - 10, s[1] - 16); x.lineTo(s[0] - 10, s[1]); x.moveTo(s[0] + 10, s[1] - 16); x.lineTo(s[0] + 10, s[1]); x.stroke(); }
      else if (N.look === 'pedra') { x.beginPath(); x.moveTo(s[0] - 10, s[1]); x.lineTo(s[0] - 6, s[1] - 40); x.lineTo(s[0] + 6, s[1] - 40); x.lineTo(s[0] + 10, s[1]); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#000'; x.font = 'bold 12px ' + FONT; x.textAlign = 'center'; x.fillText('◊', s[0], s[1] - 18); }
      else { x.fillRect(s[0] - 7, s[1] - 26, 14, 24); x.strokeRect(s[0] - 7, s[1] - 26, 14, 24); x.beginPath(); x.arc(s[0], s[1] - 32, 6, 0, TAU); x.fill(); x.stroke();
        if (N.cls) { x.fillStyle = '#000'; x.font = 'bold 10px ' + FONT; x.textAlign = 'center'; x.fillText(CLS[N.cls].name[0], s[0], s[1] - 11); } }
      x.fillStyle = '#000'; x.font = '9px ' + FONT; x.textAlign = 'center'; x.fillText(N.name, s[0], s[1] + 12);
      const mk = npcMark(nn.id); if (mk) { x.font = 'bold 18px ' + FONT; x.lineWidth = 3; x.strokeStyle = '#000'; x.strokeText(mk, s[0], s[1] - 46); x.fillStyle = '#f2c230'; x.fillText(mk, s[0], s[1] - 46); }
      if (near === nn) { x.font = 'bold 10px ' + FONT; x.fillStyle = '#000'; x.fillText('F · falar', s[0], s[1] + 24); }
      continue; }
    if (e.o) { const o = e.o, s = iso(o.x, o.y), bob = Math.sin(o.t * 5) * 1.5 - 6; x.strokeStyle = '#000'; x.lineWidth = 1.5;
      if (o.gold) { x.fillStyle = '#f2c230'; x.beginPath(); x.arc(s[0], s[1] + bob, 3.5 + Math.min(o.gold, 8) * .4, 0, TAU); x.fill(); x.stroke(); }
      else { const B = BASES[o.it.base]; x.fillStyle = B.use === 'hp' ? '#d42a2a' : B.use === 'mp' ? '#2a5ad4' : '#fff'; x.fillRect(s[0] - 7, s[1] + bob - 10, 14, 14); x.strokeRect(s[0] - 7, s[1] + bob - 10, 14, 14);
        if (!B.use) { x.fillStyle = '#000'; x.font = 'bold 10px ' + FONT; x.textAlign = 'center'; x.fillText(B.ic, s[0], s[1] + bob + 1); if (o.it.q >= 2) { x.fillStyle = '#000'; x.fillText(o.it.q === 3 ? '**' : '*', s[0], s[1] + bob - 13); } } }
      continue; }
    if (e.m) { const m = e.m, T = MOBT[m.type], s = iso(m.x, m.y), sc = m.born > 0 ? 1 - m.born / .35 : 1;
      const wob = m.state === 'wind' ? 0 : Math.sin(t * 6 + m.hx) * 1.2, blink = m.state === 'wind' && Math.floor(t * 14) % 2 === 0;
      const squash = m.state === 'wind' ? .8 : 1, rx = m.r * sc * (1 + wob * .03) * (2 - squash), ry = m.r * sc * (.9 - wob * .03) * squash, cy = s[1] - ry;
      x.lineWidth = m.state === 'wind' || m.state === 'lunge' ? 3 : 2; x.strokeStyle = blink ? '#c00' : m.enr ? '#c00' : '#000';
      x.fillStyle = m.flash > 0 || blink ? '#000' : T.fill; x.beginPath(); x.ellipse(s[0], cy, rx, ry, 0, 0, TAU); x.fill(); x.stroke();
      if (m.boss) { x.fillStyle = '#f2c230'; x.beginPath(); x.moveTo(s[0] - 14, cy - ry + 4); x.lineTo(s[0] - 14, cy - ry - 10); x.lineTo(s[0] - 5, cy - ry - 3); x.lineTo(s[0], cy - ry - 12); x.lineTo(s[0] + 5, cy - ry - 3); x.lineTo(s[0] + 14, cy - ry - 10); x.lineTo(s[0] + 14, cy - ry + 4); x.closePath(); x.fill(); x.lineWidth = 1.5; x.strokeStyle = '#000'; x.stroke(); }
      if (m.poisT > 0) { x.strokeStyle = '#3a8a2a'; x.lineWidth = 2; x.beginPath(); x.ellipse(s[0], cy, rx + 3, ry + 3, 0, 0, TAU); x.stroke(); }
      if (m.flash <= 0 && !blink && sc > .9) { const e2 = m.boss ? 3 : 1; x.fillStyle = T.eye; x.fillRect(s[0] - 4 * e2, cy - 3 * e2, 2 * e2, 3 * e2); x.fillRect(s[0] + 2 * e2, cy - 3 * e2, 2 * e2, 3 * e2);
        if (m.state !== 'idle' && m.state !== 'back' && m.style === 'gruda') { x.beginPath(); x.arc(s[0], cy + 3, 1.6, 0, TAU); x.fill(); } }
      x.textAlign = 'center';
      if (m.dis > 0) { x.fillStyle = '#000'; x.font = 'bold 13px ' + FONT; x.fillText('@', s[0], cy - ry - 5); }
      else if (m.stun > 0) { x.fillStyle = '#000'; x.font = 'bold 12px ' + FONT; x.fillText('*', s[0], cy - ry - 5); }
      else if (m.state === 'chase' && !m.boss) { x.fillStyle = '#000'; x.font = 'bold 12px ' + FONT; x.fillText('!', s[0], cy - ry - 5); }
      else if (m.state === 'wind') { x.fillStyle = '#c00'; x.font = 'bold 14px ' + FONT; x.fillText('!!', s[0], cy - ry - (m.boss ? 16 : 5)); }
      if (!m.boss) { if (m.hp < m.max) { const bw = 24, bx = Math.round(s[0] - bw / 2), by = Math.round(s[1] + 5); x.fillStyle = '#fff'; x.fillRect(bx, by, bw, 5); x.fillStyle = '#000'; x.lineWidth = 1; x.strokeStyle = '#000'; x.strokeRect(bx + .5, by + .5, bw - 1, 4); x.fillRect(bx + 1, by + 1, (bw - 2) * Math.max(0, m.hp / m.max), 3); }
        else if (m.state === 'idle') { x.font = '9px ' + FONT; x.fillStyle = '#777'; x.fillText(`${T.name} · ${T.lv}`, s[0], s[1] + 13); } }
      continue; }
    if (e.pl) { const s = iso(p.x, p.y), h = p.s / 2, px = Math.round(s[0]), py = Math.round(s[1]);
      if (p.dead) { x.strokeStyle = '#000'; x.lineWidth = 2; x.strokeRect(px - h + 1, py - p.s - 1, p.s - 2, p.s - 2); }
      else if (!(p.inv > 0 && Math.floor(p.inv * 20) % 2)) { x.fillStyle = p.stun > 0 ? '#555' : '#000'; x.fillRect(px - h, py - p.s - 2, p.s, p.s); }
      const bw = 30, bx = px - bw / 2, by = py + 5;   // só a vida no personagem
      x.fillStyle = '#d9d9d9'; x.fillRect(bx, by, bw, 5); x.fillStyle = '#22b14c'; x.fillRect(bx, by, bw * (p.hp / p.st.maxHp), 5); x.strokeStyle = '#000'; x.lineWidth = 1; x.strokeRect(bx + .5, by + .5, bw - 1, 4);
      if (p.chan > 0) { x.fillStyle = '#000'; x.fillRect(bx, by + 8, bw * (1 - p.chan / BAL.scrollChannel), 3); }
      if (started >= 0 && started < 4) { x.strokeStyle = '#000'; x.lineWidth = 2; x.globalAlpha = 1 - started / 4; x.beginPath(); x.ellipse(px, py - 8, 24, 18, 0, 0, TAU); x.stroke(); x.font = 'bold 11px ' + FONT; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText('VOCÊ', px, py - 34); x.globalAlpha = 1; } }
  }
  for (const f of fx) {
    if (f.pop) { const s = iso(f.x, f.y); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.globalAlpha = 1 - f.t; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = 8 + f.t * 26; x.beginPath(); x.moveTo(s[0] + Math.cos(a) * r * .6, s[1] - 10 + Math.sin(a) * r * .4); x.lineTo(s[0] + Math.cos(a) * r, s[1] - 10 + Math.sin(a) * r * .7); x.stroke(); } x.globalAlpha = 1; continue; }
    if (!f.txt) continue; const s = iso(f.x, f.y), yy = s[1] - 30 - f.t * 28;
    x.globalAlpha = Math.min(1, 1.6 - f.t * 1.6); x.textAlign = 'center'; x.font = (f.big ? 'bold 16px ' : 'bold 12px ') + FONT;
    x.lineWidth = 3; x.strokeStyle = '#fff'; x.strokeText(f.txt, s[0], yy);
    x.fillStyle = { hurt: '#c00', heal: '#1a8a3a', pois: '#1a8a3a', mp: '#2a5ad4', info: '#555' }[f.kind] || '#000'; x.fillText(f.txt, s[0], yy); x.globalAlpha = 1;
  }
  // barra do boss
  x.setTransform(d, 0, 0, d, 0, 0);
  const boss = mobs().find(m => m.boss);
  if (boss) { const bw = Math.min(420, W - 40), bx = (W - bw) / 2; x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(bx - 6, 40, bw + 12, 30); x.fillStyle = '#333'; x.fillRect(bx, 56, bw, 8); x.fillStyle = boss.enr ? '#c00' : '#fff'; x.fillRect(bx, 56, bw * Math.max(0, boss.hp / boss.max), 8);
    x.fillStyle = '#fff'; x.font = 'bold 11px ' + FONT; x.textAlign = 'center'; x.fillText(MOBT.rei.name + (boss.enr ? ' · ENFURECIDO' : ''), W / 2, 52); }
  // minimapa em losango
  const mw = Math.min(220, W * .34), ms = mw / ((map.w + map.h) * IA), mh = (map.w + map.h) * IB * ms, mx = 10, my = 10, ox = mx + map.h * IA * ms;
  x.fillStyle = '#000'; x.fillRect(mx - 4, my - 4, mw + 8, mh + 8); x.strokeStyle = '#666'; x.lineWidth = 1; x.strokeRect(mx - 3.5, my - 3.5, mw + 7, mh + 7);
  { const key = mw + '|' + d, cw = Math.ceil(mw * d), ch = Math.ceil(mh * d);
    let mc = map.mini; const full = !mc || map.miniKey !== key;
    if (full) { mc = map.mini || (map.mini = document.createElement('canvas')); mc.width = cw; mc.height = ch; map.miniKey = key; }
    const cells = full ? null : map.fresh;
    if (full || (cells && cells.length)) { const g = mc.getContext('2d'); g.setTransform(d * ms, 0, 0, d * ms, d * (ox - mx), 0); g.transform(IA, IB, -IA, IB, 0, 0); g.fillStyle = '#fff';
      const cell = i => { const fy = Math.floor(i / map.FW), fx2 = i % map.FW; g.fillRect(fx2 * FOG - 1, fy * FOG - 1, FOG + 2, FOG + 2); };
      if (full) { for (let i = 0; i < map.seen.length; i++) if (map.seen[i]) cell(i); } else for (const i of cells) cell(i); }
    map.fresh = [];
    x.drawImage(mc, mx, my, cw / d, ch / d); }
  x.setTransform(d * ms, 0, 0, d * ms, d * ox, d * my); x.transform(IA, IB, -IA, IB, 0, 0);
  const isSeen = (wx, wy) => map.seen[Math.min(map.FH - 1, Math.floor(wy / FOG)) * map.FW + Math.min(map.FW - 1, Math.floor(wx / FOG))];
  x.strokeStyle = '#000'; x.lineWidth = 24; for (const po of map.portals) if (isSeen(po.x, po.y) && !(po.needBoss && !S.bossDone)) { x.beginPath(); x.arc(po.x, po.y, 60, 0, TAU); x.stroke(); }
  for (const nn of map.npcs) if (isSeen(nn.x, nn.y)) { x.fillStyle = '#f2c230'; x.beginPath(); x.arc(nn.x, nn.y, 45, 0, TAU); x.fill(); }
  x.setTransform(d, 0, 0, d, 0, 0);
  { const s = iso(p.x, p.y); x.fillStyle = '#000'; x.strokeStyle = '#fff'; x.lineWidth = 1; x.fillRect(ox + s[0] * ms - 3, my + s[1] * ms - 3, 6, 6); x.strokeRect(ox + s[0] * ms - 3.5, my + s[1] * ms - 3.5, 7, 7); }
  x.font = 'bold 10px ' + FONT; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(map.name, mx, my + mh + 16);
}

// ================= SALVAR =================
const SAVE_KEY = 'campo-inicial-save-v2';   // v2: save zerado em 07/12/2026
function save() {
  if (SIM) return;
  try {
    const seen = {}; for (const id in MAPS) seen[id] = Array.from(MAPS[id].seen).join('');
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, uid: UID, S: { ...S }, p: { ...p, pending: [], cd: {} }, seen }));
  } catch (e) { /* sem armazenamento: segue sem salvar */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
    const d = JSON.parse(raw); UID = d.uid || 1;
    Object.assign(S, d.S); Object.assign(p, d.p);
    for (const id in d.seen || {}) if (MAPS[id]) { const s = d.seen[id]; for (let i = 0; i < s.length && i < MAPS[id].seen.length; i++) MAPS[id].seen[i] = s.charCodeAt(i) === 49 ? 1 : 0; }
    map = MAPS[S.map] || MAPS.m1; return true;
  } catch (e) { return false; }
}
function newGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ok */ }
  p.x = MAPS.m1.start.x; p.y = MAPS.m1.start.y;
  p.eq.arma = mkItem('treino', 1, 1); p.eq.arma.afx = [];
  gridAdd(S.inv, Object.assign(mkItem('pot_hp'), { n: 5 }));
}
