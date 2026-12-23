import * as art from '../../sternensiegel/atelier.js';
import * as ss from '../../sternensiegel/control.js';
// Tafeln in der Welt: gezeichnete Bedienflächen, auf die man mit dem Stab (oder der Maus) zeigt.
// Jede Tafel bekommt eine Zeichenfunktion; Knöpfe melden sich beim Zeichnen an (kein fester Aufbau nötig).
import * as THREE from 'three';
import { CanvasPanel } from './ui.js';
import { drawRune } from './runes.js';

export const hex = (c) => '#' + new THREE.Color(c).getHexString();

class UI {
  constructor(g, W, H, board) { this.g = g; this.W = W; this.H = H; this.b = board; }
  frame(t, r='', c) { art.frame(this.g,this.W,this.H,t,r,c); }
  text(s,x,y,{size=26,color='#e4edf5',align='left',bold=false,title=false,maxW=0}={}) {
    const room=align==='left'?this.W-x-28:align==='right'?x-28:this.W-64;
    art.label(this.g,s,x,y,size,color,align,maxW||room,bold||title,title);
  }
  // Umbrochener Text, gibt die y-Position nach der letzten Zeile zurück
  wrap(s, x, y, maxW, { size = 24, color = '#cbbfd8', lineH = 0, align = 'left', maxLines = 9 } = {}) {
    const g=this.g, lh=lineH||size*1.22;
    g.font='500 '+size*1.10+'px '+art.body;
    let line='',n=1;
    for(const word of String(s).split(' ')){
      const tmp=line?line+' '+word:word;
      if(line&&g.measureText(tmp).width>maxW&&n<maxLines){
        this.text(line,x,y,{size,color,align,maxW});y+=lh;n++;line=word;
      } else line=tmp;
    }
    this.text(line,x,y,{size,color,align,maxW});return y+lh;
  }
  // Knopf: fn = Aktion (ohne fn oder mit off nur Anzeige)
  button(x,y,w,h,t,fn,opt={}) {
    const b=this.b, id=b.hits.length, action=opt.off?null:fn;
    ss.button(this.g,x,y,w,h,t,{...opt,...(action?ss.motion(b,id):{})});
    b.hits.push({x,y,w,h,fn:action,label:t});
    return b.hover===id&&!!action;
  }
  lock(x,y,s=1){art.icon(this.g,'Schloss',x,y,25*s)}
  rune(id,x,y,size,color){drawRune(this.g,id,x,y,size,color)}
  bar(...args){ss.bar(this.g,...args)}
  pips(x,y,n,filled,colors,r=9,gap=26){
    for(let i=0;i<n;i++){
      const a=x+i*gap;
      if(this.g.werk){this.g.werk.stein(a,y,r*1.05,i<filled?(Array.isArray(colors)?colors[i]:colors):'#3a4c66',i<filled);continue}
      art.jewel(this.g,a,y,r+1.6,i<filled?'#ffe6b4':'#648097');
      art.jewel(this.g,a,y,r-1,i<filled?(Array.isArray(colors)?colors[i]:colors):'#0b192c');
    }
  }
  tabs(labels, sel, y, fn, { h = 52, colors = null } = {}) { const w = (this.W - 72 - (labels.length - 1) * 8) / labels.length; labels.forEach((l, i) => this.button(36 + i * (w + 8), y, w, h, l, () => fn(i), { sel: i === sel, size: 23, tab: true, color: colors ? colors[i] : '#ffffff' })); }
  pager(page, pages, fn, y = this.H - 78) { if (pages < 2) return; this.button(this.W / 2 - 190, y, 120, 50, '‹ zurück', () => fn((page + pages - 1) % pages), { size: 22 }); this.text(`Seite ${page + 1} / ${pages}`, this.W / 2, y + 25, { size: 24, align: 'center', color: '#b8acc8' }); this.button(this.W / 2 + 70, y, 120, 50, 'weiter ›', () => fn((page + 1) % pages), { size: 22 }); }
}

export class Board {
  constructor(worldW, w = 1024, h = 768, o = {}) {
    this.panel = new CanvasPanel(w, h, worldW, { werk: true, bedienung: this, ...o }); this.werk = this.panel.werk; this.mesh = this.panel.mesh; if (!this.werk) { this.mesh.material.transparent = false; this.mesh.material.depthWrite = true; this.mesh.material.alphaTest = 0.5; }
    this.hits = []; this.hover = -1; this.dirty = true; this.render = null; this.ray = new THREE.Raycaster(); this.cursor = null;
  }
  set(render) { this.render = render; this.dirty = true; }
  invalidate() { this.dirty = true; }
  update() { ss.animate(this); if (!this.dirty || !this.render) return; this.dirty = false; this.hits = []; this.panel.draw((g, W, H) => this.render(new UI(g, W, H, this))); }
  // Zeiger: gibt den Treffpunkt (Welt) zurück, wenn der Strahl die Tafel innerhalb von maxDist trifft
  point(origin, dir, maxDist = 6) {
    this.ray.set(origin, dir); this.ray.far = maxDist;
    const hit = this.ray.intersectObject(this.mesh, false)[0];
    let h = -1;
    if (hit?.uv) { const px = hit.uv.x * this.panel.w, py = (1 - hit.uv.y) * this.panel.h; this.hits.forEach((it, i) => { if (it.fn && px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) h = i; }); }
    if (h !== this.hover) { ss.focus(this,h); }
    return hit ? hit.point : null;
  }
  unpoint() { if (this.hover !== -1) { ss.focus(this,-1); } }
  click() { const it = this.hits[this.hover]; if (!it?.fn) return false; ss.press(this,this.hover); it.fn(); this.dirty = true; return true; }
}
