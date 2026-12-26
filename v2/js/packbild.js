// Packt Bilder auf der Grafikkarte in das Format ASTC 4×4: ein Byte je Bildpunkt statt vier. Die Dateien bleiben, wie sie sind (WebP, JPG); gepackt wird nach dem
// Hochladen, hinter der Schwarzblende oder in kleinen Happen zwischen zwei Bildern. So passen auf der Brille viermal so feine Bilder in denselben Speicher, und beim
// Zeichnen liest die Karte viermal weniger. Ohne ASTC (PC) oder wenn die Probe am Anfang nicht stimmt, bleibt alles unverändert.
//
// Wie: three legt Bilder mit texStorage2D an. Hier entstehen sie stattdessen veränderlich (texImage2D). Steht die Verkleinerungsreihe, rechnet ein Shader je Block von
// 4×4 Punkten 128 Bit aus (Hauptachse der Farben, zwei Endfarben, Gewichte), sie gehen über einen Zwischenpuffer in dieselbe Textur zurück. three merkt davon nichts.
import { feinZu, holeFein } from './feinbild.js';

const SRGB = 0x8C43, RGBA = 0x8058, ASTC = 0x93B0, ASTC_S = 0x93D0, T2 = 0x0DE1, B = 1024, ZEILEN = 256;

const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D bild; uniform highp usampler2D tafel; uniform ivec4 lage; uniform bool srgb, kopf; out uvec4 aus;   // lage: Breite, Höhe, Stufe, erste Blockzeile; kopf: Bild steht auf dem Kopf
vec3 kurve(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void setze(inout uvec4 b, uint v, int ort) { int w = ort >> 5, s = ort & 31; b[w] |= v << s; if (s > 24 && w < 3) b[w + 1] |= v >> (32 - s); }
uvec2 T(int zeile, uint i) { return texelFetch(tafel, ivec2(int(i), zeile), 0).rg; }
// Endfarben mit 192 Stufen: je Wert sechs Bit und eine Dreierziffer, fünf Ziffern teilen sich acht Bit
void folge(inout uvec4 b, uint c[8], int n) { int ort = 17; for (int g = 0; g < n; g += 5) {
  uint z = 0u, f = 1u; for (int i = 0; i < 5 && g + i < n; i++) { z += (c[g + i] >> 6) * f; f *= 3u; } uint t = T(1, z).r;
  for (int i = 0; i < 5 && g + i < n; i++) { setze(b, c[g + i] & 63u, ort); ort += 6; int l = i == 2 || i == 4 ? 1 : 2; setze(b, t & ((1u << l) - 1u), ort); t >>= l; ort += l; } } }
void main() {
  ivec2 ecke = (ivec2(gl_FragCoord.xy) + ivec2(0, lage.w)) * 4, rand = lage.xy - 1; vec4 p[16], mitte = vec4(0.0), lo = vec4(1.0), hi = vec4(0.0);
  for (int i = 0; i < 16; i++) { ivec2 o = min(ecke + ivec2(i & 3, i >> 2), rand); if (kopf) o.y = rand.y - o.y; vec4 c = texelFetch(bild, o, lage.z); if (srgb) c.rgb = kurve(c.rgb); p[i] = c; mitte += c; lo = min(lo, c); hi = max(hi, c); }
  mitte /= 16.0; bool klar = lo.a < 0.998; float stufen = klar ? 7.0 : 15.0; if (!klar) { mitte.a = 1.0; }
  // Hauptachse der Farben im Block (Potenzverfahren auf der Kovarianz)
  mat4 K = mat4(0.0); for (int i = 0; i < 16; i++) { vec4 d = p[i] - mitte; K += outerProduct(d, d); }
  vec4 a = hi - lo; { float g = 0.0; int s = 0; for (int i = 0; i < 4; i++) if (K[i][i] > g) { g = K[i][i]; s = i; } if (g > 0.0) a = K[s]; }
  for (int i = 0; i < 6; i++) { a = K * a; float g = max(max(abs(a.x), abs(a.y)), max(abs(a.z), abs(a.w))); if (g > 0.0) a /= g; }
  float l2 = dot(a, a), t0 = 1e9, t1 = -1e9; if (l2 < 1e-12) { a = vec4(0.0); l2 = 1.0; }
  for (int i = 0; i < 16; i++) { float t = dot(p[i] - mitte, a) / l2; t0 = min(t0, t); t1 = max(t1, t); }
  vec4 e0 = clamp(mitte + a * t0, 0.0, 1.0), e1 = clamp(mitte + a * t1, 0.0, 1.0);
  // zweimal nachstellen: Gewichte runden, dazu die besten Endfarben (kleinste Quadrate)
  for (int r = 0; r < 2; r++) {
    vec4 d = e1 - e0; float q = dot(d, d); if (q < 1e-9) break; float aa = 0.0, ab = 0.0, bb = 0.0; vec4 pa = vec4(0.0), pb = vec4(0.0);
    for (int i = 0; i < 16; i++) { float w = floor(clamp(dot(p[i] - e0, d) / q, 0.0, 1.0) * stufen + 0.5) / stufen, u = 1.0 - w; aa += u * u; ab += u * w; bb += w * w; pa += u * p[i]; pb += w * p[i]; }
    float det = aa * bb - ab * ab; if (det < 1e-4) break; e0 = clamp((pa * bb - pb * ab) / det, 0.0, 1.0); e1 = clamp((pb * aa - pa * ab) / det, 0.0, 1.0);
  }
  uvec4 q0 = uvec4(e0 * 255.0 + 0.5), q1 = uvec4(e1 * 255.0 + 0.5), c0, c1; for (int i = 0; i < 4; i++) { uvec2 u = T(0, q0[i]), v = T(0, q1[i]); c0[i] = u.x; q0[i] = u.y; c1[i] = v.x; q1[i] = v.y; }
  if (q1.r + q1.g + q1.b < q0.r + q0.g + q0.b) { uvec4 h = q0; q0 = q1; q1 = h; h = c0; c0 = c1; c1 = h; }   // sonst liest die Karte die Farben anders herum
  e0 = vec4(q0) / 255.0; e1 = vec4(q1) / 255.0; if (!klar) e0.a = e1.a = 1.0; vec4 d = e1 - e0; float q = max(dot(d, d), 1e-9);
  uvec4 b = uvec4(0u); setze(b, (klar ? 0x53u : 0x242u) | (klar ? 12u : 8u) << 13, 0); uint c[8]; for (int i = 0; i < 4; i++) { c[i * 2] = c0[i]; c[i * 2 + 1] = c1[i]; } folge(b, c, klar ? 8 : 6);
  for (int i = 0; i < 16; i++) { uint w = uint(clamp(dot(p[i] - e0, d) / q, 0.0, 1.0) * stufen + 0.5);
    if (klar) setze(b, (w & 1u) << 2 | (w & 2u) | w >> 2, 125 - 3 * i); else setze(b, (w & 1u) << 3 | (w & 2u) << 1 | (w & 4u) >> 1 | w >> 3, 124 - 4 * i); }
  aus = b;
}`;
const VS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

// Zeile 0: Helligkeit 0…255 -> nächste der 192 Stufen (Kennzahl, Wert). Zeile 1: fünf Dreierziffern -> ihre acht Bit
function tafeln() {
  const D = new Uint8Array(256 * 2 * 2), W = []; for (let t = 0; t < 3; t++) for (let m = 0; m < 64; m++) { const a = m & 1 ? 511 : 0, h = m >> 1, v = t * 5 + (h << 4 | h >> 4) ^ a; W[t << 6 | m] = a & 128 | v >> 2; }
  for (let i = 0; i < 256; i++) { let b = 0; for (let c = 1; c < 192; c++) if (Math.abs(W[c] - i) < Math.abs(W[b] - i)) b = c; D[i * 2] = b; D[i * 2 + 1] = W[b]; }
  for (let T = 255; T >= 0; T--) { const n = (a, l) => T >> a & (1 << l) - 1; let C, t0, t1, t2, t3, t4; if (n(2, 3) === 7) { C = n(5, 3) << 2 | n(0, 2); t3 = t4 = 2; } else { C = n(0, 5); if (n(5, 2) === 3) { t4 = 2; t3 = n(7, 1); } else { t4 = n(7, 1); t3 = n(5, 2); } }
    if ((C & 3) === 3) { t2 = 2; t1 = C >> 4; t0 = (C >> 3 & 1) << 1 | (C >> 2 & 1) & ~(C >> 3); } else if ((C >> 2 & 3) === 3) { t2 = t1 = 2; t0 = C & 3; } else { t2 = C >> 4; t1 = C >> 2 & 3; t0 = (C >> 1 & 1) << 1 | (C & 1) & ~(C >> 1); }
    D[512 + (t0 + 3 * t1 + 9 * t2 + 27 * t3 + 81 * t4) * 2] = T; }
  return D;
}

export function macheBildpacker(renderer, brille = true) {
  const gl = renderer.getContext(), leer = { an: false, offen: 0, gespart: 0, bild() {}, alles() {} }; if (!brille || /[?&]astc=0\b/.test(globalThis.location?.search || '') || !gl.getExtension('WEBGL_compressed_texture_astc')) return leer;   // ?astc=0 schaltet ab (zum Vergleichen)
  const roh = { stor: gl.texStorage2D.bind(gl), img: gl.texImage2D.bind(gl), sub: gl.texSubImage2D.bind(gl), mip: gl.generateMipmap.bind(gl), weg: gl.deleteTexture.bind(gl) };
  const BUCH = new WeakMap(), akt = () => gl.getParameter(gl.TEXTURE_BINDING_2D); let schlange = [], prog = null, U, ziel, fb, vao, taf, werk = null;
  const bauen = () => {
    const s = (t, q) => { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); return o; }; prog = gl.createProgram(); gl.attachShader(prog, s(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Bildpacker: ' + gl.getProgramInfoLog(prog)); U = Object.fromEntries(['bild', 'tafel', 'lage', 'srgb', 'kopf'].map(n => [n, gl.getUniformLocation(prog, n)]));
    taf = gl.createTexture(); gl.bindTexture(T2, taf); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(k, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); roh.stor(T2, 1, gl.RG8UI, 256, 2); roh.sub(T2, 0, 0, 0, 256, 2, gl.RG_INTEGER, gl.UNSIGNED_BYTE, tafeln()); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    ziel = gl.createTexture(); gl.bindTexture(T2, ziel); roh.stor(T2, 1, gl.RGBA32UI, B, ZEILEN); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, ziel, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Bildpacker: kein Ziel'); vao = gl.createVertexArray();
  };
  // Eine Textur in Happen: jede Stufe streifenweise in den Zwischenpuffer, am Schluss alles auf einmal zurück
  function* packe(tex, e, ziele = null) {   // ziele: andere Texturen, die das Ergebnis bekommen (feine Bilder), sonst tex selbst
    // e.kopf gilt nur für feine Bilder: Die liegen ungedreht in der Hilfstextur. Das kleine Bild selbst hat der Browser beim Hochladen schon gedreht
    const L = []; let ges = 0; for (let l = 0, w = e.w, h = e.h; ; l++) { const bw = (w + 3) >> 2, bh = (h + 3) >> 2; L.push({ w, h, bw, bh, ab: ges }); ges += bw * bh * 16; if (w === 1 && h === 1) break; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
    const puf = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puf); gl.bufferData(gl.PIXEL_PACK_BUFFER, ges, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const stand = e.n;   // wird das Bild unterdessen ausgetauscht, gilt die Arbeit nichts mehr und es bleibt ungepackt
    let frei = yield 0; try { for (let l = 0; l < L.length; l++) for (let z = 0, n; z < L[l].bh; z += n) {
      const { w, h, bw, bh, ab } = L[l]; n = Math.min(ZEILEN, bh - z, Math.max(1, Math.floor(frei / bw))); gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, bw, n); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, taf); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, tex);
      gl.uniform1i(U.bild, 0); gl.uniform1i(U.tafel, 1); gl.uniform4i(U.lage, w, h, l, z); gl.uniform1i(U.srgb, e.f === SRGB ? 1 : 0); gl.uniform1i(U.kopf, ziele && e.kopf ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puf); gl.readPixels(0, 0, bw, n, gl.RGBA_INTEGER, gl.UNSIGNED_INT, ab + z * bw * 16); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); frei = yield bw * n; if (e.tot || e.n !== stand) return;
    }
    if (frei < 1e5) for (let i = 0; i < 2; i++) { yield 1e9; if (e.tot || e.n !== stand) return; }   // im Spiel zwei Bilder warten: Dann ist die Karte mit dem letzten Streifen fertig, und das Einsetzen hält nichts auf
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, puf);
    for (const t of ziele ? ziele() : [tex]) { gl.bindTexture(T2, t); for (let l = 0; l < L.length; l++) gl.compressedTexImage2D(T2, l, e.f === SRGB ? ASTC_S : ASTC, L[l].w, L[l].h, 0, L[l].bw * L[l].bh * 16, L[l].ab); }
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); e.gepackt = true; P.gespart += e.w * e.h * 4;
    } finally { gl.deleteBuffer(puf); }
  }
  // Feine Fassung eines Bildes, das schon klein auf der Karte liegt: streifenweise in eine Hilfstextur, packen, in alle Texturen mit diesem Bild einsetzen. gibt 0 zurück, solange noch geladen wird
  function* veredle(d) {
    const lebt = () => d.t.filter(t => { const e = BUCH.get(t); return e && !e.tot && e.fein === d.datei && e.kopf === d.kopf; }); let hilf = null, b = d.b; d.b = null;
    try {
      let frei = yield 0; const W = b.width, H = b.height, e = { w: W, h: H, f: d.f, kopf: d.kopf }; if (!lebt().length) return;
      hilf = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, hilf); roh.stor(T2, 1 + Math.floor(Math.log2(Math.max(W, H))), d.f, W, H);
      for (let y = 0, n; y < H; y += n) { n = Math.min(H - y, Math.max(16, Math.floor(frei * 24 / W)));
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, hilf); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(k, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
        try { roh.sub(T2, 0, 0, y, W, n, gl.RGBA, gl.UNSIGNED_BYTE, b); } finally { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); } frei = yield Math.ceil(W * n / 24); if (!lebt().length) return; }
      b.close(); b = null; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, hilf); roh.mip(T2); frei = yield Math.min(frei, 12e3);
      const w = packe(hilf, e, lebt); let r = w.next(); while (!r.done) { r = w.next(frei); if (r.done) break; frei = yield r.value; if (!lebt().length) { w.return(); return; } }
      P.fein += lebt().length;
    } finally { b?.close(); if (hilf) roh.weg(hilf); }
  }
  // Nächstes feines Bild vormerken und schon entpacken lassen: die größten zuerst (Bauten), gleiche Bilder zusammen
  let bald = null; const feine = new Set();
  const vorhol = () => {
    if (bald) return; let g = null, gr = 0; for (const t of feine) { const e = BUCH.get(t); if (!e || e.tot || !e.fein) { feine.delete(t); continue; } if (e.w * e.h > gr) { gr = e.w * e.h; g = e; } } if (!g) return;
    const d = bald = { datei: g.fein, f: g.f, kopf: g.kopf, t: [...feine].filter(t => { const e = BUCH.get(t); return e.fein === g.fein && e.f === g.f && e.kopf === g.kopf; }), b: null, aus: false }; for (const t of d.t) feine.delete(t);
    holeFein(d.datei).then(b => { d.b = b; }, e => { d.aus = true; console.warn('Feines Bild fehlt, das bisherige bleibt:', d.datei, e.message); });
  };
  // Der Zeichenzustand gehört three: danach vergisst three seinen Merkstand und stellt alles neu ein
  const rahmen = (f) => { const z = renderer.getRenderTarget(); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true);
    try { return f(); } finally { gl.useProgram(null); gl.bindVertexArray(null); renderer.resetState(); renderer.setRenderTarget(z); } };
  const naechstes = () => {   // zuerst alles Kleine (macht Speicher frei), dann die feinen Bilder
    while (schlange.length) { const t = schlange.shift(), e = BUCH.get(t); if (e && !e.tot && !e.gepackt && e.fertig) { if (e.fein) feine.add(t); return packe(t, e); } }
    if (bald?.aus) bald = null; vorhol(); if (!bald?.b) return null; const d = bald; bald = null; const w = veredle(d); w.next(); vorhol(); return w; };
  const lauf = (bloecke) => { while (bloecke > 0 && (werk ||= naechstes())) { const r = werk.next(bloecke); if (r.done) werk = null; else bloecke -= r.value; } };
  const P = { an: true, gespart: 0, fein: 0, get offen() { return schlange.length + (werk ? 1 : 0) + feine.size + (bald ? 1 : 0); },
    bild(bloecke) { if (werk || schlange.length || bald?.b) rahmen(() => lauf(bloecke)); else { if (bald?.aus) bald = null; vorhol(); } }, alles() { P.bild(Infinity); } };
  // Probe: zwei kleine Bilder packen, wieder auslesen und vergleichen
  const probe = () => {
    const n = 32; for (const klar of [false, true]) for (const f of [SRGB, RGBA]) { const D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0; D[i * 4] = 40 + x * 5; D[i * 4 + 1] = 60 + x * 3 + y; D[i * 4 + 2] = 200 - y * 4; D[i * 4 + 3] = klar ? 90 + x * 5 : 255; }
      const t = gl.createTexture(), e = { w: n, h: n, f, fertig: true }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, t); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(k, false); roh.img(T2, 0, f, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); roh.mip(T2);
      { const w = packe(t, e); while (!w.next(1e9).done); } const vs = VS, fs = '#version 300 es\nprecision highp float; uniform sampler2D b; out vec4 c; void main() { c = texelFetch(b, ivec2(gl_FragCoord.xy), 0); }', p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p);
      const z = gl.createTexture(), g = gl.createFramebuffer(); gl.bindTexture(T2, z); roh.stor(T2, 1, f, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, z, 0); gl.viewport(0, 0, n, n); gl.useProgram(p); gl.bindVertexArray(vao); gl.bindTexture(T2, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const E = new Uint8Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, E); let s = 0; for (let i = 0; i < E.length; i++) s = Math.max(s, Math.abs(E[i] - D[i])); gl.deleteFramebuffer(g); roh.weg(z); roh.weg(t); gl.deleteProgram(p); P.probe = Math.max(P.probe || 0, s); if (s > 14) throw new Error('Bildpacker: Probe weicht ab ' + s); }
    P.gespart = 0;
  };
  while (gl.getError()) { /* alte Meldungen verwerfen */ }
  try { rahmen(() => { bauen(); probe(); }); if (gl.getError()) throw new Error('Bildpacker: Fehler der Grafikkarte'); } catch (e) { console.warn(e.message); return leer; }

  gl.texStorage2D = (t, l, f, w, h) => { if (t !== T2 || l < 2 || w * h < 65536 || f !== SRGB && f !== RGBA) return roh.stor(t, l, f, w, h); roh.img(t, 0, f, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); BUCH.set(akt(), { w, h, f, n: 0 }); };
  gl.texSubImage2D = (...x) => {
    const e = x[0] === T2 && BUCH.get(akt()); if (e) { const q = x[x.length - 1]; e.n++; if (e.gepackt) { e.gepackt = false; roh.img(T2, 0, e.f, e.w, e.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } e.fein = e.n === 1 ? feinZu(q) : null; if (e.fein) e.kopf = !(q instanceof ImageBitmap) && gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL); e.fest = e.n === 1 && (q instanceof HTMLImageElement || q instanceof ImageBitmap || q instanceof HTMLCanvasElement && e.w * e.h > 4e6)   /* die einmal gemalten Bodenkarten; Tafeln sind kleiner und ändern sich */ && !q.rwRoh; }
    return roh.sub(...x); };
  gl.generateMipmap = (t) => { roh.mip(t); const T = t === T2 && akt(), e = T && BUCH.get(T); if (e) { e.fertig = true; if (e.fest) schlange.push(T); } };
  gl.deleteTexture = (t) => { const e = t && BUCH.get(t); if (e) { e.tot = true; BUCH.delete(t); } return roh.weg(t); };
  globalThis.__pk = P; return P;
}
