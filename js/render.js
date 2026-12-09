// Desenho do jogo (canvas 2D). Separado da lógica para a arte entrar sem mexer no game.js.
// Usa o estado global de game.js (map, p, cam, mobs, ...); carregado depois dele.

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
    const off = po.locked || (po.needBoss && !bossDone());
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
    if (e.po) { const s = iso(e.po.x, e.po.y), off = e.po.locked || (e.po.needBoss && !bossDone()); if (e.po.needBoss && !bossDone()) continue;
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
    x.fillStyle = '#fff'; x.font = 'bold 11px ' + FONT; x.textAlign = 'center'; x.fillText(MOBT[boss.type].name + (boss.enr ? ' · ENFURECIDO' : ''), W / 2, 52); }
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
  x.strokeStyle = '#000'; x.lineWidth = 24; for (const po of map.portals) if (isSeen(po.x, po.y) && !(po.needBoss && !bossDone())) { x.beginPath(); x.arc(po.x, po.y, 60, 0, TAU); x.stroke(); }
  for (const nn of map.npcs) if (isSeen(nn.x, nn.y)) { x.fillStyle = '#f2c230'; x.beginPath(); x.arc(nn.x, nn.y, 45, 0, TAU); x.fill(); }
  x.setTransform(d, 0, 0, d, 0, 0);
  { const s = iso(p.x, p.y); x.fillStyle = '#000'; x.strokeStyle = '#fff'; x.lineWidth = 1; x.fillRect(ox + s[0] * ms - 3, my + s[1] * ms - 3, 6, 6); x.strokeRect(ox + s[0] * ms - 3.5, my + s[1] * ms - 3.5, 7, 7); }
  x.font = 'bold 10px ' + FONT; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(map.name, mx, my + mh + 16);
}

