// Waldpfoten: friedliche Kulissentiere für Grasland (Ebene 1), Mine (Ebene 3) und Höllenschlund (Ebene 5). Nur Darstellung –
// jeder Spieler sieht sie bei sich, die Simulation kennt sie nicht. Sie laufen, flattern, gleiten und rasten um einen festen Platz,
// weichen dem Spieler aus und spielen ihren Besiegt-Clip, wenn neben ihnen etwas explodiert (später kommen sie wieder).
// Modelle und Animationen (Idle, Walk/Fly, Death): Paket „Waldpfoten“ des Projektinhabers. Plätze würfelt der Seed der Karte.
import * as THREE from 'three';
import { creatures, loadCreature, spawnCreature } from './assets.js';
import { makeRng } from './rng.js';
import { GLOW } from './fx.js';
import { hinten, verborgen, taktBei, knochenVon } from './scenegraph.js';

export const FAUNA = {
  1: ['ladybug', 'blue_wing', 'sky_swallow', 'glowfly'],
  3: ['mine_mouse', 'pit_rat', 'geode_snail', 'lamp_louse'],
  5: ['fire_wing', 'ember_newt', 'cinder_crab', 'ash_kite'],
};
const HD = { 1: 'morgenhain', 3: 'erzherz', 5: 'glutthron' };   // Ebenen, deren Tiere es hochaufgelöst gibt (assets/<Ordner>/<Tier>.glb, …_mobil.glb für die Quest)
export const loadFauna = (level, light = false) => Promise.all((FAUNA[level] || []).map(id => creatures[id] ? null : HD[level] ? loadCreature(id, `assets/${HD[level]}/${id}${light ? '_mobil' : ''}.glb`).catch(() => loadCreature(id, `assets/creatures/${id}.glb`)) : loadCreature(id, `assets/creatures/${id}.glb`)));

// Art: m = Bewegung (walk = läuft am Boden, fly = flattert um den Platz, glide = kreist hoch oben), v = Geschwindigkeit (m/s),
// r = Umkreis um den Platz, h = Flughöhe [von, bis], near = Sichtweite, pause = Rast [von, bis] in s, flee = Abstand, ab dem es flieht,
// side = läuft seitwärts (Krabbe), perch = landet zwischendurch (Falter), glow = Lichtschein
const KIND = {
  ladybug: { m: 'walk', v: 0.045, r: 0.4, near: 7, pause: [1, 4], flee: 0.5 },
  blue_wing: { m: 'fly', v: 0.7, r: 1.8, h: [0.4, 1.2], near: 22, perch: true },
  sky_swallow: { m: 'glide', v: 6.5, r: 12, h: [6, 9], near: 80 },
  glowfly: { m: 'fly', v: 0.35, r: 2.2, h: [0.3, 1.6], near: 26, glow: 0xd8ff7a },
  mine_mouse: { m: 'walk', v: 0.19, r: 1.3, near: 14, pause: [0.6, 3], flee: 1.8 },
  pit_rat: { m: 'walk', v: 0.26, r: 1.5, near: 16, pause: [1.5, 4.5], flee: 2.0 },
  geode_snail: { m: 'walk', v: 0.03, r: 0.5, near: 10, pause: [2, 6], flee: 0 },
  lamp_louse: { m: 'walk', v: 0.12, r: 0.6, near: 9, pause: [0.3, 1.5], flee: 0.8, line: true },
  fire_wing: { m: 'fly', v: 0.8, r: 2.0, h: [0.8, 2.0], near: 28, glow: 0xff8a30 },
  ember_newt: { m: 'walk', v: 0.12, r: 0.7, near: 14, pause: [4, 10], flee: 1.4 },
  cinder_crab: { m: 'walk', v: 0.2, r: 1.2, near: 16, pause: [1, 3.5], flee: 1.6, side: true },
  ash_kite: { m: 'glide', v: 4.5, r: 18, h: [9, 14], near: 90 },
};

// Ein Tier: home = { x, z }, ok(x, z) = darf dort laufen, H(x, z) = Bodenhöhe, line = [dx, dz] für Läufer in einer Reihe
class Kleintier { constructor(s) { this.s = s; } get alive() { return !this.s.dead; } }   // eine Klasse statt get im Objekt (siehe Lage in lebenswelt.js)
function makeCritter(id, home, H, ok, rnd, o = {}) {
  const k = KIND[id], c = spawnCreature(id), root = new THREE.Group(); root.add(c.root);
  for (const m of c.mats) m.userData.shared = false;
  const A = c.actions; let cur = null;
  const play = (n, fade = 0.2, once = false, speed = 1) => { const a = A[n]; if (!a) return; if (cur === a && !once) { a.timeScale = speed; return; } a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed; if (cur && cur !== a) a.crossFadeFrom(cur, fade, false); a.play(); cur = a; };
  if (k.glow) { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: k.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 })); g.scale.setScalar(0.22); g.position.y = 0.01; root.add(g); }
  const h0 = k.h ? k.h[0] + rnd() * (k.h[1] - k.h[0]) : 0, r = (o.r ?? k.r) * (0.8 + rnd() * 0.4), ph = rnd() * 6.283, dir = rnd() < 0.5 ? 1 : -1;
  const s = { x: home.x, z: home.z, y: H(home.x, home.z), tx: home.x, tz: home.z, wait: rnd() * 3, yaw: rnd() * 6.283, a: ph, flyT: 4 + rnd() * 6, perchT: 0, dead: 0, gone: 0, lineT: rnd() * 6 };
  const pick = () => { for (let i = 0; i < 8; i++) { let x, z; if (o.line) { const u = (rnd() * 2 - 1) * r; x = home.x + o.line[0] * u; z = home.z + o.line[1] * u; } else { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; x = home.x + Math.cos(a) * d; z = home.z + Math.sin(a) * d; } if (ok(x, z)) { s.tx = x; s.tz = z; return; } } s.tx = home.x; s.tz = home.z; };
  play(k.m === 'walk' ? 'Idle' : 'Fly'); c.mixer.update(rnd() * 3);
  const skel = knochenVon(root); let lag = 0, bild = Math.floor(rnd() * 6), offen = 0;
  const weit = k.near * 1.3; let mass = 1;
  const respawn = () => { s.x = s.tx = home.x; s.z = s.tz = home.z; s.dead = 0; s.gone = 0; s.wait = 1 + rnd() * 2; root.visible = true; root.scale.setScalar(mass = 1); c.root.rotation.set(0, 0, 0); play(k.m === 'walk' ? 'Idle' : 'Fly', 0.01); };
  return Object.assign(new Kleintier(s), {
    root, id,
    pos: () => root.position,
    // Explosion in der Nähe: Besiegt-Clip, Flieger stürzen zu Boden; nach einer Weile kommt das Tier zurück
    hit() { if (s.dead || !root.visible) return; s.dead = (A.Death?.getClip().duration || 1) + 1.6; s.vy = 0; play('Death', 0.08, true); },
    reset: respawn,
    update(dt, cam) {
      if (s.gone > 0) { s.gone -= dt; if (s.gone <= 0) respawn(); return; }
      const dc = Math.hypot(s.x - cam.x, s.z - cam.z), vis = dc < weit && !hinten(s.x, s.z, 9) && !(dc > 3 && verborgen(s.x, s.y, s.z, 0.8, 1));
      if (s.dead) {
        // Flieger stürzen immer schneller und behalten etwas Schwung; liegen, dann versinken sie im Boden
        let gy = H(s.x, s.z); if (k.m !== 'walk' && s.y > gy + 0.01) { s.vy += 7 * dt; s.x += Math.sin(s.yaw) * k.v * 0.5 * dt; s.z += Math.cos(s.yaw) * k.v * 0.5 * dt; gy = H(s.x, s.z); s.y = Math.max(gy, s.y - s.vy * dt); s.dead = Math.max(s.dead, 1.3); }
        s.dead -= dt; root.scale.setScalar(Math.max(0.01, Math.min(1, s.dead / 0.6)));
        root.position.set(s.x, s.y, s.z); for (const q of skel) q.rast = false; c.mixer.update(dt);
        if (s.dead <= 0) { root.visible = false; s.gone = 18 + rnd() * 10; }
        return;
      }
      if (!vis) { root.visible = false; offen += dt; if (bild++ & 3) return; } if (offen) { dt = vis ? dt + offen : offen; offen = 0; }   // wen niemand sieht, der rechnet nur jedes vierte Bild
      { const w = Math.max(0.04, Math.min(1, (weit - dc) / (weit * 0.25))); if (vis && w !== mass) root.scale.setScalar(mass = w); }   // am Rand der Sichtweite wächst es unmerklich heran, statt aufzutauchen
      if (k.m === 'walk') {
        let speed = k.v, flee = k.flee && dc < k.flee;
        if (flee) { const ux = (s.x - cam.x) / (dc || 1), uz = (s.z - cam.z) / (dc || 1), nx = s.x + ux * 0.6, nz = s.z + uz * 0.6; if (ok(nx, nz) && Math.hypot(nx - home.x, nz - home.z) < r * 2.2) { s.tx = nx; s.tz = nz; s.wait = 0; speed = k.v * 3; } }
        if (s.wait > 0) { s.wait -= dt; if (vis) play(A.Putzen && Math.floor(s.x * 7.3 + s.z * 3.1) & 1 ? 'Putzen' : 'Idle', 0.25);   // jede zweite Rast wird geputzt, wo es die Bewegung gibt
        if (s.wait <= 0) pick(); }
        else { const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
          if (d < 0.03) { s.wait = k.pause[0] + rnd() * (k.pause[1] - k.pause[0]); }
          else { const st = Math.min(d, speed * dt), nx = s.x + dx / d * st, nz = s.z + dz / d * st; if (ok(nx, nz)) { s.x = nx; s.z = nz; } else s.wait = 0.5; const want = Math.atan2(dx, dz) + (k.side ? Math.PI / 2 : 0); s.yaw += ((want - s.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 6); if (vis) play('Walk', 0.15, false, speed / k.v); } }
        s.y = H(s.x, s.z);
      } else if (k.m === 'fly') {
        // Falter landen zwischendurch und rasten mit geschlossenen Flügeln
        if (k.perch && s.perchT > 0) { s.perchT -= dt; const gy = H(s.x, s.z) + 0.02; s.y += (gy - s.y) * Math.min(1, dt * 3); if (vis) play(s.y - gy < 0.05 ? 'Idle' : 'Fly', 0.2); if (s.perchT <= 0) s.flyT = 5 + rnd() * 7; }
        else {
          s.a += dt * k.v / r * dir; s.flyT -= dt;
          const x = home.x + Math.sin(s.a + ph) * r * Math.cos(s.a * 0.37), z = home.z + Math.cos(s.a * 1.3 + ph) * r * 0.8, y = H(x, z) + h0 + Math.sin(s.a * 2.1) * 0.3 + (dc < 1.5 ? 0.8 : 0);
          const want = Math.atan2(x - s.x, z - s.z); s.yaw += ((want - s.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 8);
          s.x = x; s.z = z; s.y += (y - s.y) * Math.min(1, dt * 4); if (vis) play('Fly', 0.15);
          if (k.perch && s.flyT <= 0) s.perchT = 3 + rnd() * 4;
        }
      } else {
        // Gleiter: weite Kreise hoch oben, in die Kurve geneigt
        s.a += dt * k.v / r * dir;
        const x = home.x + Math.cos(s.a) * r, z = home.z + Math.sin(s.a) * r * 0.85, y = H(home.x, home.z) + h0 + Math.sin(s.a * 1.7 + ph) * 1.2;
        s.yaw = Math.atan2(x - s.x, z - s.z) || s.yaw; s.x = x; s.z = z; s.y = y; c.root.rotation.z = -0.32 * dir;
        if (vis) play('Fly', 0.3, false, 0.55 + 0.25 * Math.max(0, Math.sin(s.a * 2.3 + ph)));
      }
      root.visible = vis; root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw;
      if (!vis) return; lag += dt; const dran = (bild++) % taktBei(s.x, s.z, dc, 12) === 0; for (const q of skel) q.rast = !dran; if (dran) { c.mixer.update(lag); lag = 0; }
    },
    dispose() { c.mixer.stopAllAction(); c.mixer.uncacheRoot(c.root); root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); for (const m of c.mats) m.dispose(); root.removeFromParent(); },
  });
}

// Plätze je Ebene aus dem Layout würfeln und die Tiere an die Welt hängen (update, reset, dispose werden umhüllt).
// world.fauna.hit(x, z, r) lässt Tiere in der Nähe einer Explosion fallen.
export function addFauna(level, L, world) {
  const ids = FAUNA[level]; if (!ids || !ids.every(id => creatures[id])) return;
  const rnd = makeRng(((L.seed || 4711) ^ 0xfa0a) >>> 0), H = L.heightAt, list = [], group = new THREE.Group(); group.name = 'waldpfoten';
  const add = (id, x, z, ok, o) => { const c = makeCritter(id, { x, z }, H, ok, rnd, o); list.push(c); group.add(c.root); };
  const pickOf = (arr) => arr[Math.floor(rnd() * arr.length)];
  if (level === 1) {
    const v = L.variant, night = v === 'nacht', dusk = v === 'herbst', storm = v === 'gewitter';
    const dry = (x, z) => !L.pond || Math.hypot(x - L.pond.x, z - L.pond.z) > L.pond.r + 0.3;
    const fl = L.flowers || [];
    if (!night) for (let i = 0; i < 12 && fl.length; i++) { const f = pickOf(fl); add('ladybug', f.x + (rnd() - 0.5) * 0.4, f.z + (rnd() - 0.5) * 0.4, dry); }
    if (!night && !storm) for (let i = 0; i < 18 && fl.length; i++) { const f = pickOf(fl); add('blue_wing', f.x, f.z, dry); }
    if (!night) for (const p of [L.hamlet, L.farm, L.hamlet, L.farm, L.ort?.burg, L.ort?.linde, L.ort?.burg, L.ort?.aqua].filter(Boolean)) add('sky_swallow', p.x + (rnd() - 0.5) * 6, p.z + (rnd() - 0.5) * 6, () => true, storm ? { r: 9 } : {});
    if ((night || dusk) && L.pond) for (let i = 0; i < (night ? 14 : 7); i++) { const a = rnd() * 6.283, d = L.pond.r + 0.5 + rnd() * 2.5; add('glowfly', L.pond.x + Math.cos(a) * d, L.pond.z + Math.sin(a) * d, () => true); }
    if (night || dusk) for (const o of [L.ort?.see, L.ort?.baum, L.ort?.friedhof].filter(Boolean)) for (let i = 0; i < 6; i++) { const a = rnd() * 6.283, d = o.r * (0.6 + rnd() * 0.4); add('glowfly', o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, () => true); }
    if (night) for (let i = 0; i < 8 && fl.length; i++) { const f = pickOf(fl); add('glowfly', f.x, f.z, () => true); }
  } else if (level === 3) {
    const ok = (x, z) => L.walkAt(x, z) && !(L.pitAt && L.pitAt(x, z));
    const props = (L.props || []).filter(p => /Crate|Barrel|Holzstapel|Kohle|Lore|Kiste|Seil/i.test(p.n));
    for (let i = 0; i < 6; i++) { const p = props.length ? pickOf(props) : pickOf(L.nodes); const a = rnd() * 6.283, x = p.x + Math.cos(a) * 1.0, z = p.z + Math.sin(a) * 1.0; if (ok(x, z)) add('mine_mouse', x, z, ok); }
    // Ratten am Rand der Stollen: von einem Knoten in Richtung einer Wand
    for (let i = 0, n = 0; i < 60 && n < 5; i++) { const nd = pickOf(L.nodes), [dx, dz] = pickOf([[1, 0], [-1, 0], [0, 1], [0, -1]]); let d = 0.8; while (d < 6 && ok(nd.x + dx * (d + 0.6), nd.z + dz * (d + 0.6))) d += 0.4; const x = nd.x + dx * d, z = nd.z + dz * d; if (!ok(x, z)) continue; add('pit_rat', x, z, ok, { line: [dz, dx], r: 1.6 }); n++; }
    // Geodenschnecken an den Erzadern der Wände
    for (const q of (L.seams || []).slice(0, 12)) { if (rnd() < 0.45) continue; const off = (q.w ? q.w / 2 : 0.8) - 0.35, x = q.x + (q.horiz ? 0 : q.side * off), z = q.z + (q.horiz ? q.side * off : 0); if (ok(x, z)) add('geode_snail', x, z, ok, { line: q.horiz ? [1, 0] : [0, 1], r: 0.6 }); }
    // Laternenasseln in kurzen Reihen an den Pfosten der Türstöcke
    for (let i = 0, n = 0; i < 40 && n < 3; i++) { const f = pickOf(L.frames || []); if (!f) break; const sd = rnd() < 0.5 ? -1 : 1, px = f.x + Math.cos(f.rot) * (f.w / 2 - 0.3) * sd, pz = f.z - Math.sin(f.rot) * (f.w / 2 - 0.3) * sd; if (!ok(px, pz)) continue; const lx = Math.sin(f.rot), lz = Math.cos(f.rot); for (let j = 0; j < 3; j++) add('lamp_louse', px + lx * (j - 1) * 0.18, pz + lz * (j - 1) * 0.18, ok, { line: [lx, lz], r: 0.7 }); n++; }
  } else if (level === 5) {
    const ok = (x, z) => L.walk(x, z, -0.3);
    for (const p of (L.pools || []).slice(0, 6)) add('fire_wing', p.x, p.z, () => true, { r: Math.max(1.4, p.r * 0.8) });
    for (const p of (L.pools || [])) { if (rnd() < 0.3) continue; const a = rnd() * 6.283, x = p.x + Math.cos(a) * (p.r + 0.7), z = p.z + Math.sin(a) * (p.r + 0.7); if (ok(x, z)) add('ember_newt', x, z, ok); }
    const isl = [L.island, L.ledge].filter(Boolean); for (const c of isl) for (let i = 0; i < 2; i++) { const a = rnd() * 6.283, d = rnd() * (c.r - 2), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (ok(x, z)) add('cinder_crab', x, z, ok); }
    for (const c of (L.cover || []).slice(0, 4)) { const a = rnd() * 6.283, x = c.x + Math.cos(a) * (c.r + 0.8), z = c.z + Math.sin(a) * (c.r + 0.8); if (ok(x, z)) add('cinder_crab', x, z, ok); }
    const ctr = L.center || { x: 0, z: 0 }; for (let i = 0; i < 3; i++) add('ash_kite', ctr.x + (rnd() - 0.5) * 8, ctr.z + (rnd() - 0.5) * 8, () => true, { r: 14 + i * 5 });
  }
  if (!list.length) return;
  world.group.add(group);
  const u0 = world.update, r0 = world.reset, d0 = world.dispose;
  world.update = (dt, t, camPos, fx, andere) => { u0.call(world, dt, t, camPos, fx, andere); for (const c of list) c.update(dt, camPos); };
  world.reset = () => { r0?.call(world); for (const c of list) c.reset(); };
  world.dispose = () => { for (const c of list) c.dispose(); group.removeFromParent(); d0?.call(world); };
  world.fauna = { list, hit(x, z, rad = 2) { for (const c of list) { const p = c.pos(); if (Math.hypot(p.x - x, p.z - z) < rad) c.hit(); } } };
}
