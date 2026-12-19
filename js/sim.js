// Host-Simulation: läuft nur beim Host (bzw. im Solospiel lokal).
// Sie kennt keine 3D-Modelle, nur Daten, und meldet alles über Ereignisse und Schnappschüsse.
import { SPECIES, BOSSES, SPECIES_KEYS } from './creatures.js';
import { generateLayout, resolveCollision, blocked, BIOMES } from './stages.js';
import { makeRng, hashSeed } from './rng.js';

export const PROJ = {
  missile: { r: 0.12 }, fireball: { r: 0.2 }, spark: { r: 0.12 }, familiar: { r: 0.1 },
  wisp: { r: 0.18 }, wispBlue: { r: 0.2 }, poison: { r: 0.22, g: 9.8, hazard: 'poison' }, fire: { r: 0.24, g: 9.8, hazard: 'fire' },
  feather: { r: 0.14 }, spike: { r: 0.14 }, web: { r: 0.26, slow: 2.5 }, star: { r: 0.22 }, orb: { r: 0.26 }, crystal: { r: 0.2 }, breath: { r: 0.4 },
};
export const PROJ_KEYS = Object.keys(PROJ);
// Höhe der Trefferzone über dem Ursprung des Modells
const HC = { spinne: 0.45, brut: 0.22, rabe: 0, wolpertinger: 0.35, irrlicht: 0, irrlichtBlau: 0, kroete: 0.4, basilisk: 0.35, kelpie: 1.0, greif: 0.8, harpyie: 0, gargoyle: 1.0, obsidianGargoyle: 1.0, salamander: 0.25, mantikor: 0.9, fledermaus: 0, kristallspinne: 0.5, sternhirsch: 1.1, rochen: 0,
  spinnenkoenigin: 1.2, hydra: 1.6, sturmgreif: 1.5, feuerdrache: 2.0, lindwurm: 1.0, sternendrache: 2.1 };
export const XP_NEXT = (lvl) => 50 + (lvl - 1) * 35;
const MAX_AWAKE = 14;
const r2 = (v) => Math.round(v * 100) / 100;

export class Sim {
  constructor(io) {
    this.io = io; // { emit(ev), sendTo(pid, ev), players() }
    this.nid = 1; this.time = 0;
    this.enemies = []; this.projectiles = []; this.pickups = []; this.hazards = []; this.timers = [];
    this.dmg = [];
  }

  // ------------------------------------------------------------ Ablauf
  startRun(seed) {
    this.run = { seed, kills: 0, start: this.time };
    this.team = { level: 1, xp: 0, gold: 0 };
    this.over = false;
    this.sendTeam();
    this.loadStage(0, 0);
  }

  loadStage(stage, depth) {
    const pc = Math.max(1, this.io.players().filter(p => p.inGame || p.joined).length);
    this.stage = stage; this.depth = depth; this.pc = pc;
    const seed = hashSeed(this.run.seed, stage, depth);
    this.layout = generateLayout(stage, depth, seed, pc);
    this.rng = makeRng(seed ^ 0xabcdef);
    this.enemies = []; this.projectiles = []; this.pickups = []; this.hazards = []; this.timers = []; this.pending = [];
    this.obj = { chests: {}, altars: {}, battars: {}, shop: {}, zones: {}, taken: {} };
    this.boss = { state: 'sleep', id: null };
    this.portal = { open: false, cd: -1 };
    this.ambushT = 50; this.magnetAll = false; this.overT = 0;
    this.revive = {}; this.denyT = {};
    this.io.emit({ t: 'stage', stage, depth, seed, pc });
    for (const s of this.layout.statues) {
      const e = this.spawn(s.key, s.x, s.z, 'statue');
      e.rot = s.rot; e.statueId = s.id;
    }
    const B = this.layout.biome;
    this.io.emit({ t: 'ann', l: [B.name + (depth ? ` · Tiefe ${depth + 1}` : ''), { t: `Stage ${stage + 1 + depth * BIOMES.length} · Folge der roten Lichtsäule zum Boss`, c: '#d8cce8' }], d: 5 });
  }

  // Zustand für später beitretende Spieler
  syncState() {
    return { stage: this.stage, depth: this.depth, seed: this.layout.seed, pc: this.pc, obj: this.obj, boss: this.boss, portal: this.portal.open, team: this.teamMsg() };
  }

  teamMsg() { return { t: 'team', level: this.team.level, xp: this.team.xp, next: XP_NEXT(this.team.level), gold: this.team.gold, kills: this.run.kills }; }
  sendTeam() { this.io.emit(this.teamMsg()); }

  later(t, fn) { this.timers.push({ t, fn }); }

  // ------------------------------------------------------------ Gegner
  spawn(key, x, z, emerge, opts = {}) {
    const def = SPECIES[key] || BOSSES[key];
    const boss = !!BOSSES[key];
    const pcMul = boss ? 1 + 0.6 * (this.pc - 1) : 1 + 0.25 * (this.pc - 1);
    const hpMul = (1 + 0.3 * this.stage) * (1 + 0.9 * this.depth) * pcMul;
    const e = {
      id: this.nid++, key, ki: SPECIES_KEYS.indexOf(key), def, boss,
      x, y: 0, z, rot: Math.atan2(-x, -z), vx: 0, vz: 0,
      hp: Math.round(def.hp * hpMul), maxHp: Math.round(def.hp * hpMul),
      dmgMul: (1 + 0.1 * this.stage) * (1 + 0.35 * this.depth),
      speed: def.speed * (1 + 0.03 * this.stage),
      st: 1, stT: 0, windT: 1, wind: 0, cool: 1 + Math.random() * 1.5, slowT: 0,
      target: null, tgtT: 0, alt: def.fly || 0, flyNow: !!def.fly, emerge, hc: HC[key] ?? 0.5,
      hopT: 0, ang: Math.random() * 6.28, bossI: 0, phaseT: 2, hitOnce: new Set(),
    };
    if (emerge === 'drop') { e.y = 7; e.st = 0; e.stT = 1.3; }
    else if (emerge === 'burrow') { e.y = -1.4; e.st = 0; e.stT = 1.1; }
    else if (emerge === 'sky') { e.y = 14; e.flyNow = true; }
    else if (emerge === 'fade') { e.st = 0; e.stT = 0.8; e.y = e.alt; }
    else if (emerge === 'statue') { e.st = 6; }
    if (boss) { e.st = 0; e.stT = 1.6; if (def.fly) { e.y = 16; e.flyNow = true; } else e.y = -2.5; }
    Object.assign(e, opts);
    this.enemies.push(e);
    return e;
  }

  awakeCount() { return this.enemies.filter(e => e.st !== 5 && e.st !== 6 && !e.boss).length; }

  playersIn() { return this.io.players().filter(p => p.inGame); }
  alivePlayers() { return this.playersIn().filter(p => p.alive); }

  nearestPlayer(x, z) {
    let best = null, bd = Infinity;
    for (const p of this.alivePlayers()) { const d = Math.hypot(p.head.x - x, p.head.z - z); if (d < bd) { bd = d; best = p; } }
    return best;
  }

  hurtPlayer(p, amount, src, opts = {}) {
    if (!p || !p.alive) return;
    this.io.sendTo(p.id, { t: 'hurt', a: Math.round(amount), src, slow: opts.slow || 0 });
  }

  damageEnemy(e, amount, by, color = 0, opts = {}) {
    if (e.st === 5) return;
    if (e.st === 6) { this.wake(e); }
    if (e.burrowed) return;
    amount = Math.max(1, Math.round(amount));
    e.hp -= amount;
    if (opts.slow) e.slowT = Math.max(e.slowT, opts.slow);
    this.dmg.push([e.id, amount, color]);
    if (e.hp <= 0) this.killEnemy(e, by);
  }

  wake(e) {
    if (e.st !== 6) return;
    e.st = 0; e.stT = 1.0; e.emerge = 'wake';
    const c = this.layout.colliders.find(c => c.statue === e.statueId); if (c) c.off = true;
    this.io.emit({ t: 'fx', k: 'wake', x: r2(e.x), z: r2(e.z) });
  }

  killEnemy(e, by) {
    e.st = 5; e.stT = 0.9;
    this.run.kills++;
    this.io.emit({ t: 'kill', id: e.id, by });
    if (by) this.io.sendTo(by, { t: 'kh' });
    const xpGain = Math.round(e.def.xp * (1 + 0.15 * this.stage) * (1 + 0.3 * this.depth));
    this.addXp(xpGain);
    const cy = e.y + e.hc;
    const coinVal = Math.max(1, Math.round(1 + this.stage * 0.4 + this.depth));
    const [a, b] = e.def.gold;
    let total = (a + Math.floor(Math.random() * (b - a + 1))) * coinVal;
    const coins = Math.min(e.boss ? 14 : 4, total);
    for (let i = 0; i < coins; i++) { const v = i === coins - 1 ? total : Math.max(1, Math.floor(total / (coins - i))); total -= v; this.spawnPickup('gold', e.x, cy, e.z, v); }
    if (e.boss || Math.random() < 0.14) this.spawnPickup('hp', e.x, cy, e.z, 25);
    if (e.boss || Math.random() < 0.2) this.spawnPickup('mana', e.x, cy, e.z, 35);
    if (e.boss) this.bossDefeated(e);
  }

  addXp(n) {
    this.team.xp += n;
    let up = false;
    while (this.team.xp >= XP_NEXT(this.team.level)) { this.team.xp -= XP_NEXT(this.team.level); this.team.level++; up = true; }
    if (up) this.io.emit({ t: 'lvl', level: this.team.level });
    this.sendTeam();
  }

  // ------------------------------------------------------------ Geschosse
  shoot(kind, x, y, z, vx, vy, vz, o = {}) {
    const p = { id: this.nid++, kind, ki: PROJ_KEYS.indexOf(kind), def: PROJ[kind], x, y, z, vx, vy, vz, life: o.life ?? 5, dmg: o.dmg ?? 10, owner: o.owner ?? null, slot: o.slot ?? -1, cid: o.cid || 0, homing: o.homing || 0, pierce: o.pierce || 0, hit: new Set(), radius: o.radius || 0, split: o.split || 0, src: o.src || '', slow: o.slow || PROJ[kind].slow || 0, g: PROJ[kind].g || 0 };
    this.projectiles.push(p);
    return p;
  }

  aimArc(kind, fx, fy, fz, tx, ty, tz, T, o) {
    const g = PROJ[kind].g || 0;
    return this.shoot(kind, fx, fy, fz, (tx - fx) / T, (ty - fy) / T + 0.5 * g * T, (tz - fz) / T, o);
  }

  aimStraight(kind, fx, fy, fz, tx, ty, tz, speed, o, spread = 0) {
    let dx = tx - fx, dy = ty - fy, dz = tz - fz;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l; dy /= l; dz /= l;
    if (spread) { const c = Math.cos(spread), s = Math.sin(spread); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; }
    return this.shoot(kind, fx, fy, fz, dx * speed, dy * speed, dz * speed, o);
  }

  findTarget(x, y, z, dx, dy, dz, maxAngle, maxDist) {
    let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (e.st === 5 || e.burrowed || (e.st === 0 && e.emerge === 'burrow')) continue;
      const cx = e.x - x, cy = e.y + e.hc - y, cz = e.z - z;
      const d = Math.hypot(cx, cy, cz);
      if (d > maxDist || d < 0.01) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (cx * dx + cy * dy + cz * dz) / d)));
      if (ang > maxAngle) continue;
      const s = ang + d * 0.005;
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  explode(x, y, z, radius, dmg, by, color, primary, primaryDmg) {
    if (primary && primary.st !== 5) this.damageEnemy(primary, primaryDmg, by, 1);
    for (const e of this.enemies) {
      if (e.st === 5 || e === primary) continue;
      const d = Math.hypot(e.x - x, e.y + e.hc - y, e.z - z);
      if (d < radius + e.def.radius) this.damageEnemy(e, dmg * (1 - 0.5 * d / (radius + e.def.radius)), by, 1);
    }
    for (const p of this.projectiles) if (!p.owner && !p.dead && Math.hypot(p.x - x, p.y - y, p.z - z) < radius) p.dead = true;
    this.io.emit({ t: 'fx', k: 'boom', x: r2(x), y: r2(y), z: r2(z), r: r2(radius), c: color });
    this.hitObjects(x, y, z, radius);
  }

  hitObjects(x, y, z, r) {
    for (const c of this.layout.chests) if (!this.obj.chests[c.id] && Math.hypot(c.x - x, 0.4 - y, c.z - z) < r + 0.6) this.openChest(c);
  }

  updateProjectiles(dt) {
    const players = this.alivePlayers();
    for (const p of this.projectiles) {
      if (p.dead) continue;
      p.life -= dt;
      if (p.homing && p.owner) {
        const sp = Math.hypot(p.vx, p.vy, p.vz);
        const t = this.findTarget(p.x, p.y, p.z, p.vx / sp, p.vy / sp, p.vz / sp, 0.7, 25);
        if (t) {
          let wx = t.x - p.x, wy = t.y + t.hc - p.y, wz = t.z - p.z; const wl = Math.hypot(wx, wy, wz) || 1;
          const k = Math.min(1, p.homing * dt);
          p.vx += (wx / wl * sp - p.vx) * k; p.vy += (wy / wl * sp - p.vy) * k; p.vz += (wz / wl * sp - p.vz) * k;
        }
      } else if (p.homing && !p.owner && players.length) {
        const t = this.nearestPlayer(p.x, p.z);
        if (t) { const sp = Math.hypot(p.vx, p.vy, p.vz); let wx = t.head.x - p.x, wy = t.head.y - 0.2 - p.y, wz = t.head.z - p.z; const wl = Math.hypot(wx, wy, wz) || 1; const k = Math.min(1, p.homing * dt); p.vx += (wx / wl * sp - p.vx) * k; p.vy += (wy / wl * sp - p.vy) * k; p.vz += (wz / wl * sp - p.vz) * k; }
      }
      p.vy -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.owner) {
        for (const e of this.enemies) {
          if (e.st === 5 || p.hit.has(e.id) || e.burrowed || (e.st === 0 && e.emerge === 'burrow')) continue;
          const hr = e.def.radius + p.def.r + (e.boss ? 0.5 : 0.15);
          const dy = p.y - (e.y + e.hc);
          if (Math.hypot(p.x - e.x, p.z - e.z) < hr && Math.abs(dy) < hr + (e.boss ? 1.2 : 0.3)) { this.projHit(p, e); if (p.dead) break; }
        }
        if (p.dead) continue;
        for (const q of this.projectiles) if (!q.owner && !q.dead && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.5) { q.dead = true; this.projHit(p, null); break; }
        if (p.dead) continue;
        for (const c of this.layout.chests) if (!this.obj.chests[c.id] && Math.hypot(c.x - p.x, 0.4 - p.y, c.z - p.z) < 0.8) { this.openChest(c); this.projHit(p, null); break; }
      } else {
        for (const pl of players) {
          if (Math.hypot(pl.head.x - p.x, pl.head.y - 0.15 - p.y, pl.head.z - p.z) < p.def.r + 0.32) {
            this.hurtPlayer(pl, p.dmg, p.src, { slow: p.slow });
            p.dead = true; this.io.emit({ t: 'fx', k: 'pop', x: r2(p.x), y: r2(p.y), z: r2(p.z), c: p.ki });
            break;
          }
        }
      }
      if (p.dead) continue;
      if (p.y < 0.03 || p.life <= 0 || Math.hypot(p.x, p.z) > 60) {
        if (p.owner) this.projHit(p, null);
        else {
          p.dead = true;
          if (p.def.hazard && p.y < 0.5) this.addHazard(p.x, p.z, p.kind === 'fire' ? 1.6 : 1.8, p.kind === 'fire' ? 12 : 9, 3.5, p.def.hazard);
        }
      }
    }
    this.projectiles = this.projectiles.filter(p => !p.dead);
  }

  projHit(p, e) {
    if (p.kind === 'fireball' || p.kind === 'spark') {
      const big = p.kind === 'fireball';
      this.explode(p.x, Math.max(0.3, p.y), p.z, p.radius, p.dmg * (big ? 0.55 : 0.6), p.owner, 1, e, p.dmg);
      if (big && p.split) {
        for (let i = 0; i < p.split; i++) {
          const a = (i / p.split) * Math.PI * 2;
          this.shoot('spark', p.x, Math.max(0.5, p.y) + 0.3, p.z, Math.cos(a) * 7, 4, Math.sin(a) * 7, { owner: p.owner, slot: p.slot, dmg: p.dmg * 0.4, radius: 1.3, life: 1.5 });
          this.projectiles[this.projectiles.length - 1].g = 9.8;
        }
      }
      p.dead = true; return;
    }
    if (e) {
      this.damageEnemy(e, p.dmg, p.owner, 0);
      if (p.pierce > 0) { p.pierce--; p.hit.add(e.id); return; }
    }
    p.dead = true;
  }

  // ------------------------------------------------------------ Beute
  spawnPickup(kind, x, y, z, v) {
    const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2;
    const p = { id: this.nid++, kind, x, y, z, vx: Math.cos(a) * s, vy: 3 + Math.random() * 2.5, vz: Math.sin(a) * s, v, age: 0 };
    this.pickups.push(p);
    this.io.emit({ t: 'pk+', id: p.id, k: kind, x: r2(x), y: r2(y), z: r2(z), vx: r2(p.vx), vy: r2(p.vy), vz: r2(p.vz), v });
  }

  updatePickups(dt) {
    const players = this.alivePlayers();
    for (const p of this.pickups) {
      p.age += dt;
      let tgt = null, bd = this.magnetAll && p.age > 1.2 ? 200 : 3.2;
      if (p.age > 0.6) for (const pl of players) { const d = Math.hypot(pl.head.x - p.x, pl.head.z - p.z); if (d < bd) { bd = d; tgt = pl; } }
      if (tgt) {
        const tx = tgt.head.x, ty = Math.max(0.6, tgt.head.y - 0.7), tz = tgt.head.z;
        const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz);
        p.x += dx / d * 8 * dt; p.y += dy / d * 8 * dt; p.z += dz / d * 8 * dt;
        if (d < 0.6) { p.dead = true; this.collect(p, tgt); }
      } else {
        p.vy -= 12 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.3) { p.y = 0.3; p.vx *= 0.3; p.vz *= 0.3; p.vy = Math.abs(p.vy) * 0.25; if (p.vy < 0.4) { p.vx = p.vy = p.vz = 0; } }
      }
    }
    this.pickups = this.pickups.filter(p => !p.dead);
  }

  collect(p, pl) {
    this.io.emit({ t: 'pk-', id: p.id, by: pl.id });
    if (p.kind === 'gold') { this.team.gold += Math.round(p.v * (pl.goldMul || 1)); this.sendTeam(); }
    else this.io.sendTo(pl.id, { t: 'got', k: p.kind, v: p.v });
  }

  addHazard(x, z, r, dps, t, kind) {
    const h = { id: this.nid++, x, z, r, dps, t, kind, tick: 0 };
    this.hazards.push(h);
    this.io.emit({ t: 'hz', id: h.id, x: r2(x), z: r2(z), r, d: t, k: kind });
  }

  // ------------------------------------------------------------ Objekte
  openChest(c) {
    if (this.obj.chests[c.id]) return;
    this.obj.chests[c.id] = 1;
    this.io.emit({ t: 'obj', k: 'chest', id: c.id });
    const total = Math.round(18 * (1 + this.stage * 0.5 + this.depth));
    for (let i = 0; i < 6; i++) this.spawnPickup('gold', c.x, 0.8, c.z, Math.max(1, Math.round(total / 6)));
    this.spawnPickup(Math.random() < 0.5 ? 'hp' : 'mana', c.x, 0.8, c.z, Math.random() < 0.5 ? 25 : 35);
  }

  near(pl, x, z, rHead, y = 1.1, rHand = 0.4) {
    if (Math.hypot(pl.head.x - x, pl.head.z - z) < rHead) return true;
    for (const h of pl.hands || []) if (h && Math.hypot(h.x - x, h.y - y, h.z - z) < rHand) return true;
    return false;
  }

  updateObjects(dt) {
    const L = this.layout;
    const players = this.alivePlayers();
    for (const pl of players) {
      for (const c of L.chests) if (!this.obj.chests[c.id] && Math.hypot(pl.head.x - c.x, pl.head.z - c.z) < 1.4) this.openChest(c);
      for (const a of L.altars) {
        if (this.obj.altars[a.id] || this.obj.taken[pl.id + ':t']) continue;
        if (this.near(pl, a.x, a.z, 0.85, 1.2)) {
          this.obj.altars[a.id] = pl.id; this.obj.taken[pl.id + ':t'] = 1;
          this.io.emit({ t: 'obj', k: 'altar', id: a.id, by: pl.id, item: a.item });
          // Im Solospiel verschwinden die anderen Relikte (man wählt eines)
          if (this.pc === 1) for (const o of L.altars) if (!this.obj.altars[o.id]) { this.obj.altars[o.id] = '-'; this.io.emit({ t: 'obj', k: 'altar', id: o.id, by: '-' }); }
        }
      }
      if (this.boss.state === 'dead') for (const a of L.bossAltars) {
        if (this.obj.battars[a.id] || this.obj.taken[pl.id + ':b']) continue;
        if (this.near(pl, a.x, a.z, 0.85, 1.2)) {
          this.obj.battars[a.id] = pl.id; this.obj.taken[pl.id + ':b'] = 1;
          this.io.emit({ t: 'obj', k: 'battar', id: a.id, by: pl.id, item: a.item });
        }
      }
      if (L.shop) for (const s of L.shop.slots) {
        if (this.obj.shop[s.id]) continue;
        const key = pl.id + s.id;
        if ((this.denyT[key] || 0) > this.time) continue;
        if (this.near(pl, s.x, s.z, 0.7, 1.1)) {
          this.denyT[key] = this.time + 1.5;
          if (this.team.gold < s.price) { this.io.sendTo(pl.id, { t: 'deny', need: s.price - this.team.gold }); continue; }
          this.team.gold -= s.price; this.sendTeam();
          if (s.kind === 'item') { this.obj.shop[s.id] = pl.id; this.io.emit({ t: 'obj', k: 'shop', id: s.id, by: pl.id, item: s.item }); }
          else { this.io.sendTo(pl.id, { t: 'got', k: 'hp', v: 50 }); this.io.emit({ t: 'obj', k: 'shopbuy', id: s.id, by: pl.id }); }
        }
      }
      // Portal
      if (this.portal.open && this.portal.cd < 0 && Math.hypot(pl.head.x - L.portal.x, pl.head.z - L.portal.z) < 1.5) {
        this.portal.cd = 3.5;
        this.io.emit({ t: 'ann', l: ['Das Portal erwacht …', { t: 'Alle in 3 Sekunden weiter zur nächsten Stage', c: '#d8c0ff' }], d: 3 });
        this.io.emit({ t: 'fx', k: 'portal' });
      }
    }
    if (this.portal.cd >= 0) {
      this.portal.cd -= dt;
      if (this.portal.cd < 0) {
        let s = this.stage + 1, d = this.depth;
        if (s >= BIOMES.length) { s = 0; d++; }
        for (const p of this.playersIn()) if (!p.alive) this.io.sendTo(p.id, { t: 'revive', hp: 0.5 });
        this.loadStage(s, d);
      }
    }
  }

  // ------------------------------------------------------------ Hinterhalte
  triggerZone(z, pl) {
    this.obj.zones[z.id] = 1;
    this.io.emit({ t: 'obj', k: 'zone', id: z.id });
    const extra = Math.floor((this.pc - 1) / 2);
    const members = [...z.members];
    for (let i = 0; i < extra; i++) members.push(this.rng.pick(z.members));
    members.forEach((key, i) => this.later(0.15 + i * 0.35, () => this.ambushSpawn(key, z, pl)));
    this.io.emit({ t: 'fx', k: 'ambush', x: r2(z.x), z: r2(z.z) });
  }

  ambushSpawn(key, z, pl) {
    const def = SPECIES[key];
    const R = this.rng;
    const px = pl.head.x, pz = pl.head.z;
    let x = z.x + R.range(-3, 3), zz = z.z + R.range(-3, 3);
    if (def.emerge === 'hide' || def.emerge === 'drop') {
      const c = z.covers.length ? R.pick(z.covers) : z;
      let dx = c.x - px, dz = c.z - pz; const dl = Math.hypot(dx, dz) || 1;
      x = c.x + dx / dl * R.range(1.6, 2.4) + R.range(-0.6, 0.6); zz = c.z + dz / dl * R.range(1.6, 2.4) + R.range(-0.6, 0.6);
    } else if (def.emerge === 'sky') {
      const a = R() * Math.PI * 2; x = z.x + Math.cos(a) * 14; zz = z.z + Math.sin(a) * 14;
    } else if (Math.hypot(x - px, zz - pz) < 4) { x += (x - px) * 0.8; zz += (zz - pz) * 0.8; }
    const p = { x, z: zz }; resolveCollision(p, def.radius, this.layout.colliders);
    if (this.awakeCount() >= MAX_AWAKE) { this.pending.push([key, p.x, p.z, def.emerge]); return; }
    this.spawn(key, p.x, p.z, def.emerge);
  }

  ambient(dt) {
    this.ambushT -= dt;
    if (this.ambushT > 0) return;
    this.ambushT = 40 + Math.random() * 25;
    if (this.boss.state === 'fight' || this.portal.open || this.awakeCount() > 2) return;
    const players = this.alivePlayers(); if (!players.length) return;
    const pl = players[Math.floor(Math.random() * players.length)];
    // Versteck suchen: Hindernis zwischen Spieler und Spawnpunkt
    const B = this.layout.biome;
    const n = 2 + (this.pc > 2 ? 1 : 0);
    const spots = [];
    for (const c of this.layout.colliders) {
      if (c.r < 0.8) continue;
      const d = Math.hypot(c.x - pl.head.x, c.z - pl.head.z);
      if (d < 7 || d > 15) continue;
      const dx = c.x - pl.head.x, dz = c.z - pl.head.z;
      const sx = c.x + dx / d * (c.r + 1.2), sz = c.z + dz / d * (c.r + 1.2);
      if (blocked(pl.head.x, pl.head.z, sx, sz, this.layout.colliders)) spots.push([sx, sz]);
    }
    for (let i = 0; i < n; i++) {
      const key = this.rng.pick(B.species.filter(s => !s.toLowerCase().includes('gargoyle')));
      const def = SPECIES[key];
      let x, z;
      if (spots.length && def.emerge !== 'sky') [x, z] = spots[Math.floor(Math.random() * spots.length)];
      else { const a = pl.yaw + Math.PI + (Math.random() - 0.5); x = pl.head.x + Math.sin(a) * 12; z = pl.head.z + Math.cos(a) * 12; }
      this.spawn(key, x + (Math.random() - 0.5), z + (Math.random() - 0.5), def.emerge === 'hide' || def.emerge === 'sky' || def.emerge === 'drop' ? def.emerge : 'burrow');
    }
    this.io.emit({ t: 'fx', k: 'ambush', x: r2(pl.head.x), z: r2(pl.head.z) });
  }

  // ------------------------------------------------------------ Boss
  wakeBoss() {
    const L = this.layout;
    const key = L.biome.boss;
    const e = this.spawn(key, L.lair.x, L.lair.z, 'boss');
    this.boss = { state: 'fight', id: e.id };
    this.io.emit({ t: 'boss', st: 'fight', id: e.id, key });
    this.io.emit({ t: 'ann', l: [BOSSES[key].name, { t: 'erwacht!', c: '#ff9a7a' }], d: 3.5 });
  }

  bossDefeated(e) {
    this.boss.state = 'dead';
    this.portal.open = true;
    this.magnetAll = true;
    for (const o of this.enemies) if (o !== e && o.st !== 5 && o.st !== 6) this.killEnemy(o, null);
    this.io.emit({ t: 'boss', st: 'dead', id: e.id });
    this.io.emit({ t: 'obj', k: 'portal', open: true });
    this.io.emit({ t: 'ann', l: [`${e.def.name} besiegt!`, { t: 'Nimm dir ein Relikt · dann ins Portal', c: '#ffe2a0' }], d: 5 });
  }

  // ------------------------------------------------------------ Hauptupdate
  update(dt) {
    if (!this.layout || this.over) return;
    this.time += dt;
    for (const t of this.timers) { t.t -= dt; if (t.t <= 0 && !t.done) { t.done = true; t.fn(); } }
    this.timers = this.timers.filter(t => !t.done);
    const players = this.alivePlayers();
    const L = this.layout;

    // Zonen und Boss auslösen
    for (const z of L.zones) {
      if (this.obj.zones[z.id]) continue;
      const pl = players.find(p => Math.hypot(p.head.x - z.x, p.head.z - z.z) < 14);
      if (pl) this.triggerZone(z, pl);
    }
    if (this.boss.state === 'sleep' && players.some(p => Math.hypot(p.head.x - L.lair.x, p.head.z - L.lair.z) < 17)) this.wakeBoss();
    if (this.pending.length && this.awakeCount() < MAX_AWAKE - 2) { const [k, x, z, em] = this.pending.shift(); this.spawn(k, x, z, em); }
    this.ambient(dt);

    for (const e of this.enemies) this.updateEnemy(e, dt);
    this.enemies = this.enemies.filter(e => !(e.st === 5 && e.stT <= 0));
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    // Gefahrenzonen
    for (const h of this.hazards) {
      h.t -= dt; h.tick -= dt;
      if (h.tick <= 0) { h.tick = 0.5; for (const p of players) if (Math.hypot(p.head.x - h.x, p.head.z - h.z) < h.r) this.hurtPlayer(p, h.dps * 0.5 * (1 + 0.1 * this.stage), h.kind === 'fire' ? 'Feuer' : 'Gift'); }
    }
    this.hazards = this.hazards.filter(h => h.t > 0);
    this.updateObjects(dt);
    this.updateFamiliars(dt);
    this.updateRevive(dt);
    if (this.dmg.length) { this.io.emit({ t: 'dmg', l: this.dmg }); this.dmg = []; }
  }

  updateFamiliars(dt) {
    for (const p of this.alivePlayers()) {
      if (!p.fam) continue;
      p._famT = (p._famT ?? 1) - dt * p.fam;
      if (p._famT > 0) continue;
      p._famT = 1.4;
      const fx = p.head.x + Math.cos(this.time * 2) * 0.6, fy = p.head.y + 0.25, fz = p.head.z + Math.sin(this.time * 2) * 0.6;
      let best = null, bd = 13;
      for (const e of this.enemies) { if (e.st === 5 || e.st === 6 || e.burrowed) continue; const d = Math.hypot(e.x - fx, e.z - fz); if (d < bd) { bd = d; best = e; } }
      if (best) this.aimStraight('familiar', fx, fy, fz, best.x, best.y + best.hc, best.z, 16, { owner: p.id, slot: p.slot, dmg: 8 * (1 + 0.08 * (this.team.level - 1)) * (p.dmg || 1), homing: 4, life: 2 });
    }
  }

  updateRevive(dt) {
    const ins = this.playersIn();
    const downed = ins.filter(p => !p.alive);
    const alive = ins.filter(p => p.alive);
    for (const d of downed) {
      const helper = alive.find(a => Math.hypot(a.head.x - d.head.x, a.head.z - d.head.z) < 1.8);
      const v = (this.revive[d.id] || 0) + (helper ? dt : -dt * 0.5);
      this.revive[d.id] = Math.max(0, v);
      if (helper && Math.floor(v * 4) !== Math.floor((v - dt) * 4)) this.io.emit({ t: 'rv', pid: d.id, p: Math.min(1, v / 3) });
      if (v >= 3) { this.revive[d.id] = 0; this.io.sendTo(d.id, { t: 'revive', hp: 0.4 }); this.io.emit({ t: 'rv', pid: d.id, p: 1 }); }
    }
    if (ins.length && !alive.length) {
      this.overT += dt;
      if (this.overT > 1.5 && !this.over) {
        this.over = true;
        this.io.emit({ t: 'over', stage: this.stage, depth: this.depth, kills: this.run.kills, level: this.team.level, time: Math.round(this.time - this.run.start) });
      }
    } else this.overT = 0;
  }

  // ------------------------------------------------------------ Gegner-KI
  setWind(e, dur, atk, fire) { e.st = 2; e.stT = dur; e.windT = dur; e.atk = atk; e.onFire = fire; }
  setActive(e, dur, tick, end) { e.st = 3; e.stT = dur; e.onTick = tick; e.onEnd = end; }
  recover(e, dur) { e.st = 4; e.stT = dur; e.onTick = e.onEnd = null; }

  updateEnemy(e, dt) {
    if (e.st === 5) { e.stT -= dt; return; }
    if (e.st === 6) {
      if (this.alivePlayers().some(p => Math.hypot(p.head.x - e.x, p.head.z - e.z) < 6.5)) this.wake(e);
      return;
    }
    if (e.slowT > 0) e.slowT -= dt;
    const slowK = e.slowT > 0 ? 0.45 : 1;
    if (e.st === 0) {
      e.stT -= dt;
      if (e.emerge === 'drop') e.y = Math.max(0, e.y - dt * 6);
      else if (e.emerge === 'burrow' || (e.emerge === 'boss' && !e.def.fly)) e.y = Math.min(0, e.y + dt * 2);
      else if (e.emerge === 'boss' && e.def.fly) e.y = Math.max(e.alt, e.y - dt * 8);
      if (e.stT <= 0) { e.st = 1; if (!e.def.fly) e.y = 0; if (e.emerge === 'boss' && e.def.fly) e.y = e.alt; }
      return;
    }
    e.tgtT -= dt;
    if (e.tgtT <= 0 || !e.target || !e.target.alive) { e.target = this.nearestPlayer(e.x, e.z); e.tgtT = 0.8; }
    const T = e.target;
    if (!T) { e.st = 1; this.idle(e, dt); return; }
    const dx = T.head.x - e.x, dz = T.head.z - e.z, d = Math.hypot(dx, dz) || 0.01;
    e.cool -= dt;

    if (e.st === 2) {
      e.stT -= dt * slowK; e.wind = 1 - Math.max(0, e.stT) / e.windT;
      if (e.faceLock !== true) this.face(e, T.head.x, T.head.z, dt);
      if (e.boss && !e.flyNow && !e.burrowed) e.y += (0 - e.y) * Math.min(1, dt * 3);
      if (e.stT <= 0) { e.wind = 0; const f = e.onFire; e.onFire = null; e.st = 4; e.stT = 0.6; f && f(); }
      this.physics(e, dt);
      return;
    }
    if (e.st === 3) {
      e.stT -= dt;
      e.onTick && e.onTick(dt);
      if (e.stT <= 0 && e.st === 3) { const f = e.onEnd; e.onTick = e.onEnd = null; e.st = 4; e.stT = 0.6; f && f(); }
      this.physics(e, dt);
      return;
    }
    if (e.st === 4) { e.stT -= dt; if (e.stT <= 0) e.st = 1; this.physics(e, dt); if (e.flyNow) this.flyHold(e, T, dt); return; }

    if (e.boss) this.bossAI(e, T, d, dx, dz, dt, slowK);
    else this.ai(e, T, d, dx, dz, dt, slowK);
    this.physics(e, dt);
  }

  face(e, tx, tz, dt, k = 6) {
    const want = Math.atan2(tx - e.x, tz - e.z);
    let df = ((want - e.rot + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    e.rot += df * Math.min(1, dt * k);
  }

  moveDir(e, mx, mz, speed, dt) {
    const l = Math.hypot(mx, mz); if (l < 1e-4) return;
    e.x += mx / l * speed * dt; e.z += mz / l * speed * dt;
    e.mv = 1;
  }

  physics(e, dt) {
    if (!e.flyNow && e.y <= 0.01) {
      for (const o of this.enemies) {
        if (o === e || o.st === 5 || o.flyNow) continue;
        const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), min = e.def.radius + o.def.radius + 0.15;
        if (od < min && od > 1e-4) { e.x += ox / od * (min - od) * 0.5; e.z += oz / od * (min - od) * 0.5; }
      }
      for (const p of this.alivePlayers()) {
        const px = e.x - p.head.x, pz = e.z - p.head.z, pd = Math.hypot(px, pz), min = e.def.radius + 0.3;
        if (pd < min && pd > 1e-4) { e.x = p.head.x + px / pd * min; e.z = p.head.z + pz / pd * min; }
      }
      const pos = { x: e.x, z: e.z };
      e.bumped = resolveCollision(pos, e.def.radius, this.layout.colliders);
      e.x = pos.x; e.z = pos.z;
    } else {
      const d = Math.hypot(e.x, e.z); if (d > 50) { e.x *= 50 / d; e.z *= 50 / d; }
    }
  }

  idle(e, dt) { if (e.flyNow) { e.ang += dt * 0.5; e.y += (e.alt - e.y) * dt; } }

  flyHold(e, T, dt) { e.y += (e.alt + Math.sin(this.time * 1.5 + e.id) * 0.5 - e.y) * Math.min(1, dt * 1.5); }

  meleeHit(e, range) {
    for (const p of this.alivePlayers()) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < range) {
      this.hurtPlayer(p, e.def.dmg * e.dmgMul, e.def.name);
      if (p.thorns) this.damageEnemy(e, p.thorns, p.id, 4);
    }
  }

  ai(e, T, d, dx, dz, dt, slowK) {
    const def = e.def, sp = e.speed * slowK;
    const ux = dx / d, uz = dz / d;
    switch (def.ai) {
      case 'chaser': case 'lurker': {
        this.face(e, T.head.x, T.head.z, dt);
        if (d < def.range && e.cool <= 0) this.setWind(e, def.windup, 'melee', () => { this.meleeHit(e, def.range + 0.6); e.cool = 0.9 + Math.random() * 0.6; });
        else if (d > def.range * 0.8) this.moveDir(e, ux, uz, sp, dt);
        break;
      }
      case 'hopper': {
        this.face(e, T.head.x, T.head.z, dt, 10);
        e.hopT -= dt;
        if (d < def.range && e.cool <= 0) this.setWind(e, def.windup, 'melee', () => { this.meleeHit(e, def.range + 0.5); e.cool = 0.8 + Math.random() * 0.5; });
        else if (e.hopT <= 0) { e.hopT = 0.55; const side = (Math.random() - 0.5) * 1.2; e.vx = (ux - uz * side) * sp * 1.6; e.vz = (uz + ux * side) * sp * 1.6; }
        if (e.hopT > 0.25 && d > def.range * 0.7) { e.x += e.vx * dt; e.z += e.vz * dt; e.mv = 1; }
        break;
      }
      case 'pouncer': {
        this.face(e, T.head.x, T.head.z, dt);
        if (d > 6.5) this.moveDir(e, ux, uz, sp, dt);
        else if (e.cool <= 0) {
          this.setWind(e, def.windup, 'pounce', () => {
            const fx = e.x, fz = e.z, tx = T.head.x - ux * 0.4, tz = T.head.z - uz * 0.4;
            let t = 0;
            this.setActive(e, 0.55, (dt2) => { t += dt2 / 0.55; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.y = Math.sin(Math.min(1, t) * Math.PI) * 1.6; },
              () => { e.y = 0; this.meleeHit(e, 1.5); e.cool = 1.6 + Math.random(); this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 1.2 }); });
          });
        } else this.moveDir(e, -uz, ux, sp * 0.6, dt);
        break;
      }
      case 'charger': {
        this.face(e, T.head.x, T.head.z, dt);
        if (def.proj && d > 8 && e.cool <= 0 && Math.random() < 0.5) {
          this.setWind(e, 0.6, 'spike', () => { for (let i = -1; i <= 1; i++) this.aimStraight('spike', e.x, 1.8, e.z, T.head.x, T.head.y - 0.2, T.head.z, 13, { dmg: def.dmg * e.dmgMul * 0.5, src: def.name }, i * 0.18); e.cool = 2.5; });
        } else if (d < 10 && d > 2.5 && e.cool <= 0) {
          this.setWind(e, def.windup, 'charge', () => {
            const cx = ux, cz = uz; e.hitOnce = new Set();
            this.setActive(e, 1.1, (dt2) => {
              e.x += cx * 10 * dt2; e.z += cz * 10 * dt2; e.mv = 1;
              for (const p of this.alivePlayers()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.z - e.z) < def.radius + 0.7) { e.hitOnce.add(p.id); this.hurtPlayer(p, def.dmg * e.dmgMul, def.name); }
              if (e.bumped) e.stT = 0;
            }, () => { e.cool = 2 + Math.random(); });
          });
          e.faceLock = false;
        } else if (d > 2.0) this.moveDir(e, ux, uz, sp, dt);
        else if (e.cool <= 0) this.setWind(e, 0.5, 'melee', () => { this.meleeHit(e, def.range + 0.6); e.cool = 1.2; });
        break;
      }
      case 'gazer': {
        this.face(e, T.head.x, T.head.z, dt, 3);
        if (d < 11 && e.cool <= 0) {
          const ax = e.x, az = e.z;
          this.io.emit({ t: 'fx', k: 'line', a: [r2(ax), 0.8, r2(az)], b: [r2(ax + ux * 12), 1.2, r2(az + uz * 12)], d: def.windup, id: e.id });
          const bx = ux, bz = uz;
          this.setWind(e, def.windup, 'gaze', () => {
            this.io.emit({ t: 'fx', k: 'beam', a: [r2(e.x), 0.9, r2(e.z)], b: [r2(e.x + bx * 12), 1.3, r2(e.z + bz * 12)], c: 0xffe040 });
            for (const p of this.alivePlayers()) {
              const px = p.head.x - e.x, pz = p.head.z - e.z, t = px * bx + pz * bz;
              if (t > 0 && t < 12 && Math.abs(px * bz - pz * bx) < 0.8) this.hurtPlayer(p, def.dmg * e.dmgMul, 'Basiliskenblick', { slow: 2.5 });
            }
            e.cool = 2.8 + Math.random();
          });
        } else if (d > 7) this.moveDir(e, ux, uz, sp, dt);
        else this.moveDir(e, -uz, ux, sp * 0.5, dt);
        break;
      }
      case 'ranged': {
        this.face(e, T.head.x, T.head.z, dt);
        const want = 7.5;
        const radial = d > want + 1.5 ? 1 : d < want - 2 ? -1 : 0;
        e.strafe ??= Math.random() < 0.5 ? 1 : -1;
        if (Math.random() < dt * 0.3) e.strafe *= -1;
        if (e.cool <= 0 && d < def.range + 3) {
          this.setWind(e, def.windup, 'shoot', () => {
            this.aimArc(def.proj, e.x, 0.6, e.z, T.head.x + (Math.random() - 0.5), 0, T.head.z + (Math.random() - 0.5), 1.1, { dmg: def.dmg * e.dmgMul, src: def.name });
            e.cool = 2.4 + Math.random() * 1.2;
          });
        } else this.moveDir(e, ux * radial - uz * e.strafe * 0.6, uz * radial + ux * e.strafe * 0.6, sp, dt);
        break;
      }
      case 'wisp': {
        e.y += (e.alt + Math.sin(this.time * 2 + e.id) * 0.3 - e.y) * dt * 2;
        this.face(e, T.head.x, T.head.z, dt);
        e.tele = (e.tele ?? 4 + Math.random() * 3) - dt;
        if (e.tele <= 0) {
          e.tele = 5 + Math.random() * 3;
          const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 3;
          const p = { x: T.head.x + Math.cos(a) * r, z: T.head.z + Math.sin(a) * r }; resolveCollision(p, 0.4, this.layout.colliders);
          this.io.emit({ t: 'fx', k: 'blink', a: [r2(e.x), r2(e.y), r2(e.z)], b: [r2(p.x), r2(e.y), r2(p.z)], c: e.key === 'irrlichtBlau' ? 1 : 0 });
          e.x = p.x; e.z = p.z;
        } else if (e.cool <= 0 && d < def.range) {
          this.setWind(e, def.windup, 'shoot', () => { this.aimStraight(def.proj, e.x, e.y, e.z, T.head.x, T.head.y - 0.1, T.head.z, 7, { dmg: def.dmg * e.dmgMul, src: def.name }); e.cool = 2.2 + Math.random(); });
        } else if (d > 8) this.moveDir(e, dx, dz, e.speed * slowK, dt);
        else if (d < 5) this.moveDir(e, -dx, -dz, e.speed * slowK, dt);
        break;
      }
      case 'flyer': this.flyerAI(e, T, d, dt, slowK); break;
    }
  }

  flyerAI(e, T, d, dt, slowK) {
    const def = e.def;
    // Kreisen
    e.ang += dt * (def.speed / 7) * slowK;
    const rad = def.ranged ? 8 : 6;
    const tx = T.head.x + Math.cos(e.ang) * rad, tz = T.head.z + Math.sin(e.ang) * rad;
    const mx = tx - e.x, mz = tz - e.z, ml = Math.hypot(mx, mz);
    if (ml > 0.3) { e.x += mx / ml * Math.min(ml * 2, e.speed * slowK) * dt; e.z += mz / ml * Math.min(ml * 2, e.speed * slowK) * dt; }
    e.rot = Math.atan2(mx, mz);
    this.flyHold(e, T, dt);
    e.mv = 1;
    if (e.cool > 0 || d > 16) return;
    if (def.ranged) {
      this.setWind(e, def.windup, 'shoot', () => {
        const n = def.proj === 'feather' ? 3 : 1;
        for (let i = 0; i < n; i++) this.aimStraight(def.proj, e.x, e.y, e.z, T.head.x, T.head.y - 0.1, T.head.z, def.proj === 'star' ? 6 : 12, { dmg: def.dmg * e.dmgMul, src: def.name, homing: def.proj === 'star' ? 1.2 : 0, life: 5 }, (i - (n - 1) / 2) * 0.15);
        e.cool = 2.6 + Math.random() * 1.4;
      });
      this.face(e, T.head.x, T.head.z, dt, 20);
    } else {
      this.setWind(e, def.windup, 'dive', () => {
        const sx = e.x, sy = e.y, sz = e.z;
        let ddx = T.head.x - sx, ddy = T.head.y - 0.2 - sy, ddz = T.head.z - sz; const dl = Math.hypot(ddx, ddy, ddz) || 1;
        const v = 11; ddx /= dl; ddy /= dl; ddz /= dl;
        e.hitOnce = new Set();
        const dur = Math.min(1.4, dl / v + 0.35);
        this.setActive(e, dur, (dt2) => {
          e.x += ddx * v * dt2; e.y = Math.max(0.6, e.y + ddy * v * dt2); e.z += ddz * v * dt2;
          e.rot = Math.atan2(ddx, ddz);
          for (const p of this.alivePlayers()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.y - 0.2 - e.y, p.head.z - e.z) < def.radius + 0.75) { e.hitOnce.add(p.id); this.hurtPlayer(p, def.dmg * e.dmgMul, def.name); if (p.thorns) this.damageEnemy(e, p.thorns, p.id, 4); }
        }, () => { e.cool = 2.4 + Math.random() * 1.5; });
      });
    }
  }

  // ------------------------------------------------------------ Boss-KI
  bossAI(e, T, d, dx, dz, dt, slowK) {
    const def = e.def, ux = dx / d, uz = dz / d;
    const L = this.layout;
    // Bewegung zwischen den Angriffen
    if (def.fly && e.flyNow) {
      e.ang += dt * 0.6;
      const tx = L.lair.x + Math.cos(e.ang) * 7, tz = L.lair.z + Math.sin(e.ang) * 7;
      const mx = tx - e.x, mz = tz - e.z, ml = Math.hypot(mx, mz);
      if (ml > 0.2) { e.x += mx / ml * Math.min(ml * 2, e.speed) * dt; e.z += mz / ml * Math.min(ml * 2, e.speed) * dt; e.mv = 1; }
      e.y += (e.alt - e.y) * Math.min(1, dt * 1.5);
      this.face(e, T.head.x, T.head.z, dt, 3);
    } else {
      this.face(e, T.head.x, T.head.z, dt, 3);
      if (d > 4.5 && Math.hypot(e.x - L.lair.x, e.z - L.lair.z) < 16) this.moveDir(e, ux, uz, e.speed * slowK, dt);
      else if (Math.hypot(e.x - L.lair.x, e.z - L.lair.z) >= 16) this.moveDir(e, L.lair.x - e.x, L.lair.z - e.z, e.speed, dt);
      if (!e.burrowed) e.y += (0 - e.y) * Math.min(1, dt * 3);
      if (def.fly && !e.flyNow && e.st === 1) e.flyNow = true;
    }
    e.phaseT -= dt;
    if (e.phaseT > 0) return;
    e.phaseT = 2.2 + Math.random() * 1.2 - Math.min(1, this.depth * 0.3);
    const atk = def.attacks[e.bossI++ % def.attacks.length];
    const dmg = def.dmg * e.dmgMul;
    const players = this.alivePlayers();
    const randP = () => players[Math.floor(Math.random() * players.length)] || T;
    const hy = e.y + e.hc + 0.8;
    switch (atk) {
      case 'webs': this.setWind(e, 0.7, atk, () => { for (let i = -2; i <= 2; i++) this.aimStraight('web', e.x, 1.4, e.z, T.head.x, T.head.y - 0.3, T.head.z, 10, { dmg: dmg * 0.5, src: 'Spinnennetz' }, i * 0.14); }); break;
      case 'brood': this.setWind(e, 0.9, atk, () => { const n = Math.min(3, 7 - this.enemies.filter(o => o.key === 'brut' && o.st !== 5).length); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.spawn('brut', e.x + Math.cos(a) * 3, e.z + Math.sin(a) * 3, 'burrow'); } }); break;
      case 'pounce': this.setWind(e, 0.8, atk, () => {
        const fx = e.x, fz = e.z, tx = T.head.x, tz = T.head.z; let t = 0;
        this.io.emit({ t: 'fx', k: 'ring', x: r2(tx), z: r2(tz), r: 3.2, d: 0.7, c: 0 });
        this.setActive(e, 0.7, (dt2) => { t += dt2 / 0.7; e.x = fx + (tx - fx) * t; e.z = fz + (tz - fz) * t; e.y = Math.sin(Math.min(1, t) * Math.PI) * 3; },
          () => { e.y = 0; for (const p of players) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 3.2) this.hurtPlayer(p, dmg, def.name); this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.2 }); });
      }); break;
      case 'volley': this.setWind(e, 0.8, atk, () => { for (let k = 0; k < 3; k++) { const P = randP(); this.aimStraight('orb', e.x + (k - 1) * 1.4 * Math.cos(e.rot), e.y + 3.6, e.z - (k - 1) * 1.4 * Math.sin(e.rot), P.head.x, P.head.y - 0.2, P.head.z, 8, { dmg: dmg * 0.55, src: def.name }); } }); break;
      case 'bite': if (d < 6) this.setWind(e, 0.8, atk, () => { for (const p of players) { const px = p.head.x - e.x, pz = p.head.z - e.z; if (Math.hypot(px, pz) < 5.5 && (px * Math.sin(e.rot) + pz * Math.cos(e.rot)) > 0) this.hurtPlayer(p, dmg, def.name); } this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x + Math.sin(e.rot) * 3), z: r2(e.z + Math.cos(e.rot) * 3), r: 2.5 }); }); else e.phaseT = 0.2; break;
      case 'poisonRain': case 'fireRain': this.setWind(e, 1.0, atk, () => {
        const kind = atk === 'poisonRain' ? 'poison' : 'fire';
        for (let k = 0; k < 6; k++) { const P = randP(); const tx = P.head.x + (Math.random() - 0.5) * 6, tz = P.head.z + (Math.random() - 0.5) * 6; this.io.emit({ t: 'fx', k: 'ring', x: r2(tx), z: r2(tz), r: 1.6, d: 1.3, c: kind === 'fire' ? 1 : 2 }); this.aimArc(kind, e.x, hy, e.z, tx, 0, tz, 1.3, { dmg: dmg * 0.5, src: def.name }); }
      }); break;
      case 'dive': this.flyerDiveBoss(e, T, dmg); break;
      case 'feathers': this.setWind(e, 0.7, atk, () => { for (let i = -3; i <= 3; i++) this.aimStraight('feather', e.x, e.y + 1, e.z, T.head.x, T.head.y - 0.2, T.head.z, 13, { dmg: dmg * 0.4, src: def.name }, i * 0.12); }); break;
      case 'gust': this.setWind(e, 0.8, atk, () => { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; this.spawn('rabe', e.x + Math.cos(a) * 6, e.z + Math.sin(a) * 6, 'sky'); } }); break;
      case 'breath': {
        e.flyNow = false;
        this.setWind(e, 1.0, atk, () => {
          const kind = 'breath'; const c = e.key === 'sternendrache' ? 'Sternenatem' : 'Feueratem';
          let tt = 0;
          this.setActive(e, 1.7, (dt2) => {
            tt += dt2; this.face(e, T.head.x, T.head.z, dt2, 1.5);
            if (tt > 0.09) { tt = 0; const hx = e.x + Math.sin(e.rot) * 3.2, hz = e.z + Math.cos(e.rot) * 3.2; this.aimStraight(kind, hx, e.y + 2.2, hz, hx + Math.sin(e.rot) * 10, 0.6, hz + Math.cos(e.rot) * 10, 12, { dmg: dmg * 0.22, src: c, life: 1.1 }, (Math.random() - 0.5) * 0.35); }
          }, () => { if (e.def.fly) e.flyNow = true; });
        });
        break;
      }
      case 'stomp': e.flyNow = false; this.io.emit({ t: 'fx', k: 'ring', x: r2(e.x), z: r2(e.z), r: 5, d: 1.1, c: 1 }); this.setWind(e, 1.1, atk, () => { for (const p of players) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 5) this.hurtPlayer(p, dmg, def.name); this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 5 }); e.flyNow = !!def.fly; }); break;
      case 'burrow': {
        e.burrowed = true;
        this.setActive(e, 2.8, (dt2) => {
          e.y += (-3.5 - e.y) * Math.min(1, dt2 * 4);
          if (e.stT > 1.3) { const mx = T.head.x - e.x, mz = T.head.z - e.z, ml = Math.hypot(mx, mz); if (ml > 0.3) { e.x += mx / ml * Math.min(ml, 9 * dt2); e.z += mz / ml * Math.min(ml, 9 * dt2); } }
          else if (!e.ringed) { e.ringed = true; this.io.emit({ t: 'fx', k: 'ring', x: r2(e.x), z: r2(e.z), r: 3.6, d: 1.2, c: 3 }); }
        }, () => {
          e.burrowed = false; e.ringed = false; e.y = 0;
          for (const p of players) if (Math.hypot(p.head.x - e.x, p.head.z - e.z) < 3.6) this.hurtPlayer(p, dmg * 1.1, def.name);
          this.io.emit({ t: 'fx', k: 'thud', x: r2(e.x), z: r2(e.z), r: 3.6 });
        });
        break;
      }
      case 'spikes': this.setWind(e, 0.9, atk, () => { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; this.shoot('crystal', e.x, 1.2, e.z, Math.cos(a) * 10, 0, Math.sin(a) * 10, { dmg: dmg * 0.45, src: def.name, life: 2.5 }); } }); break;
      case 'meteors': this.setWind(e, 1.0, atk, () => {
        for (let k = 0; k < 5; k++) { const P = randP(); const tx = P.head.x + (k ? (Math.random() - 0.5) * 7 : 0), tz = P.head.z + (k ? (Math.random() - 0.5) * 7 : 0); this.io.emit({ t: 'fx', k: 'meteor', x: r2(tx), z: r2(tz), r: 2.6, d: 1.3, c: 2 }); this.later(1.3, () => { for (const p of this.alivePlayers()) if (Math.hypot(p.head.x - tx, p.head.z - tz) < 2.6) this.hurtPlayer(p, dmg * 0.8, 'Sternschnuppe'); }); }
      }); break;
      case 'stars': this.setWind(e, 0.8, atk, () => { for (let k = 0; k < 5; k++) { const a = e.rot + (k - 2) * 0.5; this.shoot('star', e.x, e.y + 2, e.z, Math.sin(a) * 5, 1, Math.cos(a) * 5, { dmg: dmg * 0.4, src: def.name, homing: 1.1, life: 6 }); } }); break;
    }
  }

  flyerDiveBoss(e, T, dmg) {
    this.setWind(e, 0.7, 'dive', () => {
      const sx = e.x, sy = e.y, sz = e.z;
      let ddx = T.head.x - sx, ddy = T.head.y - 0.5 - sy, ddz = T.head.z - sz; const dl = Math.hypot(ddx, ddy, ddz) || 1;
      const v = 14; ddx /= dl; ddy /= dl; ddz /= dl; e.hitOnce = new Set();
      this.setActive(e, Math.min(1.6, dl / v + 0.4), (dt2) => {
        e.x += ddx * v * dt2; e.y = Math.max(0.5, e.y + ddy * v * dt2); e.z += ddz * v * dt2; e.rot = Math.atan2(ddx, ddz);
        for (const p of this.alivePlayers()) if (!e.hitOnce.has(p.id) && Math.hypot(p.head.x - e.x, p.head.y - e.y - 1.2, p.head.z - e.z) < 2.2) { e.hitOnce.add(p.id); this.hurtPlayer(p, dmg, e.def.name); }
      });
    });
  }

  // ------------------------------------------------------------ Zauber der Spieler
  onCast(pid, slot, msg) {
    const m = msg.m || {};
    const D = (m.d || 1) * (1 + 0.08 * (this.team.level - 1));
    const [ox, oy, oz] = msg.o, [dx, dy, dz] = msg.d;
    const H = m.h || 1;
    switch (msg.s) {
      case 'pfeil': {
        const n = 1 + (m.ms || 0);
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 0.09, c = Math.cos(a), s = Math.sin(a);
          this.shoot('missile', ox, oy, oz, (dx * c - dz * s) * 22, dy * 22, (dx * s + dz * c) * 22, { owner: pid, slot, dmg: 12 * D, homing: 5 * H, pierce: m.pi || 0, cid: msg.cid + '_' + i, life: 2.5 });
        }
        break;
      }
      case 'feuer': this.shoot('fireball', ox, oy, oz, dx * 15, dy * 15, dz * 15, { owner: pid, slot, dmg: 35 * D, homing: 2 * H, radius: 2.4 * (m.fr || 1), split: m.fs || 0, cid: msg.cid + '_0', life: 3 }); break;
      case 'blitz': {
        const first = this.findTarget(ox, oy, oz, dx, dy, dz, 0.5, 32);
        const pts = [[r2(ox), r2(oy), r2(oz)]];
        if (!first) pts.push([r2(ox + dx * 14), r2(oy + dy * 14), r2(oz + dz * 14)]);
        else {
          const hit = [first]; let cur = first;
          while (hit.length < 3 + (m.ch || 0)) {
            let best = null, bd = 7.5;
            for (const e of this.enemies) { if (e.st === 5 || e.burrowed || hit.includes(e)) continue; const d = Math.hypot(e.x - cur.x, e.z - cur.z); if (d < bd) { bd = d; best = e; } }
            if (!best) break; hit.push(best); cur = best;
          }
          let dmg = 32 * D;
          for (const e of hit) { pts.push([r2(e.x), r2(e.y + e.hc), r2(e.z)]); this.damageEnemy(e, dmg, pid, 2); dmg *= 0.78; }
        }
        this.io.emit({ t: 'fx', k: 'bolt', pts, pid });
        break;
      }
      case 'frost': {
        const cosMax = Math.cos(0.66);
        const fz = m.fz || 1;
        for (const e of this.enemies) {
          if (e.st === 5) continue;
          const cx = e.x - ox, cy = e.y + e.hc - oy, cz = e.z - oz, d = Math.hypot(cx, cy, cz);
          if (d < 9.5 && (cx * dx + cy * dy + cz * dz) / d > cosMax) this.damageEnemy(e, 22 * D * fz, pid, 3, { slow: 3.5 * fz });
        }
        for (const p of this.projectiles) { if (p.owner) continue; const cx = p.x - ox, cy = p.y - oy, cz = p.z - oz, d = Math.hypot(cx, cy, cz); if (d < 9.5 && (cx * dx + cy * dy + cz * dz) / d > cosMax) p.dead = true; }
        this.io.emit({ t: 'fx', k: 'frost', o: msg.o, d: msg.d, pid });
        break;
      }
      case 'heil': this.io.emit({ t: 'fx', k: 'heal', pid }); break;
      case 'meteor': {
        let tx, tz;
        const e = this.findTarget(ox, oy, oz, dx, dy, dz, 0.35, 35);
        if (e) { tx = e.x; tz = e.z; }
        else if (dy < -0.03) { const t = Math.min(25, -oy / dy); tx = ox + dx * t; tz = oz + dz * t; }
        else { const l = Math.hypot(dx, dz) || 1; tx = ox + dx / l * 12; tz = oz + dz / l * 12; }
        const strikes = [[tx, tz, 3.8, 95]];
        for (let i = 0; i < (m.mx || 0); i++) { const a = Math.random() * 6.28, r = 2.5 + Math.random() * 2.5; strikes.push([tx + Math.cos(a) * r, tz + Math.sin(a) * r, 2, 35]); }
        strikes.forEach(([x, z, r, dmg], i) => {
          const delay = 1.0 + i * 0.25;
          this.io.emit({ t: 'fx', k: 'meteor', x: r2(x), z: r2(z), r, d: delay, c: 0 });
          this.later(delay, () => this.explode(x, 0.5, z, r, dmg * D, pid, 1, null, 0));
        });
        break;
      }
    }
  }

  snapshot() {
    return {
      e: this.enemies.map(e => [e.id, e.ki, r2(e.x), r2(e.y), r2(e.z), r2(e.rot), Math.max(0, Math.round(e.hp / e.maxHp * 100)), e.st, Math.round(e.wind * 100), e.flyNow ? 1 : 0, e.slowT > 0 ? 1 : 0, e.mv ? 1 : 0, e.burrowed ? 1 : 0]),
      p: this.projectiles.map(p => [p.id, p.ki, r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), p.slot, p.cid || 0]),
    };
  }

  // Bewegungs-Flag wird pro Frame zurückgesetzt (nach dem Schnappschuss)
  clearFlags() { for (const e of this.enemies) e.mv = 0; }
}
