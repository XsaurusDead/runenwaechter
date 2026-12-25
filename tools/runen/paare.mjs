// Jede Rune gegen ALLE anderen zugleich (härter als im Spiel): zeigt, welche Formen sich zu ähnlich sehen.  node tools/runen/paare.mjs [Zeichnungen] [Stufe] [nur,diese]
import { zeichne, zufall } from './hand.mjs';
const { RUNES, matchRunes } = await import(new URL('../../v2/js/runes.js', import.meta.url));
const N = +process.argv[2] || 60, stufe = +(process.argv[3] ?? 1), nur = process.argv[4]?.split(','), r = zufall(3), ids = Object.keys(RUNES), P = {};
for (const id of nur || ids) { let ok = 0, s = 0; const f = {}; for (let i = 0; i < N; i++) { const m = matchRunes(zeichne(RUNES[id], r, stufe), ids); if (m.id === id) { ok++; s += m.score; } else f[m.id] = (f[m.id] || 0) + 1; } P[id] = [ok / N, s / (ok || 1), f]; }
for (const [id, [k, s, f]] of Object.entries(P).sort((a, b) => a[1][0] - b[1][0])) if (k < 0.985) console.log(id.padEnd(12), (k * 100).toFixed(0) + ' %', 'Güte', s.toFixed(2), Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a, n]) => a + ' ' + n).join(' · '));
console.log('Schnitt', (Object.values(P).reduce((a, q) => a + q[0], 0) / Object.keys(P).length * 100).toFixed(1) + ' %', 'Güte', (Object.values(P).reduce((a, q) => a + q[1], 0) / Object.keys(P).length).toFixed(3));
