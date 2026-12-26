// Reisetafel: Was man zwischen Schloss und Ebene sieht. Statt Schwarz ein Rundbild der Ebene (dieselben Bilder wie im Museum), davor ihr Name,
// eine Glasröhre mit dem echten Ladestand und ein Rat für unterwegs. In der Brille steht alles fest im Raum vor dem Spieler, im Browser vor der Kamera.
// Den Ladestand zählt index.html mit (NETZ: Bytes je Datei), die Dateigrößen stehen in vorrat.js (KB, schreibt tools/fassung.mjs).
import * as THREE from 'three';
import * as liste from './vorrat.js';
import { CanvasPanel } from './ui.js';

const NETZ = window.NETZ ||= { da: {}, n: 0 }, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), FARBE = [0, 0x9fe07a, 0x9fe4ff, 0x6ff0c8, 0xffd27a, 0xff8a4a];
const RAT = {
  alle: ['Erst zeichnen, dann zielen: Der Zauber fliegt, sobald du loslässt.', 'Truhen öffnest du mit einem Zauber.', 'Beim Ausweichen trifft dich nichts. Spring ruhig mitten durch den Angriff.',
    'Nach einer Viertelstunde zieht Nebel auf. Beim Boss bleibt die Luft klar.', 'Je höher die Schwierigkeit, desto öfter liegen seltene Zauber in den Truhen.', 'Zauber, die du bei Mirko freischaltest, findest du danach in Truhen.',
    'Zwei freigeschaltete Zauber darfst du schon beim Start dabeihaben. Wähl sie bei Mirko aus.', 'Wer eine Ebene schafft, darf in die nächste – egal auf welcher Schwierigkeit.', 'Nach einem Sieg geht es auf Wunsch gleich weiter. Zauber und Tränke bleiben dir.',
    'Dein Besen trägt dich 30 Sekunden am Stück, dann sinkt er und braucht 30 Sekunden Ruhe.', 'Der Zweig „Flug“ im Skilltree macht deinen Besen schneller und ausdauernder.', 'Windhild im Besensaal verkauft Besen-Skins von gewöhnlich bis göttlich. Sie fliegen alle gleich schnell.', 'Über Bossarenen wird nicht geflogen.', 'Jeder verteilt seine Skillpunkte selbst, die XP teilt sich die Gruppe.',
    'Wer den Abzug nur antippt, zaubert nicht. Jede Rune will gezeichnet sein.'],
  gruppe: ['Gefallene Freunde stehen wieder auf, wenn du drei Sekunden bei ihnen bleibst.', 'Zu mehreren halten die Gegner mehr aus. Greift gemeinsam an!'],
  vr: ['Linker Abzug: Zauberbuch auf und wieder zu. Drin stehen Leben, Mana und Zauber.', 'Taste B: ausweichen. Taste A: springen.', 'Rechten Stick drücken: Karte mit allen Truhen.', 'Trank: links vom Gürtel greifen, rechts den Korken ziehen und zum Mund führen.', 'Linken Stick eindrücken: sprinten.', 'Linker Griff: auf den Besen steigen. Am Boden noch einmal: absteigen.', 'Im Flug: rechter Stick steigt und sinkt, linken Stick eindrücken gibt Schub.'],
  pc: ['Taste F: Zauberbuch auf und wieder zu. Drin stehen Leben, Mana und Zauber.', 'Taste C: ausweichen. Leertaste: springen.', 'Taste K: Karte mit allen Truhen.', 'Taste H trinkt einen Heiltrank, Taste M einen Manatrank.', 'Umschalttaste: sprinten.', 'Taste V: auf den Besen steigen. Am Boden noch einmal: absteigen.', 'Im Flug: Leertaste steigt, X sinkt, Umschalttaste gibt Schub.'],
  1: ['Der Waldriese trägt den Schlüssel zum Portal. Sein Lagerfeuer raucht weithin sichtbar.'], 2: ['Drei Frostsiegel halten das Schlosstor zu. Folge den Lichtkreisen im Tal.'], 3: ['Die Gleise führen zum Grubenwächter. In den Sackgassen warten Truhen.'],
  4: ['In den Pyramiden schlafen Sonnensteine. Erst wenn alle leuchten, geht das große Tor auf.'], 5: ['Vharok bewacht den Weg. Wer ihn besiegt, darf vor Azgoroth treten.', 'Man sagt, Azgoroth sterbe nicht beim ersten Mal.'],
};
// Anteil der Dateien einer Ebene, die schon da sind, und die Menge in Megabyte
export function ladestand(id, leicht) {
  const KB = liste.KB || {}; let da = 0, alles = 0; for (const u of liste.VORRAT[leicht ? 'leicht' : 'voll'][id] || []) { const g = (KB[u] || 0) * 1000; alles += g; da += Math.min(g, NETZ.da[u] || 0); }
  return { k: alles ? da / alles : 1, da: da / 1e6, alles: alles / 1e6 };
}
// Wartet auf ein Versprechen, solange noch Daten ankommen: Erst wenn sekundenlang gar nichts mehr kommt, gilt das Laden als gescheitert. Gezählt werden
// Takte statt Uhrzeit, damit eine abgesetzte Brille nicht als Ausfall zählt.
export function geduldig(p, still = 45) {
  let uhr; return Promise.race([p, new Promise((_, nein) => { let n = NETZ.n, k = 0; uhr = setInterval(() => { if (NETZ.n !== n) { n = NETZ.n; k = 0; } else if (++k >= still) nein(new Error('Zeitüberschreitung')); }, 1000); })]).finally(() => clearInterval(uhr));
}
export const atemzug = () => new Promise(ok => setTimeout(ok, 70));   // lässt das nächste Bild noch durch, bevor eine lange Rechnung die Seite anhält

export class Reise {
  constructor(rig, leicht) {
    this.rig = rig; this.leicht = leicht; this.g = new THREE.Group(); this.g.name = 'reise'; this.g.visible = false; this.an = 0; this.soll = 0; this.k = this.kz = 0; this.bilder = new Map(); this.U = { uBild: { value: null }, uDa: { value: 0 }, uAn: { value: 0 }, uT: { value: 0 }, uTon: { value: new THREE.Color() }, uK: { value: 0 }, uPx: { value: 1 } }; const U = this.U, eigen = { transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, uniforms: U };
    // Rundbild: ein Stück Zylinder um den Spieler, an den Rändern ins Dunkle verlaufend, hinter der Schrift gedämpft
    const R = 4.2, W = 2.3, H = R * W * 0.498, n = leicht ? 24 : 40; this.bild = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, n, 1, true, -W / 2, W), new THREE.ShaderMaterial({ ...eigen, name: 'Reisebild', side: THREE.BackSide, vertexShader: 'varying vec2 vU; void main() { vU = vec2(1.0 - uv.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D uBild; uniform float uDa, uAn, uT; uniform vec3 uTon; varying vec2 vU;
void main() { vec2 q = vU - 0.5, z = q * (0.97 - 0.05 * uT / (uT + 14.0)) + 0.5; vec3 c = texture2D(uBild, vec2(z.x, 0.40 + 0.60 * z.y)).rgb; float r = smoothstep(0.50, 0.24, abs(q.x)) * smoothstep(0.50, 0.24, abs(q.y)), m = length(q * vec2(1.9, 1.7) + vec2(0.0, 0.10));
  c = mix(c * 0.62, c * 0.16, smoothstep(0.62, 0.12, m)) + uTon * 0.030 * smoothstep(0.75, 0.0, m); gl_FragColor = vec4(c, r * uDa * uAn);
  #include <colorspace_fragment>
}` })); this.bild.renderOrder = 2040; this.bild.position.y = 0.30;
    // Funken: ein Flug durch Sternenstaub in der Farbe der Ebene
    { const m = leicht ? 70 : 150, P = new Float32Array(m * 3), Z = new Float32Array(m); for (let i = 0; i < m; i++) { const w = Math.random() * 2 * Math.PI, r = 0.7 + 1.9 * Math.sqrt(Math.random()); P.set([Math.cos(w) * r, Math.sin(w) * r * 0.75 + 0.1, Math.random()], i * 3); Z[i] = Math.random(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('zufall', new THREE.BufferAttribute(Z, 1)); this.staub = new THREE.Points(geo, new THREE.ShaderMaterial({ ...eigen, name: 'Reisestaub', blending: THREE.AdditiveBlending, vertexShader: `uniform float uT, uPx; attribute float zufall; varying float vH; void main() { float l = fract(position.z + uT * (0.035 + 0.03 * zufall)); vec4 p = modelViewMatrix * vec4(position.xy * (0.55 + 0.45 * l), 4.0 - 3.2 * l, 1.0); vH = smoothstep(0.0, 0.25, l) * smoothstep(1.0, 0.8, l) * (0.55 + 0.45 * sin(uT * (1.5 + zufall * 2.0) + zufall * 40.0)); gl_Position = projectionMatrix * p; gl_PointSize = uPx * projectionMatrix[1][1] * (0.010 + 0.016 * zufall) / max(0.4, -p.z); }`, fragmentShader: 'uniform float uAn; uniform vec3 uTon; varying float vH; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = pow(max(0.0, 1.0 - d), 2.2); gl_FragColor = vec4(mix(uTon, vec3(1.0), a * 0.6), a * vH * uAn * 0.8); }' })); this.staub.renderOrder = 2045; }
    // Schrift und Glasröhre
    this.tafel = new CanvasPanel(1024, 560, 2.05, { onTop: true }); this.tafel.mesh.renderOrder = 2060; this.tafel.mesh.position.set(0, -0.02, 2.5);
    this.rohr = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.085), new THREE.ShaderMaterial({ ...eigen, name: 'Reiserohr', vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uK, uT, uAn; uniform vec3 uTon; varying vec2 vU;
float kapsel(vec2 p, float l, float r) { p.x -= clamp(p.x, -l, l); return length(p) - r; }
void main() { vec2 p = (vU - 0.5) * vec2(1.36, 0.085); float d = kapsel(p, 0.62, 0.021), w = fwidth(d) + 1e-5, glas = smoothstep(w, -w, d), rand = smoothstep(w, -w, abs(d) - 0.0022), kopf = -0.632 + 1.264 * uK, fuell = smoothstep(w, -w, d + 0.0055) * smoothstep(0.004, -0.004, p.x - kopf - 0.0035 * sin(uT * 5.0 + p.y * 160.0));
  float welle = 0.78 + 0.22 * sin(p.x * 34.0 - uT * 3.2) * sin(p.x * 13.0 + uT * 1.7 + p.y * 60.0), hell = smoothstep(0.012, 0.0, abs(p.y - 0.0095)), k = exp(-pow((p.x - kopf) * 26.0, 2.0)) * exp(-pow(p.y * 34.0, 2.0)) * step(0.004, uK);
  vec3 c = mix(vec3(0.02, 0.04, 0.09), mix(uTon * 0.62, uTon, vU.y) * welle, fuell) + hell * (0.10 + 0.22 * fuell) + mix(uTon, vec3(1.0), 0.65) * k * 0.9; c = mix(c, vec3(0.95, 0.74, 0.36), rand); gl_FragColor = vec4(c, max(max(glas * 0.92, rand), k * 0.8) * uAn);
  #include <colorspace_fragment>
}` })); this.rohr.renderOrder = 2070; this.rohr.position.set(0, -0.155, 2.49);
    for (const o of [this.bild, this.staub, this.tafel.mesh, this.rohr]) { o.frustumCulled = false; o.raycast = () => {}; if (o !== this.bild && o !== this.staub) o.rotation.y = Math.PI; this.g.add(o); }
  }
  // Bild schon holen, bevor es gebraucht wird
  hole(id) { if (!this.bilder.has(id)) this.bilder.set(id, new THREE.TextureLoader().loadAsync(`assets/schloss/buehne_${id}${this.leicht ? '_mobil' : ''}.webp`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }).catch(() => { this.bilder.delete(id); return null; })); return this.bilder.get(id); }
  zeige(lvl, diff, gruppe, hoehe = 1080) {
    const { rig, g, U } = this, vr = rig.mode === 'vr'; U.uPx.value = hoehe / 2; this.lvl = lvl; this.diff = diff; this.k = this.kz = 0; this.text = ''; this.t = 0; this.ratT = 0; this.n = 0; this.soll = 1; this.an = 0; g.visible = true; U.uDa.value = 0; U.uT.value = 0; U.uTon.value.set(FARBE[lvl.id] || 0xffe2a0);
    const eigene = RAT[lvl.id] || [], rest = [...RAT.alle, ...RAT[vr ? 'vr' : 'pc'], ...(gruppe ? RAT.gruppe : [])]; for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } this.raete = [eigene[Math.floor(Math.random() * eigene.length)], ...rest].filter(Boolean);
    // Brille: fest vor dem Spieler, wandert beim Umsetzen in die Ebene mit. Browser: an der Kamera
    if (vr) { rig.dolly.add(g); rig.dolly.updateWorldMatrix(true, true); const h = rig.dolly.worldToLocal(rig.headPos()); g.position.copy(h); g.rotation.set(0, rig.headYaw() - rig.dolly.rotation.y, 0); } else { rig.camera.add(g); g.position.set(0, 0, 0); g.rotation.set(0, Math.PI, 0); }
    { const s = vr ? 1.2 : 1.45; this.tafel.mesh.scale.setScalar(s); this.rohr.scale.setScalar(s); this.tafel.mesh.position.y = -0.02 * s; this.rohr.position.y = -0.155 * s; } document.body.classList.add('reise');
    this.hole(lvl.id).then(t => { if (this.lvl === lvl && t) { U.uBild.value = t; this.bildDa = true; } }); this.bildDa = false; this.stand('Die Reise beginnt …', 0);
  }
  stand(text, k) { this.k = Math.max(this.k, klemm(k)); if (text !== this.text) { this.text = text; this.neu = true; } }
  ende(sofort) { this.soll = 0; document.body.classList.remove('reise'); if (sofort) { this.an = 0; this.g.visible = false; } }
  update(dt) {
    const { g, U } = this; if (!g.visible) return; this.t += dt; this.an = klemm(this.an + (this.soll ? dt * 3 : -dt * 4)); U.uAn.value = this.an; U.uT.value = this.t; this.tafel.mesh.material.opacity = this.an; if (this.bildDa) U.uDa.value = Math.min(1, U.uDa.value + dt * 1.1);
    this.kz += (this.k - this.kz) * Math.min(1, dt * 5); U.uK.value = this.kz; if ((this.ratT -= dt) < 0) { this.ratT = 6.5; this.rat = this.raete[this.n++ % this.raete.length]; this.neu = true; } if (this.neu) { this.neu = false; this.male(); }
    if (!this.soll && this.an === 0) { g.visible = false; const id = this.lvl?.id; this.lvl = null; this.bilder.get(id)?.then(t => { if (!this.lvl) { t?.dispose(); U.uBild.value = null; } }); this.bilder.delete(id); }
  }
  male() {
    this.tafel.draw((g, W, H) => {
      const zeile = (t, y, gr, farbe, art = '"Alegreya Sans", "Segoe UI", sans-serif', fett = 600) => { g.font = `${fett} ${gr}px ${art}`; const b = g.measureText(t).width; if (b > W - 60) g.font = `${fett} ${gr * (W - 60) / b}px ${art}`; g.fillStyle = farbe; g.fillText(t, W / 2, y); };
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(1,6,15,0.95)'; g.shadowBlur = 18; g.shadowOffsetY = 3;
      const f = g.createLinearGradient(0, 78, 0, 152); f.addColorStop(0, '#fffdf4'); f.addColorStop(0.46, '#ffdf9a'); f.addColorStop(0.54, '#f2c56c'); f.addColorStop(1, '#fff3cf'); for (let i = 0; i < 2; i++) zeile(this.lvl.name, 116, 78, f, '"Cinzel", Georgia, serif', 700);
      zeile(this.lvl.sub, 192, 34, '#dcecff'); if (this.diff) zeile(this.diff.name, 240, 28, '#' + new THREE.Color(this.diff.color).getHexString(), undefined, 700);
      zeile(this.text, 412, 27, '#c8dcf0');
      if (this.rat) { g.font = '600 31px "Alegreya Sans", "Segoe UI", sans-serif'; const voll = g.measureText(this.rat).width, breit = voll > 800 ? voll / Math.ceil(voll / 800) * 1.12 : 801, Z = ['']; for (const w of this.rat.split(' ')) { const t = Z.at(-1) ? Z.at(-1) + ' ' + w : w; if (Z.at(-1) && g.measureText(t).width > breit) Z.push(w); else Z[Z.length - 1] = t; } Z.forEach((t, i) => zeile(t, 480 + i * 38, 31, '#ffe9bd')); }
      g.shadowBlur = 0; g.shadowOffsetY = 0;
    });
  }
}
