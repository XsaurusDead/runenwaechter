import * as THREE from 'three';
import {plate,jewel,icon} from './atelier.js';
// Eine gemeinsame Textur je Ebene, der Füllstand bleibt ein Mesh-Transform.
const maps=new Map();
export function paint(g,w,h,kind){
  if(kind==='pointer'||kind==='mark'){
    const r=w/2;
    const a=g.createRadialGradient(r,r,0,r,r,r);
    a.addColorStop(0,'#ffffffaa');a.addColorStop(1,'#ffffff00');
    g.fillStyle=a;g.fillRect(0,0,w,h);
    if(kind==='pointer'){
      g.beginPath();g.arc(r,r,r*.49,0,Math.PI*2);g.strokeStyle='white';g.lineWidth=r*.11;g.stroke();
      jewel(g,r,r,r*.23,'white');
      for(const d of [-1,1]){jewel(g,r+r*d*.69,r,r*.13,'white');jewel(g,r,r+r*d*.69,r*.13,'white')}
    }else icon(g,'Stern',r,r,w*.78,'white');
  }else if(kind==='rail'){
    plate(g,4,4,w-8,h-8,h*.35,'#08101f','#ffc875',7);
    for(const i of [1,2,3]){jewel(g,w*i/4,6,6,'#fff6d8');jewel(g,w*i/4,h-6,6,'#fff6d8')}
  }else{
    const a=g.createLinearGradient(0,0,0,h);
    ['#ffcc7b','#ff7560','#eb3945','#990f35','#681233'].forEach((c,i)=>a.addColorStop(i*.25,c));
    plate(g,0,0,w,h,20,a);
  }
}
export function texture(kind){
  if(!maps.has(kind)){
    const c=document.createElement('canvas'),square=kind==='pointer'||kind==='mark';
    c.width=square?256:1024;c.height=square?256:112;
    paint(c.getContext('2d'),c.width,c.height,kind);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;maps.set(kind,map)
  }
  return maps.get(kind);
}
export function dress(bg,fill,boss=false){
  for(const [mesh,kind] of [[bg,'rail'],[fill,'life']]){
    const m=mesh.material;m.color.set(0xffffff);m.map=texture(kind);m.toneMapped=false;
    m.transparent=true;m.opacity=1;m.depthWrite=false;m.fog=false;
  }
  bg.scale.x*=1.08;bg.position.x=bg.scale.x*-.5;
  if(!boss){fill.scale.y=.68;bg.renderOrder=8;fill.renderOrder=9}
}
