// Schachregeln und Gegner für die Kaminstube. Läuft als eigener Arbeiter (Worker), damit das Rechnen die Brille nicht bremst; schach.js benutzt dieselben Regeln für die Züge des Spielers.
// Keine Einbindungen: Der Arbeiter kennt die Fassungskarte der Seite nicht.
// Brett: 0x88-Feld, Feld = Reihe * 16 + Linie, Reihe 0 = Grundreihe von Weiß. Figuren: 1 Bauer, 2 Springer, 3 Läufer, 4 Turm, 5 Dame, 6 König, Schwarz negativ.
const SPRUNG = [33, 31, 18, 14, -33, -31, -18, -14], SCHRAEG = [17, 15, -17, -15], GERADE = [16, -16, 1, -1], ALLE = [...SCHRAEG, ...GERADE], AUFSTELLUNG = [4, 2, 3, 5, 6, 3, 2, 4];
export const feld = (linie, reihe) => reihe * 16 + linie, linie = (f) => f & 7, reihe = (f) => f >> 4, name = (f) => 'abcdefgh'[f & 7] + ((f >> 4) + 1);

export class Partie {
  constructor(fen) { if (fen) this.lies(fen); else this.start(); }
  start() { this.b = new Int8Array(128); for (let i = 0; i < 8; i++) { this.b[i] = AUFSTELLUNG[i]; this.b[16 + i] = 1; this.b[96 + i] = -1; this.b[112 + i] = -AUFSTELLUNG[i]; } this.zug = 1; this.rochade = 15; this.ep = -1; this.ruhe = 0; this.k = [0, 4, 116]; this.alt = []; this.folge = [this.schluessel()]; this.zuege = []; }
  lies(fen) { const [B, z, r, e, h] = fen.split(' '), P = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 }; this.b = new Int8Array(128); this.k = [0, 0, 0]; B.split('/').forEach((q, i) => { let x = 0; for (const c of q) { if (/\d/.test(c)) { x += +c; continue; } const v = P[c.toLowerCase()], w = c === c.toUpperCase() ? v : -v, f = (7 - i) * 16 + x++; this.b[f] = w; if (v === 6) this.k[w > 0 ? 1 : 2] = f; } }); this.zug = z === 'b' ? -1 : 1; this.rochade = (/K/.test(r) ? 1 : 0) | (/Q/.test(r) ? 2 : 0) | (/k/.test(r) ? 4 : 0) | (/q/.test(r) ? 8 : 0); this.ep = e && e !== '-' ? 'abcdefgh'.indexOf(e[0]) + (+e[1] - 1) * 16 : -1; this.ruhe = +h || 0; this.alt = []; this.folge = [this.schluessel()]; this.zuege = []; }
  schluessel() { let s = ''; for (let f = 0; f < 120; f++) if (!(f & 0x88)) s += String.fromCharCode(75 + this.b[f]); return s + this.zug + '|' + this.rochade + '|' + this.ep; }
  koenig(seite) { return this.k[seite > 0 ? 1 : 2]; }
  // Wird Feld f von der Seite s angegriffen?
  bedroht(f, s) {
    const b = this.b; let q = f - 16 * s + 1; if (!(q & 0x88) && b[q] === s) return true; q = f - 16 * s - 1; if (!(q & 0x88) && b[q] === s) return true;
    for (const d of SPRUNG) { q = f + d; if (!(q & 0x88) && b[q] === 2 * s) return true; }
    for (let i = 0; i < 8; i++) { const d = ALLE[i], art = i < 4 ? 3 : 4; q = f + d; if (q & 0x88) continue; if (b[q] === 6 * s) return true; while (!(q & 0x88)) { const p = b[q]; if (p) { if (p === art * s || p === 5 * s) return true; break; } q += d; } }
    return false;
  }
  schach(seite = this.zug) { return this.bedroht(this.koenig(seite), -seite); }
  // Alle Züge nach Gangart (König kann danach noch im Schach stehen). Zug: Zahl aus von | nach << 7 | Umwandlung << 14 | Art << 17 (1 Schlagen im Vorbeigehen, 2 Rochade, 3 Doppelschritt)
  roh(nurSchlagen = false) {
    const b = this.b, s = this.zug, Z = []; const an = (v, n, u = 0, a = 0) => Z.push(v | n << 7 | u << 14 | a << 17);
    for (let f = 0; f < 120; f++) {
      if (f & 0x88) { f += 7; continue; } const p = b[f] * s; if (p <= 0) continue;
      if (p === 1) {
        const v = f + 16 * s, letzte = (v >> 4) === (s > 0 ? 7 : 0); if (!(v & 0x88) && !b[v]) { if (letzte) { an(f, v, 5); if (!nurSchlagen) { an(f, v, 2); an(f, v, 4); an(f, v, 3); } } else if (!nurSchlagen) { an(f, v); const w = v + 16 * s; if ((f >> 4) === (s > 0 ? 1 : 6) && !b[w]) an(f, w, 0, 3); } }
        for (const d of [15, 17]) { const n = f + d * s; if (n & 0x88) continue; if (b[n] * s < 0) { if (letzte) { an(f, n, 5); if (!nurSchlagen) { an(f, n, 2); an(f, n, 4); an(f, n, 3); } } else an(f, n); } else if (n === this.ep) an(f, n, 0, 1); }
      } else if (p === 2 || p === 6) { for (const d of p === 2 ? SPRUNG : ALLE) { const n = f + d; if (n & 0x88) continue; const z = b[n] * s; if (z < 0 || (!z && !nurSchlagen)) an(f, n); }
        if (p === 6 && !nurSchlagen) { const r = s > 0 ? this.rochade & 3 : this.rochade >> 2, g = s > 0 ? 0 : 112; if (r && f === g + 4 && !this.bedroht(f, -s)) { if (r & 1 && !b[g + 5] && !b[g + 6] && b[g + 7] === 4 * s && !this.bedroht(g + 5, -s)) an(f, g + 6, 0, 2); if (r & 2 && !b[g + 3] && !b[g + 2] && !b[g + 1] && b[g] === 4 * s && !this.bedroht(g + 3, -s)) an(f, g + 2, 0, 2); } }
      } else for (const d of p === 3 ? SCHRAEG : p === 4 ? GERADE : ALLE) { let n = f + d; while (!(n & 0x88)) { const z = b[n] * s; if (z > 0) break; if (z < 0) { an(f, n); break; } if (!nurSchlagen) an(f, n); n += d; } }
    }
    return Z;
  }
  mache(z) {
    const b = this.b, s = this.zug, v = z & 127, n = z >> 7 & 127, u = z >> 14 & 7, a = z >> 17, p = b[v], weg = a === 1 ? n - 16 * s : n; this.alt.push(z, b[weg], this.rochade, this.ep, this.ruhe);
    this.ruhe = p * s === 1 || b[weg] ? 0 : this.ruhe + 1; if (a === 1) b[weg] = 0; b[n] = u ? u * s : p; b[v] = 0; this.ep = a === 3 ? v + 16 * s : -1;
    if (p * s === 6) { this.k[s > 0 ? 1 : 2] = n; this.rochade &= s > 0 ? 12 : 3; if (a === 2) { const g = n & 112; if ((n & 7) === 6) { b[g + 5] = b[g + 7]; b[g + 7] = 0; } else { b[g + 3] = b[g]; b[g] = 0; } } }
    if (this.rochade) { if (v === 0 || n === 0) this.rochade &= 13; if (v === 7 || n === 7) this.rochade &= 14; if (v === 112 || n === 112) this.rochade &= 7; if (v === 119 || n === 119) this.rochade &= 11; }
    this.zug = -s;
  }
  zurueck() {
    const A = this.alt, ruhe = A.pop(), ep = A.pop(), ro = A.pop(), gefallen = A.pop(), z = A.pop(), b = this.b, v = z & 127, n = z >> 7 & 127, u = z >> 14 & 7, a = z >> 17; this.zug = -this.zug; const s = this.zug; const p = u ? s : b[n]; b[v] = p; b[n] = 0; if (a === 1) b[n - 16 * s] = gefallen; else b[n] = gefallen;
    if (p * s === 6) { this.k[s > 0 ? 1 : 2] = v; if (a === 2) { const g = n & 112; if ((n & 7) === 6) { b[g + 7] = b[g + 5]; b[g + 5] = 0; } else { b[g] = b[g + 3]; b[g + 3] = 0; } } } this.rochade = ro; this.ep = ep; this.ruhe = ruhe;
  }
  erlaubt() { const s = this.zug; return this.roh().filter(z => { this.mache(z); const ok = !this.bedroht(this.koenig(s), -s); this.zurueck(); return ok; }); }
  // Zug eines Spielers: mit Verlauf (für Stellungswiederholung und das Zurücknehmen)
  ziehe(z) { this.mache(z); this.zuege.push(z); this.folge.push(this.schluessel()); }
  nimm() { if (!this.zuege.length) return false; this.zurueck(); this.zuege.pop(); this.folge.pop(); return true; }
  // '' läuft, 'matt', 'patt', 'remis' (Grund in this.grund)
  ende() {
    if (!this.erlaubt().length) return this.schach() ? 'matt' : 'patt'; if (this.ruhe >= 100) { this.grund = '50 Züge ohne Schlag'; return 'remis'; } const k = this.folge[this.folge.length - 1]; if (this.folge.filter(q => q === k).length >= 3) { this.grund = 'dreimal dieselbe Stellung'; return 'remis'; }
    let leicht = 0; for (let f = 0; f < 120; f++) if (!(f & 0x88)) { const p = Math.abs(this.b[f]); if (p === 1 || p === 4 || p === 5) return ''; if (p === 2 || p === 3) leicht++; } if (leicht < 2) { this.grund = 'zu wenig Figuren'; return 'remis'; } return '';
  }
}

// ---------------------------------------------------------------- Gegner: Alpha-Beta mit Ruhesuche
const WERT = [0, 100, 320, 335, 500, 940, 0];
const TAFEL = [null,   // Feldwerte aus Sicht von Weiß, Reihe 8 zuerst
  [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 12, 14, 22, 32, 32, 22, 14, 12, 6, 6, 12, 27, 27, 12, 6, 6, 0, 0, 6, 24, 24, 4, 0, 0, 6, -4, -8, 2, 2, -10, -4, 6, 5, 10, 10, -22, -22, 12, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50, -38, -28, -26, -26, -28, -38, -50, -36, -18, 0, 2, 2, 0, -18, -36, -26, 2, 12, 16, 16, 12, 2, -26, -24, 6, 16, 20, 20, 16, 6, -24, -26, 0, 15, 18, 18, 15, 0, -26, -28, 4, 12, 13, 13, 12, 4, -28, -38, -20, 0, 5, 5, 0, -20, -38, -50, -36, -28, -26, -26, -28, -36, -50],
  [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 6, 10, 10, 6, 0, -10, -10, 5, 6, 10, 10, 6, 5, -10, -10, 0, 12, 10, 10, 12, 0, -10, -10, 10, 10, 8, 8, 10, 10, -10, -10, 8, 0, 2, 2, 0, 8, -10, -20, -10, -14, -10, -10, -14, -10, -20],
  [0, 0, 0, 2, 2, 0, 0, 0, 8, 12, 12, 12, 12, 12, 12, 8, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 2, 2, 0, 0, -5, -2, 0, 4, 8, 8, 5, 0, -2],
  [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 6, 6, 5, 0, -5, -2, 0, 5, 6, 6, 5, 0, -5, -10, 4, 5, 5, 5, 5, 0, -10, -10, 0, 4, 2, 0, 0, 0, -10, -20, -10, -10, 0, -5, -10, -10, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 16, 16, -4, -10, -10, -4, 16, 16, 18, 32, 10, 0, 0, 8, 34, 20]];
const KOENIGENDE = [-50, -34, -22, -14, -14, -22, -34, -50, -28, -14, 0, 6, 6, 0, -14, -28, -22, 0, 22, 30, 30, 22, 0, -22, -20, 2, 30, 40, 40, 30, 2, -20, -22, 0, 28, 38, 38, 28, 0, -22, -24, -4, 14, 22, 22, 14, -4, -24, -32, -20, -4, 0, 0, -4, -20, -32, -50, -34, -26, -22, -22, -26, -34, -50];
function werte(P) {
  const b = P.b; let w = 0, stoff = 0, zw = 0, zs = 0; const bw = [0, 0, 0, 0, 0, 0, 0, 0], bs = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let f = 0; f < 120; f++) { if (f & 0x88) { f += 7; continue; } const p = b[f]; if (!p) continue; const a = p > 0 ? p : -p, i = p > 0 ? (7 - (f >> 4)) * 8 + (f & 7) : (f >> 4) * 8 + (f & 7); if (a > 1 && a < 6) stoff += WERT[a]; if (a === 6) continue; const v = WERT[a] + TAFEL[a][i]; w += p > 0 ? v : -v; if (a === 1) (p > 0 ? bw : bs)[f & 7]++; if (a === 3) p > 0 ? zw++ : zs++; }
  const T = stoff < 2600 ? KOENIGENDE : TAFEL[6], k = P.k[1], q = P.k[2]; w += T[(7 - (k >> 4)) * 8 + (k & 7)] - T[(q >> 4) * 8 + (q & 7)]; if (zw > 1) w += 28; if (zs > 1) w -= 28;
  for (let i = 0; i < 8; i++) { if (bw[i] > 1) w -= 14 * (bw[i] - 1); if (bs[i] > 1) w += 14 * (bs[i] - 1); if (bw[i] && !bw[i - 1] && !bw[i + 1]) w -= 10; if (bs[i] && !bs[i - 1] && !bs[i + 1]) w += 10; }
  return w * P.zug;
}
// tiefe: Halbzüge, zeit: ms, streu: Zufall in Hundertstelbauern (schwächere Gegner). Gibt { zug, wert, tiefe }
export function suche(P, { tiefe = 4, zeit = 900, streu = 0, uhr = () => Date.now(), zufall = Math.random } = {}) {
  const T0 = uhr(); let n = 0, aus = false; const killer = [], hist = new Int32Array(128 * 128), rang = (z, t, best) => { if (z === best) return 1e9; const b = P.b, v = Math.abs(b[z >> 7 & 127]), a = Math.abs(b[z & 127]); if (v) return 1e6 + v * 100 - a; if (z >> 14 & 7) return 9e5; if (killer[t] === z) return 8e5; return hist[(z & 127) * 128 + (z >> 7 & 127)]; };
  const sortiert = (Z, t, best) => { const R = Z.map(z => rang(z, t, best)); return Z.map((z, i) => i).sort((a, c) => R[c] - R[a]).map(i => Z[i]); };
  const ruhe = (a, b, t) => { if ((++n & 1023) === 0 && uhr() - T0 > zeit) aus = true; const w = werte(P); if (w >= b) return b; if (w > a) a = w; if (t > 8 || aus) return a; for (const z of sortiert(P.roh(true), 63, 0)) { const s = P.zug; P.mache(z); if (P.bedroht(P.koenig(s), -s)) { P.zurueck(); continue; } const v = -ruhe(-b, -a, t + 1); P.zurueck(); if (aus) return a; if (v >= b) return b; if (v > a) a = v; } return a; };
  const ab = (a, b, d, t) => {
    if ((++n & 1023) === 0 && uhr() - T0 > zeit) aus = true; if (aus) return 0; const S = P.schach(); if (S && t < 12) d++; if (d <= 0) return ruhe(a, b, 0); if (P.ruhe >= 100) return 0; let da = false;
    for (const z of sortiert(P.roh(), t, 0)) { const s = P.zug; P.mache(z); if (P.bedroht(P.koenig(s), -s)) { P.zurueck(); continue; } da = true; const v = -ab(-b, -a, d - 1, t + 1); P.zurueck(); if (aus) return 0; if (v >= b) { if (!P.b[z >> 7 & 127]) { killer[t] = z; hist[(z & 127) * 128 + (z >> 7 & 127)] += d * d; } return b; } if (v > a) a = v; } return da ? a : S ? -30000 + t : 0;
  };
  let Z = P.erlaubt(); if (!Z.length) return null; let best = Z[Math.floor(zufall() * Z.length)], wert = 0, erreicht = 0; const vor = new Map(Z.map(z => { P.mache(z); const k = P.schluessel(), mal = P.folge.filter(q => q === k).length; P.zurueck(); return [z, (streu ? (zufall() - 0.5) * 2 * streu : (zufall() - 0.5) * 6) - mal * 35]; }));
  for (let d = 1; d <= tiefe && !aus; d++) { let a = -1e6, bz = 0; Z = sortiert(Z, 0, best); const W = new Map(); for (const z of Z) { P.mache(z); const v = -ab(-1e6, -(a - Math.max(8, streu * 2) - 40), d - 1, 1) + vor.get(z); P.zurueck(); if (aus) break; W.set(z, v); if (v > a) { a = v; bz = z; } } if (!aus || bz) { if (!aus || W.size > 2) { best = bz || best; wert = a; } if (!aus) erreicht = d; } if (wert > 29000) break; }
  return { zug: best, wert, tiefe: erreicht, knoten: n, ms: uhr() - T0 };
}
export const STAERKEN = [{ name: 'Lehrling', tiefe: 1, zeit: 200, streu: 90 }, { name: 'Geselle', tiefe: 2, zeit: 500, streu: 25 }, { name: 'Meister', tiefe: 4, zeit: 1200, streu: 0 }, { name: 'Erzmagier', tiefe: 8, zeit: 3200, streu: 0 }];

if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') self.onmessage = (e) => { const { id, zuege, staerke } = e.data, P = new Partie(); for (const z of zuege) P.ziehe(z); self.postMessage({ id, ...suche(P, STAERKEN[staerke]) }); };
