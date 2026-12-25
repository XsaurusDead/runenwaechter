// Runenwächter 2 · visual layer only. All positions are in metres, all times in seconds.
import * as T from 'three';
import { lader } from './lader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { zauberwerk, zauberDa, kannZauber } from './zauberwerk.js';

const loader = lader;
const library = new Map(), pending = new Map();
const forward = new T.Vector3(0,0,-1), up = new T.Vector3(0,1,0);
const vec = (v) => v?.isVector3 ? v.clone() : Array.isArray(v) ? new T.Vector3(...v) : new T.Vector3(v.x,v.y,v.z);

export function registerRune(id, gltf) {
  const effects = new Map();
  for (const clip of gltf.animations) {
    const name=clip.name, group=new T.Group();
    const mesh=gltf.scene.getObjectByName(name), gate=gltf.scene.getObjectByName('gate_'+name);
    if (!mesh || !gate) throw new Error('RuneFX: '+id+' / '+name);
    group.add(mesh,gate);
    mesh.traverse(o=>{
      if(!o.isMesh) return;
      o.frustumCulled=false;
      o.material.fog=false;
      if(o.material.name==='Glow'){
        o.material.blending=T.AdditiveBlending;
        o.material.depthWrite=false;
        o.material.forceSinglePass=true;
        o.renderOrder=3;
      }
    });
    const tracks=clip.tracks.filter(t=>!t.name.startsWith('gate_')||t.name==='gate_'+name+'.scale');
    effects.set(name,{group,clip:new T.AnimationClip(name,clip.duration,tracks)});
  }
  library.set(id,effects);
}
// Vorlagen aller geladenen Effekte (Stoffe und Formen sind dieselben, die später gespielt werden)
// ohne: Effekte, die hier niemand auslösen kann (Gegner anderer Ebenen)
export function* runeSamples(ohne=new Set()){
  for(const [id,e] of library)if(!ohne.has(id))for(const {group} of e.values())yield group;
  // Schutzzauber um den eigenen Kopf tragen eine durchsichtige Fassung
  if(!zauberDa())for(const id of ['frostschild','steinhaut','nachtschleier']){
    const src=library.get(id)?.get('area');if(!src)continue;
    if(!ownSamples.has(id)){const g=clone(src.group);sheer(g);ownSamples.set(id,g)}
    yield ownSamples.get(id);
  }
}
export function* runeGroups(ids){for(const id of ids)for(const {group} of library.get(id)?.values()||[])yield group}
const ownSamples=new Map();
const sheer=root=>root.traverse(o=>{
  if(!o.isMesh)return;
  o.material=o.material.clone();o.userData.privateMaterial=true;
  o.material.transparent=true;o.material.depthWrite=false;o.material.opacity*=.19;
});
// Augenschutz: Was näher als ab/bis Meter vor der Kamera liegt, blendet aus (Glut weich, feste Teile lösen sich gekörnt auf). Ohne ihn füllen
// Zähne, Klingen und Lichtbögen eines Treffers in der Brille das ganze Bild. Einmal nach dem Laden aufrufen, vor dem ersten Zeichnen.
export function augennah(ids,ab=.4,bis=1.15){
  for(const id of ids)for(const {group} of library.get(id)?.values()||[])group.traverse(o=>{
    if(!o.isMesh||o.material.userData.nah)return;
    const m=o.material,fest=m.name==='Core',z=n=>n.toFixed(2);m.userData.nah=true;
    m.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vNah;')
        .replace('#include <project_vertex>','#include <project_vertex>\nvNah = length(mvPosition.xyz);');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vNah;')
        .replace('#include <opaque_fragment>',fest
          ?`if (vNah < ${z(ab)} + ${z((bis-ab)*.5)} * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;\n#include <opaque_fragment>`
          :`#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(${z(ab)}, ${z(bis)}, vNah);`);
    };
    m.customProgramCacheKey=()=>'nah'+(fest?'fest':'glut')+z(ab)+z(bis);m.needsUpdate=true;
  });
}
export function loadRune(id) {
  if(library.has(id)) return Promise.resolve();
  if(pending.has(id)) return pending.get(id);
  if(!/^[a-z0-9_]+$/.test(id)) return Promise.reject(Error('RuneFX ID'));
  const url=new URL('../assets/spells/'+id+'/'+id+'.glb',import.meta.url);
  const job=loader.loadAsync(url.href).then(g=>registerRune(id,g)).finally(()=>pending.delete(id));
  pending.set(id,job);
  return job;
}
export async function preloadRunes(ids) {
  const queue=Array.from(new Set(ids)).filter(id=>!(zauberDa()&&kannZauber(id))), failed=[];
  async function worker(){
    while(queue.length){
      const id=queue.shift();
      try{await loadRune(id)}catch(e){failed.push(id);console.warn('RuneFX fallback:',id,e)}
    }
  }
  await Promise.all(Array.from({length:4},worker));
  return failed;
}

// One instance contains only the requested phase. Materials and geometry stay cached.
export class RunePlayer {
  // tempo: solange ein Gegner ausholt, laufen neue Effekte im Takt seiner Ausholzeit (view.js)
  constructor(scene){this.scene=scene;this.live=new Set();this.pool=new Map();this.spares=0;this.tempo=1}
  // Zauber der Spieler zeichnet das Zauberwerk (zauberwerk.js); alles andere kommt aus den GLB-Dateien
  get zw(){return this.view?zauberwerk(this.view):null}
  has(id,part){return (this.view&&zauberDa()&&kannZauber(id,part))||(library.get(id)?.has(part)??false)}
  play(id,part,opts={}){
    if(this.view&&zauberDa()&&kannZauber(id,part))return this.zw.spiele(this,id,part,opts);
    const src=library.get(id)?.get(part);
    if(!src) return null;
    const key=id+'/'+part;
    const cached=opts.local?null:this.pool.get(key)?.pop();
    if(cached)this.spares--;
    const root=cached?.root||clone(src.group), mixer=cached?.mixer||new T.AnimationMixer(root);
    root.position.set(0,0,0);root.quaternion.identity();root.scale.setScalar(1);root.visible=true;
    root.name=id+'_'+part;
    (opts.parent||this.scene).add(root);
    const action=mixer.clipAction(src.clip);
    const loop=opts.loop??['area','beam','flight'].includes(part);
    action.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
    action.clampWhenFinished=!loop;
    action.timeScale=this.tempo;
    action.play();mixer.update(0);
    const grow=[],state={id,part,root,mixer,action,age:0,duration:src.clip.duration,
      left:(opts.life??(loop?Infinity:src.clip.duration))/this.tempo,follow:opts.follow,end:opts.end,
      grow,loop,key,reuse:!opts.local&&['cast','impact','flight','beam'].includes(part),stop:()=>this.stop(state)};
    if(opts.at)root.position.copy(vec(opts.at));
    if(opts.scale!=null)Array.isArray(opts.scale)?root.scale.fromArray(opts.scale):root.scale.setScalar(opts.scale);
    if(opts.dir)state.aim=v=>this.aim(state,v);
    if(opts.dir)this.aim(state,opts.dir);
    if(opts.to)this.segment(state,opts.at,opts.to);
    if(opts.yaw!=null)root.rotation.y=opts.yaw;
    if(opts.rise!==false) root.traverse(o=>{
      if(o.isBone&&o.userData.rise!=null)grow.push({bone:o,delay:o.userData.rise,scale:o.scale.clone()});
    });
    if(opts.local)sheer(root);
    this.live.add(state);
    this.grow(state);
    return state;
  }
  aim(f,v){
    const d=vec(v);
    if(d.lengthSq()>1e-10)f.root.quaternion.setFromUnitVectors(forward,d.normalize());
  }
  segment(f,a,b){
    const d=vec(b).sub(vec(a));
    f.root.position.copy(vec(a));f.root.scale.y=d.length();
    if(f.root.scale.y>1e-6)f.root.quaternion.setFromUnitVectors(up,d.normalize());
  }
  grow(f){
    for(const g of f.grow){
      const u=Math.min(1,Math.max(0,(f.age/.385-g.delay)/.49));
      // Animated scale is refreshed by the mixer, constant scale from bind pose.
      const k=1-(1-u)**3;
      if(f.id==='eiswall'||f.id==='dornenranken')g.bone.scale.copy(g.scale);
      g.bone.scale.multiplyScalar(k);
    }
    if(f.age>=.386) f.grow.length=0;
  }
  update(dt){
    const W=this.zw;W?.beginn(dt);
    for(const f of this.live){
      if(!f.root.parent){this.stop(f);continue}
      f.age+=dt;f.left-=dt;f.mixer?.update(dt);
      if(f.grow.length)this.grow(f);
      // Ein Fehler in einem Zauberbild beendet nur dieses Bild, nie die Spielschleife
      try{if(f.follow)f.follow(f,dt);if(f.zw&&this.live.has(f))f.bild(dt)}catch(e){console.warn('Zauberbild '+f.id+'/'+f.part,e);f.neu=true;this.stop(f);continue}
      if(f.left<=0){this.stop(f);f.end?.(f)}
    }
    W?.schluss();
  }
  stop(f){
    if(!f||!this.live.delete(f))return;
    if(f.zw){f.ab();f.root.removeFromParent();return}
    f.root.removeFromParent();f.mixer.stopAllAction();
    if(f.reuse&&this.spares<24){
      const bin=this.pool.get(f.key)||[];
      if(bin.length<5){
        bin.push({root:f.root,mixer:f.mixer});
        this.pool.set(f.key,bin);this.spares++;return;
      }
    }
    this.release(f);
  }
  release({root,mixer}){
    mixer.uncacheRoot(root);
    root.traverse(o=>{
      if(o.isSkinnedMesh)o.skeleton.dispose();
      if(o.userData.privateMaterial)o.material.dispose();
    });
  }
  clear(){
    for(const f of this.live)this.stop(f);
    for(const bin of this.pool.values())for(const item of bin)this.release(item);
    this.pool.clear();this.spares=0;
  }
}
