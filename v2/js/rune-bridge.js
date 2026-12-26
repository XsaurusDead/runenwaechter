import * as T from 'three';
import { SPELLS } from './spells.js';
import { RunePlayer,preloadRunes } from './rune-player.js';
import { sfx } from './audio.js';
import { zauberDa,klangVon,TH } from './zauberwerk.js';
import { stoss,treffer,knall,saeule } from './zauberkunst.js';
import './zauberkunst2.js';
import './zauberkunst3.js';
import './zauberkunst4.js';
import { NEU_KEYS } from './zauberwesen.js';

const V=(...a)=>new T.Vector3(...a);
const bolts=new Map(Object.entries(SPELLS).filter(([,s])=>s.proj).map(([id,s])=>[s.proj,id]));
bolts.set('kristall','kristallkranz');   // Salve am Ende des legendären Kristallkranzes
// Geschosse der Gegner mit eigenem RuneFX (Ebenen melden sie an): Art -> [ID, Größe des Einschlags, Größe im Flug, Farbe, Größe der Lache am Boden (0 = keine)]
const enemyBolts=new Map();
// Höchstzahl gleichzeitiger Einschläge je Geschossart; darüber nur Funken (die Brille setzt sie niedriger, siehe azgoroth.js)
export const boltCap={n:10};
export function registerRuneProj(kind,id,impact=1,size=1,color=0x9fe0ff,lache=0){enemyBolts.set(kind,{id,impact,size,color,lache})}
const zones={heil:'heilquell',ranken:'dornenranken',wolke:'giftwolke',zeit:'zeitblase',
  blizzard:'blizzard',fwall:'flammenwand',eiswall:'eiswall',falle:'runenfalle'};
// Bodenspuren der eigenständigen Zauber: Phase spur
// Hier zeigt das Ereignis area das ganze Bild, das Wesen im Spielkern hat kein eigenes
const perEreignis=new Set(['zeitumkehr','drachenzorn']);
const spuren={glutspur:'feuerrad',eisspur:'lawine',urglut:'drachenzorn'};
const vomStab=new Set(['bolt','chain','channel','cone','nova','pulse','teleport']);
const buffs={schild:'frostschild',stein:'steinhaut',schleier:'nachtschleier'};
export const warmRuneFX=()=>preloadRunes(['eiswall','flammenwand',...Object.keys(SPELLS).filter(id=>SPELLS[id].kind)]);
export class RuneBridge extends RunePlayer {
  constructor(view){
    super(view.scene);this.view=view;void this.zw;this.lastCast=new Map();this.channels=new Map();this.da=new Map();
    this.ready=warmRuneFX();
  }
  clear(){super.clear();if(zauberDa())this.zw.ab();this.lastCast.clear();this.channels.clear();this.da.clear()}
  klang(id,part){const t=klangVon(id,part);if(t)sfx(t)}
  // Laufende Wesen (zauberwesen.js) aus dem Schnappschuss: zeigen, weich nachführen, wegnehmen
  wesen(liste){
    const jetzt=this.view.time,da=new Set();
    for(const [id,ki,x,y,z,rot,st,v,rest,by,ids] of liste){
      const s=NEU_KEYS[ki];if(!s||perEreignis.has(s)||!this.has(s,'area'))continue;da.add(id);
      let f=this.da.get(id);
      if(!f||!this.live.has(f)){
        f=this.play(s,'area',{at:[x,y,z],yaw:rot,local:by===this.view.ctx.myId(),follow:(f,dt)=>fuehre(this.view,f,dt)});
        Object.assign(f,{yaw:rot,ziel:{x,y,z,rot,t:jetzt,vx:0,vy:0,vz:0,vr:0},wz:{st,v,rest,ids,by,alt:Math.max(0,(SPELLS[s].dur||0)-rest)}});
        this.da.set(id,f);this.klang(s,'area');continue;
      }
      const Z=f.ziel,W=f.wz,d=Math.max(0.02,jetzt-Z.t);
      if(jetzt>Z.t){Z.vx=(x-Z.x)/d;Z.vy=(y-Z.y)/d;Z.vz=(z-Z.z)/d;Z.vr=winkel(rot-Z.rot)/d;if(Math.hypot(Z.vx,Z.vz)>40)Z.vx=Z.vz=0}
      Z.x=x;Z.y=y;Z.z=z;Z.rot=rot;Z.t=jetzt;W.st=st;W.v=v;W.rest=rest;W.ids=ids;
    }
    for(const [id,f] of this.da)if(!da.has(id)){this.da.delete(id);f.stop()}
  }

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
      if(this.has(id,'impact'))this.play(id,'impact',{at:p,scale:eb?eb.impact:SPELLS[id].radius||1,...(!eb&&started?{dir}:0)});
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
    if(spuren[ev.k]){const id=spuren[ev.k];if(!this.has(id,'spur'))return false;const r=ev.r||1;z.rune=this.play(id,'spur',{parent:z.g,scale:[r,1,r],loop:true,dauer:9});this.klang(id,'spur');return true}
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
  // Schaden an einem Gegner: Trefferfunken, sofern dort nicht gerade ein Einschlag zu sehen ist; je Gegner höchstens gut dreimal in der Sekunde
  getroffen(v,c){
    if(!zauberDa())return;const w=this.zw,p=v.root.position,t=w.t;if(t-(v.funkT??-9)<.3&&t>=(v.funkT??0))return;v.funkT=t;
    w.nach(.07,()=>{if(v.dead&&!v.root.parent||w.treffer.some(q=>w.t-q[2]<.4&&Math.hypot(q[0]-p.x,q[1]-p.z)<1.4+(v.def.radius||.5)))return;treffer(w,V(p.x,p.y+(v.def.hc||.8),p.z),Math.min(1.6,v.def.radius||.5),c)});
  }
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
    if(e.k==='rubin'){if(zauberDa()){const w=this.zw,p=V(e.x,e.y+1.2,e.z),b=this.ground(e.x,e.z,0);knall(w,p,1.2,TH.blut,{rauch:.6,funken:2.4,licht:false});saeule(w,b,.8,24,TH.blut,2,.4);saeule(w,b,.3,24,TH.gott,2,.5);w.boden({x:e.x,z:e.z,r:3,art:0,th:TH.gott,feld:TH.blut,d:6,kraft:.9});w.funk(p,60,{th:TH.gott,v:7,leben:1.6,gr:.1,g:3});w.beben(p,16,.6)}sfx('sternauf');return true}
    // Flugbesen in der Truhe: Windstoß mit Sternen und Lichtsäule, je seltener, desto höher und kräftiger
    if(e.k==='besenfund'){if(zauberDa()){const w=this.zw,q=e.q||0,th=[TH.wind,TH.eis,TH.arkan,TH.gott,TH.blut,TH.gott][q]??TH.gott,p=V(e.x,e.y+1.2,e.z),b=this.ground(e.x,e.z,0);knall(w,p,.7+q*.12,th,{rauch:.4,funken:1+q*.35,licht:false});saeule(w,b,.35+q*.09,8+q*4,th,1.8+q*.3,.4);w.boden({x:e.x,z:e.z,r:1.6+q*.35,art:0,th,feld:th,d:3+q*.6,kraft:.8});w.funk(p,24+q*14,{th,v:4+q*.7,leben:1.4,gr:.09,g:1.5});if(q>2)w.beben(p,14,.3+q*.05)}sfx('besenfund');return true}
    if(e.k==='mythos'){if(zauberDa()){const w=this.zw,p=V(e.x,e.y,e.z),b=this.ground(e.x,e.z,0);knall(w,p,2.4,TH.mythos,{rauch:1.4,funken:2});saeule(w,b,1.1,16,TH.mythos,2.4,1.4);w.boden({x:e.x,z:e.z,r:3.4,art:0,th:TH.mythos,feld:TH.auge,d:4,kraft:1.6});w.boden({x:e.x,z:e.z,r:3,art:3,th:TH.mythos,d:4});w.beben(p,12,.6)}sfx('mythos');return true}
    // Einmalige Bilder der eigenständigen Zauber: Phase e.p am Ort, Größe e.r, Blickwinkel e.a, ohne eigene Dauer läuft sie e.d Sekunden
    if(e.k==='neu'){
      if(e.p==='cast'){if(remote)this.cast(e.s,[e.x,e.y,e.z],V(...e.d));return true}
      if(!this.has(e.s,e.p))return true;
      const f=this.play(e.s,e.p,{at:[e.x,e.y,e.z],scale:e.p==='impact'&&e.r||1,yaw:e.a,loop:false,...(e.v?{dir:V(...e.v)}:0)});
      f.e=e;if(e.d&&!f.fest){f.dauer=f.left=e.d}this.klang(e.s,e.p);return true;
    }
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
        this.channel(id+':'+e.pid+':'+n+(e.m||''),id,'beam',{at:a,to:b});
        this.play(id,'impact',{at:b,scale:.554});
      });
      return true;
    }
    if(e.k==='cone'&&e.o&&Array.isArray(e.d)){
      const opt={at:e.o,dir:e.d,scale:e.range||s.range};
      if(s.kind==='channel'){
        const key=id+':'+e.pid+(e.m||'');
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
const winkel=(d)=>((d+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
// Dinge, die an einem Spieler hängen, folgen seinem Kopf ohne Verzögerung (Versatz nach oben), alles andere fährt weich zwischen den Schnappschüssen
const AM_SPIELER={kristallkranz:-.45,gewitterwolke:1.9,blutpakt:0,sensenwirbel:-.5,klingenthron:0};
function fuehre(view,f,dt){
  const Z=f.ziel,W=f.wz;if(!Z)return;W.rest-=dt;W.alt+=dt;
  const r=f.root,kopf=f.id in AM_SPIELER&&view.players?.find(p=>p.id===W.by)?.head;
  const vor=Math.min(.25,Math.max(0,view.time-Z.t)),x=Z.x+Z.vx*vor,y=Z.y+Z.vy*vor,z=Z.z+Z.vz*vor,rot=Z.rot+Z.vr*vor;   // letzter Stand plus Tempo
  const q=1-Math.exp(-dt*16);
  if(kopf)r.position.set(kopf.x,kopf.y+AM_SPIELER[f.id],kopf.z);
  else r.position.set(r.position.x+(x-r.position.x)*q,r.position.y+(y-r.position.y)*q,r.position.z+(z-r.position.z)*q);
  f.yaw+=winkel(rot-f.yaw)*(1-Math.exp(-dt*20));r.rotation.y=f.yaw;
}
