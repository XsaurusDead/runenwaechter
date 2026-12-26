// Bergung: Nimmt das Gerät dem Spiel den Grafikspeicher weg (Brille lange im Standby, Speicher knapp), sind alle Modelle verloren – die Kopien im Arbeitsspeicher
// gibt das Spiel nach dem Hochladen frei (cells.js), und ohne Hilfe bliebe das Bild für immer schwarz. Hier wird der Stand gesichert, ein Hinweis gezeigt
// und die Seite neu geladen; main.js setzt danach dort an, wo man war (derselbe Spielstand, dieselbe Ebene, dieselbe Lobby).
const KEY = 'runenwaechter2.bergung', JUNG = 15 * 60e3;
const schreib = (o) => { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* egal */ } };
let alt = null; try { alt = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { alt = null; }
if (alt && !(Date.now() - alt.zeit < JUNG)) alt = null;
export const BERGUNG = alt && !alt.benutzt ? { ...alt } : null;   // Stand vor dem Neuladen, gilt einmal
if (BERGUNG) schreib({ ...alt, benutzt: true });
export const grafik = { weg: false, packt: () => false };   // weg: nichts mehr zeichnen, die Seite lädt gleich neu; packt: Der Bildpacker arbeitet gerade (packbild.js)
const OHNE = 'runenwaechter2.ohnepacker';
export const ohnePacker = () => { try { return !!sessionStorage.getItem(OHNE); } catch (e) { return false; } };   // ging die Grafik mitten im Packen verloren, läuft das Spiel in diesem Tab danach ohne Packer

function tafel(text, knopf) {
  const d = document.createElement('div'); d.id = 'bergung'; d.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;text-align:center;background:#07101fee;color:#ffe2a0;font:600 21px "Alegreya Sans",system-ui,sans-serif';
  const p = document.createElement('p'); p.style.cssText = 'margin:0;max-width:34em;line-height:1.45'; p.textContent = text; d.append(p);
  if (knopf) { const b = document.createElement('button'); b.textContent = 'Neu starten'; b.addEventListener('click', () => location.reload()); d.append(b); } document.body.append(d);
}
// stand(): was nach dem Neuladen gebraucht wird (JSON)
export function wacheGrafik(canvas, stand) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); if (grafik.weg) return; grafik.weg = true; const n = (alt?.n || 0) + 1; let s = {}; try { s = stand() || {}; } catch (x) { /* noch im Laden: ohne Stand neu beginnen */ }
    if (grafik.packt()) try { sessionStorage.setItem(OHNE, '1'); } catch (x) { /* egal */ }
    schreib({ ...s, n, zeit: Date.now() }); const oft = n > 3;   // höchstens dreimal in 15 Minuten von selbst
    tafel(oft ? 'Dem Gerät geht der Grafikspeicher aus. Schließe andere Tabs und Apps und starte das Spiel dann neu. Dein Spielstand ist gesichert.' : 'Das Gerät hat die Grafik kurz angehalten. Dein Stand ist gesichert, das Spiel startet gleich neu …', oft);
    if (oft) return; let los = false; const neu = () => { if (los) return; if (document.hidden) { document.addEventListener('visibilitychange', neu, { once: true }); return; } los = true; location.reload(); };
    canvas.addEventListener('webglcontextrestored', () => setTimeout(neu, 400), { once: true }); setTimeout(neu, 5000);
  });
}
