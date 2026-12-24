// Anfassen im Schloss: Worauf der Stab zeigt (oder was die Hand berührt), das bekommt ein Schildchen, und der rechte Abzug löst es aus.
// Ein Ding: { id, raum, p: Punkt oder Funktion, r: Halbmesser, weite: ab wann es ansprechbar ist, text: Schildtext oder Funktion, tu(o, d), geteilt: Mitspieler sehen es auch }
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PU = V(), A = V();
function schrift(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
const umbruch = (g, s, w) => { const Z = []; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (l && g.measureText(n).width > w) { Z.push(l); l = q; } else l = n; } Z.push(l); return Z; };

export class Dinge {
  constructor(group, { vr = () => false } = {}) {
    this.L = []; this.group = group; this.vr = vr; this.ziel = null; this.punkt = V(); this.an = 0; this.gezeigt = '';
    this.tex = schrift(768, 128); this.schild = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.schild.renderOrder = 2220; this.schild.visible = false; this.schild.raycast = () => {}; group.add(this.schild);
    // Fünkchen über allem, was sich in der Nähe anfassen lässt
    const N = 28, pos = new Float32Array(N * 3), kr = new Float32Array(N), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('kraft', new THREE.BufferAttribute(kr, 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.punkte = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 900 } }, vertexShader: 'attribute float kraft; varying float vK; uniform float t, h; void main(){ vK = kraft; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(44.0, h * projectionMatrix[1][1] * (0.055 + 0.014 * sin(t * 2.6 + position.x * 5.0 + position.z * 3.0)) / -p.z); }', fragmentShader: 'varying float vK; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q), s = exp(-abs(q.x) * 16.0) * exp(-abs(q.y) * 3.4) + exp(-abs(q.y) * 16.0) * exp(-abs(q.x) * 3.4) + exp(-r * 38.0) * 0.8 + exp(-r * 7.0) * 0.16; gl_FragColor = vec4(vec3(1.0, 0.86, 0.50) * s * vK * smoothstep(1.0, 0.7, r), 1.0); }' })); this.punkte.frustumCulled = false; this.punkte.renderOrder = 12; this.punkte.raycast = () => {}; group.add(this.punkte);
    // Sprechblasen und Meldungen
    this.blasen = Array.from({ length: 4 }, () => { const tex = schrift(1024, 256), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.renderOrder = 2215; s.visible = false; s.raycast = () => {}; group.add(s); return { s, tex, t: 0, dauer: 1, p: V(), folgt: null }; });
  }
  neu(d) { const q = { weite: 3.2, r: 0.3, funke: true, ...d }; this.L.push(q); return q; }
  ort(d) { return typeof d.p === 'function' ? d.p() : d.p; }
  // Text schwebt über einem Punkt (Sprechblase); folgt: Funktion mit der Lage
  sag(text, p, { dauer = 4, farbe = '#fff3d4', gross = 1, folgt = null, titel = '', id = '' } = {}) {
    let b = this.blasen.find(q => q.schluessel && q.schluessel === (id || titel || text) && q.t > 0) || this.blasen.find(q => q.t <= 0) || this.blasen.reduce((a, q) => q.t < a.t ? q : a); b.schluessel = id || titel || text; b.t = b.dauer = dauer; b.p.copy(p); b.folgt = folgt; const c = b.tex.image, g = c.getContext('2d'); g.clearRect(0, 0, 1024, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const px = titel ? 40 : 46; g.font = `600 ${px}px "Alegreya Sans", system-ui, sans-serif`; const Z = umbruch(g, text, 900).slice(0, 3), lh = px * 1.16, hoch = Z.length * lh + (titel ? 50 : 0) + 34, breit = Math.min(1010, Math.max(...Z.map(z => g.measureText(z).width), titel ? 360 : 0) + 74), x0 = 512 - breit / 2, y0 = 128 - hoch / 2;
    g.fillStyle = 'rgba(16,11,26,0.86)'; g.strokeStyle = 'rgba(232,184,96,0.85)'; g.lineWidth = 4; g.beginPath(); g.roundRect(x0, y0, breit, hoch, 26); g.fill(); g.stroke(); let y = y0 + 17; if (titel) { g.font = '700 38px "Cormorant Garamond", "Alegreya Sans", serif'; g.fillStyle = farbe; g.fillText(titel, 512, y + 22); y += 50; g.font = `600 ${px}px "Alegreya Sans", system-ui, sans-serif`; } g.fillStyle = titel ? '#f2ecff' : farbe; for (const z of Z) { g.fillText(z, 512, y + lh / 2); y += lh; } b.tex.needsUpdate = true; b.s.scale.set(1.5 * gross, 0.375 * gross, 1); b.s.visible = true;
  }
  still(titel) { for (const b of this.blasen) if (!titel || b.schluessel === titel) b.t = Math.min(b.t, 0.3); }
  // Zeiger: Strahl o, d; kopf: Betrachter; S: sichtbare Räume. Gibt den Punkt zurück oder null
  // Berühren geht vor, aber nur auf Handbreite: sonst fängt ein großes Ding neben einem jede Zeigerichtung ab
  zeige(o, d, kopf, raum) {
    let best = null, bw = 1e9; for (const q of this.L) {
      if (q.raum !== raum && !(q.auch?.includes(raum)) || q.kann && !q.kann()) continue; const p = this.ort(q); if (!p) continue; const weit = kopf.distanceTo(p); if (weit > q.weite) continue; const hand = o.distanceTo(p); A.subVectors(p, o); const t = A.dot(d); let w;
      const nah = Math.min(q.r, 0.3); if (hand < nah + 0.06) w = hand / nah - 2; else { if (t <= 0) continue; const quer = Math.sqrt(Math.max(0, A.lengthSq() - t * t)), R = q.r + t * 0.022; if (quer > R) continue; w = quer / R + t * 0.12; } if (w < bw) { bw = w; best = q; }
    }
    if (best !== this.ziel) { this.ziel = best; } if (!best) return null; const p = this.ort(best); return this.punkt.copy(p);
  }
  drueck(o, d) { const q = this.ziel; if (!q) return false; q.tu(o, d); this.gezeigt = ''; return true; }
  update(dt, t, cam, raum) {
    const q = this.ziel; this.an += ((q ? 1 : 0) - this.an) * Math.min(1, dt * 12); if (q) { const s = typeof q.text === 'function' ? q.text() : q.text; if (s !== this.gezeigt) { this.gezeigt = s; this.male(s); } const p = this.ort(q); if (p) { PU.copy(p); PU.y += (q.hoch ?? q.r * 0.8) + 0.16; this.schild.position.copy(PU); } } const nah = this.schild.position.distanceTo(cam), gr = THREE.MathUtils.clamp(nah * 0.42, 0.42, 1.5) * (0.6 + 0.4 * this.an); this.schild.visible = this.an > 0.02; this.schild.material.opacity = this.an; this.schild.scale.set(gr, gr / 6, 1);
    const P = this.punkte.geometry.attributes.position, K = this.punkte.geometry.attributes.kraft; let n = 0; for (const d of this.L) { if (n >= 28) break; if (!d.funke || d === q || d.raum !== raum || d.kann && !d.kann()) continue; const p = this.ort(d); if (!p) continue; const w = cam.distanceTo(p); if (w > 6) continue; P.setXYZ(n, p.x, p.y + (d.hoch ?? d.r * 0.8) + 0.05 + Math.sin(t * 1.7 + p.x * 3) * 0.02, p.z); K.setX(n++, THREE.MathUtils.smoothstep(6 - w, 0, 2.5) * 0.7); } this.punkte.geometry.setDrawRange(0, n); this.punkte.visible = n > 0; if (n) { P.needsUpdate = K.needsUpdate = true; } this.punkte.material.uniforms.t.value = t;
    for (const b of this.blasen) { if (b.t <= 0) { b.s.visible = false; continue; } b.t -= dt; const f = b.folgt?.(); if (f) b.p.copy(f); const k = Math.min(1, b.t / 0.35, (b.dauer - b.t) / 0.2 + 0.1); b.s.material.opacity = k; b.s.position.copy(b.p); b.s.position.y += Math.sin(t * 1.3 + b.dauer) * 0.012 + (1 - k) * 0.05; const w = b.p.distanceTo(cam), m = THREE.MathUtils.clamp(w / 2.4, 0.55, 2.2); b.s.scale.set(1.5 * m, 0.375 * m, 1); }
  }
  male(s) {
    const c = this.tex.image, g = c.getContext('2d'); g.clearRect(0, 0, 768, 128); g.textBaseline = 'middle'; const taste = this.vr() ? 'Abzug' : 'Klick'; g.font = '700 34px "Alegreya Sans", system-ui, sans-serif'; const tb = g.measureText(taste).width + 34; let px = 46; g.font = `600 ${px}px "Alegreya Sans", system-ui, sans-serif`; while (g.measureText(s).width > 700 - tb && px > 24) { px -= 2; g.font = `600 ${px}px "Alegreya Sans", system-ui, sans-serif`; } const sb = g.measureText(s).width, w = tb + sb + 58, x = 384 - w / 2;
    g.fillStyle = 'rgba(14,10,24,0.82)'; g.strokeStyle = 'rgba(232,184,96,0.9)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x, 22, w, 84, 42); g.fill(); g.stroke(); g.fillStyle = '#e8b860'; g.beginPath(); g.roundRect(x + 14, 38, tb, 52, 26); g.fill(); g.fillStyle = '#1a1020'; g.font = '700 34px "Alegreya Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(taste, x + 14 + tb / 2, 66); g.fillStyle = '#fff6e2'; g.textAlign = 'left'; g.font = `600 ${px}px "Alegreya Sans", system-ui, sans-serif`; g.fillText(s, x + tb + 30, 66); this.tex.needsUpdate = true;
  }
}
