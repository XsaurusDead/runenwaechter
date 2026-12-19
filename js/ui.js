import * as THREE from 'three';
import { roundRect } from './fx.js';
import { ICONS } from './gestures.js';

const FONT = '"Cinzel", Georgia, serif';
const BODY = '"Alegreya Sans", "Segoe UI", sans-serif';

export class CanvasPanel {
  constructor(w, h, worldW, { onTop = false } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, toneMapped: false });
    if (onTop) { mat.depthTest = false; }
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * h / w), mat);
    if (onTop) this.mesh.renderOrder = 1000;
  }
  draw(fn) { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); fn(this.ctx, this.canvas.width, this.canvas.height); this.tex.needsUpdate = true; }
}

function bar(g, x, y, w, h, frac, col, bg = 'rgba(0,0,0,0.6)') {
  g.fillStyle = bg; roundRect(g, x, y, w, h, h / 2); g.fill();
  if (frac > 0) { g.fillStyle = col; roundRect(g, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); g.fill(); }
  g.strokeStyle = 'rgba(255,230,180,0.55)'; g.lineWidth = 3; roundRect(g, x, y, w, h, h / 2); g.stroke();
}

// Kopf-HUD: Leben, Mana, Stufe, Gold
export function drawHud(g, W, H, s) {
  g.fillStyle = 'rgba(14,10,24,0.55)'; roundRect(g, 4, 4, W - 8, H - 8, 28); g.fill();
  const bx = 24, bw = W * 0.58;
  bar(g, bx, 22, bw, 40, s.hp / s.maxHp, s.hp / s.maxHp < 0.3 ? '#ff2a3a' : '#e0384a');
  bar(g, bx, 76, bw, 40, s.mana / s.maxMana, '#3a8cff');
  bar(g, bx, 130, bw, 16, s.xp / s.xpNext, '#e6b84a');
  g.font = `700 28px ${BODY}`; g.fillStyle = '#fff'; g.textBaseline = 'middle';
  g.fillText(`Leben ${Math.ceil(s.hp)} / ${s.maxHp}`, bx + 18, 43);
  g.fillText(`Mana ${Math.floor(s.mana)} / ${s.maxMana}`, bx + 18, 97);
  const rx = bx + bw + 30;
  g.font = `700 40px ${FONT}`; g.fillStyle = '#ffe2a0';
  g.fillText(`Stufe ${s.level}`, rx, 46);
  g.font = `700 32px ${BODY}`;
  g.fillStyle = '#ffc83a'; g.beginPath(); g.arc(rx + 14, 100, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.fillText(`${s.gold}`, rx + 36, 101);
  g.fillStyle = '#c070ff'; g.beginPath(); g.moveTo(rx + 150, 86); g.lineTo(rx + 162, 100); g.lineTo(rx + 150, 114); g.lineTo(rx + 138, 100); g.fill();
  g.fillStyle = '#fff'; g.fillText(`${s.runes}`, rx + 172, 101);
  g.font = `500 24px ${BODY}`; g.fillStyle = '#d8cce8';
  g.fillText(s.info || '', rx, 140);
}

export function drawGesture(g, name, x, y, size, color, locked) {
  g.save();
  g.strokeStyle = locked ? '#6a6070' : color;
  g.lineWidth = size * 0.07; g.lineCap = 'round'; g.lineJoin = 'round';
  if (name === 'tippen') {
    g.fillStyle = locked ? '#6a6070' : color;
    g.beginPath(); g.arc(x + size / 2, y + size / 2, size * 0.13, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.5; g.beginPath(); g.arc(x + size / 2, y + size / 2, size * 0.28, 0, Math.PI * 2); g.stroke();
    g.restore(); return;
  }
  const pts = ICONS[name];
  const m = size * 0.16, s = size - m * 2;
  const P = pts.map(([px, py]) => [x + m + px * s, y + m + (1 - py) * s]);
  g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
  // Startpunkt markieren
  g.fillStyle = locked ? '#6a6070' : '#ffffff';
  g.beginPath(); g.arc(P[0][0], P[0][1], size * 0.07, 0, Math.PI * 2); g.fill();
  // Pfeil am Ende für die Richtung
  const [ax, ay] = P[P.length - 2], [bx, by] = P[P.length - 1];
  const ang = Math.atan2(by - ay, bx - ax), al = size * 0.13;
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - Math.cos(ang - 0.5) * al, by - Math.sin(ang - 0.5) * al);
  g.moveTo(bx, by); g.lineTo(bx - Math.cos(ang + 0.5) * al, by - Math.sin(ang + 0.5) * al); g.stroke();
  g.restore();
}

// Zauberbuch: alle Zauber mit Geste, Mana und Freischalt-Stufe
export function drawSpellbook(g, W, H, spells, level, title = 'Zauberbuch') {
  g.fillStyle = 'rgba(20,12,30,0.86)'; roundRect(g, 4, 4, W - 8, H - 8, 30); g.fill();
  g.strokeStyle = 'rgba(230,190,110,0.6)'; g.lineWidth = 4; roundRect(g, 10, 10, W - 20, H - 20, 26); g.stroke();
  g.font = `700 44px ${FONT}`; g.fillStyle = '#ffe2a0'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(title, 36, 52);
  g.font = `500 24px ${BODY}`; g.fillStyle = '#cbbfd8';
  g.fillText('Abzug halten, Form zeichnen, loslassen', W - 470, 54);
  const rowH = (H - 110) / spells.length;
  spells.forEach((sp, i) => {
    const y = 96 + i * rowH;
    const locked = sp.level > level;
    const col = '#' + new THREE.Color(sp.color).getHexString();
    g.fillStyle = locked ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)';
    roundRect(g, 24, y + 4, W - 48, rowH - 8, 16); g.fill();
    drawGesture(g, sp.gesture, 34, y + 8, rowH - 16, col, locked);
    g.fillStyle = locked ? '#7a7084' : '#fff'; g.font = `700 32px ${FONT}`;
    g.fillText(sp.name, 34 + rowH + 6, y + rowH * 0.36);
    g.font = `500 24px ${BODY}`; g.fillStyle = locked ? '#7a7084' : '#cbbfd8';
    g.fillText(`${sp.gestureName} · ${sp.desc}`, 34 + rowH + 6, y + rowH * 0.7);
    g.textAlign = 'right'; g.font = `700 28px ${BODY}`;
    if (locked) { g.fillStyle = '#e6b84a'; g.fillText(`ab Stufe ${sp.level}`, W - 44, y + rowH / 2); }
    else { g.fillStyle = '#6aaaff'; g.fillText(`${sp.mana} Mana`, W - 44, y + rowH / 2); }
    g.textAlign = 'left';
  });
}

// Große Ansagen in der Welt ("Welle 2/4", "Stufe aufgestiegen!")
export function drawAnnouncement(g, W, H, lines) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const grd = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
  grd.addColorStop(0, 'rgba(10,5,20,0.7)'); grd.addColorStop(1, 'rgba(10,5,20,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const n = lines.length;
  lines.forEach((ln, i) => {
    const big = i === 0;
    g.font = big ? `700 76px ${FONT}` : `600 38px ${BODY}`;
    const y = H / 2 + (i - (n - 1) / 2) * (big ? 70 : 58) + (big ? -10 : 10);
    g.lineWidth = big ? 10 : 7; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(ln.t ?? ln, W / 2, y);
    g.fillStyle = ln.c || (big ? '#ffe2a0' : '#ffffff'); g.fillText(ln.t ?? ln, W / 2, y);
  });
}
