// Ein Flugbesen als Fund: schwebt schräg über dem Boden, dreht sich langsam und steht in einer Lichtsäule in der Farbe seiner Seltenheit.
import * as THREE from 'three';
import { Fundstueck, Beutestueck } from './beute.js';
import { macheBesen } from './besenbild.js';
import { BESEN } from './besen.js';

export class Besenstueck extends THREE.Group {
  constructor(nr, schein) {
    super(); const b = BESEN[nr] || BESEN[0]; this.kind = 'besen'; this.nr = b.nr; this.t = 0; this.dreh = new THREE.Group(); this.add(this.dreh); const B = this.besen = macheBesen(b.rang, 0); B.root.rotation.set(0.5, 0, 0); this.dreh.add(B.root);
    this.stueck = { update: (dt) => B.update(dt, performance.now() / 1000, { v: 0.12 }), dispose: () => B.dispose() };
    this.strahl = new Fundstueck('Strahl', { farbe: b.farbe, eigen: true }); this.strahl.position.y = -0.5; this.breit = 2.6 + nr * 0.35; this.hoch = 3 + nr * 3; this.strahl.scale.set(this.breit, this.hoch, this.breit); this.add(this.strahl);
    if (schein) { schein.scale.setScalar(1.6 + nr * 0.15); schein.material.opacity = 0.28; this.dreh.add(schein); }
  }
  update(dt, auge) {
    this.t += dt; const auf = Math.min(1, this.t / 0.8), w = auge ? THREE.MathUtils.smoothstep(Math.hypot(auge.x - this.position.x, auge.z - this.position.z), 0.5, 2.2) : 1; this.dreh.scale.setScalar(Math.max(0.01, auf < 1 ? 1 + 2.7 * (auf - 1) ** 3 + 1.7 * (auf - 1) ** 2 : 1) * 0.85);
    this.dreh.rotation.y += dt * (0.8 + (1 - auf) * 14); this.dreh.position.y = 0.75 + 0.10 * Math.sin(this.t * 1.6) + Math.sin(auf * Math.PI) * 0.6; if (!auge || this.position.distanceToSquared(auge) < 2500) this.besen.update(dt, this.zeit ?? performance.now() / 1000, { v: 0.12 });
    this.strahl.visible = w > 0.03; this.strahl.scale.x = this.strahl.scale.z = this.breit * w; this.strahl.update(dt);
  }
}
Besenstueck.prototype.fliege = Beutestueck.prototype.fliege; Besenstueck.prototype.dispose = Beutestueck.prototype.dispose;
