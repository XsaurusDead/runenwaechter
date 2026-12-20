import * as art from '../sternensiegel/atelier.js';
import * as ss from '../sternensiegel/control.js';
import * as THREE from 'three';
import { ICONS } from './gestures.js';
import { ITEM_BY_ID } from './items.js';

const FONT = '"Cinzel", Georgia, serif';
const BODY = '"Alegreya Sans", "Segoe UI", sans-serif';
const hex = (c) => '#' + new THREE.Color(c).getHexString();

export class CanvasPanel {
  constructor(w, h, worldW, { onTop = false } = {}) {
    this.canvas = document.createElement('canvas');
    this.w=w;this.h=h;const k=Number(globalThis.RUNEN_UI_SCALE)||1.5;this.canvas.width=w*k;this.canvas.height=h*k;
    this.ctx = this.canvas.getContext('2d');this.ctx.scale(k,k);
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, toneMapped: false });
    if (onTop) mat.depthTest = false;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * h / w), mat);
    if (onTop) this.mesh.renderOrder = 1000;
  }
  draw(fn) { this.ctx.clearRect(0, 0, this.w,this.h); fn(this.ctx, this.w,this.h); this.tex.needsUpdate = true; }
}

const bar=ss.bar;
// Kopf-HUD: Kompass, Bossleiste, Leben, Mana, Team
export function drawHud(g, W, H, s) {
  g.textBaseline = 'middle';
  // Kompass
  const cx = W / 2, cw = W * 0.8, range = Math.PI * 0.6;
  art.plate(g,cx-cw/2,3,cw,47,18,'#07162bdc','#e0bf7a',2);art.jewel(g,cx,7,6,'#89ffec');
  g.font = `700 22px ${BODY}`; g.textAlign = 'center';
  for (const [a, l] of [[0, 'N'], [Math.PI / 2, 'O'], [Math.PI, 'S'], [-Math.PI / 2, 'W']]) {
    let d = ((a - s.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    if (Math.abs(d) < range) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillText(l, cx + d / range * cw / 2, 26); }
  }
  for (const m of s.markers) {
    let d = ((m.ang - s.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    const clamped = Math.max(-range, Math.min(range, d));
    const x = cx + clamped / range * (cw / 2 - 18);
    g.fillStyle = m.color;
    if (m.shape === 'skull') { g.beginPath(); g.arc(x, 22, 11, 0, 6.3); g.fill(); g.fillRect(x - 7, 27, 14, 9); g.fillStyle = '#000'; g.fillRect(x - 6, 18, 4, 4); g.fillRect(x + 2, 18, 4, 4); }
    else if (m.shape === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 : 12, a = i / 10 * 6.28 - 1.57; g.lineTo(x + Math.cos(a) * r, 25 + Math.sin(a) * r); } g.fill(); }
    else if (m.shape === 'ring') { g.lineWidth = 4; g.strokeStyle = m.color; g.beginPath(); g.arc(x, 25, 10, 0, 6.3); g.stroke(); }
    else { g.beginPath(); g.arc(x, 25, 9, 0, 6.3); g.fill(); }
    if (Math.abs(d) > range) { g.font = `700 20px ${BODY}`; g.fillText(d > 0 ? '›' : '‹', x + (d > 0 ? 18 : -18), 25); }
    if (m.dist != null && Math.abs(d) < range) { g.font = `600 17px ${BODY}`; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(Math.round(m.dist) + ' m', x, 44); }
  }
  let y0 = 56;
  if (s.boss) {
    art.plate(g,20,y0,W-40,46,16,'#2c1226eb','#e29e65',2);
    bar(g, 34, y0 + 22, W - 68, 16, s.boss.hp / 100, '#ff5a2a');
    g.font = `700 22px ${FONT}`; g.fillStyle = '#ffd0b0'; g.textAlign = 'center'; g.fillText(s.boss.name, W / 2, y0 + 11);
    y0 += 54;
  }
  g.textAlign = 'left';
  art.plate(g,4,y0,W-8,H-y0-4,23,'#0c2036ed','#dcb775',2); art.rule(g,50,H-20,W-100);
  const bx = 24, bw = W * 0.52;
  bar(g, bx, y0 + 16, bw, 38, s.hp / s.maxHp, s.hp / s.maxHp < 0.3 ? '#ff2a3a' : '#e0384a');
  bar(g, bx, y0 + 64, bw, 38, s.mana / s.maxMana, '#3a8cff');
  bar(g, bx, y0 + 112, bw, 14, s.xp / s.xpNext, '#e6b84a');
  g.font = `700 26px ${BODY}`; g.fillStyle = '#fff';
  g.fillText(s.alive ? `Leben ${Math.ceil(s.hp)} / ${s.maxHp}` : 'Am Boden – ein Freund kann dich retten', bx + 16, y0 + 36,bw-32);
  g.fillText(`Mana ${Math.floor(s.mana)} / ${s.maxMana}`, bx + 16, y0 + 84);
  const rx = bx + bw + 26;
  g.font = `700 34px ${FONT}`; g.fillStyle = '#ffe2a0';
  g.fillText(`Stufe ${s.level}`, rx, y0 + 30);
  g.font = `700 30px ${BODY}`;
  art.coin(g,rx+154,y0+30,14);
  g.fillStyle = '#fff'; g.fillText(`${s.gold}`, rx + 140 + 34, y0 + 31);
  g.font = `500 22px ${BODY}`; g.fillStyle = '#d8cce8';
  g.fillText(s.info || '', rx, y0 + 64,404);
  // Gruppe
  s.party.forEach((p, i) => {
    const px = rx + (i % 2) * 175, py = y0 + 92 + Math.floor(i / 2) * 30;
    art.jewel(g,px+8,py,8,p.col);
    g.font = `600 19px ${BODY}`; g.fillStyle = p.alive ? '#fff' : '#ff9a8a';
    g.fillText(p.name.slice(0, 9), px + 20, py,83);
    ss.bar(g,px+108,py-5,56,10,p.hp/100,p.alive?'#ee4858':'#898989');
  });
}

export function drawGesture(g, name, x, y, size, color, locked) {
  g.save();
  art.seal(g,x+size/2,y+size/2,size*.48,null,locked?'#8aa2ba':color);
  g.strokeStyle = locked ? '#93a5b7' : color;
  g.lineWidth = size * 0.07; g.lineCap = 'round'; g.lineJoin = 'round';
  if (name === 'tippen') {
    g.fillStyle = locked ? '#93a5b7' : color;
    g.beginPath(); g.arc(x + size / 2, y + size / 2, size * 0.13, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.5; g.beginPath(); g.arc(x + size / 2, y + size / 2, size * 0.28, 0, Math.PI * 2); g.stroke();
    g.restore(); return;
  }
  const pts = ICONS[name];
  const m = size * 0.23, s = size - m * 2;
  const P = pts.map(([px, py]) => [x + m + px * s, y + m + (1 - py) * s]);
  g.beginPath(); P.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
  g.fillStyle = locked ? '#93a5b7' : '#ffffff';
  g.beginPath(); g.arc(P[0][0], P[0][1], size * 0.07, 0, Math.PI * 2); g.fill();
  const [ax, ay] = P[P.length - 2], [bx, by] = P[P.length - 1];
  const ang = Math.atan2(by - ay, bx - ax), al = size * 0.13;
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - Math.cos(ang - 0.5) * al, by - Math.sin(ang - 0.5) * al);
  g.moveTo(bx, by); g.lineTo(bx - Math.cos(ang + 0.5) * al, by - Math.sin(ang + 0.5) * al); g.stroke();
  g.restore();
}

// Zauberbuch mit Relikten
export function drawSpellbook(g, W, H, spells, level, items = []) {
  art.frame(g,W,H,'Zauberbuch','Abzug halten, Form zeichnen, loslassen');
  g.textAlign='left';g.textBaseline='middle';
  const relicH = 150;
  const rowH = (H - 110 - relicH) / spells.length;
  spells.forEach((sp, i) => {
    const y = 96 + i * rowH;
    const locked = sp.level > level;
    const col = hex(sp.color);
    ss.row(g,32,y+4,W-64,rowH-8,locked?'#7491a4':col);
    drawGesture(g, sp.gesture, 34, y + 8, rowH - 16, col, locked);
    g.fillStyle = locked ? '#acc1d2' : '#fff'; g.font = `700 30px ${FONT}`;
    g.fillText(sp.name, 34 + rowH + 6, y + rowH * 0.36);
    g.font = `500 22px ${BODY}`; g.fillStyle = locked ? '#acc1d2' : '#cbbfd8';
    g.fillText(`${sp.gestureName} · ${sp.desc}`, 34 + rowH + 6, y + rowH * 0.7,660);
    g.textAlign = 'right'; g.font = `700 26px ${BODY}`;
    if (locked) { g.fillStyle = '#e6b84a'; g.fillText(`ab Stufe ${sp.level}`, W - 44, y + rowH / 2); }
    else { g.fillStyle = '#6aaaff'; g.fillText(`${sp.mana} Mana`, W - 44, y + rowH / 2); }
    g.textAlign = 'left';
  });
  // Relikte
  const ry = H - relicH - 10;
  g.font = `700 30px ${FONT}`; g.fillStyle = '#ffe2a0'; g.fillText('Relikte', 36, ry + 22);
  if (!items.length) { g.font = `500 22px ${BODY}`; g.fillStyle = '#acc1d2'; g.fillText('Noch keine – suche Schatzaltäre, besiege Bosse oder kaufe beim Händler.', 36, ry + 64); return; }
  const counts = {}; for (const id of items) counts[id] = (counts[id] || 0) + 1;
  const ids = Object.keys(counts);
  const cols = 3, cw = (W - 60) / cols;
  ids.slice(0, 9).forEach((id, i) => {
    const it = ITEM_BY_ID[id];
    const x = 30 + (i % cols) * cw, y = ry + 56 + Math.floor(i / cols) * 30;
    art.jewel(g,x+10,y,10,hex(it.color));
    g.font = `600 22px ${BODY}`; g.fillStyle = '#fff';
    g.fillText(it.name + (counts[id] > 1 ? ` ×${counts[id]}` : ''), x + 26,y,cw-34);
  });
  if (ids.length > 9) { g.font = `500 20px ${BODY}`; g.fillStyle = '#acc1d2'; g.fillText(`+${ids.length - 9} weitere`, W - 160, ry + 22); }
}

export function drawAnnouncement(g, W, H, lines) {
  ss.banner(g,W,H,lines);
}
