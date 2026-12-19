// Tafeln in der Welt: gezeichnete Bedienflächen, auf die man mit dem Stab (oder der Maus) zeigt.
// Jede Tafel bekommt eine Zeichenfunktion; Knöpfe melden sich beim Zeichnen an (kein fester Aufbau nötig).
import * as THREE from 'three';
import { CanvasPanel } from './ui.js';
import { roundRect } from './fx.js';
import { drawRune } from './runes.js';

const FONT = '"Cinzel", Georgia, serif';
const BODY = '"Alegreya Sans", "Segoe UI", sans-serif';
export const hex = (c) => '#' + new THREE.Color(c).getHexString();

class UI {
  constructor(g, W, H, board) { this.g = g; this.W = W; this.H = H; this.b = board; }
  frame(title, right = '', color = '#e6be6e') {
    const { g, W, H } = this;
    g.fillStyle = 'rgba(16,10,26,0.96)'; roundRect(g, 4, 4, W - 8, H - 8, 30); g.fill();
    g.strokeStyle = color; g.lineWidth = 6; roundRect(g, 12, 12, W - 24, H - 24, 24); g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 46px ${FONT}`; g.fillStyle = '#ffe2a0'; g.fillText(title, 40, 58);
    if (right) { g.textAlign = 'right'; g.font = `700 30px ${BODY}`; g.fillStyle = '#ffc83a'; g.fillText(right, W - 40, 60); }
    g.strokeStyle = 'rgba(230,190,110,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(36, 96); g.lineTo(W - 36, 96); g.stroke();
  }
  text(s, x, y, { size = 26, color = '#e4dcf0', align = 'left', bold = false, title = false, maxW = 0 } = {}) {
    const g = this.g; g.font = `${title ? 700 : bold ? 700 : 500} ${size}px ${title ? FONT : BODY}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
    if (maxW && g.measureText(s).width > maxW) { while (s.length > 3 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1); s += '…'; }
    g.fillText(s, x, y);
  }
  // Umbrochener Text, gibt die y-Position nach der letzten Zeile zurück
  wrap(s, x, y, maxW, { size = 24, color = '#cbbfd8', lineH = 0, align = 'left', maxLines = 9 } = {}) {
    const g = this.g; g.font = `500 ${size}px ${BODY}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
    const lh = lineH || size * 1.25; let line = '', n = 0;
    for (const w of String(s).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) break; } else line = t; }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }
  // Knopf: fn = Aktion (ohne fn oder mit off nur Anzeige)
  button(x, y, w, h, label, fn, { sel = false, off = false, color = '#ffffff', sub = '', size = 28, align = 'center', lock = false, fill = null } = {}) {
    const { g, b } = this, id = b.hits.length, hov = b.hover === id && fn && !off;
    g.fillStyle = fill || (sel ? 'rgba(255,210,122,0.28)' : hov ? 'rgba(255,255,255,0.2)' : off ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.09)'); roundRect(g, x, y, w, h, 14); g.fill();
    g.strokeStyle = sel ? '#ffe2a0' : hov ? '#ffffff' : 'rgba(255,255,255,0.25)'; g.lineWidth = sel || hov ? 4 : 2; roundRect(g, x, y, w, h, 14); g.stroke();
    const tx = align === 'center' ? x + w / 2 : x + 18 + (lock ? 34 : 0), ty = sub ? y + h * 0.36 : y + h / 2;
    if (lock) this.lock(x + 26, y + h / 2, 0.9);
    this.text(label, tx, ty, { size, color: off ? '#8a809a' : color, align, bold: true, maxW: w - 30 - (lock ? 34 : 0) });
    if (sub) this.text(sub, tx, y + h * 0.72, { size: Math.round(size * 0.72), color: off ? '#6e647c' : '#b8acc8', align, maxW: w - 30 - (lock ? 34 : 0) });
    b.hits.push({ x, y, w, h, fn: off ? null : fn });
    return hov;
  }
  lock(cx, cy, s = 1) { const g = this.g; g.strokeStyle = '#9a8eaa'; g.lineWidth = 3 * s; g.beginPath(); g.arc(cx, cy - 6 * s, 7 * s, Math.PI, 0); g.stroke(); g.fillStyle = '#9a8eaa'; roundRect(g, cx - 10 * s, cy - 6 * s, 20 * s, 16 * s, 3); g.fill(); }
  rune(id, x, y, size, color) { drawRune(this.g, id, x, y, size, color); }
  bar(x, y, w, h, f, color) { const g = this.g; g.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(g, x, y, w, h, h / 2); g.fill(); if (f > 0.004) { g.fillStyle = color; roundRect(g, x, y, Math.max(h, w * Math.min(1, f)), h, h / 2); g.fill(); } }
  pips(x, y, n, filled, colors, r = 9, gap = 26) { const g = this.g; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x + i * gap, y, r, 0, 7); if (i < filled) { g.fillStyle = Array.isArray(colors) ? colors[i] : colors; g.fill(); } else { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke(); } } }
  tabs(labels, sel, y, fn, { h = 52, colors = null } = {}) { const w = (this.W - 72 - (labels.length - 1) * 8) / labels.length; labels.forEach((l, i) => this.button(36 + i * (w + 8), y, w, h, l, () => fn(i), { sel: i === sel, size: 24, color: colors ? colors[i] : '#ffffff' })); }
  pager(page, pages, fn, y = this.H - 78) { if (pages < 2) return; this.button(this.W / 2 - 190, y, 120, 50, '‹ zurück', () => fn((page + pages - 1) % pages), { size: 22 }); this.text(`Seite ${page + 1} / ${pages}`, this.W / 2, y + 25, { size: 24, align: 'center', color: '#b8acc8' }); this.button(this.W / 2 + 70, y, 120, 50, 'weiter ›', () => fn((page + 1) % pages), { size: 22 }); }
}

export class Board {
  constructor(worldW, w = 1024, h = 768) {
    this.panel = new CanvasPanel(w, h, worldW); this.mesh = this.panel.mesh; this.mesh.material.transparent = false; this.mesh.material.depthWrite = true; this.mesh.material.alphaTest = 0.5;
    this.hits = []; this.hover = -1; this.dirty = true; this.render = null; this.ray = new THREE.Raycaster(); this.cursor = null;
  }
  set(render) { this.render = render; this.dirty = true; }
  invalidate() { this.dirty = true; }
  update() { if (!this.dirty || !this.render) return; this.dirty = false; this.hits = []; this.panel.draw((g, W, H) => this.render(new UI(g, W, H, this))); }
  // Zeiger: gibt den Treffpunkt (Welt) zurück, wenn der Strahl die Tafel innerhalb von maxDist trifft
  point(origin, dir, maxDist = 6) {
    this.ray.set(origin, dir); this.ray.far = maxDist;
    const hit = this.ray.intersectObject(this.mesh, false)[0];
    let h = -1;
    if (hit?.uv) { const px = hit.uv.x * this.panel.w, py = (1 - hit.uv.y) * this.panel.h; this.hits.forEach((it, i) => { if (it.fn && px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) h = i; }); }
    if (h !== this.hover) { this.hover = h; this.dirty = true; }
    return hit ? hit.point : null;
  }
  unpoint() { if (this.hover !== -1) { this.hover = -1; this.dirty = true; } }
  click() { const it = this.hits[this.hover]; if (!it?.fn) return false; it.fn(); this.dirty = true; return true; }
}
