// Türen des Schlosses: Flügel und Blätter schwingen auf, sobald jemand davorsteht (alle Spieler zählen), und fallen hinter dem Letzten wieder zu.
// Ablauf: Der Ringgriff hebt sich, die Runenscheibe dreht sich wie ein Schloss und leuchtet auf, Licht dringt durch den Spalt; dann schwingen die Flügel kurz nacheinander auf, laufen über das Ziel hinaus und
// pendeln ein, der Ring klopft nach. Beim Zufallen nehmen sie Fahrt auf, schlagen an, prallen ein wenig zurück, und die Scheibe verriegelt. Türkränze schwingen mit.
import * as THREE from 'three';
import { lib } from './assets.js';
import { raumstoff, belichte, istRaumstoff } from './schlossraum.js';
import { MO } from './mondschloss.js';

const VOR = 0.17, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); };   // VOR: Sekunden, in denen Griff und Scheibe sich vor dem Aufschwingen regen

// ---- Ringgriffe und Runenscheibe stecken im Netz des Blatts. Zusammenhängende Stücke suchen und nach Lage und Größe zuordnen: 1/2 Ring vorn/hinten, 3 Scheibe
const TEILUNG = new WeakMap();
function teilung(g) {
  if (TEILUNG.has(g)) return TEILUNG.get(g); const P = g.attributes.position, n = P.count, el = new Int32Array(n), I = g.index.array, ort_ = new Map(), wurzel = (i) => { while (el[i] !== i) i = el[i] = el[el[i]]; return i; };
  for (let i = 0; i < n; i++) { el[i] = i; const k = `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`; if (ort_.has(k)) el[i] = ort_.get(k); else ort_.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { const a = wurzel(I[i]); el[wurzel(I[i + 1])] = a; el[wurzel(I[i + 2])] = a; } const K = new Map(); for (let i = 0; i < n; i++) { const w = wurzel(i); let b = K.get(w); if (!b) K.set(w, b = new THREE.Box3()); b.expandByPoint(ort.fromBufferAttribute(P, i)); }
  const art = new Map(), ring = [null, null], mitte = new THREE.Box3(), d = new THREE.Vector3(), c = new THREE.Vector3(); for (const [w, b] of K) { b.getSize(d); b.getCenter(c); if (d.x > 0.09 && d.x < 0.16 && d.y > 0.09 && d.y < 0.16 && d.z < 0.045 && Math.abs(c.z) > 0.07 && c.y > 1.0 && c.y < 1.35) { const s = c.z > 0 ? 0 : 1; art.set(w, 1 + s); ring[s] = new THREE.Vector3(c.x, b.max.y - 0.008, c.z); } }
  for (const [w, b] of K) if (!art.has(w)) { b.getSize(d); b.getCenter(c); if (Math.abs(c.z) > 0.04 && b.min.y > 1.36 && b.max.y < 1.84 && d.x < 0.44 && d.y < 0.44 && Math.min(Math.abs(b.min.z), Math.abs(b.max.z)) > 0.015 && Math.abs(c.z) + d.z / 2 < 0.09) { if (d.x > 0.28 && Math.abs(d.x - d.y) < 0.03) { art.set(w, 3); mitte.union(b); } } }
  if (!mitte.isEmpty()) { const m = mitte.getCenter(new THREE.Vector3()); for (const [w, b] of K) if (!art.has(w)) { b.getSize(d); b.getCenter(c); if (d.x < 0.05 && d.y < 0.05 && Math.abs(c.z) > 0.04 && Math.hypot(c.x - m.x, c.y - m.y) < 0.215) art.set(w, 3); } mitte.m = m; }
  const v = new Uint8Array(n); for (let i = 0; i < n; i++) v[i] = art.get(wurzel(i)) || 0; const r = { v, ring, scheibe: mitte.m || null, hat: art.size > 0 }; TEILUNG.set(g, r); return r;
}

const auge = new THREE.Vector3(), ort = new THREE.Vector3();
// Fernstufen: alle Listen hintereinander in einem Index, vor dem Zeichnen wird je nach Abstand der passende Abschnitt gewählt

function mitStufen(m, fern) {
  const g = m.geometry; if (!fern?.length || !g.index) return; const L = [g.index.array, ...fern.filter(l => l?.length)], von = []; let n = 0; for (const l of L) { von.push([n, l.length]); n += l.length; }
  const I = new Uint16Array(n); L.forEach((l, i) => I.set(l, von[i][0])); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(...von[0]); const D = MO.leicht ? [6, 10] : [9, 15];
  m.onBeforeRender = (r, s, cam) => { const d = auge.setFromMatrixPosition(cam.matrixWorld).distanceTo(ort.setFromMatrixPosition(m.matrixWorld)), k = Math.min(von.length - 1, d > D[1] ? 2 : d > D[0] ? 1 : 0); g.setDrawRange(...von[k]); };
}

// ---- Licht: Runenkreis über der Scheibe (beide Seiten) und Schein im Spalt
const LICHT = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide };
const KREIS = (U) => new THREE.ShaderMaterial({ ...LICHT, name: 'Tuerrune', uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * 0.34, position.z, 1.0); }',
  fragmentShader: `uniform float uA, uK, uW, uT; uniform vec3 uF; varying vec2 vU;
float band(float d, float b) { return exp(-d * d / (b * b)); }
void main() { float r = length(vU), a = atan(vU.y, vU.x), bogen = smoothstep(uK * 6.6, uK * 6.6 - 0.35, mod(a + 1.5708, 6.2832)), z = band(r - 0.500, 0.018) * bogen + band(r - 0.640, 0.012) * bogen * 0.8;
  float st = band(r - 0.570, 0.040) * smoothstep(0.25, 0.45, abs(fract((a + uW) * 1.9099) - 0.5) * 2.0) * step(0.4, fract(sin(floor((a + uW) * 1.9099) * 12.9) * 43.7)) * bogen; vec2 p = vU; float dr = 9.0; for (int i = 0; i < 3; i++) { float w = float(i) * 2.0944 - uW * 1.5; vec2 n = vec2(cos(w), sin(w)); dr = min(dr, abs(dot(p, n) - 0.20) + max(0.0, r - 0.40) * 4.0); }
  float welle = band(r - (0.45 + 0.75 * uK * uK), 0.05) * uK * (1.0 - uK) * 2.6, strahl = pow(0.5 + 0.5 * cos(a * 9.0 + uW * 2.0 + sin(uT * 2.0)), 6.0) * smoothstep(1.0, 0.45, r) * smoothstep(0.40, 0.55, r) * 0.30, hof = exp(-r * r * 5.0) * 0.28;
  gl_FragColor = vec4(mix(uF, vec3(1.0), 0.30 * (z + band(dr, 0.016))) * (z + st * 0.8 + band(dr, 0.016) * 0.9 * step(0.2, uK) + welle + strahl * uK + hof) * uA, 1.0); }` });
const SPALT = (U) => new THREE.ShaderMaterial({ ...LICHT, name: 'Tuerspalt', uniforms: U, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uS, uB, uT; uniform vec3 uF; varying vec2 vU; void main() { float x = abs(vU.x - 0.5) * 2.0, y = vU.y, kern = exp(-x * x * 900.0 / (1.0 + uB * 90.0)), hof = exp(-x * 5.0) * 0.30, st = 0.65 + 0.35 * sin(y * 31.0 + uT * 2.1 + 3.0 * sin(y * 11.0 - uT)); gl_FragColor = vec4(mix(uF, vec3(1.0, 0.96, 0.88), 0.45 * kern) * (kern + hof * st) * smoothstep(0.0, 0.10, y) * smoothstep(1.0, 0.80, y) * smoothstep(1.0, 0.6, x) * uS, 1.0); }' });

export function macheTueren(liste, lichtFuer, group) {
  const kreisNetz = new THREE.BufferGeometry(); kreisNetz.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0.076, 1, -1, 0.076, 1, 1, 0.076, -1, 1, 0.076, -1, -1, -0.076, 1, -1, -0.076, 1, 1, -0.076, -1, 1, -0.076], 3)); kreisNetz.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  const T = liste.map((d) => {
    const root = new THREE.Group(); root.position.set(d.x, d.y, d.z); root.rotation.y = d.ry; root.name = 'tuer_' + d.id; group.add(root); const zwei = d.art === 'Fluegel', hoehe = zwei ? 2.7 : 2.2, farbe = new THREE.Color(d.farbe || 0x8ad0ff), U = { uA: { value: 0 }, uK: { value: 0 }, uW: { value: 0 }, uT: { value: 0 }, uF: { value: farbe }, uS: { value: 0 }, uB: { value: 0 } };
    const e = lib['SB_' + d.art], fluegel = [], kreis = KREIS(U);
    for (const s of zwei ? [-1, 1] : [-1]) {
      const g = new THREE.Group(); g.position.x = s * d.halb * (d.art === 'Blatt' ? 0.992 : 0.995); if (s > 0) g.scale.x = -1; root.add(g); g.updateWorldMatrix(true, false); const f = { g, s, a: 0, v: 0, warte: s > 0 ? 0.075 : 0, netze: [], ringe: [], scheibe: null, r: [{ a: 0, v: 0 }, { a: 0, v: 0 }], kranz: { a: 0, v: 0 }, teil: false }, S = {};
      for (const p of e?.parts || []) {
        const geo = p.geo.clone(), mat = raumstoff(p.mat); if (istRaumstoff(mat)) { const [lampen, raum] = lichtFuer(d); belichte(geo, lampen, raum, null, g.matrixWorld); } geo.userData = {}; const m = new THREE.Mesh(geo, mat), tl = p.geo.index ? teilung(p.geo) : null; mitStufen(m, p.geo.userData.fern); g.add(m);
        // bewegliche Teile: gleiche Ecken, eigene Dreieckslisten. In Ruhe zeichnet das Blatt alles in einem Stück
        if (tl?.hat) { const I = p.geo.index.array, L = [[], [], [], []]; for (let i = 0; i < I.length; i += 3) { const k = tl.v[I[i]]; L[k === tl.v[I[i + 1]] && k === tl.v[I[i + 2]] ? k : 0].push(I[i], I[i + 1], I[i + 2]); }
          const netz = (l) => { const n = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) n.setAttribute(k, a); n.setIndex(l); n.boundingSphere = geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere); return new THREE.Mesh(n, mat); }, rest = netz(L[0]); rest.visible = false; g.add(rest); f.netze.push([m, rest]);
          const teil = (k, o) => { if (!L[k].length || !o) return null; const q = S[k] ||= (() => { const z = new THREE.Group(); z.position.copy(o); z.visible = false; g.add(z); return z; })(), n = netz(L[k]); n.position.copy(o).negate(); q.add(n); return q; }; for (const k of [0, 1]) if (tl.ring[k]) { const q = teil(1 + k, tl.ring[k]); if (q) f.ringe[k] = q; } if (tl.scheibe) f.scheibe = teil(3, tl.scheibe) || f.scheibe; f.mitte ||= tl.scheibe; }
      }
      f.licht = new THREE.Mesh(kreisNetz, kreis); f.licht.position.set(f.mitte?.x ?? (zwei ? 0.47 : 0.595), f.mitte?.y ?? 1.6, 0); f.licht.visible = false; f.licht.renderOrder = 3; f.licht.raycast = () => {}; g.add(f.licht); fluegel.push(f);
    }
    const spalt = new THREE.Mesh(new THREE.PlaneGeometry(1.5, hoehe).translate(0, hoehe / 2 + 0.03, 0), SPALT(U)); spalt.position.x = zwei ? 0 : d.halb * 0.96; spalt.visible = false; spalt.renderOrder = 3; spalt.raycast = () => {}; root.add(spalt);
    return { ...d, root, fluegel, U, spalt, weit: zwei ? 1.62 : 1.92, offen: 0, t: 0, ziel: 0, glanz: 0, halt: 0, riegel: false, uhr: 9, schloss: 0, wach: false, laut: true, zeit: Math.random() * 20 };
  });
  const lok = new THREE.Vector3();
  return {
    liste: T,
    // Tür von Hand anstoßen (Zeiger und Abzug): bleibt ein paar Sekunden offen, auch wenn niemand davorsteht
    stosse(id) { const t = T.find(q => q.id === id); if (t) t.halt = 6; return t; },
    setze(id, k) { const t = T.find(q => q.id === id); if (t) { t.ziel = k; t.t = t.offen = k; t.schloss = k; t.uhr = 9; for (const f of t.fluegel) { f.a = k * t.weit; f.v = 0; } this.lege(t); } },
    lege(t) { for (const f of t.fluegel) { f.g.rotation.y = -f.s * f.a; if (f.scheibe) f.scheibe.rotation.z = t.scheibenW || 0; f.ringe.forEach((q, k) => { q.rotation.x = (k ? 1 : -1) * f.r[k].a; }); } },
    // Beginnt oder endet eine Bewegung: bewegliche Teile einzeln zeigen oder wieder das ganze Blatt in einem Stück
    wecke(t, an) { if (t.wach === an) return; t.wach = an; for (const f of t.fluegel) { for (const [ganz, rest] of f.netze) { ganz.visible = !an; rest.visible = an; } for (const q of [...f.ringe, f.scheibe]) if (q) q.visible = an; } },
    // leute: Fußpunkte aller Spieler [{ x, y, z }]
    update(dt, leute, ton) {
      dt = Math.min(dt, 0.05); const h = dt / 3;
      for (const t of T) {
        let nah = 1e9; for (const p of leute) { if (Math.abs(p.y - t.y) > 2.2) continue; lok.set(p.x - t.x, 0, p.z - t.z); const c = Math.cos(t.ry), s = Math.sin(t.ry), u = c * lok.x - s * lok.z, v = s * lok.x + c * lok.z, z = v < -t.tief ? v + t.tief : v > 0 ? v : 0; nah = Math.min(nah, Math.hypot(Math.max(0, Math.abs(u) - 0.5) * 1.15, z)); }
        t.halt = Math.max(0, t.halt - dt); t.zeit += dt; const war = t.ziel; t.ziel = nah < (war ? 2.7 : 1.95) || t.halt > 0 ? 1 : 0; if (t.ziel !== war) { t.uhr = 0; t.laut = false; if (t.ziel) ton?.('tuerAuf', t); } t.uhr += dt;
        const g = t.ziel && t.uhr < 0.9 ? 1 : nah < 3.4 ? 0.34 + 0.08 * Math.sin(t.zeit * 2.2) : 0; t.glanz += (g - t.glanz) * Math.min(1, dt * (g > t.glanz ? 14 : 3.2)); const U = t.U, zu = t.fluegel.every(f => f.a === 0 && f.v === 0), ruht = zu && !t.ziel && t.schloss <= 0.001 && t.fluegel.every(f => f.r.every(r => r.a === 0 && r.v === 0));
        U.uT.value = t.zeit; U.uA.value = t.glanz * 0.95; for (const f of t.fluegel) f.licht.visible = t.glanz > 0.01; if (ruht && !t.wach) { t.t = t.offen = 0; U.uK.value = 0.30 * klemm(t.glanz / 0.34); U.uW.value = t.zeit * 0.25; t.spalt.visible = false; continue; }
        this.wecke(t, true); t.schloss += ((t.ziel ? 1 : zu ? 0 : 0.6) - t.schloss) * Math.min(1, dt * (t.ziel ? 13 : 9)); if (!t.ziel && t.schloss < 0.004) t.schloss = 0; const k = t.schloss; t.scheibenW = -2.0944 * (k + 0.10 * Math.sin(k * Math.PI)); U.uK.value = t.ziel ? klemm(t.uhr / 0.42) : 0.30 * klemm(t.glanz / 0.34); U.uW.value = t.zeit * 0.25 + k * 2.0944;
        let am = 0; for (const f of t.fluegel) {
          const a0 = f.a, los = t.ziel && t.uhr > VOR + f.warte, fall = !t.ziel && t.uhr > f.warte; let acc = 0;
          for (let n = 0; n < 3; n++) { const v0 = f.v; if (los) { if (f.a === 0 && f.v === 0) f.v = 0.9; f.v += ((t.weit - f.a) * 27 - f.v * 6.6) * h; } else if (fall && (f.a > 0 || f.v !== 0)) f.v += (-Math.min(f.a, 1.1) * 15 - f.v * (f.a > 0.5 ? 2.4 : 3.6) - 0.7) * h; f.a += f.v * h;
            if (f.a <= 0 && f.v < 0) { const w = -f.v; f.a = 0; f.v = !t.ziel && w > 0.5 ? w * 0.17 : 0; for (const r of f.r) r.v += w * 5.5; f.kranz.v += w * 3; } acc += f.v - v0; }
          if (t.ziel && !los && t.uhr > 0.09) f.a = Math.max(f.a, 0.006 * Math.sin((t.uhr - 0.09) * 60) * (1 - f.warte));   // das Schloss gibt nach: ein kleiner Ruck
          am = Math.max(am, f.a); const zug = klemm(acc / Math.max(dt, 0.004), -60, 60);
          // Ringgriffe: beim Öffnen angehoben, danach Pendel, die am Beschlag aufschlagen
          f.r.forEach((r, k2) => { const heben = t.ziel && t.uhr < VOR + 0.05 && a0 < 0.05; for (let n = 0; n < 3; n++) { r.v += (heben ? (1.15 - r.a) * 420 - r.v * 30 : -95 * Math.sin(r.a) - r.v * 1.6 + (k2 ? -1 : 1) * zug * 1.3 - 4) * h; r.a += r.v * h; if (r.a <= 0) { r.a = 0; r.v = r.v < -1.2 ? -r.v * 0.36 : 0; } if (r.a > 1.5) { r.a = 1.5; r.v *= -0.3; } } });
          const K = f.kranz; K.v += (-60 * K.a - K.v * 3.2 + zug * 0.35) * dt; K.a = Math.max(-0.02, K.a + K.v * dt); for (const o of f.g.children) if (o.userData.haengt) o.rotation.x = -K.a;
        }
        t.t = t.offen = am <= 0.0065 ? 0 : klemm(am / t.weit, 0.006, 1); this.lege(t); if (!t.ziel && !t.laut && t.uhr > 0.12 && am > 0.05) { t.laut = true; ton?.('tuerZu', t); }
        const sp = t.ziel ? sm(0.05, 0.20, t.uhr) * (1 - sm(0.06, 0.50, am)) : sm(0.55, 0.06, am) * klemm(am * 14) * 0.6; U.uS.value = sp; U.uB.value = am; t.spalt.visible = sp > 0.01; if (zu && !t.ziel && ruht) this.wecke(t, false);
      }
    },
  };
}
