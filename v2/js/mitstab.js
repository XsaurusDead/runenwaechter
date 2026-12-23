// Zauberstab eines Mitspielers: sein echter Stab mit Anhänger liegt in der Hand seiner Figur, zeigt genau dorthin, wohin er zeigt, und lebt wie der eigene
// (Ruhe, Zeichnen, Aufladen, Stoß). Beim Zeichnen zieht die Spitze seine Leuchtspur, beim Einrasten wird sie zum Siegel, beim Wirken fliegt es los.
// Der Zustand kommt mit den Lagen aus dem Netz; er wird erst gezeigt, wenn auch die Hand so weit ist (Folge), sonst risse die Spur ab, bevor die Hand ankommt.
import * as THREE from 'three';
import { Zauberstab, Anhaenger, SPITZE } from './staebe.js';
import { Leuchtspur } from './spur.js';
import { WANDS, CHARMS, TRAILS } from './progress.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = V(), U = V(), R = V(), P = V(), L = V(), M = new THREE.Matrix4(), HOCH = V(0, 1, 0);
export const GROSS = 1.75;   // die Figuren haben kräftige Hände: der Stab wächst mit
const von = (liste, id) => liste.find(x => x.id === id);

export class Mitstab {
  constructor(szene, leicht) { this.szene = szene; this.leicht = leicht; this.g = new THREE.Group(); this.g.name = 'mitstab'; this.g.visible = false; this.g.scale.setScalar(GROSS); this.bahn = new THREE.Group(); szene.add(this.g, this.bahn); this.stab = null; this.anh = null; this.id = this.anhId = null; this.st = 0; this.farbe = 0xffffff; this.folge = []; this.spitzeW = V(); this.letzt = V(); this.schein = 0; }
  get fertig() { return !!this.stab && (this.stab.fertig || !!this.stab.alt); }
  // look: { stab, anh, spur } – Kennungen aus der Lobby, Unbekanntes wird zum Lehrlingsstab
  setze(look, alteFigur = null) {
    const w = von(WANDS, look?.stab) || WANDS[0], c = von(CHARMS, look?.anh) || null; this.spurId = von(TRAILS, look?.spur)?.id || 'standard';
    if (this.id !== w.id) { this.id = w.id; this.stab?.dispose(); this.stab = new Zauberstab(w.model, w.glow, { funken: this.szene, kit: w.kit }); this.g.add(this.stab); }
    if (this.anhId !== (c?.id ?? null)) { this.anhId = c?.id ?? null; this.anh?.dispose(); this.anh = null; if (c) { this.anh = new Anhaenger(c, { alt: alteFigur?.(c) || null }); this.anh.position.set(0, -0.013, 0.062); this.g.add(this.anh); } }
  }
  // Neuer Zustand aus dem Netz: t = Uhr des Absenders, st = 0 Ruhe, 1 Zeichnen, 2 eingerastet
  dazu(t, st, farbe, wuerfe) { const z = this.folge.at(-1) || this.jetzt; if (z && z.st === st && z.farbe === farbe && z.wuerfe === wuerfe) return; if (z && t < z.t) this.folge.length = 0; this.folge.push({ t, st, farbe, wuerfe }); if (this.folge.length > 30) this.folge.shift(); }
  leere() { this.folge.length = 0; this.jetzt = null; this.st = 0; this.g.visible = false; this.bahnSpur?.aus(); }
  // zeit: Abspielzeit des Verlaufs. Gibt true zurück, wenn gerade ein Zauber losging
  schalte(zeit, yaw) {
    let wurf = false; while (this.folge.length && this.folge[0].t <= zeit) {
      const n = this.folge.shift(), a = this.jetzt, los = a && n.wuerfe !== a.wuerfe; this.jetzt = n; if (n.farbe) this.farbe = n.farbe;
      if (los) { wurf = true; this.stab?.wirken(this.farbe); this.bahnSpur?.wirke(this.farbe); } else if (n.st === 0 && this.st) this.bahnSpur?.verpuffe();
      if (n.st === 1 && this.st !== 1 && !los) this.beginn(yaw); if (n.st === 2 && this.st !== 2) this.bahnSpur?.raste(this.farbe); this.st = n.st;
    }
    return wurf;
  }
  beginn(yaw) {
    this.bahnSpur ||= new Leuchtspur({ max: this.leicht ? 260 : 420, schritt: this.leicht ? 0.016 : 0.010, flug: () => this.stab?.flug }).an(this.bahn);
    this.bahnSpur.beginne(this.spurId, this.bahn, R.set(-Math.cos(yaw), 0, Math.sin(yaw)), HOCH, HOCH); this.bahnSpur.u.uMass.value = 1.7; this.letzt.set(1e9, 0, 0);
  }
  // Nach der Haltung der Figur aufrufen. arme: Gelenkrechnung der Figur, oben: Oberseite des Stabs in der Welt, ort: Standpunkt der Figur, fern: Abstand zum Betrachter
  update(dt, t, arme, oben, ort, fern) {
    const s = this.stab, zu = !this.fertig || !arme?.gut; this.g.visible = !zu; if (arme?.K?.Staff) arme.K.Staff.scale.setScalar(zu ? 1 : 1e-4);   // der gemalte Stab der Figur macht dem echten Platz
    this.bahn.position.copy(ort); if (zu) return;
    arme.griff(-1, this.g.position); arme.stabAchse(D); if (oben) U.copy(oben); else U.copy(HOCH); if (Math.abs(U.dot(D)) > 0.985) U.set(0.3, 0.2, 1).normalize();
    R.crossVectors(U, L.copy(D).negate()).normalize(); U.crossVectors(L, R); this.g.quaternion.setFromRotationMatrix(M.makeBasis(R, U, L)); this.g.updateMatrixWorld(true);
    if (s.flug) s.flug.netz.visible = fern < 16; s.update(dt, t, this.st, this.st === 2 ? this.farbe : null); if (fern < 12) this.anh?.update(dt, s.l, s.misch, s.stoss); this.spitze(this.spitzeW);
    const b = this.bahnSpur; if (!b?.aktiv) return; this.bahn.updateMatrixWorld(true);
    if (b.zustand === 'zeichnen') { P.copy(this.spitzeW).sub(this.bahn.position); if (this.letzt.distanceTo(P) > 0.008) { b.punkt(P); this.letzt.copy(P); } else b.kopf(P); }
    b.update(dt, t, this.spitzeW, D);
  }
  spitze(out) { return this.g.localToWorld(out.copy(SPITZE)); }
  dispose() { this.stab?.dispose(); this.anh?.dispose(); this.bahnSpur?.dispose(); this.szene.remove(this.g, this.bahn); }
}
