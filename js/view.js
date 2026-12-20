import { dress } from '../sternensiegel/combat.js';
import * as art from '../sternensiegel/atelier.js';
import * as ss from '../sternensiegel/control.js';
// Darstellung: baut aus Schnappschüssen und Ereignissen des Hosts die sichtbare Welt.
import * as THREE from 'three';
import { GLOW, makeTextSprite } from './fx.js';
import { buildModel, SPECIES_KEYS, SPECIES, BOSSES } from './creatures.js';
import { PROJ_KEYS } from './sim.js';
import { buildStageVisual } from './stages.js';
import { ITEM_BY_ID } from './items.js';
import { sfx } from './audio.js';

const V = () => new THREE.Vector3();
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity }));
  s.scale.setScalar(size); return s;
}
export const PLAYER_COLORS = [0x9a6bff, 0x3ac0ff, 0xffa030, 0x50e070];
const DMG_COLORS = ['#ffe08a', '#ffb060', '#9fe6ff', '#c8f6ff', '#9aff7a'];
const lerpAngle = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

// ---------------------------------------------------------------- Relikt-Modelle
export function relicModel(itemId) {
  const it = ITEM_BY_ID[itemId];
  const c = it?.color ?? 0xffffff;
  const g = new THREE.Group();
  const mat = lam(c, { emissive: new THREE.Color(c).multiplyScalar(0.35) });
  const add = (geo, x = 0, y = 0, z = 0, m = mat) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  switch (it?.shape) {
    case 'heart': add(new THREE.SphereGeometry(0.07, 8, 6), -0.05, 0.03); add(new THREE.SphereGeometry(0.07, 8, 6), 0.05, 0.03); add(new THREE.ConeGeometry(0.1, 0.13, 8), 0, -0.06).rotation.x = Math.PI; break;
    case 'crown': add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10, 1, true)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; add(new THREE.ConeGeometry(0.025, 0.08, 4), Math.cos(a) * 0.1, 0.07, Math.sin(a) * 0.1); } break;
    case 'crystal': add(new THREE.OctahedronGeometry(0.1, 0)).scale.y = 1.8; break;
    case 'fang': add(new THREE.ConeGeometry(0.04, 0.2, 6)).rotation.x = Math.PI; break;
    case 'moon': add(new THREE.TorusGeometry(0.09, 0.03, 6, 14, Math.PI * 1.3)); break;
    case 'eye': add(new THREE.SphereGeometry(0.09, 10, 8), 0, 0, 0, lam(0xffffff)); add(new THREE.SphereGeometry(0.045, 8, 6), 0, 0, 0.06); break;
    case 'feather': { const f = add(new THREE.ConeGeometry(0.05, 0.28, 6)); f.scale.z = 0.25; f.rotation.z = 0.5; break; }
    case 'star': add(new THREE.OctahedronGeometry(0.11, 0)).scale.z = 0.4; add(new THREE.OctahedronGeometry(0.08, 0)).rotation.z = Math.PI / 4; break;
    case 'rune': add(new THREE.BoxGeometry(0.14, 0.18, 0.04)); add(new THREE.BoxGeometry(0.02, 0.12, 0.05), 0, 0, 0, basic(0xffffff)); break;
    case 'thorn': add(new THREE.IcosahedronGeometry(0.08, 0)); for (let i = 0; i < 6; i++) { const s = add(new THREE.ConeGeometry(0.02, 0.1, 4)); const a = i / 6 * 6.28; s.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); s.rotation.z = a - Math.PI / 2; } break;
    case 'coin': add(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 14)).rotation.x = Math.PI / 2; break;
    case 'cup': add(new THREE.CylinderGeometry(0.08, 0.05, 0.12, 10), 0, 0.04); add(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 5), 0, -0.05); add(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 10), 0, -0.09); break;
    case 'twin': add(new THREE.SphereGeometry(0.06, 8, 6), -0.06); add(new THREE.SphereGeometry(0.06, 8, 6), 0.06); break;
    default: add(new THREE.SphereGeometry(0.09, 10, 8));
  }
  g.add(glow(c, 0.6, 0.8));
  return g;
}

export function itemLabel(itemId, extra) {
  const it = ITEM_BY_ID[itemId];
  const lines = [it.name, { t: it.desc, c: '#d8cce8', f: 26 }];
  if (extra) lines.push(extra);
  return makeTextSprite(lines, { width: 640, font: 40, color: '#ffe2a0', bg: 'rgba(16,10,28,0.72)' }, 0.34);
}

// ================================================================ View
export class View {
  constructor(ctx) {
    this.ctx = ctx; // { scene, fx, texts, beams, camera, myId(), players(), shake(a), haptic(), flash(pos,c,dur) }
    this.scene = ctx.scene;
    this.enemies = new Map(); this.projs = new Map(); this.predicted = new Map(); this.pickups = new Map(); this.hazards = []; this.avatars = new Map();
    this.stage = null; this.objs = null; this.time = 0; this.bossId = null;
  }

  // ------------------------------------------------------------ Stage
  setStage(L) {
    this.clear();
    if (this.stage) { this.scene.remove(this.stage.group); dispose(this.stage.group); }
    if (this.objs) { this.scene.remove(this.objs.group); dispose(this.objs.group); }
    this.layout = L;
    this.stage = buildStageVisual(L);
    this.scene.add(this.stage.group);
    this.scene.fog = this.stage.fog;
    this.scene.background = this.stage.fog.color.clone();
    this.emitAcc = this.stage.emitters.map(() => 0);
    this.buildObjects(L);
    this.bossId = null;
  }

  clear() {
    for (const v of this.enemies.values()) this.scene.remove(v.root);
    for (const v of this.projs.values()) this.scene.remove(v.mesh);
    for (const v of this.predicted.values()) this.scene.remove(v.mesh);
    for (const v of this.pickups.values()) this.scene.remove(v.mesh);
    for (const h of this.hazards) this.scene.remove(h.mesh);
    this.enemies.clear(); this.projs.clear(); this.predicted.clear(); this.pickups.clear(); this.hazards = [];
    this.ctx.fx.clear(); this.ctx.texts.clear(); this.ctx.beams.clear();
  }

  buildObjects(L) {
    const group = new THREE.Group();
    const O = { group, chests: {}, altars: {}, battars: {}, shop: {}, portal: null, merchant: null };
    const wood = lam(0x6a3e1e), gold = lam(0xe0b040, { emissive: 0x3a2800 });
    for (const c of L.chests) {
      const ch = new THREE.Group(); ch.position.set(c.x, 0, c.z); ch.rotation.y = c.rot;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), wood); base.position.y = 0.25; ch.add(base);
      for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.62), gold); b.position.set(x, 0.25, 0); ch.add(b); }
      const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); ch.add(lid);
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), wood); lm.position.z = 0.3; lid.add(lm);
      const gl = glow(0xffd060, 1.6, 0.7); gl.position.y = 0.5; ch.add(gl);
      group.add(ch);
      O.chests[c.id] = { g: ch, lid, gl, open: 0, opened: false };
    }
    const pedestal = (x, z, col) => {
      const p = new THREE.Group(); p.position.set(x, 0, z);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.0, 8), lam(col)); m.position.y = 0.5; p.add(m);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8), lam(0xd8c890)); top.position.y = 1.02; p.add(top);
      group.add(p); return p;
    };
    const altarObj = (a, col, hidden) => {
      const p = pedestal(a.x, a.z, col);
      const relic = relicModel(a.item); relic.position.y = 1.35; p.add(relic);
      const label = itemLabel(a.item); label.position.y = 2.05; p.add(label);
      p.visible = !hidden;
      return { g: p, relic, label, taken: false };
    };
    for (const a of L.altars) O.altars[a.id] = altarObj(a, 0x4a4466, false);
    for (const a of L.bossAltars) O.battars[a.id] = altarObj(a, 0x6a3a3a, true);
    if (L.shop) {
      const S = L.shop;
      const stall = new THREE.Group(); stall.position.set(S.x, 0, S.z); stall.rotation.y = S.rot;
      const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.15, 0.8), wood); table.position.set(0, 0.85, 0.2); stall.add(table);
      for (const x of [-1.6, 1.6]) for (const z of [-0.6, 0.6]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), wood); post.position.set(x, 1.3, z - 0.2); stall.add(post); }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 1.8), lam(0x8a2030)); roof.position.set(0, 2.6, -0.2); roof.rotation.x = -0.25; stall.add(roof);
      for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 1.82), lam(i % 2 ? 0xe8d8b0 : 0x8a2030)); st.position.set(-1.55 + i * 0.62, 2.62, -0.2); st.rotation.x = -0.25; stall.add(st); }
      // Händler: ein freundlicher Wolpertinger mit Hut
      const merchant = buildModel('wolpertinger');
      merchant.g.scale.setScalar(1.7); merchant.g.position.set(0, 0, -0.75);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 8), lam(0x3a2060)); hat.position.set(0, 0.95, -0.55); stall.add(hat);
      stall.add(merchant.g);
      const sign = makeTextSprite(['Wanderhändler', { t: 'Gold aus der Gruppenkasse', c: '#d8cce8', f: 26 }], { width: 512, font: 44, color: '#ffe2a0', bg: 'rgba(16,10,28,0.7)' }, 0.45);
      sign.position.set(0, 3.2, 0); stall.add(sign);
      group.add(stall);
      O.merchant = merchant;
      for (const s of S.slots) {
        const p = pedestal(s.x, s.z, 0x5a4a30);
        let relic;
        if (s.kind === 'item') relic = relicModel(s.item);
        else { relic = new THREE.Group(); relic.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), basic(0xff4a5a))); relic.add(glow(0xff4a5a, 0.5)); }
        relic.position.y = 1.35; p.add(relic);
        const label = s.kind === 'item' ? itemLabel(s.item, { t: `${s.price} Gold`, c: '#ffc83a', f: 32 }) : makeTextSprite(['Heiltrank', { t: '+50 Leben', c: '#d8cce8', f: 26 }, { t: `${s.price} Gold`, c: '#ffc83a', f: 32 }], { width: 512, font: 40, color: '#ffe2a0', bg: 'rgba(16,10,28,0.72)' }, 0.34);
        label.position.y = 2.05; p.add(label);
        O.shop[s.id] = { g: p, relic, label, kind: s.kind };
      }
    }
    // Portal (erst nach dem Boss sichtbar)
    const portal = new THREE.Group(); portal.position.set(L.portal.x, 0, L.portal.z); portal.visible = false;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.15, 10, 40), lam(0x8a7aa8, { emissive: 0x2a1a50 })); ring.position.y = 1.7; portal.add(ring);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 5, 128, 128, 128);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.25, '#c8a0ff'); grd.addColorStop(0.7, '#5a30d0'); grd.addColorStop(1, 'rgba(40,10,120,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 6;
    for (let i = 0; i < 5; i++) { g.beginPath(); for (let a = 0; a < 9; a += 0.1) { const r = a * 13; g.lineTo(128 + Math.cos(a + i * 1.256) * r, 128 + Math.sin(a + i * 1.256) * r); } g.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    disc.position.y = 1.7; portal.add(disc);
    const pl = makeTextSprite(['Portal', { t: 'zur nächsten Stage', c: '#d8c0ff', f: 34 }], { width: 512, font: 52, color: '#ffe2a0' }, 0.5); pl.position.y = 3.5; portal.add(pl);
    group.add(portal);
    O.portal = { g: portal, disc, ring };
    this.scene.add(group);
    this.objs = O;
  }

  applyObjState(obj, boss, portalOpen) {
    for (const id in obj.chests) this.objEvent({ k: 'chest', id }, true);
    for (const id in obj.altars) this.objEvent({ k: 'altar', id, by: obj.altars[id] }, true);
    for (const id in obj.battars) this.objEvent({ k: 'battar', id, by: obj.battars[id] }, true);
    for (const id in obj.shop) this.objEvent({ k: 'shop', id, by: obj.shop[id] }, true);
    if (boss?.state === 'fight') this.bossId = boss.id;
    if (portalOpen) this.objEvent({ k: 'portal', open: true }, true);
  }

  objEvent(ev, silent) {
    const O = this.objs; if (!O) return;
    const fx = this.ctx.fx;
    if (ev.k === 'chest') { const c = O.chests[ev.id]; if (c && !c.opened) { c.opened = true; if (!silent) { sfx('chest'); fx.emit(c.g.position.clone().setY(0.7), 60, 0xffd060, { speed: 3, life: 1, gravity: 2 }); } } }
    else if (ev.k === 'altar' || ev.k === 'battar' || ev.k === 'shop') {
      const a = (ev.k === 'altar' ? O.altars : ev.k === 'battar' ? O.battars : O.shop)[ev.id];
      if (a && !a.taken) {
        a.taken = true; a.relic.visible = false; a.label.visible = false;
        if (!silent && ev.by !== '-') { sfx('rune'); fx.emit(a.g.position.clone().setY(1.35), 50, 0xffe0a0, { speed: 2.5, life: 1, gravity: -1 }); }
      }
    } else if (ev.k === 'shopbuy') { if (!silent) { sfx('buy'); const a = O.shop[ev.id]; if (a) fx.emit(a.g.position.clone().setY(1.35), 30, 0xff4a5a, { speed: 2, life: 0.8 }); } }
    else if (ev.k === 'portal') {
      O.portal.g.visible = true;
      for (const id in O.battars) O.battars[id].g.visible = true;
      if (this.stage) { this.stage.beam.material.color.set(0xa080ff); this.stage.lairRing.material.color.set(0xa080ff); }
      if (!silent) sfx('portal');
    }
  }

  // ------------------------------------------------------------ Schnappschuss
  applySnapshot(s) {
    const seen = new Set();
    for (const a of s.e) {
      const [id, ki, x, y, z, rot, hp, st, wind, fly, slow, mv, bur] = a;
      seen.add(id);
      let v = this.enemies.get(id);
      if (!v) v = this.createEnemy(id, SPECIES_KEYS[ki], x, y, z, rot, st);
      v.tx = x; v.ty = y; v.tz = z; v.trot = rot;
      if (hp < v.hp && v.bar) v.bar.visible = true;
      v.hp = hp; v.st = st; v.wind = wind / 100; v.fly = !!fly; v.slow = !!slow; v.mv = mv; v.burrowed = !!bur;
      v.missing = 0;
    }
    for (const [id, v] of this.enemies) if (!seen.has(id) && v.deadT == null) { v.missing = (v.missing || 0) + 1; if (v.missing > 3) this.killEnemyView(v, true); }
    const pseen = new Set();
    const mySlot = this.ctx.mySlot();
    for (const a of s.p) {
      const [id, ki, x, y, z, vx, vy, vz, slot, cid] = a;
      pseen.add(id);
      let v = this.projs.get(id);
      if (!v) {
        if (cid && slot === mySlot && this.predicted.has(cid)) { v = this.predicted.get(cid); this.predicted.delete(cid); v.id = id; }
        else v = this.createProj(PROJ_KEYS[ki], x, y, z, slot);
        this.projs.set(id, v);
      }
      v.sx = x; v.sy = y; v.sz = z; v.vx = vx; v.vy = vy; v.vz = vz; v.snapAge = 0;
    }
    for (const [id, v] of this.projs) if (!pseen.has(id)) { this.scene.remove(v.mesh); this.projs.delete(id); }
  }

  createEnemy(id, key, x, y, z, rot, st) {
    const model = buildModel(key);
    const root = new THREE.Group(); root.add(model.g);
    root.position.set(x, y, z); root.rotation.y = rot;
    const def = SPECIES[key] || BOSSES[key];
    const boss = !!BOSSES[key];
    const v = { id, key, def, boss, model, root, tx: x, ty: y, tz: z, trot: rot, hp: 100, st, wind: 0, t: Math.random() * 10, flashT: 0, move: 0 };
    if (!boss) {
      const w = 0.8;
      const bar = new THREE.Group();
      const geo = new THREE.PlaneGeometry(1, 0.09).translate(0.5, 0, 0);
      const bg = new THREE.Mesh(geo, basic(0x1a0808, { transparent: true, opacity: 0.75, depthWrite: false })); bg.scale.x = w; bg.position.x = -w / 2;
      const fill = new THREE.Mesh(geo, basic(0xe33a3a, { depthWrite: false })); fill.scale.x = w; fill.position.set(-w / 2, 0, 0.002);
      dress(bg,fill); bar.add(bg, fill); bar.visible = false;
      root.add(bar);
      v.bar = bar; v.fill = fill; v.barW = w;
      v.barY = (model.hitY || 0.5) + (def.radius || 0.5) + 0.45;
    } else this.bossId = id;
    if (def.emerge === 'drop' && st === 0) {
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 3).translate(0, 0.5, 0), basic(0xdde8ee, { transparent: true, opacity: 0.6 }));
      root.add(line); v.thread = line;
    }
    if (st === 0 && (def.emerge === 'burrow' || boss)) this.ctx.fx.emit(V().set(x, 0.1, z), boss ? 80 : 25, 0x6a5040, { speed: 3, life: 0.9, gravity: 6, spread: 0.8 });
    this.scene.add(root);
    this.enemies.set(id, v);
    return v;
  }

  killEnemyView(v, silent) {
    if (v.deadT != null) return;
    v.deadT = 0.8;
    if (v.bar) v.bar.visible = false;
    if (!silent) {
      const c = v.root.position.clone(); c.y += v.model.hitY || 0.4;
      const col = { spinne: 0x8a40ff, irrlicht: 0x60ffd0, irrlichtBlau: 0x70a0ff, salamander: 0xff8a10, kristallspinne: 0x60d0ff }[v.key] ?? 0xffe0b0;
      this.ctx.fx.emit(c, v.boss ? 200 : 45, col, { speed: v.boss ? 7 : 4, life: 1.1, gravity: 3 });
      sfx(v.boss ? 'explode' : 'enemyDie');
    }
  }

  createProj(kind, x, y, z, slot) {
    const mesh = new THREE.Group();
    const col = {
      missile: 0xc08aff, fireball: 0xff7a20, spark: 0xffa040, familiar: 0x60ffd0, wisp: 0x60ffd0, wispBlue: 0x70a0ff, poison: 0x9aff3a, fire: 0xff6a10,
      feather: 0xff5050, spike: 0xff2040, web: 0xffffff, star: 0xc0e0ff, orb: 0xa050ff, crystal: 0x70e0ff, breath: 0xff7a20,
    }[kind] ?? 0xffffff;
    const size = { fireball: 0.22, spark: 0.12, breath: 0.45, orb: 0.26, poison: 0.2, fire: 0.24, web: 0.24, star: 0.2, missile: 0.11, familiar: 0.09 }[kind] ?? 0.16;
    if (kind === 'web') { const w = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), basic(0xeeeeff, { wireframe: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); mesh.add(w); mesh.userData.spin = w; }
    else if (kind === 'feather') { const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.4, 4).rotateX(Math.PI / 2), lam(0x8a8a9a)); mesh.add(f); mesh.userData.orient = true; }
    else if (kind === 'spike' || kind === 'crystal') { const f = new THREE.Mesh(kind === 'crystal' ? new THREE.OctahedronGeometry(0.15).scale(0.6, 0.6, 2) : new THREE.ConeGeometry(0.05, 0.35, 4).rotateX(Math.PI / 2), basic(col)); mesh.add(f); mesh.userData.orient = true; }
    else if (kind !== 'breath') { const core = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.5, 1), basic(kind === 'orb' ? 0x1a0828 : kind === 'poison' ? 0x4a8a1a : 0xffffff)); mesh.add(core); }
    if (kind === 'breath') { const b = this.ctx.breathColor?.(); }
    mesh.add(glow(kind === 'breath' && this.layout?.biome.key === 'himmel' ? 0x80b0ff : col, size * 4.5, kind === 'breath' ? 0.8 : 1));
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    return { mesh, kind, col: kind === 'breath' && this.layout?.biome.key === 'himmel' ? 0x80b0ff : col, x, y, z, sx: x, sy: y, sz: z, vx: 0, vy: 0, vz: 0, snapAge: 0, slot, g: kind === 'poison' || kind === 'fire' || kind === 'spark' ? 9.8 : 0 };
  }

  // Eigener Zauber sofort sichtbar, bevor der Host antwortet
  predictProj(cid, kind, origin, vel) {
    const v = this.createProj(kind, origin.x, origin.y, origin.z, this.ctx.mySlot());
    v.vx = vel.x; v.vy = vel.y; v.vz = vel.z; v.predT = 0.7;
    this.predicted.set(cid, v);
  }

  // ------------------------------------------------------------ Ereignisse
  handle(ev) {
    const fx = this.ctx.fx;
    switch (ev.t) {
      case 'dmg':
        for (const [id, a, c] of ev.l) {
          const v = this.enemies.get(id); if (!v) continue;
          v.flashT = 0.12;
          const p = v.root.position.clone(); p.y += (v.model.hitY || 0.4) + (v.boss ? 2 : 0.5);
          p.x += (Math.random() - 0.5) * 0.4;
          this.ctx.texts.add(String(a), p, DMG_COLORS[c] || '#fff', v.boss ? 0.5 : 0.32);
          if (v.bar) { v.bar.visible = true; }
        }
        sfx('hit');
        break;
      case 'kill': { const v = this.enemies.get(ev.id); if (v) this.killEnemyView(v); break; }
      case 'pk+': this.addPickup(ev); break;
      case 'pk-': { const p = this.pickups.get(ev.id); if (p) { this.scene.remove(p.mesh); this.pickups.delete(ev.id); if (ev.by === this.ctx.myId()) sfx(p.kind === 'gold' ? 'coin' : 'potion'); } break; }
      case 'hz': this.addHazard(ev); break;
      case 'obj': this.objEvent(ev); break;
      case 'boss': if (ev.st === 'fight') { this.bossId = ev.id; sfx('slamWarn'); } else this.bossId = null; break;
      case 'fx': this.fxEvent(ev); break;
    }
  }

  fxEvent(ev) {
    const { fx, beams } = this.ctx;
    const P = (a) => V().set(a[0], a[1], a[2]);
    switch (ev.k) {
      case 'boom': {
        const pos = V().set(ev.x, ev.y, ev.z), r = ev.r;
        fx.emit(pos, Math.round(40 * r), 0xff7a20, { speed: 3.5 * r, life: 0.7, gravity: -0.5, drag: 3 });
        fx.emit(pos, Math.round(15 * r), 0xffe8a0, { speed: 2 * r, life: 0.4, drag: 3 });
        fx.emit(pos, Math.round(10 * r), 0x553322, { speed: r, life: 1.2, gravity: -0.8, drag: 1 });
        this.ctx.flash(pos, 0xff7a20, 0.25);
        sfx('explode');
        if (r > 3 && this.near(pos, 15)) this.ctx.shake(0.4);
        break;
      }
      case 'bolt': {
        for (let i = 0; i < ev.pts.length - 1; i++) {
          const a = P(ev.pts[i]), b = P(ev.pts[i + 1]);
          beams.bolt(a, b, 0x7ad8ff, 0.035, 0.3, 9, 0.4);
          if (i > 0 || ev.pts.length === 2) fx.emit(b, 25, 0x7ad8ff, { speed: 3, life: 0.4 });
        }
        if (ev.pts.length > 1) fx.emit(P(ev.pts[ev.pts.length - 1]), 20, 0x7ad8ff, { speed: 3, life: 0.4 });
        this.ctx.flash(P(ev.pts[0]), 0x9ad8ff, 0.15);
        if (ev.pid !== this.ctx.myId()) sfx('lightning');
        break;
      }
      case 'frost': {
        const o = P(ev.o), d = P(ev.d);
        for (let i = 0; i < 6; i++) fx.emit(o.clone().addScaledVector(d, 0.3 + i * 0.3), 25, i % 2 ? 0xffffff : 0xa8f0ff, { speed: 9, dir: d, spread: 0.45, life: 0.8, drag: 2.2 });
        if (ev.pid !== this.ctx.myId()) sfx('frost');
        break;
      }
      case 'heal': {
        const pl = this.ctx.players().find(p => p.id === ev.pid);
        if (pl && ev.pid !== this.ctx.myId()) for (let i = 0; i < 4; i++) fx.emit(V().set(pl.head.x, 0.3 + i * 0.4, pl.head.z), 25, 0x6aff8a, { speed: 1.2, life: 1.2, gravity: -1.5, jitter: 1 });
        break;
      }
      case 'meteor': {
        const target = V().set(ev.x, 0, ev.z), radius = ev.r, delay = ev.d;
        const color = ev.c === 2 ? 0xc0d0ff : 0xff5a20;
        const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.25, radius, 48).rotateX(-Math.PI / 2), basic(color, { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
        ring.position.copy(target).setY(0.05);
        beams.mesh(ring, delay, (o, k) => { o.material.opacity = 0.4 + 0.5 * Math.sin(k * 30) ** 2; });
        const start = target.clone().add(V().set(5, 22, 3));
        const rock = new THREE.Group();
        rock.add(new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.18, 0), basic(ev.c === 2 ? 0xe0e8ff : 0xff6a20)));
        rock.add(glow(color, radius * 1.3));
        beams.mesh(rock, delay, (o, k) => { o.position.lerpVectors(start, target, Math.min(1, k * k * 1.05)); o.rotation.x += 0.2; fx.emit(o.position, 4, Math.random() < 0.5 ? color : 0xffc040, { speed: 1, life: 0.6, spread: 0.8 }); });
        if (ev.c === 2) setTimeout(() => { fx.emit(target.clone().setY(0.4), 70, 0xc0d0ff, { speed: 6, life: 0.8, gravity: 3 }); sfx('explode'); }, delay * 1000);
        else sfx('meteorCall');
        break;
      }
      case 'ring': {
        const col = [0xff4020, 0xff7a10, 0x9aff3a, 0x70e0ff][ev.c] ?? 0xff4020;
        const ring = new THREE.Mesh(new THREE.RingGeometry(ev.r - 0.2, ev.r, 40).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
        const disc = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 40).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.25, depthWrite: false }));
        const g = new THREE.Group(); g.add(ring, disc); g.position.set(ev.x, 0.04, ev.z);
        beams.mesh(g, ev.d, (o, k) => { disc.scale.setScalar(Math.max(0.01, k)); });
        sfx('slamWarn');
        break;
      }
      case 'line': {
        const a = P(ev.a), b = P(ev.b);
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4).translate(0, 0.5, 0), basic(0xffe040, { transparent: true, opacity: 0.5, depthWrite: false }));
        const dir = b.clone().sub(a); mesh.position.copy(a); mesh.scale.y = dir.length(); mesh.quaternion.setFromUnitVectors(V().set(0, 1, 0), dir.normalize());
        beams.mesh(mesh, ev.d, (o, k) => { o.material.opacity = 0.2 + k * 0.6; });
        break;
      }
      case 'beam': beams.bolt(P(ev.a), P(ev.b), ev.c ?? 0xffe040, 0.09, 0.35, 4, 0.05); sfx('lightning'); break;
      case 'thud': { const p = V().set(ev.x, 0.2, ev.z); fx.emit(p, Math.round(30 * ev.r), 0xa09080, { speed: 2.5 * ev.r, life: 0.7, gravity: 3, spread: 1 }); sfx('slam'); if (this.near(p, ev.r + 3)) this.ctx.shake(0.3); break; }
      case 'pop': fx.emit(V().set(ev.x, ev.y, ev.z), 16, 0xa050ff, { speed: 2.5, life: 0.5, gravity: 2 }); break;
      case 'blink': { const col = ev.c ? 0x70a0ff : 0x60ffd0; fx.emit(P(ev.a), 20, col, { speed: 2, life: 0.6 }); fx.emit(P(ev.b), 20, col, { speed: 2, life: 0.6 }); break; }
      case 'wake': fx.emit(V().set(ev.x, 1, ev.z), 50, 0x9a9aa0, { speed: 3, life: 0.9, gravity: 5 }); sfx('slam'); break;
      case 'ambush': if (this.near(V().set(ev.x, 0, ev.z), 25)) sfx('ambush'); break;
      case 'portal': sfx('portal'); break;
    }
  }

  near(p, r) { return this.ctx.camera.getWorldPosition(V()).distanceTo(p) < r; }

  addPickup(ev) {
    const col = { gold: 0xffc83a, hp: 0xff4a5a, mana: 0x4aa0ff }[ev.k];
    const mesh = new THREE.Group();
    if (ev.k === 'gold') mesh.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12).rotateX(Math.PI / 2), lam(0xffc83a, { emissive: 0x6a4a00 })));
    else mesh.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), basic(col)));
    mesh.add(glow(col, ev.k === 'gold' ? 0.35 : 0.6));
    mesh.position.set(ev.x, ev.y, ev.z);
    this.scene.add(mesh);
    this.pickups.set(ev.id, { kind: ev.k, mesh, x: ev.x, y: ev.y, z: ev.z, vx: ev.vx, vy: ev.vy, vz: ev.vz, age: 0 });
  }

  addHazard(ev) {
    const col = ev.k === 'fire' ? 0xff6a10 : 0x8aff3a;
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(ev.r, 24).rotateX(-Math.PI / 2), basic(col, { transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    mesh.position.set(ev.x, 0.05, ev.z);
    this.scene.add(mesh);
    this.hazards.push({ mesh, t: ev.d, max: ev.d, x: ev.x, z: ev.z, r: ev.r, col });
  }

  // ------------------------------------------------------------ Mitspieler
  updateAvatars(players, dt) {
    const myId = this.ctx.myId();
    const seen = new Set();
    for (const p of players) {
      if (!p.inGame) continue;
      seen.add(p.id);
      if (p.id === myId) { this.updateFamiliars(p, null, dt); continue; }
      let a = this.avatars.get(p.id);
      if (!a) { a = this.makeAvatar(p); this.avatars.set(p.id, a); }
      const k = Math.min(1, dt * 14);
      a.head.position.lerp(V().set(p.head.x, p.head.y, p.head.z), k);
      a.head.rotation.y = lerpAngle(a.head.rotation.y, p.yaw + Math.PI, k);
      a.body.position.set(a.head.position.x, 0, a.head.position.z);
      a.body.rotation.y = a.head.rotation.y;
      a.body.scale.y = Math.max(0.6, (a.head.position.y - 0.25) / 1.35);
      for (let i = 0; i < 2; i++) {
        const hd = p.hands?.[i], H = a.hands[i];
        if (hd && hd.q) { H.position.lerp(V().set(hd.x, hd.y, hd.z), k); H.quaternion.slerp(new THREE.Quaternion(hd.q[0], hd.q[1], hd.q[2], hd.q[3]), k); H.visible = true; }
        else {
          // Ohne VR: Stab vor dem Körper
          const off = V().set(i ? 0.25 : -0.25, -0.35, 0.35).applyAxisAngle(V().set(0, 1, 0), p.yaw + Math.PI);
          H.position.lerp(a.head.position.clone().add(off), k);
          H.quaternion.setFromEuler(new THREE.Euler(0.3, p.yaw + Math.PI, 0, 'YXZ'));
          H.visible = i === 1;
        }
      }
      const ghost = !p.alive;
      for (const m of a.mats) { m.transparent = ghost; m.opacity = ghost ? 0.35 : 1; }
      a.down.visible = ghost;
      a.down.position.set(a.head.position.x, 0.05, a.head.position.z);
      a.down.rotation.z += dt;
      a.tag.position.set(a.head.position.x, a.head.position.y + 0.45, a.head.position.z);
      if (a.hp !== p.hp || a.alive !== p.alive) { a.hp = p.hp; a.alive = p.alive; this.drawTag(a, p); }
      this.updateFamiliars(p, a, dt);
    }
    for (const [id, a] of this.avatars) if (!seen.has(id)) { this.scene.remove(a.group); this.avatars.delete(id); }
  }

  makeAvatar(p) {
    const col = PLAYER_COLORS[p.slot % 4];
    const group = new THREE.Group();
    const robeM = lam(col), skinM = lam(0xe8c8a8), hatM = lam(new THREE.Color(col).multiplyScalar(0.6).getHex());
    const mats = [robeM, skinM, hatM];
    const head = new THREE.Group();
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinM));
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.45, 10), hatM); hat.position.y = 0.25; hat.rotation.x = -0.15; head.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 14), hatM); brim.position.y = 0.06; head.add(brim);
    for (const x of [-0.045, 0.045]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 4), basic(0x202020)); e.position.set(x, 0.02, -0.12); head.add(e); }
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), lam(0xdedede)); beard.position.set(0, -0.12, -0.08); beard.rotation.x = Math.PI + 0.3; head.add(beard);
    const body = new THREE.Group();
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 10).translate(0, 0.675, 0), robeM); body.add(robe);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 5, 12).rotateX(Math.PI / 2), lam(0xe0b040)); belt.position.y = 0.85; body.add(belt);
    const hands = [0, 1].map(() => {
      const H = new THREE.Group();
      H.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), skinM));
      const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.32, 6).translate(0, 0.12, 0).rotateX(-Math.PI / 2), lam(0x5a3a26)); H.add(wand);
      const gem = glow(col, 0.12); gem.position.z = -0.29; H.add(gem);
      group.add(H); return H;
    });
    const down = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 32).rotateX(-Math.PI / 2), basic(0xff6060, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    down.visible = false;
    const tagCanvas = document.createElement('canvas'); tagCanvas.width = 512; tagCanvas.height = 128;
    const tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false }));
    tag.scale.set(0.8, 0.2, 1);
    group.add(head, body, down, tag);
    this.scene.add(group);
    const a = { group, head, body, hands, mats, down, tag, tagCanvas, tagTex, name: p.name, col, fams: [] };
    this.drawTag(a, p);
    return a;
  }

  drawTag(a, p) {
    const g = a.tagCanvas.getContext('2d');
    g.clearRect(0, 0, 512, 128);
    g.font = '700 46px "Cinzel", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    art.plate(g,5,4,502,119,20,'#08172dda','#edc779',3);
    art.label(g,p.name,256,43,43,'#'+new THREE.Color(a.col).getHexString(),'center',455);
    if(p.alive)ss.bar(g,92,84,328,24,p.hp/100,'#f1516a');
    if (!p.alive) { g.font = '700 30px sans-serif'; g.fillStyle = '#ffb0a0'; g.fillText('Hilf mir! (daneben stellen)', 256, 100); }
    a.tagTex.needsUpdate = true;
  }

  updateFamiliars(p, a, dt) {
    const holder = a || (this.localFams ||= { fams: [] });
    while (holder.fams.length < (p.fam || 0)) { const f = glow(0x60ffd0, 0.3); f.add(glow(0xffffff, 0.1)); this.scene.add(f); holder.fams.push(f); }
    while (holder.fams.length > (p.fam || 0)) this.scene.remove(holder.fams.pop());
    holder.fams.forEach((f, i) => { const ang = this.time * 2 + i * Math.PI * 2 / holder.fams.length; f.position.set(p.head.x + Math.cos(ang) * 0.6, p.head.y + 0.25 + Math.sin(this.time * 3 + i) * 0.06, p.head.z + Math.sin(ang) * 0.6); });
  }

  // ------------------------------------------------------------ Pro Frame
  update(dt, players, camQuat) {
    this.time += dt;
    const fx = this.ctx.fx;
    const k = 1 - Math.exp(-dt * 12);
    for (const [id, v] of this.enemies) {
      v.t += dt;
      if (v.deadT != null) {
        v.deadT -= dt;
        const s = Math.max(0, v.deadT / 0.8);
        v.model.g.scale.setScalar(0.2 + 0.8 * s);
        v.root.position.y -= dt * 0.5;
        if (v.deadT <= 0) { this.scene.remove(v.root); this.enemies.delete(id); }
        continue;
      }
      v.root.position.x += (v.tx - v.root.position.x) * k;
      v.root.position.y += (v.ty - v.root.position.y) * k;
      v.root.position.z += (v.tz - v.root.position.z) * k;
      v.root.rotation.y = lerpAngle(v.root.rotation.y, v.trot, k);
      v.root.visible = !(v.burrowed && v.root.position.y < -1.5);
      v.move += ((v.mv ? 1 : 0) - v.move) * Math.min(1, dt * 6);
      v.model.anim({ t: v.t, move: v.move, wind: v.wind, st: v.st, fly: v.fly, dt });
      if (v.thread) { v.thread.visible = v.st === 0; v.thread.scale.y = Math.max(0.01, 10 - v.root.position.y); v.thread.position.y = 0.6; }
      if (v.st === 0 && v.burrowed === false && (v.def.emerge === 'burrow' || v.boss) && Math.random() < 0.5) fx.emit(V().set(v.root.position.x, 0.1, v.root.position.z), 2, 0x6a5040, { speed: 1.5, life: 0.6, gravity: 4, jitter: v.def.radius * 2 });
      if (v.burrowed && Math.random() < 0.6) fx.emit(V().set(v.root.position.x, 0.1, v.root.position.z), 2, 0x8a80c0, { speed: 1.5, life: 0.6, gravity: 4, jitter: 2 });
      // Treffer-Aufblitzen und Frost-Tönung
      if (v.flashT > 0) v.flashT -= dt;
      const want = v.flashT > 0 ? 2 : v.slow ? 1 : 0;
      if (want !== v.tint) { v.tint = want; for (const m of v.model.mats) { if (want === 2) m.emissive.setRGB(0.9, 0.9, 0.9); else if (want === 1) m.emissive.setRGB(0.1, 0.35, 0.7); else m.emissive.setRGB(0, 0, 0); } }
      if (v.bar) {
        v.fill.scale.x = Math.max(0.001, v.hp / 100) * v.barW;
        v.bar.position.y = v.barY;
        v.bar.quaternion.copy(camQuat).premultiply(v.root.quaternion.clone().invert());
      }
    }
    // Geschosse
    for (const v of [...this.projs.values(), ...this.predicted.values()]) {
      v.vy -= v.g * dt;
      if (v.predT != null && this.predicted.has(v.cidKey)) { /* noop */ }
      v.sx += v.vx * dt; v.sy += v.vy * dt; v.sz += v.vz * dt;
      v.x += (v.sx - v.x) * Math.min(1, dt * 18); v.y += (v.sy - v.y) * Math.min(1, dt * 18); v.z += (v.sz - v.z) * Math.min(1, dt * 18);
      v.mesh.position.set(v.x, v.y, v.z);
      if (v.mesh.userData.spin) v.mesh.userData.spin.rotation.z += dt * 6;
      if (v.mesh.userData.orient) v.mesh.lookAt(v.x + v.vx, v.y + v.vy, v.z + v.vz);
      const trail = v.kind === 'fireball' ? 4 : v.kind === 'breath' ? 3 : v.kind === 'web' || v.kind === 'feather' || v.kind === 'spike' ? 0 : 1;
      if (trail) fx.emit(v.mesh.position, trail, v.kind === 'fireball' || v.kind === 'breath' ? (Math.random() < 0.5 ? v.col : 0xffc040) : v.col, { speed: v.kind === 'breath' ? 1.2 : 0.4, life: 0.4, spread: 0.5, gravity: v.kind === 'fireball' ? -1 : 0 });
    }
    for (const [cid, v] of this.predicted) { v.predT -= dt; if (v.predT <= 0 || v.y < 0) { this.scene.remove(v.mesh); this.predicted.delete(cid); } }
    // Beute
    for (const [id, p] of this.pickups) {
      p.age += dt;
      let tgt = null, bd = 3.2;
      if (p.age > 0.6) for (const pl of players) { if (!pl.alive || !pl.inGame) continue; const d = Math.hypot(pl.head.x - p.x, pl.head.z - p.z); if (d < bd) { bd = d; tgt = pl; } }
      if (tgt) {
        const tx = tgt.head.x, ty = Math.max(0.6, tgt.head.y - 0.7), tz = tgt.head.z;
        const dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz) || 1;
        const s = Math.min(d, 8 * dt);
        p.x += dx / d * s; p.y += dy / d * s; p.z += dz / d * s;
      } else {
        p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.3) { p.y = 0.3; p.vx *= 0.3; p.vz *= 0.3; p.vy = Math.abs(p.vy) * 0.25; if (p.vy < 0.4) p.vx = p.vy = p.vz = 0; }
      }
      p.mesh.position.set(p.x, p.y + Math.sin(this.time * 3 + id) * 0.04, p.z);
      p.mesh.rotation.y += dt * 3;
      if (p.age > 40) { this.scene.remove(p.mesh); this.pickups.delete(id); }
    }
    // Gefahrenzonen
    for (const h of this.hazards) {
      h.t -= dt;
      h.mesh.material.opacity = 0.45 * Math.min(1, h.t / 0.6);
      if (Math.random() < dt * 12) fx.emit(V().set(h.x + (Math.random() - 0.5) * h.r * 1.4, 0.1, h.z + (Math.random() - 0.5) * h.r * 1.4), 1, h.col, { speed: 0.4, life: 0.8, gravity: -1.2 });
      if (h.t <= 0) this.scene.remove(h.mesh);
    }
    this.hazards = this.hazards.filter(h => h.t > 0);
    // Objekte
    const O = this.objs;
    if (O) {
      for (const c of Object.values(O.chests)) if (c.opened && c.open < 1) { c.open = Math.min(1, c.open + dt * 2.5); c.lid.rotation.x = -1.9 * c.open; c.gl.material.opacity = 0.7 * (1 - c.open); }
      for (const a of [...Object.values(O.altars), ...Object.values(O.battars), ...Object.values(O.shop)]) if (!a.taken) { a.relic.rotation.y += dt * 1.5; a.relic.position.y = 1.35 + Math.sin(this.time * 2 + a.g.position.x) * 0.05; }
      if (O.merchant) O.merchant.anim({ t: this.time, move: 0, wind: Math.max(0, Math.sin(this.time * 0.8)) * 0.4, st: 1, dt });
      if (O.portal.g.visible) {
        O.portal.disc.rotation.z -= dt * 1.5; O.portal.ring.rotation.z += dt * 0.2;
        if (Math.random() < dt * 30) fx.emit(O.portal.g.position.clone().add(V().set((Math.random() - 0.5) * 2.4, 1.7 + (Math.random() - 0.5) * 2.4, 0)), 1, 0xb090ff, { speed: 0.4, life: 1.2, gravity: -0.3 });
      }
    }
    // Umgebung
    if (this.stage) {
      this.stage.update(dt, this.time);
      this.stage.emitters.forEach((em, i) => {
        this.emitAcc[i] += em.rate * dt;
        const n = Math.floor(this.emitAcc[i]); this.emitAcc[i] -= n;
        if (n) fx.emit(em.pos, n, em.color, em.opts);
      });
    }
    this.updateAvatars(players, dt);
  }

  bossInfo() {
    if (this.bossId == null) return null;
    const v = this.enemies.get(this.bossId);
    if (!v || v.deadT != null) return null;
    return { name: v.def.name, hp: v.hp };
  }
}

function dispose(o) {
  o.traverse(c => {
    c.geometry?.dispose?.();
    const ms = Array.isArray(c.material) ? c.material : c.material ? [c.material] : [];
    for (const m of ms) { if (m.map && m.map !== GLOW) m.map.dispose(); m.dispose(); }
  });
}
