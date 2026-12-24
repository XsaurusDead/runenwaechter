// Schilder und Sinnbilder des Schlosses: Türschilder (ein Bild für alle Schilder eines Raums), Namensschilder der Schlafzimmer, Zeichen für die Karte.
import * as THREE from 'three';

// ---- Sinnbilder, gezeichnet in ein Feld von -1 bis 1 (Strich und Fläche in der aktuellen Farbe)
const PI = Math.PI, linie = (g, P, zu = false) => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (zu) g.closePath(); }, kreis = (g, x, y, r, a = 0, b = 2 * PI) => { g.beginPath(); g.arc(x, y, r, a, b); };
export const ZEICHEN = {
  globus(g) { kreis(g, 0, -0.1, 0.62); g.stroke(); g.beginPath(); g.ellipse(0, -0.1, 0.26, 0.62, 0, 0, 2 * PI); g.stroke(); linie(g, [[-0.62, -0.1], [0.62, -0.1]]); g.stroke(); kreis(g, 0, -0.1, 0.8, 0.15 * PI, 0.85 * PI); g.stroke(); linie(g, [[-0.36, 0.92], [0.36, 0.92]]); g.stroke(); linie(g, [[0, 0.7], [0, 0.92]]); g.stroke(); },
  zauber(g) { linie(g, [[-0.22, -0.85], [0.22, -0.85]]); g.stroke(); linie(g, [[-0.14, -0.85], [-0.14, -0.3], [-0.62, 0.55], [-0.45, 0.88], [0.45, 0.88], [0.62, 0.55], [0.14, -0.3], [0.14, -0.85]]); g.stroke(); linie(g, [[-0.42, 0.25], [0.42, 0.25], [0.58, 0.55], [0.42, 0.82], [-0.42, 0.82], [-0.58, 0.55]], true); g.fill(); },
  stab(g) { linie(g, [[-0.75, 0.85], [0.35, -0.35]]); g.stroke(); g.beginPath(); for (let i = 0; i < 10; i++) { const w = i / 10 * 2 * PI - PI / 2, r = i % 2 ? 0.16 : 0.44; g.lineTo(0.5 + Math.cos(w) * r, -0.5 + Math.sin(w) * r); } g.closePath(); g.fill(); },
  kostuem(g) { linie(g, [[-0.28, -0.75], [-0.85, -0.42], [-0.66, 0.0], [-0.42, -0.12], [-0.62, 0.88], [0.62, 0.88], [0.42, -0.12], [0.66, 0.0], [0.85, -0.42], [0.28, -0.75], [0, -0.5]], true); g.stroke(); },
  schach(g) { linie(g, [[-0.45, 0.88], [0.5, 0.88], [0.42, 0.62], [-0.37, 0.62]], true); g.fill(); g.beginPath(); g.moveTo(0.38, 0.55); g.bezierCurveTo(0.62, -0.1, 0.42, -0.72, -0.05, -0.8); g.lineTo(-0.02, -0.95); g.lineTo(-0.28, -0.72); g.lineTo(-0.62, -0.12); g.lineTo(-0.42, 0.08); g.lineTo(-0.1, -0.12); g.bezierCurveTo(0.02, 0.1, -0.3, 0.25, -0.33, 0.55); g.closePath(); g.fill(); },
  pokal(g) { linie(g, [[-0.45, -0.85], [0.45, -0.85], [0.36, -0.1], [0.1, 0.2], [-0.1, 0.2], [-0.36, -0.1]], true); g.fill(); kreis(g, -0.48, -0.5, 0.26, 0.4 * PI, 1.7 * PI); g.stroke(); kreis(g, 0.48, -0.5, 0.26, 1.3 * PI, 2.6 * PI); g.stroke(); linie(g, [[0, 0.2], [0, 0.65]]); g.stroke(); linie(g, [[-0.4, 0.86], [0.4, 0.86], [0.26, 0.62], [-0.26, 0.62]], true); g.fill(); },
  museum(g) { g.beginPath(); g.moveTo(-0.75, 0.1); g.bezierCurveTo(-0.9, -1.1, 0.9, -1.1, 0.75, 0.1); g.lineTo(0.45, 0.35); g.lineTo(0.38, 0.75); g.lineTo(-0.38, 0.75); g.lineTo(-0.45, 0.35); g.closePath(); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; kreis(g, -0.32, -0.02, 0.19); g.fill(); kreis(g, 0.32, -0.02, 0.19); g.fill(); g.lineWidth = 0.09; for (const x of [-0.13, 0.13]) { linie(g, [[x, 0.45], [x, 0.8]]); g.stroke(); } g.restore(); },
  flur(g) { linie(g, [[-0.6, 0.88], [-0.6, -0.35], [-0.35, -0.8], [0.35, -0.8], [0.6, -0.35], [0.6, 0.88]], true); g.stroke(); linie(g, [[0, -0.8], [0, 0.88]]); g.stroke(); kreis(g, 0.18, 0.15, 0.07); g.fill(); kreis(g, -0.18, 0.15, 0.07); g.fill(); },
  bett(g) { linie(g, [[-0.88, -0.5], [-0.88, 0.7]]); g.stroke(); linie(g, [[-0.88, 0.45], [0.88, 0.45], [0.88, 0.7]]); g.stroke(); linie(g, [[-0.28, 0.38], [0.85, 0.38], [0.85, 0.12], [0.6, -0.08], [-0.28, -0.08]], true); g.fill(); kreis(g, -0.58, 0.14, 0.2); g.fill(); },
  teleskop(g) { g.save(); g.rotate(-0.5); linie(g, [[-0.85, -0.12], [0.05, -0.16], [0.05, 0.16], [-0.85, 0.12]], true); g.fill(); linie(g, [[0.14, -0.27], [0.85, -0.3], [0.85, 0.3], [0.14, 0.27]], true); g.fill(); g.restore(); linie(g, [[-0.05, 0.15], [-0.45, 0.9]]); g.stroke(); linie(g, [[0.0, 0.15], [0.45, 0.9]]); g.stroke(); },
  blatt(g) { g.beginPath(); g.moveTo(-0.7, 0.75); g.bezierCurveTo(-1.0, -0.4, 0.0, -0.95, 0.85, -0.85); g.bezierCurveTo(0.95, 0.1, 0.4, 0.95, -0.7, 0.75); g.closePath(); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 0.09; linie(g, [[-0.85, 0.9], [0.55, -0.55]]); g.stroke(); g.restore(); linie(g, [[-0.95, 1.0], [-0.6, 0.65]]); g.stroke(); },
  ziel(g) { kreis(g, -0.12, 0.12, 0.74); g.stroke(); kreis(g, -0.12, 0.12, 0.42); g.stroke(); kreis(g, -0.12, 0.12, 0.13); g.fill(); linie(g, [[-0.12, 0.12], [0.66, -0.66]]); g.stroke(); linie(g, [[0.5, -0.5], [0.52, -0.86], [0.72, -0.98]]); g.stroke(); linie(g, [[0.5, -0.5], [0.86, -0.52], [0.98, -0.72]]); g.stroke(); },
  tor(g) { linie(g, [[-0.65, 0.88], [-0.65, -0.2], [0, -0.9], [0.65, -0.2], [0.65, 0.88]], true); g.stroke(); g.beginPath(); for (let i = 0; i < 40; i++) { const w = i * 0.33, r = 0.04 + i * 0.0105; g.lineTo(Math.cos(w) * r, 0.12 + Math.sin(w) * r * 1.2); } g.stroke(); },
};
export function zeichen(g, name, x, y, r, farbe) { const f = ZEICHEN[name]; if (!f) return; const c = document.createElement('canvas'), n = Math.ceil(r * 2.4); c.width = c.height = n; const q = c.getContext('2d'); q.translate(n / 2, n / 2); q.scale(r, r); q.lineWidth = 0.13; q.lineCap = q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = farbe; f(q); g.drawImage(c, x - n / 2, y - n / 2); }

// ---- Ein Schild: dunkles Holz, goldene Schrift, links das Sinnbild
function schild(g, x, y, W, H, { text, sub = '', icon, farbe = '#ffd070' }) {
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#2a1a30'); v.addColorStop(0.5, '#1c1226'); v.addColorStop(1, '#140c1c'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(232,184,88,0.75)'; g.lineWidth = H * 0.028; g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14); const r = H * 0.27, sx = icon ? H * 0.62 : 0; if (icon) { zeichen(g, icon, H * 0.58, H / 2, r, farbe); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; let gr = H * (sub ? 0.36 : 0.46); const f = (n) => `600 ${n}px "Cinzel", "Palatino Linotype", Palatino, Georgia, serif`; g.font = f(gr); const breit = W - sx - H * 0.55, m = g.measureText(text).width; if (m > breit) { gr *= breit / m; g.font = f(gr); }
  const cx = sx + (W - sx) / 2 - (icon ? H * 0.05 : 0), cy = sub ? H * 0.40 : H * 0.53; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText(text, cx + H * 0.012, cy + H * 0.02); const gold = g.createLinearGradient(0, cy - gr / 2, 0, cy + gr / 2); gold.addColorStop(0, '#fff0c0'); gold.addColorStop(0.5, '#f0c468'); gold.addColorStop(1, '#c08a38'); g.fillStyle = gold; g.fillText(text, cx, cy);
  if (sub) { let q = H * 0.2; g.font = `italic ${q}px Georgia, serif`; const n = g.measureText(sub).width; if (n > breit) g.font = `italic ${q *= breit / n}px Georgia, serif`; g.fillStyle = '#cbb8d8'; g.fillText(sub, cx, H * 0.75); }
  g.restore();
}
const ecke = new THREE.Vector3();
function tafelnetz(liste, spalten, zeilen) {
  const P = [], U = [], I = []; liste.forEach(({ m, w, h }, i) => { const u = i % spalten, v = Math.floor(i / spalten), o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ecke.set(a * w / 2, b * h / 2, 0).applyMatrix4(m); P.push(ecke.x, ecke.y, ecke.z); U.push((u + (a + 1) / 2) / spalten, 1 - (v + (1 - b) / 2) / zeilen); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// liste: [{ m Weltlage, w, h, text, sub, icon, farbe }] – ein Bild, ein Zeichenaufruf. neu(i, daten) beschriftet ein Schild um
export function schilderbogen(liste, { feld = [768, 168], hell = 0.86 } = {}) {
  const spalten = liste.length > 3 ? 2 : 1, zeilen = Math.ceil(liste.length / spalten), c = document.createElement('canvas'); c.width = feld[0] * spalten; c.height = feld[1] * zeilen; const g = c.getContext('2d');
  const male = (i) => schild(g, i % spalten * feld[0], Math.floor(i / spalten) * feld[1], feld[0], feld[1], liste[i]); liste.forEach((_, i) => male(i));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(tafelnetz(liste, spalten, zeilen), new THREE.MeshBasicMaterial({ map: t, fog: false, color: new THREE.Color(hell, hell, hell) })); m.name = 'schilder'; m.matrixAutoUpdate = false;
  m.userData.neu = (i, daten) => { const alt = liste[i]; if (alt.text === daten.text && alt.sub === daten.sub) return; Object.assign(alt, daten); male(i); t.needsUpdate = true; }; return m;
}
