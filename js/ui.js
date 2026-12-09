'use strict';
/* ============================================================
   CAMPO INICIAL · janelas, HUD, teclas e laço principal
   ============================================================ */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
let dirty = true, toastT = 0;
function uiDirty() { dirty = true; }
function toast(s, t = 1.8) { if (SIM) return; $('toast').textContent = s; $('toast').classList.add('on'); toastT = t; }
function float(wx, wy, txt, big, kind) { if (!SIM) fx.push({ x: wx, y: wy, t: 0, txt, big, kind }); }
// registro de ganhos no canto inferior direito (estilo Maple)
function logGain(txt) {
  if (SIM) return;
  const el = document.createElement('div'); el.textContent = txt; $('log').appendChild(el);
  while ($('log').children.length > 7) $('log').firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, 4000);
}
function setAuto(v) { if (p.dead && v) return; if (v && !S.autoOk) { toast('O automático libera no Vestíbulo', 1.6); return; } if (v) funnel('automatico'); auto = v; manualT = 9; p.fleeing = false; $('autob').setAttribute('aria-pressed', String(v)); toast(v ? 'Caça automática ligada' : 'Caça automática desligada', 1.2); }

// ================= ENTRADA =================
const KEY = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd', KeyK: 'k', KeyC: 'c', KeyR: 'r', KeyZ: 'z', KeyI: 'i', KeyQ: 'q', KeyE: 'e', KeyF: 'f', KeyJ: 'j', KeyM: 'm', Space: 'space', Escape: 'esc', Digit1: '1', Digit2: '2', Numpad1: '1', Numpad2: '2' };
const keyOf = e => KEY[e.code] || (e.key === ' ' ? 'space' : KEY[e.key] || e.key.toLowerCase());
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const t = keyOf(e);
  if (t.length === 1 && 'wasd'.includes(t)) { keys[t] = 1; manualT = 0; e.preventDefault(); return; }
  if (e.repeat) return;
  if (started < 0) return;
  if (t === 'r' && p.dead) revive();
  if (t === 'c') toggleWin('sw'); if (t === 'k') toggleWin('kw'); if (t === 'i') toggleWin('iw'); if (t === 'j') toggleWin('jw'); if (t === 'm') toggleWin('mw');
  if (t === 'q') usePot('hp'); if (t === 'e') usePot('mp'); if (t === 'f') talk();
  if (t === '1' || t === '2') { if (auto) setAuto(false); useSlot(t); }
  if (t === 'space') { e.preventDefault(); if (auto) setAuto(false); dash(); }
  if (t === 'esc') { if (tpGo) { tpGo = null; toast('Viagem cancelada', 1.2); } closeAll(); }
  if (t === 'z') setAuto(!auto);
});
addEventListener('keyup', e => { keys[keyOf(e)] = 0; });
let refocus = false;   // primeiro clique ao voltar para a aba só devolve o foco
addEventListener('blur', () => { for (const t in keys) keys[t] = 0; mouseDown = false; refocus = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden) refocus = true; });
c.addEventListener('contextmenu', e => e.preventDefault());
c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
c.addEventListener('pointerdown', e => { c.focus(); if (refocus) { refocus = false; return; } if (e.button !== 0 || p.dead) return; const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouseDown = true; if (auto) setAuto(false); aimMouse(); basic(); });
addEventListener('pointerup', () => { mouseDown = false; }); addEventListener('pointercancel', () => { mouseDown = false; });
$('autob').addEventListener('click', () => { setAuto(!auto); c.focus(); });

// ================= JANELAS =================
const WINS = ['sw', 'kw', 'iw', 'jw', 'mw', 'gw', 'shw', 'dlg'];
let shopMode = null;
function toggleWin(id, on) { const el = $(id); const v = on === undefined ? !el.classList.contains('on') : on; el.classList.toggle('on', v);
  if (!v && id === 'shw') shopMode = null; dirty = true; render(); c.focus(); }
function closeAll() { for (const id of WINS) toggleWin(id, false); }
document.addEventListener('click', e => { const b = e.target.closest('[data-close]'); if (b) toggleWin(b.dataset.close, false); });

// tooltip
const tip = $('tip');
function showTip(e, lines) { tip.innerHTML = lines.map((l, i) => i ? `<div>${esc(l)}</div>` : `<b>${esc(l)}</b>`).join(''); tip.style.display = 'block'; moveTip(e); }
function moveTip(e) { const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px'; tip.style.top = Math.min(innerHeight - h - 8, e.clientY + 14) + 'px'; }
document.addEventListener('mousemove', e => { if (tip.style.display === 'block') moveTip(e); });
document.addEventListener('mouseover', e => {
  const el = e.target.closest('[data-tipitem],[data-tip]'); if (!el) { tip.style.display = 'none'; return; }
  if (el.dataset.tip) { showTip(e, el.dataset.tip.split('\n')); return; }
  const it = findItem(+el.dataset.tipitem); if (!it) return;
  const L = itemLines(it);
  if (shopMode === 'mercador' && el.dataset.where === 'inv') L.push(`Vender por ${sellPrice(it)} gold (clique)`);
  if (shopMode === 'ferreiro' && el.dataset.where === 'shop') L.push(`Comprar por ${buyPrice(it)} gold (clique)`);
  if (!shopMode && el.dataset.where === 'inv' && isEquip(it)) L.push('Clique para equipar');
  if (!shopMode && el.dataset.where === 'eq') L.push('Clique para tirar');
  showTip(e, L);
});
function findItem(uid) {
  for (const g of [S.inv, S.bau, S.shop]) { const e = g.items.find(e => e.it.uid === uid); if (e) return e.it; }
  for (const s of EQUIP_SLOTS) if (p.eq[s] && p.eq[s].uid === uid) return p.eq[s];
  return S.buyback.find(i => i.uid === uid) || null;
}
const CELL = 30;
function gridHtml(g, where) {
  let h = `<div class="grid" data-grid="${where}" style="width:${g.w * CELL + 2}px;height:${g.h * CELL + 2}px">`;
  for (const e of g.items) { const B = BASES[e.it.base], [w, hh] = SIZE[B.slot];
    h += `<button type="button" class="it ${B.use ? 'u-' + B.use : ''} q${e.it.q ?? ''}" data-tipitem="${e.it.uid}" data-where="${where}" style="left:${e.x * CELL + 1}px;top:${e.y * CELL + 1}px;width:${w * CELL - 2}px;height:${hh * CELL - 2}px">${esc(B.ic)}${e.it.n > 1 ? `<b>${e.it.n}</b>` : ''}${e.it.q >= 2 ? `<i>${e.it.q === 3 ? '**' : '*'}</i>` : ''}</button>`; }
  return h + '</div>';
}
const SLOT_NAME = { arma: 'Arma', capacete: 'Capacete', macacao: 'Macacão', luvas: 'Luvas', botas: 'Botas' };

function render() {
  if (SIM) return;
  dirty = false;
  const cn = p.cls ? CLS[p.cls].name : 'Aprendiz';
  // ---- atributos (C) ----
  if ($('sw').classList.contains('on')) {
    const w = p.st.w, st = p.st;
    $('swb').innerHTML = `<div class="tab"><span>Nível ${p.lv} · ${cn}</span><span>Pontos: <b>${p.ap}</b></span></div>` +
      [{ id: 'vit', ic: 'V', name: 'Vida', tip: `+${BAL.hpPerPt} de vida máxima por ponto`, val: `Vida máx. ${st.maxHp}` },
       { id: 'str', ic: 'D', name: 'Dano', tip: `+${BAL.dmgPerPt} de dano por golpe por ponto`, val: `Dano ${Math.round(w.dmg[0] + st.dmgFlat)}–${Math.round(w.dmg[1] + st.dmgFlat)}` }]
      .map(s => `<div class="srow" data-tip="${esc(s.tip)}"><div class="ic">${s.ic}</div><div><h4>${s.name} · ${p[s.id]} pts</h4><div class="lvl">${s.val}</div></div><button type="button" data-a="${s.id}" ${p.ap > 0 ? '' : 'disabled'} aria-label="Ponto em ${s.name}">+</button></div>`).join('') +
      `<div class="mini">Mana ${st.maxMp} · Defesa ${st.def} · Esquiva ${(st.dodge * 100).toFixed(1)}% · Crítico ${(st.crit * 100).toFixed(1)}%</div>`;
  }
  // ---- skills (K) ----
  if ($('kw').classList.contains('on')) {
    let h = `<div class="tab"><span>Geral</span><span>Pontos: <b>${p.ssp}</b></span></div>`;
    h += GSK.map(s => { const l = p.gsk[s.id]; return `<div class="srow" data-tip="${esc((l ? 'Agora: ' + s.tip(l) : 'Não aprendida') + (l < BAL.gskMax ? '\nPróximo: ' + s.tip(l + 1) : '\nNível máximo'))}"><div class="ic">${s.ic}</div><div><h4>${s.name}</h4><div class="lvl">${l}/${BAL.gskMax}</div></div><button type="button" data-g="${s.id}" ${p.ssp > 0 && l < BAL.gskMax ? '' : 'disabled'} aria-label="Aumentar ${s.name}">+</button></div>`; }).join('');
    h += `<div class="tab"><span>${p.cls ? '1º job · ' + cn : 'Classe'}</span><span>Pontos: <b>${p.sp}</b></span></div>`;
    if (!p.cls) h += '<div class="empty">Termine a missão do Guarda da Trilha para escolher sua classe.</div>';
    else h += SK[p.cls].map(s => { const l = skl(s.id), lock = p.lv < s.req;
      const tp = (l ? 'Agora: ' + s.tip(l) : 'Não aprendida') + (l < s.max ? '\nPróximo: ' + s.tip(l + 1) : '\nNível máximo') + (lock ? `\nLibera no nível ${s.req}` : '') + (s.passive ? '' : `\nPrecisa de ${BASES[CLS[p.cls].wpn].name} equipada`);
      return `<div class="srow${lock ? ' lock' : ''}" data-tip="${esc(tp)}"><div class="ic">${s.ic}</div><div><h4>${s.name}${s.key ? ` [${s.key}]` : ''}</h4><div class="lvl">${s.passive ? 'passiva · ' : ''}${l}/${s.max}</div></div><button type="button" data-k="${s.id}" ${p.sp > 0 && !lock && l < s.max ? '' : 'disabled'} aria-label="Aumentar ${s.name}">+</button></div>`; }).join('');
    $('kwb').innerHTML = h;
  }
  // ---- inventário (I) ----
  if ($('iw').classList.contains('on')) {
    const A = S.autopot;
    $('iwb').innerHTML = `<div class="eqrow">${EQUIP_SLOTS.map(s => { const it = p.eq[s]; return `<div class="eqs" data-eqslot="${s}"><small>${SLOT_NAME[s]}</small>${it ? `<button type="button" class="it q${it.q}" data-tipitem="${it.uid}" data-where="eq" data-slot="${s}">${esc(BASES[it.base].ic)}</button>` : '<span class="vazio"></span>'}</div>`; }).join('')}</div>` +
      gridHtml(S.inv, 'inv') +
      `<div class="apot"><label><input type="checkbox" data-ap="hp" ${A.hp.on ? 'checked' : ''}> Poção de vida abaixo de <input type="number" min="5" max="95" step="5" data-app="hp" value="${A.hp.pct}">%</label>
       <label><input type="checkbox" data-ap="mp" ${A.mp.on ? 'checked' : ''}> Poção de mana abaixo de <input type="number" min="5" max="95" step="5" data-app="mp" value="${A.mp.pct}">%</label></div>` +
      `<div class="meso"><span>Gold</span><b>${p.gold}</b></div>`;
  }
  // ---- missões (J) ----
  if ($('jw').classList.contains('on')) {
    const act = Object.keys(S.qs).filter(id => S.qs[id].state !== 'done'), done = Object.keys(S.qs).filter(id => S.qs[id].state === 'done');
    const card = id => { const Q = QUESTS[id], st = S.qs[id], giver = Q.giver === 'inst' ? (p.cls ? CLS[p.cls].inst : 'Instrutor') : NPCS[Q.giver].name;
      const desc = typeof Q.desc === 'string' ? Q.desc : Q.desc[p.cls] || ''; const rw = [Q.reward.xp ? Q.reward.xp + ' EXP' : '', Q.reward.gold ? Q.reward.gold + ' gold' : ''].filter(Boolean).join(' · ');
      return `<div class="qcard"><h4>${esc(Q.title)}</h4><div>${esc(giver)}</div><p>${esc(desc)}</p>${Q.n ? `<div>Progresso: <b>${Math.min(st.k, Q.n)}/${Q.n}</b></div>` : ''}${rw ? `<div>Recompensa: ${rw}</div>` : ''}${st.state !== 'done' ? `<button type="button" data-tr="${id}">${S.track.includes(id) ? 'Parar de acompanhar' : 'Acompanhar'}</button>` : ''}</div>`; };
    $('jwb').innerHTML = `<div class="tab"><span>Pendentes</span><span>${act.length}</span></div>${act.map(card).join('') || '<div class="empty">Nenhuma missão pendente.</div>'}<div class="tab"><span>Concluídas</span><span>${done.length}</span></div>${done.map(card).join('') || '<div class="empty">Nenhuma ainda.</div>'}`;
  }
  // ---- mapa-múndi (M) ----
  if ($('mw').classList.contains('on')) {
    let h = '<svg viewBox="0 0 900 540" class="world">';
    for (const [a, b] of LINKS) { if (!S.visited.includes(a) || (!S.visited.includes(b) && b !== 'cap2' && !S.visited.includes(a))) continue; const A = WORLD[a], B = WORLD[b]; h += `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#000" stroke-width="2" ${S.visited.includes(b) ? '' : 'stroke-dasharray="6 6"'}/>`; }
    for (const id in WORLD) { const known = S.visited.includes(id), [wx, wy] = WORLD[id], here = id === S.map;
      if (!known && !LINKS.some(([a, b]) => (a === id && S.visited.includes(b)) || (b === id && S.visited.includes(a)))) continue;
      const M = MAPS[id], un = false;
      h += `<g><circle cx="${wx}" cy="${wy}" r="${here ? 22 : 18}" fill="${known ? '#fff' : '#ccc'}" stroke="#000" stroke-width="${here ? 4 : 2}"/><text x="${wx}" y="${wy + 40}" text-anchor="middle" font-size="14" font-weight="700">${known ? esc(M ? M.name : '') : '???'}</text>${known && M ? `<text x="${wx}" y="${wy + 56}" text-anchor="middle" font-size="12">${esc(M.lv)}</text>` : ''}${un ? `<text x="${wx}" y="${wy + 5}" text-anchor="middle" font-size="14">◊</text>` : ''}</g>`; }
    h += '</svg>';
    h += '<div class="mini">Para viajar entre mapas, fale com Virgílio no Limbo.</div>';
    $('mwb').innerHTML = h;
  }
  // ---- Guia de Caçadas ----
  if ($('gw').classList.contains('on')) $('gwb').innerHTML = guideHtml();
  // ---- lojas e baú ----
  if ($('shw').classList.contains('on')) {
    let h = '';
    if (shopMode === 'mercador') {
      $('shh').textContent = 'MERCADOR';
      h += '<div class="tab"><span>Comprar</span><span>Gold: <b>' + p.gold + '</b></span></div><div class="buy">' + ['pot_hp', 'pot_mp', 'perg'].map(b => `<div class="brow"><span>${esc(BASES[b].ic)} ${esc(BASES[b].name)} · ${BASES[b].value} gold</span><button type="button" data-buy="${b}" data-n="1">+1</button><button type="button" data-buy="${b}" data-n="10">+10</button></div>`).join('') + '</div>';
      h += '<div class="tab"><span>Vender</span><span>clique num item do inventário</span></div>';
      h += `<div class="tab"><span>Recompra</span><span>últimos ${BAL.buyback}</span></div><div class="bb">${S.buyback.map(it => `<button type="button" class="it q${it.q ?? ''}" data-bb="${it.uid}" data-tipitem="${it.uid}" data-where="bb">${esc(BASES[it.base].ic)}<small>${sellPrice(it)}</small></button>`).join('') || '<div class="empty">Nada vendido ainda.</div>'}</div>`;
    } else if (shopMode === 'ferreiro') {
      $('shh').textContent = 'FERREIRO';
      h += `<div class="tab"><span>Estoque do nível ${S.shopLv}</span><span>Gold: <b>${p.gold}</b></span></div>` + gridHtml(S.shop, 'shop') + '<div class="mini">O estoque muda a cada nível que você sobe.</div>';
    } else if (shopMode === 'bau') {
      $('shh').textContent = 'BAÚ';
      h += '<div class="tab"><span>Arraste ou clique para mover entre o baú e o inventário</span></div>' + gridHtml(S.bau, 'bau');
    }
    $('shb').innerHTML = h;
  }
  hud(true);
}

// cliques dentro das janelas
document.addEventListener('click', e => {
  if (dragEat) { dragEat = false; return; }
  const t = e.target.closest('button,input'); if (!t) return;
  if (t.dataset.a && p.ap > 0) { p[t.dataset.a]++; p.ap--; recalc(); }
  if (t.dataset.g && p.ssp > 0 && p.gsk[t.dataset.g] < BAL.gskMax) { p.gsk[t.dataset.g]++; p.ssp--; recalc(); }
  if (t.dataset.k) { const d = skDef(t.dataset.k); if (d && p.sp > 0 && p.lv >= d.req && skl(d.id) < d.max) { p.sk[d.id] = skl(d.id) + 1; p.sp--; recalc(); } }
  if (t.dataset.tr) { const id = t.dataset.tr; if (S.track.includes(id)) S.track = S.track.filter(i => i !== id); else if (S.track.length < 3) S.track.push(id); else toast('Você já acompanha 3 missões', 1.4); }
  if (t.dataset.tp) { const id = t.dataset.tp; if (guideOpen(GUIDE.find(g => g.id === id)) && id !== S.map) { closeAll(); tpGo = { id, t: BAL.tpWait }; } }
  if (t.dataset.buy) { const b = t.dataset.buy, n = +t.dataset.n, cost = BASES[b].value * n;
    if (p.gold < cost) toast('Gold insuficiente', 1); else { const it = Object.assign(mkItem(b), { n }); if (gridAdd(S.inv, it)) { p.gold -= cost; } else toast('Inventário cheio', 1); } }
  if (t.dataset.bb) { const i = S.buyback.findIndex(it => it.uid === +t.dataset.bb), it = S.buyback[i], cost = sellPrice(it);
    if (p.gold < cost) toast('Gold insuficiente', 1); else if (gridAdd(S.inv, it)) { p.gold -= cost; S.buyback.splice(i, 1); } else toast('Inventário cheio', 1); }
  if (t.dataset.ap) S.autopot[t.dataset.ap].on = t.checked;
  if (t.dataset.tipitem && !t.dataset.bb) itemClick(+t.dataset.tipitem, t.dataset.where, t.dataset.slot);
  if (t.closest('.win')) { dirty = true; render(); tip.style.display = 'none'; }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset.app) { S.autopot[t.dataset.app].pct = Math.max(5, Math.min(95, +t.value || 30)); } });
function itemClick(uid, where, slot) {
  if (where === 'eq') { const it = p.eq[slot]; if (gridAdd(S.inv, it)) { p.eq[slot] = null; recalc(); } else toast('Inventário cheio', 1); return; }
  if (where === 'shop') { const e = S.shop.items.find(e => e.it.uid === uid), cost = buyPrice(e.it);
    if (p.gold < cost) { toast('Gold insuficiente', 1); return; } if (gridAdd(S.inv, e.it)) { p.gold -= cost; gridRemove(S.shop, uid); logGain(`Comprou ${itemName(e.it)}`); } else toast('Inventário cheio', 1); return; }
  if (where === 'bau') { const it = gridRemove(S.bau, uid); if (!gridAdd(S.inv, it)) { gridAdd(S.bau, it); toast('Inventário cheio', 1); } return; }
  // inventário
  const e = S.inv.items.find(e => e.it.uid === uid); if (!e) return; const it = e.it, B = BASES[it.base];
  if (shopMode === 'mercador') { gridRemove(S.inv, uid); p.gold += sellPrice(it); logGain(`+${sellPrice(it)} Gold`); S.buyback.unshift(it); S.buyback.length = Math.min(S.buyback.length, BAL.buyback); return; }
  if (shopMode === 'bau') { gridRemove(S.inv, uid); if (!gridAdd(S.bau, it)) { gridAdd(S.inv, it); toast('Baú cheio', 1); } return; }
  if (B.use === 'hp') { usePot('hp'); return; } if (B.use === 'mp') { usePot('mp'); return; } if (B.use === 'perg') { useScroll(); closeAll(); return; }
  if (isEquip(it)) { const sl = B.slot, old = p.eq[sl]; gridRemove(S.inv, uid); p.eq[sl] = it;
    if (old && !gridAdd(S.inv, old)) { p.eq[sl] = old; gridAdd(S.inv, it); toast('Sem espaço para trocar', 1.2); return; }
    if (B.cls && p.cls && B.cls !== p.cls) toast(`Equipada · as skills de ${CLS[p.cls].name} não funcionam com ${B.name}`, 2.4);
    recalc(); }
}

// ================= GUIA DE CAÇADAS =================
function guideOpen(g) { if (!g || g.locked) return false; return g.unlock === 'visit' ? S.visited.includes(g.id) : p.lv >= g.unlock; }
function guideHtml() {
  return GUIDE.map(g => {
    if (g.locked) return `<div class="gcard off"><h4>???</h4><p>${esc(g.locked)}</p></div>`;
    const M = MAPS[g.id], ok = guideOpen(g);
    const need = g.unlock === 'visit' ? (g.via ? `Chegue andando por ${g.via}` : 'Chegue nele andando') : `Libera no nível ${g.unlock}`;
    if (!ok && !S.visited.includes(g.id)) return `<div class="gcard off"><h4>??? <span>nível ${esc(M.lv)}</span></h4><p>${need}</p></div>`;
    const T = MOBT[M.mob], diff = T.lv - p.lv, st = diff <= -5 ? 1 : diff <= -2 ? 2 : diff <= 1 ? 3 : diff <= 3 ? 4 : 5;
    const n = M.spawns.filter(s => !s.boss).length, w = T.drop, top = Object.keys(w).filter(k => w[k] === Math.max(...Object.values(w)));
    const drops = top.length === 3 ? 'armas de todas as classes por igual' : 'mais ' + top.map(k => BASES[k].name).join(' e ');
    const q = Object.keys(S.qs).filter(id => S.qs[id].state === 'active' && (QUESTS[id].kill === M.mob || QUESTS[id].map === g.id)).map(id => QUESTS[id].title);
    return `<div class="gcard${ok ? '' : ' off'}"><h4>${esc(M.name)} <span>${'★'.repeat(st)}${'☆'.repeat(5 - st)}</span></h4>
      <p>Nível recomendado <b>${esc(M.lv)}</b> · ${esc(T.name)} nível ${T.lv} · cerca de ${n} no mapa, em bandos de até 3</p>
      <p>Como atacam: uns ${STYLE_TXT.bote}; outros ${STYLE_TXT.gruda}. O bando vizinho vem junto.</p>
      ${M.boss ? `<p>Chefe: <b>${esc(MOBT[M.boss].name)}</b> na arena do fim do mapa (ataque em linha, fica furioso com pouca vida).</p>` : ''}
      <p>Jogadores no mapa agora: <b>${S.map === g.id ? 1 : 0}</b> · drops: ${drops} · você já derrotou ${S.kills[g.id] || 0} aqui${q.length ? ` · missão ativa: ${esc(q.join(', '))}` : ''}</p>
      <button type="button" data-tp="${g.id}" ${ok && S.map !== g.id ? '' : 'disabled'}>${ok ? (S.map === g.id ? 'Você está aqui' : `Ir para lá (${BAL.tpWait} s)`) : need}</button></div>`;
  }).join('');
}

// ================= ARRASTAR ITENS =================
let drag = null, dragEat = false, tpGo = null;   // tpGo: viagem do Guia em contagem
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.it[data-tipitem]'); if (!b || e.button !== 0) return;
  const where = b.dataset.where; if (!['inv', 'bau', 'eq'].includes(where)) return;
  const r = b.getBoundingClientRect(); drag = { b, uid: +b.dataset.tipitem, where, slot: b.dataset.slot, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, g: null };
});
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.g) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    drag.g = drag.b.cloneNode(true); drag.g.classList.add('ghost'); const r = drag.b.getBoundingClientRect(); drag.g.style.width = r.width + 'px'; drag.g.style.height = r.height + 'px'; drag.g.style.left = drag.g.style.top = '';
    document.body.appendChild(drag.g); drag.b.classList.add('dragging'); tip.style.display = 'none'; }
  drag.g.style.left = (e.clientX - drag.ox) + 'px'; drag.g.style.top = (e.clientY - drag.oy) + 'px';
});
addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d || !d.g) return;
  d.g.remove(); d.b.classList.remove('dragging'); dragEat = true; setTimeout(() => { dragEat = false; }, 0);
  const under = document.elementFromPoint(e.clientX, e.clientY);
  dropItem2(d, under, e.clientX - d.ox, e.clientY - d.oy); dirty = true; render();
});
function dropItem2(d, under, left, top) {
  if (!under) return;
  const src = d.where === 'eq' ? null : (d.where === 'inv' ? S.inv : S.bau);
  const entry = src && src.items.find(en => en.it.uid === d.uid), it = d.where === 'eq' ? p.eq[d.slot] : entry && entry.it;
  if (!it) return;
  const B = BASES[it.base], [w, h] = SIZE[B.slot];
  const gEl = under.closest('[data-grid]'), eqEl = under.closest('[data-eqslot]');
  if (eqEl) { if (d.where === 'inv' && isEquip(it) && B.slot === eqEl.dataset.eqslot) { const sm = shopMode; shopMode = null; itemClick(d.uid, 'inv'); shopMode = sm; } else if (d.where !== 'eq') toast('Esse item não vai nesse lugar', 1); return; }
  if (gEl && (gEl.dataset.grid === 'inv' || gEl.dataset.grid === 'bau')) {
    const g = gEl.dataset.grid === 'inv' ? S.inv : S.bau, r = gEl.getBoundingClientRect();
    const cx = Math.round((left - r.left - 1) / CELL), cy = Math.round((top - r.top - 1) / CELL);
    // poção em cima da mesma poção: junta a pilha
    const tgt = g.items.find(en => en !== entry && en.it.base === it.base && B.stack && cx >= en.x - 1 && cx <= en.x + 1 && cy >= en.y - 1 && cy <= en.y + 1);
    if (tgt && src) { const k = Math.min(it.n, B.stack - tgt.it.n); tgt.it.n += k; it.n -= k; if (!it.n) gridRemove(src, d.uid); return; }
    if (!gridFits(g, w, h, cx, cy, g === src ? entry : null)) { toast('Não cabe aí', 1); return; }
    if (g === src) { entry.x = cx; entry.y = cy; return; }
    if (src) gridRemove(src, d.uid); else { p.eq[d.slot] = null; recalc(); }
    g.items.push({ it, x: cx, y: cy }); return;
  }
  if (under.closest('#shw') && shopMode === 'mercador' && d.where === 'inv') itemClick(d.uid, 'inv');
}

// ================= NPCs: conversa =================
function say(name, text, buttons) {
  $('dlgh').textContent = name; $('dlgt').textContent = text; $('dlgb').innerHTML = '';
  for (const [label, sub, fn] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = esc(label) + (sub ? `<small>${esc(sub)}</small>` : ''); b.onclick = fn; $('dlgb').appendChild(b); }
  toggleWin('dlg', true);
}
const closeBtn = ['Ok', '', () => toggleWin('dlg', false)];
function openFn(fn) {
  toggleWin('dlg', false);
  if (fn === 'mercador' || fn === 'ferreiro' || fn === 'bau') { if (fn === 'ferreiro' && S.shopLv !== p.lv) restock(); shopMode = fn; toggleWin('shw', true); toggleWin('iw', true); }
  if (fn === 'guia') toggleWin('gw', true);
}
function restock() {
  S.shop = mkGrid(12, 6); S.shopLv = p.lv; const own = p.cls;
  const wpn = () => { const w = { espada: 1 / 3, arco: 1 / 3, adagas: 1 / 3 }; if (own) w[CLS[own].wpn] += .15; return pickW(w); };
  const prof = () => own && Math.random() < .5 ? own : null;
  const list = [mkItem(wpn(), p.lv, rollQ()), mkItem('capacete', p.lv, rollQ()), mkItem('macacao', p.lv, rollQ(), prof()), mkItem('luvas', p.lv, rollQ(), prof()), mkItem('botas', p.lv, rollQ(), prof())];
  while (list.length < BAL.shopSize) { const r = Math.random(); list.push(r < .3 ? mkItem(wpn(), p.lv, rollQ()) : mkItem(['capacete', 'macacao', 'luvas', 'botas'][rint(0, 3)], p.lv, rollQ(), prof())); }
  for (const it of list) gridAdd(S.shop, it);
}
function talk() {
  const nn = nearNpc(); if (!nn || p.dead) return;
  const id = nn.id, N = NPCS[id];
  // apresentação na primeira visita
  if (N.intro && !S.intro.includes(id) && !(N.cls && p.cls && N.cls !== p.cls)) {
    S.intro.push(id);
    say(N.name, N.intro, [['Ok', '', () => { if (N.opens) openFn(N.opens); else if (N.cls) talk(); else toggleWin('dlg', false); }]]); return;
  }
  if (N.opens) { openFn(N.opens); return; }
  if (id === 'quadro') { say(N.name, N.intro, [closeBtn]); return; }
  if (id === 'guarda') return talkGuarda(N);
  if (N.cls) {
    if (!p.cls) { say(N.name, 'Volte quando tiver escolhido um caminho.', [closeBtn]); return; }
    if (N.cls !== p.cls) { say(N.name, `Você não é da minha turma. Fale com ${CLS[p.cls].inst}.`, [closeBtn]); return; }
    const qid = nextInstQuest(), Q = QUESTS[qid];
    if (qid === 'job2') { say(N.name, p.lv >= 30 ? 'Você chegou longe. O próximo caminho ainda está sendo preparado... volte em breve.' : `Continue treinando. Me procure no nível 30.`, [closeBtn]); return; }
    const desc = Q.desc[p.cls];
    if (!S.qs[qid]) { if (p.lv < Q.lv) { say(N.name, `Ainda é cedo. Volte no nível ${Q.lv}.`, [closeBtn]); return; }
      say(N.name, desc, [['Aceitar', '', () => { questStart(qid); toggleWin('dlg', false); }], ['Agora não', '', () => toggleWin('dlg', false)]]); return; }
    if (questReady(qid)) { say(N.name, `Muito bem. Aqui está sua recompensa: ${Q.reward.xp} de EXP e ${Q.reward.gold} de gold.`, [['Ok', '', () => { questDone(qid); toggleWin('dlg', false); }]]); return; }
    say(N.name, `${desc} (${S.qs[qid].k}/${Q.n})`, [closeBtn]); return;
  }
}
function talkGuarda(N) {
  const g = S.qs.guarda, Q = QUESTS.guarda;
  if (!g) { say(N.name, `Este é o Vestíbulo. Aqui correm os que viveram sem escolher lado nenhum, atrás de uma bandeira vazia. Derrote ${Q.n} Porta-bandeiras e volte aqui. Depois eu te mostro a barca.`, [['Aceitar', '', () => { questStart('guarda'); toggleWin('dlg', false); }], ['Agora não', '', () => toggleWin('dlg', false)]]); return; }
  if (g.state === 'active' && g.k < Q.n) { say(N.name, `Ainda faltam ${Q.n - g.k} Porta-bandeiras.`, [closeBtn]); return; }
  if (g.state === 'active') { questDone('guarda'); questStart('covil');
    say(N.name, 'Bom. Siga para leste, até a Margem do Aqueronte. Caronte não leva vivos na barca, então vai ser preciso convencê-lo. Do outro lado fica o Limbo.', [closeBtn]); return; }
  if (!S.bosses.m3) say(N.name, 'A Margem do Aqueronte fica a leste. Vença Caronte e a barca te leva ao Limbo.', [closeBtn]);
  else say(N.name, 'Te espero no Limbo.', [closeBtn]);
}
function chooseClass(cid) {
  p.cls = cid; funnel('classe');
  const it = mkItem(CLS[cid].wpn, 10, 1); it.afx = [];
  const old = p.eq.arma; p.eq.arma = it; if (old) gridAdd(S.inv, old);
  p.sp += BAL.spOnJob + Math.max(0, p.lv - 10) * BAL.spPerLv; recalc();
  fx.push({ x: p.x, y: p.y, t: 0, ring: 1 });
  say('Virgílio', `Agora você é ${CLS[cid].name}. Tome esta ${BASES[CLS[cid].wpn].name}, já equipada, e aperte K para ver suas skills. ${CLS[cid].inst} tem trabalho para você. Quando quiser descer, fale comigo: eu te levo à Luxúria, o primeiro círculo de verdade. Deixe o automático ligado (Z) e ele caça por você, mesmo com a aba escondida.`, [closeBtn]);
}
function onLimbo() {
  if (p.cls) return;
  say('Virgílio', 'Este é o Limbo, o único lugar do Inferno sem castigo. Daqui em diante você renasce aqui. Antes de descer, escolha o seu caminho. A escolha é para sempre.',
    Object.keys(CLS).map(cid => [CLS[cid].name, CLS[cid].desc, () => chooseClass(cid)]));
}
function onAutoUnlock() {
  say('Virgílio', 'Daqui em diante você pode deixar o corpo caçar sozinho. Aperte Z (ou o botão AUTO) e ele luta, pega o que cai e bebe poção. Ele continua mesmo com a aba escondida. Quando voltar, eu te conto o que aconteceu.', [['Entendi', '', () => toggleWin('dlg', false)]]);
}
function showReport() {
  const mins = Math.round((Date.now() - rep.t) / 60000), h = Math.floor(mins / 60), m = mins % 60;
  const best = rep.items.slice().sort((a, b) => (b.q || 0) - (a.q || 0)).slice(0, 5).map(it => itemName(it));
  const lines = [`Você ficou fora ${h ? h + ' h ' : ''}${m} min.`, `Condenados derrotados: ${rep.kills}`, `EXP: +${rep.xp.toLocaleString('pt-BR')}${rep.lv ? ` (+${rep.lv} ${rep.lv > 1 ? 'níveis' : 'nível'})` : ''}`, `Gold: +${rep.gold}`];
  if (best.length) lines.push(`Melhores itens: ${best.join(', ')}`);
  if (stats.deaths > rep.deaths0) lines.push(`Mortes: ${stats.deaths - rep.deaths0}`);
  say('Relatório da Volta', lines.join('\n'), [closeBtn]);
}

// ================= HUD =================
let shownKey = '';
const hC = {}; const setH = (id, v) => { v = Math.round(v); if (hC[id] === v) return; hC[id] = v; $(id).querySelector('u').style.height = v + '%'; };
const tC = {}; const setT = (id, cls, on) => { const k = id + cls; if (tC[k] === on) return; tC[k] = on; $(id).classList.toggle(cls, on); };
function hud(force) {
  const st = p.st;
  setT('autob', 'wait', auto && manualT < 2);
  setT('lowhp', 'on', !p.dead && p.hp < st.maxHp * BAL.lowHp);
  setH('dsh', p.dashCd / BAL.dashCd * 100);
  setT('dsh', 'off', !p.gsk.esq || p.mp < st.dashCost);
  for (const [id, b] of [['potq', 'hp'], ['pote', 'mp']]) setH(id, p.potCd / BAL.potCd * 100);
  if (p.cls) for (const key of ['1', '2']) { const d = SK[p.cls].find(s => s.key === key); const el = $('sk' + key); if (!d) continue; const l = skl(d.id), tot = l ? d.cd(l) : 1;
    setH('sk' + key, l && p.cd[d.id] > 0 ? p.cd[d.id] / tot * 100 : 0); }
  const tr = S.track.map(id => { const Q = QUESTS[id], s = S.qs[id]; if (!s) return ''; return Q.n ? `${esc(Q.title)} <b>${Math.min(s.k, Q.n)}/${Q.n}</b>${s.k >= Q.n ? ' ✓' : ''}` : esc(Q.title); }).filter(Boolean).join('<br>');
  const k = [p.lv, Math.ceil(p.hp), st.maxHp, Math.floor(p.mp), st.maxMp, p.xp, p.ap, p.sp, p.ssp, gridCount(S.inv, S.autopot.hp.item), gridCount(S.inv, S.autopot.mp.item), p.cls, tr].join('|');
  if (k === shownKey && !force) return; shownKey = k;
  const need = xpNeed();
  $('hpi').style.width = (p.hp / st.maxHp * 100) + '%'; $('hpt').textContent = Math.ceil(p.hp) + ' / ' + st.maxHp;
  $('mpi').style.width = (p.mp / st.maxMp * 100) + '%'; $('mpt').textContent = Math.floor(p.mp) + ' / ' + st.maxMp;
  $('xpi').style.width = (p.xp / need * 100) + '%'; $('xpt').textContent = `EXP ${p.xp} / ${need} [${(p.xp / need * 100).toFixed(2)}%]`;
  $('apb').style.display = p.ap > 0 ? 'block' : 'none'; $('apn').textContent = p.ap;
  $('spb').style.display = p.sp + p.ssp > 0 ? 'block' : 'none'; $('spn').textContent = p.sp + p.ssp;
  $('potq').querySelector('b').textContent = gridCount(S.inv, S.autopot.hp.item); $('pote').querySelector('b').textContent = gridCount(S.inv, S.autopot.mp.item);
  for (const key of ['1', '2']) { const el = $('sk' + key), d = p.cls && SK[p.cls].find(s => s.key === key); el.style.display = d ? 'flex' : 'none'; if (d) { el.querySelector('span').textContent = d.ic; el.title = `${d.name} (${key})`; el.classList.toggle('off', !skl(d.id)); } }
  $('quest').style.display = tr ? 'block' : 'none'; $('quest').innerHTML = tr;
}

// ================= LAÇO =================
// A lógica roda em passos de no máximo 0,05 s. Com a aba escondida o navegador pausa o desenho,
// então um relógio próprio continua a simulação (com o automático ligado) e recupera o tempo atrasado aos poucos.
let last = performance.now(), saveT = 0, lastTp = performance.now(), simDebt = 0, simLast = performance.now();
function simStep(d) { if (started >= 0) started += d; update(started >= 0 ? d : 0); saveT += d; if (saveT > 10) { saveT = 0; save(); } }
function simCatchUp(budgetMs) {
  const t0 = performance.now();
  while (simDebt > 0 && performance.now() - t0 < budgetMs) { const d = Math.min(.05, simDebt); simDebt -= d; simStep(d); }
}
setInterval(() => {
  const now = performance.now();
  if (!document.hidden) { simLast = now; return; }
  if (started >= 0 && auto && !p.dead) simDebt += (now - simLast) / 1000;
  simLast = now; simCatchUp(250);
}, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { rep.on = true; rep.t = Date.now(); rep.xp = rep.lv = rep.gold = rep.kills = 0; rep.items = []; rep.deaths0 = stats.deaths; simLast = performance.now(); }
  else { last = performance.now(); save(); }
});
function loop(n) {
  let dt = Math.min((n - last) / 1000, .05); last = n;
  if (simDebt > 0) { simCatchUp(12); dt = 0; }
  if (stop > 0) { stop -= dt; dt = 0; }
  if (started >= 0) started += dt;
  update(started >= 0 ? dt : 0); draw(n);
  if (dirty) render(); else hud();
  if (rep.on && simDebt <= 0) { rep.on = false; if (Date.now() - rep.t > 120000 && rep.kills > 0) showReport(); }
  if (tpGo) { if (p.dead) tpGo = null; else { const before = Math.ceil(tpGo.t); tpGo.t -= (n - lastTp) / 1000; const now = Math.ceil(tpGo.t);
      if (tpGo.t <= 0) { const id = tpGo.id; tpGo = null; switchMap(id); } else if (now !== before || !$('toast').classList.contains('on')) toast(`Indo para ${MAPS[tpGo.id].name} em ${now} s · Esc cancela`, 1.2); } }
  lastTp = n;
  if (toastT > 0) { toastT -= dt || .016; if (toastT <= 0) $('toast').classList.remove('on'); }
  saveT += dt; if (saveT > 10) { saveT = 0; save(); }
  requestAnimationFrame(loop);
}
addEventListener('beforeunload', save);

// ================= INÍCIO =================
const hadSave = load();
if (!hadSave) newGame();
recalc(); if (!hadSave) { p.hp = p.st.maxHp; p.mp = p.st.maxMp; }
snapCam(); $('zone').textContent = map.name;
$('cont').style.display = hadSave ? '' : 'none';
$('cont').addEventListener('click', () => { $('start').classList.add('off'); started = 0; c.focus(); });
const intro = () => { funnel('comecou'); toast('Você acordou perdido na Selva Escura. Clique para atacar os Perdidos.', 5); };
$('novo').addEventListener('click', () => {
  if (!hadSave) { $('start').classList.add('off'); started = 0; c.focus(); intro(); return; }
  const btn = $('novo'); if (!btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = 'Clique de novo para apagar o progresso'; return; }
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ok */ } location.reload();
});
if (!hadSave) $('novo').textContent = 'Começar';
requestAnimationFrame(loop);
window.__g = { setAuto, simStep, rep, showReport, get simDebt() { return simDebt; }, set simDebt(v) { simDebt = v; }, p, S, BAL, MAPS, MOBT, stats, cam, update, switchMap, mkItem, gridAdd, recalc, get map() { return map; }, talk, chooseClass, questStart, worldToScreen, setSim: v => { SIM = v; } };
