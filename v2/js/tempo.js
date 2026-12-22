// Bildrate der Brille. Die Quest läuft im Browser meist mit 90 Hz. Schafft das Spiel das an einer Stelle nicht, fällt jedes zweite oder
// dritte Bild aus und es ruckelt sichtbar; ruhige 72 Hz fühlen sich dann besser an. „auto“ misst die ausgefallenen Bilder und geht
// höchstens stufenweise herunter (nie unter 72, bis zum nächsten Start in VR). Wer will, legt die Rate in den Einstellungen fest.
const FENSTER = 5, GRENZE = 0.12, WARTEN = 4;

export function makeTempo() {
  let s = null, raten = [], ziel = 0, auto = true, n = 0, aus = 0, t = 0, warte = 0, schlecht = 0;
  const neu = (w) => { n = 0; aus = 0; t = 0; warte = w; };
  const stelle = (r) => { if (!s || !raten.includes(r) || !s.updateTargetFrameRate) return; ziel = r; schlecht = 0; neu(WARTEN); try { s.updateTargetFrameRate(r)?.catch?.(() => {}); } catch (e) { /* Brille lehnt ab: bleibt, wie es ist */ } };
  const T = {
    get hz() { return s ? s.frameRate || ziel : 0; }, get raten() { return raten; },
    start(session, wunsch) {
      s = session; raten = [...(session.supportedFrameRates || [])].map(r => Math.round(r)).sort((a, b) => a - b); ziel = Math.round(session.frameRate || 0); schlecht = 0; neu(WARTEN);
      session.addEventListener('end', () => { if (s === session) { s = null; raten = []; ziel = 0; } }); T.setze(wunsch);
    },
    setze(wunsch) { auto = !wunsch; if (wunsch && wunsch !== ziel) stelle(wunsch); },
    // raw: Zeit seit dem letzten Bild in Sekunden; zählt: false beim Laden und Überblenden
    bild(raw, zaehlt) {
      if (!s || !auto || !ziel) return; if (!zaehlt || raw > 0.25) return neu(Math.max(warte, 1)); if (warte > 0) { warte -= raw; return; }
      n++; t += raw; if (raw > 1.5 / ziel) aus++; if (t < FENSTER) return;
      schlecht = aus / n > GRENZE ? schlecht + 1 : 0; neu(0); if (schlecht < 2) return;
      const r = raten.filter(x => x < ziel && x >= 72).at(-1); if (r) stelle(r); schlecht = 0;
    },
  };
  return T;
}
