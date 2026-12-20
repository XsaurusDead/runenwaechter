// Anzeigen: Armschiene (Leben, Ausdauer, Mana), Zauberliste, Ansagen, Auswahlmenüs.
import * as THREE from 'three';
import { roundRect } from './fx.js';
import { drawRune } from './runes.js';
import { SPELLS, RARITY, spellStats } from './spells.js';

const FONT = '"Cinzel", Georgia, serif';
const BODY = '"Alegreya Sans", "Segoe UI", sans-serif';
const hex = (c) => '#' + new THREE.Color(c).getHexString();

export class CanvasPanel {
  constructor(w, h, worldW, { onTop = false, double = false } = {}) {
    this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: double ? THREE.DoubleSide : THREE.FrontSide });
    if (onTop) mat.depthTest = false;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * h / w), mat);
    if (onTop) this.mesh.renderOrder = 1000;
    this.w = w; this.h = h;
  }
  draw(fn) { this.ctx.clearRect(0, 0, this.w, this.h); fn(this.ctx, this.w, this.h); this.tex.needsUpdate = true; }
}

// ---------------------------------------------------------------- Armschiene: drei Balken längs des Unterarms
export function drawBracer(g, W, H, s) {
  const bars = [[s.hp / s.maxHp, '#ff3a4c', '#5a0a14'], [s.stamina / 100, '#ffd23a', '#5a4208'], [s.mana / s.maxMana, '#3a9cff', '#0a2a5a']];
  const bw = W * 0.2, gap = (W - bw * 3) / 4;
  bars.forEach(([f, col, dark], i) => {
    const x = gap + i * (bw + gap), y0 = 14, h = H - 28;
    g.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(g, x, y0, bw, h, bw / 2); g.fill();
    const fh = Math.max(bw, h * Math.max(0, Math.min(1, f)));
    const gr = g.createLinearGradient(0, y0 + h - fh, 0, y0 + h); gr.addColorStop(0, col); gr.addColorStop(1, dark);
    if (f > 0.005) { g.fillStyle = gr; roundRect(g, x, y0 + h - fh, bw, fh, bw / 2); g.fill(); }
    g.strokeStyle = 'rgba(255,225,170,0.6)'; g.lineWidth = 3; roundRect(g, x, y0, bw, h, bw / 2); g.stroke();
  });
  if (s.low) { g.strokeStyle = 'rgba(255,60,60,0.9)'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); }
}

// ---------------------------------------------------------------- Zauberliste
export function drawSpellList(g, W, H, s) {
  g.fillStyle = 'rgba(18,12,28,0.9)'; roundRect(g, 4, 4, W - 8, H - 8, 30); g.fill();
  g.strokeStyle = 'rgba(230,190,110,0.6)'; g.lineWidth = 4; roundRect(g, 10, 10, W - 20, H - 20, 26); g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `700 40px ${FONT}`; g.fillStyle = '#ffe2a0'; g.fillText('Zauber', 34, 48);
  g.font = `600 24px ${BODY}`; g.fillStyle = '#d8cce8'; g.textAlign = 'right';
  g.fillText(`Heil ${s.potions}/3   ·   Mana ${s.mana ?? 0}/3   ·   Münzen ${s.coins}   ·   ${s.key ? 'Schlüssel: ja' : 'Schlüssel: nein'}`, W - 34, 50);
  g.textAlign = 'left';
  const rowH = (H - 150) / 6;
  s.entries.forEach((e, i) => {
    const y = 84 + i * rowH;
    g.fillStyle = e ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)'; roundRect(g, 24, y + 4, W - 48, rowH - 8, 16); g.fill();
    g.font = `600 20px ${BODY}`; g.fillStyle = '#9a8eaa'; g.fillText(i < 2 ? 'Basis' : `Slot ${i - 1}`, 36, y + rowH / 2);
    if (!e) { g.font = `500 24px ${BODY}`; g.fillStyle = '#6a6074'; g.fillText('leer – Schriftrollen freigeschalteter Zauber liegen in Truhen', 130 + rowH, y + rowH / 2); return; }
    const sp = SPELLS[e.id], R = RARITY[e.rarity], st = spellStats(e.id, e.rarity);
    drawRune(g, sp.rune, 112, y + 8, rowH - 16, hex(sp.color));
    g.font = `700 30px ${FONT}`; g.fillStyle = e.rarity ? hex(R.color) : '#ffffff'; g.fillText(sp.name, 130 + rowH, y + rowH * 0.36);
    g.font = `500 21px ${BODY}`; g.fillStyle = '#cbbfd8';
    g.fillText((i < 2 ? '' : R.name + ' · ') + sp.desc + (st.legendary ? ' · ' + sp.legend : ''), 130 + rowH, y + rowH * 0.7);
    g.textAlign = 'right';
    if (e.cd > 0.05) { g.font = `700 28px ${BODY}`; g.fillStyle = '#ffb060'; g.fillText(e.cd.toFixed(1) + ' s', W - 44, y + rowH * 0.36); }
    else { g.font = `700 24px ${BODY}`; g.fillStyle = '#7dff9a'; g.fillText('bereit', W - 44, y + rowH * 0.36); }
    g.font = `600 22px ${BODY}`; g.fillStyle = '#6aaaff'; g.fillText(`${sp.mana} Mana`, W - 44, y + rowH * 0.7);
    g.textAlign = 'left';
  });
  g.font = `500 22px ${BODY}`; g.fillStyle = '#d8cce8'; g.textAlign = 'center';
  g.fillText(s.goal, W / 2, H - 38);
}

export function drawAnnouncement(g, W, H, lines) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const grd = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
  grd.addColorStop(0, 'rgba(10,5,20,0.7)'); grd.addColorStop(1, 'rgba(10,5,20,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // Lange Einzelzeilen (Hinweise) werden in der Mitte umbrochen; was dann noch zu breit ist, wird kleiner gesetzt
  if (lines.length === 1) {
    const ln = lines[0], t = typeof ln === 'string' ? ln : ln.t, c = typeof ln === 'object' ? ln.c : null;
    g.font = `700 64px ${FONT}`;
    if (g.measureText(t).width > W - 70) { let cut = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (cut < 0 || Math.abs(i - t.length / 2) < Math.abs(cut - t.length / 2))) cut = i; if (cut > 0) lines = [{ t: t.slice(0, cut), c, big: 1 }, { t: t.slice(cut + 1), c, big: 1 }]; }
  }
  const n = lines.length, two = n === 2 && lines[1].big;
  lines.forEach((ln, i) => {
    const big = i === 0 || !!ln.big, text = typeof ln === 'string' ? ln : ln.t;
    let size = two ? 50 : big ? 64 : 34; const font = () => { g.font = big ? `700 ${size}px ${FONT}` : `600 ${size}px ${BODY}`; };
    font(); while (g.measureText(text).width > W - 60 && size > 18) { size -= 2; font(); }
    const y = two ? H / 2 + (i - 0.5) * 60 : H / 2 + (i - (n - 1) / 2) * (big ? 62 : 50) + (big ? -8 : 8);
    g.lineWidth = big ? 10 : 7; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, W / 2, y);
    g.fillStyle = (typeof ln === 'object' && ln.c) || (big ? '#ffe2a0' : '#ffffff'); g.fillText(text, W / 2, y);
  });
}

// ---------------------------------------------------------------- Auswahlmenü in der Welt (Zeigen mit Stab oder Maus)
export class Menu3D {
  constructor(worldW = 1.0) { this.panel = new CanvasPanel(1024, 768, worldW, { onTop: true, double: true }); this.mesh = this.panel.mesh; this.mesh.renderOrder = 2200; this.mesh.visible = false; this.items = []; this.hover = -1; this.open = false; this.ray = new THREE.Raycaster(); }
  show(spec) { this.spec = spec; this.items = []; this.hover = -1; this.open = true; this.mesh.visible = true; this.redraw(); }
  hide() { this.open = false; this.mesh.visible = false; }
  redraw() {
    const s = this.spec; this.items = [];
    this.panel.draw((g, W, H) => {
      g.fillStyle = 'rgba(16,10,26,0.94)'; roundRect(g, 4, 4, W - 8, H - 8, 34); g.fill();
      g.strokeStyle = hex(s.color ?? 0xe6be6e); g.lineWidth = 6; roundRect(g, 12, 12, W - 24, H - 24, 28); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 50px ${FONT}`; g.fillStyle = hex(s.color ?? 0xffe2a0); g.fillText(s.title, W / 2, 70);
      let y = 128;
      if (s.rune) { drawRune(g, s.rune, W / 2 - 80, y, 160, hex(s.runeColor ?? 0xffffff)); y += 172; }
      g.font = `500 28px ${BODY}`; g.fillStyle = '#e4dcf0';
      for (const l of s.lines || []) { g.fillStyle = l.c || '#e4dcf0'; g.fillText(l.t ?? l, W / 2, y); y += 38; }
      y += 10;
      const n = s.options.length, cols = n > 3 ? 2 : 1, bw = cols === 2 ? 440 : 620, bh = Math.min(84, (H - y - 40) / Math.ceil(n / cols) - 12);
      s.options.forEach((o, i) => {
        const cx = cols === 2 ? W / 2 + (i % 2 ? 1 : -1) * 232 : W / 2, by = y + Math.floor(i / cols) * (bh + 12), bx = cx - bw / 2;
        const hov = this.hover === i;
        g.fillStyle = hov ? 'rgba(255,210,122,0.35)' : 'rgba(255,255,255,0.09)'; roundRect(g, bx, by, bw, bh, 18); g.fill();
        g.strokeStyle = hov ? '#ffe2a0' : 'rgba(255,255,255,0.3)'; g.lineWidth = hov ? 5 : 2; roundRect(g, bx, by, bw, bh, 18); g.stroke();
        g.font = `700 28px ${BODY}`; g.fillStyle = o.c || '#ffffff'; g.fillText(`${o.key ? o.key + '  ' : ''}${o.label}`, cx, by + bh / 2);
        this.items.push({ x: bx, y: by, w: bw, h: bh, i });
      });
    });
  }
  // origin/dir im Weltraum; gibt den Index unter dem Zeiger zurück
  point(origin, dir) {
    if (!this.open) return -1;
    this.ray.set(origin, dir);
    const hit = this.ray.intersectObject(this.mesh, false)[0];
    let h = -1;
    if (hit?.uv) { const px = hit.uv.x * this.panel.w, py = (1 - hit.uv.y) * this.panel.h; for (const it of this.items) if (px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) h = it.i; }
    if (h !== this.hover) { this.hover = h; this.redraw(); }
    return h;
  }
  choose(i = this.hover) { if (!this.open || i < 0 || i >= this.spec.options.length) return false; const o = this.spec.options[i]; this.hide(); o.fn?.(); return true; }
}
