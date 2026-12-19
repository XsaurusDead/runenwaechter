// Stationen im Schloss: Globus (Ebene, Schwierigkeit), Zauberladen, Spiegel (Magier, Kostüm),
// Stabständer (Stab, Anhänger, Leuchtspur), Lesepult (Startzauber), Trophäenwand (Erfolge).
import { Board, hex } from './board.js';
import { SPELLS, RARITY, ELEMENT, CHARACTERS, FINDABLE, spellStats } from './spells.js';
import { RUNES } from './runes.js';
import {
  profile, saveProfile, DIFFS, LEVELS, ACHIEVEMENTS, WANDS, CHARMS, TRAILS, CHAR_NEED,
  stat, tierOf, hasTier, needText, tierLabel, tierReward, charUnlocked, levelUnlocked, shopLevel, shopPrice, buySpell, startRarity,
  costumesFor, currentCostume, currentWand, currentCharm, currentTrail, discount, skinOwned, buySkin,
} from './progress.js';

const EL = Object.keys(ELEMENT);
const elColors = EL.map(e => hex(ELEMENT[e].color));
const runeName = (id) => RUNES[id]?.name || id;
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const pct = (v) => Math.round(v * 100) + ' %';

// ctx: { sfx(name), startRun(levelIndex, diffIndex), onEquip() }
export function makeStations(hub, ctx) {
  const st = hub.stations, boards = {}, list = [];
  for (const [k, s] of Object.entries(st)) { const b = new Board(s.w); b.mesh.position.set(s.x, s.y, s.z); b.mesh.rotation.y = s.ry; hub.group.add(b.mesh); boards[k] = b; list.push(b); }
  const S = { level: Math.max(0, LEVELS.findIndex(l => l.id === profile.level)), diff: profile.diff || 0, shopEl: 0, lookPage: 0, skinChar: Math.max(0, CHARACTERS.findIndex(c => c.id === profile.char)), skinSel: null, gearTab: 0, gearPage: 0, slot: 0, pultEl: 0, achPage: 0, msg: {} };
  const say = (k, m, c = '#ffb060') => { S.msg[k] = { m, c }; };
  const ok = () => ctx.sfx('rune'), no = () => ctx.sfx('locked'), tick = () => ctx.sfx('draw');
  const all = () => { for (const b of list) b.invalidate(); };
  const equip = () => { saveProfile(); ctx.onEquip(); all(); };
  const note = (ui, k, y) => { const m = S.msg[k]; if (m) ui.wrap(m.m, ui.W / 2, y, ui.W - 100, { size: 23, color: m.c, align: 'center', maxLines: 2 }); };

  // ---------------------------------------------------------------- Globus
  boards.globus.set((ui) => {
    const { W } = ui; ui.frame('Weltenglobus', `${profile.coins} Münzen`);
    ui.text('Ebene', 40, 126, { size: 24, color: '#9a8eaa', bold: true }); ui.text('Schwierigkeit', 560, 126, { size: 24, color: '#9a8eaa', bold: true });
    LEVELS.forEach((l, i) => {
      const open = levelUnlocked(l), best = profile.best[l.id + ':' + S.diff];
      const sub = !l.built ? 'folgt in der nächsten Bauphase' : !open ? 'gesperrt' : best ? `Bestzeit ${fmtTime(best)} · ${l.sub}` : l.sub;
      ui.button(36, 150 + i * 104, 500, 92, `${l.id}  ${l.name}`, () => { S.level = i; hub.setLevel(i); tick(); if (!l.built) say('globus', `${l.name} wird in der nächsten Bauphase gebaut.`); else if (!open) say('globus', 'Gesperrt. ' + needText(l.need)); else S.msg.globus = null; }, { sel: S.level === i, off: false, align: 'left', lock: !open || !l.built, sub, color: open && l.built ? '#ffffff' : '#9a90a8' });
    });
    DIFFS.forEach((d, i) => ui.button(556, 150 + i * 78, 432, 68, d.name, () => { S.diff = i; profile.diff = i; saveProfile(); tick(); }, { sel: S.diff === i, align: 'left', color: hex(d.color), sub: `Münzen ×${String(d.coins).replace('.', ',')} · Beute: ${d.lootText}`, size: 27 }));
    const d = DIFFS[S.diff], l = LEVELS[S.level], can = l.built && levelUnlocked(l);
    ui.text(`Gegner: Leben ${pct(d.hp)} · Schaden ${pct(d.dmg)} · Anzahl ${pct(d.spawn)}`, W / 2, 492, { size: 25, align: 'center', color: '#d8cce8' });
    const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0];
    ui.text(`Du spielst ${c.name}, ${c.title} – Magier und Zauber wechselst du in deinem Zimmer`, W / 2, 530, { size: 22, align: 'center', color: '#9a8eaa' });
    note(ui, 'globus', 574);
    ui.button(W / 2 - 250, 626, 500, 96, 'Abenteuer beginnen', () => { profile.level = l.id; saveProfile(); ctx.startRun(S.level, S.diff); }, { off: !can, color: '#9aff9a', size: 36, fill: can ? 'rgba(90,200,110,0.22)' : null });
  });

  // ---------------------------------------------------------------- Zauberladen
  boards.laden.set((ui) => {
    const { W } = ui, disc = discount();
    ui.frame('Zauberladen', `${profile.coins} Münzen`);
    ui.tabs(EL.map(e => ELEMENT[e].name), S.shopEl, 108, (i) => { S.shopEl = i; tick(); }, { colors: elColors });
    const ids = FINDABLE.filter(id => SPELLS[id].el === EL[S.shopEl]);
    const rowH = Math.min(92, 500 / Math.max(1, ids.length));
    ids.forEach((id, i) => {
      const sp = SPELLS[id], y = 172 + i * rowH, lvl = shopLevel(id), price = shopPrice(id);
      ui.g.fillStyle = 'rgba(255,255,255,0.05)'; ui.g.fillRect(36, y + 3, W - 72, rowH - 6);
      ui.rune(sp.rune, 46, y + 8, rowH - 16, lvl >= 0 ? hex(sp.color) : '#7a7088');
      ui.text(sp.name, 46 + rowH, y + rowH * 0.3, { size: 28, bold: true, title: true, color: lvl >= 0 ? hex(RARITY[lvl].color) : '#d8cce8' });
      ui.text(`${sp.desc} · ${sp.mana} Mana · Rune: ${runeName(sp.rune)}`, 46 + rowH, y + rowH * 0.62, { size: 19, color: '#b8acc8', maxW: 520 });
      ui.text(`Legendär: ${sp.legend || '–'}`, 46 + rowH, y + rowH * 0.86, { size: 17, color: '#a8905a', maxW: 520 });
      ui.pips(700, y + rowH / 2, 4, lvl + 1, RARITY.map(r => hex(r.color)), 8, 22);
      if (price == null) ui.text('vollständig', W - 46, y + rowH / 2, { size: 22, align: 'right', color: '#7dff9a', bold: true });
      else { const R = RARITY[lvl + 1], can = profile.coins >= price; ui.button(W - 236, y + 10, 196, rowH - 20, `${price}`, () => { if (buySpell(id)) { ok(); say('laden', `${sp.name} ist jetzt bis ${RARITY[shopLevel(id)].name} in Truhen zu finden.`, '#9aff9a'); ctx.onEquip(); all(); } else { no(); say('laden', `Dafür fehlen dir ${price - profile.coins} Münzen.`); } }, { color: can ? hex(R.color) : '#8a809a', sub: lvl < 0 ? 'freischalten' : R.name, size: 26 }); }
    });
    const y0 = 172 + ids.length * rowH + 14;
    note(ui, 'laden', y0 + 10);
    ui.wrap(`Freigeschaltete Zauber findest du als Schriftrollen in Truhen – höchstens in der gekauften Seltenheit.${disc ? ` Dein Sammler-Rabatt: ${pct(disc)}.` : ''}`, W / 2, 728, W - 100, { size: 19, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Spiegel: Magier und Skin
  const charButtons = (ui, y, sel, pick, h = 62) => {
    const bw = (ui.W - 72 - 4 * 8) / 5;
    CHARACTERS.forEach((c, i) => { const open = charUnlocked(c.id); ui.button(36 + (i % 5) * (bw + 8), y + Math.floor(i / 5) * (h + 8), bw, h, c.name, () => pick(c, i, open), { sel: sel === c.id, sub: c.title, lock: !open, color: open ? hex(ELEMENT[c.el].color) : '#9a90a8', size: 23, align: open ? 'center' : 'left' }); });
  };
  const swatch = (ui, k, x, y) => { ui.g.fillStyle = k.color; ui.g.fillRect(x, y, 30, 42); ui.g.fillStyle = k.accent; ui.g.fillRect(x + 32, y, 16, 42); };
  boards.spiegel.set((ui) => {
    ui.frame('Spiegel', 'Magier und Skin');
    charButtons(ui, 108, profile.char, (c, i, open) => { if (!open) { no(); say('spiegel', 'Gesperrt. ' + needText(CHAR_NEED[c.id])); return; } profile.char = c.id; S.msg.spiegel = null; ok(); equip(); });
    const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0];
    c.base.forEach((id, i) => { const sp = SPELLS[id], x = 36 + i * 480; ui.g.fillStyle = 'rgba(255,255,255,0.05)'; ui.g.fillRect(x, 256, 472, 76); ui.rune(sp.rune, x + 8, 262, 64, hex(sp.color)); ui.text(sp.name, x + 84, 280, { size: 26, bold: true, title: true }); ui.text(`${sp.desc} · Rune: ${runeName(sp.rune)}`, x + 84, 312, { size: 19, color: '#b8acc8', maxW: 376 }); });
    const cur = currentCostume(c.id);
    costumesFor(c.id).forEach((k, i) => {
      const own = skinOwned(k), x = 36 + (i % 2) * 480, y = 348 + Math.floor(i / 2) * 84;
      ui.button(x, y, 472, 74, k.name, () => { if (!own) { no(); say('spiegel', `Den Skin „${k.name}“ kaufst du im Skin-Laden (im Zauberladen, ${k.price} Münzen).`); return; } profile.costume[c.id] = k.name; S.msg.spiegel = null; ok(); equip(); }, { sel: cur.id === k.id, lock: !own, align: 'left', sub: k.slot === 1 ? 'Grundlook' : own ? 'gekauft' : `Skin-Laden · ${k.price} Münzen`, color: own ? '#ffffff' : '#9a90a8', size: 26 });
      swatch(ui, k, x + 410, y + 16);
    });
    note(ui, 'spiegel', 636);
    ui.wrap('Jeder Magier hat zwei eigene Basiszauber. Weitere Magier schalten Erfolge frei, weitere Skins gibt es im Skin-Laden.', ui.W / 2, 700, ui.W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Skin-Laden: Skins ansehen (an der Puppe) und kaufen
  const showDoll = () => { const c = CHARACTERS[S.skinChar], list = costumesFor(c.id); hub.setDoll((list.find(k => k.id === S.skinSel) || currentCostume(c.id)).file); };
  boards.skins.set((ui) => {
    const { W } = ui; ui.frame('Skin-Laden', `${profile.coins} Münzen`);
    charButtons(ui, 108, CHARACTERS[S.skinChar].id, (c, i) => { S.skinChar = i; S.skinSel = null; S.msg.skins = null; tick(); showDoll(); });
    const c = CHARACTERS[S.skinChar], open = charUnlocked(c.id), list = costumesFor(c.id);
    list.forEach((k, i) => {
      const own = skinOwned(k), x = 36 + (i % 2) * 480, y = 262 + Math.floor(i / 2) * 88;
      ui.button(x, y, 472, 78, k.name, () => { S.skinSel = k.id; S.msg.skins = null; tick(); showDoll(); }, { sel: S.skinSel === k.id, align: 'left', sub: k.slot === 1 ? 'Grundlook' : own ? 'gekauft' : `${k.price} Münzen`, color: own ? '#ffffff' : '#ffe2a0', size: 27 });
      swatch(ui, k, x + 410, y + 18);
    });
    const k = list.find(x => x.id === S.skinSel);
    note(ui, 'skins', 548);
    if (!k) ui.text('Wähle einen Skin – die Puppe neben der Tafel zeigt ihn.', W / 2, 620, { size: 24, align: 'center', color: '#b8acc8' });
    else if (skinOwned(k)) ui.button(W / 2 - 250, 590, 500, 80, open ? `„${k.name}“ anlegen` : 'Magier noch gesperrt', () => { profile.char = c.id; profile.costume[c.id] = k.name; ok(); say('skins', `${c.name} trägt jetzt „${k.name}“.`, '#9aff9a'); equip(); }, { off: !open, color: '#9aff9a', size: 30 });
    else { const can = profile.coins >= k.price; ui.button(W / 2 - 250, 590, 500, 80, `„${k.name}“ kaufen · ${k.price} Münzen`, () => { if (buySkin(k)) { ok(); say('skins', `Gekauft: ${c.name} – ${k.name}.`, '#9aff9a'); ctx.onEquip(); all(); } else { no(); say('skins', `Dafür fehlen dir ${k.price - profile.coins} Münzen.`); } }, { color: can ? '#ffe2a0' : '#8a809a', size: 30, fill: can ? 'rgba(255,210,122,0.2)' : null }); }
    ui.wrap(open ? 'Skins ändern nur das Aussehen. Gekaufte Skins legst du hier oder am Spiegel in deinem Zimmer an.' : `${c.name} ist noch gesperrt (${needText(CHAR_NEED[c.id])}). Skins kannst du trotzdem schon kaufen.`, W / 2, 706, W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Stabständer
  boards.stab.set((ui) => {
    ui.frame('Stabständer', 'Stab · Anhänger · Leuchtspur');
    ui.tabs(['Zauberstab', 'Anhänger', 'Leuchtspur'], S.gearTab, 108, (i) => { S.gearTab = i; S.gearPage = 0; tick(); });
    const kind = ['wand', 'charm', 'trail'][S.gearTab];
    const items = [...(kind === 'charm' ? [{ id: null, name: 'Kein Anhänger', need: null }] : []), ...[WANDS, CHARMS, TRAILS][S.gearTab]];
    const curId = kind === 'wand' ? currentWand().id : kind === 'charm' ? (currentCharm()?.id ?? null) : currentTrail().id;
    const per = 8, pages = Math.ceil(items.length / per); S.gearPage = Math.min(S.gearPage, pages - 1);
    items.slice(S.gearPage * per, S.gearPage * per + per).forEach((it, i) => {
      const open = hasTier(it.need), x = 36 + (i % 2) * 480, y = 178 + Math.floor(i / 2) * 96;
      ui.button(x, y, 472, 84, it.name, () => { if (!open) { no(); say('stab', 'Gesperrt. ' + needText(it.need)); return; } profile[kind] = it.id; S.msg.stab = null; ok(); equip(); }, { sel: curId === it.id, lock: !open, align: 'left', sub: open ? (it.need ? 'freigeschaltet' : 'von Anfang an') : 'gesperrt', color: open ? '#ffffff' : '#9a90a8', size: 26 });
      const col = it.glow ?? it.color; if (col != null) { ui.g.fillStyle = hex(col); ui.g.beginPath(); ui.g.arc(x + 436, y + 42, 13, 0, 7); ui.g.fill(); }
    });
    note(ui, 'stab', 592);
    ui.pager(S.gearPage, pages, (p) => { S.gearPage = p; tick(); });
  });

  // ---------------------------------------------------------------- Lesepult: Startzauber
  boards.pult.set((ui) => {
    const { W } = ui; ui.frame('Lesepult', 'Startzauber');
    profile.start.forEach((id, i) => {
      const x = 36 + i * 480, sp = id && SPELLS[id] && shopLevel(id) >= 0 ? SPELLS[id] : null;
      ui.button(x, 110, 472, 104, sp ? sp.name : 'leer', () => { S.slot = i; tick(); }, { sel: S.slot === i, align: 'left', sub: sp ? `${RARITY[startRarity(id)].name} · ${sp.desc}` : `Startplatz ${i + 1}: wähle unten einen Zauber`, color: sp ? hex(RARITY[startRarity(id)].color) : '#9a90a8', size: 28 });
      if (sp) ui.rune(sp.rune, x + 386, 122, 78, hex(sp.color));
    });
    ui.tabs(EL.map(e => ELEMENT[e].name), S.pultEl, 228, (i) => { S.pultEl = i; tick(); }, { colors: elColors, h: 48 });
    const ids = FINDABLE.filter(id => SPELLS[id].el === EL[S.pultEl]);
    ids.forEach((id, i) => {
      const sp = SPELLS[id], own = shopLevel(id) >= 0, x = 36 + (i % 2) * 480, y = 290 + Math.floor(i / 2) * 84, inSlot = profile.start.indexOf(id);
      ui.button(x, y, 472, 74, sp.name, () => {
        if (!own) { no(); say('pult', `${sp.name} musst du erst im Zauberladen freischalten.`); return; }
        if (inSlot === S.slot) profile.start[S.slot] = null; else { if (inSlot >= 0) profile.start[inSlot] = profile.start[S.slot]; profile.start[S.slot] = id; }
        S.msg.pult = null; ok(); equip();
      }, { sel: inSlot >= 0, lock: !own, align: 'left', sub: own ? `${RARITY[startRarity(id)].name} · ${sp.mana} Mana · ${spellStats(id, startRarity(id)).cd.toFixed(1)} s` : 'im Laden freischalten', color: own ? '#ffffff' : '#9a90a8', size: 25 });
      if (own) ui.rune(sp.rune, x + 404, y + 8, 58, hex(sp.color));
    });
    note(ui, 'pult', 560);
    ui.button(W / 2 - 150, 606, 300, 54, 'Startplatz leeren', () => { profile.start[S.slot] = null; tick(); equip(); }, { size: 23, off: !profile.start[S.slot] });
    ui.wrap('Zwei deiner vier Zauberplätze kannst du schon hier füllen: in der gekauften Seltenheit, höchstens Episch. Legendäre Zauber gibt es nur als Fund.', W / 2, 692, W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Trophäenwand
  boards.trophaeen.set((ui) => {
    const { W } = ui, total = ACHIEVEMENTS.reduce((n, a) => n + a.tiers.length, 0), got = ACHIEVEMENTS.reduce((n, a) => n + tierOf(a), 0);
    ui.frame('Trophäenwand', `${got} / ${total} Stufen`);
    const per = 6, pages = Math.ceil(ACHIEVEMENTS.length / per), rowH = 96;
    ACHIEVEMENTS.slice(S.achPage * per, S.achPage * per + per).forEach((a, i) => {
      const y = 106 + i * rowH, t = tierOf(a), n = a.tiers.length, done = t >= n, v = stat(a.stat);
      ui.g.fillStyle = done ? 'rgba(255,210,122,0.12)' : 'rgba(255,255,255,0.05)'; ui.g.fillRect(36, y + 3, W - 72, rowH - 6);
      ui.text(a.name, 50, y + 24, { size: 27, bold: true, title: true, color: done ? '#ffe2a0' : t ? '#ffffff' : '#d8cce8' });
      ui.pips(W - 60 - (n - 1) * 24, y + 24, n, t, '#ffc83a', 8, 24);
      const goal = done ? '' : a.labels ? `Stufe ${t + 1}: ${tierLabel(a, t + 1)}` : `${Math.min(v, a.tiers[t]).toLocaleString('de-DE')} / ${tierLabel(a, t + 1)}`;
      ui.text(done ? `${a.desc} – abgeschlossen` : `${a.desc}${a.labels ? '' : ''} · ${goal}`, 50, y + 54, { size: 20, color: '#b8acc8', maxW: 640 });
      if (!done) { ui.text(`Belohnung: ${tierReward(a, t + 1)}`, 50, y + 78, { size: 18, color: '#a8905a', maxW: 640 }); if (!a.labels) ui.bar(W - 300, y + 62, 250, 12, v / a.tiers[t], '#ffc83a'); }
      else ui.text('Alle Belohnungen erhalten', 50, y + 78, { size: 18, color: '#7dff9a' });
    });
    ui.pager(S.achPage, pages, (p) => { S.achPage = p; tick(); }, 696);
  });

  hub.setLevel(S.level); showDoll();
  let active = null;
  return {
    boards, state: S,
    refresh: all,
    // Zeiger auf die Tafeln: gibt { point, board } zurück, wenn eine getroffen wird
    point(origin, dir) {
      let best = null, bd = 1e9, bb = null;
      for (const b of list) { if (b.mesh.position.distanceTo(origin) > 7) { b.unpoint(); continue; } const p = b.point(origin, dir, 6); if (p) { const d = p.distanceTo(origin); if (d < bd) { bd = d; best = p; bb = b; } } }
      for (const b of list) if (b !== bb) b.unpoint();
      active = bb; return best;
    },
    click() { return active ? active.click() : false; },
    update() { for (const b of list) b.update(); },
  };
}
