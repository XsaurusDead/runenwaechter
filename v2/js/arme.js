// Arme der Runenmagier: Mitspieler (und das Spiegelbild) bewegen ihre Arme so, wie der Spieler die Hände hält.
// Hängen die Hände entspannt, läuft die fertige Bewegung der Figur (Idle, Move). Hebt der Spieler sie oder zeichnet er, übernimmt fließend
// die Gelenkrechnung: Schulter, Ellbogen und Hand mit natürlichem Knick, ohne Verdrehen und an Leib, Bart und Hut vorbei.
// Alles wird im Raum des Modells gerechnet: x zeigt zur linken Hand der Figur, y nach oben, z nach vorn.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qn = () => new THREE.Quaternion(), klemm = THREE.MathUtils.clamp, stufe = THREE.MathUtils.smoothstep;
const M1 = new THREE.Matrix4(), H1 = V(), H2 = V(), H3 = V(), A1 = V(), A2 = V(), A3 = V(), D1 = V(), D2 = V(), N1 = V(), S1 = V(), U1 = V(), B1 = V(), P1 = V(), P2 = V(), K1 = V(), Z1 = V(), N2 = V(), VORN = V(0, -0.35, 1).normalize();
const Q1 = Qn(), Q2 = Qn(), Q3 = Qn(), Q4 = Qn(), QB = Qn(), QA = Qn(), QE = Qn(), QT = Qn(), E1 = new THREE.Euler();
const GRAD = Math.PI / 180, ARM = 0.60, SCHULTER = 0.17, HALS = 0.22;   // Maße des Spielers in Metern: Schulter bis Griff, halbe Schulterbreite, Schulter unter den Augen
// Drehung, deren y-Achse auf a und deren z-Achse möglichst auf b liegt
const rahmen = (a, b, out) => { H1.copy(a).normalize(); H2.copy(b).addScaledVector(H1, -H1.dot(b)); if (H2.lengthSq() < 1e-8) H2.set(H1.y, -H1.x, 0.01).addScaledVector(H1, -H1.y * H1.x + H1.x * H1.y - 0.01 * H1.z); H2.normalize(); H3.crossVectors(H1, H2); return out.setFromRotationMatrix(M1.makeBasis(H3, H1, H2)); };
// Drehwinkel von u nach v um die Achse a
const winkelUm = (a, u, v) => { H1.copy(u).addScaledVector(a, -a.dot(u)); H2.copy(v).addScaledVector(a, -a.dot(v)); return Math.atan2(H3.crossVectors(H1, H2).dot(a), H1.dot(H2)); };

// Umriss der Figur: je Höhenscheibe halbe Breite, Tiefe vorn und hinten. Hände, Ellbogen und Stab bleiben draußen
const UMRISS = new WeakMap(), N = 22, Y0 = 0.1, Y1 = 2.3;
function umriss(model) {
  const netze = []; model.traverse(o => { if (o.isSkinnedMesh) netze.push(o); }); const schluessel = netze[0]?.geometry; if (!schluessel) return null; if (UMRISS.has(schluessel)) return UMRISS.get(schluessel);
  const b = new Float32Array(N), v = new Float32Array(N), h = new Float32Array(N), viele = Array.from({ length: N }, () => [[], [], []]);
  for (const o of netze) {
    const g = o.geometry, P = g.attributes.position, I = g.attributes.skinIndex, G = g.attributes.skinWeight, namen = o.skeleton.bones.map(k => k.name), zaehlt = namen.map(n => /^(Body|Rock|Schurz|Head|Hut1|Kiefer|Bart|Ohr|Brust|Kragen)/.test(n)), B = o.bindMatrix, R = o.skeleton.bones.map((k, n) => { const M = new THREE.Matrix4(), T = new THREE.Matrix4(); for (let q = k; q && q !== model; q = q.parent) M.premultiply(T.compose(q.position, q.quaternion, q.scale)); return M.multiply(o.skeleton.boneInverses[n]); }), S = Math.max(1, Math.floor(P.count / 6000));
    for (let i = 0; i < P.count; i += S) { let k = 0, w = -1; for (let j = 0; j < 4; j++) { const q = G.getComponent(i, j); if (q > w) { w = q; k = I.getComponent(i, j); } } if (!zaehlt[k]) continue; H1.fromBufferAttribute(P, i).applyMatrix4(B).applyMatrix4(R[k]); const s = Math.floor((H1.y - Y0) / (Y1 - Y0) * N); if (s < 0 || s >= N) continue; viele[s][0].push(Math.abs(H1.x)); viele[s][1].push(H1.z); viele[s][2].push(-H1.z); }
  }
  const rand = (L) => { if (L.length < 6) return 0; L.sort((p, q) => p - q); return Math.max(0, L[Math.floor(L.length * 0.96)]); };   // einzelne Spitzen zählen nicht
  viele.forEach((L, i) => { b[i] = rand(L[0]); v[i] = rand(L[1]); h[i] = rand(L[2]); });
  const u = { b, v, h }; UMRISS.set(schluessel, u); return u;
}

export class Arme {
  // spitze: Stabspitze gegenüber dem Knochen Staff (für Modelle ohne Knochen Stern)
  constructor(model, spitze = null) {
    const K = this.K = {}; model.traverse(o => { if (o.isBone) K[o.name] = o; }); this.model = model; this.umriss = null;
    // nur Skelette, deren Arme in der Ruhe unverdreht sind (die bisherigen Ersatzmodelle behalten ihre fertigen Bewegungen)
    this.gut = !!(K.Body && K.Head) && ['Arm-1', 'Elbow-1', 'Arm1', 'Elbow1'].every(n => K[n] && Math.abs(K[n].quaternion.w) > 0.9999); if (!this.gut) return; this.umriss = umriss(model);
    const griff = K.Staff ? K.Staff.position.clone() : K['Elbow-1'].position.clone(), stab = K.Stern ? K.Stern.position.clone().applyQuaternion(K.Staff.quaternion).normalize() : spitze ? spitze.clone().normalize() : V(0, 1, 0);
    // je Seite: Länge und Ruherichtung der Knochen, Achse des Ellbogens und die Richtung, die in der Ruhe „oben“ an der Hand ist (Stab oder Leuchtkugel)
    this.arm = [-1, 1].map(s => {
      const A = K['Arm' + s], E = K['Elbow' + s], hand = s < 0 ? griff : V(-griff.x, griff.y, griff.z), va = E.position.clone(), ve = hand.clone(), n = V().crossVectors(va, ve).normalize(), auf = s < 0 ? stab : (K.Spell ? K.Spell.position.clone().sub(hand).normalize() : V(0, 1, 0));
      return { s, A, E, hand, l1: va.length(), l2: ve.length(), auf, ra: rahmen(va, n, Qn()).invert(), re: rahmen(ve, n, Qn()).invert(), sitz: A.position.clone(), ziel: V(), aus: 0, phi: 0, w: 0, neu: true, welt: V() };
    });
    this.hoch = 0; this.halb = Math.abs(K.Arm1.position.x); this.lang = this.arm[0].l1 + this.arm[0].l2; this.dreh = 0; this.beug = 0; this.zeigt = 0; this.stab = V(0, 1, 0);
    this.halter = ['Body', 'Arm1', 'Arm-1', 'Elbow1', 'Elbow-1', 'Staff'].map(n => K[n]).filter(Boolean); this.weich = null;   // zuletzt gezeigte Haltung: glättet jeden Wechsel
    this.wurfT = -1; this.ruhe = this.halter.map(b => b.quaternion.clone());
  }
  // Vor und nach mixer.update(): der Mixer schreibt nur, was sich geändert hat, darum die Haltung der Bewegung zurückholen und merken
  vor() { if (!this.gut) return; this.halter.forEach((b, i) => b.quaternion.copy(this.ruhe[i])); for (const a of this.arm) a.A.position.copy(a.sitz); }
  merke() { if (this.gut) this.halter.forEach((b, i) => this.ruhe[i].copy(b.quaternion)); }
  // Wo die Hand (seite -1 rechts, 1 links) oder ein Knochen der Figur gerade ist, in der Welt
  griff(seite, out) { const a = this.arm[seite < 0 ? 0 : 1]; this.lage(a.E, P1, Q1); this.model.updateWorldMatrix(true, false); return out.copy(a.hand).applyQuaternion(Q1).add(P1).applyMatrix4(this.model.matrixWorld); }
  // Richtung des Stabs in der Welt, mit allem, was die Haltung gerade tut (auch Wurf und Umfallen)
  stabAchse(out) { this.lage(this.K.Staff || this.K['Elbow-1'], P1, Q1); this.model.updateWorldMatrix(true, false); return out.copy(this.arm[0].auf).applyQuaternion(Q1).transformDirection(this.model.matrixWorld); }
  ort(name, out) { const o = this.K[name]; if (!o) return null; this.lage(o, P1, Q1); this.model.updateWorldMatrix(true, false); return out.copy(P1).applyMatrix4(this.model.matrixWorld); }
  // Lage eines Knochens im Raum des Modells
  lage(o, p, q) { p.set(0, 0, 0); q.identity(); for (; o && o !== this.model; o = o.parent) { p.multiply(o.scale).applyQuaternion(o.quaternion).add(o.position); q.premultiply(o.quaternion); } return p; }
  // Schiebt p aus der Figur heraus (rand: Abstand zur Oberfläche); gibt die Verschiebung zurück
  draussen(p, rand, out) {
    out.set(0, 0, 0); const U = this.umriss; if (!U) return out; const s = klemm((p.y - Y0) / (Y1 - Y0) * N - 0.5, 0, N - 1.001), i = Math.floor(s), f = s - i, w = (L) => L[i] * (1 - f) + L[i + 1] * f, b = w(U.b) + rand, t = (p.z >= 0 ? w(U.v) : w(U.h)) + rand; if (b <= rand + 0.02 || p.y > Y1) return out;
    const e = Math.hypot(p.x / b, p.z / t); if (e >= 1) return out; const q = Math.max(e, 0.15); let x = p.x, z = p.z; if (e < 0.35) z += t * (0.35 - e); const l = Math.max(q, Math.hypot(x / b, z / t)); return out.set(x / l - p.x, 0, z / l - p.z);
  }
  // Wurf eines Zaubers: Arme und Oberkörper spielen die Bewegung „Attack“ über allem anderen, die Beine laufen weiter
  wirf(clip) {
    if (!this.gut || !clip) return; if (this.clip !== clip) { this.clip = clip; this.spur = clip.tracks.filter(t => /\.quaternion$/.test(t.name)).map(t => [this.halter.indexOf(this.K[THREE.PropertyBinding.parseTrackName(t.name).nodeName]), t.createInterpolant(new Float32Array(4))]).filter(([i]) => i >= 0); }
    this.wurfT = this.wurfT >= 0 && this.wurfT < 0.6 ? Math.min(this.wurfT, 0.16) : 0;
  }
  // Nach mixer.update() aufrufen. h: { r, l: Hand gegenüber den Augen (Raum des Modells, Meter) oder null, ziel: Richtung des Zauberstabs,
  // daumen: Richtung des linken Daumens, zeichnet: 0…1, haelt: die linke Hand hält etwas hoch (Buch), neigung: Blick nach unten/oben,
  // frei: die Hände sind echt verfolgt – sie gelten immer und unverzögert, der Stab zeigt genau dorthin, wohin der Spieler zeigt }
  stelle(dt, { r = null, l = null, ziel = null, daumen = null, zeichnet = 0, haelt = false, neigung = 0, beuge = 0, frei = false } = {}) {
    if (!this.gut) return; this.frei = frei; const K = this.K, k = (v) => 1 - Math.exp(-dt * v), m = this.lang / ARM; this.hoch = 0; this.zeigt += (zeichnet - this.zeigt) * k(9);
    this.lage(K.Body, B1, QB); const cy = B1.y + this.arm[0].sitz.y, cz = B1.z + this.arm[0].sitz.z;
    // Ziele der Hände: von den Maßen des Spielers auf die der Figur, weich nachgeführt
    for (const a of this.arm) {
      const h = a.s < 0 ? r : l; let will = 0;
      if (h) {
        const y = h.y + HALS - (haelt && a.s > 0 ? 0.13 : 0), weit = Math.hypot(h.x, h.z); will = frei ? 1 : Math.max(stufe(h.y, -0.66, -0.42), stufe(weit, 0.40, 0.58), a.s < 0 ? this.zeigt : haelt ? 1 : 0);
        const ax = Math.abs(h.x); Z1.set(h.x * m + Math.sign(h.x) * (this.halb - SCHULTER * m) * stufe(ax, 0, SCHULTER), cy + y * m, cz + h.z * m);
        this.draussen(Z1, frei ? 0.06 : 0.09, P1); Z1.add(P1); if (a.neu || a.w < 0.02) a.ziel.copy(Z1); else a.ziel.add(Z1.sub(a.ziel).multiplyScalar(k(frei ? 70 : 24)).clampLength(0, (frei ? 16 : 6) * dt)); a.neu = false;
      } else a.neu = a.w < 0.02;
      a.w += (will - a.w) * k(h ? 7 : 4.5);
    }
    const [R, L] = this.arm, wr = R.w, wl = L.w;
    // Oberkörper: geht mit der weiter vorn liegenden Hand mit und beugt sich, wenn man nach unten schaut
    const dreh = klemm(((R.ziel.z - cz) * wr - (L.ziel.z - cz) * wl) * 0.55 + (R.ziel.x * wr + L.ziel.x * wl) * 0.35, -0.38, 0.38); this.dreh += (dreh - this.dreh) * k(6); this.beug += (klemm(-neigung, 0, 0.9) * 0.16 * Math.max(wr, wl) - this.beug) * k(5);
    K.Body.quaternion.multiply(Q1.setFromEuler(E1.set(this.beug + beuge, this.dreh, 0, 'YXZ'))); this.lage(K.Body, B1, QB);
    for (const a of this.arm) if (a.w > 0.004) this.beuge(a, dt, a.s < 0 ? ziel : daumen);
    // Zauberwurf darüberlegen
    if (this.wurfT >= 0) { this.wurfT += dt; const d = this.clip.duration, t = this.wurfT, g = stufe(t, 0, 0.14) * (1 - stufe(t, d - 0.3, d)); if (t >= d) this.wurfT = -1; else for (const [i, s] of this.spur) { const q = s.evaluate(t); this.halter[i].quaternion.slerp(Q1.set(q[0], q[1], q[2], q[3]).normalize(), g); } }
    // Letzte Glättung: kein Wechsel zwischen Bewegungen darf springen, und schneller als ein echter Arm dreht sich kein Gelenk
    if (!this.weich) this.weich = this.halter.map(o => o.quaternion.clone()); else { const g = k(frei ? 75 : 26), tempo = frei ? 40 : 11; this.halter.forEach((o, i) => { const w = this.weich[i].angleTo(o.quaternion); if (w > 1e-5) this.weich[i].slerp(o.quaternion, Math.min(g, tempo * dt / w)); o.quaternion.copy(this.weich[i]); }); }
  }
  // Ein Arm: Schulter → Ellbogen → Hand. richt: Richtung des Zauberstabs (rechts) oder des Daumens (links)
  beuge(a, dt, richt) {
    const { s, A, E, l1, l2 } = a, k = (v) => 1 - Math.exp(-dt * v), hoch = stufe(a.ziel.y - (B1.y + a.sitz.y), -0.1, 0.45);
    if (s > 0) this.hoch = hoch * a.w; A.position.copy(a.sitz); A.position.y += 0.045 * hoch * a.w; const Sch = P2.copy(A.position).applyQuaternion(QB).add(B1);   // die Schulter hebt sich mit
    D1.copy(a.ziel).sub(Sch); let d = D1.length() || 1e-3; D1.divideScalar(d); const lang = l1 + l2, weich = 0.88 * lang;
    if (d > weich) d = weich + (lang * 0.995 - weich) * (1 - Math.exp(-(d - weich) / (lang * 0.995 - weich)));   // kurz vor der Streckung weich auslaufen
    d = Math.max(d, 0.42 * lang);
    // Ellbogen: seine Seite dreht sich aus einer Grundhaltung (Hand vorn, Ellbogen unten und etwas außen) mit dem Arm mit. So zeigt er beim hängenden
    // Arm nach hinten, beim erhobenen nach vorn und kippt nirgends um (einzige Ausnahme: Hand schräg hinter dem Kopf, dahin kommt niemand)
    N1.set(s * 0.42, -1, 0).addScaledVector(VORN, -N1.dot(VORN)).normalize().applyQuaternion(QT.setFromUnitVectors(VORN, D1));
    const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(1e-6, l1 * l1 - q * q)), ell = (w) => { N2.copy(N1).applyQuaternion(QT.setFromAxisAngle(D1, w)); return A1.copy(Sch).addScaledVector(D1, q).addScaledVector(N2, h); };
    let aus = 0; if (this.draussen(ell(a.aus), 0.05, A3).lengthSq() > 1e-5) { const seite = Math.sign(H1.crossVectors(N1, H2.set(s, 0.15, 0)).dot(D1)) || 1; aus = klemm(a.aus + seite * A3.length() * 6, -1.1, 1.1); } else aus = a.aus * 0.97; a.aus += (aus - a.aus) * (a.w < 0.05 ? 0 : k(9));   // steckt er im Leib, schwenkt er nach außen
    const El = ell(a.aus), T = A2.copy(Sch).addScaledVector(D1, d), o = D2.copy(El).sub(Sch).normalize(), f = K1.copy(T).sub(El).normalize(); a.welt.copy(T);
    S1.crossVectors(N2, D1).normalize();   // Achse des Ellbogens
    rahmen(o, S1, QA).multiply(a.ra); rahmen(f, S1, QE).multiply(a.re);
    // Unterarm um seine Längsachse drehen, damit Stab bzw. Leuchtkugel richtig stehen (höchstens 80 Grad, sonst verdreht sich der Ärmel)
    const stabSeite = s < 0 && this.K.Staff, grenze = (s < 0 ? 80 : 80 + 35 * hoch) * GRAD; if (stabSeite) this.stabRichtung(richt, T, f, this.stab, dt); else { U1.set(s * 0.12, 1, 0.12); if (richt) U1.addScaledVector(richt, 0.45); U1.z += 1.6 * stufe(f.y, 0.35, 0.85) + 1.1 * stufe(-f.y, 0.55, 0.95); }   // erhobene Hand: Handfläche nach vorn, hängende ebenso
    const wohin = stabSeite ? this.stab : U1, u = N1.copy(a.auf).applyQuaternion(QE), roh = winkelUm(f, u, wohin), phi = Math.abs(roh) <= grenze ? roh : Math.sign(roh) * grenze * (Math.PI - Math.abs(roh)) / (Math.PI - grenze); a.phi += (phi - a.phi) * (a.w < 0.05 ? 1 : k(this.frei ? 30 : 13)); QE.premultiply(QT.setFromAxisAngle(f, a.phi));
    Q1.copy(QB).invert().multiply(QA); A.quaternion.slerp(Q1, a.w); Q2.copy(QA).invert().multiply(QE); E.quaternion.slerp(Q2, a.w);
    if (stabSeite) { const St = this.K.Staff; u.copy(a.auf).applyQuaternion(QE); Q3.setFromUnitVectors(u.normalize(), this.stab).multiply(QE); Q4.copy(QE).invert().multiply(Q3); St.quaternion.slerp(Q4, a.w); }
  }
  // Der lange Stab steht aufrecht und neigt sich dorthin, wohin der Spieler zeigt; beim Zeichnen folgt er stärker. Er geht nie durch Leib oder Hut
  stabRichtung(ziel, T, f, out, dt) {
    if (this.frei && ziel) { out.lerp(ziel, 1 - Math.exp(-dt * 60)); if (out.lengthSq() < 0.02) out.copy(ziel); out.normalize(); return; }   // echter Zauberstab: liegt locker in der Faust und darf in jede Richtung zeigen
    const s = B2.set(0, 1, 0), kr = 0.38 + 1.12 * this.zeigt; if (ziel) s.addScaledVector(ziel, kr).add(U1.set(0, ziel.y < 0 ? -ziel.y * kr * (1 - 0.35 * this.zeigt) : 0, 0)); s.normalize();
    for (let i = 0; i < 4; i++) for (const t of [-0.22, -0.42, -0.62, 0.45, 0.85]) { P1.copy(T).addScaledVector(s, t); if (this.draussen(P1, 0.06, U1).lengthSq() > 1e-6) s.addScaledVector(U1, 0.9 / t).normalize(); }
    const c = s.dot(f), G = Math.cos(38 * GRAD); if (Math.abs(c) > G) { U1.copy(s).addScaledVector(f, -c); if (U1.lengthSq() < 1e-4) U1.set(-1, 0, 0.3).addScaledVector(f, f.x - 0.3 * f.z); U1.normalize(); s.copy(U1).multiplyScalar(Math.sin(38 * GRAD)).addScaledVector(f, Math.sign(c) * G); }   // nie in Richtung des Unterarms: den Griff gibt es nicht
    out.lerp(s, 1 - Math.exp(-dt * 13)); if (out.lengthSq() < 0.02) out.copy(s); out.normalize();
  }
}
const B2 = V();

// Verlauf einer Haltung aus dem Netz: spielt die eingetroffenen Lagen mit kleinem Verzug ab und verbindet sie zu einer runden Bewegung.
// Zeiten in Millisekunden; jede Lage trägt die Uhrzeit ihres Absenders, darum stören weder schwankende Laufzeiten noch doppelt gesendete Lagen.
export class Verlauf {
  constructor(zahl, winkel = []) { this.n = zahl; this.w = new Set(winkel); this.L = []; this.ab = null; this.takt = 70; this.spitze = 20; this.verzug = 130; this.out = new Float64Array(zahl); this.jetzt = null; this.rest = new Float64Array(zahl); this.aus = null; this.luecke = false; }
  leere() { this.L.length = 0; this.ab = null; this.jetzt = null; this.aus = null; this.rest.fill(0); }
  // t: Uhr des Absenders, da: eigene Uhr, W: Werte
  dazu(t, da, W) {
    const L = this.L, z = L[L.length - 1]; if (z && t === z.t) return; if (z && (z.t - t > 1500 || t - z.t > 1500)) this.leere(); let o = L.length; while (o > 0 && L[o - 1].t > t) o--; if (L[o - 1]?.t === t || o === 0 && L.length) return; const v = L[o - 1];   // verspätete Pakete einsortieren
    if (v) { if (o === L.length) this.takt += (klemm(t - v.t, 20, 250) - this.takt) * 0.1; for (const i of this.w) { const d = W[i] - v.W[i]; W[i] = v.W[i] + Math.atan2(Math.sin(d), Math.cos(d)); } }
    const d = da - t; this.ab = this.ab === null ? d : d < this.ab ? this.ab + (d - this.ab) * 0.5 : this.ab + (d - this.ab) * 0.004; this.spitze = Math.max(Math.min(260, d - this.ab), this.spitze - 0.25);   // die größten Verspätungen der letzten Zeit bestimmen den Puffer
    L.splice(o, 0, { t, W: Float64Array.from(W) }); if (L.length > 14) L.shift();
  }
  // Werte zur eigenen Zeit da; null, solange nichts da ist
  lies(da, dt) {
    const L = this.L; if (!L.length) return null; const vz = klemm(this.takt * 1.35 + this.spitze, 60, 340) - this.verzug; this.verzug += vz * (1 - Math.exp(-dt * (vz > 0 ? 3 : 0.5)));
    // Die Abspielzeit läuft gleichmäßig; weicht sie ab, holt sie sanft auf
    const soll = da - this.ab - this.verzug; if (this.jetzt === null || Math.abs(soll - this.jetzt) > 400) this.jetzt = soll; else { this.jetzt += dt * 1000; this.jetzt += (soll - this.jetzt) * (1 - Math.exp(-dt * 5)); }
    const t = this.jetzt, O = this.out; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[i + 1];
    // Nichts Neues da: noch ein kleines Stück in der letzten Richtung auslaufen
    if (!b || t <= a.t) { const v = L[i - 1], h = v ? a.t - v.t : 0, g = b || !v || h > 400 || Math.hypot(a.W[0] - v.W[0], a.W[2] - v.W[2]) > 2.5 ? 0 : 60 * (1 - Math.exp(-(t - a.t) / 60)) / h; for (let j = 0; j < this.n; j++) O[j] = a.W[j] + (g ? (a.W[j] - v.W[j]) * g : 0); this.luecke = !b && t - a.t > 5; return this.weich(O, dt); }
    const h = b.t - a.t, u = (t - a.t) / h; if (Math.hypot(b.W[0] - a.W[0], b.W[2] - a.W[2]) > 2.5) { const q = u < 0.5 ? a : b; for (let j = 0; j < this.n; j++) O[j] = q.W[j]; this.aus = null; this.rest.fill(0); return O; }   // Teleport: nicht durch die Gegend gleiten
    const v = L[i - 1], n = L[i + 2], u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2, weit = (p, q) => Math.hypot(p.W[0] - q.W[0], p.W[2] - q.W[2]) > 2.5;
    const va = v && a.t - v.t < 400 && !weit(v, a) ? v : null, nb = n && n.t - b.t < 400 && !weit(n, b) ? n : null;
    for (let j = 0; j < this.n; j++) { const s = (b.W[j] - a.W[j]) / h, ma = va ? (b.W[j] - va.W[j]) / (b.t - va.t) : s, mb = nb ? (nb.W[j] - a.W[j]) / (nb.t - a.t) : s; O[j] = h0 * a.W[j] + h1 * h * ma + h2 * b.W[j] + h3 * h * mb; }
    if (this.luecke && this.aus && Math.hypot(O[0] - this.aus[0], O[2] - this.aus[2]) < 2.5) for (let j = 0; j < this.n; j++) this.rest[j] = this.aus[j] - O[j]; this.luecke = false; return this.weich(O, dt);
  }
  // Nach einer Lücke steht die Figur woanders als die neuen Werte: der Unterschied klingt weich ab statt zu springen
  weich(O, dt) { const g = Math.exp(-dt * 7), R = this.rest; this.aus ||= new Float64Array(this.n); for (let j = 0; j < this.n; j++) { R[j] *= g; O[j] += R[j]; this.aus[j] = O[j]; } return O; }
}
