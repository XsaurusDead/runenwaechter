// Bildrate der Brille. Die Quest läuft im Browser meist mit 90 Hz. Schafft das Spiel das an einer Stelle nicht, fällt jedes zweite oder
// dritte Bild aus und es ruckelt sichtbar; ruhige 72 Hz fühlen sich besser an. „auto“ beginnt deshalb gleich mit 72 Hz. Wer will, legt die Rate in den
// Einstellungen fest. Reicht das an einer Stelle nicht, entlastet das Spiel sich selbst: Die gröberen Fassungen der Ferne beginnen in zwei Stufen früher
// und Kleinkram verschwindet eher (ZELLEN.naeher und .enger in cells.js). Bei starkem Ruckeln greift das nach anderthalb Sekunden, sonst nach zehn.
// Läuft es danach eine Minute lang ruhig, geht es eine Stufe zurück; ruckelt es dann sofort wieder, bleibt es dabei.
const FENSTER = 5, GRENZE = 0.12, WARTEN = 4, RUHIG = 0.03, GEDULD = 12, EILIG = 1.5, ARG = 0.45;
export const NAEHER = [1, 1.5, 2.2], ENGER = [1, 0.76, 0.58];

// entlaste(stufe): 0 = volle Feinheit, 1 und 2 = gröbere Ferne
export function makeTempo(entlaste = () => {}) {
  let s = null, raten = [], ziel = 0, auto = true, n = 0, aus = 0, t = 0, warte = 0, schlecht = 0, stufe = 0, gut = 0, probe = 0, fest = false;
  const setzeStufe = (k) => { k = Math.max(0, Math.min(NAEHER.length - 1, k)); if (k === stufe) return; stufe = k; gut = schlecht = 0; entlaste(k); };
  const neu = (w) => { n = 0; aus = 0; t = 0; warte = w; };
  const stelle = (r) => { if (!s || !raten.includes(r) || !s.updateTargetFrameRate) return; ziel = r; schlecht = 0; neu(WARTEN); try { s.updateTargetFrameRate(r)?.catch?.(() => {}); } catch (e) { /* Brille lehnt ab: bleibt, wie es ist */ } };
  const T = {
    get hz() { return s ? s.frameRate || ziel : 0; }, get raten() { return raten; }, get stufe() { return stufe; },
    start(session, wunsch) {
      s = session; raten = [...(session.supportedFrameRates || [])].map(r => Math.round(r)).sort((a, b) => a - b); ziel = Math.round(session.frameRate || 0); schlecht = 0; fest = false; probe = 0; setzeStufe(0); neu(WARTEN);
      session.addEventListener('end', () => { if (s === session) { s = null; raten = []; ziel = 0; setzeStufe(0); } }); T.setze(wunsch);
    },
    setze(wunsch) { auto = !wunsch; const r = wunsch || (raten.includes(72) ? 72 : 0); if (r && r !== ziel) stelle(r); },
    neueWelt() { fest = false; probe = 0; },   // jede Ebene darf wieder versuchen, zur vollen Feinheit zurückzukehren
    // raw: Zeit seit dem letzten Bild in Sekunden; zählt: false beim Laden und Überblenden
    bild(raw, zaehlt) {
      if (!s || !ziel) return; if (!zaehlt || raw > 0.25) return neu(Math.max(warte, 1)); if (warte > 0) { warte -= raw; return; }
      n++; t += raw; if (raw > 1.5 / ziel) aus++; const arg = t >= EILIG && n > 20 && aus / n > ARG; if (t < FENSTER && !arg) return;
      const anteil = aus / n; schlecht = arg ? 2 : anteil > GRENZE ? schlecht + 1 : 0; gut = anteil < RUHIG ? gut + 1 : 0; if (probe > 0) probe--; neu(0);
      if (stufe > 0 && !fest && gut >= GEDULD) { setzeStufe(stufe - 1); probe = 6; neu(1); return; }   // eine halbe Minute lang wird geprüft, ob die Feinheit zu halten ist
      if (schlecht < 2) return; schlecht = 0; const r = auto && raten.filter(x => x < ziel && x >= 72).at(-1); if (r) return stelle(r);
      if (probe > 0) fest = true; setzeStufe(stufe + 1); neu(1);
    },
  };
  return T;
}
