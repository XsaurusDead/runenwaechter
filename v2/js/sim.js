// Host-Simulation der Ebene: Gegner, Geschosse, Zonen, Beute, Truhen, Boss, Tor.
// Kennt keine Grafik. Meldet alles über Ereignisse (io.emit / io.sendTo) und Schnappschüsse.
import { spellStats, rollRarity, FINDABLE, SPELLS } from './spells.js';

export const ENEMIES = {
  wolf: { name: 'Wolf', hp: 60, speed: 4.4, walk: 1.3, radius: 0.55, hc: 0.7, dmg: 12, ai: 'lunge', aggro: 19, range: 1.7, windup: 0.45 },
  spider: { name: 'Riesenspinne', hp: 46, speed: 3.1, walk: 1.0, radius: 0.6, hc: 0.45, dmg: 9, ai: 'pounce', aggro: 14, range: 1.4, windup: 0.45 },
  wasp: { name: 'Riesenwespe', hp: 24, speed: 4.6, walk: 2, radius: 0.4, hc: 0, dmg: 7, ai: 'flyer', aggro: 17, fly: 2.4, windup: 0.4 },
  snake: { name: 'Giftnatter', hp: 34, speed: 2.0, walk: 0.8, radius: 0.4, hc: 0.3, dmg: 9, ai: 'ranged', aggro: 14, range: 10, windup: 0.75 },
  rat: { name: 'Kellerratte', hp: 16, speed: 4.0, walk: 1.2, radius: 0.3, hc: 0.2, dmg: 5, ai: 'chaser', aggro: 11, range: 0.95, windup: 0.3 },
  orc: { name: 'Grumak der Schlüsselträger', hp: 950, speed: 3.0, walk: 1.2, radius: 1.0, hc: 1.7, dmg: 22, ai: 'boss', aggro: 22, boss: true },
  deer: { name: 'Reh', hp: 25, speed: 6, walk: 0.9, radius: 0.5, hc: 0.9, ai: 'critter' },
  stag: { name: 'Hirsch', hp: 40, speed: 6, walk: 0.9, radius: 0.6, hc: 1.1, ai: 'critter' },
  fox: { name: 'Fuchs', hp: 15, speed: 6.5, walk: 1.2, radius: 0.35, hc: 0.4, ai: 'critter' },
  frog: { name: 'Frosch', hp: 6, speed: 2.5, walk: 0.5, radius: 0.25, hc: 0.15, ai: 'critter' },
};
export const ENEMY_KEYS = Object.keys(ENEMIES);
export const PROJ = { glut: { r: 0.12 }, eis: { r: 0.1 }, feuerball: { r: 0.22 }, funke: { r: 0.14, g: 9.8 }, lanze: { r: 0.14 }, schatten: { r: 0.13 }, arkan: { r: 0.1 }, gift: { r: 0.2, g: 9.8, enemy: true }, fels: { r: 0.45, g: 9.8, enemy: true } };
export const PROJ_KEYS = Object.keys(PROJ);
export const PICK_KEYS = ['trank', 'rolle', 'schluessel', 'muenzen'];
const r2 = (v) => Math.round(v * 100) / 100;
const MAX_POTIONS = 3;

export class Sim {
  constructor(io, layout, opts = {}) {
    this.io = io; this.L = layout; this.H = layout.heightAt; this.col = layout.col;
    this.nid = 1; this.time = 0;
    this.enemies = []; this.projectiles = []; this.zones = []; this.pickups = []; this.timers = []; this.dmg = [];
    this.camps = {}; this.chests = {}; this.buffs = {}; this.offer = {};
    this.kills = 0; this.coins = 0; this.hasKey = false; this.gateOpen = false; this.done = false; this.over = false; this.overT = 0;
    this.boss = null; this.bossState = 'sleep'; this.roamT = 70;
    this.rng = opts.rng || Math.random;
  }

  start() {
    const L = this.L;
    for (const c of L.critters) this.spawn(c.k, c.x, c.z, { home: { x: c.x, z: c.z } });
    this.spawnPickup('rolle', L.altar.x, 1.25, L.altar.z, { s: this.pickSpell(), q: Math.max(1, rollRarity(this.rng)), still: true });
    this.io.emit({ t: 'ann', l: [L.name, { t: 'Finde den Schlüssel zum Dungeon-Tor', c: '#ffe2a0' }, { t: 'Ein Ork bewacht ihn im Lager im Nordosten (Rauchsäule)', c: '#d8cce8' }], d: 7 });
  }

  later(t, fn) { this.timers.push({ t, fn }); }
  players() { return this.io.players().filter(p => p.inGame); }
  alive() { return this.players().filter(p => p.alive); }
  nearest(x, z, maxD = 1e9) { let b = null, bd = maxD; for (const p of this.alive()) { const d = Math.hypot(p.head.x - x, p.head.z - z); if (d < bd) { bd = d; b = p; } } return b; }
  pickSpell() { return FINDABLE[Math.floor(this.rng() * FINDABLE.length)]; }

  // ------------------------------------------------------------ Gegner
  spawn(key, x, z, o = {}) {
    const def = ENEMIES[key];
    const p = { x, z }; if (!def.fly) this.col.resolve(p, def.radius);
    const e = {
      id: this.nid++, key, ki: ENEMY_KEYS.indexOf(key), def, x: p.x, z: p.z, y: 0, fly: def.fly || 0, rot: this.rng() * 6.28,
      hp: def.hp, maxHp: def.hp, st: 8, stT: 0, windT: 1, wind: 0, cool: 0.5 + this.rng(), slowT: 0, stunT: 0, kx: 0, kz: 0,
      home: o.home || { x: p.x, z: p.z }, wanderT: this.rng() * 4, wx: p.x, wz: p.z, target: null, tgtT: 0, camp: o.camp || null, mv: 0, run: 0, ang: this.rng() * 6.28, hitOnce: new Set(),
    };
    Object.assign(e, o.set || {});
    e.y = this.H(e.x, e.z) + e.fly;
    this.enemies.push(e);
    return e;
  }

  hurtPlayer(p, amount, src, o = {}) {
    if (!p || !p.alive) return false;
    const b = this.buffs[p.id] || {};
    if (o.melee && b.schild > this.time) amount *= 0.5;
    if (b.stein > this.time) amount *= 0.5;
    this.io.sendTo(p.id, { t: 'hurt', a: Math.round(amount), src, slow: o.slow || 0 });
    return true;
  }

  damage(e, amount, by, color = 0, o = {}) {
    if (e.st === 5) return;
    amount = Math.max(1, Math.round(amount));
    e.hp -= amount;
    if (o.slow) e.slowT = Math.max(e.slowT, o.slow);
    if (o.stun && !e.def.boss) e.stunT = Math.max(e.stunT, o.stun);
    if (o.stun && e.def.boss) e.slowT = Math.max(e.slowT, o.stun);
    this.dmg.push([e.id, amount, color]);
    if (e.def.ai === 'critter') { e.st = 9; e.stT = 6; }
    else if (e.st === 8 || e.st === 9) this.aggro(e, by ? this.io.players().find(p => p.id === by) : null);
    if (e.hp <= 0) this.kill(e, by, o.el);
  }

  aggro(e, target, cascade = true) {
    if (e.def.ai === 'critter' || e.st === 5) return;
    e.st = 1; e.target = target || this.nearest(e.x, e.z); e.tgtT = 2;
    if (e.def.boss && this.bossState !== 'fight') { this.bossState = 'fight'; this.io.emit({ t: 'boss', st: 'fight', id: e.id }); this.io.emit({ t: 'ann', l: [e.def.name, { t: 'stellt sich euch in den Weg!', c: '#ff9a7a' }], d: 3.5 }); }
    // Rudel alarmieren
    if (cascade) for (const o of this.enemies) if (o !== e && (o.st === 8 || o.st === 9) && o.def.ai !== 'critter' && Math.hypot(o.x - e.x, o.z - e.z) < 15) this.aggro(o, e.target, false);
  }

  kill(e, by, el) {
    e.st = 5; e.stT = 2.2;
    if (e.def.ai !== 'critter') { this.kills++; this.io.emit({ t: 'kill', id: e.id, by, el: el || '' }); if (by) this.io.sendTo(by, { t: 'kh', el: el || '', boss: !!e.def.boss }); }
    else this.io.emit({ t: 'kill', id: e.id });
    const y = e.y + e.def.hc;
    if (e.def.boss) {
      this.bossState = 'dead';
      this.spawnPickup('schluessel', e.x, y, e.z, {});
      this.spawnPickup('trank', e.x, y, e.z, {}); this.spawnPickup('trank', e.x, y, e.z, {});
      this.io.emit({ t: 'boss', st: 'dead', id: e.id });
      this.io.emit({ t: 'ann', l: [`${e.def.name} ist besiegt!`, { t: 'Nimm den Schlüssel und öffne das Dungeon-Tor im Norden', c: '#ffe2a0' }], d: 6 });
      this.io.emit({ t: 'obj', k: 'unlock', id: this.L.bossChest.id });
      for (const o of this.enemies) if (o !== e && o.st !== 5 && o.camp === 'boss') this.damage(o, 9999, null);
    } else if (e.def.ai !== 'critter' && this.rng() < 0.07) this.spawnPickup('trank', e.x, y, e.z, {});
  }

  // ------------------------------------------------------------ Geschosse
  shoot(kind, x, y, z, vx, vy, vz, o = {}) {
    const def = PROJ[kind];
    const p = { id: this.nid++, kind, ki: PROJ_KEYS.indexOf(kind), def, x, y, z, vx, vy, vz, g: def.g || 0, life: o.life ?? 4, dmg: o.dmg ?? 10, owner: o.owner ?? null, slot: o.slot ?? -1, cid: o.cid || 0, hit: new Set(), ...o };
    this.projectiles.push(p);
    return p;
  }

  findTarget(x, y, z, dx, dy, dz, maxAngle, maxDist) {
    let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (e.st === 5 || e.def.ai === 'critter') continue;
      const cx = e.x - x, cy = e.y + e.def.hc - y, cz = e.z - z, d = Math.hypot(cx, cy, cz);
      if (d > maxDist || d < 0.01) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (cx * dx + cy * dy + cz * dz) / d)));
      if (ang > maxAngle) continue;
      const s = ang + d * 0.004;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  explode(x, y, z, radius, dmg, by, c, o = {}, primary = null, primaryDmg = 0) {
    if (primary && primary.st !== 5) this.damage(primary, primaryDmg, by, c, o);
    for (const e of this.enemies) {
      if (e.st === 5 || e === primary) continue;
      const d = Math.hypot(e.x - x, e.y + e.def.hc - y, e.z - z);
      if (d < radius + e.def.radius) this.damage(e, dmg * (1 - 0.45 * d / (radius + e.def.radius)), by, c, o);
    }
    for (const p of this.projectiles) if (!p.owner && !p.dead && Math.hypot(p.x - x, p.y - y, p.z - z) < radius) p.dead = true;
    this.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: r2(y), z: r2(z), r: r2(radius), el: o.el || 'feuer' });
    this.hitChests(x, z, radius);
  }

  hitChests(x, z, r) { for (const c of [...this.L.chests, this.L.bossChest]) if (Math.hypot(c.x - x, c.z - z) < r + 0.5) this.openChest(c, null); }

  updateProjectiles(dt) {
    const players = this.alive();
    for (const p of this.projectiles) {
      if (p.dead) continue;
      p.life -= dt;
      if (p.homing && p.owner) {
        const sp = Math.hypot(p.vx, p.vy, p.vz), t = this.findTarget(p.x, p.y, p.z, p.vx / sp, p.vy / sp, p.vz / sp, 0.6, 26);
        if (t) { const wx = t.x - p.x, wy = t.y + t.def.hc - p.y, wz = t.z - p.z, wl = Math.hypot(wx, wy, wz) || 1, k = Math.min(1, p.homing * dt); p.vx += (wx / wl * sp - p.vx) * k; p.vy += (wy / wl * sp - p.vy) * k; p.vz += (wz / wl * sp - p.vz) * k; }
      }
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const gh = this.H(p.x, p.z);
      if (p.owner) {
        for (const e of this.enemies) {
          if (e.st === 5 || p.hit.has(e.id)) continue;
          const hr = e.def.radius + p.def.r + (e.def.boss ? 0.3 : 0.15), dy = p.y - (e.y + e.def.hc);
          if (Math.hypot(p.x - e.x, p.z - e.z) < hr && Math.abs(dy) < hr + (e.def.boss ? 1.4 : 0.35)) { this.projHit(p, e); if (p.dead) break; }
        }
        if (p.dead) continue;
        for (const q of this.projectiles) if (!q.owner && !q.dead && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.5) { q.dead = true; this.projHit(p, null); break; }
      } else {
        for (const pl of players) {
          if (Math.hypot(pl.head.x - p.x, pl.head.y - 0.25 - p.y, pl.head.z - p.z) < p.def.r + 0.36) {
            const b = this.buffs[pl.id] || {};
            if (b.schild > this.time) this.io.emit({ t: 'fx', k: 'block', x: r2(p.x), y: r2(p.y), z: r2(p.z) });
            else this.hurtPlayer(pl, p.dmg, p.src, { slow: p.slow });
            p.dead = true; if (p.kind === 'fels') this.io.emit({ t: 'fx', k: 'thud', x: r2(p.x), z: r2(p.z), r: 1.5 });
            break;
          }
        }
      }
      if (p.dead) continue;
      const wall = p.y - gh < 3.2 && this.col.pointHit(p.x, p.z, p.def.r);
      if (p.y < gh + 0.05 || p.life <= 0 || wall) {
        if (p.owner) this.projHit(p, null);
        else {
          p.dead = true;
          if (p.kind === 'gift' && !wall) this.addZone('gift', p.x, p.z, 1.7, 3.5, { dps: p.dmg * 0.9 });
          if (p.kind === 'fels') { for (const pl of players) if (Math.hypot(pl.head.x - p.x, pl.head.z - p.z) < 2.4) this.hurtPlayer(pl, p.dmg, p.src); this.io.emit({ t: 'fx', k: 'thud', x: r2(p.x), z: r2(p.z), r: 2.4 }); }
        }
      }
    }
    this.projectiles = this.projectiles.filter(p => !p.dead);
  }

  projHit(p, e) {
    const o = { slow: p.slow, stun: p.stun, el: p.el };
    if (p.radius) {
      this.explode(p.x, Math.max(this.H(p.x, p.z) + 0.3, p.y), p.z, p.radius, p.dmg * 0.6, p.owner, 1, o, e, p.dmg);
      if (p.split) for (let i = 0; i < p.split; i++) { const a = i / p.split * Math.PI * 2; this.shoot('funke', p.x, Math.max(this.H(p.x, p.z) + 0.6, p.y) + 0.3, p.z, Math.cos(a) * 6.5, 4.5, Math.sin(a) * 6.5, { owner: p.owner, slot: p.slot, dmg: p.dmg * 0.4, radius: 1.5, life: 1.6, el: p.el }); }
      p.dead = true; return;
    }
    if (e) {
      this.damage(e, p.dmg, p.owner, p.c || 0, o);
      if (p.leech) this.io.sendTo(p.owner, { t: 'heal', a: Math.round(p.dmg * p.leech) });
      if (p.stun) p.stun = 0;
      if (p.pierce > 0) { p.pierce--; p.hit.add(e.id); return; }
    }
    if (!e) this.hitChests(p.x, p.z, 0.3);
    p.dead = true;
  }

  // ------------------------------------------------------------ Zonen
  addZone(kind, x, z, r, dur, o = {}) {
    const zn = { id: this.nid++, kind, x, z, r, t: dur, tick: 0, ...o };
    this.zones.push(zn);
    this.io.emit({ t: 'zn', id: zn.id, k: kind, x: r2(x), z: r2(z), r, d: dur });
  }
  updateZones(dt) {
    for (const zn of this.zones) {
      zn.t -= dt; zn.tick -= dt;
      if (zn.tick > 0) continue; zn.tick = 0.5;
      for (const p of this.players()) {
        if (Math.hypot(p.head.x - zn.x, p.head.z - zn.z) > zn.r) continue;
        if (zn.kind === 'heil') { if (p.alive) this.io.sendTo(p.id, { t: 'heal', a: Math.round(zn.heal * 0.5), quiet: 1 }); else if (zn.revive) this.io.sendTo(p.id, { t: 'revive', hp: 0.4 }); }
        else if (p.alive) this.hurtPlayer(p, zn.dps * 0.5, 'Gift');
      }
    }
    this.zones = this.zones.filter(z => z.t > 0);
  }

  // ------------------------------------------------------------ Beute
  spawnPickup(kind, x, y, z, o = {}) {
    const a = o.dir != null ? o.dir + (this.rng() - 0.5) * 1.3 : this.rng() * Math.PI * 2, s = o.still ? 0 : 1.6 + this.rng() * 1.2;
    this.pickups.push({ id: this.nid++, kind, ki: PICK_KEYS.indexOf(kind), x, y: this.H(x, z) + (o.still ? y : Math.max(0.3, y - this.H(x, z))), z, vx: Math.cos(a) * s, vy: o.still ? 0 : 3.2, vz: Math.sin(a) * s, age: 0, rest: !!o.still, s: o.s || '', q: o.q || 0, v: o.v || 0 });
  }

  openChest(c, pl) {
    if (this.chests[c.id]) return;
    if (c.id === this.L.bossChest.id && this.bossState !== 'dead') { if (pl && (this.offer[pl.id + 'lock'] || 0) < this.time) { this.offer[pl.id + 'lock'] = this.time + 4; this.io.sendTo(pl.id, { t: 'hint', m: 'Die Truhe ist versiegelt. Besiege zuerst Grumak.' }); } return; }
    this.chests[c.id] = 1;
    this.io.emit({ t: 'obj', k: 'chest', id: c.id });
    const boss = c.id === this.L.bossChest.id, y = 0.9;
    const near = pl || this.nearest(c.x, c.z, 12), dir = near ? Math.atan2(near.head.z - c.z, near.head.x - c.x) : null;
    this.spawnPickup('muenzen', c.x, y, c.z, { v: boss ? 60 : 8 + Math.floor(this.rng() * 14), dir });
    if (boss || this.rng() < 0.75) this.spawnPickup('rolle', c.x, y, c.z, { s: this.pickSpell(), q: boss ? Math.max(2, rollRarity(this.rng)) : rollRarity(this.rng), dir });
    if (boss || this.rng() < 0.5) this.spawnPickup('trank', c.x, y, c.z, { dir });
  }

  updatePickups(dt) {
    const players = this.alive();
    for (const p of this.pickups) {
      p.age += dt;
      if (!p.rest) {
        p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const pos = { x: p.x, z: p.z }; if (this.col.resolve(pos, 0.15)) { p.x = pos.x; p.z = pos.z; p.vx *= -0.3; p.vz *= -0.3; }
        const fl = this.H(p.x, p.z) + 0.35;
        if (p.y < fl) { p.y = fl; p.vx *= 0.35; p.vz *= 0.35; p.vy = Math.abs(p.vy) * 0.25; if (p.vy < 0.5) { p.rest = true; p.vx = p.vy = p.vz = 0; } }
      }
      if (p.age < 0.7) continue;
      for (const pl of players) {
        const d = Math.hypot(pl.head.x - p.x, pl.head.z - p.z);
        // Münzen, Schlüssel und Tränke (wenn Platz ist) fliegen von selbst heran
        if (d < 3.2 && d > 0.01 && (p.kind === 'muenzen' || p.kind === 'schluessel' || (p.kind === 'trank' && (pl.potions || 0) < MAX_POTIONS))) { const k = Math.min(d, 6 * dt) / d; p.x += (pl.head.x - p.x) * k; p.z += (pl.head.z - p.z) * k; p.y += (pl.head.y - 0.7 - p.y) * Math.min(1, dt * 5); p.rest = true; }
        if (p.kind === 'muenzen' && d < 1.5) { p.dead = true; this.coins += p.v; this.io.emit({ t: 'pk', k: 'muenzen', by: pl.id, v: p.v, total: this.coins }); }
        else if (p.kind === 'schluessel' && d < 1.5) { p.dead = true; this.hasKey = true; this.io.emit({ t: 'pk', k: 'schluessel', by: pl.id }); this.io.emit({ t: 'ann', l: ['Schlüssel erhalten!', { t: 'Das Dungeon-Tor liegt im Norden bei der Turmruine', c: '#ffe2a0' }], d: 5 }); }
        else if (p.kind === 'trank' && d < 1.2 && (pl.potions || 0) < MAX_POTIONS) { p.dead = true; pl.potions = (pl.potions || 0) + 1; this.io.emit({ t: 'pk', k: 'trank', by: pl.id }); }
        else if (p.kind === 'rolle' && d < 1.25 && !this.offer[pl.id] && (this.offer[pl.id + p.id] || 0) < this.time) { this.offer[pl.id] = p.id; this.io.sendTo(pl.id, { t: 'offer', id: p.id, s: p.s, q: p.q }); }
        if (p.dead) break;
      }
    }
    this.pickups = this.pickups.filter(p => !p.dead);
  }

  // Antwort eines Spielers auf ein Zauber-Angebot
  onOffer(pid, msg) {
    const id = this.offer[pid]; this.offer[pid] = null;
    const p = this.pickups.find(q => q.id === msg.id);
    if (!p || id !== msg.id) return;
    if (msg.take) { p.dead = true; this.pickups = this.pickups.filter(q => !q.dead); this.io.emit({ t: 'pk', k: 'rolle', by: pid, s: p.s, q: p.q, slot: msg.slot }); }
    else this.offer[pid + p.id] = this.time + 5;
  }

  // ------------------------------------------------------------ Hauptupdate
  update(dt) {
    if (this.done || this.over) return;
    this.time += dt;
    for (const t of this.timers) { t.t -= dt; if (t.t <= 0 && !t.done) { t.done = true; t.fn(); } }
    this.timers = this.timers.filter(t => !t.done);
    const L = this.L, players = this.alive();
    // Gruppen erwachen
    for (const c of L.camps) {
      if (this.camps[c.id]) continue;
      if (!players.some(p => Math.hypot(p.head.x - c.x, p.head.z - c.z) < 46)) continue;
      this.camps[c.id] = 1;
      c.mobs.forEach((k, i) => { const a = i / c.mobs.length * 6.28 + this.rng(), d = c.tight ?? (2 + this.rng() * 4); this.spawn(k, c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, { camp: c.id, home: { x: c.x, z: c.z } }); });
    }
    if (!this.boss && players.some(p => Math.hypot(p.head.x - L.camp.x, p.head.z - L.camp.z) < 60)) {
      this.boss = this.spawn(L.boss.key, L.boss.x, L.boss.z, { camp: 'boss', home: { x: L.camp.x, z: L.camp.z } });
      L.boss.guards.forEach((k, i) => this.spawn(k, L.camp.x - 5 + i * 9, L.camp.z + 5, { camp: 'boss', home: { x: L.camp.x, z: L.camp.z } }));
    }
    this.roam(dt, players);
    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.enemies = this.enemies.filter(e => !(e.st === 5 && e.stT <= 0));
    this.updateProjectiles(dt); this.updateZones(dt); this.updatePickups(dt);
    // Truhen und Tor
    for (const pl of players) {
      for (const c of L.chests) if (!this.chests[c.id] && Math.hypot(pl.head.x - c.x, pl.head.z - c.z) < 1.35) this.openChest(c, pl);
      if (!this.chests[L.bossChest.id] && Math.hypot(pl.head.x - L.bossChest.x, pl.head.z - L.bossChest.z) < 1.35) this.openChest(L.bossChest, pl);
      const dg = Math.hypot(pl.head.x - L.gate.x, pl.head.z - L.gate.z);
      if (!this.gateOpen && dg < 5.5) {
        if (this.hasKey) { this.gateOpen = true; L.gateDoorCol.off = true; this.io.emit({ t: 'obj', k: 'gate' }); this.io.emit({ t: 'ann', l: ['Das Tor öffnet sich …', { t: 'Tretet ein', c: '#d8c0ff' }], d: 4 }); }
        else if ((this.offer[pl.id + 'gate'] || 0) < this.time) { this.offer[pl.id + 'gate'] = this.time + 8; this.io.sendTo(pl.id, { t: 'hint', m: 'Das Tor ist verschlossen. Der Schlüssel liegt beim Ork im Lager.' }); }
      }
      if (this.gateOpen && Math.abs(pl.head.x - L.gate.x) < 1.9 && pl.head.z < L.gate.z - 0.9) {
        this.done = true;
        this.io.emit({ t: 'done', win: true, time: Math.round(this.time), kills: this.kills, coins: this.coins, reward: 120 });
      }
    }
    // Wiederbelebung und Ende
    const ins = this.players();
    if (ins.length && !players.length) { this.overT += dt; if (this.overT > 2 && !this.over) { this.over = true; this.io.emit({ t: 'done', win: false, time: Math.round(this.time), kills: this.kills, coins: this.coins, reward: 0 }); } } else this.overT = 0;
    if (this.dmg.length) { this.io.emit({ t: 'dmg', l: this.dmg }); this.dmg = []; }
  }

  // Gelegentlich streift ein Rudel heran (aus einem Versteck außerhalb der Sicht)
  roam(dt, players) {
    this.roamT -= dt;
    if (this.roamT > 0 || !players.length) return;
    this.roamT = 55 + this.rng() * 30;
    if (this.bossState === 'fight' || this.enemies.filter(e => e.st >= 1 && e.st <= 4).length > 2) return;
    const pl = players[Math.floor(this.rng() * players.length)];
    for (let tries = 0; tries < 12; tries++) {
      const a = this.rng() * 6.28, x = pl.head.x + Math.cos(a) * 30, z = pl.head.z + Math.sin(a) * 30;
      if (Math.hypot(x, z) > this.L.R - 6 || !this.col.blocked(pl.head.x, pl.head.z, x, z, 0.3)) continue;
      const kind = this.rng() < 0.5 ? ['wolf', 'wolf'] : this.rng() < 0.5 ? ['spider', 'spider', 'spider'] : ['wasp', 'wasp', 'wasp'];
      for (const k of kind) { const e = this.spawn(k, x + this.rng() * 3, z + this.rng() * 3, {}); e.st = 1; e.target = pl; e.tgtT = 4; }
      this.io.emit({ t: 'fx', k: 'howl', x: r2(x), z: r2(z) });
      return;
    }
  }

  // ------------------------------------------------------------ Gegner-KI
  setWind(e, dur, fire) { e.st = 2; e.stT = dur; e.windT = dur; e.onFire = fire; }
  setActive(e, dur, tick, end) { e.st = 3; e.stT = dur; e.onTick = tick; e.onEnd = end; }
  face(e, tx, tz, dt, k = 7) { const want = Math.atan2(tx - e.x, tz - e.z); const df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; e.rot += df * Math.min(1, dt * k); }
  move(e, mx, mz, speed, dt, run = 0) { const l = Math.hypot(mx, mz); if (l < 1e-4) return; e.x += mx / l * speed * dt; e.z += mz / l * speed * dt; e.mv = 1; e.run = run; }
  melee(e, range, dmg) { let n = 0; for (const p of this.alive()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < range) { this.hurtPlayer(p, dmg ?? e.def.dmg, e.def.name, { melee: true }); const b = this.buffs[p.id] || {}; if (b.stein > this.time && b.thorns) this.damage(e, b.thorns, p.id, 4); n++; } return n; }

  physics(e, dt) {
    if (Math.abs(e.kx) + Math.abs(e.kz) > 0.05) { e.x += e.kx * dt; e.z += e.kz * dt; const k = Math.max(0, 1 - dt * 4); e.kx *= k; e.kz *= k; }
    if (!e.fly) {
      for (const o of this.enemies) { if (o === e || o.st === 5 || o.fly) continue; const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), min = e.def.radius + o.def.radius + 0.1; if (od < min && od > 1e-4) { e.x += ox / od * (min - od) * 0.5; e.z += oz / od * (min - od) * 0.5; } }
      for (const p of this.alive()) { const px = e.x - p.head.x, pz = e.z - p.head.z, pd = Math.hypot(px, pz), min = e.def.radius + 0.32; if (pd < min && pd > 1e-4) { e.x = p.head.x + px / pd * min; e.z = p.head.z + pz / pd * min; } }
      const pos = { x: e.x, z: e.z }; e.bumped = this.col.resolve(pos, e.def.radius); e.x = pos.x; e.z = pos.z;
    } else { const d = Math.hypot(e.x, e.z); if (d > this.L.R) { e.x *= this.L.R / d; e.z *= this.L.R / d; } }
    const gy = this.H(e.x, e.z) + e.fly + (e.jump || 0);
    e.y += (gy - e.y) * Math.min(1, dt * 12);
  }

  updateEnemy(e, dt) {
    if (e.st === 5) { e.stT -= dt; return; }
    const def = e.def;
    e.mv = 0; e.run = 0;
    if (e.slowT > 0) e.slowT -= dt;
    if (e.stunT > 0) { e.stunT -= dt; this.physics(e, dt); return; }
    const slowK = e.slowT > 0 ? 0.5 : 1;
    // Friedliches Wild und wartende Gegner
    if (e.st === 8 || e.st === 9) {
      const near = this.nearest(e.x, e.z, 40);
      const d = near ? Math.hypot(near.head.x - e.x, near.head.z - e.z) : 1e9;
      if (def.ai === 'critter') {
        if (e.st === 9) { e.stT -= dt; if (near && d < 26) { this.face(e, e.x * 2 - near.head.x, e.z * 2 - near.head.z, dt, 5); this.move(e, Math.sin(e.rot), Math.cos(e.rot), def.speed, dt, 1); } if (e.stT <= 0) e.st = 8; }
        else if (near && d < 8.5) { e.st = 9; e.stT = 3.5; }
        else this.wander(e, dt, 9);
      } else if (e.st === 9) {
        // Rückkehr zum Lager
        const hx = e.home.x - e.x, hz = e.home.z - e.z, hd = Math.hypot(hx, hz);
        if (hd < 3) { e.st = 8; e.hp = e.maxHp; } else { this.face(e, e.home.x, e.home.z, dt); this.move(e, hx, hz, def.speed * 0.8, dt, 1); }
        if (near && d < def.aggro * 0.6) this.aggro(e, near);
      } else {
        this.wander(e, dt, 5);
        if (near && d < def.aggro && (d < 6 || !this.col.blocked(e.x, e.z, near.head.x, near.head.z, 0.2))) this.aggro(e, near);
      }
      this.physics(e, dt); return;
    }
    e.tgtT -= dt;
    if (e.tgtT <= 0 || !e.target || !e.target.alive) { e.target = this.nearest(e.x, e.z, 60); e.tgtT = 1; }
    const T = e.target;
    if (!T || Math.hypot(e.x - e.home.x, e.z - e.home.z) > (def.boss ? 34 : 62)) { e.st = 9; e.target = null; this.physics(e, dt); return; }
    const dx = T.head.x - e.x, dz = T.head.z - e.z, d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d;
    e.cool -= dt;
    if (e.st === 2) {
      e.stT -= dt * slowK; e.wind = 1 - Math.max(0, e.stT) / e.windT;
      if (!e.lockFace) this.face(e, T.head.x, T.head.z, dt);
      if (e.stT <= 0) { e.wind = 0; const f = e.onFire; e.onFire = null; e.st = 4; e.stT = 0.55; f && f(); }
      this.physics(e, dt); return;
    }
    if (e.st === 3) { e.stT -= dt; e.onTick && e.onTick(dt); if (e.stT <= 0 && e.st === 3) { const f = e.onEnd; e.onTick = e.onEnd = null; e.st = 4; e.stT = 0.5; f && f(); } this.physics(e, dt); return; }
    if (e.st === 4) { e.stT -= dt; if (e.stT <= 0) e.st = 1; this.physics(e, dt); return; }
    const sp = def.speed * slowK;
    switch (def.ai) {
      case 'chaser':
        this.face(e, T.head.x, T.head.z, dt, 10);
        if (d < def.range && e.cool <= 0) this.setWind(e, def.windup, () => { this.melee(e, def.range + 0.5); e.cool = 0.8 + this.rng() * 0.5; });
        else if (d > def.range * 0.8) this.move(e, ux + Math.sin(this.time * 3 + e.id) * 0.4 * uz, uz - Math.sin(this.time * 3 + e.id) * 0.4 * ux, sp, dt, 1);
        break;
      case 'lunge': { // Wolf: umkreisen, dann vorschnellen
        this.face(e, T.head.x, T.head.z, dt);
        if (d > 7) this.move(e, ux, uz, sp, dt, 1);
        else if (e.cool <= 0 && d > 1.2) {
          this.setWind(e, def.windup, () => {
            const cx = ux, cz = uz; e.hitOnce = new Set();
            this.setActive(e, 0.5, (dt2) => { e.x += cx * 11 * dt2; e.z += cz * 11 * dt2; e.mv = 1; e.run = 1; for (const p of this.alive()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < def.radius + 0.75) { e.hitOnce.add(p.id); this.hurtPlayer(p, def.dmg, def.name, { melee: true }); } }, () => { e.cool = 1.6 + this.rng() * 1.2; });
          });
        } else { e.strafe ??= this.rng() < 0.5 ? 1 : -1; if (this.rng() < dt * 0.4) e.strafe *= -1; const rad = d < 4 ? -0.5 : d > 5.5 ? 0.4 : 0; this.move(e, ux * rad - uz * e.strafe, uz * rad + ux * e.strafe, sp * 0.55, dt, 0); }
        break;
      }
      case 'pounce': { // Spinne: heranlaufen, dann springen
        this.face(e, T.head.x, T.head.z, dt);
        if (d > 6) this.move(e, ux, uz, sp, dt, 1);
        else if (e.cool <= 0) {
          this.setWind(e, def.windup, () => {
            const fx = e.x, fz = e.z, tx = T.head.x - ux * 0.5, tz = T.head.z - uz * 0.5; let t = 0;
            this.setActive(e, 0.5, (dt2) => { t += dt2 / 0.5; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 1.5; }, () => { e.jump = 0; this.melee(e, 1.5); e.cool = 1.8 + this.rng(); });
          });
        } else this.move(e, -uz, ux, sp * 0.5, dt, 0);
        break;
      }
      case 'ranged': { // Natter: spuckt Gift im Bogen
        this.face(e, T.head.x, T.head.z, dt);
        if (e.cool <= 0 && d < def.range + 2) this.setWind(e, def.windup, () => { const T2 = 1.0, fy = e.y + 0.6, ty = this.H(T.head.x, T.head.z); this.shoot('gift', e.x, fy, e.z, (T.head.x - e.x) / T2, (ty - fy) / T2 + 0.5 * 9.8 * T2, (T.head.z - e.z) / T2, { dmg: def.dmg, src: def.name, life: 3 }); e.cool = 2.6 + this.rng() * 1.2; });
        else if (d > 8) this.move(e, ux, uz, sp, dt, 0); else if (d < 4.5) this.move(e, -ux, -uz, sp, dt, 0);
        break;
      }
      case 'flyer': { // Wespe: kreisen und herabstoßen
        e.ang += dt * 0.8 * slowK;
        const tx = T.head.x + Math.cos(e.ang) * 5, tz = T.head.z + Math.sin(e.ang) * 5, mx = tx - e.x, mz = tz - e.z, ml = Math.hypot(mx, mz);
        if (ml > 0.3) { e.x += mx / ml * Math.min(ml * 2, sp) * dt; e.z += mz / ml * Math.min(ml * 2, sp) * dt; }
        e.rot = Math.atan2(mx, mz); e.mv = 1;
        e.fly += (def.fly + Math.sin(this.time * 2 + e.id) * 0.3 - e.fly) * Math.min(1, dt * 2);
        if (e.cool <= 0 && d < 14) this.setWind(e, def.windup, () => {
          const hy = T.head.y - 0.25 - this.H(T.head.x, T.head.z); let ddx = T.head.x - e.x, ddz = T.head.z - e.z; const dl = Math.hypot(ddx, ddz) || 1; ddx /= dl; ddz /= dl; e.hitOnce = new Set(); const f0 = e.fly;
          const dur = Math.min(1.1, dl / 10 + 0.3); let t = 0;
          this.setActive(e, dur, (dt2) => { t += dt2 / dur; e.x += ddx * 10 * dt2; e.z += ddz * 10 * dt2; e.fly = f0 + (hy - f0) * Math.min(1, t * 1.6); e.rot = Math.atan2(ddx, ddz); e.mv = 1; for (const p of this.alive()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.y - 0.25 - e.y, p.head.z - e.z) < 0.85) { e.hitOnce.add(p.id); this.hurtPlayer(p, def.dmg, def.name, { melee: true }); } }, () => { e.cool = 2.2 + this.rng() * 1.5; });
        });
        break;
      }
      case 'boss': this.bossAI(e, T, d, ux, uz, dt, sp); break;
    }
    this.physics(e, dt);
  }

  wander(e, dt, rad) {
    e.wanderT -= dt;
    if (e.wanderT <= 0) { e.wanderT = 3 + this.rng() * 5; const a = this.rng() * 6.28, d = this.rng() * rad; e.wx = e.home.x + Math.cos(a) * d; e.wz = e.home.z + Math.sin(a) * d; e.pause = this.rng() < 0.45 ? e.wanderT : 0; }
    const dx = e.wx - e.x, dz = e.wz - e.z;
    if (!e.pause && Math.hypot(dx, dz) > 0.6) { this.face(e, e.wx, e.wz, dt, 3); this.move(e, dx, dz, e.def.walk, dt, 0); }
    if (e.def.fly) e.fly += (e.def.fly + Math.sin(this.time * 2 + e.id) * 0.3 - e.fly) * Math.min(1, dt * 2);
  }

  bossAI(e, T, d, ux, uz, dt, sp) {
    const def = e.def, players = this.alive();
    this.face(e, T.head.x, T.head.z, dt, 5);
    e.leapT = (e.leapT ?? 3) - dt; e.rockT = (e.rockT ?? 2) - dt;
    // Kriegsschrei bei 66 % und 33 %: ruft Wölfe
    const frac = e.hp / e.maxHp, stage = frac < 0.33 ? 2 : frac < 0.66 ? 1 : 0;
    if (stage > (e.roared || 0)) {
      e.roared = stage;
      this.io.emit({ t: 'fx', k: 'roar', x: r2(e.x), y: r2(e.y + 2.4), z: r2(e.z) });
      this.setWind(e, 1.1, () => { for (let i = 0; i < 2; i++) { const a = this.rng() * 6.28; const w = this.spawn('wolf', e.x + Math.cos(a) * 9, e.z + Math.sin(a) * 9, { camp: 'boss', home: { x: this.L.camp.x, z: this.L.camp.z } }); w.st = 1; w.target = T; } this.io.emit({ t: 'ann', l: ['Grumak ruft sein Rudel!'], d: 2.2 }); });
      e.atk = 3; return;
    }
    if (d < 3.1 && e.cool <= 0) {
      e.atk = 0;
      this.setWind(e, 0.6, () => { for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 3.5 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0.2) this.hurtPlayer(p, def.dmg, def.name, { melee: true }); } this.io.emit({ t: 'fx', k: 'swing', x: r2(e.x + Math.sin(e.rot) * 2), y: r2(e.y + 1.6), z: r2(e.z + Math.cos(e.rot) * 2) }); e.cool = 1.1; });
    } else if (d > 4.5 && d < 15 && e.leapT <= 0) {
      e.atk = 1; e.leapT = 6 + this.rng() * 2;
      const tx = T.head.x, tz = T.head.z;
      this.io.emit({ t: 'fx', k: 'ring', x: r2(tx), z: r2(tz), r: 3.6, d: 1.4 });
      this.setWind(e, 0.7, () => { const fx = e.x, fz = e.z; let t = 0; this.setActive(e, 0.7, (dt2) => { t += dt2 / 0.7; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.jump = Math.sin(Math.min(1, t) * Math.PI) * 3.2; }, () => { e.jump = 0; for (const p of players) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 3.6) this.hurtPlayer(p, def.dmg * 1.2, def.name, { melee: true }); this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.6 }); }); });
    } else if (d > 7 && e.rockT <= 0) {
      e.atk = 2; e.rockT = 4.5 + this.rng() * 2;
      this.setWind(e, 0.8, () => { const T2 = 1.15, fy = e.y + 2.8, ty = this.H(T.head.x, T.head.z) + 0.2; this.shoot('fels', e.x, fy, e.z, (T.head.x - e.x) / T2, (ty - fy) / T2 + 0.5 * 9.8 * T2, (T.head.z - e.z) / T2, { dmg: def.dmg * 0.8, src: 'Felsbrocken', life: 4 }); });
    } else if (d > 2.2) this.move(e, ux, uz, sp * (d > 6 ? 1 : 0.7), dt, d > 6 ? 1 : 0);
  }

  // ------------------------------------------------------------ Zauber der Spieler
  onCast(pid, slot, msg) {
    const S = spellStats(msg.s, msg.r || 0);
    const [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d;
    const el = S.el, c = { feuer: 1, eis: 3, sturm: 2, natur: 4, schatten: 5, arkan: 0 }[el] ?? 0;
    const o = { slow: S.slow, stun: S.stun, el };
    switch (S.kind) {
      case 'bolt': {
        const n = S.count || 1;
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * (S.spread || 0), ca = Math.cos(a), sa = Math.sin(a);
          this.shoot(S.proj, ox, oy, oz, (dx * ca - dz * sa) * S.speed, dy * S.speed, (dx * sa + dz * ca) * S.speed, { owner: pid, slot, cid: msg.cid + '_' + i, dmg: S.dmg, c, el, homing: S.homing || 0, pierce: S.pierce || 0, radius: S.radius || 0, split: S.split || 0, slow: S.slow || 0, stun: S.stun || 0, leech: S.leech || 0, life: 3 });
        }
        break;
      }
      case 'cone': {
        const cosMax = Math.cos(S.angle);
        for (const e of this.enemies) {
          if (e.st === 5) continue;
          const cx = e.x - ox, cy = e.y + e.def.hc - oy, cz = e.z - oz, d = Math.hypot(cx, cy, cz);
          if (d < S.range + e.def.radius && (cx * dx + cy * dy + cz * dz) / d > cosMax) { this.damage(e, S.dmg, pid, c, o); if (S.knock && !e.def.boss) { const l = Math.hypot(cx, cz) || 1; e.kx = cx / l * S.knock * 2.2; e.kz = cz / l * S.knock * 2.2; e.stunT = Math.max(e.stunT, 0.5); } }
        }
        for (const p of this.projectiles) { if (p.owner) continue; const cx = p.x - ox, cy = p.y - oy, cz = p.z - oz, d = Math.hypot(cx, cy, cz); if (d < S.range && (cx * dx + cy * dy + cz * dz) / d > cosMax) p.dead = true; }
        this.io.emit({ t: 'fx', k: 'cone', o: msg.o, d: msg.d, el, range: S.range, pid });
        break;
      }
      case 'chain': {
        const first = this.findTarget(ox, oy, oz, dx, dy, dz, 0.45, S.range);
        const pts = [[r2(ox), r2(oy), r2(oz)]];
        if (!first) pts.push([r2(ox + dx * 12), r2(oy + dy * 12), r2(oz + dz * 12)]);
        else {
          const hit = [first]; let cur = first;
          while (hit.length < S.jumps) { let best = null, bd = 8; for (const e of this.enemies) { if (e.st === 5 || e.def.ai === 'critter' || hit.includes(e)) continue; const d = Math.hypot(e.x - cur.x, e.z - cur.z); if (d < bd) { bd = d; best = e; } } if (!best) break; hit.push(best); cur = best; }
          let dmg = S.dmg; for (const e of hit) { pts.push([r2(e.x), r2(e.y + e.def.hc), r2(e.z)]); this.damage(e, dmg, pid, c, o); dmg *= 0.8; }
        }
        this.io.emit({ t: 'fx', k: 'bolt', pts, pid });
        break;
      }
      case 'nova': {
        for (const e of this.enemies) { if (e.st === 5) continue; const d = Math.hypot(e.x - ox, e.z - oz); if (d < S.radius + e.def.radius) this.damage(e, S.dmg * (S.shatter ? 1.5 : 1), pid, c, o); }
        for (const p of this.projectiles) if (!p.owner && Math.hypot(p.x - ox, p.z - oz) < S.radius) p.dead = true;
        this.io.emit({ t: 'fx', k: 'nova', x: r2(ox), z: r2(oz), r: S.radius, el, pid });
        break;
      }
      case 'strike': {
        let tx, tz; const e = this.findTarget(ox, oy, oz, dx, dy, dz, 0.3, 40);
        if (e) { tx = e.x; tz = e.z; }
        else { let t = 0; for (t = 1; t < 34; t += 0.8) if (oy + dy * t < this.H(ox + dx * t, oz + dz * t) + 0.1) break; tx = ox + dx * t; tz = oz + dz * t; }
        const hits = [[tx, tz, S.radius, S.dmg, S.delay]];
        for (let i = 0; i < (S.extra || 0); i++) { const a = this.rng() * 6.28, rr = 2.5 + this.rng() * 3; hits.push([tx + Math.cos(a) * rr, tz + Math.sin(a) * rr, S.radius * 0.55, S.dmg * 0.4, S.delay + 0.3 + i * 0.25]); }
        for (const [x, z, r, dmg, delay] of hits) { this.io.emit({ t: 'fx', k: S.fx, x: r2(x), z: r2(z), r, d: delay }); this.later(delay, () => this.explode(x, this.H(x, z) + 0.5, z, r, dmg, pid, c, { ...o, el }, null, 0)); }
        break;
      }
      case 'zone': this.addZone(S.zone, ox, oz, S.radius, S.dur, { heal: S.heal, revive: S.revive, by: pid }); break;
      case 'buff': { const b = this.buffs[pid] ||= {}; b[S.buff] = this.time + S.dur; if (S.thorns) b.thorns = S.thorns; else if (S.buff === 'stein') b.thorns = 0; this.io.emit({ t: 'fx', k: 'buff', pid, b: S.buff, d: S.dur }); break; }
    }
  }

  snapshot() {
    return {
      e: this.enemies.map(e => [e.id, e.ki, r2(e.x), r2(e.y), r2(e.z), r2(e.rot), Math.max(0, Math.round(e.hp / e.maxHp * 100)), e.st, Math.round(e.wind * 100), (e.mv ? 1 : 0) | (e.slowT > 0 ? 2 : 0) | (e.run ? 4 : 0) | (e.stunT > 0 ? 8 : 0), e.atk || 0]),
      p: this.projectiles.map(p => [p.id, p.ki, r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), p.slot, p.cid || 0]),
      k: this.pickups.map(p => [p.id, p.ki, r2(p.x), r2(p.y), r2(p.z), p.q, p.s]),
      key: this.hasKey ? 1 : 0, coins: this.coins, kills: this.kills, time: Math.round(this.time),
    };
  }
}
