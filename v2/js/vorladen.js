// Vorladen: holt die Dateien einer Ebene schon während des Spielens in den Zwischenspeicher des Browsers, damit sie nach dem Sieg nicht erst
// durchs Netz müssen. Ausgepackt wird hier nichts (das würde ruckeln), und das Tempo ist gedrosselt, damit der Mehrspieler nicht leidet.
// Die Listen schreibt tools/vorladen.cjs; fehlt eine Datei, ist das kein Fehler: Beim Betreten lädt die Ebene ohnehin alles selbst.
import { VORRAT } from './vorrat.js';

const TEMPO = 2e6, geholt = new Set(), warte = (ms) => new Promise(r => setTimeout(r, ms));   // Bytes je Sekunde
let kette = Promise.resolve();
export function vorholen(id, leicht) {
  const k = id + (leicht ? 'q' : 'p'), l = VORRAT[leicht ? 'leicht' : 'voll'][id]; if (!l || geholt.has(k) || navigator.connection?.saveData) return kette; geholt.add(k);
  return kette = kette.then(async () => {
    for (const u of l) {
      try { const r = await fetch(u, { priority: 'low', credentials: 'same-origin' }), q = r.ok && r.body?.getReader(); if (!q) continue; for (;;) { const { done, value } = await q.read(); if (done) break; await warte(value.length / TEMPO * 1000); } }
      catch (e) { geholt.delete(k); return; }   // Netz weg: später noch einmal
    }
  });
}
