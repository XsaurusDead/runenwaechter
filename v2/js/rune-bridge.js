import * as T from 'three';
import { SPELLS } from './spells.js';
import { RunePlayer,preloadRunes } from './rune-player.js';
import { sfx } from './audio.js';
import { zauberDa } from './zauberwerk.js';
import { stoss } from './zauberkunst.js';

const V=(...a)=>new T.Vector3(...a);
const bolts=new Map(Object.entries(SPELLS).filter(([,s])=>s.proj).map(([id,s])=>[s.proj,id]));
// Geschosse der Gegner mit eigenem RuneFX (Ebenen melden sie an): Art -> [ID, Größe des Einschlags, Größe im Flug, Farbe, Größe der Lache am Boden (0 = keine)]
const enemyBolts=new Map();
// Höchstzahl gleichzeitiger Einschläge je Geschossart; darüber nur Funken (die Brille setzt sie niedriger, siehe azgoroth.js)
export const boltCap={n:10};
export function registerRuneProj(kind,id,impact=1,size=1,color=0x9fe0ff,lache=0){enemyBolts.set(kind,{id,impact,size,color,lache})}
const zones={heil:'heilquell',ranken:'dornenranken',wolke:'giftwolke',zeit:'zeitblase',
  blizzard:'blizzard',fwall:'flammenwand',eiswall:'eiswall',falle:'runenfalle'};
const vomStab=new Set(['bolt','chain','channel','cone','nova','pulse','teleport']);
const buffs={schild:'frostschild',stein:'steinhaut',schleier:'nachtschleier'};
export const warmRuneFX=()=>preloadRunes(['eiswall','flammenwand',...Object.keys(SPELLS).filter(id=>SPELLS[id].kind)]);
export class RuneBridge extends RunePlayer {
  constructor(view){
    super(view.scene);this.view=view;void this.zw;this.lastCast=new Map();this.channels=new Map();
    this.ready=warmRuneFX();
  }
  clear(){super.clear();if(zauberDa())this.zw.ab();this.lastCast.clear();this.channels.clear()}
  ground(x,z,offset=.046){return V(x,this.view.L.heightAt(x,z)+offset,z)}
  cast(id,at,dir){
    if(!at)return;
    const x=at.x??at[0],z=at.z??at[2],key=id+'_'+Math.round(x*2)+'_'+Math.round(z*2);
    // A fan of predicted missiles shares a single muzzle flash.
    const now=this.view.time;
    if(now-(this.lastCast.get(key)??-1)<.099)return;
    this.lastCast.set(key,now);
    if(this.lastCast.size>100)this.lastCast.forEach((v,k)=>{if(v<now-.2)this.lastCast.delete(k)});
    this.play(id,'cast',{at,dir});
  }
  // Eigener Zauber an der Stabspitze. true: Das Zauberwerk zeichnet das Aufblitzen, die alten Funken entfallen (sonst liegen beide als heller Klecks vor dem Ziel).
  // Arten, die ihren Kreis ohnehin über Flug, Kette, Strahl, Kegel oder Nova zeigen, spielen ihn hier nicht doppelt.
  stab(id,at,dir){
    if(!zauberDa()||!this.has(id,'cast'))return false;
    if(!vomStab.has(SPELLS[id].kind))this.cast(id,at,dir);
    return true;
  }
  towerAt(x,y,z){
    if(y==null)return null;
    const t=this.view.zones.find(q=>q.k==='turm'&&q.t>0&&Math.hypot(x-q.x,z-q.z)<.65&&Math.abs(q.y+1.6-y)<.75);
    return t?.rune?.id;
  }
  projectile(kind,x,y,z,g){
    const fromTower=this.towerAt(x,y,z),eb=enemyBolts.get(kind);
    const id=eb?eb.id:fromTower&&['arkan','glut','funke','turm'].includes(kind)?fromTower:bolts.get(kind);
    if(!this.has(id,'flight'))return null;
    const at=V(x,y,z),shot=this.play(id,'flight',{at,scale:eb?.size});
    const v={mesh:shot.root,kind,col:eb?eb.color:SPELLS[id].color,trail:0,t:0,x,y,z,sx:x,sy:y,sz:z,vx:0,vy:0,vz:0,g};
    const dir=V();let started=false;
    v.st={tick:()=>{
      dir.set(v.vx,v.vy,v.vz);
      if(dir.lengthSq()>1e-8)shot.root.quaternion.setFromUnitVectors(FORWARD,dir.normalize());
      if(!started){started=true;if(this.has(id,'cast'))this.cast(id,at,dir)}
    },hit:p=>{
      shot.stop();
      if(eb){let n=0;for(const f of this.live)if(f.id===id&&f.part==='impact')n++;if(n>=boltCap.n){this.view.ctx.fx.emit(p.isVector3?p:V(...(Array.isArray(p)?p:[p.x,p.y,p.z])),10,eb.color,{speed:2.5,life:.4,gravity:2});return}}
      if(this.has(id,'impact'))this.play(id,'impact',{at:p,scale:eb?eb.impact:SPELLS[id].radius||1});
      if(eb?.lache)this.lache(id,p.isVector3?p:V(...(Array.isArray(p)?p:[p.x,p.y,p.z])),eb.lache);
    }};
    return v;
  }
  // Lache unter dem Einschlag: einmal die Phase area, nur auf begehbarem Boden in Reichweite, höchstens vier (Brille: zwei)
  lache(id,p,scale){
    const L=this.view.L,g=this.ground(p.x,p.z);if(!this.has(id,'area')||L.walk&&!L.walk(p.x,p.z)||Math.abs(p.y-g.y)>2.2)return;
    let n=0;for(const f of this.live)if(f.id===id&&f.part==='area')n++;if(n>=(boltCap.n<10?2:4))return;
    this.play(id,'area',{at:g,scale,loop:false});
  }
  zone(ev,z){
    const id=ev.k==='turm'?(ev.e==='feuer'?'runenturm':'arkanesgeschuetz'):ev.k==='brand'&&zauberDa()?'glutregen':zones[ev.k];
    if(!this.has(id,'area'))return false;
    const wall=!!SPELLS[id].hl,r=ev.r||SPELLS[id].radius||1;
    const scale=wall?[2*(ev.hl||SPELLS[id].hl),1,1]:ev.k==='turm'?1:[r,ev.k==='zeit'?r:1,r];
    z.rune=this.play(id,'area',{parent:z.g,scale,yaw:wall?-z.a:0});
    return true;
  }
  drop(z,finished=false){
    if(!z.rune)return;
    if(finished&&z.k==='eiswall'){
      this.play('eiswall','impact',{at:z.g.position,scale:z.rune.root.scale.toArray(),yaw:-z.a});
      sfx('frost');
    }
    // A trap removed early by zx has triggered. Timeout alone is not a hit.
    if(finished&&z.k==='falle'&&z.triggered)this.play('runenfalle','impact',{at:z.g.position,scale:z.r||3.2});
    z.rune.stop();z.g.removeFromParent();
  }
  // Explosion ohne eigenen Einschlag (Anhänger, Gegner): das Zauberwerk zeichnet sie in den Farben der Schule. Kam gerade ein Einschlag an dieser Stelle, zeigt der schon alles.
  stoss(e){if(!zauberDa())return false;stoss(this.zw,e);return true}
  channel(key,id,name,opt){
    let f=this.channels.get(key);
    if(!this.live.has(f)){
      f=this.play(id,name,{...opt,life:.29,end:()=>this.channels.delete(key)});
      this.channels.set(key,f);
    }
    f.left=.29;
    if(opt.to)this.segment(f,opt.at,opt.to);
    else {f.root.position.fromArray(opt.at);this.aim(f,opt.dir);f.root.scale.setScalar(opt.scale)}
    return f;
  }
  event(e){
    const view=this.view,remote=e.pid!==view.ctx.myId(),head=view.players?.find(p=>p.id===e.pid)?.head;
    const id=e.s||({ray:'arkanerstrahl',zap:'kugelblitz',bloom:'heilendebluete',step:'schattenschritt',buff:buffs[e.b]})[e.k];
    const s=SPELLS[id];
    if(e.k==='unbuff'){
      for(const f of this.live)if(f.buff&&f.buff.pid===e.pid&&f.buff.b===e.b)f.stop();
      return false;
    }
    if(!s||!this.has(id,s.kind==='chain'||e.k==='ray'||e.k==='zap'?'beam':'area'))return false;
    const at=()=>this.ground(e.x,e.z),origin=e.o||(head?[head.x,head.y-.29,head.z]:null);
    if(e.k==='buff'&&s.kind==='buff'){
      const f=this.play(id,'area',{life:e.d||s.dur,local:!remote,follow:f=>{
        const pl=view.players?.find(x=>x.id===e.pid);
        f.root.visible=!!pl;
        if(pl)f.root.position.set(pl.head.x,pl.head.y-.27,pl.head.z);
      }});
      f.buff=e;f.follow(f);
      if(remote||e.o)this.cast(id,origin);
      sfx(e.b==='schild'?'frost':e.b==='stein'?'heal':'fizzle');return true;
    }
    if(e.k==='bolt'&&e.pts?.length>1&&s.kind==='chain'){
      this.cast(id,e.pts[0],V(...e.pts[1]).sub(V(...e.pts[0])));
      for(let j=1;j<e.pts.length;j++){
        this.play(id,'beam',{at:e.pts[j-1],to:e.pts[j],life:id==='sonnenstrahl'?.226:.272});
        this.play(id,'impact',{at:e.pts[j]});
      }
      if(remote)sfx('lightning');return true;
    }
    if(e.k==='zap'&&this.has(id,'beam')){
      this.play(id,'beam',{at:e.a,to:e.b,life:.163});this.play(id,'impact',{at:e.b,scale:.52});return true;
    }
    if(e.k==='ray'&&s.mode==='ray'){
      if(!e.n||e.n===1){this.cast(id,e.a,V(...e.b).sub(V(...e.a)));if(remote)sfx('missile')}
      const segs=[[e.a,e.b]];if(e.b2)segs.push([e.b,e.b2]);
      segs.forEach(([a,b],n)=>{
        this.channel(id+':'+e.pid+':'+n,id,'beam',{at:a,to:b});
        this.play(id,'impact',{at:b,scale:.554});
      });
      return true;
    }
    if(e.k==='cone'&&e.o&&Array.isArray(e.d)){
      const opt={at:e.o,dir:e.d,scale:e.range||s.range};
      if(s.kind==='channel'){
        const key=id+':'+e.pid;
        if(!this.live.has(this.channels.get(key)))this.cast(id,e.o,e.d);
        this.channel(key,id,'area',opt);
        if(e.b)this.play(id,'impact',{at:e.b});
      }else{
        this.cast(id,e.o,e.d);this.play(id,'area',{...opt,loop:false});
        if(remote)sfx(e.el==='feuer'?'fireball':'frost');
      }
      return true;
    }
    if(e.k==='nova'||e.k==='bloom'){
      const r=e.r||s.radius;this.cast(id,origin||at());
      this.play(id,'area',{at:at(),scale:[r,1,r],loop:false});
      sfx(e.k==='nova'?'frost':'heal');return true;
    }
    if(s.kind==='strike'&&['meteor','donner','seele'].includes(e.k)){
      const target=at(),r=e.r||s.radius,d=e.d||s.delay,lightning=id==='donnerschlag';
      this.play(id,'area',{at:target,scale:[r,1,r],life:d,end:()=>{
        this.play(id,'impact',{at:target,scale:r});
        if(lightning)sfx('lightning');
      }});
      const fall=this.play(id,'flight',{at:target,dir:[0,-1,0],life:d,follow:f=>{
        const t=Math.min(1,f.age/d);
        f.root.visible=!lightning||t>.71;
        f.root.position.y=target.y+(lightning?0:(id==='seelenernte'?3:14)*(1-t*t));
      }});
      fall.follow(fall);sfx('meteorCall');return true;
    }
    if(e.k==='curse'&&s.kind==='curse'){
      const p=V(e.x,e.y,e.z);
      if(remote||e.o)this.cast(id,origin);
      this.play(id,'impact',{at:p});
      const target=view.enemies.get(e.target??e.id)||[...view.enemies.values()].find(v=>!v.dead&&Math.hypot(v.root.position.x-e.x,v.root.position.z-e.z)<.72);
      target?.runeMark?.stop();
      const f=this.play(id,'area',{at:p.add(V(0,.84,0)),life:s.dur,follow:f=>{
        if(target?.dead||target&&!target.root.parent){f.stop();return}
        if(target)f.root.position.copy(target.root.position).y+=(target.look.bar||target.def.hc*2)+.741;
        f.root.quaternion.copy(view.ctx.camera.getWorldQuaternion(orientation));
      }});
      if(target){target.runeMark=f;f.end=()=>{if(target.runeMark===f)target.runeMark=null}}
      sfx('fizzle');return true;
    }
    if(e.k==='step'&&e.a&&e.b){
      const a=this.ground(...e.a),b=this.ground(...e.b);
      this.cast(id,a.clone().add(V(0,1,0)));
      if(e.decoy)this.play(id,'area',{at:a,loop:false});
      this.play(id,'impact',{at:b.add(V(0,1,0))});
      if(remote)sfx('portal');return true;
    }
    return false;
  }
}
const FORWARD=V(0,0,-1),orientation=new T.Quaternion();

