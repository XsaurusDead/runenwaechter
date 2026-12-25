// Übungssaal im Schloss: Im Bannkreis zaubert man wie in den Ebenen (Abzug halten, Rune zeichnen, zielen, loslassen), Ziel sind drei Strohpuppen.
// Der Saal rechnet mit einer eigenen kleinen Simulation und eigener Anzeige: Münzen, Zauberplätze und die Zauber-Erfolge der Abenteuer bleiben unberührt.
// Die Schiefertafel zeichnet die Rune des gewählten Zaubers vor und daneben die eigene; an der Tafel neben dem Kreis wählt man Zauber und Seltenheit.
import * as THREE from 'three';
import { Sim, registerEnemies } from './sim.js';
import { View } from './view.js';
import { Caster } from './cast.js';
import { SPELLS, RARITY, MYTHISCH, GOETTLICH, ELEMENT, FINDABLE, MYTHEN, GOETTER, seltenheit, spellStats, wirkung } from './spells.js';
import { RUNES } from './runes.js';
import { OG, PUPPEN, KREIS, RAUM, inRaum, inWelt } from './schlossplan.js';
import { stueck } from './sammlung.js';
import { hex } from './board.js';
import { sfx } from './audio.js';
import { profile, spellOwned, mythosBekannt, upOf, addStat } from './progress.js';
import * as ss from '../../sternensiegel/control.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EL = Object.keys(ELEMENT), dez = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }), lose = (l) => l[Math.floor(Math.random() * l.length)];
const LEBEN = 320, GELENK = 0.34, WARTE = 1.0;   // Leben einer Puppe, Höhe der Feder über dem Boden, längste Abklingzeit beim Üben (Sekunden)

// Umgehauen wird eine Puppe nie zerstört: Sie liegt kurz flach und schnellt dann mit vollem Leben wieder hoch
registerEnemies({ uepuppe: { name: 'Strohpuppe', hp: LEBEN, speed: 0, walk: 0, radius: 0.36, hc: 1.05, dmg: 0, ai: 'chaser', aggro: 0, range: 0, windup: 1, lethal: (sim, e, by) => { sim.umgehauen?.(e, by); return !!sim.umgehauen; } } });

const TIPPS = ['Rühr dich am Ende der Rune kurz nicht: Dann rastet sie ein.', 'Eingerastet darfst du in Ruhe zielen. Erst das Loslassen wirkt den Zauber.', 'Groß zeichnen hilft. Aus dem Arm, nicht aus dem Handgelenk.', 'Geschlossene Runen wie Kreis und Raute darfst du überall beginnen.', 'Ein Fluch vor dem großen Zauber lässt ihn stärker treffen.', 'Verlangsamte Gegner nehmen von manchen Zaubern mehr Schaden.', 'Rune verpatzt? Mit der Greiftaste rechts brichst du einen eingerasteten Zauber ab.', 'Legendäre Zauber können etwas Besonderes. Probier es hier aus!'];
const STAEBE = ['Lauter Übungsstäbe. Einer ist angeknabbert.', 'Der hier niest Funken, wenn man ihn schüttelt.', 'Auf dem Griff steht: „Bitte nicht auf Olwin richten.“', 'Ein Stab ist nur ein Kochlöffel mit Glitzer.', 'Dieser Stab summt. Lieber zurück damit.'];
const AUA = ['Die Puppe federt beleidigt zurück.', 'Stroh rieselt. Sie hält noch.', 'Boing!', 'Hat die Puppe gerade geseufzt?', 'Sie nickt. Offenbar einverstanden.'];

// ---- Kreidestrich: ein Band entlang der Punkte, das sich wie von Hand geführt aufbaut (setDrawRange statt neuer Bilder)
let KREIDE = null;
const kreide = () => {
  if (KREIDE) return KREIDE; const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'), B = g.createImageData(256, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, r = Math.abs(y - 15.5) / 15.5, korn = Math.random(), a = r > 0.72 + 0.24 * korn ? 0 : korn < 0.10 + 0.34 * r * r ? 70 : 200 + 55 * Math.random(); B.data[i] = B.data[i + 1] = B.data[i + 2] = 255; B.data[i + 3] = a; }
  g.putImageData(B, 0, 0); KREIDE = new THREE.CanvasTexture(c); KREIDE.wrapS = THREE.RepeatWrapping; KREIDE.anisotropy = 4; return KREIDE;
};
const N = 96;
class Strich {
  constructor(elter, breit) {
    const g = this.geo = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.U = new THREE.BufferAttribute(new Float32Array(N * 4), 2); g.setAttribute('position', this.P); g.setAttribute('uv', this.U);
    const I = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I); this.breit = breit; this.L = [];
    this.netz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: kreide(), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.netz.frustumCulled = false; this.netz.visible = false; this.netz.renderOrder = 3; this.netz.raycast = () => {}; elter.add(this.netz);
  }
  // Punkte im Einheitsquadrat (y nach oben), gleichmäßig nach Länge verteilt; gross: Kantenlänge auf der Tafel in Metern
  setze(pts, gross, farbe) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const ganz = L.at(-1) || 1, Q = []; let k = 0;
    for (let i = 0; i < N; i++) { const s = ganz * i / (N - 1); while (k < L.length - 2 && L[k + 1] < s) k++; const f = Math.min(1, Math.max(0, (s - L[k]) / ((L[k + 1] - L[k]) || 1))); Q.push([(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f - 0.5) * gross, (pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f - 0.5) * gross]); }
    for (let i = 0; i < N; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * this.breit / 2, ny = (b[0] - a[0]) / l * this.breit / 2; this.P.setXYZ(i * 2, Q[i][0] + nx, Q[i][1] + ny, 0); this.P.setXYZ(i * 2 + 1, Q[i][0] - nx, Q[i][1] - ny, 0); const u = i / (N - 1) * ganz * gross * 2.2; this.U.setXY(i * 2, u, 1); this.U.setXY(i * 2 + 1, u, 0); }
    this.P.needsUpdate = this.U.needsUpdate = true; this.Q = Q; this.netz.material.color.set(farbe); this.netz.visible = true;
  }
  // k 0..1: so weit ist der Strich gezeichnet; gibt den Kopf zurück
  bis(k) { const n = Math.max(1, Math.round((N - 1) * k)); this.geo.setDrawRange(0, n * 6); return this.Q?.[n]; }
}

// D: { hub, layout, G, rig, camera, scene, fx, texts, beams, me, stations, casting, burg, announce, shake, flash, frei(), andere(), wurf(), leicht, vorwaermen(objekte), hinweis(an), erfolge() }
export function macheUebung(D) {
  const { hub, G, rig, me, casting, fx, texts } = D, r = RAUM.uebung, b = hub.raeume.uebung, col = D.layout.colFor(OG), dinge = hub.dinge, st = D.stations.boards.uebung;
  const W = (x, y, z) => { const [a, c] = inWelt(r, x, z); return V(a, OG + y, c); }, MITTE = W(KREIS.x, 0, KREIS.z);
  const S = { el: 0, blatt: 0, hinweis: 0, wahl: 'feuerball', q: 0, geuebt: '', genau: 0, bild: null, daneben: false, schaden: 0, letzt: -9, gefaellt: 0, name: '' };
  const zauber = () => SPELLS[S.wahl], L = { name: 'Übungssaal', R: 60, col, heightAt: () => OG, ceil: 3.9, level: 0 };

  // ---------------------------------------------------------------- Die drei Strohpuppen: Pendel auf einer Feder
  const P = PUPPEN.map(([x, z, ry], i) => { const g = new THREE.Group(), kipp = new THREE.Group(); g.position.copy(W(x, 0, z)); kipp.position.y = GELENK; g.add(kipp); b.g.add(g); stueck(b, 'UE_Puppe', new THREE.Matrix4().makeRotationY(r.ry + ry), { elter: kipp, grob: D.leicht ? 1 : 0 }); return { i, g, kipp, x: g.position.x, z: g.position.z, a: 0, c: 0, va: 0, vc: 0, liegt: 0, da: 0, dc: 0, ruhe: true }; });
  const ACHSE = V(), stoss = (p, dx, dz, k) => { const l = Math.hypot(dx, dz) || 1; p.va += dx / l * k; p.vc += dz / l * k; p.ruhe = false; };
  const federn = (p, dt) => {
    if (p.ruhe && !p.liegt) return; if (p.liegt > 0) { p.liegt -= dt; if (p.liegt <= 0) { p.liegt = 0; auf(p); } }
    for (let n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, i = 0; i < n; i++) { const za = p.liegt ? p.da * 1.34 : 0, zc = p.liegt ? p.dc * 1.34 : 0, k = p.liegt ? 70 : 46, d = p.liegt ? 7.5 : 2.3; p.va += ((za - p.a) * k - p.va * d) * h; p.vc += ((zc - p.c) * k - p.vc * d) * h; p.a += p.va * h; p.c += p.vc * h; const m = Math.hypot(p.a, p.c), max = p.liegt ? 1.42 : 0.62; if (m > max) { p.a *= max / m; p.c *= max / m; p.va *= -0.3; p.vc *= -0.3; } }
    const m = Math.hypot(p.a, p.c); if (m < 0.002 && Math.hypot(p.va, p.vc) < 0.02 && !p.liegt) { p.a = p.c = p.va = p.vc = 0; p.ruhe = true; }
    if (m > 1e-5) p.kipp.quaternion.setFromAxisAngle(ACHSE.set(p.c / m, 0, -p.a / m), m); else p.kipp.quaternion.identity();
  };
  const stroh = (p, n) => { fx.emit(V(p.x + p.a * 0.9, OG + 1.25, p.z + p.c * 0.9), n, 0xe2c070, { speed: 1.7, life: 0.7, gravity: 5, jitter: 0.25 }); };
  const auf = (p) => { const e = p.e; if (e) { e.st = 1; e.stT = 0; e.hp = e.maxHp; e.dots = []; e.curseT = e.markT = e.rootT = e.slowT = e.stunT = 0; } hub.ton?.('blatt', W(...[PUPPEN[p.i][0], 1, PUPPEN[p.i][1]])); };

  // ---------------------------------------------------------------- Simulation und Anzeige (entstehen beim ersten Betreten)
  const ich = { get id() { return me.id; }, get slot() { return me.slot; }, inGame: true, alive: true, head: { x: 0, y: 0, z: 0 } }, LP = { mana: 100, maxMana: 100, alive: true, manaPause: 0, castN: 0 };
  const andere = () => D.andere().map(p => ({ ...p, inGame: true, alive: true })); let sim = null, view = null, caster = null, bereit = false, ruht = 0;
  const UG = Object.create(G);
  const melde = (ev) => {
    if (ev.t === 'dmg') { for (const [id, a] of ev.l) { const p = P.find(q => q.e?.id === id); if (!p) continue; if (!p.liegt) { const h = p.von || ich.head; stoss(p, p.x - h.x, p.z - h.z, Math.min(3.4, 0.35 + a * 0.045)); } if (Math.random() < 0.8) stroh(p, Math.min(16, 3 + Math.round(a / 6))); S.schaden += a; } S.letzt = performance.now(); if (uhr > 0) male = true; }
    if (/^(fx|zn|zx|dmg)$/.test(ev.t)) view.handle(ev);
  };
  const io = { emit: melde, players: () => [ich, ...andere()], sendTo(pid, ev) { if (pid !== me.id) return; const f = ev.t === 'heal' ? ['+' + Math.round(ev.a), '#7dff9a'] : ev.t === 'mana' ? [`+${ev.a} Mana`, '#6aaaff'] : null; if (f && ev.a >= 0.5 && !ev.quiet) texts.add(f[0], rig.headForward(1.2).setY(rig.headPos().y - 0.25), f[1], 0.13); } };
  function baue() {
    if (sim) return;
    view = new View({ scene: D.scene, fx, texts, beams: D.beams, camera: D.camera, ebene: 0, myId: () => me.id, mySlot: () => me.slot, shake: D.shake, flash: D.flash, hell() {} }, L, hub);
    // Die Puppen stehen schon im Raum: die Anzeige bekommt sie, statt eigene Figuren zu bauen
    view.createEnemy = (id, key, x, y, z) => { const p = P.find(q => q.e?.id === id) || P[0], w = 0.8, { bar, fill, balken } = view.makeBar(w); bar.visible = false; bar.position.y = 2.12; p.g.add(bar);
      const v = { id, key, def: sim.enemies.find(e => e.id === id).def, look: { bar: 1.85 }, root: p.g, model: p.kipp, mixer: { update() {}, stopAllAction() {}, uncacheRoot() {} }, actions: {}, mats: [], shs: 0, h: 1.9, tall: true, hang: { r: 0.3, steht: false, x: 0, z: 0, gx: 0, gz: 0 }, tx: x, ty: y, tz: z, trot: 0, hp: 100, st: 1, t: 0, flashT: 0, tint: 0, lastSt: 1, grazeT: 9, bar, fill, balken, barW: w, puppe: p }; view.enemies.set(id, v); return v; };
    view.dropEnemy = (v) => { v.puppe.g.remove(v.bar); if (v.marker) v.puppe.g.remove(v.marker); v.puppe.g.visible = true; };
    sim = new Sim(io, L, {}); sim.ai = (e, dt) => { for (const k of ['slowT', 'stunT']) if (e[k] > 0) e[k] -= dt; };
    // Flächenzauber bleiben im Saal, auch wenn man über die Puppen hinweg auf die Wand zielt
    const ziel = sim.aimPoint.bind(sim); sim.aimPoint = (...a) => { const [x, z] = inRaum(r, ...ziel(...a)); return inWelt(r, Math.max(-4.9, Math.min(4.9, x)), Math.max(-9.4, Math.min(-0.6, z))); };
    sim.umgehauen = (e, by) => { const p = P.find(q => q.e === e); if (!p || p.liegt) return; const h = p.von || ich.head, l = Math.hypot(p.x - h.x, p.z - h.z) || 1; p.da = (p.x - h.x) / l; p.dc = (p.z - h.z) / l; p.liegt = 2.3; p.ruhe = false; e.st = 5; e.stT = 999; e.dots = []; stroh(p, 34); sfx('umfall'); if (by === me.id) { S.gefaellt++; addStat('puppen'); D.erfolge(); texts.add('Umgehauen!', V(p.x, OG + 2.35, p.z), '#ffe2a0', 0.24, 1.3); male = true; } };
    for (const p of P) { p.e = sim.spawn('uepuppe', p.x, p.z); Object.assign(p.e, { x: p.x, z: p.z, y: OG, rot: 0, st: 1, home: { x: p.x, z: p.z } }); }
    UG.layout = { ...L, heightAt: (x, z) => { const [a, c] = inRaum(r, x, z); return Math.abs(a) > 5.4 || c < -9.8 || c > 0.3 ? OG + 9 : OG; } }; UG.view = view;   // Ziellinie endet an der Wand
    UG.cds = {}; UG.sim = { onCast(pid, slot, msg) { for (const p of P) p.von = null; sim.onCast(pid, slot, msg); hub.ctx.sende('uebung', { p: me.slot, m: msg }); } };
    caster = new Caster({ G: UG, LP, me: ich, rig, fx });
    Object.assign(UG, {
      equipped: () => [{ id: G.char.base[0], rarity: 0, key: 'b0' }, { id: G.char.base[1], rarity: 0, key: 'b1' }, { id: S.wahl, rarity: S.q, key: 's0' }],
      canCast: () => U.an && D.frei() && !caster.channeling(), blocked: (e) => caster.blocked(e),
      cast(entry, o, d) { if (!caster.cast(entry, o, d)) return; UG.cds[entry.key] = Math.min(UG.cds[entry.key], WARTE); D.wurf(); S.schaden = 0; S.letzt = performance.now(); S.name = SPELLS[entry.id].name; ruht = 0; uhr = 5; male = true; },
      onRune(k) { S.genau = k; S.daneben = false; merkeStrich(casting.pts2, '#ffe9a8'); },
      floatText(t, f) { if (t === '?') { S.genau = casting.guess?.score || 0; S.daneben = true; merkeStrich(casting.pts2, '#ff9a8a'); t = 'Nicht erkannt'; f = '#ffb0a0'; } G.floatText(t, f); },
    });
  }

  // ---------------------------------------------------------------- Schiefertafel an der Rückwand: Vorlage, eigene Zeichnung, Auswertung
  const tafel = new THREE.Group(); tafel.matrixAutoUpdate = false; tafel.matrix.copy(b.M(0, 1.84 + 0.76, -9.985 + 0.046)); tafel.matrixWorldNeedsUpdate = true; b.g.add(tafel);
  const c = document.createElement('canvas'); c.width = 1168; c.height = 472; const g = c.getContext('2d'), bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
  const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(2.92, 1.18), new THREE.MeshBasicMaterial({ map: bild, transparent: true, depthWrite: false, fog: false })); flaeche.renderOrder = 2; flaeche.raycast = () => {}; tafel.add(flaeche);
  const vor = new Strich(tafel, 0.036), dein = new Strich(tafel, 0.036); vor.netz.position.set(-1.02, -0.06, 0.004); dein.netz.position.set(-0.06, -0.06, 0.004);
  const kopf = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, depthWrite: false, fog: false })); kopf.renderOrder = 4; kopf.visible = false; kopf.raycast = () => {}; tafel.add(kopf);
  const GR = 0.62; let vorT = 0, deinK = 1, male = true, uhr = 0;
  const merkeStrich = (pts, farbe) => { if (!pts || pts.length < 3) return; const X = pts.map(p => p.x), Y = pts.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.max(x1 - x0, y1 - y0) || 1; dein.setze(pts.map(p => [0.5 + (p.x - (x0 + x1) / 2) / s, 0.5 + (p.y - (y0 + y1) / 2) / s]), GR, farbe); deinK = 0; male = true; };
  const vorlage = () => { const q = RUNES[zauber().rune]; vor.setze(q.closed ? [...q.pts, q.pts[0]] : q.pts, GR, hex(zauber().color)); vorT = 0; male = true; };
  const schreibe = (t, x, y, gr, farbe, breit, wo = 'left', fett = true) => { g.textAlign = wo; g.font = `${fett ? 700 : 500} ${gr}px "Alegreya Sans", Georgia, sans-serif`; const w = g.measureText(t).width; if (w > breit) g.font = `${fett ? 700 : 500} ${gr * breit / w}px "Alegreya Sans", Georgia, sans-serif`; g.fillStyle = farbe; g.fillText(t, x, y); };
  const malen = () => {
    const sp = zauber(), f = '#' + new THREE.Color(sp.color).lerp(new THREE.Color(0xffffff), 0.35).getHexString(); g.clearRect(0, 0, 1168, 472); g.textBaseline = 'middle'; g.strokeStyle = 'rgba(236,240,232,0.30)'; g.lineWidth = 4; g.setLineDash([10, 9]); for (const x of [376, 752]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x, 440); g.stroke(); } g.setLineDash([]);
    schreibe('So geht sie', 178, 46, 46, 'rgba(238,242,234,0.86)', 330, 'center'); schreibe('Deine Rune', 562, 46, 46, 'rgba(238,242,234,0.86)', 330, 'center'); if (!dein.Q) { schreibe('Tritt in den', 562, 224, 44, 'rgba(238,242,234,0.62)', 330, 'center', false); schreibe('Bannkreis!', 562, 278, 44, 'rgba(238,242,234,0.62)', 330, 'center', false); }
    schreibe(sp.name, 956, 50, 62, f, 380, 'center'); schreibe(`Rune: ${RUNES[sp.rune].name}`, 956, 106, 42, 'rgba(238,242,234,0.86)', 380, 'center', false);
    if (S.genau) { const k = Math.round(S.genau * 100); schreibe(S.daneben ? 'Nicht erkannt' : `${k} %`, 956, 206, S.daneben ? 62 : 118, S.daneben ? '#ff9a8a' : k >= 93 ? '#9aff9a' : '#ffe9a8', 380, 'center'); schreibe(S.daneben ? 'Schau links noch mal hin' : k >= 93 ? 'makellos!' : k >= 85 ? 'sehr sauber' : 'gut getroffen', 956, 284, 42, 'rgba(238,242,234,0.86)', 390, 'center', false); }
    if (S.schaden) schreibe(`${S.name}: ${dez(S.schaden)} Schaden`, 956, 356, 42, '#ffc890', 390, 'center'); if (S.gefaellt) schreibe(`Umgehauen: ${S.gefaellt}`, 956, 416, 42, '#ffe2a0', 390, 'center');
    bild.needsUpdate = true; male = false;
  };

  // ---------------------------------------------------------------- Auswahl neben dem Kreis: Element, Zauber, Seltenheit
  const waehle = (id, q = S.q) => { S.wahl = id; S.q = q; S.genau = 0; S.schaden = 0; dein.netz.visible = false; dein.Q = null; if (UG.cds) UG.cds.s0 = 0; vorlage(); sfx('draw'); st.invalidate(); };
  st.set((ui) => {
    const { W: B } = ui, mythos = S.el === EL.length, gott = S.el > EL.length, alle = gott ? GOETTER : mythos ? MYTHEN : FINDABLE.filter(id => SPELLS[id].el === EL[S.el]), JE = 5, seiten = Math.ceil(alle.length / JE), blatt = Math.min(S.blatt || 0, seiten - 1), ids = alle.slice(blatt * JE, blatt * JE + JE), sp = zauber(), hat = spellOwned(S.wahl), up = upOf(S.wahl), werte = spellStats(S.wahl, S.q, up), w = wirkung(S.wahl, up, S.q);
    ui.frame('Übungssaal', 'Probier jeden Zauber aus'); ui.tabs([...EL.map(e => ELEMENT[e].name), MYTHISCH.name, GOETTLICH.name], S.el, 108, (i) => { S.el = i; S.blatt = 0; sfx('draw'); }, { colors: [...EL.map(e => hex(ELEMENT[e].color)), '#ff5a68', '#ffe08a'] });
    const rh = seiten > 1 ? 88 : Math.min(100, 512 / ids.length); if (seiten > 1) { ui.button(36, 622, 120, 58, '‹', () => { S.blatt = (blatt + seiten - 1) % seiten; sfx('draw'); }, { size: 34 }); ui.text(`${blatt + 1} / ${seiten}`, 226, 651, { size: 25, align: 'center', color: '#b8acc8' }); ui.button(296, 622, 120, 58, '›', () => { S.blatt = (blatt + 1) % seiten; sfx('draw'); }, { size: 34 }); }
    ids.forEach((id, i) => { const q = SPELLS[id], y = 174 + i * rh, h = rh - 9, eigen = spellOwned(id), kenn = !mythos || mythosBekannt(id); ui.button(36, y, 380, h, kenn ? q.name : '? ? ?', () => { if (kenn) waehle(id, gott ? 5 : mythos ? 4 : Math.min(3, S.q)); else { S.hinweis = performance.now() + 6000; sfx('locked'); st.invalidate(); } }, { sel: id === S.wahl, lock: !kenn, align: 'left', reserve: 66, sub: gott ? eigen ? 'gehört dir' : 'zum Ausprobieren' : mythos ? kenn ? 'gefunden' : 'noch nicht gefunden' : eigen ? 'gehört dir' : 'zum Ausprobieren', color: kenn ? '#ffffff' : '#a8808a', size: 26 }); if (kenn) ui.rune(q.rune, 350, y + h / 2 - 27, 54, hex(q.color)); });
    const x = 436, br = B - 36 - x; ss.row(ui.g, x, 174, br, 132, hex(sp.color)); ui.rune(sp.rune, x + 14, 184, 112, hex(sp.color)); ui.text(sp.name, x + 142, 206, { size: 33, bold: true, title: true, color: '#fff3d4', maxW: br - 160 }); ui.text(sp.kurz || sp.desc, x + 142, 244, { size: 22, color: '#cfe0ee', maxW: br - 160 }); ui.text(`Rune: ${RUNES[sp.rune].name}`, x + 142, 278, { size: 22, color: '#a8bccd', maxW: br - 160 });
    if (sp.goettlich) { ss.row(ui.g, x, 322, br, 128, '#ffc85a'); ui.text('Göttlich', x + br / 2, 362, { size: 38, bold: true, title: true, align: 'center', color: '#ffe08a' }); ui.text('Kostet bei Mirko einen Rubin. Rubine lassen nur Bosse fallen.', x + br / 2, 414, { size: 22, align: 'center', color: '#ffeccc', maxW: br - 40 }); } else if (sp.mythisch) { ss.row(ui.g, x, 322, br, 128, '#ff2a3c'); ui.text('Mythisch', x + br / 2, 362, { size: 38, bold: true, title: true, align: 'center', color: '#ff6a74' }); ui.text('Nur in Truhen, höchst selten. Schon voll ausgebaut.', x + br / 2, 414, { size: 22, align: 'center', color: '#ffc4c4', maxW: br - 40 }); } else RARITY.forEach((R, i) => ui.button(x + (i % 2) * (br / 2 + 4), 322 + Math.floor(i / 2) * 68, br / 2 - 4, 60, R.name, () => waehle(S.wahl, i), { sel: S.q === i, color: hex(R.color), size: 25 }));
    ui.text(`${w[0]}: ${w[1]}${w[2] === 'Schaden' ? '' : ' ' + w[2]} · ${sp.mana} Mana · lädt ${dez(werte.cd, 1)} s`, x + br / 2, 484, { size: 23, align: 'center', bold: true, color: '#ffe2a0', maxW: br - 10 });
    ui.wrap(S.hinweis > performance.now() ? 'Mythische Zauber liegen in etwa jeder zweihundertsten Truhe. Wer einen findet, darf ihn hier für immer üben.' : sp.goettlich ? 'Hier darfst du jeden göttlichen Zauber wirken, auch ohne Rubin.' : sp.mythisch ? 'Kein Laden der Welt verkauft ihn, und nichts macht ihn stärker.' : S.q === 3 && sp.legend ? `Legendär: ${sp.legend}.` : hat ? 'Mit deinen Verbesserungen aus dem Zauberladen.' : 'Freischalten kannst du ihn unten bei Mirko im Zauberladen.', x + br / 2, 524, br - 40, { size: 22, align: 'center', color: S.q >= 3 ? hex(seltenheit(S.q).color) : '#cfe0ee', maxLines: 2 });
    ui.wrap('Beim Üben kostet Zaubern nichts, und alles lädt in einer Sekunde nach.', x + br / 2, 602, br - 40, { size: 21, align: 'center', color: '#a8bccd', maxLines: 2 });
    ui.text(`${G.char.name}: ${G.char.base.map(id => `${SPELLS[id].name} (${RUNES[SPELLS[id].rune].name})`).join(' · ')}`, B / 2, 706, { size: 21, align: 'center', color: '#b8acc8', maxW: B - 90 });
  });

  // ---------------------------------------------------------------- Bannkreis: leuchtet auf, sobald man hineintritt
  const ring = new THREE.Mesh(new THREE.RingGeometry(KREIS.r - 0.34, KREIS.r + 0.02, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 }, f: { value: new THREE.Color(0x58e8d8) } },
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float k, t; uniform vec3 f; varying vec2 p; void main() { float r = length(p), a = atan(p.y, p.x), rand = smoothstep(1.12, 1.30, r) * smoothstep(1.48, 1.36, r), lauf = 0.55 + 0.45 * sin(a * 3.0 - t * 1.6) * sin(a * 5.0 + t * 0.9); gl_FragColor = vec4(f * rand * (0.30 + 0.70 * lauf) * k, 1.0); }' }));
  ring.position.copy(MITTE).y += 0.026; ring.visible = false; ring.renderOrder = 2; ring.raycast = () => {}; b.g.add(ring);

  // ---------------------------------------------------------------- Dinge zum Anfassen
  for (const p of P) dinge.neu({ id: 'puppe' + p.i, raum: 'uebung', p: V(p.x, OG + 1.15, p.z), r: 0.42, hoch: 0.7, weite: 2.6, text: 'Strohpuppe anstupsen', tu() { const h = rig.headPos(); stoss(p, p.x - h.x, p.z - h.z, 2.6); stroh(p, 9); hub.ton?.('umfallk', p.g.position); if (Math.random() < 0.4) dinge.sag(lose(AUA), V(p.x, OG + 2.3, p.z), { dauer: 3 }); } });
  { const p = W(2.05, 0.75, -3.75); dinge.neu({ id: 'uebungsstaebe', raum: 'uebung', p, r: 0.28, weite: 2.4, text: 'In den Übungsstäben wühlen', tu() { hub.ton?.('blatt', p); fx.emit(p, 10, lose([0xffe0a0, 0x9ad8ff, 0xffa0d0]), { speed: 0.7, life: 0.8, gravity: -0.4 }); dinge.sag(lose(STAEBE), p.clone().add(V(0, 0.75, 0)), { dauer: 4.5 }); } }); }
  { const p = W(-2.35, 1.2, -3.9); let i = Math.floor(Math.random() * TIPPS.length); dinge.neu({ id: 'runenhandbuch', raum: 'uebung', p, r: 0.34, weite: 2.4, text: 'Handbuch der Runen: ein Tipp', tu() { hub.ton?.('blatt', p); i = (i + 1) % TIPPS.length; dinge.sag(TIPPS[i], p.clone().add(V(0, 0.65, 0)), { dauer: 7 }); } }); }

  let kreisK = 0, begruesst = false, warm = false;
  const U = {
    an: false, geladen: false, S, P, UG, waehle, get sim() { return sim; }, get view() { return view; },
    // Zaubereffekte einmal vorab zur Grafikkarte: hinter dem Hauptmenü, sonst beim ersten Betreten
    async waermen() { if (warm || !U.geladen) return; warm = true; baue(); const m = view.makeBar(1).bar; try { await view.runeFX.ready; await D.vorwaermen([m], [view.runeFX.zw?.gruppe].filter(Boolean)); } catch (e) { warm = false; } },
    // Kreis verlassen, Raum gewechselt oder Abenteuer begonnen
    ende(still = false) { if (!U.an) return; U.an = false; if (casting.state !== 'idle') casting.cancel(); caster.ch = null; casting.g = G; D.hinweis(false); if (!still) hub.ton?.('buchzu', MITTE); },
    beginne() { if (U.an) return; baue(); U.an = true; casting.g = UG; UG.cds = {}; D.hinweis(true); sfx('rune'); rig.pulse('right', 0.3, 80); rig.pulse('left', 0.3, 80); for (let i = 0; i < 28; i++) { const w = i / 28 * 6.283; fx.emit(V(MITTE.x + Math.cos(w) * 1.36, OG + 0.08, MITTE.z + Math.sin(w) * 1.36), 1, 0x7af0e0, { speed: 0.35, life: 1.1, gravity: -1.1 }); } if (!begruesst) D.announce([{ t: 'Zeichne eine Rune!', c: '#aef6ee' }, { t: rig.mode === 'vr' ? 'Rechten Abzug halten, zeichnen, zielen, loslassen' : 'Linke Maustaste halten, zeichnen, zielen, loslassen', c: '#e8dcf4' }], 2.8); begruesst = true; },
    abzug(down) { if (down) casting.begin(); else casting.end(); },
    // Schnellzauber mit Taste (nur am Bildschirm)
    taste(n) { const e = UG.equipped()[n]; if (!e || !UG.canCast() || casting.state !== 'idle') return; if (caster.blocked(e)) { sfx('locked'); return; } UG.cast(e, rig.tip.clone(), rig.aimDir.clone()); },
    // Zauber eines Mitspielers im selben Saal: { slot, msg }
    fremd(slot, msg) { if (!Number.isInteger(slot) || slot < 0 || slot > 3 || slot === me.slot || !msg || typeof msg !== 'object' || !hub.sicht?.has('uebung') || G.state !== 'hub') return; baue(); const p = andere().find(q => q.id === 'p' + slot); for (const q of P) q.von = p?.head; sim.onCast('p' + slot, slot, msg); ruht = 0; },
    // Je Bild im Schloss, nach den Dingen und Tafeln
    update(dt, t, camQuat) {
      const h = rig.headPos(), da = hub.sicht?.has('uebung'), drin = hub.raum === 'uebung', d = Math.hypot(h.x - MITTE.x, h.z - MITTE.z); ich.head.x = h.x; ich.head.y = h.y; ich.head.z = h.z;
      if (drin && !sim) baue(); if (drin && !warm) U.waermen(); if (drin && d < KREIS.r - 0.05 && !burgflug() && D.frei()) U.beginne(); else if (U.an && (!drin || d > 3.4)) U.ende();
      kreisK += ((U.an ? 1 : 0) - kreisK) * Math.min(1, dt * 5); ring.visible = da && kreisK > 0.01; ring.material.uniforms.k.value = kreisK; ring.material.uniforms.t.value = t;
      if (U.an) { LP.mana = 100; casting.update(dt); caster.update(dt); }
      if (sim) {
        const wirkt = sim.projectiles.length || sim.zones.length || sim.timers.length || sim.wesen.length || view.projs.size || view.predicted.size || view.zones.length || view.buffs.length || sim.enemies.some(e => e.dots.length || e.curseT > 0 || e.markT > 0 || e.slowT > 0 || e.hp < e.maxHp); ruht = wirkt ? 0 : ruht + dt;
        if (ruht < 4 || U.an) {
          sim.update(dt); for (const p of P) { const e = p.e, w = Math.hypot(e.kx, e.kz); if (w > 0.4) { stoss(p, e.kx, e.kz, Math.min(3.8, w * 0.28)); e.kx = e.kz = 0; } e.x = p.x; e.z = p.z; e.y = OG; if (e.st !== 5 && e.hp < e.maxHp && !e.dots.length && performance.now() - S.letzt > 4500) e.hp = Math.min(e.maxHp, e.hp + dt * 140); }
          sim.pickups.length = 0; const s = sim.snapshot(); for (const a of s.e) { a[5] = 0; if (a[7] === 5) a[7] = 1; } view.applySnapshot(s); view.update(dt, io.players(), camQuat); for (const v of view.enemies.values()) { v.puppe.g.visible = true; if (v.bar.visible && v.hp >= 100 && !v.puppe.liegt) v.bar.visible = false; if (v.puppe.liegt) v.bar.visible = false; }
        }
      }
      for (const p of P) federn(p, dt);
      if (!da) return; if (uhr > 0) uhr -= dt; if (male) malen();
      vorT += dt; const lang = 1.7, zy = vorT % (lang + 1.6), k = Math.min(1, zy / lang), q = vor.bis(k * k * (3 - 2 * k)); kopf.visible = !!q && zy < lang + 0.15; if (q) kopf.position.set(vor.netz.position.x + q[0], vor.netz.position.y + q[1], 0.006); if (deinK < 1) { deinK = Math.min(1, deinK + dt * 1.6); dein.bis(deinK); }
    },
    // Schloss verlassen: Geschosse, Flächen und Eiswände verschwinden, Bilder werden frei
    weg() { U.ende(true); for (const p of P) { p.liegt = p.a = p.c = p.va = p.vc = 0; p.ruhe = true; p.kipp.quaternion.identity(); p.e = null; } if (!sim) return; const M = new Set(col.all.filter(q => q.tag === 'eiswall')); if (M.size) col.entferne(M); view.clear(); sim = view = caster = null; ruht = 0; },
  };
  const burgflug = () => !!D.burg?.ritt; vorlage();
  return U;
}
