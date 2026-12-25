// Seite „Göttlich“ in Mirkos Zauberladen: fünf Zauber, jeder für einen Rubin. Rubine lassen nur Bosse fallen.
import { SPELLS, GOETTER, GOETTLICH, ELEMENT, wirkung } from './spells.js';
import { RUNES } from './runes.js';
import { profile, saveProfile, spellOwned, kaufeGoettlich } from './progress.js';
import { hex } from './board.js';

const dez = (n) => n.toLocaleString('de-DE'), GOLD = '#ffd98a', ROT = '#ff4a66';
// Zweite Farbe jedes Zaubers für den Schein hinter der Rune
const SCHEIN = { urknall: '#9a5cff', weltenbaum: '#5ce07a', himmelsauge: '#ff9a3a', leviathan: '#3ab8ff', walhall: '#ffe08a' };
const WAS = {
  urknall: ['Knall 980 Schaden im Umkreis von 26 m', 'Danach jagen sieben Sekunden lang Sterne den Rest'],
  weltenbaum: ['Wurzeln brechen zwölf Sekunden lang aus dem Boden', 'Sein Licht heilt alle und holt Gefallene zurück'],
  himmelsauge: ['Der Strahl folgt acht Sekunden lang deinem Stab', 'Reichweite 48 m, brennt eine Spur in den Boden'],
  leviathan: ['Sechs Sprünge mit je 330 Schaden', 'Zum Schluss schlägt eine Flutwelle über alles'],
  walhall: ['Sieben Walküren suchen sich selbst ihre Ziele', 'Sie kämpfen zwölf Sekunden lang an deiner Seite'],
};
// Geschliffener Rubin als Zeichen
export function rubinZeichen(g, x, y, s, an = true) {
  const P = (a, r) => [x + Math.sin(a) * r * s, y - Math.cos(a) * r * s], T = Math.PI * 2, n = 8, f = an ? ['#ff9aa6', '#ff4a62', '#e01c3a', '#b00c28', '#8a0620', '#b00c28', '#e01c3a', '#ff5a70'] : ['#5a5262', '#4c4656', '#403a4a', '#34303e', '#2c2836', '#34303e', '#403a4a', '#4c4656'];
  g.save(); if (an) { g.shadowColor = '#ff2a4a'; g.shadowBlur = s * 0.6; } g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(...P((i + 0.5) / n * T, 1)); g.closePath(); g.fillStyle = f[4]; g.fill(); g.shadowBlur = 0;
  for (let i = 0; i < n; i++) { g.beginPath(); for (const [a, r] of [[i - 0.5, 1], [i + 0.5, 1], [i + 0.5, 0.58], [i - 0.5, 0.58]]) g.lineTo(...P(a / n * T, r)); g.closePath(); g.fillStyle = f[i]; g.fill(); g.lineWidth = Math.max(0.6, s * 0.035); g.strokeStyle = an ? 'rgba(255,214,220,0.55)' : 'rgba(255,255,255,0.12)'; g.stroke(); }
  g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(...P((i + 0.5) / n * T, 0.58)); g.closePath(); const v = g.createLinearGradient(x - s * 0.5, y - s * 0.5, x + s * 0.5, y + s * 0.5); v.addColorStop(0, an ? '#ffc4cc' : '#6a6272'); v.addColorStop(0.35, an ? '#ff3a56' : '#4c4656'); v.addColorStop(1, an ? '#a00a26' : '#34303e'); g.fillStyle = v; g.fill(); g.stroke();
  if (an) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x - s * 0.24, y - s * 0.28, s * 0.13, s * 0.07, -0.7, 0, T); g.fill(); } g.restore();
}
const runter = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// H: { S, tick, ok, no, say, all, equip, gekauft, meldung(ui, y) }
export function goettlicheSeite(ui, H) {
  const { W, g } = ui, { S } = H, id = GOETTER.includes(S.gottSel) ? S.gottSel : GOETTER[0], sp = SPELLS[id], hat = spellOwned(id), rub = profile.rubine || 0, farbe = SCHEIN[id];
  GOETTER.forEach((k, i) => {
    const q = SPELLS[k], own = spellOwned(k), y = 174 + i * 102, h = 93;
    ui.button(36, y, 300, h, q.name, () => { S.gottSel = k; S.msg.laden = null; H.tick(); }, { sel: k === id, align: 'left', reserve: 64, sub: own ? 'gehört dir' : `${GOETTLICH.preis} Rubin`, color: own ? '#fff6dc' : '#d8c8a8', size: 24 });
    ui.rune(q.rune, 274, y + h / 2 - 27, 54, SCHEIN[k]);
  });
  // Schaubild: Nachthimmel, Strahlen in der Farbe des Zaubers, goldener Doppelrand, große Rune
  const x = 352, y = 174, w = W - 36 - x, h = 502, mx = x + 158, my = y + 158; g.save(); runter(g, x, y, w, h, 16); g.clip();
  const v = g.createLinearGradient(x, y, x, y + h); v.addColorStop(0, '#0d0a1e'); v.addColorStop(1, '#241630'); g.fillStyle = v; g.fillRect(x, y, w, h);
  for (let i = 0; i < 70; i++) { const a = (i * 0.618034) % 1, b = (i * 0.7548777) % 1; g.fillStyle = `rgba(255,240,214,${0.15 + 0.5 * ((i * 0.33) % 1)})`; g.fillRect(x + a * w, y + b * h, 1.6 + (i % 3) * 0.7, 1.6 + (i % 3) * 0.7); }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + 0.1; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a - 0.06) * 420, my + Math.sin(a - 0.06) * 420); g.lineTo(mx + Math.cos(a + 0.06) * 420, my + Math.sin(a + 0.06) * 420); g.closePath(); const s = g.createRadialGradient(mx, my, 40, mx, my, 400); s.addColorStop(0, farbe + '44'); s.addColorStop(1, farbe + '00'); g.fillStyle = s; g.fill(); }
  const r = g.createRadialGradient(mx, my, 8, mx, my, 190); r.addColorStop(0, farbe + '99'); r.addColorStop(0.45, farbe + '33'); r.addColorStop(1, farbe + '00'); g.fillStyle = r; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; g.restore();
  g.save(); g.lineWidth = 3; g.strokeStyle = GOLD; g.shadowColor = '#ffb84a'; g.shadowBlur = 12; runter(g, x + 2, y + 2, w - 4, h - 4, 15); g.stroke(); g.shadowBlur = 0; g.lineWidth = 1; g.globalAlpha = 0.6; runter(g, x + 9, y + 9, w - 18, h - 18, 10); g.stroke(); g.globalAlpha = 1;
  for (const [R, b] of [[128, 2], [118, 1]]) { g.lineWidth = b; g.beginPath(); g.arc(mx, my, R, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, l = i % 6 ? 5 : 14; g.beginPath(); g.moveTo(mx + Math.cos(a) * 128, my + Math.sin(a) * 128); g.lineTo(mx + Math.cos(a) * (128 + l), my + Math.sin(a) * (128 + l)); g.stroke(); } g.restore();
  ui.rune(sp.rune, mx - 92, my - 92, 184, '#fff2cc');
  const tx = x + 312, tw = w - 336; ui.text(sp.name, tx, y + 52, { size: 38, bold: true, title: true, color: '#fff3d4', maxW: tw }); ui.text(`Göttlich · ${ELEMENT[sp.el].name}`, tx, y + 92, { size: 23, bold: true, color: GOLD, maxW: tw });
  ui.wrap(sp.desc + '.', tx, y + 134, tw, { size: 21, color: '#efe6f6', maxLines: 7 });
  const [n, z, e] = wirkung(id); [[n, `${z}${e === 'Schaden' ? '' : ' ' + e}`], ['Mana', String(sp.mana)], ['Lädt', dez(sp.cd) + ' s'], ['Rune', RUNES[sp.rune].name]].forEach(([a, b], i) => { const cx = x + w * (i + 0.5) / 4; ui.text(a, cx, y + 326, { size: 18, align: 'center', color: '#b8a8c8' }); ui.text(b, cx, y + 354, { size: 23, bold: true, align: 'center', color: '#ffe9bc', maxW: w / 4 - 16 }); });
  WAS[id].forEach((s, i) => ui.text('✦ ' + s, x + w / 2, y + 392 + i * 27, { size: 20, align: 'center', color: '#d8cce8', maxW: w - 50 }));
  if (!hat) {
    const kann = rub >= GOETTLICH.preis; ui.button(x + w / 2 - 190, y + 434, 380, 56, `Für ${GOETTLICH.preis} Rubin erwerben`, () => { if (kaufeGoettlich(id)) { H.gekauft(id); H.say(`${sp.name} gehört dir. Trag ihn als Startzauber.`, '#9aff9a'); } else { H.no(); H.say('Dafür brauchst du einen Rubin. Nur Bosse lassen ihn fallen.', '#ff9aa8'); } }, { color: kann ? '#ffe2a0' : '#a898a8', size: 27, align: 'center' });
    rubinZeichen(g, x + w / 2 - 158, y + 462, 14, kann);
  } else for (const i of [0, 1]) { const an = profile.start[i] === id; ui.button(x + 24 + i * (w / 2 - 18), y + 434, w / 2 - 30, 56, an ? `Startplatz ${i + 1}: angelegt` : `Auf Startplatz ${i + 1}`, () => { if (an) profile.start[i] = null; else { if (profile.start[1 - i] === id) profile.start[1 - i] = null; profile.start[i] = id; } saveProfile(); H.ok(); H.equip(); }, { sel: an, size: 23, color: an ? '#9aff9a' : '#ffffff' }); }
  if (!H.meldung(ui, 703)) { rubinZeichen(g, W / 2 - 322, 702, 12, rub > 0); ui.text(`Du hast ${rub} ${rub === 1 ? 'Rubin' : 'Rubine'}. Ausprobieren kannst du alle im Übungssaal.`, W / 2, 703, { size: 22, align: 'center', color: '#ffd0d6' }); }
  ui.text('Besiegte Bosse lassen in 1 von 100 Fällen einen Rubin fallen. Er zählt für jeden in der Gruppe.', W / 2, 732, { size: 19, align: 'center', color: '#8a809a', maxW: W - 90 });
}
