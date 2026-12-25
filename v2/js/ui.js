import * as art from '../../sternensiegel/atelier.js';
import * as ss from '../../sternensiegel/control.js';
// Anzeigen: Armschiene (Leben, Ausdauer, Mana), Zauberliste, Ansagen, Auswahlmenüs.
import * as THREE from 'three';
import { Tafelwerk, werkDa } from './sternenwerk.js';
import { drawRune } from './runes.js';
import { SPELLS, seltenheit, spellStats } from './spells.js';

const FONT = '"Cinzel", Georgia, serif';
const BODY = '"Alegreya Sans", "Segoe UI", sans-serif';
const hex = (c) => '#' + new THREE.Color(c).getHexString();

export class CanvasPanel {
  constructor(w, h, worldW, { onTop = false, double = false, werk = false, order = 0, bedienung = null } = {}) {
    this.canvas=document.createElement('canvas');
    const k=Number(globalThis.RUNEN_UI_SCALE)|| (w<=256?2:1.5);
    this.canvas.width=Math.round(w*k);this.canvas.height=Math.round(h*k);
    this.ctx=this.canvas.getContext('2d');this.ctx.scale(k,k);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.tex.generateMipmaps=false; this.tex.minFilter=THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: double ? THREE.DoubleSide : THREE.FrontSide });
    if (onTop) mat.depthTest = false;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * h / w), mat);
    if (onTop) this.mesh.renderOrder = 1000;
    this.w = w; this.h = h;
    if (werk && werkDa()) this.werk = new Tafelwerk(this, { vorn: onTop, order: onTop ? order || 1000 : 0, bedienung, weltB: worldW });   // plastisch: Rahmen, Knöpfe, Himmel (sternenwerk.js)
  }
  draw(fn) { const k = this.werk; this.ctx.clearRect(0, 0, this.w, this.h); this.ctx.werk = k || null; k?.beginne(); fn(this.ctx, this.w, this.h); k?.beende(); this.tex.needsUpdate = true; }
}

// ---------------------------------------------------------------- Armschiene: drei Balken längs des Unterarms
export function drawBracer(g, W, H, s) {
  ss.bracer(g,W,H,s);
}

// ---------------------------------------------------------------- Zauberliste
export function drawSpellList(g, W, H, s) {
  art.frame(g,W,H,'Zauber');
  const vals=[['Trank',s.potions+'/3','#ff989b'],['Mana',(s.mana??0)+'/3','#80d7ff'],['Münzen',s.coins,'#ffe091'],['Schluessel',s.key?'Ja':'Nein','#ffdd8a']];
  vals.forEach(([id,t,c],i)=>{
    const x=405+i*149;
    if(i===2)art.coin(g,x,57,15);else art.icon(g,id,x,57,31,c);
    art.label(g,t,x+25,57,24,c,'left',94);
  });
  g.textBaseline='middle';g.textAlign='left';
  const rowH = (H - 165) / 6;
  s.entries.forEach((e, i) => {
    const y = 99 + i * rowH;
    ss.row(g,32,y+4,W-64,rowH-8,e?hex(SPELLS[e.id].color):'#445e75');
    g.font = `600 20px ${BODY}`; g.fillStyle = '#adc8db'; g.fillText(i < 2 ? 'Basis' : `Slot ${i - 1}`, 45, y + rowH / 2);
    if (!e) { g.font = `500 24px ${BODY}`; g.fillStyle = '#9db3c7'; g.fillText('leer – Schriftrollen freigeschalteter Zauber liegen in Truhen', 130 + rowH, y + rowH / 2,715); return; }
    const sp = SPELLS[e.id], R = seltenheit(e.rarity), st = spellStats(e.id, e.rarity);
    drawRune(g, sp.rune, 112, y + 8, rowH - 16, hex(sp.color));
    g.font = `700 30px ${FONT}`; g.fillStyle = e.rarity ? art.ink(hex(R.color)) : '#ffffff'; g.fillText(sp.name, 130 + rowH, y + rowH * 0.36);
    g.font = `500 21px ${BODY}`; g.fillStyle = '#c6d9e7';
    g.fillText((i < 2 ? '' : R.name + ' · ') + sp.desc + (st.legendary ? ' · ' + sp.legend : ''), 130 + rowH, y + rowH * 0.7,617);
    g.textAlign = 'right';
    if (e.cd > 0.05) { g.font = `700 28px ${BODY}`; g.fillStyle = '#ffb060'; g.fillText(e.cd.toFixed(1) + ' s', W - 44, y + rowH * 0.36); }
    else { g.font = `700 24px ${BODY}`; g.fillStyle = '#7dff9a'; g.fillText('bereit', W - 44, y + rowH * 0.36); }
    g.font = `600 22px ${BODY}`; g.fillStyle = '#6aaaff'; g.fillText(`${sp.mana} Mana`, W - 44, y + rowH * 0.7,617);
    g.textAlign = 'left';
  });
  g.font = `500 22px ${BODY}`; g.fillStyle = '#d8cce8'; g.textAlign = 'center';
  g.fillText(s.goal, W / 2, H - 38,W-100);
}

export function drawAnnouncement(g, W, H, lines) {
  (werkDa()?ss.bannerFrei:ss.banner)(g,W,H,lines);
}

// ---------------------------------------------------------------- Auswahlmenü in der Welt (Zeigen mit Stab oder Maus)
export class Menu3D {
  constructor(worldW = 1.0) { this.panel = new CanvasPanel(1024, 768, worldW, { onTop: true, double: true, werk: true, order: 2200, bedienung: this }); this.werk = this.panel.werk; this.mesh = this.panel.mesh; if (!this.werk) this.mesh.renderOrder = 2200; this.mesh.visible = false; this.items = []; this.hover = -1; this.open = false; this.ray = new THREE.Raycaster(); }
  show(spec) {
    this.aimPoint=null;this.spec=spec; this.hover=this.previous=this.pressed=-1;
    this.pressTime=this.focusTime=null;this.open=true;this.mesh.visible=true;this.redraw();this.werk?.oeffne();
  }
  hide() { this.open=false;if(this.werk)this.werk.schliesse();else this.mesh.visible=false; }
  update(){
    if(!this.open)return;
    ss.animate(this);if(this.dirty)this.redraw();
  }
  redraw(){
    const s=this.spec;this.items=[];this.dirty=false;
    this.panel.draw((g,W,H)=>{
      art.frame(g,W,H);
      const c=hex(s.color??0xffdf99),n=s.options.length,cols=n>3?2:1,rows=Math.ceil(n/cols);
      const lines=s.lines||[],rh=s.rune?160:0,bh=Math.min(86,(H-220-rh-lines.length*40)/rows-12);
      const y0=(H-(rh+lines.length*40+(bh+12)*rows+137))/2;
      art.label(g,s.title,W/2,y0+43,52,c,'center',W-124,true,true);
      art.rule(g,100,y0+91,W-200);
      let y=y0+126;
      if(s.rune){drawRune(g,s.rune,W/2-77,y-21,154,hex(s.runeColor??0xffffff));y+=rh}
      for(const l of lines){art.label(g,l.t??l,W/2,y,27,l.c||'#e4edf6','center',W-120,false);y+=40}
      y+=10;
      s.options.forEach((o,i)=>{
        const w=cols===2?444:624,x=cols===2?56+i%2*468:(W-w)/2,by=y+Math.floor(i/cols)*(bh+12);
        ss.button(g,x,by,w,bh,o.label,{key:o.key,color:o.c,size:27,fill:i===0?'primary':null,...ss.motion(this,i)});
        this.items.push({x,y:by,w,h:bh,i});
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
    this.aimPoint=hit?.point;ss.focus(this,h); this.update();
    return h;
  }
  choose(i = this.hover) { if (!this.open || i < 0 || i >= this.spec.options.length) return false; const o = this.spec.options[i]; ss.press(this,i);this.redraw();this.open=false;
    // Aktion sofort auslösen, Druckbild kurz sichtbar lassen. show() kann sofort folgen.
    const stamp=this.pressTime;
    if(this.werk)this.werk.schliesse(0.12);else setTimeout(()=>{if(!this.open&&this.pressTime===stamp)this.mesh.visible=false},88);
    o.fn?.(); return true; }
}
