// Türen des Schlosses: Flügel und Blätter schwingen auf, sobald jemand davorsteht (alle Spieler zählen), und fallen hinter dem Letzten wieder zu.
// Ablauf: Rune leuchtet auf, der Griff dreht sich, das Blatt löst sich mit einem Ruck, schwingt über das Ziel hinaus und federt zurück. Beim Zufallen klackt es ins Schloss.
import * as THREE from 'three';
import { lib } from './assets.js';
import { raumstoff, belichte, istRaumstoff } from './schlossraum.js';
import { GLOW } from './fx.js';
import { MO } from './mondschloss.js';

const AUF = 0.95, ZU = 1.25;   // Sekunden zum Öffnen und Schließen
const weich = (t) => t * t * (3 - 2 * t);
// Kurve beim Öffnen: kurzes Zögern, Schwung, leichtes Überschwingen
const schwung = (t) => t <= 0 ? 0 : t >= 1 ? 1 : (() => { const k = Math.max(0, (t - 0.10) / 0.90), e = 1 - (1 - k) ** 3; return e + Math.sin(k * Math.PI) * 0.055 * k; })();

// Fernstufen: alle Listen hintereinander in einem Index, vor dem Zeichnen wird je nach Abstand der passende Abschnitt gewählt
const auge = new THREE.Vector3(), ort = new THREE.Vector3();
function mitStufen(m, fern) {
  const g = m.geometry; if (!fern?.length || !g.index) return; const L = [g.index.array, ...fern.filter(l => l?.length)], von = []; let n = 0; for (const l of L) { von.push([n, l.length]); n += l.length; }
  const I = new Uint16Array(n); L.forEach((l, i) => I.set(l, von[i][0])); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(...von[0]); const D = MO.leicht ? [6, 10] : [9, 15];
  m.onBeforeRender = (r, s, cam) => { const d = auge.setFromMatrixPosition(cam.matrixWorld).distanceTo(ort.setFromMatrixPosition(m.matrixWorld)), k = Math.min(von.length - 1, d > D[1] ? 2 : d > D[0] ? 1 : 0); g.setDrawRange(...von[k]); };
}

export function macheTueren(liste, lichtFuer, group) {
  const T = liste.map((d) => {
    const root = new THREE.Group(); root.position.set(d.x, d.y, d.z); root.rotation.y = d.ry; root.name = 'tuer_' + d.id; group.add(root);
    const e = lib['SB_' + d.art], fluegel = [];
    for (const s of d.art === 'Fluegel' ? [-1, 1] : [-1]) {
      const g = new THREE.Group(); g.position.x = s * d.halb * (d.art === 'Blatt' ? 0.992 : 0.995); if (s > 0) g.scale.x = -1; root.add(g); g.updateWorldMatrix(true, false);
      for (const p of e?.parts || []) { const geo = p.geo.clone(), mat = raumstoff(p.mat); if (istRaumstoff(mat)) { const [lampen, raum] = lichtFuer(d); belichte(geo, lampen, raum, null, g.matrixWorld); } geo.userData = {}; const m = new THREE.Mesh(geo, mat); mitStufen(m, p.geo.userData.fern); g.add(m); }
      fluegel.push({ g, s });
    }
    const rune = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: d.farbe || 0x8ad0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); rune.position.set(0, d.art === 'Fluegel' ? 1.55 : 1.6, 0.09); rune.scale.setScalar(0.9); root.add(rune);
    return { ...d, root, fluegel, rune, offen: 0, t: 0, ziel: 0, glanz: 0, halt: 0, riegel: false };
  });
  const lok = new THREE.Vector3();
  return {
    liste: T,
    // Tür von Hand anstoßen (Zeiger und Abzug): bleibt ein paar Sekunden offen, auch wenn niemand davorsteht
    stosse(id) { const t = T.find(q => q.id === id); if (t) t.halt = 6; return t; },
    setze(id, k) { const t = T.find(q => q.id === id); if (t) { t.t = t.offen = t.ziel = k; this.lege(t); } },
    lege(t) { const w = (t.ziel ? schwung(t.t) : weich(t.t)) * (t.art === 'Fluegel' ? 1.62 : 1.92); t.offen = t.t; for (const f of t.fluegel) f.g.rotation.y = -f.s * w; },
    // leute: Fußpunkte aller Spieler [{ x, y, z }]
    update(dt, leute, ton) {
      for (const t of T) {
        let nah = 1e9; for (const p of leute) { if (Math.abs(p.y - t.y) > 2.2) continue; lok.set(p.x - t.x, 0, p.z - t.z); const c = Math.cos(t.ry), s = Math.sin(t.ry), u = c * lok.x - s * lok.z, v = s * lok.x + c * lok.z, z = v < -t.tief ? v + t.tief : v > 0 ? v : 0; nah = Math.min(nah, Math.hypot(Math.max(0, Math.abs(u) - 0.5) * 1.15, z)); }
        t.halt = Math.max(0, t.halt - dt); const war = t.ziel; t.ziel = nah < (war ? 2.7 : 1.95) || t.halt > 0 ? 1 : 0;
        if (t.ziel !== war) { if (t.ziel) { t.t = Math.min(t.t, 0.999); ton?.('tuerAuf', t); } }
        const vor = t.t; t.t = Math.max(0, Math.min(1, t.t + (t.ziel ? dt / AUF : -dt / ZU))); if (t.t !== vor) this.lege(t); if (vor > 0 && t.t === 0) ton?.('tuerZu', t);
        const g = t.ziel && t.t < 1 ? 1 : nah < 3.2 ? 0.35 : 0; t.glanz += (g - t.glanz) * Math.min(1, dt * 6); t.rune.material.opacity = t.glanz * 0.55 * (1 - t.t); t.rune.visible = t.rune.material.opacity > 0.01;
      }
    },
  };
}
