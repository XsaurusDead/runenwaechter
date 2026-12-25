// Prüft alle Runen gegen menschlich krumme Zeichnungen, mit den Schwellen des Spiels.  node tools/runen/pruef.mjs [Zeichnungen je Rune] [Stufe 0..2]
import { zeichne, kritzel, zufall } from './hand.mjs';
const J = new URL('../../v2/js/', import.meta.url), { RUNES, matchRunes, annahme } = await import(new URL('runes.js', J)), { SPELLS, CHARACTERS, FINDABLE } = await import(new URL('spells.js', J));
const N = +process.argv[2] || 150, nur = process.argv[3], r = zufall(11), MYTH = Object.values(SPELLS).filter(s => s.mythisch || s.goettlich).map(s => s.id), alle = [...FINDABLE, ...MYTH];
const nimm = annahme || ((res, basis) => { const e = Math.min(0.07, Math.max(0, res.margin - 0.2) * 0.35); return !!res.id && res.score >= (basis ? 0.7 : 0.83) - e && res.margin >= (basis ? 0.025 : 0.045); });
for (const stufe of nur ? [+nur] : [0, 1, 2]) {
  const je = {}, falsch = {}; let ok = 0, weg = 0, fa = 0, n = 0, ms = 0;
  // Jeder Zauber: Gürtel aus zwei Basiszaubern eines Magiers und bis zu vier zufälligen Fundzaubern
  for (const id of Object.keys(SPELLS)) for (let i = 0; i < N; i++) {
    const s = SPELLS[id], C = s.base ? CHARACTERS.filter(c => c.base.includes(id))[0] : CHARACTERS[Math.floor(r() * CHARACTERS.length)], g = new Set(s.base ? [] : [id]); while (g.size < 4) g.add(alle[Math.floor(r() * alle.length)]);
    const ids = [...new Set([...C.base, ...g].map(q => SPELLS[q].rune))], P = zeichne(RUNES[s.rune], r, stufe), t0 = performance.now(), m = matchRunes(P, ids); ms += performance.now() - t0; n++;
    const J2 = je[id] ||= { ok: 0, weg: 0, f: 0, s: 0 }, an = nimm(m, C.base.some(b => SPELLS[b].rune === m.id)); J2.s += m.id === s.rune ? m.score : 0;
    if (an && m.id === s.rune) { ok++; J2.ok++; } else if (an) { fa++; J2.f++; const k = s.rune + '→' + m.id; falsch[k] = (falsch[k] || 0) + 1; } else { weg++; J2.weg++; }
  }
  let kr = 0; const KN = 1500; for (let i = 0; i < KN; i++) { const C = CHARACTERS[i % 10], g = new Set(); while (g.size < 4) g.add(alle[Math.floor(r() * alle.length)]); const m = matchRunes(kritzel(r), [...new Set([...C.base, ...g].map(q => SPELLS[q].rune))]); if (nimm(m, C.base.some(b => SPELLS[b].rune === m.id))) kr++; }
  console.log(`Stufe ${stufe}: erkannt ${(ok / n * 100).toFixed(1)} %  nicht angenommen ${(weg / n * 100).toFixed(1)} %  verwechselt ${(fa / n * 100).toFixed(2)} %  Gekritzel angenommen ${(kr / KN * 100).toFixed(1)} %  ${(ms / n).toFixed(2)} ms`);
  console.log('  schwach: ' + Object.entries(je).filter(([, j]) => j.ok < N * 0.97).sort((a, b) => a[1].ok - b[1].ok).slice(0, 26).map(([k, j]) => `${k}/${SPELLS[k].rune} ${(j.ok / N * 100).toFixed(0)}%`).join(' · '));
  console.log('  verwechselt: ' + Object.entries(falsch).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, c]) => k + ' ' + c).join(' · '));
}
