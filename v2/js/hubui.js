import * as art from '../../sternensiegel/atelier.js';
import * as ss from '../../sternensiegel/control.js';
// Tafeln im Schloss: Globus (Ebene, Schwierigkeit), Spiegel im eigenen Zimmer (Magier, Kostüm), Trophäenwand (Erfolge) stehen immer offen;
// Zauberladen und Startzauber (Mirko), Stabmacherei (Olwin) und Skin-Laden (Fadelia) sind offen, sobald der Laden zu sehen ist (hub.tafeln, schlossleute.js).
import { Board, hex } from './board.js';
import { goettlicheSeite } from './goettlichseite.js';
import { besenTafel } from './besensaal.js';
import { SPELLS, RARITY, UPGRADES, ELEMENT, CHARACTERS, FINDABLE, GOETTER, GOETTLICH, spellStats, rarityChances, wirkung } from './spells.js';
import { RUNES } from './runes.js';
import {
  profile, saveProfile, DIFFS, LEVELS, ACHIEVEMENTS, WANDS, CHARMS, TRAILS, CHAR_NEED,
  stat, tierOf, hasTier, needText, tierLabel, tierReward, charUnlocked, levelUnlocked, spellOwned, spellPrice, buySpell, upOf, upSum, upPrice, buyUpgrade,
  costumesFor, currentCostume, currentWand, currentCharm, currentTrail, discount, skinOwned, buySkin, SKINS, SKIN_STUFE, gearOwned, buyGear,
} from './progress.js';

const EL = Object.keys(ELEMENT);
const elColors = EL.map(e => hex(ELEMENT[e].color));
const runeName = (id) => RUNES[id]?.name || id;
const fmtTime = (s) => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const pct = (v) => Math.round(v * 100) + ' %';
const dez = (v, n = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: n }), pct1 = (v) => dez(v * 100) + ' %';
const UP_MAX = UPGRADES.reduce((n, g) => n + g.max, 0);

// ctx: { sfx(name), startRun(levelIndex, diffIndex), onEquip() }
export function makeStations(hub, ctx) {
  const st = hub.stations, boards = {}, list = [];
  for (const [k, s] of Object.entries(st)) { const b = new Board(s.w); b.mesh.position.set(s.x, s.y, s.z); b.mesh.rotation.y = s.ry; hub.group.add(b.mesh); boards[k] = b; list.push(b); }
  const S = { level: Math.max(0, LEVELS.findIndex(l => l.id === profile.level)), diff: profile.diff || 0, shopEl: 0, shopSel: null, lookPage: 0, skinChar: Math.max(0, CHARACTERS.findIndex(c => c.id === profile.char)), skinSel: null, gearTab: 0, gearPage: 0, slot: 0, pultEl: 0, achPage: 0, msg: {} };
  const say = (k, m, c = '#ffb060') => { S.msg[k] = { m, c }; };
  const ok = () => ctx.sfx('rune'), no = () => ctx.sfx('locked'), tick = () => ctx.sfx('draw');
  const all = () => { for (const b of list) b.invalidate(); };
  const equip = () => { saveProfile(); ctx.onEquip(); all(); };
  const note = (ui, k, y) => { const m = S.msg[k]; if (m) ui.wrap(m.m, ui.W / 2, y, ui.W - 100, { size: 23, color: m.c, align: 'center', maxLines: k==='laden'?1:2 }); };

  // ---------------------------------------------------------------- Globus
  boards.globus.set((ui) => {
    const { W } = ui; ui.frame('Weltenglobus', `${dez(profile.coins)} Münzen`);
    ui.text('Ebene', 40, 126, { size: 24, color: '#9a8eaa', bold: true }); ui.text('Schwierigkeit', 560, 126, { size: 24, color: '#9a8eaa', bold: true });
    LEVELS.forEach((l, i) => {
      const open = levelUnlocked(l), best = profile.best[l.id + ':' + S.diff];
      const sub = !l.built ? 'folgt in der nächsten Bauphase' : !open ? 'gesperrt' : best ? `Bestzeit ${fmtTime(best)} · ${l.sub}` : l.sub;
      ui.button(36, 148 + i * 66, 500, 60, `${l.id}  ${l.name}`, () => { S.level = i; hub.setLevel(i); tick(); if (!l.built) say('globus', `${l.name} wird in der nächsten Bauphase gebaut.`); else if (!open) say('globus', 'Gesperrt. ' + needText(l.need)); else S.msg.globus = null; }, { sel: S.level === i, off: false, align: 'left', lock: !open || !l.built, sub, color: open && l.built ? '#ffffff' : '#9a90a8', size: 25 });
    });
    DIFFS.forEach((d, i) => ui.button(556, 150 + i * 78, 432, 68, d.name, () => { S.diff = i; profile.diff = i; saveProfile(); tick(); }, { sel: S.diff === i, align: 'left', color: hex(d.color), sub: `Münzen ×${String(d.coins).replace('.', ',')} · Seltene Zauber: ${d.lootText}`, size: 27 }));
    const d = DIFFS[S.diff], l = LEVELS[S.level], can = l.built && levelUnlocked(l);
    ui.text(`Gegner: Leben ${pct(d.hp)} · Schaden ${pct(d.dmg)} · Anzahl ${pct(d.spawn)} · Bosse: ${['Grundangriffe', 'neue Angriffe', 'viele neue Angriffe', 'alle Angriffe'][d.stufe]}`, W / 2, 492, { size: 25, align: 'center', color: '#d8cce8' });
    const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0];
    ui.text(`Du spielst ${c.name}, ${c.title} – den Magier wechselst du am Spiegel in deinem Zimmer`, W / 2, 530, { size: 22, align: 'center', color: '#9a8eaa' });
    note(ui, 'globus', 574);
    ui.button(W / 2 - 250, 626, 500, 96, 'Abenteuer beginnen', () => { profile.level = l.id; saveProfile(); ctx.startRun(S.level, S.diff); }, { off: !can, color: '#9aff9a', size: 36, fill: can ? 'rgba(90,200,110,0.22)' : null });
  });

  // ---------------------------------------------------------------- Zauberladen: links die Zauber des Elements, rechts der gewählte
  // (freischalten, danach drei Verbesserungen: Fundchance, Schaden, Zauberzeit)
  const kaufen = (ui, x, y, w, h, price, sub, fn) => {
    const can = profile.coins >= price;
    ui.button(x, y, w, h, dez(price), () => { if (fn()) { ok(); hub.gekauft?.(); ctx.onEquip(); all(); } else { no(); say('laden', `Dafür fehlen dir ${dez(price - profile.coins)} Münzen.`); } }, { color: can ? '#ffe2a0' : '#8a809a', price: true, sub, size: 27 });
  };
  boards.laden.set((ui) => {
    const gott = S.shopEl === EL.length; ui.frame('Mirkos Zauberladen', gott ? `${profile.rubine || 0} ${profile.rubine === 1 ? 'Rubin' : 'Rubine'}` : `${dez(profile.coins)} Münzen`);
    ui.tabs([...EL.map(e => ELEMENT[e].name), GOETTLICH.name], S.shopEl, 108, (i) => { S.shopEl = i; S.shopBlatt = 0; S.shopSel = null; S.msg.laden = null; tick(); }, { colors: [...elColors, '#ffe08a'] });
    if (gott) return goettlicheSeite(ui, { S, tick, ok, no, equip, say: (m, c) => say('laden', m, c), gekauft: () => { ctx.sfx('mythos'); hub.gekauft?.(); ctx.onEquip(); all(); }, meldung: (u, y) => { note(u, 'laden', y); return !!S.msg.laden; } });
    const { W } = ui, disc = discount(), alle = FINDABLE.filter(id => SPELLS[id].el === EL[S.shopEl]), JE = 5, seiten = Math.ceil(alle.length / JE), blatt = Math.min(S.shopBlatt || 0, seiten - 1), ids = alle.slice(blatt * JE, blatt * JE + JE), id = alle.includes(S.shopSel) ? S.shopSel : ids[0];
    const rowH = seiten > 1 ? 88 : Math.min(100, 512 / ids.length), um = (d) => () => { S.shopBlatt = (blatt + d + seiten) % seiten; S.shopSel = null; S.msg.laden = null; tick(); };
    if (seiten > 1) { ui.button(36, 620, 96, 60, '‹', um(-1), { size: 34 }); ui.text(`${blatt + 1} / ${seiten}`, 186, 650, { size: 25, align: 'center', color: '#b8acc8' }); ui.button(240, 620, 96, 60, '›', um(1), { size: 34 }); }
    ids.forEach((k, i) => {
      const sp = SPELLS[k], own = spellOwned(k), y = 174 + i * rowH, h = rowH - 9;
      ui.button(36, y, 300, h, sp.name, () => { S.shopSel = k; S.msg.laden = null; tick(); }, { sel: k === id, lock: !own, align: 'left', reserve: 62, sub: own ? `Verbessert ${upSum(k)} / ${UP_MAX}` : `${spellPrice()} Münzen`, color: own ? '#ffffff' : '#9a90a8', size: 25 });
      ui.rune(sp.rune, 276, y + h / 2 - 26, 52, hex(sp.color));
    });
    // Rechte Seite: der gewählte Zauber
    const sp = SPELLS[id], own = spellOwned(id), up = upOf(id), x = 352, w = W - 36 - x, ch = rarityChances(up[0]);
    ss.row(ui.g, x, 174, w, 118, hex(sp.color)); ui.rune(sp.rune, x + 12, 184, 98, hex(sp.color));
    ui.text(sp.name, x + 124, 200, { size: 31, bold: true, title: true, color: '#fff3d4', maxW: w - 140 });
    ui.text(`${sp.desc} · ${sp.mana} Mana · Rune: ${runeName(sp.rune)}`, x + 124, 235, { size: 20, color: '#cfe0ee', maxW: w - 140 });
    ui.text(`Legendär: ${sp.legend || '–'}`, x + 124, 266, { size: 19, color: hex(RARITY[3].color), maxW: w - 140 });
    // Chancen, in welcher Seltenheit der Zauber aus Truhen fällt
    RARITY.forEach((R, i) => ui.text(`${R.name} ${pct1(ch[i])}`, x + w * (i + 0.5) / 4, 313, { size: 20, bold: true, align: 'center', color: hex(R.color), maxW: w / 4 - 10 }));
    if (!own) {
      ui.wrap('Freigeschaltet liegt der Zauber als Schriftrolle in Truhen, mit etwas Glück direkt in einer besseren Seltenheit.', x + w / 2, 372, w - 70, { size: 22, align: 'center', color: '#cfe0ee', maxLines: 3 });
      ui.wrap('Danach verbesserst du hier Fundchance, Schaden und Zauberzeit.', x + w / 2, 474, w - 70, { size: 21, align: 'center', color: '#a8bccd', maxLines: 1 });
      kaufen(ui, x + w / 2 - 150, 524, 300, 92, spellPrice(), 'freischalten', () => { if (!buySpell(id)) return false; say('laden', `${sp.name} liegt ab jetzt in Truhen.`, '#9aff9a'); return true; });
    } else UPGRADES.forEach((g, k) => {
      const n = up[k], y = 338 + k * 116, h = 107, voll = n >= g.max, neu = up.map((v, i) => i === k && !voll ? v + 1 : v), pfeil = (f) => voll ? f(up) : `${f(up)} → ${f(neu)}`;
      const [name, farbe, text] = k === 0 ? [g.name, hex(RARITY[3].color), `Legendär ${pfeil(u => pct1(rarityChances(u[0])[3]))}`]
        : k === 1 ? [wirkung(id)[0], '#ff9a6a', `${pfeil(u => wirkung(id, u)[1])} ${wirkung(id)[2]}`]
        : [g.name, '#8fe4ff', `Lädt in ${pfeil(u => dez(spellStats(id, 0, u).cd, 2) + ' s')}, Rune rastet schneller ein`];
      ss.row(ui.g, x, y, w, h, farbe);
      ui.text(name, x + 20, y + 25, { size: 26, bold: true, title: true, color: '#fff3d4' }); ui.text(`${n} / ${g.max}`, x + w - 196, y + 25, { size: 22, bold: true, align: 'right', color: '#b8acc8' });
      ui.pips(x + 30, y + 56, g.max, n, farbe, 8, 27);
      ui.text(text, x + 20, y + 86, { size: 20, color: '#cfe0ee', maxW: w - 210 });
      if (voll) ui.text('ausgebaut', x + w - 94, y + h / 2, { size: 23, align: 'center', color: '#7dff9a', bold: true });
      else kaufen(ui, x + w - 178, y + 14, 162, h - 28, upPrice(id, k), 'verbessern', () => { if (!buyUpgrade(id, k)) return false; say('laden', `${sp.name}: ${name} jetzt Stufe ${upOf(id)[k]}.`, '#9aff9a'); return true; });
    });
    if (profile.erstattet && !S.msg.laden) ui.text(`Deine früher gekauften Seltenheiten wurden erstattet: ${dez(profile.erstattet)} Münzen.`, W / 2, 703, { size: 22, align: 'center', color: '#9aff9a' }); else note(ui, 'laden', 703);
    ui.wrap(`Die Chancen gelten für Leicht, höhere Schwierigkeiten und Boss-Truhen sind besser. Mythische Zauber gibt es nur in Truhen (0,5 %).${disc ? ` Dein Sammler-Rabatt: ${pct(disc)}.` : ''}`, W / 2, 730, W - 100, { maxLines: 1, size: 19, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Spiegel: Magier und Skin
  const charButtons = (ui, y, sel, pick, h = 62) => {
    const bw = (ui.W - 72 - 4 * 8) / 5;
    CHARACTERS.forEach((c, i) => { const open = charUnlocked(c.id); ui.button(36 + (i % 5) * (bw + 8), y + Math.floor(i / 5) * (h + 8), bw, h, c.name, () => pick(c, i, open), { sel: sel === c.id, sub: c.title, lock: !open, color: open ? hex(ELEMENT[c.el].color) : '#9a90a8', size: 23, align: open ? 'center' : 'left' }); });
  };
  // Bildkarten aller Skins (320 × 160, 5 je Zeile, Reihenfolge wie SKINS)
  const KARTEN = { da: false, bild: new Image() }; KARTEN.bild.onload = () => { KARTEN.da = true; for (const n of ['skins', 'spiegel']) if (boards[n]) boards[n].dirty = true; }; KARTEN.bild.src = 'assets/magier/prunk/Karten.webp';
  const rund = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // Karte eines Skins als Knopf: Bild, Rahmen in der Farbe seiner Stufe, unten Titel und Preis
  const karte = (ui, k, x, y, w, h, fn, { sel = false, own = false, dunkel = false, rechts = '' } = {}) => {
    const g = ui.g, st = SKIN_STUFE[k.slot], i = SKINS.indexOf(k), auf = ui.button(x, y, w, h, '', fn, { sel }), m = 5, bx = x + m, by = y + m, bw = w - 2 * m, bh = h - 2 * m;
    g.save(); rund(g, bx, by, bw, bh, 12); g.clip(); g.fillStyle = k.color; g.fillRect(bx, by, bw, bh); if (dunkel) g.globalAlpha = 0.55;
    if (KARTEN.da) { const v = bw / bh, sw = Math.min(320, 160 * v), sh = sw / v, z = auf || sel ? 0.94 : 1; g.drawImage(KARTEN.bild, i % 5 * 320 + (320 - sw * z) / 2 + 0.5, Math.floor(i / 5) * 160 + (160 - sh * z) * 0.35 + 0.5, sw * z - 1, sh * z - 1, bx, by, bw, bh); }
    g.globalAlpha = 1; const v = g.createLinearGradient(0, by + bh - 66, 0, by + bh); v.addColorStop(0, 'rgba(6,5,14,0)'); v.addColorStop(0.45, 'rgba(6,5,14,0.72)'); v.addColorStop(1, 'rgba(6,5,14,0.94)'); g.fillStyle = v; g.fillRect(bx, by + bh - 66, bw, 66); g.restore();
    g.save(); rund(g, bx, by, bw, bh, 12); g.lineWidth = sel ? 5 : 2.5; g.strokeStyle = st.farbe; if (sel || k.slot >= 5) { g.shadowColor = st.farbe; g.shadowBlur = sel ? 20 : 11; } g.stroke(); if (sel) { g.shadowBlur = 0; g.lineWidth = 1.5; g.strokeStyle = '#ffffff'; rund(g, bx + 3, by + 3, bw - 6, bh - 6, 10); g.stroke(); } g.restore();
    ui.text(k.titel, x + 16, y + h - 39, { size: 22, bold: true, title: true, color: '#fff6e2', maxW: w - 32 });
    ui.text(st.name, x + 16, y + h - 17, { size: 17, bold: true, color: st.farbe, maxW: w * 0.45 }); ui.text(rechts, x + w - 16, y + h - 17, { size: 18, bold: true, align: 'right', color: own ? '#9aff9a' : '#ffe2a0', maxW: w * 0.5 });
  };
  boards.spiegel.set((ui) => {
    ui.frame('Spiegel', 'Magier und Skin');
    charButtons(ui, 108, profile.char, (c, i, open) => { if (!open) { no(); say('spiegel', 'Gesperrt. ' + needText(CHAR_NEED[c.id])); return; } profile.char = c.id; S.msg.spiegel = null; ok(); equip(); });
    const c = CHARACTERS.find(x => x.id === profile.char) || CHARACTERS[0];
    c.base.forEach((id, i) => { const sp = SPELLS[id], x = 36 + i * 480; ss.row(ui.g,x,256,472,76,hex(sp.color)); ui.rune(sp.rune, x + 8, 262, 64, hex(sp.color)); ui.text(sp.name, x + 84, 280, { size: 26, bold: true, title: true }); ui.text(`${sp.desc} · Rune: ${runeName(sp.rune)}`, x + 84, 312, { size: 19, color: '#b8acc8', maxW: 376 }); });
    const cur = currentCostume(c.id);
    costumesFor(c.id).forEach((k, i) => {
      const own = skinOwned(k), x = 36 + (i % 3) * 320, y = 344 + Math.floor(i / 3) * 142;
      karte(ui, k, x, y, 312, 136, () => { if (!own) { no(); say('spiegel', `„${k.titel}“ kaufst du bei Fadelia in der Kostümschneiderei (${k.price} Münzen).`); return; } profile.costume[c.id] = k.name; S.msg.spiegel = null; ok(); equip(); }, { sel: cur.id === k.id, own, dunkel: !own, rechts: cur.id === k.id ? 'angelegt' : own ? 'anlegen' : `${k.price} Münzen` });
    });
    note(ui, 'spiegel', 650);
    ui.wrap('Jeder Magier hat zwei eigene Basiszauber. Weitere Magier schalten Erfolge frei, weitere Skins gibt es in der Kostümschneiderei.', ui.W / 2, 700, ui.W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Skin-Laden: Skins ansehen (an der Puppe) und kaufen
  const showDoll = () => { const c = CHARACTERS[S.skinChar], list = costumesFor(c.id); hub.setDoll((list.find(k => k.id === S.skinSel) || currentCostume(c.id)).file); };
  boards.skins.set((ui) => {
    const { W } = ui; ui.frame('Fadelias Schneiderei', `${dez(profile.coins)} Münzen`);
    charButtons(ui, 106, CHARACTERS[S.skinChar].id, (c, i) => { S.skinChar = i; S.skinSel = null; S.msg.skins = null; tick(); showDoll(); }, 52);
    const c = CHARACTERS[S.skinChar], open = charUnlocked(c.id), list = costumesFor(c.id), an = currentCostume(c.id);
    list.forEach((k, i) => {
      const own = skinOwned(k), x = 36 + (i % 3) * 320, y = 226 + Math.floor(i / 3) * 164;
      karte(ui, k, x, y, 312, 158, () => { S.skinSel = k.id; S.msg.skins = null; tick(); showDoll(); }, { sel: S.skinSel === k.id, own, rechts: an.id === k.id ? 'angelegt' : own ? 'gekauft' : `${k.price} Münzen` });
    });
    const k = list.find(x => x.id === S.skinSel);
    if (!k) { ui.text('Wähle eine Karte – die Puppe auf dem Podest führt den Skin vor.', W / 2, 588, { size: 24, align: 'center', color: '#e8dcf4' }); ui.wrap('Jeder Skin ist eine eigene Figur mit eigenen Bewegungen, Bodenkreis, Laufspur und Auftritt. Mitspieler sehen alles davon.', W / 2, 628, W - 120, { size: 20, color: '#a89cc0', align: 'center' }); }
    else {
      const st = SKIN_STUFE[k.slot]; if (S.msg.skins) note(ui, 'skins', 578); else ui.text(k.slot > 1 ? `„${k.text}“` : `Der Grundlook von ${c.name}.`, W / 2, 578, { size: 22, align: 'center', color: '#e8dcf4', maxW: W - 90 });
      if (skinOwned(k)) ui.button(W / 2 - 280, 606, 560, 74, open ? (an.id === k.id && profile.char === c.id ? `„${k.titel}“ ist angelegt` : `„${k.titel}“ anlegen`) : 'Magier noch gesperrt', () => { profile.char = c.id; profile.costume[c.id] = k.name; ok(); say('skins', `${c.name} trägt jetzt „${k.titel}“.`, '#9aff9a'); equip(); }, { off: !open || (an.id === k.id && profile.char === c.id), color: '#9aff9a', size: 28 });
      else { const can = profile.coins >= k.price; ui.button(W / 2 - 280, 606, 560, 74, `„${k.titel}“ kaufen · ${k.price} Münzen`, () => { if (buySkin(k)) { ok(); hub.gekauft?.(true); say('skins', `Gekauft: ${c.name} – ${k.titel}!`, '#9aff9a'); ctx.onEquip(); all(); } else { no(); say('skins', `Dafür fehlen dir ${k.price - profile.coins} Münzen.`); } }, { color: can ? st.farbe : '#8a809a', size: 28, fill: can ? st.farbe + '33' : null }); }
    }
    ui.wrap(open ? 'Skins ändern nur das Aussehen. Gekaufte Skins legst du hier oder am Spiegel in deinem Zimmer an.' : `${c.name} ist noch gesperrt (${needText(CHAR_NEED[c.id])}). Skins kannst du trotzdem schon kaufen.`, W / 2, 712, W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Stabständer
  // Bilder aller Stäbe, Anhänger und Leuchtspuren (8 je Zeile), in der Reihenfolge von WANDS, CHARMS, TRAILS
  const STABBILDER = { wo: {}, da: false, bild: new Image() }; [...WANDS.map(w => 's:' + w.id), ...CHARMS.map(w => 'a:' + w.id), ...TRAILS.map(w => 't:' + w.id)].forEach((k, i) => { STABBILDER.wo[k] = i; });
  STABBILDER.bild.onload = () => { STABBILDER.da = true; if (boards.stab) boards.stab.dirty = true; }; STABBILDER.bild.src = 'assets/zauberstaebe/Bilder.webp';
  boards.stab.set((ui) => {
    ui.frame('Olwins Stabmacherei', `${dez(profile.coins)} Münzen`);
    ui.tabs(['Zauberstab', 'Anhänger', 'Leuchtspur'], S.gearTab, 108, (i) => { S.gearTab = i; S.gearPage = 0; tick(); });
    const kind = ['wand', 'charm', 'trail'][S.gearTab], art1 = 'sat'[S.gearTab], frei = (it) => !it.id || gearOwned(art1, it);
    const items = [...(kind === 'charm' ? [{ id: null, name: 'Kein Anhänger', need: null }] : []), ...[WANDS, CHARMS, TRAILS][S.gearTab]];
    const curId = kind === 'wand' ? currentWand().id : kind === 'charm' ? (currentCharm()?.id ?? null) : currentTrail().id;
    const per = 8, pages = Math.ceil(items.length / per); S.gearPage = Math.min(S.gearPage, pages - 1);
    items.slice(S.gearPage * per, S.gearPage * per + per).forEach((it, i) => {
      const open = frei(it), x = 36 + (i % 2) * 480, y = 174 + Math.floor(i / 2) * 88;
      ui.button(x, y, 472, 80, it.name, () => { S.gearSel = it.id; S.msg.stab = null; if (!open) { tick(); hub.zeigeStab?.(art1, it); return; } profile[kind] = it.id; ok(); equip(); }, { sel: curId === it.id || S.gearSel === it.id && !open, lock: !open, align: 'left', reserve: 88, sub: curId === it.id ? 'angelegt' : open ? 'anlegen' : `${dez(it.preis)} Münzen`, color: open ? '#ffffff' : '#c8bcd4', size: 26 });
      const col = it.glow ?? it.color; if (it.id) {
        const k = STABBILDER.wo[art1 + ':' + it.id], da = STABBILDER.da && k != null, g = ui.g, cx = x + 425, cy = y + 40;
        art.seal(g, da ? cx : x + 433, cy, da ? 36 : 26, da ? null : ['Stabständer', 'Anhänger', 'Leuchtspur'][S.gearTab], hex(col ?? 0xffffff));
        if (da) { g.save(); g.beginPath(); g.arc(cx, cy, 34.5, 0, Math.PI * 2); g.clip(); if (!open) g.globalAlpha = 0.7; g.drawImage(STABBILDER.bild, (k % 8) * 160 + 3, Math.floor(k / 8) * 160 + 3, 154, 154, cx - 35.5, cy - 35.5, 71, 71); g.restore(); }
      }
    });
    const it = items.find(x => x.id && x.id === S.gearSel && !frei(x));
    if (it) {
      const can = profile.coins >= it.preis; ui.text(S.msg.stab?.m || `„${it.name}“ gibt es auch umsonst: ${needText(it.need)}`, ui.W / 2, 546, { size: 21, align: 'center', color: S.msg.stab?.c || '#cfc4dc', maxW: ui.W - 90 });
      ui.button(ui.W / 2 - 280, 572, 560, 72, `„${it.name}“ kaufen · ${dez(it.preis)} Münzen`, () => { if (buyGear(art1, it)) { profile[kind] = it.id; ok(); hub.gekauft?.(); equip(); say('stab', `„${it.name}“ gehört jetzt dir und ist angelegt.`, '#9aff9a'); all(); } else { no(); say('stab', `Dafür fehlen dir ${dez(it.preis - profile.coins)} Münzen.`); } }, { color: can ? '#9aff9a' : '#8a809a', size: 28, fill: can ? 'rgba(90,200,110,0.22)' : null });
    } else { note(ui, 'stab', 560); if (!S.msg.stab) ui.wrap('Was über der Vitrine schwebt, trägst du gerade. Mit Erfolgen bekommst du alles umsonst, mit Münzen sofort.', ui.W / 2, 566, ui.W - 120, { size: 21, align: 'center', color: '#a89cc0' }); }
    ui.pager(S.gearPage, pages, (p) => { S.gearPage = p; tick(); });
  });

  // ---------------------------------------------------------------- Besensaal: Besen wählen, Skins kaufen
  boards.besen?.set((ui) => besenTafel(ui, { hub, S, tick, ok, no, say: (m, c) => say('besen', m, c), meldung: (u, y) => { note(u, 'besen', y); return !!S.msg.besen; }, neu: () => { boards.besen.dirty = true; }, gewaehlt: () => { hub.besensaal?.gekauft(); ctx.onEquip(); all(); }, gekauft: () => { ctx.sfx('besenfund'); hub.besensaal?.gekauft(); hub.gekauft?.(); ctx.onEquip(); all(); } }));
  hub.besenWahl = () => { S.msg.besen = null; if (boards.besen) boards.besen.dirty = true; };

  // ---------------------------------------------------------------- Lesepult: Startzauber
  boards.pult.set((ui) => {
    const { W } = ui; ui.frame('Startzauber', 'Damit brichst du auf');
    const gott = S.pultEl === EL.length;
    profile.start.forEach((id, i) => {
      const x = 36 + i * 480, sp = id && SPELLS[id] && spellOwned(id) ? SPELLS[id] : null;
      ui.button(x, 110, 472, 104, sp ? sp.name : 'leer', () => { S.slot = i; tick(); }, { sel: S.slot === i, align: 'left', reserve: 84, sub: sp ? sp.kurz || sp.desc : `Startplatz ${i + 1}: wähle unten einen Zauber`, color: sp ? '#ffffff' : '#9a90a8', size: 28 });
      if (sp) ui.rune(sp.rune, x + 386, 122, 78, hex(sp.color));
    });
    ui.tabs([...EL.map(e => ELEMENT[e].name), GOETTLICH.name], S.pultEl, 228, (i) => { S.pultEl = i; S.pultBlatt = 0; tick(); }, { colors: [...elColors, '#ffe08a'], h: 48 });
    const alle = gott ? GOETTER : FINDABLE.filter(id => SPELLS[id].el === EL[S.pultEl]), JE = 6, seiten = Math.ceil(alle.length / JE), blatt = Math.min(S.pultBlatt || 0, seiten - 1), ids = alle.slice(blatt * JE, blatt * JE + JE);
    ids.forEach((id, i) => {
      const sp = SPELLS[id], own = spellOwned(id), x = 36 + (i % 2) * 480, y = 290 + Math.floor(i / 2) * 84, inSlot = profile.start.indexOf(id);
      ui.button(x, y, 472, 74, sp.name, () => {
        if (!own) { no(); say('pult', `${sp.name} ${gott ? 'gibt es links bei Mirko für einen Rubin.' : 'musst du erst links bei Mirko freischalten.'}`); return; }
        if (inSlot === S.slot) profile.start[S.slot] = null; else { if (inSlot >= 0) profile.start[inSlot] = profile.start[S.slot]; profile.start[S.slot] = id; }
        S.msg.pult = null; ok(); equip();
      }, { sel: inSlot >= 0, lock: !own, align: 'left', reserve: 65, sub: own ? `${wirkung(id, upOf(id)).slice(1).join(' ')} · ${sp.mana} Mana · ${dez(spellStats(id, 0, upOf(id)).cd)} s` : gott ? 'kostet einen Rubin' : 'links freischalten', color: own ? '#ffffff' : '#9a90a8', size: 25 });
      if (own) ui.rune(sp.rune, x + 404, y + 8, 58, hex(sp.color));
    });
    ui.pager(blatt, seiten, (p) => { S.pultBlatt = p; tick(); }, 548);
    note(ui, 'pult', 618);
    ui.button(W / 2 - 150, 642, 300, 50, 'Startplatz leeren', () => { profile.start[S.slot] = null; tick(); equip(); }, { size: 23, off: !profile.start[S.slot] });
    ui.wrap('Zwei deiner vier Zauberplätze kannst du schon hier füllen. Startzauber sind gewöhnlich, mit deinen Verbesserungen aus dem Laden. Bessere Seltenheiten findest du in Truhen.', W / 2, 712, W - 100, { size: 20, color: '#8a809a', align: 'center' });
  });

  // ---------------------------------------------------------------- Trophäenwand
  boards.trophaeen.set((ui) => {
    const { W } = ui, total = ACHIEVEMENTS.reduce((n, a) => n + a.tiers.length, 0), got = ACHIEVEMENTS.reduce((n, a) => n + tierOf(a), 0);
    ui.frame('Ruhmeshalle', `${got} / ${total} Stufen`);
    const per = 6, pages = Math.ceil(ACHIEVEMENTS.length / per), rowH = 96;
    ACHIEVEMENTS.slice(S.achPage * per, S.achPage * per + per).forEach((a, i) => {
      const y = 106 + i * rowH, t = tierOf(a), n = a.tiers.length, done = t >= n, v = stat(a.stat);
      ss.row(ui.g,36,y+3,W-72,rowH-6,done?'#ffcd70':'#6596a6');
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
    // Anderer Spielstand: Auswahl an allen Tafeln, Globus und Puppe kommen aus dem neuen Profil
    neuesProfil() { Object.assign(S, { level: Math.max(0, LEVELS.findIndex(l => l.id === profile.level)), diff: profile.diff || 0, shopSel: null, skinChar: Math.max(0, CHARACTERS.findIndex(c => c.id === profile.char)), skinSel: null, slot: 0, msg: {} }); hub.setLevel(S.level); showDoll(); hub.besensaal?.neu(); all(); },
    // Zeiger auf die Tafeln: gibt { point, board } zurück, wenn eine getroffen wird
    point(origin, dir) {
      let best = null, bd = 1e9, bb = null;
      for (const b of list) { if (!b.mesh.visible || b.auf < 0.9 || b.mesh.position.distanceTo(origin) > 7) { b.unpoint(); continue; } const p = b.point(origin, dir, 6); if (p) { const d = p.distanceTo(origin); if (d < bd) { bd = d; best = p; bb = b; } } }
      for (const b of list) if (b !== bb) b.unpoint();
      active = bb; return best;
    },
    get getroffen() { return active; },
    click() { return active ? active.click() : false; },
    // Tafeln der Händler klappen auf und zu; was in einem unsichtbaren Raum hängt, wird weder gezeichnet noch neu gemalt
    update() {
      for (const [k, b] of Object.entries(boards)) {
        const T = hub.tafeln?.[k], raum = st[k].raum, da = !raum || !hub.sicht || hub.sicht.has(raum); b.auf = T ? T.k : 1; b.mesh.visible = da && b.auf > 0.01;
        if (T) { const e = 1 - (1 - b.auf) ** 3; b.mesh.scale.set(0.35 + 0.65 * Math.min(1, e * 1.6), Math.max(0.01, e), 1); }
        if (b.mesh.visible) b.update();
      }
    },
    versetze(k, q) { Object.assign(st[k], q); boards[k].mesh.position.set(q.x, q.y, q.z); boards[k].mesh.rotation.y = q.ry; },
    // Aufwärmen: alle Tafeln einmal malen, auch die zugeklappten
    alleMalen() { for (const b of list) b.update(); },
  };
}
