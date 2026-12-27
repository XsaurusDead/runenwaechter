// Wegsuche für Gegner in den offenen Ebenen: ein Abstandsfeld rund um jeden Spieler (Raster 0,75 m, 36 m weit). Wer nicht geradewegs
// hinkommt (Hauswand, Ruine, Zaun, Spalte), läuft im Feld bergab. Gerechnet wird in Häppchen, damit kein Bild lange dauert.
// Boden und Hindernisse merkt sich ein Raster der ganzen Karte; öffnet sich ein Tor, wird es neu aufgenommen.
const C = 0.75, HALF = 48, N = HALF * 2 + 1, INF = 65535, LUFT = 0.55;   // LUFT: so viel Platz braucht ein Gegner zu jeder Seite
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];

export class Nav {
  constructor(L) {
    this.L = L; this.genau = L.genau || L.heightAt; this.col = L.col; this.W = Math.ceil((L.navR || L.R) / C) * 2 + 3; this.mitte = (this.W - 1) / 2;
    this.zu = new Uint8Array(this.W * this.W); this.h = new Float32Array(this.W * this.W); this.hoch = new Uint8Array(this.W * this.W); this.loch = false; this.felder = new Map(); this.sig = -1; this.sigT = 0; this.stand = 0;
  }
  // 1 = frei, 2 = zu. Höhe steht danach in this.h
  zelle(ix, iz) {
    if (ix < 0 || iz < 0 || ix >= this.W || iz >= this.W) return 2;
    const k = ix + iz * this.W; let z = this.zu[k];
    if (!z) { const x = (ix - this.mitte) * C, y = (iz - this.mitte) * C; this.arbeit += 4; z = Math.hypot(x, y) > this.L.R - 1 && !this.L.drin?.(x, y) || this.col.nah(x, y, LUFT) && !this.tuer(x, y) ? 2 : 1; if (z === 1 && !this.hoch[k]) { this.h[k] = this.genau(x, y); this.hoch[k] = 1; } this.zu[k] = z; }
    return z;
  }
  // Haustüren sind schmaler als das Raster fein ist: Zellen auf der Türachse gelten als frei
  tuer(x, z) { for (const t of this.L.tueren || []) { const dx = x - t.x, dz = z - t.z, l = dx * t.ux + dz * t.uz, q = dx * t.uz - dz * t.ux; if (Math.abs(l) < 1.5 && Math.abs(q) < 0.53) return true; } return false; }
  update(dt, players) {
    // Tore, Eiswände: ändert sich etwas an den Hindernissen, das Raster neu aufnehmen
    this.sigT -= dt; if (this.sigT <= 0) { this.sigT = 0.8; let s = this.col.all.length * 4096; for (const c of this.col.all) if (c.off) s++; if (s !== this.sig) { this.sig = s; this.zu.fill(0); this.stand++; } if (this.loch !== !!this.L.holeOpen) { this.loch = !this.loch; this.hoch.fill(0); this.zu.fill(0); this.stand++; } }   // die Höhen bleiben gültig, bis sich der Boden selbst öffnet
    for (const id of this.felder.keys()) if (!players.some(p => p.id === id)) this.felder.delete(id);
    let rest = 600;
    for (const p of players) {
      let f = this.felder.get(p.id); if (!f) this.felder.set(p.id, f = { da: null, neu: null, alt: null, ruhe: 0 });
      f.ruhe -= dt;
      if (!f.neu) { const a = f.da; if (a && f.ruhe > 0 || a && a.stand === this.stand && Math.hypot(a.x - p.head.x, a.z - p.head.z) < 0.8) continue; f.neu = this.beginne(p, f.alt); f.alt = null; }
      rest = this.rechne(f.neu, rest); if (f.neu.fertig) { f.alt = f.da; f.da = f.neu; f.neu = null; f.ruhe = 0.25; }
      if (rest <= 0) break;
    }
  }
  beginne(p, alt) {
    const x = p.head.x, z = p.head.z, ox = Math.round(x / C) + this.mitte - HALF, oz = Math.round(z / C) + this.mitte - HALF, d = alt ? alt.d.fill(INF) : new Uint16Array(N * N).fill(INF);
    const f = { x, z, ox, oz, d, q: [], i: 0, fertig: false, stand: this.stand };
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const gx = ox + HALF + a, gz = oz + HALF + b, wx = (gx - this.mitte) * C, wz = (gz - this.mitte) * C, l = Math.hypot(wx - x, wz - z); if (l < 1.4 && this.zelle(gx, gz) === 1 && !this.col.blocked(x, z, wx, wz)) { const k = HALF + a + (HALF + b) * N; d[k] = Math.round(l / C * 10); f.q.push(k); } }
    return f;
  }
  rechne(f, budget) {
    const { d, q, ox, oz } = f, W = this.W, h = this.h; this.arbeit = 0;
    while (f.i < q.length && this.arbeit < budget) {
      const k = q[f.i++], i = k % N, j = (k - i) / N, dk = d[k], hk = h[ox + i + (oz + j) * W]; this.arbeit++;
      for (let n = 0; n < 8; n++) {
        const a = i + DX[n], b = j + DZ[n]; if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const m = a + b * N, c = dk + (n < 4 ? 10 : 14); if (c >= d[m] || this.zelle(ox + a, oz + b) !== 1) continue;
        if (n > 3 && (this.zelle(ox + a, oz + j) !== 1 || this.zelle(ox + i, oz + b) !== 1)) continue;   // nicht über Ecken schneiden
        if (Math.abs(h[ox + a + (oz + b) * W] - hk) > (n < 4 ? 0.95 : 1.3)) continue;                    // Klippe oder Spalte
        d[m] = c; q.push(m);
      }
    }
    if (f.i >= q.length) { f.fertig = true; f.q = null; }
    return budget - this.arbeit;
  }
  // Steht auf den nächsten Metern geradeaus etwas im Weg?
  versperrt(x, z, ux, uz, weit) { for (let s = C; s < weit; s += C) { const i = Math.round((x + ux * s) / C) + this.mitte, j = Math.round((z + uz * s) / C) + this.mitte; if (i >= 0 && j >= 0 && i < this.W && j < this.W && this.zu[i + j * this.W] === 2) return true; } return false; }
  // Umweg von (x, z) zum Spieler (d Meter entfernt in Richtung ux, uz): [Richtung x, Richtung z, Weglänge] oder null, wenn der gerade
  // Weg taugt oder keiner bekannt ist. Weglänge 0: nur ein Hindernis umlaufen, der Spieler ist trotzdem direkt erreichbar.
  umweg(id, x, z, d0, ux, uz) {
    const f = this.felder.get(id)?.da; if (!f) return null;
    const d = f.d; let i = Math.round(x / C) + this.mitte - f.ox, j = Math.round(z / C) + this.mitte - f.oz; if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return null;
    let v = d[i + j * N];
    if (v === INF) { let b = INF; for (let n = 0; n < 8; n++) { const w = d[i + DX[n] + (j + DZ[n]) * N]; if (w < b) b = w; } if (b === INF) return null; v = b + 10; }   // dicht an einer Wand
    const len = v * C / 10, lang = len > d0 * 1.15 + 1.2; if (!lang && (d0 < 5 || !this.versperrt(x, z, ux, uz, Math.min(6, d0 - 1.5)))) return null;
    for (let s = 0, w0 = v; s < 4; s++) { let bn = -1; for (let n = 0; n < 8; n++) { const a = i + DX[n], b = j + DZ[n]; if (a < 0 || b < 0 || a >= N || b >= N) continue; const w = d[a + b * N]; if (w < w0) { w0 = w; bn = n; } } if (bn < 0) break; i += DX[bn]; j += DZ[bn]; }
    const dx = (i + f.ox - this.mitte) * C - x, dz = (j + f.oz - this.mitte) * C - z, l = Math.hypot(dx, dz); return l < 0.15 ? null : [dx / l, dz / l, lang ? len : 0];
  }
}
