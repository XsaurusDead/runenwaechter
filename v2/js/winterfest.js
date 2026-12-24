// Festschmuck im Schloss (Bausatz wi, tools/schloss/winter.py): Tanne am Kamin, Girlanden an der Empore, Strümpfe, Geschenke, Schneekugel und Schnee unter der Kuppel.
// Nur in der Festzeit (festzeit.js); wo etwas steht, steht in schlossplan.js.
import * as THREE from 'three';
import { lib } from './assets.js';
import { stueck } from './sammlung.js';
import { BAUM, GEL, OG, SEG, ZIMMER, RAUMLISTE, zurMitte, pol } from './schlossplan.js';
import { FESTTAG, HEUTE } from './festzeit.js';
import { GLOW } from './fx.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lose = (l) => l[Math.floor(Math.random() * l.length)], ort = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s)), weich = THREE.MathUtils.smoothstep;
const lichter = (n) => (lib[n]?.licht ? (typeof lib[n].licht === 'string' ? JSON.parse(lib[n].licht) : lib[n].licht) : []).map(([x, y, z]) => V(x, z, -y));   // Blender → Spiel
const GIRLANDEN = Array.from({ length: SEG }, (_, k) => k).filter(k => k < 5 || k > 7), girlande = (k) => { const w = k * 15 * PI / 180, [x, z] = pol(GEL - 0.03, w); return ort(x, OG + 0.86, z, zurMitte(w)); };
const STRUMPF = [-0.72, -0.24, 0.24, 0.72], kamin = () => { const [x, z] = pol(13, PI / 2); return ort(x, 0, z, zurMitte(PI / 2)); }, strumpfort = (i) => kamin().multiply(ort(STRUMPF[i], 1.70, 1.085));

// Quest: Jede Stufe beginnt eine gröber, und die Ecken, die nur die feinste brauchte, fallen weg
export function groeber() {
  for (const n in lib) if (n.startsWith('WI_')) for (const p of lib[n].parts) {
    const g = p.geo, { fern, weit } = g.userData; if (g.userData.grob || !fern?.[0]?.length || !fern[1]?.length) continue; const L = [...fern, weit || fern[1]], neu = new Int32Array(g.attributes.position.count).fill(-1), alt = [];
    for (const l of L) for (const i of l) if (neu[i] < 0) { neu[i] = alt.length; alt.push(i); }
    const h = new THREE.BufferGeometry(), um = (l) => Uint16Array.from(l, i => neu[i]); h.setIndex(new THREE.BufferAttribute(um(L[0]), 1));
    for (const a in g.attributes) { const q = g.attributes[a], k = q.itemSize, d = q.isInterleavedBufferAttribute ? q.data : null, A = d ? d.array : q.array, s = d ? d.stride : k, o = d ? q.offset : 0, z = new A.constructor(alt.length * k); alt.forEach((i, j) => { for (let c = 0; c < k; c++) z[j * k + c] = A[i * s + o + c]; }); h.setAttribute(a, new THREE.BufferAttribute(z, k, q.normalized)); }
    h.userData = { ...g.userData, fern: [um(L[1]), um(L[2])], grob: true }; delete h.userData.weit; h.boundingBox = g.boundingBox?.clone() ?? null; g.dispose(); p.geo = h;
  }
}

// Was fest im Raum steht, wird mit den Möbeln verschmolzen (aufgerufen, bevor das Licht gerechnet wird)
export function schmuecke(B) {
  const H = B.halle; if (!lib.WI_Baum) return;
  for (const k of GIRLANDEN) H.setz('WI_Girlande', girlande(k));
  for (let i = 0; i < 4; i++) { const m = strumpfort(i); H.setz('WI_Strumpf_T', m, ZIMMER[i][2]); H.setz('WI_Strumpf', m); }
  // Der eingepackte Besen lehnt an der Säule neben dem Baum
  { const w = 67.5 * PI / 180, [x, z] = pol(12.02, w); H.setz('WI_Geschenk_Besen', ort(x, 0.0, z, zurMitte(w)).multiply(new THREE.Matrix4().makeRotationX(-0.13))); }
  H.lampe(V(BAUM.x - 0.5, 1.9, BAUM.z - 1.05), 1.5, { c: [1.0, 0.72, 0.40], r: 0.9, weit: 6, feuer: 0.15 });
  for (const r of RAUMLISTE) for (const [n, x, z, ry, o] of r.moebel) if (n === 'WI_Baeumchen') { const b = B[r.id], m = b.M(x, o?.y || 0, z, ry, o?.s || 1); for (const p of lichter(n)) b.schein(p.applyMatrix4(m), 0.09); b.schein(V(0, 0.61, 0.02).applyMatrix4(m), 0.30); }
}

const BAUMWORT = [['Kerzenschein', 0xffd890], ['Zuckerbunt', 0xff8ac8], ['Polarlicht', 0x8ae0ff], ['Sternenlauf', 0xffe08a]];
const GABEN = ['Ein Paar Socken. Selbst gestrickt, vom Strickzeug persönlich.', 'Ein Lebkuchen in Drachenform. Der Kopf fehlt schon.', 'Eine Dose Mondminztee, noch warm vom Versand.', 'Ein Gutschein: „Einmal Fegen. Gezeichnet, der Besen.“', 'Ein kleiner Kuchen. Die Katze hat probiert.', 'Ein Buch: „Hundert Rätsel für lange Nächte“. Seite neun fehlt.', 'Ein Glas Marmelade. Etikett: „Nicht Alraune. Wirklich nicht.“', 'Eine Mütze für deinen Stab. Endlich.', 'Ein Bild von dir, wie du gerade ein Geschenk auspackst.', 'Ein Knopf von Fadelia. „Für Notfälle.“', 'Eine Tüte Bonbons aus dem Zauberladen. Drei davon leuchten.', 'Ein Taschentuch von Sir Klirr. Leicht geölt.'];
const MEIN = ['Eine Zuckerstange, ein Stern und … noch ein Strumpf?', 'Ganz unten liegt eine Mandarine. Wie jedes Jahr.', 'Es raschelt. Du beschließt, bis morgen zu warten.', 'Nüsse, Bonbons und ein Zettel: „Brav genug.“'];
const DEREN = [(n) => `Der gehört ${n}. Fühlt sich nach Bonbons an.`, (n) => `Finger weg! ${n} hat bestimmt mitgezählt.`, (n) => `Für ${n}. Da steckt etwas Knisterndes drin.`];
const KUGEL = ['Drinnen schneit es. Und hier auch!', 'Im kleinen Schloss geht ein Licht an. Jemand winkt.', 'Ob dort drin auch jemand eine Schneekugel schüttelt?', 'Leise rieselt es aus der Kuppel.'];

export function macheWinterfest({ h, B, neu, sag, funken, bew, spaeter, merke, sicht, kam, leicht, profile }) {
  if (!lib.WI_Baum) return; const da = () => sicht().has('halle'), ton = (n, p) => h.ton?.(n, p), b = B.halle, baum = ort(BAUM.x, 0, BAUM.z, BAUM.ry), T = V();
  // ================================================================ Alle Lämpchen der Halle in einem Aufruf. Vier Stimmungen, die Farbe wechselt als Welle von oben nach unten
  const P = [], F = [], E = [], bunt = [0xff5a48, 0xffc040, 0x58d878, 0x58a8ff, 0xc078ff].map(c => new THREE.Color(c)), U = { uZeit: { value: 0 }, uVon: { value: 0 }, uZu: { value: 0 }, uWelle: { value: 2 } };
  const dazu = (p, gross, i) => { const c = bunt[i % 5]; P.push(p.x, p.y, p.z); F.push(c.r, c.g, c.b); E.push(gross, (i * 0.618034) % 1); };
  lichter('WI_Baum').forEach((p, i) => dazu(p.applyMatrix4(baum), 0.34, i)); GIRLANDEN.forEach((k, j) => { const m = girlande(k); lichter('WI_Girlande').forEach((p, i) => dazu(p.applyMatrix4(m), 0.25, i + j)); });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('farbe', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('eigen', new THREE.Float32BufferAttribute(E, 2));
    const m = new THREE.PointsMaterial({ map: GLOW, size: 1, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('uniform float size;', `uniform float size; uniform float uZeit, uVon, uZu, uWelle; attribute vec3 farbe; attribute vec2 eigen; varying vec3 vFest;
vec3 festfarbe(float art, float ph) {
  float fl = 0.80 + 0.13 * sin(uZeit * (7.0 + ph * 5.0) + ph * 40.0) + 0.07 * sin(uZeit * 17.0 + ph * 90.0);
  if (art < 0.5) return vec3(1.0, 0.68, 0.32) * fl;
  if (art < 1.5) return farbe * (0.85 + 0.45 * sin(uZeit * 1.7 + ph * 6.28));
  if (art < 2.5) return mix(vec3(0.30, 1.0, 0.72), vec3(0.42, 0.52, 1.0), 0.5 + 0.5 * sin(uZeit * 0.7 + position.y * 1.6 + position.x * 0.4)) * (0.70 + 0.30 * sin(uZeit * 1.1 + ph * 6.28));
  float lauf = fract(uZeit * 0.30 - position.y * 0.22 + atan(position.z, position.x) * 0.4775); return vec3(1.0, 0.82, 0.46) * (0.22 + 1.05 * smoothstep(0.72, 1.0, lauf));
}`).replace('gl_PointSize = size;', 'float dran = smoothstep(0.0, 0.25, uWelle * 7.0 - (6.5 - position.y)); vFest = mix(festfarbe(uVon, eigen.y), festfarbe(uZu, eigen.y), dran); gl_PointSize = size * eigen.x * (0.50 + 0.50 * smoothstep(1.2, 4.5, -mvPosition.z)) * (1.0 + 0.9 * exp(-pow((uWelle * 7.0 - (6.5 - position.y)) * 2.2, 2.0)));'); s.fragmentShader = s.fragmentShader.replace('uniform float opacity;', 'uniform float opacity; varying vec3 vFest;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vFest, opacity );').replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb *= gl_FragColor.a * 1.35; gl_FragColor.a *= 0.8;'); }; m.customProgramCacheKey = () => 'festlichter';
    const q = new THREE.Points(g, m); q.name = 'festlichter'; q.renderOrder = 4; q.raycast = () => {}; b.g.add(q); }
  // ---- Stern auf der Spitze und Verzaubern
  const stern = stueck(b, 'WI_Baumstern', baum.clone().multiply(ort(0, 3.50, 0))), schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd070, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), spitze = V(0, 3.72, 0).applyMatrix4(baum); schein.position.copy(spitze); schein.raycast = () => {}; b.g.add(schein); let art = 0, blitz = 0, wort = 0;
  neu({ id: 'festbaum', raum: 'halle', p: V(BAUM.x - 0.28, 1.75, BAUM.z - 0.52), r: 0.85, hoch: 0.95, weite: 5.5, text: 'Den Baum verzaubern', geteilt: true, tu(o, d, fremd) {
    U.uVon.value = art; art = Number.isInteger(fremd) ? Math.min(3, Math.max(0, fremd)) : (art + 1) % 4; U.uZu.value = art; U.uWelle.value = 0; blitz = 1; ton('gloeckchen', spitze); funken(spitze, 46, BAUMWORT[art][1], { speed: 1.5, life: 1.8, gravity: 0.6 });
    if (fremd === false) sag(wort++ ? BAUMWORT[art][0] : 'Der Baum hört auf Zauberei. ' + BAUMWORT[art][0] + '!', V(BAUM.x - 0.5, 2.55, BAUM.z - 1.0), { dauer: 2.8, id: 'baum' }); return art; } });
  // ================================================================ Das Päckchen des Tages: jeden Tag eines, für jeden Spieler sein eigenes
  const pm = baum.clone().multiply(ort(-0.32, 0, 1.26, 0.35)), paket = new THREE.Group(); pm.decompose(paket.position, paket.quaternion, paket.scale); paket.name = 'paket'; b.g.add(paket); paket.updateWorldMatrix(true, false);
  stueck(b, 'WI_Paket', ort(0, 0, 0), { elter: paket }); const deckel = stueck(b, 'WI_Paketdeckel', ort(0, 0.185, 0), { elter: paket }), pp = V(0, 0.2, 0).applyMatrix4(pm); let auf = -1; paket.visible = profile.geschenk !== HEUTE();
  neu({ id: 'paket', raum: 'halle', p: () => paket.visible && auf < 0 ? pp : null, r: 0.30, hoch: 0.40, weite: 3.6, text: FESTTAG === 'weihnacht' ? 'Dein Weihnachtsgeschenk auspacken' : 'Dein Päckchen für heute auspacken', tu() {
    auf = 0; ton('auspacken', pp); profile.geschenk = HEUTE(); const n = FESTTAG ? 150 : 40 + Math.floor(Math.random() * 4) * 10; h.ctx.muenzen(n); merke('geschenke');
    bew.push(spaeter(0.45, () => { ton('gloeckchen', pp); funken(pp, 70, 0xffd870, { speed: 2.0, life: 1.6, gravity: 2.2 }); funken(pp, 30, 0x9fd8ff, { speed: 1.4, life: 1.8, gravity: 0.6 }); sag(`${lose(GABEN)} Und ${n} Münzen!`, V(pp.x, pp.y + 0.95, pp.z), { dauer: 8, titel: FESTTAG === 'weihnacht' ? 'Frohe Weihnachten!' : FESTTAG === 'neujahr' ? 'Ein frohes neues Jahr!' : 'Ein Päckchen für dich', id: 'paket' }); })); } });
  // ================================================================ Strümpfe: einer je Schlafzimmer, in seiner Farbe
  for (let i = 0; i < 4; i++) { const p = V(0.03, -0.20, 0.05).applyMatrix4(strumpfort(i)), mein = () => (h.ctx.platz() & 3) === i; neu({ id: 'strumpf' + i, raum: 'halle', p, r: 0.20, hoch: 0.42, weite: 3.2, text: () => mein() ? 'In deinen Strumpf schauen' : `Strumpf von ${h.ctx.name(i)} befühlen`, tu() { ton('blatt', p); funken(p, 8, 0xfff0d0, { speed: 0.4, life: 1.0, gravity: 0.4 }); sag(mein() ? lose(MEIN) : lose(DEREN)(h.ctx.name(i)), V(p.x, p.y + 0.62, p.z - 0.1), { dauer: 4, id: 'strumpf' }); } }); }
  // ================================================================ Schneekugel auf dem Tisch vor dem Kamin: Schütteln lässt es unter der Kuppel schneien
  let sturm = 0, wackel = 0; const tisch = (lib.MO_Tisch_Rund?.box.max.y ?? 1.1) * 0.44, km = ort(0.06, tisch, 9.16, PI - 0.25), kugel = stueck(b, 'WI_Schneekugel', km), kp = V(0, 0.17, 0).applyMatrix4(km), ky = kugel.position.y;
  { const glas = new THREE.Mesh(new THREE.SphereGeometry(0.115, leicht ? 20 : 32, leicht ? 14 : 22), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vV; void main() { float r = pow(1.0 - max(0.0, dot(normalize(vN), normalize(vV))), 2.4); vec3 l = reflect(-normalize(vV), normalize(vN)); float g = smoothstep(0.90, 0.97, dot(l, normalize(vec3(-0.45, 0.75, 0.5)))) + 0.5 * smoothstep(0.93, 0.98, dot(l, normalize(vec3(0.6, 0.5, 0.6)))); gl_FragColor = vec4(mix(vec3(0.62, 0.80, 1.0), vec3(1.0), g), clamp(r * 0.75 + g * 0.85 + 0.05, 0.0, 0.92)); }' })); glas.position.set(0, 0.165, 0); glas.renderOrder = 6; glas.name = 'kugelglas'; glas.raycast = () => {}; kugel.add(glas); }
  // ---- Flocken: zwei Wolken aus demselben Stoff, eine große unter der Kuppel, eine winzige in der Kugel. Alles rechnet der Grafikchip
  const flocken = (n, uni, extra) => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), z = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const w = Math.random() * 2 * PI, r = Math.sqrt(Math.random()); a.set([Math.cos(w) * r, Math.random(), Math.sin(w) * r], i * 3); z.set([Math.random(), 0.6 + Math.random() * 0.8], i * 2); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('zufall', new THREE.BufferAttribute(z, 2));
    const m = new THREE.PointsMaterial({ map: GLOW, color: 0xdceaff, size: 1, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size; uniform float uFall, uZeit, uDicht, uWirbel; uniform vec4 uMass; attribute vec2 zufall; varying float vHell;').replace('#include <begin_vertex>', `float y = fract(position.y - uFall * (0.75 + 0.5 * zufall.x)); float w = uWirbel * (1.0 - y) * 5.0 + zufall.x * 6.28; vec2 q = vec2(position.x * cos(w) - position.z * sin(w), position.x * sin(w) + position.z * cos(w));
vec3 transformed = vec3(q.x * uMass.x, uMass.y + y * uMass.z, q.y * uMass.x) + vec3(sin(uZeit * (0.5 + zufall.x) + zufall.y * 20.0), 0.0, cos(uZeit * (0.4 + zufall.x * 0.7) + zufall.y * 31.0)) * uMass.w; vHell = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.90, 1.0, y)) * step(zufall.x, uDicht) * (0.65 + 0.35 * sin(uZeit * 2.0 + zufall.y * 50.0));`).replace('gl_PointSize = size;', 'gl_PointSize = size * zufall.y * step(0.001, vHell);'); s.fragmentShader = s.fragmentShader.replace('uniform float opacity;', 'uniform float opacity; varying float vHell;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * vHell );'); }; m.customProgramCacheKey = () => 'festflocken'; Object.assign(m, extra);
    const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 5; q.raycast = () => {}; return q; };
  const SU = { uFall: { value: 0 }, uZeit: { value: 0 }, uDicht: { value: 0.4 }, uWirbel: { value: 0 }, uMass: { value: new THREE.Vector4(7.4, 1.1, 14.0, 0.35) } }, KU = { uFall: { value: 0 }, uZeit: { value: 0 }, uDicht: { value: 1 }, uWirbel: { value: 0 }, uMass: { value: new THREE.Vector4(0.072, 0.095, 0.15, 0.006) } };
  const schnee = flocken(leicht ? 380 : 900, SU, { size: 0.12, opacity: 0.9 }), innen = flocken(leicht ? 40 : 70, KU, { size: 0.010, opacity: 1 }); schnee.name = 'schnee'; innen.name = 'kugelschnee'; b.g.add(schnee); kugel.add(innen);
  neu({ id: 'schneekugel', raum: 'halle', p: kp, r: 0.22, hoch: 0.30, weite: 3.0, text: 'Schneekugel schütteln', geteilt: true, tu() { wackel = 1; sturm = 1; ton('schneekugel', kp); sag(lose(KUGEL), V(kp.x, kp.y + 0.55, kp.z), { dauer: 4.5, id: 'kugel' }); } });
  // ================================================================ Kränze an den Zimmertüren und eine Mütze für den alten Drachen
  for (const t of h.tueren.liste) if (t.platz !== undefined && t.fluegel[0]) { const k = new THREE.Group(); t.fluegel[0].g.add(k); stueck(B.flur, 'WI_Kranz', ort(t.halb * 0.99, 1.66, 0.075), { elter: k }); }
  { const kopf = B.museum.g.getObjectByName('SD_Schaedel'); if (kopf) { const m = new THREE.Group(); m.position.set(0.03, 0.16, 0.12); m.rotation.set(-0.12, 0.25, -0.30); m.scale.setScalar(1.12); kopf.add(m); stueck(B.museum, 'WI_Muetze', ort(0, 0, 0), { elter: m }); } }

  bew.push((dt, t) => {
    if (!da()) return; U.uZeit.value = t; U.uWelle.value = Math.min(2, U.uWelle.value + dt * 0.62); blitz = Math.max(0, blitz - dt * 0.8);
    stern.rotation.y = BAUM.ry + t * 0.45; schein.scale.setScalar(1.15 + 0.10 * Math.sin(t * 2.3) + blitz * blitz * 2.2); schein.material.opacity = 0.42 + 0.08 * Math.sin(t * 3.1) + blitz * 0.5; if (Math.random() < dt * 1.2) funken(T.copy(spitze), 1, 0xffe6a0, { speed: 0.25, life: 1.6, gravity: 0.35 });
    if (paket.visible) { if (auf < 0) { const nah = kam.distanceTo(pp) < 2.6 ? 1 : 0, r = Math.max(0, Math.sin(t * 1.1)) ** 24 * (0.5 + nah); deckel.position.y = 0.185 + r * 0.03; deckel.rotation.z = Math.sin(t * 38) * 0.05 * r; if (r > 0.5 && Math.random() < dt * 14) funken(T.copy(pp), 1, 0xffe08a, { speed: 0.5, life: 0.9, gravity: -0.3 }); }
      else { auf += dt; const q = Math.min(1, auf / 0.9), e = 1 - (1 - q) ** 2; deckel.position.set(-0.14 * e, 0.185 + Math.sin(PI * q) * 0.70 - 0.185 * weich(q, 0.6, 1), 0.44 * e); deckel.rotation.set(PI * 2 * e, e * 0.9, 0); if (auf > 7) { const k = Math.max(0, 1 - (auf - 7) / 0.5); paket.scale.setScalar(Math.max(0.001, k)); if (k === 0) { paket.visible = false; funken(pp, 24, 0xffe0a0, { speed: 0.9, life: 1.0, gravity: -0.4 }); } } } }
    sturm = Math.max(0, sturm - dt / 28); wackel = Math.max(0, wackel - dt * 0.9); const s = weich(sturm, 0, 0.25); SU.uZeit.value = KU.uZeit.value = t; SU.uFall.value += dt * (0.030 + 0.022 * s); SU.uDicht.value += ((0.30 + 0.70 * s) - SU.uDicht.value) * Math.min(1, dt * 0.9); SU.uWirbel.value = 0.10 * Math.sin(t * 0.07);
    KU.uFall.value += dt * (0.05 + 0.5 * s); KU.uWirbel.value += dt * s * 2.5; kugel.position.y = ky + Math.sin(PI * Math.min(1, (1 - wackel) * 1.4)) * 0.14 * (wackel > 0 ? 1 : 0); kugel.rotation.z = Math.sin(t * 24) * 0.24 * wackel * wackel; kugel.rotation.x = Math.sin(t * 19 + 1) * 0.12 * wackel * wackel;
  });
}
