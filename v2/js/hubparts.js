// Bauteile für das Schloss: gemalte Texturen (Dielen, Bodenmosaik, Teppiche, Gemälde, Schilder), Relief aus Bildern, Kaminfeuer.
import * as THREE from 'three';
import { makeRng } from './rng.js';
import { RUNES, drawRune } from './runes.js';

export function canvasTex(w, h, fn, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Relief (Normal-Map) aus der Helligkeit eines Bildes: dunkle Fugen liegen tiefer. Passt zu derselben UV-Belegung wie das Bild.
export function normalFrom(tex, strength = 2.2) {
  const img = tex?.image; if (!img || !img.width) return null;
  try {
    const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    const src = g.getImageData(0, 0, w, h), s = src.data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (s[i * 4] * 0.3 + s[i * 4 + 1] * 0.59 + s[i * 4 + 2] * 0.11) / 255;
    const out = g.createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const xl = (x + w - 1) % w, xr = (x + 1) % w, yu = (y + h - 1) % h, yd = (y + 1) % h;
      const dx = (L[y * w + xr] - L[y * w + xl]) * strength, dy = (L[yd * w + x] - L[yu * w + x]) * strength, il = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      o[i] = (-dx * il * 0.5 + 0.5) * 255; o[i + 1] = (-dy * il * 0.5 + 0.5) * 255; o[i + 2] = (il * 0.5 + 0.5) * 255; o[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.flipY = tex.flipY; t.repeat.copy(tex.repeat); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace;
    return t;
  } catch (e) { return null; }
}

// ---------------------------------------------------------------- Dielen: kachelbare Holztextur mit Fugen, Maserung und Nägeln
export function plankTexture(seed = 5, { tone = [150, 104, 62], rows = 8, size = 1024 } = {}) {
  const r = makeRng(seed);
  return canvasTex(size, size, (g, W, H) => {
    const rh = H / rows;
    for (let k = 0; k < rows; k++) {
      const y0 = k * rh; let x = -r() * W * 0.5;
      while (x < W) {
        const len = W * (0.35 + r() * 0.4), sh = 0.78 + r() * 0.36, cr = tone[0] * sh, cg = tone[1] * sh * (0.96 + r() * 0.08), cb = tone[2] * sh;
        for (const ox of [0, -W, W]) { g.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`; g.fillRect(x + ox, y0, len, rh); }
        // Maserung: feine, leicht wellige Linien
        for (let i = 0; i < 26; i++) {
          const yy = y0 + 3 + r() * (rh - 6), amp = 1 + r() * 3.5, ph = r() * 6.28, f = 1 + Math.floor(r() * 3), dark = r() < 0.7;
          g.strokeStyle = dark ? `rgba(40,22,10,${0.05 + r() * 0.12})` : `rgba(255,220,170,${0.04 + r() * 0.07})`; g.lineWidth = 0.8 + r() * 1.4;
          for (const ox of [0, -W, W]) { g.beginPath(); for (let px = 0; px <= len; px += 12) { const yv = yy + Math.sin((x + px) / W * Math.PI * 2 * f * 2 + ph) * amp; if (px === 0) g.moveTo(x + ox + px, yv); else g.lineTo(x + ox + px, yv); } g.stroke(); }
        }
        if (r() < 0.45) { const kx = x + len * (0.2 + r() * 0.6), ky = y0 + rh * (0.3 + r() * 0.4), kr = 4 + r() * 7; for (const ox of [0, -W, W]) { const gr = g.createRadialGradient(kx + ox, ky, 1, kx + ox, ky, kr * 2); gr.addColorStop(0, 'rgba(40,20,8,0.6)'); gr.addColorStop(1, 'rgba(40,20,8,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(kx + ox, ky, kr * 2.2, kr, 0, 0, 7); g.fill(); } }
        // Stoßfuge und Nägel am Brettende
        for (const ox of [0, -W, W]) { g.fillStyle = 'rgba(18,10,5,0.85)'; g.fillRect(x + ox + len - 2, y0, 3, rh); g.fillStyle = 'rgba(30,24,22,0.9)'; for (const ny of [0.25, 0.75]) { g.beginPath(); g.arc(x + ox + len - 12, y0 + rh * ny, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(x + ox + 10, y0 + rh * ny, 2.6, 0, 7); g.fill(); } }
        x += len;
      }
      g.fillStyle = 'rgba(14,8,4,0.9)'; g.fillRect(0, y0 - 1.5, W, 3.5); g.fillStyle = 'rgba(255,230,190,0.10)'; g.fillRect(0, y0 + 2, W, 1.5);
    }
  }, { repeat: true });
}

// ---------------------------------------------------------------- Bodenmosaik der Halle: Steinringe, Sternrose, Runenkranz
export function mosaicTexture() {
  const r = makeRng(31);
  return canvasTex(2048, 2048, (g, W) => {
    const c = W / 2, R = W / 2;
    const disc = (rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, rad, 0, 7); g.fill(); };
    const ring = (r0, r1, n, cols, off = 0) => { for (let i = 0; i < n; i++) { const a0 = (i + off) / n * Math.PI * 2, a1 = (i + 1 + off) / n * Math.PI * 2; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(c, c, r1, a0, a1); g.arc(c, c, r0, a1, a0, true); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(30,24,20,0.75)'; g.lineWidth = 4; for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); } for (const rr of [r0, r1]) { g.beginPath(); g.arc(c, c, rr, 0, 7); g.stroke(); } };
    disc(R, '#6a6258');
    ring(R * 0.90, R * 0.995, 48, ['#8a8070', '#7c7466', '#948a78']);
    ring(R * 0.80, R * 0.90, 36, ['#2e3a52', '#36445e'], 0.5);
    ring(R * 0.60, R * 0.80, 24, ['#b8a888', '#a89878', '#c4b494']);
    ring(R * 0.50, R * 0.60, 30, ['#3a2a4a', '#44325a'], 0.5);
    ring(R * 0.24, R * 0.50, 16, ['#c8b898', '#b4a484']);
    disc(R * 0.24, '#2a3450');
    // Messingbänder
    g.strokeStyle = '#c9a240'; for (const [rr, lw] of [[0.995, 10], [0.90, 9], [0.80, 9], [0.60, 9], [0.50, 9], [0.24, 10]]) { g.lineWidth = lw; g.beginPath(); g.arc(c, c, R * rr - lw / 2, 0, 7); g.stroke(); }
    // Sternrose mit 16 Zacken (abwechselnd lang und kurz, je zwei Hälften hell und dunkel)
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, long = i % 2 === 0, tip = R * (long ? (i % 4 === 0 ? 0.49 : 0.42) : 0.34), w = 0.2;
      for (const s of [-1, 1]) { g.fillStyle = s < 0 ? (long ? '#e8d8a8' : '#c9a240') : (long ? '#8a6a20' : '#6a5a3a'); g.beginPath(); g.moveTo(c + Math.cos(a) * tip, c + Math.sin(a) * tip); g.lineTo(c + Math.cos(a + s * w) * R * 0.12, c + Math.sin(a + s * w) * R * 0.12); g.lineTo(c, c); g.closePath(); g.fill(); }
    }
    disc(R * 0.075, '#c9a240'); disc(R * 0.055, '#1e2a44');
    // Runenkranz: die Runen der Zauber im breiten Ring
    const ids = Object.keys(RUNES);
    for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2, rr = R * 0.70, s = R * 0.105; g.save(); g.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr); g.rotate(a + Math.PI / 2); drawRune(g, ids[(i * 5 + 7) % ids.length], -s / 2, -s / 2, s, 'rgba(60,40,24,0.85)', 0.085); g.restore(); }
    // kleine Rauten im dunklen Ring
    for (let i = 0; i < 36; i++) { const a = (i + 0.5) / 36 * Math.PI * 2, rr = R * 0.85, s = R * 0.022; g.save(); g.translate(c + Math.cos(a) * rr, c + Math.sin(a) * rr); g.rotate(a); g.fillStyle = '#c9a240'; g.beginPath(); g.moveTo(-s * 1.5, 0); g.lineTo(0, s); g.lineTo(s * 1.5, 0); g.lineTo(0, -s); g.closePath(); g.fill(); g.restore(); }
    // Körnung und feine Adern im Stein
    for (let i = 0; i < 26000; i++) { const x = r() * W, y = r() * W; g.fillStyle = r() < 0.5 ? `rgba(255,245,225,${0.03 + r() * 0.06})` : `rgba(20,14,10,${0.04 + r() * 0.08})`; g.fillRect(x, y, 1 + r() * 3, 1 + r() * 3); }
    g.lineWidth = 1.2; for (let i = 0; i < 260; i++) { let x = r() * W, y = r() * W; g.strokeStyle = `rgba(30,22,16,${0.06 + r() * 0.1})`; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  });
}

// ---------------------------------------------------------------- Teppiche
// colors: [Grund, Rand, Muster, Akzent]
export function rugTexture(colors, { round = false, seed = 1 } = {}) {
  const [bg, edge, pat, acc] = colors, r = makeRng(seed);
  if (round) return canvasTex(1024, 1024, (g, W) => {
    const c = W / 2; g.clearRect(0, 0, W, W);
    const disc = (rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, rad, 0, 7); g.fill(); };
    disc(508, edge); disc(486, acc); disc(470, bg); disc(372, pat); disc(360, bg); disc(214, acc); disc(202, edge);
    g.strokeStyle = acc; g.lineWidth = 5;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 222, c + Math.sin(a) * 222); g.quadraticCurveTo(c + Math.cos(a + 0.13) * 300, c + Math.sin(a + 0.13) * 300, c + Math.cos(a + 0.26) * 352, c + Math.sin(a + 0.26) * 352); g.stroke(); g.fillStyle = pat; g.beginPath(); g.arc(c + Math.cos(a + 0.13) * 420, c + Math.sin(a + 0.13) * 420, 16, 0, 7); g.fill(); g.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.fillStyle = i % 2 ? acc : pat; g.beginPath(); g.moveTo(c + Math.cos(a) * 190, c + Math.sin(a) * 190); g.lineTo(c + Math.cos(a + 0.3) * 60, c + Math.sin(a + 0.3) * 60); g.lineTo(c, c); g.lineTo(c + Math.cos(a - 0.3) * 60, c + Math.sin(a - 0.3) * 60); g.closePath(); g.fill(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,220' : '0,0,0'},${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * W, 2, 2); }
  });
  return canvasTex(512, 768, (g, W, H) => {
    g.fillStyle = edge; g.fillRect(0, 0, W, H); g.fillStyle = acc; g.fillRect(16, 26, W - 32, H - 52); g.fillStyle = bg; g.fillRect(26, 36, W - 52, H - 72);
    g.strokeStyle = pat; g.lineWidth = 6; g.strokeRect(46, 56, W - 92, H - 112);
    // Zackenborte
    g.fillStyle = pat; for (let i = 0; i < 14; i++) { for (const [yy, s] of [[60, 1], [H - 60, -1]]) { g.beginPath(); g.moveTo(50 + i * 30, yy); g.lineTo(65 + i * 30, yy + s * 22); g.lineTo(80 + i * 30, yy); g.closePath(); g.fill(); } }
    // Mittelmedaillon und Eckmotive
    const cx = W / 2, cy = H / 2; g.fillStyle = acc; g.beginPath(); g.moveTo(cx, cy - 190); g.lineTo(cx + 130, cy); g.lineTo(cx, cy + 190); g.lineTo(cx - 130, cy); g.closePath(); g.fill();
    g.fillStyle = edge; g.beginPath(); g.moveTo(cx, cy - 150); g.lineTo(cx + 100, cy); g.lineTo(cx, cy + 150); g.lineTo(cx - 100, cy); g.closePath(); g.fill();
    g.fillStyle = pat; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? 34 : 78; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 1.3); } g.closePath(); g.fill();
    for (const [x, y] of [[110, 150], [W - 110, 150], [110, H - 150], [W - 110, H - 150]]) { g.fillStyle = pat; g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + 34, y); g.lineTo(x, y + 46); g.lineTo(x - 34, y); g.closePath(); g.fill(); g.fillStyle = acc; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    g.strokeStyle = acc; g.lineWidth = 3; for (const yy of [230, H - 230]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(90 + i * 83, yy, 22, 0, 7); g.stroke(); }
    // Fransen an den kurzen Seiten
    g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; for (let x = 8; x < W; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 4, 22); g.moveTo(x, H); g.lineTo(x + (r() - 0.5) * 4, H - 22); g.stroke(); }
    for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,240,220' : '0,0,0'},${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 2); }
  });
}

// ---------------------------------------------------------------- Gemälde
export function paintingTexture(kind, seed = 1) {
  const r = makeRng(seed + 40), wide = kind !== 'portrait' && kind !== 'sterne';
  return canvasTex(wide ? 512 : 384, wide ? 384 : 512, (g, W, H) => {
    const grad = (a, b, y0 = 0, y1 = H) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    const hills = (y, amp, col, f = 1) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / W * 6.28 * f + seed) * amp + Math.sin(x / W * 17 * f + seed * 2) * amp * 0.3); g.lineTo(W, H); g.closePath(); g.fill(); };
    if (kind === 'wiese') {
      g.fillStyle = grad('#6aa8e8', '#cfe6f4'); g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,250,220,0.95)'; g.beginPath(); g.arc(W * 0.74, H * 0.24, 30, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(60 + i * 100 + r() * 30, 60 + r() * 60, 46, 14, 0, 0, 7); g.fill(); }
      hills(H * 0.56, 22, '#5a9a48'); hills(H * 0.68, 18, '#4a8a3a', 1.6); hills(H * 0.82, 12, '#3a7a2e', 2.3);
      g.fillStyle = '#6a6258'; g.fillRect(W * 0.2, H * 0.34, 30, 100); g.beginPath(); g.moveTo(W * 0.2 - 8, H * 0.34); g.lineTo(W * 0.2 + 15, H * 0.24); g.lineTo(W * 0.2 + 38, H * 0.34); g.closePath(); g.fillStyle = '#8a3a2a'; g.fill();
      for (let i = 0; i < 14; i++) { const x = r() * W, y = H * 0.6 + r() * H * 0.3; g.fillStyle = '#2e5a24'; g.beginPath(); g.arc(x, y, 9 + r() * 8, 0, 7); g.fill(); g.fillStyle = '#4a3420'; g.fillRect(x - 2, y + 6, 4, 12); }
    } else if (kind === 'mine') {
      g.fillStyle = grad('#0c1420', '#1a2c3a'); g.fillRect(0, 0, W, H);
      g.fillStyle = '#05080c'; g.beginPath(); g.moveTo(W * 0.3, H); g.lineTo(W * 0.3, H * 0.45); g.quadraticCurveTo(W * 0.5, H * 0.18, W * 0.7, H * 0.45); g.lineTo(W * 0.7, H); g.closePath(); g.fill();
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 14; g.beginPath(); g.moveTo(W * 0.28, H); g.lineTo(W * 0.3, H * 0.4); g.lineTo(W * 0.7, H * 0.4); g.lineTo(W * 0.72, H); g.stroke();
      g.strokeStyle = '#8a8a90'; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W * 0.5 + s * 60, H); g.lineTo(W * 0.5 + s * 12, H * 0.55); g.stroke(); }
      const gl = g.createRadialGradient(W * 0.5, H * 0.5, 2, W * 0.5, H * 0.5, 120); gl.addColorStop(0, 'rgba(120,255,220,0.9)'); gl.addColorStop(1, 'rgba(120,255,220,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(140,230,255,0.8)'; const x = r() * W, y = r() * H * 0.9; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 4, y); g.lineTo(x, y + 9); g.lineTo(x - 4, y); g.closePath(); g.fill(); }
    } else if (kind === 'lava') {
      g.fillStyle = grad('#1a0806', '#4a140a'); g.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { const x = 30 + i * 74 + r() * 20, w = 16 + r() * 16; g.fillStyle = grad('#ffb030', '#ff4a10', 0, H * 0.7); g.fillRect(x, 0, w, H * (0.5 + r() * 0.2)); }
      g.fillStyle = grad('#ff8a20', '#ffd060', H * 0.68, H); g.fillRect(0, H * 0.7, W, H * 0.3);
      g.fillStyle = '#1c1210'; g.beginPath(); g.ellipse(W * 0.5, H * 0.78, 150, 30, 0, 0, 7); g.fill();
      g.fillStyle = '#2a1a16'; for (let i = 0; i < 6; i++) g.fillRect(W * 0.3 + i * 40, H * 0.5 + r() * 30, 22, H * 0.28);
    } else if (kind === 'schloss') {
      g.fillStyle = grad('#0e1436', '#3a2a5a'); g.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,230,${0.4 + r() * 0.6})`; g.fillRect(r() * W, r() * H * 0.7, 2, 2); }
      g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(W * 0.78, H * 0.22, 34, 0, 7); g.fill(); g.fillStyle = '#0e1436'; g.beginPath(); g.arc(W * 0.81, H * 0.2, 30, 0, 7); g.fill();
      hills(H * 0.74, 16, '#141a2e'); g.fillStyle = '#0a0e1c';
      for (const [x, w, h] of [[0.3, 50, 150], [0.42, 80, 110], [0.56, 44, 180], [0.66, 60, 96]]) { g.fillRect(W * x, H * 0.76 - h, w, h); g.beginPath(); g.moveTo(W * x - 6, H * 0.76 - h); g.lineTo(W * x + w / 2, H * 0.76 - h - w * 0.9); g.lineTo(W * x + w + 6, H * 0.76 - h); g.closePath(); g.fill(); }
      g.fillStyle = '#ffd060'; for (let i = 0; i < 16; i++) g.fillRect(W * 0.31 + r() * W * 0.42, H * 0.76 - 20 - r() * 130, 5, 8);
    } else if (kind === 'sterne') {
      g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(70,50,30,0.5)'; g.lineWidth = 1.5;
      for (const rr of [60, 110, 160]) { g.beginPath(); g.arc(W / 2, H / 2, rr, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a) * 170, H / 2 + Math.sin(a) * 170); g.stroke(); }
      g.strokeStyle = '#3a2a5a'; g.lineWidth = 2.5; g.fillStyle = '#3a2a5a';
      for (let k = 0; k < 7; k++) { let x = 60 + r() * (W - 120), y = 70 + r() * (H - 140); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { g.fillRect(x - 4, y - 4, 8, 8); x += (r() - 0.5) * 90; y += (r() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); g.fillRect(x - 4, y - 4, 8, 8); }
    } else { // Bildnis: Gestalt mit Spitzhut vor dunklem Grund
      g.fillStyle = grad(['#3a2030', '#20303a', '#2a2a1e'][seed % 3], '#0e0a0c'); g.fillRect(0, 0, W, H);
      const robe = ['#7a2a2a', '#2a4a7a', '#2f6a3a', '#5a2a6a'][seed % 4];
      g.fillStyle = robe; g.beginPath(); g.moveTo(W * 0.14, H); g.quadraticCurveTo(W * 0.2, H * 0.6, W * 0.5, H * 0.56); g.quadraticCurveTo(W * 0.8, H * 0.6, W * 0.86, H); g.closePath(); g.fill();
      g.fillStyle = '#e0b890'; g.beginPath(); g.ellipse(W * 0.5, H * 0.45, 46, 56, 0, 0, 7); g.fill();
      g.fillStyle = seed % 2 ? '#d8d8e0' : '#5a3a20'; g.beginPath(); g.moveTo(W * 0.5 - 44, H * 0.5); g.quadraticCurveTo(W * 0.5, H * 0.78, W * 0.5 + 44, H * 0.5); g.quadraticCurveTo(W * 0.5, H * 0.58, W * 0.5 - 44, H * 0.5); g.fill();
      g.fillStyle = robe; g.beginPath(); g.moveTo(W * 0.5 - 100, H * 0.38); g.lineTo(W * 0.5 + 100, H * 0.38); g.lineTo(W * 0.5 + 54, H * 0.33); g.lineTo(W * 0.5 + 16, H * 0.08); g.lineTo(W * 0.5 - 52, H * 0.33); g.closePath(); g.fill();
      g.fillStyle = '#c9a240'; g.fillRect(W * 0.5 - 54, H * 0.33, 108, 12); g.fillStyle = '#1a1418'; g.fillRect(W * 0.5 - 22, H * 0.43, 9, 6); g.fillRect(W * 0.5 + 13, H * 0.43, 9, 6);
    }
    // Pinselstruktur und Firnis
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,245,220' : '0,0,0'},${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 3 + r() * 5, 1.5); }
  });
}

export function signTexture(text, { sub = '' } = {}) {
  return canvasTex(768, 192, (g, W, H) => {
    g.fillStyle = '#2a1c12'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9a227'; g.lineWidth = 10; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
    g.font = `700 ${sub ? 70 : 84}px "Cinzel", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe2a0'; g.fillText(text, W / 2, sub ? H * 0.4 : H / 2 + 5);
    if (sub) { g.font = '500 38px "Alegreya Sans", "Segoe UI", sans-serif'; g.fillStyle = '#d8c8a0'; g.fillText(sub, W / 2, H * 0.74); }
  });
}

// ---------------------------------------------------------------- Kaminfeuer: drei gekreuzte Flächen mit bewegten Flammen
export function makeFire(w = 1.2, h = 1.1) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU; varying float vS; void main(){ vU = uv; vS = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec2 vU;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
      float fb(vec2 p){ return n2(p) * 0.6 + n2(p * 2.1) * 0.28 + n2(p * 4.3) * 0.12; }
      void main(){ vec2 u = vU; float x = (u.x - 0.5) * 2.0;
        float n = fb(vec2(u.x * 3.2, u.y * 2.4 - t * 1.7)), m = fb(vec2(u.x * 6.5 + 4.0, u.y * 4.6 - t * 2.9));
        float width = mix(0.92, 0.1, pow(u.y, 0.75));
        float body = smoothstep(width, width * 0.2, abs(x + (n - 0.5) * 0.7 * u.y));
        float f = clamp(body * (1.2 - u.y) * (0.5 + n * 1.0) - u.y * 0.3 + m * 0.3 * (1.0 - u.y) * body, 0.0, 1.0);
        vec3 c = mix(vec3(0.85, 0.1, 0.02), vec3(1.0, 0.5, 0.07), smoothstep(0.08, 0.45, f)); c = mix(c, vec3(1.0, 0.9, 0.5), smoothstep(0.5, 0.95, f));
        gl_FragColor = vec4(c * f * 1.5, f); }`,
  });
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
  for (const a of [0, 1.05, -1.05]) { const m = new THREE.Mesh(geo, mat); m.rotation.y = a; m.renderOrder = 5; group.add(m); }
  return { group, update(t) { mat.uniforms.t.value = t; } };
}
