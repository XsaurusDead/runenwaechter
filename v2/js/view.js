// Darstellung der Simulation: animierte Kreaturen, Geschosse, Beute, Truhen, Zonen, Effekte.
import * as THREE from 'three';
import { GLOW, makeTextSprite } from './fx.js';
import { spawnCreature, instantiate } from './assets.js';
import { ENEMY_KEYS, ENEMIES, PROJ_KEYS, PICK_KEYS } from './sim.js';
import { RARITY, ELEMENT, SPELLS } from './spells.js';
import { sfx } from './audio.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
function glow(color, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity })); s.scale.setScalar(size); return s; }
const lerpAngle = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

// Größe und Animationen je Kreatur. clips: idle, walk, run, attack, death
const LOOK = {
  wolf: { s: 0.36, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', bar: 1.25, tint: 0x8a8f98 },
  spider: { s: 0.28, idle: 'Idle', walk: 'Walk', run: 'Walk', attack: 'Attack', jump: 'Jump', death: 'Death', bar: 0.95, runSpeed: 1.8 },
  wasp: { s: 0.22, idle: 'Flying', walk: 'Flying', run: 'Flying', attack: 'Attack', death: 'Death', bar: 0.7 },
  snake: { s: 0.3, idle: 'Idle', walk: 'Walk', run: 'Walk', attack: 'Attack', death: null, bar: 1.1 },
  rat: { s: 0.11, idle: 'Idle', walk: 'Walk', run: 'Run', attack: 'Attack', death: 'Death', bar: 0.5 },
  orc: { s: 1.0, idle: 'Idle', walk: 'Walk', run: 'Run', attack: 'Weapon', attacks: ['Weapon', 'Jump', 'Punch', 'Jump_Idle'], death: 'Death', hit: 'HitReact', bar: 0, tint: 0xffffff },
  deer: { s: 0.34, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack_Headbutt', death: 'Death', graze: 'Eating', bar: 1.6 },
  stag: { s: 0.44, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack_Headbutt', death: 'Death', graze: 'Eating', bar: 2.0 },
  fox: { s: 0.2, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', bar: 0.7 },
  frog: { s: 0.09, idle: 'Idle', walk: 'Jump', run: 'Jump', attack: 'Attack', death: 'Death', bar: 0.4 },
};
const DMG_COLORS = ['#ffe9c0', '#ffb060', '#9fd0ff', '#c8f6ff', '#9aff7a', '#d09aff'];
const PROJ_LOOK = { glut: [0xff7a20, 0.5, 2], eis: [0xa8ecff, 0.4, 1], feuerball: [0xff7a20, 1.0, 4], funke: [0xffa040, 0.5, 2], lanze: [0x8fe4ff, 0.6, 2], schatten: [0xa060e0, 0.6, 2], arkan: [0xd09aff, 0.45, 1], gift: [0x9aff3a, 0.9, 2], fels: [0x8a7a6a, 0, 0] };

export class View {
  constructor(ctx, layout, world) {
    this.ctx = ctx; this.scene = ctx.scene; this.L = layout; this.world = world;
    this.enemies = new Map(); this.projs = new Map(); this.predicted = new Map(); this.picks = new Map(); this.zones = [];
    this.time = 0; this.bossId = null; this.buffs = [];
    const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    this.shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
    this.shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.barGeo = new THREE.PlaneGeometry(1, 0.09).translate(0.5, 0, 0);
    this.buildChests();
  }

  buildChests() {
    this.chests = {};
    const H = this.L.heightAt;
    for (const c of [...this.L.chests, this.L.bossChest]) {
      const g = new THREE.Group(); g.position.set(c.x, c.y ?? H(c.x, c.z), c.z); g.rotation.y = c.rot;
      const shut = instantiate('Truhe_Zu'), open = instantiate('Truhe_Offen'); open.visible = false; g.add(shut, open);
      const boss = c.id === this.L.bossChest.id;
      const gl = glow(boss ? 0xff4040 : 0xffd060, 1.5, 0.7); gl.position.y = 0.6; g.add(gl);
      this.scene.add(g);
      this.chests[c.id] = { g, shut, open, gl, opened: false, locked: boss };
    }
  }

  // ------------------------------------------------------------ Schnappschuss
  applySnapshot(s) {
    const seen = new Set();
    for (const a of s.e) {
      const [id, ki, x, y, z, rot, hp, st, wind, flags, atk] = a;
      seen.add(id);
      let v = this.enemies.get(id);
      if (!v) v = this.createEnemy(id, ENEMY_KEYS[ki], x, y, z, rot);
      v.tx = x; v.ty = y; v.tz = z; v.trot = rot; v.hp = hp; v.st = st; v.wind = wind / 100; v.mv = flags & 1; v.slow = !!(flags & 2); v.run = !!(flags & 4); v.stun = !!(flags & 8); v.atk = atk; v.missing = 0;
    }
    for (const [id, v] of this.enemies) if (!seen.has(id) && v.gone == null) { v.missing = (v.missing || 0) + 1; if (v.missing > 3) v.gone = v.dead ? 1.2 : 0.01; }
    const pseen = new Set(), mySlot = this.ctx.mySlot();
    for (const a of s.p) {
      const [id, ki, x, y, z, vx, vy, vz, slot, cid] = a;
      pseen.add(id);
      let v = this.projs.get(id);
      if (!v) { if (cid && slot === mySlot && this.predicted.has(cid)) { v = this.predicted.get(cid); this.predicted.delete(cid); } else v = this.createProj(PROJ_KEYS[ki], x, y, z); this.projs.set(id, v); }
      v.sx = x; v.sy = y; v.sz = z; v.vx = vx; v.vy = vy; v.vz = vz;
    }
    for (const [id, v] of this.projs) if (!pseen.has(id)) { this.scene.remove(v.mesh); this.projs.delete(id); }
    const kseen = new Set();
    for (const a of s.k) {
      const [id, ki, x, y, z, q, sp] = a; kseen.add(id);
      let v = this.picks.get(id);
      if (!v) { v = this.createPick(PICK_KEYS[ki], q, sp); v.mesh.position.set(x, y, z); this.picks.set(id, v); }
      v.tx = x; v.ty = y; v.tz = z;
    }
    for (const [id, v] of this.picks) if (!kseen.has(id)) { this.scene.remove(v.mesh); this.picks.delete(id); }
  }

  createEnemy(id, key, x, y, z, rot) {
    const look = LOOK[key], def = ENEMIES[key];
    const c = spawnCreature(key);
    const root = new THREE.Group(); root.add(c.root); c.root.scale.setScalar(look.s);
    root.position.set(x, y, z); root.rotation.y = rot;
    const sh = new THREE.Mesh(this.shadowGeo, this.shadowMat); sh.scale.set(def.radius * 3.2, 1, def.radius * 3.2); sh.position.y = 0.04; sh.renderOrder = 1; root.add(sh);
    const v = { id, key, def, look, root, model: c.root, mixer: c.mixer, actions: c.actions, mats: c.mats, sh, cur: null, tx: x, ty: y, tz: z, trot: rot, hp: 100, st: 8, t: Math.random() * 10, flashT: 0, tint: -1, lastSt: -1, grazeT: Math.random() * 8 };
    for (const m of c.mats) m.userData.base = m.emissive.clone();
    if (look.bar) {
      const w = 0.8, bar = new THREE.Group();
      const bg = new THREE.Mesh(this.barGeo, basic(0x1a0808, { transparent: true, opacity: 0.75, depthWrite: false })); bg.scale.x = w; bg.position.x = -w / 2;
      const fill = new THREE.Mesh(this.barGeo, basic(0xe33a3a, { depthWrite: false })); fill.scale.x = w; fill.position.set(-w / 2, 0, 0.002);
      bar.add(bg, fill); bar.visible = false; bar.position.y = look.bar + 0.35; root.add(bar);
      v.bar = bar; v.fill = fill; v.barW = w;
    }
    if (def.boss) this.bossId = id;
    this.play(v, look.idle, 0);
    this.scene.add(root);
    this.enemies.set(id, v);
    return v;
  }

  play(v, name, fade = 0.18, once = false, speed = 1) {
    const a = v.actions[name]; if (!a || v.cur === a && !once) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed;
    if (v.cur && v.cur !== a) a.crossFadeFrom(v.cur, fade, false);
    a.play(); v.cur = a;
  }

  createProj(kind, x, y, z) {
    const [col, size, trail] = PROJ_LOOK[kind] || [0xffffff, 0.5, 1];
    const mesh = new THREE.Group();
    if (kind === 'fels') mesh.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), new THREE.MeshLambertMaterial({ color: 0x7a6a60, flatShading: true })));
    else if (kind === 'lanze') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.7, 5).rotateX(Math.PI / 2), basic(0xd8f6ff)); mesh.add(m); mesh.userData.orient = true; mesh.add(glow(col, size)); }
    else { mesh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.14, 1), basic(kind === 'gift' ? 0x4a8a1a : 0xffffff))); mesh.add(glow(col, size)); }
    mesh.position.set(x, y, z); this.scene.add(mesh);
    return { mesh, kind, col, trail, x, y, z, sx: x, sy: y, sz: z, vx: 0, vy: 0, vz: 0, g: kind === 'gift' || kind === 'fels' || kind === 'funke' ? 9.8 : 0 };
  }
  // Eigener Zauber sofort sichtbar, bevor der Host antwortet
  predict(cid, kind, origin, vel) { const v = this.createProj(kind, origin.x, origin.y, origin.z); v.vx = vel.x; v.vy = vel.y; v.vz = vel.z; v.predT = 0.6; this.predicted.set(cid, v); }

  createPick(kind, q, spell) {
    const mesh = new THREE.Group();
    let col = 0xffffff;
    if (kind === 'trank') { const p = instantiate('Trank'), k = instantiate('Trank_Korken'); p.add(k); p.scale.setScalar(1.5); mesh.add(p); col = 0xff4a5a; mesh.add(glow(col, 0.7, 0.8)); }
    else if (kind === 'rolle') { const r = instantiate('Zauberrolle'); r.scale.setScalar(1.3); mesh.add(r); col = RARITY[q].color; const g = glow(col, 1.3, 0.9); mesh.add(g); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 3.2, 6, 1, true).translate(0, 1.6, 0), basic(col, { transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); mesh.add(beam); }
    else if (kind === 'schluessel') { const k = instantiate('KeyGold'); k.scale.setScalar(7); k.rotation.x = Math.PI / 2; mesh.add(k); col = 0xffd040; mesh.add(glow(col, 1.8)); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.3, 14, 6, 1, true).translate(0, 7, 0), basic(col, { transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); mesh.add(beam); }
    else { const c = instantiate('Muenze'); c.scale.setScalar(0.3); mesh.add(c); col = 0xffc83a; mesh.add(glow(col, 0.6, 0.8)); }
    this.scene.add(mesh);
    return { mesh, kind, col };
  }

  // ------------------------------------------------------------ Ereignisse
  handle(ev) {
    const { fx, texts, beams } = this.ctx;
    switch (ev.t) {
      case 'dmg':
        for (const [id, a, c] of ev.l) { const v = this.enemies.get(id); if (!v) continue; v.flashT = 0.12; if (v.look.hit && v.st !== 2 && v.st !== 3) v.hitT = 0.3; const p = v.root.position.clone(); p.y += (v.look.bar || 3) + 0.4; p.x += (Math.random() - 0.5) * 0.4; texts.add(String(a), p, DMG_COLORS[c] || '#fff', v.def.boss ? 0.5 : 0.3); if (v.bar) v.bar.visible = true; }
        sfx('hit'); break;
      case 'kill': { const v = this.enemies.get(ev.id); if (v) { v.dead = true; sfx(v.def.boss ? 'explode' : 'enemyDie'); } break; }
      case 'boss': this.bossId = ev.st === 'fight' ? ev.id : null; if (ev.st === 'fight') sfx('slamWarn'); break;
      case 'zn': this.addZone(ev); break;
      case 'obj':
        if (ev.k === 'chest') { const c = this.chests[ev.id]; if (c && !c.opened) { c.opened = true; c.shut.visible = false; c.open.visible = true; c.gl.visible = false; sfx('chest'); fx.emit(c.g.position.clone().add(V(0, 0.7, 0)), 50, 0xffd060, { speed: 3, life: 1, gravity: 2 }); } }
        else if (ev.k === 'unlock') { const c = this.chests[ev.id]; if (c) { c.locked = false; c.gl.material.color.set(0xffd060); } }
        else if (ev.k === 'gate') { this.world.setGateOpen(true); sfx('portal'); }
        break;
      case 'fx': this.fxEvent(ev); break;
    }
  }

  fxEvent(ev) {
    const { fx, beams } = this.ctx;
    const P = (a) => V(a[0], a[1], a[2]);
    const H = this.L.heightAt;
    switch (ev.k) {
      case 'boom': { const pos = V(ev.x, ev.y, ev.z), r = ev.r, col = ELEMENT[ev.el]?.color ?? 0xff7a20; fx.emit(pos, Math.round(40 * r), col, { speed: 3.5 * r, life: 0.7, gravity: -0.5, drag: 3 }); fx.emit(pos, Math.round(14 * r), 0xfff0c0, { speed: 2 * r, life: 0.4, drag: 3 }); fx.emit(pos, Math.round(8 * r), 0x554433, { speed: r, life: 1.2, gravity: -0.8, drag: 1 }); this.ctx.flash(pos, col, 0.25); sfx('explode'); if (r > 3 && this.near(pos, 16)) this.ctx.shake(0.4); break; }
      case 'bolt': for (let i = 0; i < ev.pts.length - 1; i++) { const a = P(ev.pts[i]), b = P(ev.pts[i + 1]); beams.bolt(a, b, 0x7ab8ff, 0.03, 0.28, 9, 0.35); fx.emit(b, 22, 0x9ad0ff, { speed: 3, life: 0.4 }); } this.ctx.flash(P(ev.pts[0]), 0x9ad8ff, 0.12); if (ev.pid !== this.ctx.myId()) sfx('lightning'); break;
      case 'cone': { const o = P(ev.o), d = P(ev.d), col = ELEMENT[ev.el].color; for (let i = 0; i < 6; i++) fx.emit(o.clone().addScaledVector(d, 0.3 + i * 0.3), 22, i % 2 ? 0xffffff : col, { speed: ev.range * 1.25, dir: d, spread: 0.4, life: 0.7, drag: 2.2 }); if (ev.pid !== this.ctx.myId()) sfx(ev.el === 'feuer' ? 'fireball' : 'frost'); break; }
      case 'nova': { const col = ELEMENT[ev.el].color, y = H(ev.x, ev.z) + 0.3; const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.position.set(ev.x, y, ev.z); beams.mesh(ring, 0.45, (o, k) => { o.scale.setScalar(0.3 + k * ev.r); o.material.opacity = 0.9 * (1 - k); }); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; fx.emit(V(ev.x, y + 0.2, ev.z), 4, i % 2 ? 0xffffff : col, { speed: ev.r * 1.8, dir: V(Math.cos(a), 0.1, Math.sin(a)), spread: 0.12, life: 0.6, drag: 2.5 }); } sfx('frost'); break; }
      case 'meteor': case 'donner': {
        const y = H(ev.x, ev.z), target = V(ev.x, y, ev.z), radius = ev.r, delay = ev.d, thunder = ev.k === 'donner', color = thunder ? 0x9ad0ff : 0xff5a20;
        const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.22, radius, 40).rotateX(-Math.PI / 2), basic(color, { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
        ring.position.copy(target).setY(y + 0.08); beams.mesh(ring, delay, (o, k) => { o.material.opacity = 0.4 + 0.5 * Math.sin(k * 30) ** 2; });
        if (thunder) setTimeout(() => { beams.bolt(target.clone().setY(y + 30), target.clone().setY(y + 0.3), 0x9ad0ff, 0.12, 0.35, 12, 1.6); this.ctx.flash(target.clone().setY(y + 2), 0xbfe0ff, 0.3); sfx('lightning'); }, Math.max(0, delay - 0.05) * 1000);
        else { const start = target.clone().add(V(5, 24, 3)); const rock = new THREE.Group(); rock.add(new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.18, 0), basic(0xff6a20))); rock.add(glow(color, radius * 1.3)); beams.mesh(rock, delay, (o, k) => { o.position.lerpVectors(start, target, Math.min(1, k * k * 1.05)); o.rotation.x += 0.2; fx.emit(o.position, 4, Math.random() < 0.5 ? color : 0xffc040, { speed: 1, life: 0.6, spread: 0.8 }); }); sfx('meteorCall'); }
        break;
      }
      case 'ring': { const y = H(ev.x, ev.z) + 0.08; const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), basic(0xff4020, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 40).rotateX(-Math.PI / 2), basic(0xff4020, { transparent: true, opacity: 0.25, depthWrite: false })); const g = new THREE.Group(); g.add(ring, disc); g.position.set(ev.x, y, ev.z); beams.mesh(g, ev.d, (o, k) => { disc.scale.setScalar(Math.max(0.01, k)); }); sfx('slamWarn'); break; }
      case 'thud': { const p = V(ev.x, H(ev.x, ev.z) + 0.2, ev.z); fx.emit(p, Math.round(30 * ev.r), 0xa09080, { speed: 2.5 * ev.r, life: 0.7, gravity: 3, spread: 1 }); sfx('slam'); if (this.near(p, ev.r + 4)) this.ctx.shake(0.35); break; }
      case 'swing': fx.emit(V(ev.x, ev.y, ev.z), 24, 0xd8c8b0, { speed: 4, life: 0.35 }); sfx('fizzle'); break;
      case 'block': fx.emit(V(ev.x, ev.y, ev.z), 22, 0x9fe4ff, { speed: 3, life: 0.5 }); sfx('frost'); break;
      case 'roar': fx.emit(V(ev.x, ev.y, ev.z), 60, 0xff6030, { speed: 6, life: 0.8, drag: 2 }); sfx('ambush'); break;
      case 'howl': if (this.near(V(ev.x, 0, ev.z), 60)) sfx('ambush'); break;
      case 'buff': this.buffs.push({ pid: ev.pid, b: ev.b, t: ev.d, max: ev.d, mesh: null }); sfx(ev.b === 'schild' ? 'frost' : 'heal'); break;
    }
  }

  near(p, r) { return this.ctx.camera.getWorldPosition(V()).distanceTo(p) < r; }

  addZone(ev) {
    const col = ev.k === 'heil' ? 0x6aff8a : 0x9aff3a, y = this.L.heightAt(ev.x, ev.z) + 0.07;
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 28).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: ev.k === 'heil' ? 0.3 : 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.position.set(ev.x, y, ev.z); this.scene.add(mesh);
    this.zones.push({ mesh, t: ev.d, x: ev.x, y, z: ev.z, r: ev.r, col, heal: ev.k === 'heil' });
    if (ev.k === 'heil') sfx('heal');
  }

  // ------------------------------------------------------------ Pro Frame
  update(dt, players, camQuat) {
    this.time += dt;
    const fx = this.ctx.fx, k = 1 - Math.exp(-dt * 12), camPos = this.ctx.camera.getWorldPosition(V());
    for (const c of Object.values(this.chests)) c.g.visible = Math.hypot(c.g.position.x - camPos.x, c.g.position.z - camPos.z) < 45;
    for (const [id, v] of this.enemies) {
      v.t += dt;
      if (v.gone != null) { v.gone -= dt; v.model.position.y -= dt * 0.4; if (v.gone <= 0) { this.scene.remove(v.root); this.enemies.delete(id); } v.mixer.update(dt); continue; }
      v.root.position.x += (v.tx - v.root.position.x) * k; v.root.position.y += (v.ty - v.root.position.y) * k; v.root.position.z += (v.tz - v.root.position.z) * k;
      v.root.rotation.y = lerpAngle(v.root.rotation.y, v.trot, k);
      v.sh.position.y = this.L.heightAt(v.root.position.x, v.root.position.z) - v.root.position.y + 0.05;
      v.root.visible = Math.hypot(v.root.position.x - camPos.x, v.root.position.z - camPos.z) < 95;
      if (!v.root.visible && !v.dead && v.st !== 5) continue;
      // Animation wählen
      const L = v.look;
      if (v.dead || v.st === 5) { if (v.lastSt !== 5) { v.lastSt = 5; if (L.death) this.play(v, L.death, 0.1, true); else v.gone = 0.8; if (v.bar) v.bar.visible = false; v.sh.visible = false; } }
      else if (v.st === 2 || v.st === 3) { if (v.lastSt !== 2) { v.lastSt = 2; const clip = L.attacks ? L.attacks[v.atk] || L.attack : (v.key === 'spider' && v.st === 3 ? L.jump : L.attack); this.play(v, clip, 0.1, true, 1.2); } }
      else {
        v.lastSt = v.st;
        if (v.hitT > 0) { v.hitT -= dt; this.play(v, L.hit, 0.08); }
        else if (v.mv) this.play(v, v.run ? L.run : L.walk, 0.2, false, v.run ? (L.runSpeed || 1) : 1);
        else { v.grazeT -= dt; if (L.graze && v.grazeT < 0) { this.play(v, L.graze, 0.3); if (v.grazeT < -5) v.grazeT = 6 + Math.random() * 8; } else this.play(v, L.idle, 0.25); }
      }
      v.mixer.update(dt * (v.slow ? 0.5 : 1) * (v.stun ? 0 : 1));
      if (v.flashT > 0) v.flashT -= dt;
      const want = v.flashT > 0 ? 2 : v.slow || v.stun ? 1 : 0;
      if (want !== v.tint) { v.tint = want; for (const m of v.mats) { if (want === 2) m.emissive.setRGB(0.85, 0.85, 0.85); else if (want === 1) m.emissive.setRGB(0.1, 0.3, 0.6); else m.emissive.copy(m.userData.base); } }
      if (v.bar) { v.fill.scale.x = Math.max(0.001, v.hp / 100) * v.barW; v.bar.quaternion.copy(camQuat).premultiply(v.root.quaternion.clone().invert()); }
      if (v.key === 'wasp' && Math.random() < dt * 4) sfx('buzz');
    }
    for (const v of [...this.projs.values(), ...this.predicted.values()]) {
      v.vy -= v.g * dt; v.sx += v.vx * dt; v.sy += v.vy * dt; v.sz += v.vz * dt;
      const kk = Math.min(1, dt * 20); v.x += (v.sx - v.x) * kk; v.y += (v.sy - v.y) * kk; v.z += (v.sz - v.z) * kk;
      v.mesh.position.set(v.x, v.y, v.z);
      if (v.mesh.userData.orient) v.mesh.lookAt(v.x + v.vx, v.y + v.vy, v.z + v.vz);
      if (v.kind === 'fels') v.mesh.rotation.x += dt * 6;
      if (v.trail) fx.emit(v.mesh.position, v.trail, v.kind === 'feuerball' || v.kind === 'glut' ? (Math.random() < 0.5 ? v.col : 0xffc040) : v.col, { speed: 0.4, life: 0.35, spread: 0.5, gravity: v.kind === 'feuerball' ? -1 : 0 });
    }
    for (const [cid, v] of this.predicted) { v.predT -= dt; if (v.predT <= 0) { this.scene.remove(v.mesh); this.predicted.delete(cid); } }
    for (const [id, p] of this.picks) { const m = p.mesh; m.position.x += (p.tx - m.position.x) * k; m.position.z += (p.tz - m.position.z) * k; m.position.y += (p.ty + Math.sin(this.time * 2.5 + id) * 0.06 - m.position.y) * k; m.children[0].rotation.y += dt * 1.8; }
    for (const z of this.zones) { z.t -= dt; z.mesh.material.opacity = (z.heal ? 0.3 : 0.42) * Math.min(1, z.t / 0.6); if (Math.random() < dt * 14) fx.emit(V(z.x + (Math.random() - 0.5) * z.r * 1.4, z.y + 0.1, z.z + (Math.random() - 0.5) * z.r * 1.4), 1, z.col, { speed: 0.4, life: 0.9, gravity: -1.3 }); if (z.t <= 0) this.scene.remove(z.mesh); }
    this.zones = this.zones.filter(z => z.t > 0);
    // Schutzzauber als Hülle um den Spieler
    for (const b of this.buffs) {
      b.t -= dt;
      const pl = players.find(p => p.id === b.pid);
      if (!b.mesh) { b.mesh = new THREE.Mesh(new THREE.SphereGeometry(b.pid === this.ctx.myId() ? 1.1 : 0.9, 18, 12), basic(b.b === 'schild' ? 0x8fe4ff : 0xb09a70, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, wireframe: b.b === 'stein' })); this.scene.add(b.mesh); }
      if (pl) b.mesh.position.set(pl.head.x, pl.head.y - 0.5, pl.head.z);
      b.mesh.material.opacity = 0.16 * Math.min(1, b.t / 0.5) + Math.sin(this.time * 6) * 0.03;
      if (b.t <= 0) this.scene.remove(b.mesh);
    }
    this.buffs = this.buffs.filter(b => b.t > 0);
    for (const c of Object.values(this.chests)) if (!c.opened) c.gl.material.opacity = 0.5 + Math.sin(this.time * 3) * 0.2;
  }

  bossInfo() { if (this.bossId == null) return null; const v = this.enemies.get(this.bossId); return v && !v.dead ? { name: v.def.name, hp: v.hp } : null; }
  clear() {
    for (const v of this.enemies.values()) this.scene.remove(v.root);
    for (const v of this.projs.values()) this.scene.remove(v.mesh);
    for (const v of this.predicted.values()) this.scene.remove(v.mesh);
    for (const v of this.picks.values()) this.scene.remove(v.mesh);
    for (const z of this.zones) this.scene.remove(z.mesh);
    for (const b of this.buffs) if (b.mesh) this.scene.remove(b.mesh);
    for (const c of Object.values(this.chests)) this.scene.remove(c.g);
    this.enemies.clear(); this.projs.clear(); this.predicted.clear(); this.picks.clear(); this.zones = []; this.buffs = [];
  }
}
