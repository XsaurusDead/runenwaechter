// Holografische 3D-Karte der gerade gespielten Ebene. Sie schwebt auf Bauchhöhe vor dem Spieler und bleibt dort, egal wohin
// er läuft oder sich dreht; ausgerichtet ist sie wie die echte Welt (was auf der Karte links vom eigenen Pfeil liegt, liegt auch
// in der Welt links). Gelände als leuchtendes Relief mit Gitter, darauf Bauten, Wälder, Wege und Wasser als kleine Körper.
// Farben: du = Magenta (Pfeil mit Lichtsäule und Radarpuls), Mitspieler = Hellgrün, ungeöffnete Truhen = Gold, Ziel = Weiß.
// Nebel-Timer: ein Ring außen um den Rahmen läuft die 15 Minuten bis zum Nebel ab (türkis, ab 5 Minuten bernstein, in der
// letzten Minute rot pulsierend), darüber schwebt die Anzeige zum Spieler gewandt; zieht der Nebel auf, zeigt die Karte die
// schrumpfende sichere Zone als roten Ring.
import { wegmale, Malsatz } from './wegmale.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SIZE = 0.7, N = 64, LIFT = 1.6;   // Kantenlänge der Karte (m), Rasterzellen je Seite, Überhöhung von Gelände und Bauten
const C = { wand: 0xe9f8ff, dach: 0xffb45a, stein: 0x8fa9c4, wald: 0x2bcf96, weg: 0xf6e6b4, wasser: 0x2f7dff, feld: 0xf2d54a, boss: 0xff4a3a, ziel: 0xffffff, gleis: 0x9fc4e6, lava: 0xff6a1a, fels: 0x6f5f86, mal: 0xc9a8ff, ich: 0xff2bd6, mit: 0x8dff4a, gold: 0xffc83a };

export function makeHoloMap(renderer) {
  const group = new THREE.Group(); group.visible = false;
  const uni = { uT: { value: 0 }, uAppear: { value: 0 }, uHalf: { value: SIZE / 2 }, uMe: { value: new THREE.Vector2() }, uHmax: { value: 0.05 }, uCell: { value: SIZE / 28 }, uLo: { value: new THREE.Color(0x061a36) }, uHi: { value: new THREE.Color(0x1f86a8) } };
  // Gelände: Höhe färbt von Tiefblau nach Türkis, darüber Gitter und Höhenlinien, ein Radarpuls geht vom Spieler aus
  const mLand = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uAppear, uHalf, uHmax, uCell; uniform vec2 uMe; uniform vec3 uLo, uHi; varying vec3 vP;
      void main(){
        float r = length(vP.xz), lim = uAppear * uHalf * 1.5; if (r > lim) discard;
        float h = clamp(vP.y / uHmax, 0.0, 1.0); vec3 c = mix(uLo, uHi, h);
        vec2 q = vP.xz / uCell, g = abs(fract(q - 0.5) - 0.5) / fwidth(q); c += vec3(0.25, 0.85, 1.0) * (1.0 - min(min(g.x, g.y), 1.0)) * 0.55;
        float k = vP.y / (uHmax * 0.2), iso = abs(fract(k - 0.5) - 0.5) / max(fwidth(k), 1e-4); c += vec3(0.6, 0.95, 1.0) * (1.0 - min(iso, 1.0)) * 0.22 * step(0.0008, vP.y);
        float d = distance(vP.xz, uMe), ph = fract(uT * 0.4), ring = smoothstep(0.022, 0.0, abs(d - ph * uHalf * 1.3)) * (1.0 - ph); c += vec3(1.0, 0.25, 0.85) * ring * 0.9;
        c += vec3(0.7, 1.0, 1.0) * smoothstep(0.03, 0.0, lim - r) * step(uAppear, 0.99);
        c *= 0.92 + 0.08 * sin(vP.z * 900.0 + uT * 6.0);
        gl_FragColor = vec4(c, 0.93); }` });
  // Körper (Häuser, Türme, Bäume …): einfarbig mit festem Licht von schräg oben, damit die Formen klar lesbar sind
  const solids = new Map();
  const solid = (color, opacity = 0.97) => { const key = color + '/' + opacity; let m = solids.get(key); if (m) return m;
    m = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: opacity } }, transparent: true, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vN; \n#ifdef USE_INSTANCING\n void main(){ vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }\n#else\n void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }\n#endif',
      fragmentShader: 'uniform vec3 uColor; uniform float uOp; varying vec3 vN; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = 0.5 + 0.5 * max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0); gl_FragColor = vec4(uColor * l + uColor * 0.12, uOp); }' });
    solids.set(key, m); return m; };
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });   // Marker: deckend, damit die Farbe eindeutig bleibt

  const land = new THREE.Group(), marks = new THREE.Group(), frame = new THREE.Group(); group.add(land, frame, marks);
  // Rahmen: äußerer Ring mit Strichen, Nordpfeil, langsam drehender Abtastring
  { const r0 = SIZE * 0.76, ring = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 0.006, 96).rotateX(-Math.PI / 2), glow(0x58d8ff, 0.7)); frame.add(ring);
    const ticks = []; for (let i = 0; i < 48; i++) { const g = new THREE.PlaneGeometry(0.0025, i % 12 === 0 ? 0.03 : i % 4 === 0 ? 0.018 : 0.009).rotateX(-Math.PI / 2); g.translate(0, 0, -(r0 + 0.022)); g.rotateY(i / 48 * Math.PI * 2); ticks.push(g); }
    frame.add(new THREE.Mesh(mergeGeometries(ticks), glow(0x9fe8ff, 0.8)));
    const north = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 3).rotateX(-Math.PI / 2).translate(0, 0, -(r0 + 0.06)), glow(0xffffff, 0.95)); frame.add(north);
    const sweep = new THREE.Mesh(new THREE.RingGeometry(r0 - 0.03, r0 - 0.012, 64, 1, 0, 1.1).rotateX(-Math.PI / 2), glow(0x58d8ff, 0.45)); sweep.name = 'sweep'; frame.add(sweep); frame.position.y = -0.012;
    for (const o of frame.children) o.renderOrder = 2046; }

  // ---- Nebel-Timer: Ablaufring um den Rahmen, schwebende Anzeige, sichere Zone
  const TR = SIZE * 0.76 + 0.05, tUni = { uP: { value: 1 }, uCol: { value: new THREE.Color(0x58d8ff) }, uT: uni.uT, uPulse: { value: 0 } };
  const timerRing = new THREE.Mesh(new THREE.RingGeometry(TR, TR + 0.014, 128, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: tUni, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uP, uT, uPulse; uniform vec3 uCol; varying vec3 vP;
      void main(){ float a = fract(atan(vP.x, -vP.z) / 6.28318531 + 1.0);   // 0 im Norden, im Uhrzeigersinn
        float on = step(a, uP), seg = step(0.12, fract(a * 60.0));           // 60 Striche: einer je Viertelminute
        float head = smoothstep(0.012, 0.0, abs(a - uP)) * step(0.001, uP);  // heller Kopf am Ende des Bogens
        float pulse = 1.0 + uPulse * (0.6 + 0.6 * sin(uT * 7.0));
        vec3 c = uCol * (on * seg * 0.95 * pulse + 0.1) + vec3(1.0) * head * 0.9;
        gl_FragColor = vec4(c, 1.0); }` }));
  timerRing.renderOrder = 2046; timerRing.position.y = -0.012;
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 176; const tg = tc.getContext('2d'), tTex = new THREE.CanvasTexture(tc); tTex.colorSpace = THREE.SRGBColorSpace;
  const timerPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.11), new THREE.MeshBasicMaterial({ map: tTex, transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide }));
  timerPanel.renderOrder = 2050;
  const fogRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96, 1).rotateX(-Math.PI / 2), glow(0xff3a2a, 0.9)); fogRing.renderOrder = 2047; fogRing.visible = false;
  const fogDisc = new THREE.Mesh(new THREE.RingGeometry(1, 6, 96, 1).rotateX(-Math.PI / 2), glow(0xff2a1a, 0.12)); fogDisc.renderOrder = 2046; fogDisc.visible = false;   // außerhalb: im Nebel
  const timer = new THREE.Group(); timer.add(timerRing, timerPanel); group.add(timer);
  let tSig = '';
  const drawTimer = (top, big, sub, col) => {
    const sig = top + big + sub + col; if (sig === tSig) return; tSig = sig;
    const W = tc.width, Hh = tc.height; tg.clearRect(0, 0, W, Hh);
    // Holo-Rahmen: dunkler Grund, leuchtende Kante mit abgeschrägten Ecken
    tg.beginPath(); const c = 22; tg.moveTo(c, 4); tg.lineTo(W - c, 4); tg.lineTo(W - 4, c); tg.lineTo(W - 4, Hh - c); tg.lineTo(W - c, Hh - 4); tg.lineTo(c, Hh - 4); tg.lineTo(4, Hh - c); tg.lineTo(4, c); tg.closePath();
    tg.fillStyle = 'rgba(4,22,44,0.72)'; tg.fill(); tg.lineWidth = 3; tg.strokeStyle = col; tg.shadowColor = col; tg.shadowBlur = 14; tg.stroke();
    tg.textAlign = 'center'; tg.fillStyle = col; tg.shadowBlur = 18;
    tg.font = '600 30px "Segoe UI", system-ui, sans-serif'; tg.fillText(top, W / 2, 44);
    tg.font = '700 84px "Consolas", "Courier New", monospace'; tg.fillText(big, W / 2, 124);
    if (sub) { tg.font = '500 24px "Segoe UI", system-ui, sans-serif'; tg.shadowBlur = 8; tg.fillStyle = 'rgba(220,240,255,0.85)'; tg.fillText(sub, W / 2, 160); }
    tg.shadowBlur = 0; tTex.needsUpdate = true; };

  // Marker
  const mk = (geo, mat, ro = 2047) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = ro; return m; };
  const dotGeo = new THREE.SphereGeometry(0.0085, 12, 8), ringGeo = new THREE.RingGeometry(0.013, 0.0175, 24).rotateX(-Math.PI / 2), beamGeo = new THREE.CylinderGeometry(0.0012, 0.0012, 1, 6).translate(0, 0.5, 0);
  const me = new THREE.Group(); { const arrow = mk(new THREE.ConeGeometry(0.017, 0.05, 4).rotateX(Math.PI / 2), flat(C.ich), 2049); arrow.name = 'arrow'; const core = mk(new THREE.SphereGeometry(0.006, 8, 6), glow(0xffffff), 2049); const ring = mk(new THREE.RingGeometry(0.02, 0.026, 28).rotateX(-Math.PI / 2), flat(C.ich, 0.9), 2049); ring.name = 'ring'; const beam = mk(beamGeo, flat(C.ich, 0.8), 2049); beam.scale.set(1.6, 0.1, 1.6); me.add(arrow, core, ring, beam); marks.add(me); }
  marks.add(fogRing, fogDisc);
  const goal = new THREE.Group(); { const gem = mk(new THREE.OctahedronGeometry(0.013), glow(C.ziel), 2048); gem.position.y = 0.045; gem.name = 'gem'; const beam = mk(beamGeo, glow(C.ziel, 0.5), 2048); beam.scale.y = 0.04; const ring = mk(ringGeo, glow(C.ziel, 0.9), 2048); goal.add(gem, beam, ring); goal.visible = false; marks.add(goal); }
  const mGold = flat(C.gold), mGoldSoft = flat(C.gold, 0.7), mMate = flat(C.mit), gold = [], mates = [];
  let male = null, M = null, appear = 0, closing = false, first = true;

  function build(L) {
    for (const o of [...land.children]) { land.remove(o); o.geometry?.dispose(); }
    const grid = L.X0 != null && L.CW; let x0 = grid ? L.X0 : -L.R, x1 = grid ? L.X0 + L.CW * L.GS : L.R, z0 = grid ? L.Z0 : -L.R, z1 = grid ? L.Z0 + L.CH * L.GS : L.R;
    const H = (x, z) => { try { const h = L.heightAt(x, z); return Number.isFinite(h) ? h : 0; } catch (e) { return 0; } };
    // Erst grob abtasten: tiefster Punkt (Lava) und der Ausschnitt, der wirklich begehbar ist – darauf wird die Karte zugeschnitten
    let lo = 1e9, hi = -1e9; const CC = 64, pre = [];
    for (let j = 0; j < CC; j++) for (let i = 0; i < CC; i++) { const x = x0 + (i + 0.5) / CC * (x1 - x0), z = z0 + (j + 0.5) / CC * (z1 - z0), h = H(x, z); pre.push([x, z]); if (h < lo) lo = h; }
    const lavaY = lo, walk = (x, z) => L.walkAt ? L.walkAt(x, z) : Math.hypot(x, z) < L.R && (L.level !== 5 || H(x, z) > lavaY + 0.05);
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const [x, z] of pre) if (walk(x, z)) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z; }
    if (bx1 > bx0) { const pad = Math.max(bx1 - bx0, bz1 - bz0) * 0.04 + (x1 - x0) / CC; x0 = bx0 - pad; x1 = bx1 + pad; z0 = bz0 - pad; z1 = bz1 + pad; }
    const span = Math.max(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = SIZE / span, step = span / N, ox = cx - span / 2, oz = cz - span / 2;
    const hs = new Float32Array((N + 1) * (N + 1)); lo = 1e9;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const h = H(ox + i * step, oz + j * step); hs[j * (N + 1) + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; }
    const lava = L.level === 5, base = lava || L.walkAt ? lo : Math.max(lo, hi - 14), yOf = (h) => Math.max(0, h - base) * s * LIFT;
    const pos = new Float32Array((N + 1) * (N + 1) * 3), idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = (j * (N + 1) + i) * 3; pos[k] = (ox + i * step - cx) * s; pos[k + 1] = yOf(hs[j * (N + 1) + i]); pos[k + 2] = (oz + j * step - cz) * s; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!walk(ox + (i + 0.5) * step, oz + (j + 0.5) * step)) continue; const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const surf = new THREE.Mesh(geo, mLand); surf.renderOrder = 2040; surf.frustumCulled = false;
    // Die Karte hat eigene Tiefe: vor dem ersten Teil wird der Tiefenpuffer geleert, so verdeckt die Welt sie nie und ihre Körper verdecken sich richtig
    surf.onBeforeRender = (r) => { r.clearDepth(); };
    land.add(surf);
    uni.uHmax.value = Math.max(0.012, yOf(hi)); uni.uCell.value = SIZE / (L.walkAt ? 36 : 26);
    uni.uLo.value.set(L.walkAt ? 0x12466e : lava ? 0x3a2030 : 0x0c3158); uni.uHi.value.set(lava ? 0xa06a78 : 0x35b4d6);
    const P = (x, z, up = 0) => new THREE.Vector3((x - cx) * s, yOf(H(x, z)) + up, (z - cz) * s);
    M = { L, P, s };

    // ---- Körper sammeln (je Farbe ein Netz)
    const bins = new Map(), add = (color, g, opacity) => { const k = color + '/' + (opacity ?? 0.97); let b = bins.get(k); if (!b) { b = { color, opacity: opacity ?? 0.97, list: [] }; bins.set(k, b); } b.list.push(g.index ? g.toNonIndexed() : g); };
    const place = (g, x, z, rot = 0, up = 0) => { g.rotateY(rot); const p = P(x, z, up); g.translate(p.x, p.y, p.z); return g; };
    const box = (color, x, z, w, l, h, rot = 0, up = 0, op) => add(color, place(new THREE.BoxGeometry(w * s, h * s * LIFT, l * s).translate(0, h * s * LIFT / 2, 0), x, z, rot, up), op);
    const cyl = (color, x, z, r0, r1, h, seg = 10, up = 0, op) => add(color, place(new THREE.CylinderGeometry(r1 * s, r0 * s, h * s * LIFT, seg).translate(0, h * s * LIFT / 2, 0), x, z, 0, up), op);
    const disc = (color, x, z, r, op = 0.9, up = 0.0012) => add(color, place(new THREE.CircleGeometry(r * s, 28).rotateX(-Math.PI / 2), x, z, 0, up), op);
    const ringOf = (color, x, z, r0, r1, op = 0.95, up = 0.002) => add(color, place(new THREE.RingGeometry(r0 * s, r1 * s, 40).rotateX(-Math.PI / 2), x, z, 0, up), op);
    const roof = (color, x, z, w, l, h, rot, up) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 * s, 0); sh.lineTo(w / 2 * s, 0); sh.lineTo(0, h * s * LIFT); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: l * s, bevelEnabled: false }).translate(0, 0, -l * s / 2); add(color, place(g, x, z, rot, up)); };
    const safe = (fn) => { try { fn(); } catch (e) { /* dieses Merkmal hat die Ebene nicht */ } };

    // Ebene 1: Wasser, Feld, Wege, Häuser mit Dach, Türme, Ruinen, Tor, Lager, Steinkreis, Schrein, Landmarken, Bauten, Wald
    safe(() => { if (L.pond) disc(C.wasser, L.pond.x, L.pond.z, L.pond.r, 0.85, 0.0016); });
    safe(() => { const f = L.field; if (f) box(C.feld, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0.5, 0, 0, 0.9); });
    safe(() => { for (const p of L.paths || []) { const v = [], w = 1.5;   // Wege als helle Bänder, die dem Gelände folgen
        const pts = []; for (let i = 0; i < p.length - 1; i++) { const n = Math.max(1, Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 3)); for (let k = 0; k < n; k++) pts.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n]); } pts.push(p[p.length - 1]);
        for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * w, nz = (bx - ax) / l * w, a0 = P(ax - nx, az - nz, 0.0016), a1 = P(ax + nx, az + nz, 0.0016), b0 = P(bx - nx, bz - nz, 0.0016), b1 = P(bx + nx, bz + nz, 0.0016); v.push(a0.x, a0.y, a0.z, b0.x, b0.y, b0.z, a1.x, a1.y, a1.z, a1.x, a1.y, a1.z, b0.x, b0.y, b0.z, b1.x, b1.y, b1.z); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(C.weg, g, 0.9); } });
    safe(() => { for (const h of L.houses || []) { const w = h.w || 6, l = h.l || 6; const k = 1.6; box(C.wand, h.x, h.z, w * k, l * k, 4.6, h.rot || 0); roof(C.dach, h.x, h.z, (w + 0.8) * k, (l + 0.6) * k, 3.8, h.rot || 0, 4.6 * s * LIFT); } });
    safe(() => { for (const t of L.towers || []) { cyl(C.wand, t.x, t.z, 3.6, 3.2, 10, 12); cyl(C.dach, t.x, t.z, 4.3, 0.05, 4.6, 12, 10 * s * LIFT); } });
    safe(() => { if (L.tower) cyl(C.stein, L.tower.x, L.tower.z, 2.6, 2.0, 10, 8); });
    safe(() => { for (const r of L.ruins || []) { for (const [dx, dz, w, l, h] of [[-2.6, 0, 0.8, 6, 2.6], [2.6, 0.6, 0.8, 4.4, 1.6], [0, -2.9, 6, 0.8, 2.2]]) { const c = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0); box(C.stein, r.x + dx * c + dz * sn, r.z - dx * sn + dz * c, w, l, h, r.rot || 0); } } });
    safe(() => { const g = L.gate; if (g && L.level === 1) { const c = Math.cos(g.rot), sn = Math.sin(g.rot); for (const dx of [-3.2, 3.2]) box(C.mal, g.x + dx * c, g.z - dx * sn, 1.6, 1.6, 7, g.rot); box(C.mal, g.x, g.z, 8, 1.4, 1.4, g.rot, 7 * s * LIFT); } });
    safe(() => { const c = L.camp; if (c) { ringOf(C.boss, c.x, c.z, c.r - 0.9, c.r + 0.3); cyl(C.boss, c.x, c.z, 1.0, 0.1, 2.4, 8); } });
    safe(() => { const g = L.grove; if (g) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; cyl(C.stein, g.x + Math.cos(a) * 6.2, g.z + Math.sin(a) * 6.2, 0.5, 0.5, 3.2, 6); } disc(C.mal, g.x, g.z, 2, 0.9); } });
    safe(() => { const z = L.shrine; if (z) { box(C.mal, z.x, z.z, 3, 3, 0.6, z.rot || 0); cyl(C.mal, z.x, z.z, 0.6, 0.1, 3.4, 4, 0.6 * s * LIFT); } });
    safe(() => { for (const m of L.landmarks || []) { if (m.k === 'brunnen') { cyl(C.stein, m.x, m.z, 1.1, 1.1, 1.0, 10); cyl(C.wasser, m.x, m.z, 1.5, 0.1, 1.4, 4, 2.6 * s * LIFT); } else cyl(C.mal, m.x, m.z, 0.9, 0.3, 3.6, 5); } });
    safe(() => { for (const t of L.sets || []) { if (t.k === 'koppel') ringOf(C.feld, t.x, t.z, 5.6, 6.2); else if (t.k === 'saeulen' || t.k === 'stein') for (let i = 0; i < 5; i++) { const a = i * 1.257; cyl(C.stein, t.x + Math.cos(a) * 3.4, t.z + Math.sin(a) * 3.4, 0.6, 0.5, t.k === 'stein' ? 1.6 : 3, 6); } else cyl(C.wand, t.x, t.z, 1.3, 1.3, 1.1, 6); } });
    safe(() => { const tr = (L.trees || []).filter(t => Math.hypot(t.x, t.z) < L.R - 2); if (!tr.length) return; const im = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3 * s, 4.2 * s * LIFT, 5).translate(0, 2.1 * s * LIFT, 0), solid(C.wald, 0.9), tr.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      tr.forEach((t, i) => { const k = 0.8 + (t.s || 1) * 0.35; m4.compose(P(t.x, t.z), q, sc.set(k, k, k)); im.setMatrixAt(i, m4); }); im.renderOrder = 2042; im.frustumCulled = false; land.add(im); });
    // Ebene 3 (Mine): Schluchten, Gleise, Kammern, Wächterhalle, Eingang
    safe(() => { for (const p of L.pits || []) box(C.boss, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, p.x1 - p.x0, p.z1 - p.z0, 0.12, 0, 0.0005, 0.85); });
    safe(() => { if (L.level === 3) for (const q of L.rails || []) box(C.gleis, q.x, q.z, 0.7, 2.4, 0.18, q.rot || 0, 0.0008); });
    safe(() => { if (L.level === 3) for (const c of L.chambers || []) { const nd = L.nodes[c.n], hw = c.h * L.GS; for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(c.kind === 'station' ? C.dach : C.stein, nd.x + dx * (hw - 0.8), nd.z + dz * (hw - 0.8), 0.5, 0.5, 2.2, 6); } });
    safe(() => { if (L.level === 3 && L.arena) { ringOf(C.boss, L.arena.x, L.arena.z, L.arena.r - 1.2, L.arena.r - 0.4); for (const p of L.pillars || []) cyl(C.stein, p.x, p.z, 1.0, 0.8, 3.4, 6); } });
    safe(() => { if (L.level === 3 && L.entry) { const tz = L.hoehle?.zS ?? L.entry.z + 3.6; for (const dx of [-1.6, 1.6]) box(C.mal, L.entry.x + dx, tz, 0.7, 0.7, 3.2); box(C.mal, L.entry.x, tz, 4, 0.7, 0.6, 0, 3.2 * s * LIFT); } });
    // Ebene 2 (Frostschloss): See, Gletscherspalte mit Brücken, Siegel, Schloss mit Hofmauer, Türmen und Bergfried, Treppe, Eisnadeln, Zelte
    safe(() => { if (L.level !== 2) return; const k = L.lake; disc(C.wasser, k.x, k.z, k.r, 0.85, 0.0016);
      const cr = L.crevasse; box(C.boss, (cr.ax + cr.bx) / 2, (cr.az + cr.bz) / 2, cr.w, cr.len, 0.1, Math.atan2(cr.bx - cr.ax, cr.bz - cr.az), 0.0005, 0.85);
      for (const b of cr.bridges) box(C.weg, cr.ax + cr.ux * b * cr.len, cr.az + cr.uz * b * cr.len, 3.4, cr.w + 3.4, 0.3, Math.atan2(cr.nx, cr.nz), 0.001);
      for (const q of L.seals) { cyl(C.mal, q.x, q.z, 1.0, 0.3, 4.2, 6); ringOf(C.mal, q.x, q.z, 4.6, 5.3); }
      const Cs = L.castle; ringOf(C.stein, Cs.x, Cs.z, Cs.wallR - 0.8, Cs.wallR + 0.8, 0.95, 7.5 * s * LIFT * 0.0 + 0.002);
      for (const t of Cs.towers || []) { const h = t.big ? 12 : 13, r = t.big ? 2.4 : 1.6; cyl(C.wand, t.x, t.z, r, r, h, 8); cyl(C.dach, t.x, t.z, r * 1.25, 0.05, t.big ? 3 : 5, 8, h * s * LIFT); }
      box(C.wand, Cs.x, Cs.gate.z, 13, 2.6, 10); for (const sd of [-1, 1]) cyl(C.dach, Cs.x + sd * 4.6, Cs.gate.z, 1.2, 0.05, 4, 8, 10 * s * LIFT);
      box(C.wand, Cs.keep.x, Cs.keep.z, Cs.keep.w, Cs.keep.d, 16); cyl(C.wand, Cs.keep.x, Cs.keep.z, 2.4, 2.4, 22, 8); cyl(C.dach, Cs.keep.x, Cs.keep.z, 3, 0.05, 6, 8, 22 * s * LIFT);
      if (Cs.heart) cyl(C.mal, Cs.heart.x, Cs.heart.z, 1.2, 0.2, 4, 6);
      box(C.weg, Cs.stairs.x, (Cs.stairs.z0 + Cs.stairs.z1) / 2, Cs.stairs.w, Cs.stairs.z1 - Cs.stairs.z0, 0.4);
      const SP = { RF_Eisnadel: [1.2, 9], RF_Eisnadeln: [1.6, 6], RF_Gletscherfels: [2.6, 3.4], RF_Eisklippe: [3.6, 7] };
      for (const q of L.spires || []) { const d = SP[q.n]; if (d && Math.hypot(q.x, q.z) < L.R - 6) cyl(C.wasser, q.x, q.z, d[0] * q.s, 0.05, d[1] * q.s, 6); }
      for (const t of L.tents || []) cyl(C.dach, t.x, t.z, 1.8, 0.05, 3.2, 6); });
    // Ebene 4 (versunkene Wüste): Oase, Treibsand, Felssäulen, Pyramiden (die große mit Tor), Sonnensteine
    safe(() => { if (L.level !== 4) return; const o = L.oasis; disc(C.wasser, o.x, o.z, o.r, 0.85, 0.0016);
      for (const q of L.quick || []) disc(C.boss, q.x, q.z, q.r, 0.5, 0.0012);
      for (const c of L.columns || []) cyl(C.fels, c.x, c.z, c.r, c.r * 0.8, 14, 8);
      for (const p of L.pyramids || []) cyl(p.kind === 'gross' ? C.dach : C.wand, p.x, p.z, p.S * 0.62, 0.05, p.H * 0.5, 4);
      for (const q of L.relics || []) cyl(C.mal, q.x, q.z, 0.6, 0.2, 4.4, 6); });
    // Ebene 5 (Höllenschlund): Lavasee, Deckungen, Glutbecken, Bossplatz
    safe(() => { if (L.level === 5) { const g = new THREE.CircleGeometry(SIZE * 0.6, 48).rotateX(-Math.PI / 2).translate(0, -0.004, 0); add(C.lava, g, 0.4); } });
    safe(() => { if (L.level === 5) { for (const c of L.cover || []) cyl(C.fels, c.x, c.z, c.r, c.r * 0.7, c.h, 7); for (const p of L.pools || []) disc(C.lava, p.x, p.z, p.r, 0.95, 0.002); if (L.bossSpot) ringOf(C.boss, L.bossSpot.x, L.bossSpot.z, 5.4, 6.2); } });

    for (const b of bins.values()) { const g = mergeGeometries(b.list.map(q => { for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q; })); if (!g) continue; const m = new THREE.Mesh(g, solid(b.color, b.opacity)); m.renderOrder = b.opacity < 0.96 ? 2041 : 2043; m.frustumCulled = false; land.add(m); }
    // Ziel: Tor (Ebene 1), Portal bzw. Wächterhalle (Ebene 2), Schlosshof (Ebene 3), Bossplatz (Ebene 4)
    male?.weg(); { const W = wegmale(L); male = W ? new Malsatz(W) : null; if (male) group.add(male.mesh); }
    const gp = L.level === 1 ? L.gate : L.portal || L.arena || L.bossSpot; goal.visible = !!gp; if (gp) goal.position.copy(P(gp.x, gp.z, 0.004));
  }

  const tmp = new THREE.Vector3();
  return {
    group, get open() { return group.visible && !closing; },
    show(L, pos, fwd) { if (!L?.heightAt) return false; if (!M || M.L !== L) build(L); appear = 0; closing = false; first = true; group.visible = true; group.position.set(pos.x + fwd.x * 0.62, pos.y - 0.46, pos.z + fwd.z * 0.62); return true; },
    hide(now) { if (now) { group.visible = false; closing = false; } else if (group.visible) closing = true; },
    forget() { M = null; male?.weg(); male = null; group.visible = false; closing = false; },
    // self = { x, y, z (Kopf), yaw, fx, fz (Blick in der Ebene) }, others = [{ x, z }], chests = [{ x, z, opened }]
    // fog = { left (Sekunden bis zum Nebel), total, r (Radius der sicheren Zone, 0 = noch kein Nebel), x, z, aus } oder null
    update(dt, t, self, others, chests, fog = null) {
      if (!group.visible || !M) return;
      // auf- und zuklappen
      appear = Math.max(0, Math.min(1, appear + dt / (closing ? -0.22 : 0.55))); if (closing && appear <= 0) { group.visible = false; closing = false; return; }
      const e = 1 - Math.pow(1 - appear, 3); uni.uAppear.value = e; uni.uT.value = t;
      land.scale.set(1, Math.max(0.02, e), 1); marks.scale.setScalar(Math.max(0.001, Math.min(1, appear * 1.6 - 0.3))); frame.scale.setScalar(0.6 + 0.4 * e);
      // bleibt vor dem Spieler: weich nachgeführt, in der Höhe am Kopf ausgerichtet, nicht mitgedreht (Norden bleibt Norden)
      tmp.set(self.x + self.fx * 0.62, self.y - 0.46 + Math.sin(t * 1.3) * 0.004, self.z + self.fz * 0.62);
      if (first) { group.position.copy(tmp); first = false; } else group.position.lerp(tmp, 1 - Math.exp(-dt * 9));
      frame.getObjectByName('sweep').rotation.y = -t * 0.9;
      // du
      const mp = M.P(self.x, self.z, 0.006); me.position.copy(mp); uni.uMe.value.set(mp.x, mp.z);
      me.getObjectByName('arrow').rotation.y = self.yaw; me.getObjectByName('arrow').position.y = 0.022 + Math.sin(t * 3) * 0.003;
      const rg = me.getObjectByName('ring'), ph = (t * 0.9) % 1; rg.scale.setScalar(0.7 + ph * 1.5); rg.material.opacity = 0.95 * (1 - ph);
      male?.stelle((x, z) => M.P(x, z, 0), 0.025, () => Math.max(0, Math.min(1, appear * 1.6 - 0.3)), t, M.s || 0);
      // Truhen
      let n = 0;
      for (const c of chests) { if (c.opened) continue; let d = gold[n]; if (!d) { d = new THREE.Group(); const s0 = mk(dotGeo, mGold); s0.name = 's'; const h = mk(ringGeo, mGold); h.name = 'h'; const b = mk(beamGeo, mGoldSoft); b.scale.y = 0.05; d.add(s0, h, b); marks.add(d); gold.push(d); }
        d.visible = true; d.position.copy(M.P(c.x, c.z, 0.004)); const k = Math.sin(t * 3.2 + n * 1.7); d.getObjectByName('s').position.y = 0.014 + k * 0.004; d.getObjectByName('h').scale.setScalar(1 + k * 0.25); n++; }
      for (let i = n; i < gold.length; i++) gold[i].visible = false;
      others.forEach((o, i) => { let d = mates[i]; if (!d) { d = new THREE.Group(); const s0 = mk(dotGeo, mMate); s0.position.y = 0.014; d.add(s0, mk(ringGeo, mMate)); marks.add(d); mates.push(d); } d.visible = true; d.position.copy(M.P(o.x, o.z, 0.004)); });
      for (let i = others.length; i < mates.length; i++) mates[i].visible = false;
      if (goal.visible) { const g = goal.getObjectByName('gem'); g.rotation.y = t * 1.6; g.position.y = 0.05 + Math.sin(t * 2) * 0.005; }
      // Nebel-Timer
      timer.visible = !!fog && !fog.aus; fogRing.visible = fogDisc.visible = false;
      if (timer.visible) {
        timer.scale.setScalar(0.6 + 0.4 * e);
        const left = Math.max(0, fog.left), m = Math.floor(left / 60), sec = Math.floor(left % 60), mmss = `${m}:${String(sec).padStart(2, '0')}`;
        if (left > 0) {
          const col = left <= 60 ? '#ff5a4a' : left <= 300 ? '#ffc45a' : '#7fe4ff';
          tUni.uP.value = left / fog.total; tUni.uCol.value.set(col); tUni.uPulse.value = left <= 60 ? 1 : 0;
          drawTimer('NEBEL IN', mmss, left <= 60 ? 'Zum Boss – der Nebel kommt!' : left <= 300 ? 'Beeil dich' : '', col);
        } else {
          tUni.uP.value = 1; tUni.uCol.value.set('#ff4a3a'); tUni.uPulse.value = 1;
          drawTimer('NEBEL ZIEHT ZUM BOSS', fog.r > 0 ? `${Math.round(fog.r)} m` : '—', 'Bleib im roten Ring', '#ff5a4a');
          if (fog.r > 0 && fog.x != null) { const c0 = M.P(fog.x, fog.z, 0.006), c1 = M.P(fog.x + fog.r, fog.z, 0.006), rr = Math.max(0.004, c1.distanceTo(c0));
            fogRing.visible = fogDisc.visible = true; fogRing.position.copy(c0); fogRing.scale.setScalar(rr); fogDisc.position.copy(c0); fogDisc.position.y -= 0.001; fogDisc.scale.setScalar(rr);
            fogRing.material.opacity = 0.7 + 0.3 * Math.sin(t * 6); }
        }
        // Anzeige über dem fernen Kartenrand, zum Spieler gedreht und leicht zurückgeneigt
        const fl = Math.hypot(self.fx, self.fz) || 1, fx = self.fx / fl, fz = self.fz / fl;
        timerPanel.position.set(fx * (SIZE * 0.5), 0.13 + Math.sin(t * 1.7) * 0.003, fz * (SIZE * 0.5));
        timerPanel.rotation.set(0, 0, 0); timerPanel.rotation.y = Math.atan2(-fx, -fz); timerPanel.rotateX(-0.32);
      }
    },
  };
}
