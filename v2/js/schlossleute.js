// Die drei Händler im Schloss und ihre Auslagen. Ihre Tafeln sind schon offen, wenn man den Laden betritt; beim ersten Besuch erklärt der Händler, was man hier tun kann. Ansprechen (rechter Abzug): plaudern.
// Mirko (Zauberladen), Olwin (Stabmacherei) und Fadelia (Kostümschneiderei) · dazu die Puppe auf dem Podest und der schwebende Stab mit Anhänger und Leuchtspur über der Vitrine.
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { MageFigure } from './mages.js';
import { haendlerDa, macheMirko } from './haendler.js';
import { Zauberstab } from './staebe.js';
import { Leuchtspur } from './spur.js';
import { LEUTE } from './schlosstexte.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lose = (l) => l[Math.floor(Math.random() * l.length)], A = V(), B1 = V();

// Eigene Farben für Figuren aus dem Magier-Bestand: Farbton drehen (Grad), Sättigung und Helligkeit; Haut und Metall bleiben, weil nur kräftige Farben gedreht werden
export function umfaerben(modell, { dreh = 0, satt = 1, hell = 1, ab = 0.22 } = {}) {
  const c = Math.cos(dreh * PI / 180), s = Math.sin(dreh * PI / 180), k = `${dreh}|${satt}|${hell}|${ab}`, neu = new Map();
  modell.traverse(o => { if (!o.isMesh || !o.material?.map) return; let m = neu.get(o.material); if (!m) { const vor = o.material, alt = vor.onBeforeCompile, sch = vor.customProgramCacheKey; m = vor.clone(); m.onBeforeCompile = (q, r) => { alt?.call(vor, q, r); q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 f = diffuseColor.rgb; float gr = max(max(f.r, f.g), f.b), kl = min(min(f.r, f.g), f.b), sa = gr > 0.001 ? (gr - kl) / gr : 0.0, warm = smoothstep(0.0, 0.10, f.r - f.b) * smoothstep(-0.02, 0.05, f.r - f.g); const vec3 ax = vec3(0.57735); vec3 d = f * ${c.toFixed(4)} + cross(ax, f) * ${s.toFixed(4)} + ax * dot(ax, f) * ${(1 - c).toFixed(4)}; d = max(mix(vec3(dot(d, vec3(0.3, 0.59, 0.11))), d, ${satt.toFixed(3)}) * ${hell.toFixed(3)}, 0.0); diffuseColor.rgb = mix(f, d, smoothstep(${ab.toFixed(2)}, ${(ab + 0.22).toFixed(2)}, sa) * (1.0 - warm * 0.92)); }`); }; m.customProgramCacheKey = () => (sch ? sch.call(vor) : '') + 'farbe' + k; neu.set(o.material, m); } o.material = m; });
}

// Händlerfigur auf Grundlage eines Magiers, gleiche Schnittstelle wie Mirko
function figur(file, { mass = 0.9, farbe = null } = {}) {
  const f = new MageFigure(mass); f.kopf = 1; f.set(file); let da = null, pause = 4, nahe = false, ruhe = 0, letzte = '';
  const zeige = (n) => { letzte = n; f.zeige(n); };
  return {
    root: f.root, f, winke() { zeige('Winken'); }, zeige, freue() { zeige(Math.random() < 0.55 ? 'Jubel' : 'Nicken'); pause = 5; }, get da() { return !!f.model; },
    update(dt, t, ziel) {
      if (f.model && da !== f.model) { da = f.model; if (farbe) umfaerben(f.model, farbe); const K = f.knochen().Staff; if (K) K.scale.setScalar(1e-4); }   // kein Stab in der Hand
      let weit = 99; if (ziel) { f.root.worldToLocal(A.copy(ziel)); weit = Math.hypot(A.x, A.z); }
      if (weit < 6.5) { if (!nahe && t > ruhe) { zeige('Winken'); ruhe = t + 25; pause = 4; } nahe = true; } else if (weit > 7.5) nahe = false;
      if ((pause -= dt) <= 0 && !f.geste) { const w = (weit < 3.8 ? ['Reden', 'Nicken', 'Reden'] : ['Nicken', 'Reden']).filter(n => n !== letzte); zeige(lose(w)); pause = weit < 3.8 ? 6 + Math.random() * 6 : 11 + Math.random() * 10; }
      f.update(dt); f.schau(dt, weit < 7 ? ziel : null);
    },
  };
}

export function macheLeute(h, M, group) {
  const { B } = M, D = h.dinge, P = [], ton = (n) => h.ton?.(n);
  // tafeln: Zustand der aufklappenden Tafeln, hubui.js liest ihn (k = 0 zu … 1 offen). Offen, solange der Laden zu sehen ist: Wer hineinschaut, sieht gleich, was es gibt
  const tafeln = {}; let mit = null;
  const person = (id, raum, x, z, ry, hoch, tf, mach) => {
    const b = B[raum], w = LEUTE[id], q = { id, raum, w, tf, hoch, wer: null, p: b.P(x, 0.22, z), i: Math.floor(Math.random() * 4), setze() { if (this.wer) return; this.wer = mach(); this.wer.root.position.copy(this.p); this.wer.root.rotation.y = b.r.ry + ry; this.wer.root.traverse(o => { o.raycast = () => {}; }); b.g.add(this.wer.root); } }; P.push(q); for (const k of tf) tafeln[k] = { soll: false, k: 0, raum };
    D.neu({ id: 'person_' + id, raum, p: V(q.p.x, q.p.y + hoch * 0.72, q.p.z), r: 0.55, hoch: hoch * 0.28 + 0.12, weite: 5.4, text: `Mit ${w.name} plaudern (${w.amt})`, tu() { if (mit !== q) beginne(q); else rede(q); } }); return q;
  };
  const mund = (q, y = 0.60) => V(q.p.x, q.p.y + q.hoch + y, q.p.z), sag = (q, text, dauer = 5) => D.sag(text, mund(q), { titel: `${q.w.name}, ${q.w.amt}`, id: 'person', farbe: q.w.farbe, dauer });
  const rede = (q) => { q.i++; q.wer?.zeige(Math.random() < 0.5 ? 'Winken' : 'Reden'); sag(q, q.w.gruss[q.i % q.w.gruss.length], 6); ton('klingel'); };
  const beginne = (q) => { if (mit) ende(false); mit = q; if (q.kennt) { rede(q); return; } q.kennt = true; q.wer?.zeige('Winken'); sag(q, q.w.hilfe, 9); ton('klingel'); };
  const ende = (gruss) => { const q = mit; if (!q) return; mit = null; if (gruss) { q.wer?.zeige('Winken'); sag(q, lose(q.w.ade), 3); } else D.D.still('person'); };
  person('mirko', 'laden', 0, -7.9, 0, 1.72, ['laden', 'pult'], () => haendlerDa() ? macheMirko() : figur('assets/mages/Orin/Orin_Elfenbein.glb'));
  person('olwin', 'stab', 0, -5.98, 0, 1.72, ['stab'], () => figur('assets/mages/Aldren/Aldren_Saphir.glb', { mass: 0.9, farbe: { dreh: -112, satt: 0.72, hell: 0.92 } }));
  person('fadelia', 'kostuem', -1.5, -6.12, 0, 1.68, ['skins'], () => figur('assets/mages/Sylva/Sylva_Jade.glb', { mass: 0.9, farbe: { dreh: 178, satt: 1.0, hell: 1.05 } }));

  person('windhild', 'besen', -3.0, -10.7, 0, 1.62, ['besen'], () => figur('assets/mages/Niva/Niva_Smaragd.glb', { mass: 0.9, farbe: { dreh: 52, satt: 0.95, hell: 1.04 } }));

  // ---- Puppe auf dem Podest: führt den gewählten Skin vor
  const pb = B.kostuem, puppe = new MageFigure(0.9), PW = pb.r.ry - 0.35; puppe.sockel = 0.64; puppe.kopf = 0.8; puppe.root.position.copy(pb.P(3.2, 0.227, -4.1)); puppe.root.rotation.y = PW; pb.g.add(puppe.root);
  let dreh = 0, pt = 0, geste = 0; const G1 = ['Winken', 'Attack', 'Jubel', 'Nicken', 'Attack', 'Reden'], G2 = ['Pose', 'Attack', 'Jubel', 'Pose', 'Winken', 'Attack'];
  h.setDoll = (file) => { if (puppe.file !== file) { dreh = 0; geste = 0; pt = 1.6; } puppe.set(file); };

  // ---- Schaustab über der Vitrine: dreht sich, lädt auf, und seine Leuchtspur zeichnet eine Schraube
  const sb = B.stab, platz = new THREE.Group(), kreis = new THREE.Group(); platz.position.copy(sb.P(-4.35, 1.30, -3.4)); platz.rotation.y = sb.r.ry + PI / 2; sb.g.add(platz); platz.add(kreis);
  const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xb48cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 })); schein.scale.setScalar(0.6); schein.position.y = 0.5; platz.add(schein);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 8, 32), new THREE.MeshLambertMaterial({ color: 0xe0a848, emissive: 0x3a2408 })); ring.position.set(0.36, 0.56, 0); ring.visible = false; platz.add(ring);
  let stab = null, anh = null, spurId = 'standard', st = 99; const spur = new Leuchtspur({ max: 300, schritt: 0.009, flug: () => stab?.flug, mitKreis: false }).an(platz), SR = V(1), SU = V(0, 0, 1), SH = V(0, 1);
  h.setWand = (model, machAnh, glow, kit = null, trail = 'standard', charmId = null) => {
    if (stab?.name_ !== model) { stab?.dispose(); stab = new Zauberstab(model, glow, { funken: group, kit }); stab.name_ = model; stab.rotation.x = PI / 2; stab.scale.setScalar(1.6); stab.position.y = 0.15; kreis.add(stab); }
    if (anh?.name_ !== charmId) { anh?.dispose?.(); if (anh) platz.remove(anh); anh = machAnh?.() || null; if (anh) { anh.name_ = charmId; anh.scale.setScalar(3.0); anh.position.set(0.36, 0.475, 0); platz.add(anh); } ring.visible = !!anh; }
    if (spurId !== trail) { spurId = trail; st = 99; } schein.material.color.set(glow);
  };
  h.auslage = () => Promise.all([stab?.bereit, anh?.bereit]);
  // ---- Fünf Stäbe auf dem Samt in der Vitrine (laden beim ersten Blick in die Stabmacherei)
  const lager = []; const lege = () => { const g = new THREE.Group(); g.position.copy(sb.P(-4.35, 0.915, -3.4)); g.rotation.y = sb.r.ry + PI / 2; sb.g.add(g);
    [['Elfenbein', 0x7ad8ff], ['Drachenhorn', 0xff8a20], ['Sternenholz', 0xd8e8ff], ['Eisbruch', 0x9cefff], ['Mondweber', 0x57ceff]].forEach(([n, f], i) => { const w = new Zauberstab('Stab_' + n, f); w.position.set(-0.6 + i * 0.3, 0, 0.16); w.rotation.y = -0.12 + (i % 2) * 0.24; w.scale.setScalar(1.35); w.visible = false; w.bereit.then(() => { w.visible = true; }); g.add(w); lager.push(w); }); };
  h.gekauft = (skin) => { const q = P.find(p => p.raum === h.raum) || mit; if (q) { q.wer?.freue(); sag(q, lose(q.w.kauf), 3.5); ton('coin'); } if (skin === true) { pt = 0; puppe.prunk?.auftritt(); puppe.zeige('Jubel'); } };

  return {
    tafeln, puppe, P, get mit() { return mit; }, beginne: (id) => beginne(P.find(p => p.id === id)), ende: () => ende(false),
    // Alle Figuren gleich laden (Aufwärmen), sonst erst beim ersten Blick in den Raum
    async lade() { for (const q of P) q.setze(); for (let i = 0; i < 240 && !(P.every(q => q.wer.da !== false) && puppe.model); i++) await new Promise(r => setTimeout(r, 25)); for (const q of P) q.wer.update(0, 0, null); return P.map(q => q.wer.root).concat(puppe.root); },
    update(dt, t, cam, S) {
      if (mit && h.raum !== mit.raum) ende(S.has(mit.raum)); if (!mit) { const q = P.find(p => p.raum === h.raum); if (q?.wer) beginne(q); }
      for (const k in tafeln) { const T = tafeln[k], auf = S.has(T.raum); if (auf && !T.soll && h.raum !== T.raum && T.k === 0) ton('blatt'); T.soll = auf; T.k = Math.max(0, Math.min(1, T.k + (T.soll ? dt : -dt) * 2.6)); T.da = S.has(T.raum); }
      for (const q of P) if (S.has(q.raum)) { q.setze(); q.wer.update(dt, t, cam); }
      if (S.has('kostuem')) { pt += dt; if (puppe.model) dreh += dt; const k = THREE.MathUtils.smootherstep(dreh % 17, 7.5, 14.5); puppe.root.rotation.y = PW + (puppe.prunk ? PI * 2 * k : 0); if (pt > (puppe.prunk ? 4 : 5)) { pt = 0; const G = puppe.prunk ? G2 : G1, n = G[geste++ % G.length]; if (n === 'Attack' || !puppe.zeige(n)) puppe.attack(); } puppe.update(dt); puppe.schau(dt, cam.distanceTo(puppe.root.position) < 6 ? cam : null); }
      if (S.has('stab') && !lager.length) lege();
      if (lager.length && S.has('stab')) { const w = lager[Math.floor(t * 0.4) % lager.length]; for (const q of lager) q.u.uLade.value += ((q === w ? 0.75 : 0.1) - q.u.uLade.value) * Math.min(1, dt * 2.5); }
      if (stab && S.has('stab')) {
        st += dt; if (st > 9) { st = 0; spur.beginne(spurId, platz, SR, SU, SH); } const z = st % 9; kreis.rotation.y = t * 0.8; kreis.position.y = Math.sin(t * 1.2) * 0.02; stab.update(dt, t, z < 3.4 ? 1 : z < 6 ? 2 : 0, stab.grund); anh?.update?.(dt, stab.l, 0, 0);
        if (spur.zustand === 'zeichnen') { if (z < 3.4) { const k = z / 3.4, w = k * 15 + 0.6, r = 0.115 + 0.035 * Math.sin(k * PI); B1.set(Math.cos(w) * r, 0.06 + k * 0.68, Math.sin(w) * r); if (!spur.P.length || spur.P[spur.P.length - 1].distanceTo(B1) > 0.008) spur.punkt(B1); else spur.kopf(B1); } else if (z > 6) spur.verpuffe(); } spur.update(dt, t);
      }
    },
  };
}
