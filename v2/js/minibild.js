// Minibild: Bilder zu den Angriffen der Minibosse, die es sonst nirgends gibt (Regeln in minimuster.js). Alles Übrige zeichnen bosswerk.js und bossbild.js.
import { neueBilder } from './bosswerk.js';
import { TH, BILD, V, UP, weich } from './zauberwerk.js';
import { zw, LIEGT } from './bossbild.js';
const TAU = Math.PI * 2, S = Math.sin, C = Math.cos;

neueBilder({
  // Klingenwacht: Glutkreise liegen um den Ritter, sechs brennende Klingen kreisen aufrecht um ihn, solange er pariert
  wacht(B, ev, s, v) {
    const { l, d } = ev, w = zw(B), sd = Math.random() * 9; B.ton('meteorCall', v?.root?.position.x, v?.root?.position.z, 30);
    B.lauf(d + l, (dt, t) => {
      if (!v?.root) return; const p = v.root.position, y = B.y(p.x, p.z), k = weich(0, d, t) * weich(0, 0.35, d + l - t), puls = 0.75 + 0.25 * S(t * 11);
      w.kreis(V(p.x, y + 0.08, p.z), LIEGT, 2.5 * k, TH.schmiede, 1, 0.9 * puls, TH.auge, t * 1.4); w.ring(p.x, p.z, 2.45 * k, 0.55, 0.5, TH.feuer, 0, 0.7 * k, 'vorhang', sd);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 2.6, x = p.x + S(a) * 2.0 * k, z = p.z + C(a) * 2.0 * k, h = y + 0.5 + 0.12 * S(t * 4 + i); w.huelle('flamme', V(x, h, z), a, V(0.17, 1.9 * k, 0.17), TH.schmiede, { k: 0.25, kraft: 1.1 * puls, sd: sd + i }); w.glanz(V(x, h + 1.0, z), 0.75 * k, TH.feuer, 0.5 * puls, 0); }
      w.glanz(V(p.x, y + v.def.hc * 1.0, p.z), 3.2 * k, TH.schmiede, 0.35 * puls, 1, t * 0.6); if (Math.random() < dt * 40) w.funk(V(p.x + S(t * 9) * 2, y + 0.3, p.z + C(t * 9) * 2), 1, { th: TH.feuer, art: BILD.glut, v: 2, dir: UP, kegel: 0.5, leben: 0.9, gr: 0.08, g: -1 });
    }, { id: ev.id });
  },
});
