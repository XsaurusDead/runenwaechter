// Die Sammlung des Schlosses (Bausatz sd, tools/schloss/sammlung.py): Drachenskelett und Fundstücke im Museum, Mobiles und Stofftiere in den Schlafzimmern.
// Was steht, steht in schlossplan.js; hier ist alles, was sich bewegt: Der Schädel schaut Besuchern nach und plaudert, das Ei klopft zurück, der Goldkäfer dreht sich um, wenn niemand hinsieht.
import * as THREE from 'three';
import { lib } from './assets.js';
import { raumstoff, istRaumstoff, belichte } from './schlossraum.js';
import { FUNDSTUECKE, HAUSRAT, RAUM } from './schlossplan.js';
import { GLOW } from './fx.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lose = (l) => l[Math.floor(Math.random() * l.length)], klemm = (x, a, b) => Math.min(b, Math.max(a, x)), ort = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const DRACHE = ['„Klapper, klapper. Das heißt: Guten Abend.“', '„Ich war der Schrecken dreier Königreiche. Heute erschrecke ich nur noch den Staubwedel.“', '„Bitte nicht am Schwanz ziehen. Letztes Mal hat das Aufhängen eine Woche gedauert.“', '„Azgoroth? Mein Neffe. War schon als Ei ein Hitzkopf.“', '„Hast du zufällig einen Backenzahn gefunden? So groß wie dein Kopf?“', '„Dreihundert Jahre ohne Rückenschmerzen. Kann ich nur empfehlen.“', '„Früher habe ich Magier gefressen. Keine Sorge, ich habe keinen Magen mehr.“'];
const EI = ['Klopf, klopf. … Es hat zurückgeklopft!', 'Das Ei ist warm. Das sollte es nicht sein.', 'Drinnen gähnt jemand.', 'Auf dem Schild steht „vermutlich leer“. Vermutlich.', 'Es rollt sich ein Stück näher an deine Hand.'];
const TAFELN = {
  SD_Ammonit: ['Riesenammonit', 'Lag im Grasland unter einem Turm und ist älter als alle Türme zusammen.'], SD_Eisblume: ['Ewige Eisblume', 'Gepflückt im Frostschloss. Sie schmilzt nicht, sie schmollt höchstens.'],
  SD_Druse: ['Amethystdruse', 'Aus der Kohlemine. Wer lange hineinschaut, hört es darin klopfen.'], SD_Phoenixfeder: ['Phönixfeder', 'Aus dem Höllenschlund. Noch immer warm, bitte nicht neben Vorhängen lagern.'],
  SD_Goldkaefer: ['Goldener Skarabäus', 'Grabbeigabe aus der Versunkenen Wüste. Bewegt sich nur, wenn niemand hinsieht.'],
};
const PLUESCH = { SD_Pluesch_Drache: ['Funkel', ['„Rawr.“ Ganz leise.', 'Funkel riecht ein bisschen nach Lagerfeuer.', 'Er bewacht das Kissen. Sehr streng.']], SD_Pluesch_Eule: ['Schuhu', ['Schuhu ist aus Watte und weiß trotzdem alles.', 'Ihre Augen folgen dir. Freundlich.', '„Schlaf gut“, steht auf dem Etikett.']], SD_Pluesch_Fuchs: ['Haselbart', ['Haselbart kuschelt zurück!', 'Der Schwanz ist das Beste an ihm.', 'In seinem Ohr steckt ein Tannennadelchen.']], SD_Pluesch_Hase: ['Mondohr', ['Mondohr hält ein Ohr hoch, falls du etwas erzählen möchtest.', 'Ganz weich. Ganz, ganz weich.', 'Er war schon auf dem Mond. Sagt er.']] };

// Bewegliches Stück, mit dem Licht seines Raums in den Ecken (nach Raumbau.fertig()). grob: 1 oder 2 nimmt eine gröbere Stufe
export function stueck(b, name, m, { elter = b.g, ton = null, grob = 0 } = {}) {
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; m.decompose(g.position, g.quaternion, g.scale); g.name = name; elter.add(g); g.updateWorldMatrix(true, false);
  const F = ton == null ? null : new THREE.Color(ton).toArray();
  for (const p of lib[name]?.parts || []) { const geo = p.geo.clone(), mat = raumstoff(p.mat), I = grob && p.geo.userData.fern?.[grob - 1]; if (I?.length) geo.setIndex(new THREE.BufferAttribute(I, 1)); if (istRaumstoff(mat)) belichte(geo, b.lampen, { oben: b.licht.oben, unten: b.licht.unten, boden: b.r.y }, b.gitter, g.matrixWorld, F); geo.userData = {}; g.add(new THREE.Mesh(geo, mat)); }
  return g;
}

export function macheSammlung({ B, neu, sag, ton, funken, bew, spaeter, fund, sicht, kam, leicht, schreck }) {
  const da = (r) => sicht().has(r), T = V();
  // ---------------------------------------------------------------- Drachenskelett: hängt an Ketten und schwingt um die Decke
  if (lib.SD_Skelett) {
    const b = B.museum, HOCH = 1.58, haken = stueck(b, 'haken', b.M(0, b.r.h - 0.02, -8.6)), quer = haken.rotation.y, leib = stueck(b, 'SD_Skelett', ort(0, -HOCH, 0), { elter: haken, grob: leicht ? 1 : 0 }); stueck(b, 'SD_Ketten', ort(0, -HOCH, 0), { elter: haken });
    const hals = V(0, 0.66, 2.72), kopf = stueck(b, 'SD_Schaedel', ort(...hals.toArray()), { elter: leib, grob: leicht ? 1 : 0 }), kiefer = stueck(b, 'SD_Kiefer', ort(0, -0.10, 0.05), { elter: kopf, grob: leicht ? 1 : 0 });
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute([-0.112, 0.024, 0.30, 0.112, 0.024, 0.30], 3)); const glut = new THREE.PointsMaterial({ map: GLOW, color: 0x60c8ff, size: 0.42, opacity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), augen = new THREE.Points(ag, glut); augen.raycast = () => {}; kopf.add(augen);
    let ruck = 0, rede = 0, wach = 0; const maul = V(), blick = () => maul.set(0, -0.05, 0.42).applyMatrix4(kopf.matrixWorld);
    neu({ id: 'skelett', raum: 'museum', p: blick, r: 0.8, hoch: -1.75, weite: 8.5, text: 'Den alten Drachen grüßen', geteilt: true, tu(o, d, fremd) { if (fremd === false) fund(0); ruck = 1; rede = 2.6; schreck?.(); ton('klappern'); blick(); funken(maul, 22, 0xd8ccb0, { speed: 0.5, life: 1.6, gravity: 0.7, spread: 0.8 }); sag(lose(DRACHE), V(maul.x, maul.y - 0.75, maul.z), { dauer: 5.5, id: 'skelett' }); } });
    bew.push((dt, t) => {
      if (!da('museum')) return; ruck = Math.max(0, ruck - dt * 0.8); rede = Math.max(0, rede - dt); const r = ruck * ruck;
      haken.rotation.set(Math.sin(t * 0.43 + 1) * 0.007 + Math.sin(t * 31) * 0.006 * r, quer, Math.sin(t * 0.57) * 0.011 + Math.sin(t * 27) * 0.012 * r);
      T.copy(kam); leib.worldToLocal(T).sub(hals); const weit = T.length(), seit = Math.atan2(T.x, T.z), nah = weit < 9 ? 1 : 0; wach += (nah - wach) * Math.min(1, dt * 1.2);
      const gier = klemm(seit, -0.85, 0.85) * wach, nick = klemm(Math.atan2(-T.y, Math.hypot(T.x, T.z)), -0.2, 0.8) * wach, k = Math.min(1, dt * 1.7);
      kopf.rotation.y += (gier + Math.sin(t * 0.31) * 0.10 * (1 - wach) - kopf.rotation.y) * k; kopf.rotation.x += (nick - kopf.rotation.x) * k; kopf.rotation.z = Math.sin(t * 23) * 0.03 * r;
      kiefer.rotation.x = 0.05 + Math.sin(t * 0.7) * 0.02 + (rede > 0 ? Math.abs(Math.sin(t * 8.3)) * 0.26 * Math.min(1, rede * 2) : 0);
      glut.opacity = wach * (0.42 + 0.12 * Math.sin(t * 2.1)) + (rede > 0 ? 0.3 : 0); augen.visible = glut.opacity > 0.02;
    });
  }
  // ---------------------------------------------------------------- Fundstücke auf den Säulen
  FUNDSTUECKE.forEach(([name, x, y, z, ry, farbe], i) => {
    if (!lib[name]) return; const b = B.museum, p = b.P(x, y + 0.18, z), fest = TAFELN[name];
    if (name === 'SD_Drachenei_T') {
      const ei = stueck(b, name, b.M(x, y, z, ry), { ton: farbe }), gier = ei.rotation.y; let ruettel = 0, warte = 6;
      neu({ id: 'drachenei', raum: 'museum', p, r: 0.28, hoch: 0.3, weite: 2.6, text: 'An das Drachenei klopfen', geteilt: true, tu(o, d, fremd) { if (fremd === false) fund(i + 1); ton('klopfen'); bew.push(spaeter(0.75, () => { ruettel = 1; ton('klopfen'); funken(p, 12, 0xffc070, { speed: 0.4, life: 0.9 }); })); sag(lose(EI), V(p.x, p.y + 0.55, p.z), { dauer: 4.5, id: 'drachenei' }); } });
      bew.push((dt, t) => { if (!da('museum')) return; if ((warte -= dt) < 0) { warte = 9 + Math.random() * 14; if (kam.distanceTo(p) < 5) ruettel = Math.max(ruettel, 0.55); } ruettel = Math.max(0, ruettel - dt * 0.9); ei.rotation.set(Math.sin(t * 17) * 0.05 * ruettel, gier, Math.sin(t * 21) * 0.13 * ruettel); });
      return;
    }
    let tier = null, weg = 0; if (name === 'SD_Goldkaefer') { tier = stueck(b, name, b.M(x, y, z, ry)); bew.push((dt) => { if (da('museum')) { if (weg > 25) tier.rotateY(PI * (0.6 + Math.random() * 0.8)); weg = 0; } else weg += dt; }); }
    neu({ id: 'fund_' + name.slice(3).toLowerCase(), raum: 'museum', p, r: 0.28, hoch: 0.3, weite: 2.6, text: fest[0], tu() { fund(i + 1); ton('kristall'); funken(p, 14, farbe, { speed: 0.4, life: 1.2, gravity: -0.3 }); sag(fest[1], V(p.x, p.y + 0.6, p.z), { dauer: 6.5, titel: fest[0], id: 'fund' }); } });
    if (name === 'SD_Phoenixfeder') bew.push((dt) => { if (da('museum') && Math.random() < dt * 5) funken(V(p.x + (Math.random() - 0.5) * 0.1, p.y + 0.1 + Math.random() * 0.2, p.z), 1, lose([0xff8a30, 0xffd060]), { speed: 0.15, life: 1.4, gravity: -0.5 }); });
  });
  // ---------------------------------------------------------------- Schlafzimmer: Mobile über der Fensterbank, Stofftier
  HAUSRAT.forEach(({ mobile, pluesch }, i) => {
    const id = 'zimmer' + i, b = B[id], u = RAUM[id].u;
    if (lib[mobile[0]]) { const m = stueck(b, mobile[0], b.M(mobile[1] * u, mobile[2], mobile[3])), p = b.P(mobile[1] * u, mobile[2] - 0.72, mobile[3]); let schwung = 0; neu({ id: 'mobile' + i, raum: id, p, r: 0.38, hoch: 0.1, weite: 3, text: 'Mobile anstupsen', geteilt: true, tu() { schwung = 3.2; ton('mobile'); funken(p, 16, lose([0xffe0a0, 0xa0d8ff, 0xffb0e0]), { speed: 0.5, life: 1.3, gravity: -0.2 }); } });
      bew.push((dt) => { if (!da(id)) return; schwung *= Math.exp(-dt * 0.55); m.rotation.y += dt * (0.16 + schwung); }); }
    if (lib[pluesch[0]]) { const [name, x, y, z, ry] = pluesch, [wie, worte] = PLUESCH[name], m = stueck(b, name, b.M(x * u, y, z, ry * u)), p = b.P(x * u, y + 0.18, z); let druck = 0; neu({ id: 'pluesch' + i, raum: id, p, r: 0.26, hoch: 0.28, weite: 2.7, text: wie + ' knuddeln', geteilt: true, tu() { druck = 1; ton('quietsch'); for (let k = 0; k < 5; k++) bew.push(spaeter(k * 0.14, () => funken(V(p.x + (Math.random() - 0.5) * 0.25, p.y + 0.12, p.z + (Math.random() - 0.5) * 0.25), 1, 0xff7aa8, { speed: 0.25, life: 1.3, gravity: -0.5 }))); sag(lose(worte), V(p.x, p.y + 0.5, p.z), { dauer: 4, id: 'pluesch' }); } });
      bew.push((dt) => { if (druck <= 0 && m.scale.y === 1) return; druck = Math.max(0, druck - dt * 1.4); const q = Math.sin(druck * 9) * druck * 0.22; m.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); if (!druck) m.scale.set(1, 1, 1); }); }
  });
}
