// Der verzauberte Haushalt (Bausatz sd, tools/schloss/sammlung.py): Ritterrüstungen, die salutieren, der Besen, der Sternenstaub kehrt und einen auf einen Rundflug mitnimmt,
// der Staubwedel im Museum, die Schreibfeder auf Mirkos Ladentisch und das Strickzeug am Kamin. Wo etwas steht, steht in schlossplan.js.
import * as THREE from 'three';
import { lib } from './assets.js';
import { stueck } from './sammlung.js';
import { RUESTUNGEN } from './schlossplan.js';
import { GLOW } from './fx.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lose = (l) => l[Math.floor(Math.random() * l.length)], klemm = THREE.MathUtils.clamp, weich = THREE.MathUtils.smoothstep, ort = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const RITTER = {
  klirr: ['Sir Klirr', ['„Halt! Wer … ach, du. Weitermachen.“', '„Dreihundert Jahre Wache. Zwei Pausen.“', '„Das Tor hinter mir führt ins Abenteuer. Vor mir gibt es Tee.“', '„Ich bin hohl. Aber mit Haltung.“']],
  rostfrei: ['Dame Rostfrei', ['„Bei Regen stehe ich lieber drinnen. Daher der Name.“', '„Sir Klirr schnarcht. Es scheppert bis in den Keller.“', '„Viel Glück da draußen. Und putz dir die Schuhe ab.“', '„Der Besen? Wir reden nicht mehr miteinander.“']],
  scharnier: ['Sir Scharnier', ['„Prächtige Sammlung! Meine Stimme hast du für den Ehrenpokal.“', '„Wenn ich nicke, quietscht es. Darum nicke ich selten.“', '„Ich bewache die Pokale. Bisher ist noch keiner entkommen.“']],
  visiera: ['Dame Visiera', ['„Glückwunsch! Wozu auch immer. Irgendwas ist hier bestimmt neu.“', '„Ich sehe alles. Es ist ja auch nur ein Schlitz.“', '„In meinem linken Stiefel wohnt eine Maus. Bitte leise.“']],
  schnarch: ['Sir Schnarchibald', ['„Zzz … wie? Alles ruhig auf dem Flur!“', '„Ich habe nicht geschlafen. Ich habe nach innen gewacht.“', '„Gute Nacht, Magier. Oder guten Morgen. Hier sieht man das so schlecht.“']],
  knarz: ['Dame Knarzlinde', ['„Pst! Die anderen schlafen. Glaube ich.“', '„Wenn du nicht hinschaust, vertreten wir uns die Beine.“', '„Träum was Schönes. Ich träume meistens von Öl.“']],
};
const STRICK = ['„Zwei rechts, zwei links, eine fallen lassen …“', 'Der Schal ist für den Drachen im Museum. Noch vierzig Meter.', 'Die Nadeln klappern eine Spur schneller. Sie mögen Zuschauer.', 'Es strickt, seit die alte Schlossherrin aufgestanden ist, um „nur kurz“ Tee zu holen.'];
const NIES = ['„Ha… ha… HATSCHI!“', 'Der Staubwedel wedelt empört und staubt dich ab.', '„Bitte nichts anfassen, hier wird gearbeitet!“', 'Jetzt hast du Staub auf dem Hut.'];
const BESENWORT = ['„Aufsitzen! Und gut festhalten.“', '„Einmal unter die Sterne und zurück!“', '„Bitte die Füße einziehen, der Lichterkranz ist frisch geputzt.“'];

export function macheHaushalt({ h, B, neu, sag, funken, bew, spaeter, merke, maske, seite, st, sicht, kam, leicht }) {
  const da = (r) => sicht().has(r), ton = (n, p) => h.ton?.(n, p), T = V(), T2 = V(), G = leicht ? 1 : 0;
  // ================================================================ Ritterrüstungen: Der Rumpf steht fest im Raum, Helm und Waffenarm leben
  if (lib.SD_Ruestung_Helm) RUESTUNGEN.forEach(([raum, x, z, ry, wer], i) => {
    const b = B[raum], m = b.M(x, 0, z, ry), g = new THREE.Group(); m.decompose(g.position, g.quaternion, g.scale); g.name = 'ruestung_' + wer; b.g.add(g); g.updateWorldMatrix(true, false);
    const helm = stueck(b, 'SD_Ruestung_Helm', ort(0, 1.49, 0), { elter: g, grob: G }), arm = stueck(b, 'SD_Ruestung_Arm', ort(-0.252, 1.33, 0), { elter: g, grob: G }), flur = raum === 'flur', [name, worte] = RITTER[wer];
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute([-0.047, 0.176, 0.165, 0.047, 0.176, 0.165], 3)); const glut = new THREE.PointsMaterial({ map: GLOW, color: 0x60d0ff, size: 0.17, opacity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), augen = new THREE.Points(ag, glut); augen.raycast = () => {}; helm.add(augen);
    const kopf = V(0, 1.68, 0.08).applyMatrix4(g.matrixWorld), fuss = V(-0.28, 0.12, 0.2).applyMatrix4(g.matrixWorld), vorn = V(0, 0, 1).transformDirection(g.matrixWorld); let gruss = -1, wach = 0, k = 0;
    neu({ id: 'ritter_' + wer, raum, p: kopf, r: 0.34, hoch: 0.42, weite: 3.6, text: name + ' grüßen', geteilt: true, tu(o, d, fremd) { gruss = 0; wach = 1; ton('ruestung', kopf); for (const w of [0.42, 0.95]) bew.push(spaeter(w, () => { ton('hellebarde', kopf); funken(fuss, 7, 0xffd890, { speed: 0.6, life: 0.5, gravity: 2 }); })); sag(worte[k++ % worte.length], V(kopf.x, kopf.y + 0.75, kopf.z), { dauer: 5, titel: name, id: 'ritter' }); if (fremd === false) maske('ritter', i); } });
    bew.push((dt, t) => {
      if (!da(raum)) return; T.copy(kam); g.worldToLocal(T); T.y -= 1.62; const weit = Math.hypot(T.x, T.z), nah = weit < (flur ? 4.2 : 6.5) && Math.abs(T.y) < 2.4 ? 1 : 0; wach += (nah - wach) * Math.min(1, dt * (nah ? 2.2 : 0.6));
      // Im Schlafturm rührt sich der Helm nur, wenn gerade niemand hinsieht
      let regt = 1; if (flur && gruss < 0 && h.kamera) { h.kamera.getWorldDirection(T2); regt = T2.x * (kopf.x - kam.x) + T2.y * (kopf.y - kam.y) + T2.z * (kopf.z - kam.z) < 0.74 * kam.distanceTo(kopf) ? 1 : 0; }
      const seit = klemm(Math.atan2(T.x, T.z), -1.05, 1.05) * wach, nick = klemm(-T.y / Math.max(0.6, weit), -0.35, 0.45) * wach + (flur ? 0.42 * (1 - wach) : 0), e = Math.min(1, dt * 2.6) * regt; let zu = 0, hoch = 0, vor = 0;
      if (gruss >= 0) { gruss += dt; const s = (a, l) => { const q = (gruss - a) / l; return q > 0 && q < 1 ? q : 0; }; for (const a of [0, 0.53]) { const q = s(a, 0.42); hoch = Math.max(hoch, q < 0.72 ? weich(q, 0, 0.6) : 1 - weich(q, 0.72, 1)); } vor = Math.sin(PI * s(1.15, 1.1)); zu = vor * 0.38; if (gruss > 2.4) gruss = -1; }
      helm.rotation.y += (seit - helm.rotation.y) * e; helm.rotation.x += (nick + zu - helm.rotation.x) * Math.min(1, dt * 7) * (gruss >= 0 ? 1 : regt * 0.4); helm.rotation.z = flur && wach < 0.4 ? Math.sin(t * 0.9 + x) * 0.03 : 0;
      arm.position.y = 1.33 + hoch * 0.075; arm.rotation.x = -hoch * 0.05; glut.opacity = wach * (0.55 + 0.12 * Math.sin(t * 2.3 + x)) + (gruss >= 0 ? 0.3 : 0); augen.visible = glut.opacity > 0.03;
      if (flur && wach < 0.12 && Math.random() < dt * 0.35 && weit < 9) funken(T2.copy(kopf).addScaledVector(vorn, 0.2), 1, 0xbfd8ff, { speed: 0.12, life: 2.2, gravity: -0.25 });
    });
  });

  // ================================================================ Besen: kehrt um den Globus, holt den Sternenstaub, der aus der Kuppel fällt, und fliegt mit dem, der aufsitzt
  const ritt = { an: false, schritt: () => {}, schub: () => {} }; h.ritt = ritt;
  if (lib.SD_Besen) {
    const b = B.halle, besen = stueck(b, 'SD_Besen', b.M(0, 0, -4.6)), griff = V(), bo = { a: -PI / 2, r: 4.6, ziel: 0.4, zr: 4.5, pause: 0, bug: 0, blick: 0, hub: 0, phase: 0, strich: 0 }; let reiter = null;
    // ---- Sternenstaub: Ein Stern löst sich aus der Kuppel, liegt funkelnd auf dem Mosaik und wartet, wer schneller ist, der Besen oder du
    const form = new THREE.Shape(); for (let i = 0; i < 10; i++) { const w = PI / 2 + i * PI / 5, r = i % 2 ? 0.045 : 0.10; form[i ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r); } const sg = new THREE.ExtrudeGeometry(form, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 1 }); sg.translate(0, 0, -0.011);
    const stern = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffd35a, fog: false })), schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc860, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); schein.scale.setScalar(0.62); stern.visible = schein.visible = false; stern.raycast = schein.raycast = () => {}; b.g.add(stern, schein);
    const S = { an: 0, t: 0, warte: 9, p: V(), von: V() };   // an: 0 keiner, 1 fällt, 2 liegt
    const weg = () => { S.an = 0; S.warte = 22 + Math.random() * 26; stern.visible = schein.visible = false; };
    neu({ id: 'sternenstaub', raum: 'halle', p: () => S.an === 2 ? S.p : null, r: 0.36, hoch: 0.35, weite: 4.5, text: 'Gefallenen Stern aufheben', tu() { const p = S.p.clone(); weg(); ton('sternauf', p); funken(p, 34, 0xffe08a, { speed: 1.2, life: 1.2, gravity: -0.4 }); const n = 5; h.ctx.muenzen(n); merke('sternstaub'); sag(lose([`Noch ganz warm! ${n} Münzen.`, `Schneller als der Besen! ${n} Münzen.`, `Wünsch dir was. ${n} Münzen gibt es sofort.`]), p.setY(p.y + 0.7), { dauer: 3.6, id: 'staub' }); } });
    bew.push((dt, t) => {
      if (S.an === 0) { if (da('halle') && kam.y < 4.2 && !ritt.an && (S.warte -= dt) < 0) { const w = Math.random() * 2 * PI, r = 3.9 + Math.random() * 1.1; S.p.set(Math.cos(w) * r, 0.17, Math.sin(w) * r); S.von.set(Math.cos(w + 0.5) * 3.2, 15.5, Math.sin(w + 0.5) * 3.2); S.an = 1; S.t = 0; stern.visible = schein.visible = true; ton('sternfall', S.p); } return; }
      S.t += dt; if (S.an === 1) { const q = Math.min(1, S.t / 1.9), e = q * q; stern.position.lerpVectors(S.von, S.p, e); stern.rotation.set(t * 3, t * 5, 0); if (da('halle')) funken(stern.position, 1, 0xffe6a0, { speed: 0.12, life: 0.9, gravity: 0.2 }); if (q >= 1) { S.an = 2; S.t = 0; ton('sternauf', S.p); funken(S.p, 26, 0xffe08a, { speed: 1.0, life: 0.9, gravity: 2 }); } }
      else { stern.position.set(S.p.x, S.p.y + 0.03 + Math.sin(t * 2.1) * 0.025, S.p.z); stern.rotation.set(0, t * 1.1, 0); if (S.t > 90) weg(); }
      schein.position.copy(stern.position); schein.position.y += 0.10; schein.material.opacity = 0.42 + 0.14 * Math.sin(t * 5.1);
    });
    // ---- Kehren
    const lege = (x, y, z, gier, kipp, neig) => { besen.position.set(x, y, z); besen.rotation.set(kipp, gier, neig); };
    const flugwort = () => sag(lose(BESENWORT), V(besen.position.x, 2.0, besen.position.z), { dauer: 3.4, id: 'besen' });
    neu({ id: 'besen', raum: 'halle', p: () => ritt.an || reiter ? null : griff.set(besen.position.x, besen.position.y + 1.05, besen.position.z), r: 0.42, hoch: 0.55, weite: 3.4, text: 'Auf den Besen steigen', geteilt: true, tu(o, d, fremd) { if (fremd === false) { if (ritt.beginne?.()) { flugwort(); merke('besenflug'); } } else if (o) { reiter = { p: o.clone(), t: 0 }; } } });
    bew.push((dt, t) => {
      if (ritt.an) return;
      // Ein Mitspieler fliegt: der Besen bleibt unter ihm
      if (reiter) { reiter.t += dt; let best = null, bw = 3.5; (h.leute() || []).forEach((q, i) => { if (!i) return; const w = Math.hypot(q.x - reiter.p.x, q.z - reiter.p.z); if (w < bw) { bw = w; best = q; } }); if (!best || reiter.t > 75 || reiter.t > 6 && best.y < 0.12) { reiter = null; bo.a = Math.atan2(besen.position.z, besen.position.x); bo.r = klemm(Math.hypot(besen.position.x, besen.position.z), 3.8, 5.1); return; }
        const dx = best.x - reiter.p.x, dz = best.z - reiter.p.z; if (Math.hypot(dx, dz) > dt * 0.4) reiter.w = reiter.w == null ? Math.atan2(dx, dz) : reiter.w + kurz(Math.atan2(dx, dz) - reiter.w) * Math.min(1, dt * 5); reiter.p.set(best.x, best.y, best.z); sitz(best.x, best.y + 0.82, best.z, reiter.w ?? 0, 0.16); if (da('halle')) funken(besen.position, 1, lose([0xffe08a, 0x9fd8ff]), { speed: 0.2, life: 1.1, gravity: 0.3 }); return; }
      if (!da('halle')) return; const p = besen.position, zuNah = Math.hypot(kam.x - p.x, kam.z - p.z) < 1.05 && kam.y < 3; if (S.an === 2) { bo.ziel = Math.atan2(S.p.z, S.p.x); bo.zr = Math.hypot(S.p.x, S.p.z); }
      if (zuNah) { if (bo.pause <= 0) bo.bug = 1; bo.pause = 1.4; } bo.pause -= dt; bo.bug = Math.max(0, bo.bug - dt * 0.7); const rest = kurz(bo.ziel - bo.a), fertig = Math.abs(rest) * bo.r < 0.12 && Math.abs(bo.zr - bo.r) < 0.12;
      if (fertig) { if (S.an === 2 && S.t > 1.2) { const q = S.p.clone(); weg(); ton('kehren', q); funken(q, 30, 0xffe08a, { speed: 1.5, life: 1.0, gravity: 1 }); bo.hub = 1; if (kam.distanceTo(q) < 7) sag(lose(['Weggefegt! Ordnung muss sein.', 'Der Besen war schneller.']), q.setY(1.9), { dauer: 2.8, id: 'staub' }); } else if (S.an !== 2 && bo.pause <= 0) { bo.ziel = bo.a + (Math.random() < 0.75 ? 1 : -1) * (0.5 + Math.random() * 1.3); bo.zr = 3.9 + Math.random() * 1.1; } }
      const geht = bo.pause <= 0 && !fertig ? 1 : 0, v = (S.an === 2 ? 0.85 : 0.42) * geht; bo.blick += kurz((geht ? Math.atan2(-Math.sin(bo.a) * Math.sign(rest), Math.cos(bo.a) * Math.sign(rest)) : Math.atan2(kam.x - p.x, kam.z - p.z)) - bo.blick) * Math.min(1, dt * 4);
      bo.a += Math.sign(rest) * Math.min(Math.abs(rest), v * dt / bo.r); bo.r += klemm(bo.zr - bo.r, -0.35 * dt * geht, 0.35 * dt * geht); bo.phase += dt * (S.an === 2 ? 6.2 : 4.0) * geht; bo.hub = Math.max(0, bo.hub - dt * 1.3);
      const s = Math.sin(bo.phase), strich = Math.floor(bo.phase / PI); if (strich !== bo.strich) { bo.strich = strich; if (kam.distanceTo(p) < 5.5) ton('kehren', p); if (kam.distanceTo(p) < 9) funken(T.set(p.x, 0.05, p.z), 3, 0xcbb488, { speed: 0.35, life: 0.8, gravity: -0.15 }); }
      const hoch = Math.sin(PI * bo.hub) * 0.35 + (geht ? 0.012 * Math.abs(s) : 0), quer = s * 0.10 * geht; lege(Math.cos(bo.a) * bo.r + Math.cos(bo.a) * quer, hoch, Math.sin(bo.a) * bo.r + Math.sin(bo.a) * quer, bo.blick + bo.hub * bo.hub * 9, 0.16 * geht + Math.sin(PI * Math.min(1, bo.bug * 1.6)) * 0.62, -s * 0.24 * geht + Math.sin(t * 1.3) * 0.03 * (1 - geht));
    });
    // ---- Rundflug: in einer Schraube hinauf unter die Kuppel und wieder hinunter. Der Weg steht fest, umsehen darf man sich frei
    const sitz = (x, y, z, w, steigt) => { besen.rotation.set(PI / 2 - steigt, w, 0); T.set(Math.sin(w) * Math.cos(steigt), Math.sin(steigt), Math.cos(w) * Math.cos(steigt)); besen.position.set(x, y, z).addScaledVector(T, -0.72); };
    let bahn = null, lang = 1, u = 0, tempo = 0, extra = 0, zuletzt = V(), jetzt = V(), tang = V(), offen = 0, ang = 0;
    ritt.beginne = () => {
      const R = h.rig; if (!R || ritt.an) return false; const k = R.headPos(), w0 = Math.atan2(k.z, k.x), P = [V(k.x, 0, k.z), V(k.x, 0.55, k.z), V(k.x, 1.15, k.z)], r0 = Math.hypot(k.x, k.z); const N = 34, hin = 1.35, oben = 0.85, her = 1.4;
      for (let i = 1; i <= N; i++) { const q = i / N, um = q * (hin + oben + her) * 2 * PI, teilH = hin / (hin + oben + her), teilO = (hin + oben) / (hin + oben + her); const y = q < teilH ? 1.4 + 9.2 * weich(q, -0.02, teilH) : q < teilO ? 10.6 + 1.1 * Math.sin(PI * (q - teilH) / (teilO - teilH)) : 10.6 * (1 - weich(q, teilO, 0.985)), auf = weich(q, 0, 0.10), ab = weich(q, 0.78, 0.90), R0 = 6.5 - 1.7 * weich(y, 7, 11); const r = THREE.MathUtils.lerp(THREE.MathUtils.lerp(Math.max(3.9, Math.min(5.1, r0)), R0, auf), 4.5, ab), w = w0 + um; P.push(V(Math.cos(w) * r, y, Math.sin(w) * r)); }
      bahn = new THREE.CatmullRomCurve3(P, false, 'centripetal'); bahn.arcLengthDivisions = 600; lang = bahn.getLength(); u = 0; tempo = 0; extra = 0; ritt.an = true; ritt.t = 0; bahn.getPointAt(0, zuletzt); tang.copy(P[4]).sub(P[2]); offen = 0; ang = Math.atan2(tang.x, tang.z); ton('besenflug'); R.jumpY = R.jumpV = 0;
      const blick = Math.atan2(-tang.x, -tang.z), ist = Math.atan2(-Math.sin(R.headYaw()), -Math.cos(R.headYaw())); ritt.dreh(kurz(blick - ist)); return true;
    };
    ritt.dreh = (w) => { const R = h.rig, c = R.headPos(); R.dolly.position.sub(c).applyAxisAngle(T2.set(0, 1, 0), w).add(c); R.dolly.rotation.y += w; R.dolly.updateMatrixWorld(true); };
    ritt.schub = () => { if (ritt.t < 0.6) return false; extra = 1.6; ton('besenflug'); return true; };
    ritt.ende = () => { if (!ritt.an) return; ritt.an = false; const k = h.rig.headPos(); bo.a = Math.atan2(k.z, k.x) + 0.24; bo.r = 4.5; bo.ziel = bo.a; bo.zr = bo.r; bo.pause = 1.2; bo.hub = 0; };
    ritt.schritt = (dt) => {
      const R = h.rig, D = R.dolly; ritt.t += dt; extra = Math.max(0, extra - dt); const rest = (1 - u) * lang, soll = Math.min(3.3 + 2.3 * weich(extra, 0, 0.8), 0.5 + rest * 0.9); tempo += (soll - tempo) * Math.min(1, dt * 1.4); u = Math.min(1, u + tempo * dt / lang); bahn.getPointAt(u, jetzt); bahn.getTangentAt(Math.min(0.999, u + 0.002), tang); if (Math.hypot(tang.x, tang.z) < 0.5) { const s = tang.y; tang.set(Math.sin(ang), 0, Math.cos(ang)); tang.y = s * 0.3; }
      D.position.x += jetzt.x - zuletzt.x; D.position.z += jetzt.z - zuletzt.z; D.position.y = jetzt.y; zuletzt.copy(jetzt); D.updateMatrixWorld(true);
      // Blickrichtung: am Bildschirm und bei weichem Drehen dreht der Flug mit; wer in Schritten dreht, wird in denselben Schritten gedreht (ruhiger fürs Auge)
      const w = Math.atan2(tang.x, tang.z); offen += kurz(w - ang); ang = w; const stufe = R.mode === 'vr' && R.opt.turn ? R.opt.turn * PI / 180 : 0; if (!stufe) { ritt.dreh(offen); offen = 0; } else if (Math.abs(offen) >= stufe) { ritt.dreh(Math.sign(offen) * stufe); offen -= Math.sign(offen) * stufe; }
      const k = R.headPos(), vr = R.mode === 'vr'; sitz(k.x, k.y - (vr ? 0.80 : 0.60), k.z, w, klemm(Math.asin(klemm(tang.y, -1, 1)) * 0.5 + (vr ? 0.10 : 0.20), -0.35, 0.5)); if (Math.random() < dt * (extra > 0 ? 60 : 22)) funken(T.copy(besen.position), 1, lose([0xffe08a, 0xffc0f0, 0x9fd8ff]), { speed: 0.25, life: 1.3, gravity: 0.25 });
      if (u >= 1) { ritt.ende(); ton('sternauf'); }
    };
  }

  // ================================================================ Staubwedel im Museum: staubt das Skelett und die Fundstücke ab
  let schreck = () => {};
  if (lib.SD_Staubwedel) {
    const b = B.museum, P = [[0.9, 5.55, -6.6, 1], [-1.1, 5.4, -8.2, 1], [-3.45, 1.72, -3.7, 0], [-3.45, 1.72, -1.5, 0], [0.5, 5.75, -9.6, 1], [3.05, 1.72, -10.6, 0], [3.45, 1.72, -3.7, 0], [3.45, 1.72, -1.5, 0]].map(([x, y, z, auf]) => ({ p: b.P(x, y, z), auf })), w = stueck(b, 'SD_Staubwedel', b.M(0, 4, -8), { grob: G }), pos = w.position; let i = 0, u = 1, arbeit = 3, von = V().copy(P[0].p), ab = 0, niest = 0, dreh = 0; pos.copy(P[0].p);
    neu({ id: 'staubwedel', raum: 'museum', p: () => pos, r: 0.30, hoch: 0.32, weite: 5.5, text: 'Den Staubwedel kitzeln', geteilt: true, tu() { niest = 1; ton('niesen', pos); bew.push(spaeter(0.35, () => { funken(pos, 46, 0xd8ccb4, { speed: 1.4, life: 1.5, gravity: 0.1 }); arbeit = 0; })); sag(lose(NIES), V(pos.x, pos.y + 0.6, pos.z), { dauer: 3.6, id: 'wedel' }); } });
    schreck = () => { if (P[i].auf && u >= 0.6) { arbeit = 0; niest = 1; funken(pos, 20, 0xd8ccb4, { speed: 1.2, life: 1.0 }); } };
    bew.push((dt, t) => {
      if (!da('museum')) return; niest = Math.max(0, niest - dt * 0.8); if (u < 1) { u = Math.min(1, u + dt / 2.6); const e = u * u * (3 - 2 * u); pos.lerpVectors(von, P[i].p, e); pos.y += Math.sin(PI * u) * 0.5; if (u >= 1) arbeit = 4 + Math.random() * 4; } else if ((arbeit -= dt) < 0) { von.copy(pos); i = (i + 1 + (Math.random() < 0.3 ? 1 : 0)) % P.length; u = 0; }
      const wischt = u >= 1 ? 1 : 0, auf = u < 1 ? 0.5 : P[i].auf, s = Math.sin(t * 9); dreh += ((auf ? 0.25 : PI * 0.72) - dreh) * Math.min(1, dt * 3); if (wischt) { const q = P[i].p; pos.set(q.x + Math.sin(t * 0.9) * 0.16, q.y + Math.sin(t * 1.7) * 0.06, q.z + Math.cos(t * 0.7) * 0.16); if (Math.random() < dt * 4) funken(pos, 1, 0xd8ccb4, { speed: 0.3, life: 1.2, gravity: 0.15 }); }
      ab += dt * (0.6 + niest * 14); w.rotation.set(dreh * Math.cos(ab * 0.3), ab, s * 0.42 * wischt + Math.sin(t * 40) * 0.12 * niest);
    });
  }

  // ================================================================ Mirkos Kassenbuch: Die Feder führt Buch, Zeile um Zeile, und taucht zwischendurch ins Tintenfass
  if (lib.SD_Schreibfeder) {
    const b = B.laden, tisch = new THREE.Group(); b.M(-0.32, 1.06, -6.80, 0.06).decompose(tisch.position, tisch.quaternion, tisch.scale); tisch.name = 'kassenbuch'; b.g.add(tisch); tisch.updateWorldMatrix(true, false); const feder = stueck(b, 'SD_Schreibfeder', ort(0.06, 0.07, 0.04), { elter: tisch }), p = V(0, 0.16, 0).applyMatrix4(tisch.matrixWorld);
    // Geschriebenes: sechs Zeilen auf der rechten Seite, die Stück für Stück erscheinen
    const seiteY = (x) => 0.022 + 0.034 * Math.sin(PI * Math.min(1, x / 0.215) ** 0.62) * (1 - 0.25 * x / 0.215), Z = 6, F = 12, X0 = 0.028, X1 = 0.182, Q = [], I = []; for (let z = 0; z < Z; z++) { const l = X1 - 0.03 * ((z * 7) % 5) / 5; for (let f = 0; f < F; f++) { const a = X0 + (l - X0) * f / F, c = X0 + (l - X0) * (f + 0.82) / F, v = -0.115 + 0.021 * (7 + z), o = Q.length / 3, d = 0.0016 + 0.0012 * ((f * 5 + z) % 3); Q.push(a, seiteY(a) + 0.0016, v - d, c, seiteY(c) + 0.0016, v - d, c, seiteY(c) + 0.0016, v + d, a, seiteY(a) + 0.0016, v + d); I.push(o, o + 2, o + 1, o, o + 3, o + 2); } }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); tg.setIndex(I); const tinte = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0x1c1420 })); tinte.raycast = () => {}; tisch.add(tinte); let n = 0, tauch = 0, eile = 0, kratz = 0; const z = V();
    neu({ id: 'kassenbuch', raum: 'laden', p, r: 0.27, hoch: 0.36, weite: 2.8, text: 'Ins Kassenbuch schauen', geteilt: true, tu(o, d, fremd) { eile = 2.5; ton('kratzen', p); if (fremd !== false) return; const s = st(); seite.S.ort = 'kassenbuch'; seite.zeige(p, 'Kassenbuch', `Eintrag Nr. ${213 + (s.runs || 0)}:\n${lose(['Kundschaft kam herein, schaute, fasste alles an.', 'Kundschaft hat gefragt, ob es Rabatt gibt. Es gibt keinen.', 'Kundschaft liest heimlich im Kassenbuch. Jetzt gerade.', 'Kundschaft roch nach Abenteuer. Bitte lüften.'])}\nGez. die Feder`, [['Münzen im Beutel', s.beutel], ['Je verdient', s.verdient], ['Im Laden gelassen', s.ausgegeben], ['Zauber gekauft', s.zauber], ['Anschreiben lassen', 'nie!'], ['Trinkgeld', 'auch nie.']]); } });
    bew.push((dt, t) => {
      if (!da('laden')) return; eile = Math.max(0, eile - dt); if (tauch > 0) { tauch -= dt; const q = 1 - klemm(tauch / 1.5, 0, 1), hin = Math.sin(PI * q); z.set(THREE.MathUtils.lerp(0.10, 0.30, hin), 0.11 + 0.05 * hin - 0.045 * weich(hin, 0.9, 1), THREE.MathUtils.lerp(0.05, -0.06, hin)); if (tauch <= 0 && n >= Z * F) { n = 0; funken(p, 8, 0xffe0a0, { speed: 0.3, life: 0.8, gravity: -0.3 }); } }
      else { const alt = Math.floor(n); n += dt * (eile > 0 ? 22 : 7); const f = Math.min(Z * F - 1, Math.floor(n)), zeile = Math.floor(f / F), x = X0 + (X1 - 0.03 * ((zeile * 7) % 5) / 5 - X0) * ((n - zeile * F) / F), v = -0.115 + 0.021 * (7 + zeile); z.set(x, seiteY(klemm(x, 0, 0.21)) + 0.003 + Math.abs(Math.sin(n * 2.7)) * 0.004, v + Math.sin(n * 5.3) * 0.004); if ((kratz -= dt) < 0) { kratz = 0.34 + Math.random() * 0.2; if (kam.distanceTo(p) < 3.2) ton('kratzen', p); } if (Math.floor(n) !== alt && Math.floor(n) % (F * 2) === 0 || n >= Z * F) { n = Math.min(n, Z * F); tauch = 1.5; } }
      const k = Math.min(1, dt * 16); feder.position.lerp(z, k); feder.rotation.set(0.32 + Math.sin(n * 5.3) * 0.05, 0.2, -0.52 + Math.sin(n * 2.7) * 0.07); tg.setDrawRange(0, Math.floor(n) * 6);
    });
  }

  // ================================================================ Strickzeug: schwebt vor dem Sessel am Kamin
  if (lib.SD_Schal) {
    const b = B.salon, g = new THREE.Group(); b.M(1.92, 1.16, -4.78, -0.72).decompose(g.position, g.quaternion, g.scale); g.name = 'strickzeug'; b.g.add(g); g.updateWorldMatrix(true, false); const y0 = g.position.y, schal = stueck(b, 'SD_Schal', ort(0, -0.012, 0), { elter: g, grob: G }), N = [-1, 1].map(s => { const n = stueck(b, 'SD_Nadel', ort(0, 0.004, s * 0.006), { elter: g }); n.scale.x = s; return n; }), knaeuel = stueck(b, 'SD_Wolle', b.M(1.40, 0.012, -4.20, 0.8), { grob: G }), p = V(0, -0.05, 0).applyMatrix4(g.matrixWorld); let eile = 0, klick = 0;
    // Faden vom Knäuel zu den Nadeln
    const a = b.P(1.40, 0.13, -4.20), e = V(0.10, 0.0, 0).applyMatrix4(g.matrixWorld), faden = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, V().lerpVectors(a, e, 0.35).add(V(0, -0.02, 0)), V().lerpVectors(a, e, 0.75).add(V(0, -0.12, 0)), e]), 14, 0.0032, 4), new THREE.MeshBasicMaterial({ color: 0x8a2a22 })); faden.raycast = () => {}; b.g.add(faden);
    neu({ id: 'strickzeug', raum: 'salon', p, r: 0.30, hoch: 0.24, weite: 3, text: 'Beim Stricken zusehen', geteilt: true, tu() { eile = 4; funken(p, 14, lose([0xff9a8a, 0xffe0b0]), { speed: 0.4, life: 1.2, gravity: -0.3 }); sag(lose(STRICK), V(p.x, p.y + 0.5, p.z), { dauer: 5, id: 'strick' }); } });
    bew.push((dt, t) => { if (!da('salon')) return; eile = Math.max(0, eile - dt); const v = eile > 0 ? 13 : 5.2; klick += dt * v; g.position.y = y0 + Math.sin(t * 0.9) * 0.012; N[0].rotation.set(0, 0.30 + Math.sin(klick) * 0.10, 0.20 + Math.sin(klick + 0.6) * 0.09); N[1].rotation.set(0, -0.30 - Math.sin(klick + 1.4) * 0.10, -0.20 - Math.sin(klick + 2.2) * 0.09); schal.rotation.set(Math.sin(t * 0.8) * 0.05, 0, Math.sin(t * 0.55) * 0.025); knaeuel.rotation.y = Math.sin(t * 0.35) * 0.5; if (Math.floor(klick / PI) !== Math.floor((klick - dt * v) / PI) && kam.distanceTo(p) < 3.4) ton('nadeln', p); });
  }
  return { ritt, schreck };
}
