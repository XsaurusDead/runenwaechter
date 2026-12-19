import * as THREE from 'three';
import { Projectile } from './entities.js';
import { sfx } from './audio.js';

// gesture: Name der Geste aus gestures.js ("tippen" = nur kurz Abzug drücken)
export const SPELLS = [
  { id: 'pfeil', name: 'Arkaner Pfeil', gesture: 'tippen', gestureName: 'Kurz tippen', level: 1, mana: 4, color: 0xc08aff, desc: 'Schneller, zielsuchender Schuss' },
  { id: 'feuer', name: 'Feuerball', gesture: 'kreis', gestureName: 'Kreis', level: 1, mana: 15, color: 0xff7a20, desc: 'Explodiert und trifft Gruppen' },
  { id: 'blitz', name: 'Kettenblitz', gesture: 'zickzack', gestureName: 'Zickzack', level: 2, mana: 22, color: 0x7ad8ff, desc: 'Springt auf 3 Gegner über' },
  { id: 'frost', name: 'Frostwelle', gesture: 'v', gestureName: 'V', level: 3, mana: 20, color: 0xa8f0ff, desc: 'Kegel aus Eis, verlangsamt' },
  { id: 'heil', name: 'Heilung', gesture: 'dreieck', gestureName: 'Dreieck', level: 4, mana: 35, color: 0x6aff8a, desc: 'Stellt Leben wieder her' },
  { id: 'meteor', name: 'Meteor', gesture: 'quadrat', gestureName: 'Quadrat', level: 6, mana: 45, color: 0xff4a1a, desc: 'Riesige Explosion am Zielort' },
];
export const SPELL_BY_GESTURE = Object.fromEntries(SPELLS.map(s => [s.gesture, s]));

const V = () => new THREE.Vector3();

export function castSpell(G, spell, origin, dir) {
  const power = G.spellPower();
  switch (spell.id) {
    case 'pfeil': {
      G.projectiles.push(new Projectile(G, { kind: 'missile', pos: origin, vel: dir.clone().multiplyScalar(22), owner: 'player', damage: 12 * power, radius: 0.12, color: spell.color, homing: 5, life: 2.5, size: 0.1 }));
      G.fx.emit(origin, 10, spell.color, { speed: 1.5, life: 0.3 });
      sfx('missile');
      break;
    }
    case 'feuer': {
      G.projectiles.push(new Projectile(G, {
        kind: 'fireball', pos: origin, vel: dir.clone().multiplyScalar(15), owner: 'player', damage: 35 * power, radius: 0.2, color: 0xff7a20, homing: 2, life: 3, size: 0.2,
        onHit: (G, p, enemy) => G.explode(p, 2.4, 20 * power, 0xff7a20, enemy, 35 * power),
      }));
      G.fx.emit(origin, 25, 0xffa040, { speed: 2, life: 0.4 });
      sfx('fireball');
      break;
    }
    case 'blitz': {
      const first = G.findTarget(origin, dir, 0.5, 32);
      let from = origin.clone();
      if (!first) {
        G.beams.bolt(from, origin.clone().addScaledVector(dir, 14), spell.color, 0.03, 0.25, 10, 0.6);
      } else {
        const hit = [first];
        let dmg = 32 * power;
        let cur = first;
        while (hit.length < 3) {
          let best = null, bd = 7;
          for (const e of G.enemies) {
            if (e.dead || hit.includes(e)) continue;
            const d = e.root.position.distanceTo(cur.root.position);
            if (d < bd) { bd = d; best = e; }
          }
          if (!best) break;
          hit.push(best); cur = best;
        }
        for (const e of hit) {
          const to = e.center(V());
          G.beams.bolt(from, to, spell.color, 0.035, 0.3, 9, 0.4);
          G.fx.emit(to, 25, spell.color, { speed: 3, life: 0.4 });
          e.hurt(dmg, G, { color: '#9fe6ff', silent: true });
          from = to; dmg *= 0.75;
        }
      }
      G.flashLight(origin, 0x9ad8ff, 0.15);
      sfx('lightning');
      break;
    }
    case 'frost': {
      const cosMax = Math.cos(THREE.MathUtils.degToRad(38));
      for (const e of G.enemies) {
        if (e.dead) continue;
        const to = e.center(V()).sub(origin);
        const d = to.length();
        if (d < 9.5 && to.normalize().dot(dir) > cosMax) e.hurt(22 * power, G, { color: '#c8f6ff', slow: 3.5, silent: true });
      }
      for (const p of G.projectiles) {
        if (p.owner !== 'enemy' || p.dead) continue;
        const to = p.pos.clone().sub(origin);
        if (to.length() < 9.5 && to.normalize().dot(dir) > cosMax) p.destroy(G, true);
      }
      for (let i = 0; i < 6; i++) G.fx.emit(origin.clone().addScaledVector(dir, 0.3 + i * 0.3), 25, i % 2 ? 0xffffff : spell.color, { speed: 9, dir, spread: 0.45, life: 0.8, drag: 2.2 });
      sfx('frost');
      break;
    }
    case 'heil': {
      const amount = 40 * (1 + 0.05 * (G.player.level - 1));
      G.healPlayer(amount);
      const head = G.playerHead;
      for (let i = 0; i < 4; i++) G.fx.emit(V().set(head.x, 0.3 + i * 0.4, head.z), 30, spell.color, { speed: 1.2, life: 1.2, gravity: -1.5, jitter: 1.0 });
      sfx('heal');
      break;
    }
    case 'meteor': {
      let target = null;
      const e = G.findTarget(origin, dir, 0.35, 35);
      if (e) target = e.root.position.clone();
      else if (dir.y < -0.03) { const t = Math.min(25, -origin.y / dir.y); target = origin.clone().addScaledVector(dir, t); }
      else target = origin.clone().add(V().set(dir.x, 0, dir.z).normalize().multiplyScalar(12));
      target.y = 0;
      const r2 = Math.hypot(target.x, target.z);
      if (r2 > G.arenaR) target.multiplyScalar(G.arenaR / r2);
      G.meteor(target, 95 * power, 3.8);
      sfx('meteorCall');
      break;
    }
  }
}
