// Das große Teleskop der Sternwarte: Abzug drücken, dann folgt das Rohr der Hand (oder der Maus) und eine runde Linse zeigt den vergrößerten Himmel.
// Zwölf Himmelswunder lassen sich finden; jedes kommt mit seiner Geschichte ins Sternenbuch (profile.sterne). Alles wird auf der Linse selbst gerechnet, ohne zweites Bild der Welt.
import * as THREE from 'three';
import { bild } from './himmel.js';
import { NOISE } from './hubsky.js';

const G = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), klemm = THREE.MathUtils.clamp;
// Kennung, Name, Geschichte, Himmelsrichtung (Grad, 0 = geradeaus), Höhe, Halbmesser in Grad, Art, Farbe
export const WUNDER = [
  ['mond', 'Silan, der alte Mond', 'In seinen Kratern sollen die ersten Runen geschlagen worden sein.', -14, 34, 1.9, 0, 0xfff2d8],
  ['ringe', 'Orbanor mit den Ringen', 'Seine Ringe sind Splitter eines zerbrochenen Schildzaubers.', 38, 41, 1.5, 1, 0xffd9a0],
  ['amethyst', 'Der Amethystriese', 'Stürme aus lila Wolken, jeder so groß wie das ganze Schloss.', -58, 27, 1.35, 2, 0xc8a0ff],
  ['glut', 'Kharos, die Glutwelt', 'Von dort, sagt man, kam Azgoroth in den Höllenschlund.', 82, 24, 1.1, 5, 0xff7038],
  ['meer', 'Thalassa', 'Eine Welt aus Meer und Inseln. Vielleicht schaut dort jemand zurück.', -96, 46, 1.15, 4, 0x80c8ff],
  ['staub', 'Der Rostige Wanderer', 'Sein Staub färbt alle hundert Jahre den Mond rot.', 12, 58, 0.9, 3, 0xff9a68],
  ['galaxie', 'Der Große Strudel', 'Hundert Milliarden Sonnen, die sich seit Anbeginn umeinander drehen.', -34, 61, 2.6, 6, 0xb8c8ff],
  ['nebel', 'Der Drachennebel', 'Aus seinem Leuchten formte die erste Magierin das Element Feuer.', 60, 63, 3.4, 7, 0xff6a9a],
  ['komet', 'Der Botenstern', 'Er kommt nur, wenn im Schloss jemand Neues eingezogen ist.', -128, 30, 2.2, 8, 0x9ae8ff],
  ['zwilling', 'Die Zwillingssonnen', 'Asra und Isra tanzen umeinander, einmal in einer Nacht.', 112, 52, 0.8, 9, 0xffe0a0],
  ['waechter', 'Sternbild „Der Runenwächter“', 'Er hält den Stab erhoben, solange einer von uns Wache steht.', 150, 40, 4.6, 10, 0x9ac8ff],
  ['drache', 'Sternbild „Der Schlafende Drache“', 'Wer ihn dreimal findet, dem bringt er Glück im Kampf.', -165, 56, 4.8, 11, 0xffb080],
];
const LINIEN = {   // Sternbilder: Punkte (−1…1) und Verbindungen
  10: [[[0, 0.78], [0, 0.38], [-0.36, 0.30], [0.36, 0.34], [-0.52, -0.08], [0.62, 0.66], [0.70, -0.52], [-0.26, -0.72], [0.24, -0.74], [0.58, 0.98]], [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [5, 9], [5, 6], [1, 7], [1, 8], [7, 8]]],
  11: [[[-0.92, 0.10], [-0.66, 0.28], [-0.40, 0.10], [-0.10, 0.22], [0.20, 0.04], [0.46, -0.20], [0.74, -0.10], [0.92, 0.16], [-0.12, 0.74], [0.28, 0.62], [-0.30, -0.34], [0.12, -0.42]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [3, 8], [8, 9], [9, 4], [2, 10], [4, 11]]],
};
const strecken = (k) => { const [P, L] = LINIEN[k]; return Array.from({ length: 12 }, (_, i) => { const q = L[i]; return q ? new THREE.Vector4(...P[q[0]], ...P[q[1]]) : new THREE.Vector4(9, 9, 9, 9); }); };

export function macheTeleskop({ g, m, lib, leicht, ton = () => {}, gefunden = () => {}, bekannt = () => [] }) {
  // Rohr auf der Gabel: Drehpunkt im Raum, vorn das Objektiv
  const rohr = new THREE.Group(); rohr.name = 'teleskop'; rohr.applyMatrix4(m); rohr.rotation.order = 'YXZ'; g.add(rohr); for (const p of lib.SM_TeleskopRohr?.parts || []) { const q = new THREE.Mesh(p.geo, p.mat); rohr.add(q); }
  const L = WUNDER.map(w => { const a = w[3] * G, h = w[4] * G; return { id: w[0], name: w[1], text: w[2], az: a, el: h, r: w[5] * G, art: w[6], farbe: new THREE.Color(w[7]) }; });
  const u = { t: { value: 0 }, auf: { value: 0 }, feld: { value: 9 * G }, ziel: { value: V(0, 0, 1) }, rechts: { value: V(1, 0, 0) }, oben: { value: V(0, 1, 0) }, wo: { value: V() }, gross: { value: 0.05 }, art: { value: -1 }, farbe: { value: new THREE.Color() }, neu: { value: new THREE.Vector3(0, 0, 0) }, treffer: { value: 0 }, planeten: { value: bild('planeten') }, ringe: { value: bild('ringe') }, mond: { value: bild('mond') }, dunst: { value: bild('dunst') }, linien: { value: strecken(10) } };
  const stoff = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, uniforms: u, defines: leicht ? { LEICHT: 1 } : {}, vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, auf, feld, gross, treffer; uniform int art; uniform vec3 ziel, rechts, oben, wo, farbe, neu; uniform sampler2D planeten, ringe, mond, dunst; uniform vec4 linien[12]; varying vec2 vU; ${NOISE}
      float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      vec3 sterne(vec3 d, float dicht, float mass, float hell){ vec3 a = abs(d); vec2 q; float s; if (a.y > a.x && a.y > a.z) { q = d.xz / a.y; s = d.y > 0.0 ? 1.0 : 2.0; } else if (a.x > a.z) { q = d.zy / a.x; s = d.x > 0.0 ? 3.0 : 4.0; } else { q = d.xy / a.z; s = d.z > 0.0 ? 5.0 : 6.0; } q *= dicht; vec2 z = floor(q), f = fract(q) - 0.5; float h = hs(z + s * 17.0); vec2 o = vec2(hs(z + 3.7 + s), hs(z + 9.1 + s)) - 0.5; float r = length(f - o * 0.7); float w = 0.5 + 0.5 * sin(t * (0.6 + h * 2.0) + h * 40.0); float k = step(0.35, h) * hell * pow(h, 7.0) * exp(-r * r * mass) * (0.75 + 0.35 * w); vec3 c = mix(vec3(0.65, 0.78, 1.0), vec3(1.0, 0.80, 0.55), hs(z + 5.5)); return c * k; }
      vec3 feldbild(vec2 o, vec3 n, float w){ float la = asin(clamp(n.y, -1.0, 1.0)), lo = atan(n.x, n.z) + w; vec2 q = vec2(lo / 6.2831853, 0.5 - la / 3.14159265); q.x = fract(q.x) * 0.996 + 0.002; q.y = clamp(q.y, 0.004, 0.996); return textureLod(planeten, o + q * vec2(0.5, 0.33333), 0.0).rgb; }
      void main(){ float r = length(vU); float a = atan(vU.y, vU.x); if (r > 1.0) discard; vec3 c = vec3(0.0); float glas = 0.86;
        if (r < glas + 0.01) { vec2 p = vU / glas; float rr = dot(p, p); p *= 1.0 + 0.10 * rr; float tf = tan(feld * auf); vec3 d = normalize(ziel + (rechts * p.x + oben * p.y) * tf);
          float hoehe = clamp(d.y, 0.0, 1.0); c = mix(vec3(0.030, 0.026, 0.075), vec3(0.010, 0.016, 0.048), hoehe); vec3 achse = normalize(vec3(0.55, 0.35, 0.76)); float band = smoothstep(0.62, 1.0, 1.0 - abs(dot(d, achse)));
          #ifdef LEICHT
          float n1 = fbm(d * 7.0 + 3.0), n2 = n1;
          #else
          float n1 = fbm(d * 7.0 + 3.0), n2 = fbm(d * 26.0 + n1 * 2.0);
          #endif
          c += (vec3(0.10, 0.12, 0.22) + vec3(0.12, 0.05, 0.12) * n1) * band * (0.35 + n2) * 0.7 + vec3(0.035, 0.02, 0.06) * n1 * n2; c += sterne(d, 26.0, 900.0, 5.0) + sterne(d, 75.0, 260.0, 3.0) + sterne(d.zxy, 190.0, 110.0, 1.5 + band * 2.0);
          // das nächste Himmelswunder: Lage auf seiner Scheibe (−1…1)
          if (art >= 0) { vec3 ex = normalize(cross(vec3(0.0, 1.0, 0.0), wo)), ey = cross(wo, ex); vec2 q = vec2(-dot(d, ex), dot(d, ey)) / tan(gross); float l = length(q), nah = dot(d, wo) > 0.0 ? 1.0 : 0.0; vec3 so = normalize(vec3(-0.62, 0.42, 0.66));
            if (nah > 0.5) {
              if (art < 6) { float ring = art == 1 ? 1.0 : 0.0, kante = fwidth(l) * 1.2; if (l < 1.0) { vec3 n = vec3(q, sqrt(1.0 - l * l)); vec3 k; if (art == 0) { vec2 z = vec2(atan(n.x, n.z) / 6.2831853 + 0.32, 0.5 - asin(n.y) / 3.14159); vec3 b = textureLod(mond, z, 0.0).rgb, e = normalize(vec3(-n.z, 0.0001, n.x)), o = cross(e, n), mm = normalize(n + e * (0.5 - b.g) * 2.6 - o * (0.5 - b.b) * 2.6); float s = smoothstep(-0.02, 0.85, dot(mm, so)); k = farbe * (0.34 + 0.8 * b.r) * (0.10 + 1.0 * s) * smoothstep(-0.12, 0.10, dot(n, so)); }
                  else { vec2 o = art == 1 ? vec2(0.0) : art == 2 ? vec2(0.5, 0.0) : art == 3 ? vec2(0.0, 0.3333) : art == 4 ? vec2(0.5, 0.3333) : vec2(0.0, 0.6667); float nei = 0.35; vec3 m = vec3(n.x * cos(nei) + n.y * sin(nei), -n.x * sin(nei) + n.y * cos(nei), n.z); k = feldbild(o, m, t * 0.02); float s = smoothstep(-0.12, 0.45, dot(n, so)); if (art == 5) k = k * (0.10 + s) + vec3(1.4, 0.6, 0.2) * k * smoothstep(0.2, 0.7, k.r - k.b) * 1.2; else k *= 0.03 + 1.15 * s; k += farbe * pow(1.0 - n.z, 3.0) * 0.55 * smoothstep(-0.3, 0.6, dot(n, so)); }
                  c = mix(c, k, smoothstep(1.0, 1.0 - kante, l)); } else c += farbe * 0.16 * exp(-(l - 1.0) * 5.0);
                if (ring > 0.5) { float ne = 0.35; vec2 z = vec2(q.x * cos(ne) + q.y * sin(ne), (-q.x * sin(ne) + q.y * cos(ne)) / 0.30); float x = (length(z) - 1.35) / 0.95; bool vorn = z.y < 0.0; if (x > 0.0 && x < 1.0 && (vorn || l > 1.0)) { vec3 f = textureLod(ringe, vec2(x, 0.25), 0.0).rgb; float dd = textureLod(ringe, vec2(x, 0.75), 0.0).r; c = mix(c, f * 0.95, dd * 0.92); } } }
              else if (art == 6) { float w = atan(q.y / 0.52, q.x), e = length(vec2(q.x, q.y / 0.52)); float arm = pow(0.5 + 0.5 * cos(2.0 * (w - log(e + 0.05) * 3.1) + t * 0.02), 2.2); float k = exp(-e * 3.0) * (0.35 + 1.5 * arm) * (0.55 + fbm(vec3(q * 6.0, 1.0)) * 0.9), kern = exp(-e * e * 38.0); c += mix(vec3(0.42, 0.58, 1.0), vec3(1.0, 0.86, 0.62), exp(-e * 3.4)) * k * 1.7 + vec3(1.0, 0.90, 0.70) * kern * 1.3 + vec3(1.0, 0.35, 0.55) * arm * exp(-e * 3.5) * pow(fbm(vec3(q * 14.0, 4.0)), 4.0) * 4.0; }
              else if (art == 7) { float f = fbm(vec3(q * 2.2, t * 0.02)), f2 = fbm(vec3(q * 4.5 + f * 2.4, 3.0)), m = smoothstep(1.05, 0.1, l + (f - 0.5) * 1.1); c += (vec3(1.0, 0.24, 0.42) * f2 * f2 * 2.0 + vec3(0.24, 0.42, 1.0) * f * f * 1.3 + vec3(1.0, 0.72, 0.35) * pow(f2, 6.0) * 6.0) * m * 1.25; c *= 1.0 - 0.6 * smoothstep(0.52, 0.66, fbm(vec3(q * 3.2 + 7.0, 1.0))) * m; }
              else if (art == 8) { vec2 k = q - vec2(0.45, -0.32); float w = 0.62; vec2 s = vec2(-k.x * cos(w) + k.y * sin(w), k.x * sin(w) + k.y * cos(w)); float schweif = s.x > 0.0 ? exp(-s.x * 1.7) * exp(-pow(abs(s.y) / (0.045 + s.x * 0.16), 2.0)) * (0.65 + 0.6 * fbm(vec3(s.x * 6.0 - t * 0.5, s.y * 16.0, 1.0))) : 0.0; float ion = s.x > 0.0 ? exp(-s.x * 1.2) * exp(-pow((s.y - s.x * 0.10) / (0.02 + s.x * 0.04), 2.0)) : 0.0; c += vec3(0.62, 0.90, 1.0) * schweif * 1.1 + vec3(0.32, 0.55, 1.0) * ion * 0.9 + vec3(0.9, 1.0, 1.0) * exp(-dot(k, k) * 260.0) * 2.4 + vec3(0.4, 0.8, 1.0) * exp(-dot(k, k) * 22.0) * 0.6; }
              else if (art == 9) { float w = t * 0.35; vec2 o = vec2(cos(w) * 0.55, sin(w) * 0.22), z1 = q - o, z2 = q + o * 1.15; c += vec3(1.0, 0.82, 0.45) * (exp(-dot(z1, z1) * 26.0) * 2.6 + 0.05 / (0.05 + dot(z1, z1) * 6.0)) + vec3(0.55, 0.75, 1.0) * (exp(-dot(z2, z2) * 44.0) * 2.8 + 0.035 / (0.05 + dot(z2, z2) * 8.0)); c += vec3(1.0, 0.7, 0.4) * exp(-abs(length(vec2(q.x, q.y / 0.4)) - 0.56) * 26.0) * 0.12; }
              else { float li = 0.0, st = 0.0; for (int i = 0; i < 12; i++) { vec4 s = linien[i]; if (s.x > 5.0) continue; vec2 pa = q - s.xy, ba = s.zw - s.xy; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); li += exp(-pow(length(pa - ba * h) * 62.0, 2.0)) * (0.55 + 0.45 * sin(t * 1.4 - h * 5.0 + float(i))); st = max(st, exp(-dot(pa, pa) * 1500.0)); st = max(st, exp(-dot(q - s.zw, q - s.zw) * 1500.0)); } float an = 0.25 + 0.75 * treffer; c += farbe * li * 0.55 * an + vec3(1.0, 0.96, 0.88) * st * 1.9 + farbe * exp(-l * l * 2.2) * 0.05 * an; }
            } }
          c *= 1.0 - 0.55 * rr * rr; c += vec3(0.5, 0.7, 1.0) * 0.05 * smoothstep(0.75, 1.0, r / glas); float kr = abs(r / glas - 0.30); c += vec3(0.6, 0.85, 1.0) * smoothstep(0.004, 0.0, kr) * (0.10 + treffer * 0.5) * step(0.4, fract(a * 1.9099 + t * 0.05)); c += vec3(0.6, 0.85, 1.0) * 0.10 * (smoothstep(0.0022, 0.0, abs(vU.x)) * step(0.26, r) + smoothstep(0.0022, 0.0, abs(vU.y)) * step(0.26, r)) * step(r, 0.34);
          // Lichtpunkt am Rand: dorthin geht es zum nächsten unentdeckten Wunder
          if (neu.z > 0.5) { vec2 z = neu.xy * 0.80; float q = length(vU - z); c += vec3(1.0, 0.82, 0.35) * (exp(-q * q * 900.0) * 1.4 + exp(-q * q * 90.0) * 0.35) * (0.65 + 0.35 * sin(t * 4.0)); } }
        // Fassung aus Messing mit Gradteilung
        float f = smoothstep(glas, glas + 0.012, r); vec3 ms = vec3(0.62, 0.41, 0.15) * (0.45 + 0.75 * pow(0.5 + 0.5 * sin(a * 2.0 + 0.9), 2.0) + 0.5 * pow(max(0.0, sin(a * 3.0 - 1.0)), 9.0)); float pr = (r - glas) / (1.0 - glas); ms *= 0.55 + 0.9 * smoothstep(0.0, 0.25, pr) * smoothstep(1.0, 0.7, pr); ms *= 1.0 - 0.7 * step(0.93, fract(a * 11.459)) * smoothstep(0.2, 0.3, pr) * smoothstep(0.65, 0.55, pr); c = mix(c, ms, f);
        gl_FragColor = vec4(c, smoothstep(1.0, 0.985, r));
      }` });
  const linse = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), stoff); linse.frustumCulled = false; linse.renderOrder = 2250; linse.visible = false; linse.raycast = () => {}; g.add(linse);
  const tex = new THREE.CanvasTexture(document.createElement('canvas')); tex.colorSpace = THREE.SRGBColorSpace; const schild = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); schild.renderOrder = 2251; schild.frustumCulled = false; schild.raycast = () => {}; linse.add(schild);
  let titel = ''; const schreib = (a, b, farbe = '#ffe2a0') => { const k = a + b; if (k === titel) return; titel = k; const c = tex.image; c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.lineJoin = 'round'; let y = 62; for (const [s, px, f, w] of [[a, 52, farbe, 700], [b, 36, '#e4edf5', 500]]) { let z = [s]; x.font = `${w} ${px}px "Alegreya Sans", system-ui, sans-serif`; const br = x.measureText(s).width; if (br > 980) { if (w === 700) x.font = `${w} ${Math.floor(px * 980 / br)}px "Alegreya Sans", system-ui, sans-serif`; else { const W = s.split(' '), h = Math.ceil(W.length / 2); z = [W.slice(0, h).join(' '), W.slice(h).join(' ')]; } } for (const q of z) { x.strokeStyle = 'rgba(6,5,16,0.9)'; x.lineWidth = 9; x.strokeText(q, 512, y); x.fillStyle = f; x.fillText(q, 512, y); y += px * 1.14; } y += 6; } tex.needsUpdate = true; };
  const S = { offen: false, az: 0, el: 24 * G, saz: 0, sel: 24 * G, k: 0, zoom: 0, start: null, halt: 0, zuletzt: null }, D = V(), Q = new THREE.Quaternion(), RI = V(), OB = V(), A = V(), pol = (az, el, o) => o.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));   // im Maß des Raums: geradeaus ist −z
  const winkelVon = (d) => [Math.atan2(-d.x, -d.z), Math.asin(klemm(d.y, -1, 1))], kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w)), ORTE = L.map(w => pol(-w.az, w.el, V()));
  return {
    root: rohr, linse, S, wunder: L, get offen() { return S.offen; },
    // Auge ans Okular (oder näher heran, oder wieder weg)
    drueck() { if (!S.offen) { S.offen = true; S.zoom = 0; S.start = null; S.halt = 0; ton('buchauf'); } else { S.zoom = 1 - S.zoom; ton('draw'); } }, zu() { if (S.offen) { S.offen = false; ton('buchzu'); } },
    // richtung: Blick der Hand (VR) oder der Kamera, kamera: Betrachter, ry: Drehung des Raums
    update(dt, t, { kamera, richtung, vr, ry, nah }) {
      if (S.offen && !nah) this.zu(); S.k = klemm(S.k + (S.offen ? dt : -dt) * 3.2, 0, 1);
      if (S.offen && richtung) { A.copy(richtung).applyAxisAngle(OB.set(0, 1, 0), -ry); const [az, el] = winkelVon(A); S.start ||= [az, el, az, el]; const s = S.start, fein = S.zoom ? 0.45 : 1;
        if (vr) { const f = (x) => { const b = Math.max(0, Math.abs(x) - 0.05); return Math.sign(x) * Math.min(0.9, b * 2.4 + b * b * 3); }; S.saz += f(kurz(az - s[0])) * dt * fein; S.sel += f(el - s[1]) * dt * fein; } else { S.saz += kurz(az - s[2]) * 0.8 * fein; S.sel += (el - s[3]) * 0.8 * fein; } s[2] = az; s[3] = el; S.sel = klemm(S.sel, 6 * G, 84 * G); }
      const q = Math.min(1, dt * 7); S.az += kurz(S.saz - S.az) * q; S.el += (S.sel - S.el) * q; rohr.rotation.set(-S.el, S.az + Math.PI, 0); rohr.updateMatrixWorld(true); linse.visible = S.k > 0.001; if (!linse.visible) return;
      const k = S.k * S.k * (3 - 2 * S.k); u.t.value = t; u.auf.value = k; const soll = (S.zoom ? 2.6 : 8.5) * G; u.feld.value += (soll - u.feld.value) * Math.min(1, dt * 5); pol(S.az, S.el, D); RI.set(Math.cos(S.az), 0, -Math.sin(S.az)); OB.crossVectors(RI, D); u.ziel.value.copy(D); u.rechts.value.copy(RI); u.oben.value.copy(OB);
      let best = -1, bw = 9; ORTE.forEach((o, i) => { const w = Math.acos(klemm(o.dot(D), -1, 1)) - L[i].r * 0.6; if (w < bw) { bw = w; best = i; } }); const w = L[best]; if (u.art.value !== w.art) { u.art.value = w.art; u.farbe.value.copy(w.farbe); u.gross.value = w.r; u.wo.value.copy(ORTE[best]); if (LINIEN[w.art]) u.linien.value = strecken(w.art); }
      const da = bekannt(), mitte = Math.acos(klemm(ORTE[best].dot(D), -1, 1)), im = mitte < Math.max(w.r * 0.6, u.feld.value * 0.28); u.treffer.value += ((im ? 1 : 0) - u.treffer.value) * Math.min(1, dt * 4);
      if (im) { S.halt += dt; if (S.halt > 0.7) { if (!da.includes(w.id)) { gefunden(w.id, w); ton('rune'); S.zuletzt = [w.id, t]; } schreib(S.zuletzt?.[0] === w.id && t - S.zuletzt[1] < 6 ? `Entdeckt: ${w.name}` : w.name, w.text, '#' + w.farbe.getHexString()); } } else { S.halt = 0; schreib(da.length < L.length ? `${da.length} von ${L.length} Himmelswundern entdeckt` : 'Alle Himmelswunder entdeckt', `${vr ? 'Hand neigen' : 'Maus bewegen'}: schwenken · Abzug: ${S.zoom ? 'weiter Blick' : 'näher heran'} · weggehen: beenden`); }
      let nb = null, nw = 9; ORTE.forEach((o, i) => { if (da.includes(L[i].id)) return; const x = Math.acos(klemm(o.dot(D), -1, 1)); if (x < nw) { nw = x; nb = o; } }); if (nb && nw > u.feld.value * 0.8) { const x = nb.dot(RI), y = nb.dot(OB), l = Math.hypot(x, y) || 1; u.neu.value.set(x / l, y / l, 1); } else u.neu.value.z = 0;
      kamera.getWorldPosition(A); kamera.getWorldQuaternion(Q); const gr = 0.62 * (0.2 + 0.8 * k), weit = 0.62; RI.set(0, 0.015, -weit).applyQuaternion(Q); const nz = S.frisch ? Math.min(1, dt * 16) : 1; S.frisch = true; linse.position.copy(A).add(RI); linse.quaternion.slerp(Q, nz); linse.scale.setScalar(gr); schild.position.set(0, -0.60, 0.001); schild.scale.set(1.15, 1.15, 1); schild.material.opacity = k;
      if (S.k <= 0.001) S.frisch = false;
    },
  };
}
