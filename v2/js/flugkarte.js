// Höhenkarte einer Ebene für den Flug: Beim Aufbau zeichnet die Grafikkarte die Welt einmal von oben, jeder Bildpunkt merkt sich die Höhe der obersten Fläche.
// Damit weiß der Besen, wie hoch Dächer, Kronen und Felsen sind: Er fliegt darüber hinweg, steigt an Hängen mit und taucht unter Brücken und Torbögen durch.
// Laub zählt nicht als festes Dach (durch Kronen darf man rauschen). Jedes Hindernis bekommt daraus seine Oberkante (top, siehe collide.js).
import * as THREE from 'three';
import { ZELLEN } from './cells.js';

const LEER = -1000, STUFE = 0.004, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FEST = new THREE.ShaderMaterial({
  name: 'Flugkarte', side: THREE.DoubleSide, uniforms: { laub: { value: 0 } },
  vertexShader: 'varying float vH;\n#include <common>\n#include <batching_pars_vertex>\nvoid main(){\n#include <batching_vertex>\n#include <begin_vertex>\nvec4 w = vec4(transformed, 1.0);\n#ifdef USE_BATCHING\nw = batchingMatrix * w;\n#endif\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nw = modelMatrix * w; vH = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'varying float vH; uniform float laub; void main(){ float h = clamp((vH + 60.0) / 262.144, 0.0, 0.99998) * 65536.0, a = floor(h / 256.0), b = floor(h - a * 256.0); gl_FragColor = vec4(a / 255.0, b / 255.0, laub, 1.0); }' });
const FLOR = FEST.clone(); FLOR.uniforms.laub.value = 1;
// Laub, Gras und Blüten: ausgestanzte Blätter oder vom Wind bewegt
const luftig = (m) => m.alphaTest > 0 || m.alphaToCoverage || /laub|blatt|krone|gras|leaf|foliage|busch|blüt|bluet|farn|ranke|netz/i.test(m.name || '');
const fort = (m) => !m || !m.visible || m.depthWrite === false || (m.transparent && !(m.alphaTest > 0)) || m.side === THREE.BackSide || m.isShaderMaterial && m.transparent;

// ebene: { group, R, oben (Höhe der Kamera), laub(name)? } → Karte mit hoch(x, z) und fest(x, z)
export function backeFlugkarte(renderer, scene, group, { R, oben = 40, feld = 0.5 }) {
  const N = Math.min(1024, Math.ceil(2 * R / feld / 4) * 4), cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, oben + 80); cam.position.set(0, oben, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  // Ausgeblendet wird über die Ebene (layers), nicht nur über visible: Die Sichtprüfung der Zellen (cells.js) schaltet ihre Netze vor dem Zeichnen selbst wieder an, und dann würde die Farbe von Lichtschein und Glas als Höhe gelesen
  const weg = (o) => { zurueck.push([o, o.visible, null, o.layers.mask]); o.visible = false; o.layers.mask = 0; };
  const zurueck = [], K = [], sicht = group.visible, neben = scene.children.filter(o => o !== group && o.visible), alles = ZELLEN.alles; group.visible = true; for (const o of neben) o.visible = false;
  group.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.userData.keinDach) { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) weg(o); return; }
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (fort(m) || o.geometry.isInstancedBufferGeometry) { weg(o); return; }
    zurueck.push([o, o.visible, o.material]); K.push([o, luftig(m) ? FLOR : FEST, o.onBeforeRender]);
  });
  const alt = renderer.getRenderTarget(), xr = renderer.xr.enabled, auto = renderer.autoClear, farbe = renderer.getClearColor(new THREE.Color()), deck = renderer.getClearAlpha(), hg = scene.background, nebel = scene.fog, schatten = renderer.shadowMap.enabled, ton = renderer.toneMapping;
  const B = new Uint8Array(N * N * 4);
  try {
    renderer.xr.enabled = false; scene.background = null; scene.fog = null; renderer.shadowMap.enabled = false; renderer.toneMapping = THREE.NoToneMapping; ZELLEN.alles = true;
    for (const [o, m] of K) { o.material = m; o.onBeforeRender = THREE.Object3D.prototype.onBeforeRender; }
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true; renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, B);
  } finally {
    ZELLEN.alles = alles; for (const [o, , f] of K) o.onBeforeRender = f; for (const [o, v, m, l] of zurueck) { o.visible = v; if (m) o.material = m; if (l !== undefined) o.layers.mask = l; } group.visible = sicht; for (const o of neben) o.visible = true;
    scene.background = hg; scene.fog = nebel; renderer.shadowMap.enabled = schatten; renderer.toneMapping = ton; renderer.setClearColor(farbe, deck); renderer.autoClear = auto; renderer.setRenderTarget(alt); renderer.xr.enabled = xr; rt.dispose();
  }
  const H = new Int16Array(N * N), S = new Uint8Array(N * N); let voll = 0;   // Zentimeter; Zeile 0 = Süden (+z)
  for (let i = 0; i < N * N; i++) { const o = i * 4; if (!B[o + 3]) { H[i] = -32000; continue; } H[i] = Math.round(((B[o] * 256 + B[o + 1]) * STUFE - 60) * 100); S[i] = B[o + 2] > 127 ? 1 : 0; voll++; }
  return new Flugkarte(H, S, N, R, voll / (N * N));
}
export class Flugkarte {
  constructor(H, S, N, R, voll) { this.H = H; this.S = S; this.N = N; this.R = R; this.voll = voll; this.q = N / (2 * R); }
  i(x, z) { const u = Math.floor((x + this.R) * this.q), v = Math.floor((this.R - z) * this.q); return u < 0 || v < 0 || u >= this.N || v >= this.N ? -1 : v * this.N + u; }
  hoch(x, z) { const i = this.i(x, z); return i < 0 ? LEER : this.H[i] / 100; }
  laub(x, z) { const i = this.i(x, z); return i >= 0 && this.S[i] === 1; }
  // höchster Punkt im Umkreis r (Laub zählt mit)
  spitze(x, z, r = 0.6) { const n = Math.max(1, Math.round(r * this.q)), s = r / n; let m = LEER; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const h = this.hoch(x + a * s, z + b * s); if (h > m) m = h; } return m; }
  // Oberkante für jedes Hindernis; Säulen bis zur Decke haben keine
  kanten(col, saeulen = []) {
    for (const c of col.all) {
      let m = LEER; if (c.t === 0) m = this.spitze(c.x, c.z, Math.max(0.5, Math.min(3, c.r))); else { const l = Math.hypot(c.bx - c.ax, c.bz - c.az), n = Math.max(1, Math.ceil(l)); for (let i = 0; i <= n; i++) m = Math.max(m, this.spitze(c.ax + (c.bx - c.ax) * i / n, c.az + (c.bz - c.az) * i / n, 0.5)); }
      c.top = m > LEER ? m + 0.15 : 1e9; if (c.t === 0 && saeulen.some(q => Math.hypot(q.x - c.x, q.z - c.z) < q.r + 0.5)) c.top = 1e9;
    }
  }
}
