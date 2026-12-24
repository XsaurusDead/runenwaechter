// Spielt das Zeichnen in der Brille Bild für Bild nach: Tempo, kurzes Stocken an Ecken, schräge Malebene, Armbogen, Stillhalten am Ende, dann Loslassen.
// node tools/runen/lauf.mjs [Läufe je Zauber] [Stufe]
import { zeichne, zufall } from './hand.mjs';
const J = new URL('../../v2/js/', import.meta.url), { RUNES } = await import(new URL('runes.js', J)), { SPELLS, CHARACTERS, FINDABLE } = await import(new URL('spells.js', J)), { waehle, malEbene } = await import(new URL('runenwahl.js', J));
const N = +process.argv[2] || 30, stufe = +(process.argv[3] ?? 1), r = zufall(5), alle = [...FINDABLE, ...Object.values(SPELLS).filter(s => s.mythisch).map(s => s.id)];
const B = { v: { x: 0, y: 0, z: -1 }, h: { x: 0, y: 1, z: 0 }, k: { x: 0, y: 1.6, z: 0 } }, DT = 1 / 72;
for (const schief of [0, 35, 60]) {
  const je = {}, falsch = {}; let n = 0, ein = 0, los = 0, f = 0, nix = 0, warte = 0;
  for (const id of Object.keys(SPELLS)) for (let i = 0; i < N; i++) {
    const s = SPELLS[id], C = s.base ? CHARACTERS.find(c => c.base.includes(id)) : CHARACTERS[Math.floor(r() * 10)], g = new Set(s.base ? [] : [id]); while (g.size < 4) g.add(alle[Math.floor(r() * alle.length)]);
    const gleich = new Set(C.base.map(q => SPELLS[q].rune)), eq = [...C.base.map((q, k) => ({ key: 'b' + k, id: q })), ...[...g].map((q, k) => ({ key: 's' + k, id: q }))];
    const P2 = zeichne(RUNES[s.rune], r, stufe), gi = (r() - 0.5) * 2 * schief * Math.PI / 180, ni = (r() - 0.4) * 1.2 * schief * Math.PI / 180, cx = 0.15, cy = 1.25, cz = -0.5, armr = 0.62;
    // Ebene schwenken (Gier) und nach hinten kippen (Neigung), dazu die Kugel um die Schulter
    const P3 = P2.map(({ x, y }) => { const z0 = (x * x + y * y) / (2 * armr); let X = x, Y = y * Math.cos(ni) - z0 * Math.sin(ni) * 0, Z = -y * Math.sin(ni) + z0; const c = Math.cos(gi), q = Math.sin(gi); return { x: cx + X * c + Z * q, y: cy + Y, z: cz - X * q + Z * c }; });
    // Zeitplan: 0,7–1,6 m/s, an Ecken kurz langsamer, am Ende 0,7 s still
    const v = 0.7 + r() * 0.9, T = []; let t = 0; for (let k = 0; k < P3.length; k++) { if (k) { const a = P2[k - 1], b = P2[k], e = P2[Math.min(P2.length - 1, k + 3)], w = Math.abs(Math.atan2((b.x - a.x) * (e.y - b.y) - (b.y - a.y) * (e.x - b.x), (b.x - a.x) * (e.x - b.x) + (b.y - a.y) * (e.y - b.y))); t += Math.hypot(b.x - a.x, b.y - a.y) / v + (w > 0.9 ? r() * 0.05 : 0); } T.push(t); }
    const ende = t + 0.7; let idx = 0, still = 0, anker = null, ev = 0, erg = null, wann = 0; const p2 = [], p3 = []; let len = 0;
    for (let z = 0; z < ende && !erg; z += DT) {
      while (idx < P3.length && T[idx] <= z) { const p = P3[idx++]; if (p3.length) len += Math.hypot(p.x - p3.at(-1).x, p.y - p3.at(-1).y, p.z - p3.at(-1).z); p3.push(p); p2.push({ x: p.x, y: p.y }); }
      const p = p3.at(-1); if (!p) continue; if (!anker || Math.hypot(p.x - anker.x, p.y - anker.y, p.z - anker.z) > 0.035) { anker = p; still = 0; } else still += DT;
      if ((ev -= DT) <= 0) { ev = 0.05; if (len > 0.14 && p2.length >= 4) { const q = malEbene(p3, B), m = waehle(q ? [p2, q] : [p2], eq, still, false); if (m.treffer) { erg = m.treffer; wann = z - t; } } }
    }
    let art = 'ein'; if (!erg) { const q = malEbene(p3, B); erg = waehle(q ? [p2, q] : [p2], eq, still, true).treffer; art = 'los'; }
    n++; const J2 = je[id] ||= { ok: 0, f: 0 }; if (!erg) nix++; else if (SPELLS[erg.id].rune === s.rune) { J2.ok++; if (art === 'ein') { ein++; warte += wann; } else los++; } else { f++; J2.f++; const k = `${s.rune}→${SPELLS[erg.id].rune}${wann < -0.02 ? ' (zu früh)' : ''}`; falsch[k] = (falsch[k] || 0) + 1; }
  }
  console.log(`Ebene bis ${schief}° schief, Stufe ${stufe}: eingerastet ${(ein / n * 100).toFixed(1)} % (nach ${(warte / ein * 1000).toFixed(0)} ms Stillhalten), beim Loslassen ${(los / n * 100).toFixed(1)} %, falsch ${(f / n * 100).toFixed(2)} %, nichts ${(nix / n * 100).toFixed(1)} %`);
  console.log('  schwach: ' + Object.entries(je).filter(([, j]) => j.ok < N * 0.95).sort((a, b) => a[1].ok - b[1].ok).slice(0, 16).map(([k, j]) => `${k}/${SPELLS[k].rune} ${(j.ok / N * 100).toFixed(0)}%`).join(' · '));
  console.log('  falsch: ' + Object.entries(falsch).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, c]) => k + ' ' + c).join(' · '));
}
