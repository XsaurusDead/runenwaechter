// Der Weltenglobus in der Mitte der Bibliothek: dreht sich zur gewählten Ebene, mit Wolken, Mond, Luftschiffen und Drachen. Wer auf ein Wappen zeigt und abdrückt, wählt die Ebene.
import * as THREE from 'three';
import { GLOW } from './fx.js';
import { LEVELS } from './progress.js';
import { hatHimmel, globusWolken } from './himmel.js';
import { NOISE } from './hubsky.js';
import { hat, gruppe } from './mondschloss.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// lichtgruppe: dort hängt das Licht des Globus (die Zahl der Lichter muss gleich bleiben, auch wenn die Halle gerade nicht gezeichnet wird)
export function macheGlobus(group, r, lichtgruppe = group) {
  const globe = new THREE.Group(); globe.name = 'globus'; group.add(globe); const darkWood = new THREE.MeshLambertMaterial({ color: 0x4a2c18 }), gold = new THREE.MeshLambertMaterial({ color: 0xd8a848 });
  if (hat('D_Pedestal2')) { const base = gruppe('D_Pedestal2'); base.scale.set(0.76, 0.52, 0.76); globe.add(base); }
  const GYC = 2.7, GRAD = 1.28;
  const compass = new THREE.Group(); compass.position.y = GYC; globe.add(compass); if (hat('Globusgestell')) compass.add(gruppe('Globusgestell'));
  // Weltkugel: Osten liegt in Richtung -z, Norden im Bild oben. Bis die Karte da ist, zeigt sie Meerblau
  const weltform = new THREE.SphereGeometry(1.28, 80, 44).rotateY(Math.PI); { const q = weltform.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, 1 - q.getY(i)); }
  const meer = document.createElement('canvas'); meer.width = meer.height = 2; { const q = meer.getContext('2d'); q.fillStyle = '#2a5a86'; q.fillRect(0, 0, 2, 2); } const map = new THREE.CanvasTexture(meer);
  const ball = new THREE.Mesh(weltform, new THREE.MeshPhongMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.38, shininess: 31, specular: 0x1b2533 }));
  // nod neigt die Kugel zum Betrachter (hohe und tiefe Breiten), tilt ist die feste Achsneigung, ball dreht sich um die Achse
  const nod = new THREE.Group(); nod.position.y = GYC; globe.add(nod);
  const tilt = new THREE.Group(); tilt.rotation.z = 0.41; nod.add(tilt); tilt.add(ball);
  // Weltkarte mit allen fünf Regionen (Frostkontinent mit Wappen, Wüstenkontinent im Südosten)
  new THREE.TextureLoader().load('assets/weltkarte.jpg', (tx) => {
    tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    ball.material.map = tx; ball.material.emissiveMap = tx; map.dispose();
  });
  const RING = new THREE.RingGeometry(0.82, 1, 40);
  const markers = LEVELS.map(l => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd870, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    const c = Math.cos(l.lat), n = V(Math.cos(l.lon) * c, Math.sin(l.lat), -Math.sin(l.lon) * c); m.position.copy(n).multiplyScalar(GRAD + 0.03); m.scale.setScalar(0.3); ball.add(m);
    m.userData.n = n; m.userData.rings = [0, 1].map(() => { const g = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0xffe890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
      g.position.copy(n).multiplyScalar(GRAD + 0.006); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.visible = false; ball.add(g); return g; });
    return m;
  });
  const globeGlow = new THREE.PointLight(0x9ad0ff, 5, 9, 1.2); globeGlow.position.set(0, GYC, 0); lichtgruppe.add(globeGlow);
  let schub = 0, selLevel = 0, spin = -2.08, spinTarget = null, selT = 9;
  const lastCam = V(2.2, 1.6, 3.0), aimV = V(), aimH = V(), aimK = V(), aimD = V(), aimQ = new THREE.Quaternion(), aimTQ = new THREE.Quaternion(), aimSQ = new THREE.Quaternion(), aimNQ = new THREE.Quaternion();
  const TILTQ = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.41), Y_AX = V(0, 1, 0);
  const aimAt = (l) => {
    // Blickrichtung vom Globus zum Spieler (steht er weit weg, gilt der Platz vor der Tafel)
    aimV.copy(lastCam).sub(V(0, GYC, 0)); if (aimV.length() > 7) aimV.set(2.2, 1.6 - GYC, 3.0); aimV.normalize();
    aimH.set(aimV.x, 0, aimV.z).normalize(); aimK.set(aimH.z, 0, -aimH.x);   // waagrechte Achse quer zur Blickrichtung
    const c = Math.cos(l.lat), p = V(Math.cos(l.lon) * c, Math.sin(l.lat), -Math.sin(l.lon) * c);
    let best = -9, bs = 0, bn = 0;
    for (let n = -0.8; n <= 0.801; n += 0.05) { aimNQ.setFromAxisAngle(aimK, n);
      for (let k = 0; k < 180; k++) { const sp = k * Math.PI / 90; aimSQ.setFromAxisAngle(Y_AX, sp); aimQ.copy(aimNQ).multiply(TILTQ).multiply(aimSQ);
        const sc = aimD.copy(p).applyQuaternion(aimQ).dot(aimV) - Math.abs(n) * 0.04; if (sc > best) { best = sc; bs = sp; bn = n; } } }
    spinTarget = spin + Math.atan2(Math.sin(bs - spin), Math.cos(bs - spin)); aimTQ.setFromAxisAngle(aimK, bn);
  };
  // ---- Der Globus lebt: ziehende Wolken, leuchtende Lufthülle, funkelnde Lichter der Städte, ein kleiner Mond,
  // dazu Luftschiffe und Drachen, die ihn umkreisen
  const globeT = { value: 0 };
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(GRAD * 1.018, 40, 24), hatHimmel(['dunst']) ? globusWolken(globeT) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: globeT },
    vertexShader: 'varying vec3 vO; varying vec3 vN; varying vec3 vV; void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t; varying vec3 vO; varying vec3 vN; varying vec3 vV; ${NOISE}
      void main(){ vec3 o = normalize(vO); float c = fbm(o * 3.2 + vec3(t * 0.02, 0.0, t * 0.013)) * 0.7 + fbm(o * 8.0 - vec3(0.0, t * 0.01, t * 0.02)) * 0.3; float a = smoothstep(0.5, 0.72, c) * (1.0 - smoothstep(0.75, 1.0, abs(o.y)) * 0.4);
        float l = 0.75 + 0.25 * max(0.0, dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.0, 0.99, 0.96) * l, a * 0.23); }` }));
  tilt.add(clouds);
  const air = new THREE.Mesh(new THREE.SphereGeometry(GRAD * 1.1, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { t: globeT },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(0.0, dot(normalize(vN), -normalize(vV))), 2.4); gl_FragColor = vec4(vec3(0.35, 0.65, 1.0) * f * (1.5 + 0.2 * sin(t * 1.3)), 1.0); }' }));
  tilt.add(air);
  { // Lichter auf der Oberfläche: funkeln jedes in eigenem Takt und drehen sich mit dem Globus
    const N = 90, pos = new Float32Array(N * 3), dat = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const u = r() * 1.7 - 0.85, a = r() * 6.283, c = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * c * (GRAD + 0.012), u * (GRAD + 0.012), Math.sin(a) * c * (GRAD + 0.012)], i * 3); dat.set([r() * 6.283, 0.8 + r() * 2.2], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: globeT },
      vertexShader: 'attribute vec2 dat; uniform float t; varying float vA; void main(){ vA = pow(0.5 + 0.5 * sin(t * dat.y + dat.x), 3.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (10.0 + 26.0 * vA) / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(p)); gl_FragColor = vec4(vec3(1.0, 0.86, 0.5) * a * a * (0.25 + vA), 1.0); }' }));
    m.frustumCulled = false; ball.add(m); }
  // kleiner Mond auf geneigter Bahn
  const gMoon = hat('Globusmond') ? new THREE.Group() : new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), new THREE.MeshLambertMaterial({ color: 0xd8d4c8, emissive: 0x3a3a44, flatShading: true })); if (hat('Globusmond')) { const m = gruppe('Globusmond'); m.scale.setScalar(0.11); gMoon.add(m); } tilt.add(gMoon);
  { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xcfe0ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 })); s.scale.setScalar(0.5); gMoon.add(s); }
  // Luftschiffe (Ballon, Gondel, Laterne) und Drachen (schlagende Flügel) auf eigenen Kreisbahnen
  const flyers = [];
  { const hull = new THREE.SphereGeometry(1, 10, 8), box = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI / 2);
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.06, 0.13, 0.01, -0.04], 3)); wing.computeVertexNormals();
    const cols = [0xc04030, 0x3a70c0, 0xd8a030];
    const mk = (kind, i) => { const g = new THREE.Group(), neu = hat('Luftschiff');
      if (neu) { const m = gruppe(kind === 'schiff' ? 'Luftschiff' : 'Globusdrache', { ton: kind === 'schiff' ? [0xe05848, 0x4a88e0, 0xf0b840][i % 3] : i % 2 ? 0x4ab070 : 0xc84a38, takt: i * 2.3 }); m.scale.setScalar(kind === 'schiff' ? 0.1 : 0.2); g.add(m); if (kind === 'schiff') { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd080, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); l.scale.setScalar(0.09); l.position.set(0, -0.0035, 0.0405); g.add(l); } }
      else if (kind === 'schiff') { const b = new THREE.Mesh(hull, new THREE.MeshLambertMaterial({ color: cols[i % 3], emissive: 0x201008 })); b.scale.set(0.035, 0.035, 0.075); b.position.y = 0.035; const k = new THREE.Mesh(box, darkWood); k.scale.set(0.02, 0.014, 0.045); k.position.y = -0.012; const f = new THREE.Mesh(box, gold); f.scale.set(0.004, 0.03, 0.02); f.position.set(0, 0.035, -0.075);
        const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd080, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); l.scale.setScalar(0.09); l.position.set(0, -0.012, 0.03); g.add(b, k, f, l); }
      else { const mat = new THREE.MeshLambertMaterial({ color: i % 2 ? 0x3a8a5a : 0xa03a2a, emissive: 0x180c08, side: THREE.DoubleSide }); const body = new THREE.Mesh(cone, mat); body.scale.set(0.014, 0.014, 0.1); const tail = new THREE.Mesh(cone, mat); tail.scale.set(0.007, 0.007, 0.08); tail.position.z = -0.08; tail.rotation.x = Math.PI;
        const wl = new THREE.Mesh(wing, mat), wr = new THREE.Mesh(wing, mat); wr.scale.x = -1; g.add(body, tail, wl, wr); g.userData.wings = [wl, wr]; }
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 2 - 1, r() * 6.283, r() * 2 - 1));
      flyers.push({ g, q, rad: GRAD + 0.24 + r() * 0.16, sp: (kind === 'schiff' ? 0.16 : 0.4) * (r() < 0.5 ? 1 : -1) * (0.8 + r() * 0.4), ph: r() * 6.283, bob: r() * 6.283 }); tilt.add(g); };
    for (let i = 0; i < 3; i++) mk('schiff', i); for (let i = 0; i < 2; i++) mk('drache', i); }
  const fP = V(), fF = V(), fU = V(), fR = V(), fM = new THREE.Matrix4();
  const animGlobe = (t) => {
    globeT.value = t; clouds.rotation.y = spin * 1.25 + t * 0.03; gMoon.position.set(Math.cos(t * 0.35) * 1.95, Math.sin(t * 0.35) * 0.5, Math.sin(t * 0.35) * 1.95); gMoon.rotation.y = t * 0.5;
    for (const f of flyers) { const a = f.ph + t * f.sp, rr = f.rad + Math.sin(t * 0.7 + f.bob) * 0.03, dir = Math.sign(f.sp);
      fP.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(f.q); fF.set(-Math.sin(a) * dir, 0, Math.cos(a) * dir).applyQuaternion(f.q); fU.copy(fP); fR.crossVectors(fU, fF).normalize();
      f.g.position.copy(fP).multiplyScalar(rr); f.g.quaternion.setFromRotationMatrix(fM.makeBasis(fR, fU, fF));
      const w = f.g.userData.wings; if (w) { const fl = Math.sin(t * 9 + f.bob) * 0.7; w[0].rotation.z = fl; w[1].rotation.z = -fl; } }
  };
  const strahl = new THREE.Ray(), kugel = new THREE.Sphere(V(0, GYC, 0), GRAD * 1.06), treffer = V(), mp = V();
  return {
    root: globe, licht: globeGlow, mitte: V(0, GYC, 0), radius: GRAD, get gewaehlt() { return selLevel; },
    setLevel(i) { if (i !== selLevel) selT = 0; selLevel = i; aimAt(LEVELS[i]); },
    // Welches Wappen liegt unter dem Zeiger? -1: keines, null: Globus gar nicht getroffen
    zeige(o, d) { strahl.set(o, d); if (!strahl.intersectSphere(kugel, treffer)) return null; let best = -1, bd = 0.42; markers.forEach((m, i) => { const w = m.getWorldPosition(mp).distanceTo(treffer); if (w < bd) { bd = w; best = i; } }); return { i: best, p: treffer }; },
    stups(v) { spinTarget = null; schub = v; },
    update(dt, t, camPos) {
      if (camPos && camPos.distanceTo(globe.position) < 7) lastCam.copy(camPos);
      if (Math.abs(schub) > 0.02) { spin += schub * dt; schub *= Math.exp(-dt * 0.9); if (Math.abs(schub) <= 0.02) aimAt(LEVELS[selLevel]); } else if (spinTarget != null) { let d = spinTarget - spin; d = Math.atan2(Math.sin(d), Math.cos(d)); spin += d * Math.min(1, dt * 2.2); } else spin += dt * 0.12;
      nod.quaternion.slerp(aimTQ, Math.min(1, dt * 2.0)); selT += dt; ball.rotation.y = spin; animGlobe(t);
      markers.forEach((m, i) => { const on = i === selLevel, pop = on ? Math.exp(-selT * 3.5) * Math.sin(selT * 11) * 0.35 : 0;
        m.material.color.set(on ? 0xffe890 : 0x8a7a5a); m.material.opacity = on ? 0.68 : 0.52; m.scale.setScalar(on ? 0.42 + Math.sin(t * 4) * 0.07 + pop : 0.22);
        m.userData.rings.forEach((g, k) => { g.visible = on; if (!on) return; const f = (t * 0.6 + k * 0.5) % 1; g.scale.setScalar(0.04 + f * 0.3); g.material.opacity = (1 - f) * 0.75 * Math.min(1, selT * 2); }); });
      if (globe.parent.visible) globeGlow.intensity = 5 + Math.sin(t * 1.3) * 0.8;
    },
  };
}
