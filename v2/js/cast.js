// Zauber wirken (Seite des Spielers): Kosten, Abklingzeiten, Vorhersage der Geschosse, gehaltene Zauber,
// Teleport, Meldung an die Simulation.
import * as THREE from 'three';
import { SPELLS, spellStats, boltVels } from './spells.js';
import { upOf } from './progress.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const SOUND = { feuer: 'missile', eis: 'frost', sturm: 'lightning', natur: 'heal', schatten: 'missile', arkan: 'missile' };

export class Caster {
  // ctx: { G, LP, me, rig, fx } – G.sim, G.view, G.layout und G.cds werden zur Laufzeit gelesen
  constructor(ctx) { this.c = ctx; this.ch = null; this.fastT = 0; this.leben = []; this.zeit = 0; this.merkT = 0; }

  // Grund, warum ein Zauber gerade nicht geht (oder null)
  blocked(entry) {
    const { G, LP } = this.c, cd = G.cds[entry.key] || 0;
    if (cd > 0.05) return `${SPELLS[entry.id].name} lädt noch ${cd.toFixed(1)} s`;
    if (LP.mana < SPELLS[entry.id].mana) return 'Zu wenig Mana';
    return null;
  }

  // Zielpunkt für den Schattenschritt: so weit wie möglich in Zielrichtung, ohne durch Wände zu gehen
  stepTarget(range, dir) {
    const { G, rig } = this.c, L = G.layout, h = rig.headPos();
    let dx = dir.x, dz = dir.z, l = Math.hypot(dx, dz);
    if (l < 0.25) { const f = rig.headForward(1).sub(h); dx = f.x; dz = f.z; l = Math.hypot(dx, dz) || 1; }
    dx /= l; dz /= l;
    let best = 0;
    for (let s = 0.5; s <= range + 0.01; s += 0.5) {
      const x = h.x + dx * s, z = h.z + dz * s;
      if (L.col.pointHit(x, z, 0.35) || L.col.blocked(h.x, h.z, x, z, 0.3) || Math.hypot(x, z) > (L.R || 112) - 1.5) break;
      best = s;
    }
    if (best < 1.5) return null;
    const p = { x: h.x + dx * best, z: h.z + dz * best }; L.col.resolve(p, 0.3);
    return p;
  }

  // Wirkt den Zauber. Gibt true zurück, wenn er ausgelöst wurde.
  cast(entry, origin, dir) {
    const { G, LP, me, rig, fx } = this.c;
    const why = this.blocked(entry); if (why) { G.floatText(why, '#ffb060'); sfx('locked'); return false; }
    const up = upOf(entry.id), S = spellStats(entry.id, entry.rarity, up);
    let to = null;
    if (S.kind === 'teleport' || S.schritt) { to = this.stepTarget(S.range, dir); if (!to) { G.floatText('Kein Platz zum Springen', '#ffb060'); sfx('locked'); return false; } }
    LP.mana -= S.mana; LP.manaPause = 1.0; G.cds[entry.key] = S.cd;
    this.ch = null;
    const cid = `${me.id}-${++LP.castN}`;
    if (S.kind === 'bolt') boltVels(S, dir.x, dir.y, dir.z).forEach(([vx, vy, vz], i) => G.view.predict(cid + '_' + i, S.proj, origin, V(vx, vy, vz)));
    if (!G.view.runeFX.stab(entry.id, origin, dir)) fx.emit(origin, 16, S.color, { speed: 1.6, life: 0.35 });
    sfx(S.mythisch ? 'mythos' : S.kind === 'teleport' ? 'portal' : S.el === 'feuer' && (S.radius || S.kind === 'channel' || S.kind === 'cone') ? 'fireball' : SOUND[S.el]);
    rig.pulse('right', 0.8, 90);
    let o = origin;
    const h = rig.headPos();
    if (S.kind === 'nova' || S.self || to) o = V(h.x, G.layout.heightAt(h.x, h.z) + 1, h.z);
    const msg = { s: entry.id, r: entry.rarity, u: up[1], o: [r2(o.x), r2(o.y), r2(o.z)], d: [r3(dir.x), r3(dir.y), r3(dir.z)], cid };
    if (to) {
      // Der Spieler versetzt sich selbst; die Simulation erfährt Start und Ziel
      msg.to = [r2(to.x), r2(to.z)];
      rig.dolly.position.x += to.x - h.x; rig.dolly.position.z += to.z - h.z; rig.dolly.updateMatrixWorld(true);
      rig.pulse('left', 0.8, 90);
    }
    if (S.kind === 'channel') { msg.ch = 0; this.ch = { entry, S, cid, t: 0, next: S.iv, n: 1 }; }
    if (S.fast) this.fastT = S.dur;
    if (S.sekunden) this.zurueck(S, entry);
    G.sim.onCast(me.id, 0, msg);
    return true;
  }

  // Zeitumkehr: höchstes Leben der letzten Sekunden zurückholen, andere Zauber laden schneller, legendär ein Schutz vor dem nächsten Tod
  zurueck(S, entry) {
    const { G, LP, rig } = this.c, cds = G.cds;
    if (LP.hp != null) { let best = LP.hp; for (const [t, hp] of this.leben) if (this.zeit - t <= S.sekunden) best = Math.max(best, hp); const g = Math.round(Math.min(LP.maxHp, best) - LP.hp); if (g > 0) { LP.hp += g; G.floatText(`+${g} Leben`, '#7dff9a'); } }
    for (const k in cds) if (k !== entry.key && cds[k] > 0) cds[k] = Math.max(0, cds[k] - S.laden);
    if (S.rettung) LP.rettung = S.rettung; rig.pulse('left', 0.9, 160);
  }
  // Rettung vor einem tödlichen Treffer (main.js fragt, bevor jemand fällt)
  rette() { const { LP } = this.c; if (!(LP.rettung > 0)) return false; LP.rettung = 0; LP.hp = Math.round(LP.maxHp * 0.5); LP.invuln = 2; this.leben = []; return true; }

  // Jedes Bild: Abklingzeiten und gehaltene Zauber (Drachenatem, Arkaner Strahl)
  update(dt) {
    const { G, LP, me, rig } = this.c, cds = G.cds;
    const rate = this.fastT > 0 ? 2 : 1; if (this.fastT > 0) this.fastT -= dt;
    for (const k in cds) if (cds[k] > 0) cds[k] -= dt * rate;
    this.zeit += dt; if (LP.rettung > 0) LP.rettung -= dt; if (LP.hp != null && (this.merkT -= dt) <= 0) { this.merkT = 0.2; if (!LP.alive) this.leben = []; else { this.leben.push([this.zeit, LP.hp]); if (this.leben.length > 60) this.leben.shift(); } }
    const ch = this.ch; if (!ch) return;
    ch.t += dt;
    if (!LP.alive || !G.sim || ch.t >= ch.S.dur - 0.01) { this.ch = null; return; }
    LP.manaPause = Math.max(LP.manaPause, 0.6);
    ch.next -= dt;
    if (ch.next <= 0) {
      ch.next += ch.S.iv;
      const o = rig.tip, d = rig.aimDir;
      G.sim.onCast(me.id, 0, { s: ch.entry.id, r: ch.entry.rarity, u: upOf(ch.entry.id)[1], o: [r2(o.x), r2(o.y), r2(o.z)], d: [r3(d.x), r3(d.y), r3(d.z)], cid: ch.cid, ch: ch.n++ });
      rig.pulse('right', 0.35, 50);
    }
  }

  // Ereignisse aus der Simulation, die das Zaubern betreffen. true = verarbeitet.
  handle(ev) {
    if (ev.t === 'mana') { const { LP, G } = this.c; LP.mana = Math.min(LP.maxMana, LP.mana + ev.a); if (!ev.still) G.floatText(`+${ev.a} Mana`, '#6aaaff'); return true; }
    if (ev.t === 'opfer') { const { LP, G } = this.c; if (LP.hp != null) { const a = Math.min(ev.a, Math.max(0, Math.round(LP.hp) - 1)); LP.hp -= a; G.floatText(`−${a} Leben`, '#ff6a6a'); } return true; }   // Blutpakt: kostet Leben, tötet aber nie
    if (ev.t === 'laden') { const { G } = this.c; for (const e of G.equipped?.() || []) if (e?.id === ev.s && G.cds[e.key] > 0.3) { G.cds[e.key] = 0.3; G.floatText('Sofort wieder bereit!', '#9fe8ff'); } return true; }   // Sturmschritt, legendär
    return false;
  }

  channeling() { return !!this.ch; }
  // Neuer Run
  reset() { this.c.G.cds = {}; this.ch = null; this.fastT = 0; this.leben = []; this.c.LP.rettung = 0; }
}
