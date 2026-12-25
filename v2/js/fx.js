import * as art from '../../sternensiegel/atelier.js';
import * as THREE from 'three';

// ---------- Partikelsystem (ein einziges Points-Objekt für alles) ----------
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const GLOW = glowTexture();

export class Particles {
  constructor(scene, max = 1800, size = 0.14) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.next = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.geo = geo;
    const mat = new THREE.PointsMaterial({ size, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
    // Funken direkt vor den Augen werden nicht größer als ein Viertel des Blickfelds: blendet nicht und spart auf der Brille Füllrate
    mat.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, scale * 0.5);\n#include <logdepthbuf_vertex>'); };
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -1000;
    this.lebt = 0; scene.add(this.points);
  }
  emit(p, count, color, { speed = 2, life = 0.8, gravity = 0, spread = 1, dir = null, drag = 1.5, jitter = 0 } = {}) {
    const c = color instanceof THREE.Color ? color : new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = this.next; this.next = (this.next + 1) % this.max; if (this.life[i] <= 0) this.lebt++;
      const i3 = i * 3;
      this.pos[i3] = p.x + (Math.random() - 0.5) * jitter;
      this.pos[i3 + 1] = p.y + (Math.random() - 0.5) * jitter;
      this.pos[i3 + 2] = p.z + (Math.random() - 0.5) * jitter;
      let vx = Math.random() * 2 - 1, vy = Math.random() * 2 - 1, vz = Math.random() * 2 - 1;
      const l = Math.hypot(vx, vy, vz) || 1;
      const s = speed * (0.3 + Math.random() * 0.7);
      vx = vx / l * s * spread; vy = vy / l * s * spread; vz = vz / l * s * spread;
      if (dir) { vx += dir.x * speed; vy += dir.y * speed; vz += dir.z * speed; }
      this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
      const v = 0.75 + Math.random() * 0.25;
      this.base[i3] = c.r * v; this.base[i3 + 1] = c.g * v; this.base[i3 + 2] = c.b * v;
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.4);
      this.grav[i] = gravity; this.drag[i] = drag;
    }
  }
  update(dt) {
    this.points.visible = this.lebt > 0; if (!this.lebt) return;   // nichts in der Luft: nichts rechnen, nichts hochladen
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      const i3 = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.lebt--; this.pos[i3 + 1] = -1000; this.col[i3] = this.col[i3 + 1] = this.col[i3 + 2] = 0; continue; }
      const k = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= k; this.vel[i3 + 1] = this.vel[i3 + 1] * k - this.grav[i] * dt; this.vel[i3 + 2] *= k;
      this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.col[i3] = this.base[i3] * f; this.col[i3 + 1] = this.base[i3 + 1] * f; this.col[i3 + 2] = this.base[i3 + 2] * f;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.lebt = 0; for (let i = 0; i < this.max; i++) this.pos[i * 3 + 1] = -1000; this.col.fill(0); }
}

// ---------- Text als Sprite (Schadenszahlen, Beschriftungen) ----------
export function textCanvas(lines, { width = 512, font = 48, color = '#fff', bg = null, stroke = '#000', align = 'center', pad = 16 } = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const lh = font * 1.25;
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.ceil(arr.length * lh + pad * 2);
  const g = c.getContext('2d');
  if(bg || font===52 || font===54){
    const h=c.height;c.width*=2;c.height*=2;g.scale(2,2);
    art.plate(g,2,2,width-4,h-4,17,'#0c1c30f5','#d8af73',3);
    art.plate(g,7,7,width-14,h-14,13,'','#588194',1);
  }
  g.font = `700 ${font}px Cinzel, Georgia, serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  arr.forEach((ln, i) => {
    const txt = typeof ln === 'string' ? ln : ln.t;
    const col = typeof ln === 'string' ? color : (ln.c || color);
    if (typeof ln !== 'string' && ln.f) g.font = `700 ${ln.f}px Cinzel, Georgia, serif`;
    const x = align === 'center' ? width / 2 : pad;
    const y = pad + lh * (i + 0.5);
    if (stroke) { g.lineWidth = font / 7; g.strokeStyle = stroke==="#000"?"#061527":stroke;g.lineJoin="round"; g.strokeText(txt, x, y,width-2*pad); }
    g.fillStyle=art.ink(col);g.fillText(txt,x,y,width-2*pad);
    g.font = `700 ${font}px Cinzel, Georgia, serif`;
  });
  return c;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function makeTextSprite(lines, opts = {}, worldHeight = 0.3) {
  const c = textCanvas(lines, opts);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(worldHeight * c.width / c.height, worldHeight, 1);
  s.userData.dispose = () => { tex.dispose(); mat.dispose(); };
  return s;
}

// Schwebende Zahlen
// Alle Zeichen werden einmal auf einen Bogen gemalt (weiß mit dunklem Rand). Jeder Text besteht aus Rechtecken in einem einzigen Netz:
// keine Leinwand und keine neue Textur je Treffer, das ruckelte im Kampf.
const ZEICHEN = ' 0123456789+-!?.,:;%/()&abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZäöüÄÖÜß–×', FONT = 64, ZH = 96;
function schriftbogen() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d'); g.font = `700 ${FONT}px Cinzel, Georgia, serif`; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = FONT / 7;
  const map = new Map(), rand = 8; let x = 0, y = 0;
  for (const z of ZEICHEN) { const w = g.measureText(z).width, b = Math.ceil(w) + rand * 2; if (x + b > c.width) { x = 0; y += ZH; } g.strokeStyle = '#061527'; g.strokeText(z, x + rand, y + ZH / 2); g.fillStyle = '#fff'; g.fillText(z, x + rand, y + ZH / 2); map.set(z, { w, b, u0: x / c.width, u1: (x + b) / c.width, v0: 1 - (y + ZH) / c.height, v1: 1 - y / c.height }); x += b; }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2; return { map, tex, rand };
}
export class FloatingTexts {
  constructor(scene, max = 420) {
    this.items = []; this.max = max; this.bogen = schriftbogen(); this.farbe = new THREE.Color();
    const geo = this.geo = new THREE.BufferGeometry(), attr = (n, k) => { const q = new THREE.BufferAttribute(new Float32Array(max * 4 * k), k).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, q); return q; };
    this.pos = attr('position', 3); this.off = attr('versatz', 2); this.uv = attr('uv', 2); this.col = attr('farbe', 4);
    const idx = new Uint16Array(max * 6); for (let i = 0; i < max; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: this.bogen.tex } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'attribute vec2 versatz; attribute vec4 farbe; varying vec2 vUv; varying vec4 vF; varying float vH; void main() { vUv = uv; vF = farbe; vH = versatz.y > 0.0 ? 1.0 : 0.0; vec4 p = modelViewMatrix * vec4(position, 1.0); p.xy += versatz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vF; varying float vH; void main() { vec4 t = texture2D(map, vUv); float hell = smoothstep(0.36, 0.64, vH); vec3 c = mix(vF.rgb * vec3(0.78, 0.62, 0.60), mix(vF.rgb, vec3(1.0), 0.16) * 1.12, hell); gl_FragColor = vec4(t.rgb * c, t.a * vF.a); if (gl_FragColor.a < 0.01) discard; \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false; this.mesh.matrixAutoUpdate = false; scene.add(this.mesh);
  }
  add(text, pos, color = '#fff', size = 0.32, life = 1.0) {
    const z = [...String(text)].map(c => this.bogen.map.get(c) || this.bogen.map.get(' ')); let w = 0; for (const c of z) w += c.w;
    this.farbe.set(art.ink(color)); this.items.push({ z, w, k: size / ZH, x: pos.x, y: pos.y, zz: pos.z, r: this.farbe.r, g: this.farbe.g, b: this.farbe.b, life, max: life, vy: 1.5, vx: /^[-+]?\d/.test(String(text)) ? (Math.random() - 0.5) * 0.9 : 0, dx: 0, gross: size > 0.42 ? 1 : 0 });
  }
  update(dt) {
    if (!this.items.length) { this.mesh.visible = false; return; }
    const P = this.pos.array, O = this.off.array, U = this.uv.array, F = this.col.array, rand = this.bogen.rand; let n = 0;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i]; it.life -= dt; it.y += it.vy * dt; it.vy *= Math.exp(-3.2 * dt); it.dx += it.vx * dt; it.vx *= Math.exp(-3 * dt); if (it.life <= 0) { this.items.splice(i--, 1); continue; }
      const alt = it.max - it.life, q0 = Math.min(1, alt / 0.24) - 1, sprung = 1 + 3.4 * q0 * q0 * q0 + 2.4 * q0 * q0 + (it.gross ? 0.10 * Math.exp(-alt * 5) * Math.sin(alt * 40) : 0), a = Math.min(1, it.life / it.max * 2.4), k = Math.max(0.05, sprung) * (0.82 + 0.18 * a) * it.k, h = ZH / 2 * k; let x = -it.w / 2;
      for (const c of it.z) {
        if (n >= this.max) break;
        const x0 = (x - rand) * k + it.dx, x1 = (x - rand + c.b) * k + it.dx; x += c.w;
        for (let e = 0; e < 4; e++) { const q = n * 4 + e; P[q * 3] = it.x; P[q * 3 + 1] = it.y; P[q * 3 + 2] = it.zz; O[q * 2] = e & 1 ? x1 : x0; O[q * 2 + 1] = e & 2 ? h : -h; U[q * 2] = e & 1 ? c.u1 : c.u0; U[q * 2 + 1] = e & 2 ? c.v1 : c.v0; F[q * 4] = it.r; F[q * 4 + 1] = it.g; F[q * 4 + 2] = it.b; F[q * 4 + 3] = a; }
        n++;
      }
    }
    for (const [q, k] of [[this.pos, 3], [this.off, 2], [this.uv, 2], [this.col, 4]]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4 * k); q.needsUpdate = true; }
    this.geo.setDrawRange(0, n * 6); this.mesh.visible = n > 0;
  }
  clear() { this.items = []; this.mesh.visible = false; }
}

// ---------- Strahlen (Blitz) & kurzlebige Meshes ----------
const UP = new THREE.Vector3(0, 1, 0);
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0);
export class Beams {
  constructor(scene) { this.scene = scene; this.items = []; }
  bolt(a, b, color, width = 0.035, life = 0.25, segments = 8, jag = 0.35) {
    const pts = [a.clone()];
    const d = b.clone().sub(a);
    for (let i = 1; i < segments; i++) {
      const p = a.clone().addScaledVector(d, i / segments);
      p.x += (Math.random() - 0.5) * jag; p.y += (Math.random() - 0.5) * jag; p.z += (Math.random() - 0.5) * jag;
      pts.push(p);
    }
    pts.push(b.clone());
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const g = new THREE.Group();
    for (let i = 0; i < pts.length - 1; i++) {
      for (const [m, w] of [[mat, width * 2.5], [core, width]]) {
        const seg = new THREE.Mesh(beamGeo, m);
        const dir = pts[i + 1].clone().sub(pts[i]);
        seg.position.copy(pts[i]);
        seg.scale.set(w, dir.length(), w);
        seg.quaternion.setFromUnitVectors(UP, dir.normalize());
        g.add(seg);
      }
    }
    this.scene.add(g);
    this.items.push({ g, life, max: life, mats: [mat, core] });
  }
  mesh(obj, life, onUpdate) { this.scene.add(obj); this.items.push({ g: obj, life, max: life, onUpdate }); }
  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      const f = Math.max(0, it.life / it.max);
      if (it.mats) for (const m of it.mats) m.opacity = f;
      it.onUpdate?.(it.g, 1 - f, dt);
      if (it.life <= 0) {
        this.scene.remove(it.g);
        it.mats?.forEach(m => m.dispose());
        this.items.splice(i, 1);
      }
    }
  }
  clear() { for (const it of this.items) this.scene.remove(it.g); this.items = []; }
}
