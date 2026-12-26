// Spuren im Boden: Pfoten, Hufe, Stiefel, Käferspuren sowie Rillen von Schlittenkufen und Schlangen. Alle Abdrücke einer Ebene sind ein einziges Netz
// aus kleinen, dem Gelände folgenden Flächen (ein Aufruf). Gezeichnet wird mit doppeltem Malnehmen: 0,5 lässt den Boden, wie er ist, dunkler ist die Mulde,
// heller der aufgeworfene Rand. Dadurch passen die Spuren zu jedem Boden und jeder Beleuchtung.
import * as THREE from 'three';
import { makeRng } from './rng.js';
import { kacheln } from './cells.js';

const FELD = 128, FELDER = 10, F = { pfote: 0, hase: 1, huf: 2, stiefel: 3, kufe: 4, schlange: 5, kaefer: 6, fuss: 7, schatten: 8, kante: 9 };
let BILD = null;
// Höhenbild der Abdrücke: innen dunkel, außen ein heller Saum
function bild() {
  if (BILD) return BILD;
  const c = document.createElement('canvas'); c.width = FELD * FELDER; c.height = FELD; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
  const form = (feld, zeichne) => { for (const [breit, farbe, weich] of [[15, 'rgba(168,168,168,0.8)', 6], [0, 'rgba(46,46,46,0.92)', 3]]) { g.save(); g.beginPath(); g.rect(feld * FELD, 0, FELD, FELD); g.clip(); g.translate((feld + 0.5) * FELD, FELD / 2); g.filter = `blur(${weich}px)`; g.fillStyle = g.strokeStyle = farbe; g.lineWidth = breit; g.lineJoin = g.lineCap = 'round'; zeichne((x, y, a, b, w = 0) => { g.beginPath(); g.ellipse(x, y, a, b, w, 0, 6.3); g.fill(); if (breit) g.stroke(); }, breit); g.restore(); } };
  form(F.pfote, (e) => { e(0, 16, 19, 15); e(-23, -6, 8, 11, -0.35); e(-9, -23, 8, 12, -0.1); e(9, -23, 8, 12, 0.1); e(23, -6, 8, 11, 0.35); });
  form(F.hase, (e) => { e(-15, -24, 7.5, 19, 0.08); e(15, -24, 7.5, 19, -0.08); e(-3, 13, 6, 9); e(4, 36, 6, 9); });   // vorn die langen Hinterläufe, dahinter die Vorderpfoten
  form(F.huf, (e) => { e(-9, 0, 7.5, 24, 0.14); e(9, 0, 7.5, 24, -0.14); e(-8, 34, 4, 5); e(8, 34, 4, 5); });
  form(F.stiefel, (e) => { e(0, -20, 14, 24); e(0, 27, 11.5, 14); });
  form(F.fuss, (e) => { e(0, 2, 11, 30, -0.05); e(-10, -34, 5, 6); e(-1, -39, 4, 5); e(6, -37, 3.6, 4.6); e(12, -33, 3.2, 4); });
  form(F.kaefer, (e) => { for (const y of [-42, -14, 14, 42]) for (const s of [-1, 1]) { e(s * 30, y, 4, 7, s * 0.7); e(s * 38, y + 12, 3.5, 6, s * 0.9); } });
  // Rillen laufen längs durch das ganze Feld (nahtlos hintereinander)
  for (const [feld, L] of [[F.kufe, [[-34, 7], [34, 7]]], [F.schlange, [[0, 19]]]]) { const im = g.createImageData(FELD, FELD); for (let x = 0; x < FELD; x++) { let v = 0.5; for (const [m, b] of L) { const d = Math.abs(x - 63.5 - m) / b; v += d < 1 ? -0.3 * (1 - d * d * d) : 0.13 * Math.exp(-((d - 1.35) ** 2) * 9) * Math.min(1, (d - 1) * 8); } for (let y = 0; y < FELD; y++) { const o = (y * FELD + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v * 255; im.data[o + 3] = 255; } } g.putImageData(im, feld * FELD, 0); }
  // Weicher Schatten unter Möbeln (abgerundetes Rechteck, das nach außen ausläuft) und am Fuß von Wänden (dunkel bei u = 0)
  for (const feld of [F.schatten, F.kante]) { const im = g.createImageData(FELD, FELD), w = (t) => t * t * (3 - 2 * t); for (let y = 0; y < FELD; y++) for (let x = 0; x < FELD; x++) { const a = Math.max(0, Math.abs(x - 63.5) / 63.5 - 0.42) / 0.58, b = Math.max(0, Math.abs(y - 63.5) / 63.5 - 0.42) / 0.58, d = feld === F.kante ? (1 - x / 127) ** 2 : w(1 - Math.min(1, Math.hypot(a, b))), o = (y * FELD + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 127.5 - d * 90; im.data[o + 3] = 255; } g.putImageData(im, feld * FELD, 0); }
  BILD = new THREE.CanvasTexture(c); BILD.colorSpace = THREE.NoColorSpace; BILD.anisotropy = 4; BILD.userData.shared = true; return BILD;
}

// Gangarten: Schrittlänge, seitlicher Versatz, Größe des Abdrucks, wie sehr der Weg schlingert
const GANG = { fuchs: ['pfote', 0.34, 0.035, 0.15, 0.16], wolf: ['pfote', 0.46, 0.06, 0.2, 0.12], hase: ['hase', 0.9, 0, 0.36, 0.3], hirsch: ['huf', 0.62, 0.1, 0.2, 0.1], mensch: ['stiefel', 0.62, 0.12, 0.34, 0.06], barfuss: ['fuss', 0.56, 0.12, 0.3, 0.08], kaefer: ['kaefer', 0.2, 0, 0.2, 0.34] };

// Weg aus Stützpunkten mit derselben Rundung wie auf der gemalten Bodentextur (drawPaths)
function rund(weg) {
  const Q = []; for (let i = 1; i < weg.length; i++) { const [ax, az] = i > 1 ? [(weg[i - 2][0] + weg[i - 1][0]) / 2, (weg[i - 2][1] + weg[i - 1][1]) / 2] : weg[0], [cx, cz] = weg[i - 1], [bx, bz] = [(weg[i - 1][0] + weg[i][0]) / 2, (weg[i - 1][1] + weg[i][1]) / 2]; for (let k = 0; k < 16; k++) { const t = k / 16, u = 1 - t; Q.push([ax * u * u + cx * 2 * u * t + bx * t * t, az * u * u + cz * 2 * u * t + bz * t * t]); } }
  return Q;
}

export class Spuren {
  // hoehe(x, z): sichtbares Gelände, frei(x, z): begehbar und nichts im Weg; ton: Farbe in der Mulde; weit: Sichtweite in Metern; rand: Helligkeit des Randwulstes
  constructor({ hoehe, frei, seed, ton = 0x7f95c8, weit = 22, kraft = 1, rand = 1 }) { this.rand = rand; this.H = hoehe; this.frei = frei; this.r = makeRng((seed ^ 0x5bd1e) >>> 0); this.ton = ton; this.weit = weit; this.kraft = kraft; this.P = []; this.U = []; this.A = []; this.I = []; }
  // Vier Ecken auf dem Gelände: Mitte, Blickrichtung (cos, sin), halbe Breite und Länge
  flaeche(feld, x, z, dx, dz, hb, hl, v0 = 0, v1 = 1, kraft = 1) {
    const o = this.P.length / 3, u0 = (feld + 0.02) / FELDER, u1 = (feld + 0.98) / FELDER;
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const X = x - dz * hb * a + dx * hl * b, Z = z + dx * hb * a + dz * hl * b; this.P.push(X, this.H(X, Z) + 0.014, Z); this.U.push(a < 0 ? u0 : u1, b > 0 ? v1 : v0); this.A.push(kraft); }
    this.I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  // Ein Tier läuft los: weicht Hindernissen aus und hört auf, wo es nicht weitergeht. Gibt die gelaufene Strecke zurück
  laufe(art, x, z, w, strecke) {
    const [form, schritt, seite, gr, schlinger] = GANG[art], r = this.r; let l = 0, s = 1, dreh = 0; const feld = F[form];
    while (l < strecke) {
      dreh = dreh * 0.8 + (r() - 0.5) * schlinger; w += dreh; let nx, nz, ok = false;
      for (let k = 0; k < 7 && !ok; k++) { const q = w + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.45; nx = x + Math.cos(q) * schritt; nz = z + Math.sin(q) * schritt; if (this.frei(nx, nz)) { ok = true; w = q; } }
      if (!ok) break; x = nx; z = nz; l += schritt; s = -s; const c = Math.cos(w), d = Math.sin(w), e = Math.min(1, l / 1.5, (strecke - l) / 1.5 + 0.2);
      this.flaeche(feld, x - d * seite * s, z + c * seite * s, c, d, gr * 0.5, gr * 0.5, 0, 1, e * (0.8 + r() * 0.2));
    }
    return l;
  }
  // Rille entlang eines Wegs; punkte: [x, z] in kurzen Abständen. v0/v1 bleiben in der Mitte des Felds, das Muster ist längs gleich
  rille(form, punkte, breite, kraft = 1) {
    let L = 0; const n = punkte.length; const o0 = this.P.length / 3, feld = F[form], u0 = (feld + 0.02) / FELDER, u1 = (feld + 0.98) / FELDER;
    for (let i = 0; i < n; i++) { const [x, z] = punkte[i], a = punkte[Math.max(0, i - 1)], b = punkte[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, e = Math.min(1, i / 4, (n - 1 - i) / 4) * kraft;
      for (const s of [-1, 1]) { const X = x - dz * breite * 0.5 * s, Z = z + dx * breite * 0.5 * s; this.P.push(X, this.H(X, Z) + 0.014, Z); this.U.push(s < 0 ? u0 : u1, 0.5); this.A.push(e); } if (i) { const o = o0 + i * 2; this.I.push(o - 2, o - 1, o, o, o - 1, o + 1); L += l; } }
    return L;
  }
  // Geschwungener Weg mit gleichmäßigen Schritten; welle > 0: Schlängeln
  weg(x, z, w, strecke, { schritt = 0.35, schlinger = 0.05, welle = 0, laenge = 1.1 } = {}) {
    const P = [[x, z]], r = this.r; let dreh = 0, mx = x, mz = z;
    for (let l = schritt; l < strecke; l += schritt) { dreh = dreh * 0.85 + (r() - 0.5) * schlinger; w += dreh; mx += Math.cos(w) * schritt; mz += Math.sin(w) * schritt; const s = Math.sin(l / laenge * 6.283) * welle, X = mx - Math.sin(w) * s, Z = mz + Math.cos(w) * s; if (!this.frei(X, Z)) break; P.push([X, Z]); }
    return P;
  }
  // Schuhabdrücke entlang eines Wegs: mal hier, mal dort ein Stück, beide Richtungen
  wanderer(weg, dichte = 0.5, art = 'mensch') {
    const [form, schritt, seite, gr] = GANG[art], r = this.r, Q = rund(weg);
    let l = 0, rest = 0, an = r() < dichte, bis = 4 + r() * 10, s = 1, ab = (r() - 0.5) * 1.4, hin = r() < 0.5 ? 1 : -1;
    for (let i = 1; i < Q.length; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], d = Math.hypot(bx - ax, bz - az); if (d < 1e-4) continue; const c = (bx - ax) / d, q = (bz - az) / d;
      for (rest += d; rest >= schritt; rest -= schritt) { l += schritt; if (l > bis) { bis = l + 4 + r() * 10; an = r() < dichte; ab = (r() - 0.5) * 1.4; hin = r() < 0.5 ? 1 : -1; } if (!an) continue; s = -s; const e = ab + seite * s, x = bx - c * (rest - schritt) - q * e, z = bz - q * (rest - schritt) + c * e; if (this.frei(x, z)) this.flaeche(F[form], x, z, c * hin, q * hin, gr * 0.5, gr * 0.5, 0, 1, 0.75 + r() * 0.25); } }
  }
  // Wagenrillen entlang eines Wegs, in Stücken von 10 bis 30 Metern, die sanft hin und her ziehen
  wagen(weg, breite = 2.1) {
    const r = this.r, Q = rund(weg), P = []; let l = 0, ende = 6 + r() * 14, an = r() < 0.65, rest = 0; const ph = r() * 6, zu = () => { if (P.length > 12) this.rille('kufe', P.splice(0), breite, 0.85); P.length = 0; };
    for (let i = 1; i < Q.length; i++) { const [ax, az] = Q[i - 1], [bx, bz] = Q[i], d = Math.hypot(bx - ax, bz - az); if (d < 1e-4) continue; const c = (bx - ax) / d, q = (bz - az) / d;
      for (rest += d; rest >= 0.4; rest -= 0.4) { l += 0.4; if (l > ende) { zu(); an = !an || r() < 0.3; ende = l + (an ? 10 + r() * 20 : 3 + r() * 8); } const e = Math.sin(l * 0.13 + ph) * 0.45, x = bx - c * (rest - 0.4) - q * e, z = bz - q * (rest - 0.4) + c * e; if (an && this.frei(x, z)) P.push([x, z]); else zu(); } }
    zu();
  }
  // Kontaktschatten unter einem Ding: Mitte, Drehung, halbe Maße; läuft um rand Meter über den Umriss hinaus
  // Große Flächen sind ein Gitter, das dem Gelände folgt: ein einzelnes Viereck taucht auf welligem Boden unter, dann hat der Schatten harte Kanten
  schatten(x, z, rot, hx, hz, k = 1, rand = 0.35, hoch = 0) {
    const bx = hx + rand, bz = hz + rand, nx = Math.min(16, Math.ceil(bx / 0.55)), nz = Math.min(16, Math.ceil(bz / 0.55)); if (nx * nz < 2) return this.flaeche(F.schatten, x, z, Math.sin(rot), Math.cos(rot), bx, bz, 0, 1, k);
    const o = this.P.length / 3, c = Math.cos(rot), w = Math.sin(rot), y0 = hoch ? this.H(x, z) : 0, steil = hoch ? 1 / (1 + 1.4 * Math.max(0, neigung(this.H, x, z) - 0.25)) : 1;   // hoch: Höhe des Dings; am Hang läuft der Schatten bergauf aus, statt als schwarzer Fleck darüber zu stehen
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, lx = (u * 2 - 1) * bx, lz = (v * 2 - 1) * bz, X = x + lx * c + lz * w, Z = z - lx * w + lz * c; this.P.push(X, this.H(X, Z) + 0.014, Z); this.U.push((F.schatten + 0.02 + 0.96 * u) / FELDER, v); this.A.push(hoch ? k * steil * Math.min(1, Math.max(0, 1.15 - (this.H(X, Z) - y0) / hoch)) : k); if (i && j) { const q = o + j * (nx + 1) + i; this.I.push(q - nx - 2, q - 1, q - nx - 1, q - nx - 1, q - 1, q); } }
  }
  // Schatten am Fuß einer Wand von a nach b; innen liegt links der Laufrichtung (breite in Metern)
  kante(ax, az, bx, bz, breite = 0.9, k = 1) { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; this.flaeche(F.kante, (ax + bx) / 2 + dz * breite / 2, (az + bz) / 2 - dx * breite / 2, -dx, -dz, breite / 2, l / 2, 0, 1, k); }
  // n Fährten irgendwo im Umkreis r beginnen lassen; laenge schwankt um 30 %
  streue(n, art, r, laenge) { const q = this.r; for (let i = 0, k = 0; i < n && k < n * 12; k++) { const a = q() * 6.283, d = Math.sqrt(q()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; if (this.frei(x, z) && this.laufe(art, x, z, q() * 6.283, laenge * (0.7 + q() * 0.6)) > 3) i++; } }
  build(parent, verdeckt = null) {
    if (!this.I.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('staerke', new THREE.Float32BufferAttribute(this.A, 1)); g.setIndex(this.I); this.P = this.U = this.A = this.I = [];
    const m = kacheln(parent, g, new THREE.ShaderMaterial({ uniforms: { bild: { value: bild() }, ton: { value: new THREE.Color(this.ton) }, weit: { value: this.weit }, kraft: { value: this.kraft }, rand: { value: this.rand } },
      vertexShader: 'attribute float staerke; varying vec2 vU; varying float vA; uniform float weit; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); float d = distance(w.xyz, cameraPosition); vA = staerke * (1.0 - smoothstep(weit * 0.6, weit, d)); gl_Position = vA > 0.003 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: 'uniform sampler2D bild; uniform vec3 ton; uniform float kraft; uniform float rand; varying vec2 vU; varying float vA; void main(){ float v = texture2D(bild, vU).r; vec3 c = v < 0.5 ? mix(ton * 0.5, vec3(0.5), clamp(v * 2.4 - 0.2, 0.0, 1.0)) : vec3(0.5 + (v - 0.5) * rand); gl_FragColor = vec4(mix(vec3(0.5), c, vA * kraft), 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, toneMapped: false }), 16, verdeckt, null, this.weit);
    m.name = 'spuren'; m.renderOrder = -1; return m;
  }
}
// Neigung des Geländes (1 = 45 Grad)
export const neigung = (H, x, z, e = 0.6) => Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e);
