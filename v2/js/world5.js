// Ebene 5 – Der Höllenschlund: sichtbare Welt. Eine große Vulkanhalle über einem Lavasee, rundum Lavafälle,
// Plattform und Dämme aus Basaltsäulen. Fels ist mit eingebranntem Licht gefärbt (kein Echtzeitlicht nötig).
import { Wetter } from './wetter.js';
import { hatHimmel, istLeicht } from './himmel.js';
import { nimmLuft } from './luft.js';
import * as THREE from 'three';
import { still } from './scenegraph.js';
import { werte, lib, FOLIAGE, FROST, disposeGroup } from './assets.js';
import { GLOW } from './fx.js';
import { makeRng } from './rng.js';
import { LAVA_Y, PLAT_R, WALL_R } from './layout5.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOISE = `float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1.,0.)), f.x), mix(h21(i+vec2(0.,1.)), h21(i+vec2(1.,1.)), f.x), f.y); }`;

// ---------------------------------------------------------------- Fels mit eingebranntem Licht
const ORANGE = new THREE.Color(1.0, 0.34, 0.07);
// Farbe einer Fläche: schwaches Licht von oben, Glut von unten (nimmt mit der Höhe über der Lava ab)
function lit(out, base, ny, y, glow = 1, jit = 1, add = 0, dir = 0) {
  const up = Math.max(0, ny), side = 1 - Math.abs(ny), amb = (0.55 + up * 0.85 + side * (0.1 + Math.max(0, dir) * 0.75)) * jit;
  const k = Math.exp(-Math.max(0, y - LAVA_Y) / 3.4) * (Math.max(0, -ny) * 0.9 + side * 0.55 + up * 0.03) * glow * 0.17 + add * (1 - up * 0.7) * jit;
  out[0] = base.r * amb + ORANGE.r * k; out[1] = base.g * amb + ORANGE.g * k; out[2] = base.b * amb + ORANGE.b * k;
}
// Sammelt Dreiecke (Position + Farbe) vieler Felsstücke in einem Netz
class Rock {
  constructor() { this.pos = []; this.col = []; }
  // geo: beliebige Geometrie (wird in einzelne Dreiecke zerlegt), base: Grundfarbe, glowFn(x,y,z) -> zusätzliche Glut
  add(geo, base, { jitter = 0.14, glow = 1, addFn = null, rng = Math.random } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, c = [0, 0, 0];
    const a = V(), b = V(), d = V(), n = V();
    for (let i = 0; i < P.count; i += 3) {
      a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); d.fromBufferAttribute(P, i + 2);
      n.subVectors(b, a).cross(V().subVectors(d, a)).normalize();
      const jit = 1 - jitter + rng() * jitter * 2;
      const dir = n.x * 0.55 + n.z * 0.83; // schwaches Richtungslicht, damit Kanten sichtbar bleiben
      for (const v of [a, b, d]) { lit(c, base, n.y, v.y, glow, jit, addFn ? addFn(v.x, v.y, v.z) : 0, dir); this.pos.push(v.x, v.y, v.z); this.col.push(c[0], c[1], c[2]); }
    }
    g.dispose(); if (g !== geo) geo.dispose();
  }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; }
}
const BASALT = [0x34302e, 0x3c3633, 0x2c2928, 0x403a36, 0x38302c].map(c => new THREE.Color(c));

// ---------------------------------------------------------------- Texturen
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
// Kachelbare Basaltplatten: Köpfe sechseckiger Säulen, gemalt
function basaltTex(r) {
  return canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#1c1816'; g.fillRect(0, 0, W, W);
    const cols = 4, rows = 4, w = W / cols, rh = W / rows;
    for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) {
      const cx = (i + (((j % 2) + 2) % 2 ? 0.5 : 0)) * w, cy = j * rh, s = makeRng(((i + cols) % cols) * 31 + ((j + rows) % rows) * 977 + 5), v = 0.62 + s() * 0.38;
      const pts = [[0, -2 / 3], [0.5, -1 / 3], [0.5, 1 / 3], [0, 2 / 3], [-0.5, 1 / 3], [-0.5, -1 / 3]].map(([px, py]) => [cx + px * (w - 9), cy + py * (rh - 6) * 1.0]);
      g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      const gr = g.createLinearGradient(cx - w / 2, cy - rh / 2, cx + w / 2, cy + rh / 2); gr.addColorStop(0, `rgb(${Math.round(98 * v)},${Math.round(90 * v)},${Math.round(86 * v)})`); gr.addColorStop(1, `rgb(${Math.round(64 * v)},${Math.round(58 * v)},${Math.round(56 * v)})`);
      g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(150,140,130,0.25)'; g.lineWidth = 3; g.stroke();
      g.save(); g.clip(); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${s() < 0.5 ? '0,0,0' : '160,150,140'},${0.05 + s() * 0.08})`; g.beginPath(); g.ellipse(cx + (s() - 0.5) * w, cy + (s() - 0.5) * rh, 6 + s() * 22, 4 + s() * 12, s() * 3, 0, 7); g.fill(); } g.restore();
    }
    void r;
  });
}

// Feinstruktur für den Fels: Körnung, Flecken und Risse, nahtlos kachelbar. Der Shader legt sie nach Weltkoordinaten
// auf jede Felsfläche (zwei Größen übereinander), so bekommen Wände, Decke, Säulen und Tropfsteine Textur ohne eigene UVs.
function rockDetailTex() {
  const r = makeRng(7331);
  return canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, W, W);
    const wrap = (fn) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * W, a = 8 + r() * 46, b = 5 + r() * 26, rot = r() * 3.14, dark = r() < 0.55, al = 0.04 + r() * 0.1;
      wrap(() => { g.fillStyle = `rgba(${dark ? '0,0,0' : '255,255,255'},${al})`; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); }); }
    for (let i = 0; i < 46; i++) { let x = r() * W, y = r() * W, a = r() * 6.28; const n = 5 + Math.floor(r() * 9), pts = [[x, y]]; for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * (8 + r() * 20); y += Math.sin(a) * (8 + r() * 20); pts.push([x, y]); }
      const lw = 0.8 + r() * 1.8, al = 0.25 + r() * 0.4;
      wrap(() => { g.strokeStyle = `rgba(0,0,0,${al})`; g.lineWidth = lw; g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
        g.strokeStyle = `rgba(255,255,255,${al * 0.35})`; g.lineWidth = lw * 0.7; g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(px + 1.2, py + 1.4) : g.moveTo(px + 1.2, py + 1.4)); g.stroke(); }); }
    const img = g.getImageData(0, 0, W, W), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 34; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0);
  });
}

// ---------------------------------------------------------------- Aufbau
export function buildWorld5(L, scene, Q = 1) {
  FOLIAGE.value = 0;
  const r = makeRng(L.seed ^ 0x51f3);
  const group = still(new THREE.Group()); group.name = 'ebene3'; scene.add(group);
  const U = { t: { value: 0 }, heat: { value: 1 } };
  const fogColor = new THREE.Color(0x2a0c06);
  const rockMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const rockDet = rockDetailTex(); rockDet.colorSpace = THREE.NoColorSpace;
  rockMat.onBeforeCompile = (sh) => {
    sh.uniforms.uDet = { value: rockDet };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet; varying vec3 vWp;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 fn = abs(normalize(cross(dFdx(vWp), dFdy(vWp))));
      vec2 duv = fn.x > fn.y && fn.x > fn.z ? vWp.zy : (fn.y > fn.z ? vWp.xz : vWp.xy);
      float det = texture2D(uDet, duv * 0.085).r * 0.6 + texture2D(uDet, duv * 0.37 + 0.31).r * 0.4;
      diffuseColor.rgb *= 0.42 + det * 1.16;`);
  };
  rockMat.customProgramCacheKey = () => 'fels3';
  const rock = new Rock(), near = new Rock();
  const pick = () => BASALT[Math.floor(r() * BASALT.length)];

  // Glutkrone: einmal pro Bereich zusammenfassen. Die rotierenden Teile teilen
  // sich dasselbe Material und dieselbe Uhr mit den glühenden Steinen.
  const GK = {"GK_Ankunft":{"Kranz":[[0,4.51,0.466],[0,0,1],-1,1]},
    "GK_Heimkehr":{"Kranz":[[0,4.51,0.466],[0,0,1],-1,1]},
    "GK_Turm":{"Lohe0":[[0,11.96,0],[0,0,1],0.154,5],"Lohe1":[[-0.31958,11.96,0.55404],[1,0,0],0.189,6],"Lohe2":[[-0.32024,11.96,-0.55366],[0,0,1],0.224,7],"Lohe3":[[0.6396,11.96,-0.00076],[1,0,0],0.259,8]},
    "GK_Turm_fern":{"Lohe0":[[0,11.96,0],[0,0,1],0.154,5],"Lohe1":[[-0.31958,11.96,0.55404],[1,0,0],0.189,6]},
    "GK_Fackel":{"Lohe0":[[0,1.978,0],[0,0,1],0.154,5],"Lohe1":[[-0.0799,1.978,0.13851],[1,0,0],0.189,6],"Lohe2":[[-0.08006,1.978,-0.13841],[0,0,1],0.224,7],"Lohe3":[[0.1599,1.978,-0.00019],[1,0,0],0.259,8]},
    "GK_Fackel_fern":{"Lohe0":[[0,1.978,0],[0,0,1],0.154,5],"Lohe1":[[-0.0799,1.978,0.13851],[1,0,0],0.189,6]},
    "GK_Becken":{"Lohe0":[[0,1.184,0],[0,0,1],0.154,5],"Lohe1":[[-0.18335,1.184,0.31786],[1,0,0],0.189,6],"Lohe2":[[-0.18373,1.184,-0.31764],[0,0,1],0.224,7],"Lohe3":[[0.36695,1.184,-0.00043],[1,0,0],0.259,8]},
    "GK_Banner":{"Tuch":[[0,3.95,0.087],[1,0,0],0.131,3]},
    "GK_Siegel":{"Rune":[[0,2.38,0],[0,1,0],-1,1]},
    "GK_Kette":{"Lot":[[0,0,0],[0,0,1],0.063,2]},
    "GK_Kette_fern":{"Lot":[[0,0,0],[0,0,1],0.063,2]},
    "GK_Kaefig":{"Pendel":[[0,0,0],[0,0,1],0.107,2]},
    "GK_Zapfen":{"Tropfen":[[0,-0.943,0],[0,0,1],0.194,3]},
    "GK_Geysir":{"Strahl0":[[0,0,0],[0,1,0],1,-4],"Strahl1":[[0,0,0],[0,1,0],1,-5],"Strahl2":[[0,0,0],[0,1,0],1,-6]},
    "GK_Schlot":{"Lohe0":[[0,2.24,0],[0,0,1],0.154,5],"Lohe1":[[-0.05777,2.24,0.10015],[1,0,0],0.189,6],"Lohe2":[[-0.05789,2.24,-0.10008],[0,0,1],0.224,7],"Lohe3":[[0.11562,2.24,-0.00014],[1,0,0],0.259,8]},
    "GK_Druse":{"Splitter":[[0,1.29,0],[0,1,0],-1,1]},
    "GK_Lilie":{"Kelch":[[0,0.052,0],[0,0,1],0.106,3]},
    "GK_Ei":{"Brut":[[0,0.136,0],[0,0,1],0.065,2]},
    "GK_Kelch":{"Funken":[[0,0.514,0],[0,1,0],-1,2]},
    "GK_Rad":{"Rad":[[0,0,0],[0,0,1],-1,1]}};
  const batches = new Map(), rich = Q >= .7, deco = makeRng(L.seed ^ 0xab74);
  const surface = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  surface.customProgramCacheKey = () => 'glutkrone1';
  surface.onBeforeCompile = sh => {
    sh.uniforms.ashMap = { value: rockDet };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 weather; uniform sampler2D ashMap;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float d = texture2D(ashMap,weather.xy).r;
        diffuseColor.rgb *= mix(.22+1.48*d,1.,weather.z);`);
    sh.uniforms.gTime = U.t; sh.uniforms.gHeat = U.heat;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 weather; uniform float gTime, gHeat;
      attribute vec4 joint, axle;
      attribute vec2 phaseGlow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        weather = vec3((position.xy+position.z*vec2(.81,-.51))*.58, phaseGlow.y);
        float m = phaseGlow.x + gTime * 0.78539816;
        if(axle.w > 0.0) {
          float a = joint.w < 0.0 ? m * axle.w : joint.w * sin(m * axle.w);
          vec3 q = position - joint.xyz;
          transformed = joint.xyz + q*cos(a) + cross(axle.xyz,q)*sin(a) + axle.xyz*dot(axle.xyz,q)*(1.-cos(a));
        } else if(axle.w < 0.0) {
          float t = fract(-m * axle.w * 0.15915494);
          transformed.y = joint.y + (position.y-joint.y)*(.018 + 3.928*t*(1.-t));
        }
        vColor.rgb *= 1.0 + phaseGlow.y * (.12*sin(2.0*m + .6*position.y) + .17*(gHeat-1.0));`);
  };
  const litGK = { Magma:[1,.089,.002], Glut:[.65,.023,.004], Kern:[1,.53,.04], Aqua:[.03,.87,.61], Geist:[.41,.084,.88] };
  function model(key,x,y,z,yaw=0,s=1,sy=s,parent=group) {
    const id = 'GK_'+key+(!rich && lib['GK_'+key+'_fern'] ? '_fern':'');
    const sector = parent === group ? (z > 20 ? 'Damm' + Math.floor((z - 20) / 24) : Math.hypot(x,z)<29 ? 'Arena' : 'See'+Math.min(3,Math.floor((Math.atan2(x,z)+Math.PI)*2/Math.PI))) : parent.name === "GK_exit" ? 'Heimkehr':'Ankunft';
    if (!batches.has(sector)) batches.set(sector,{parent,pos:[],col:[],joint:[],axle:[],phase:[],indices:[]});
    const b = batches.get(sector), phase = deco()*6.283, offset = V(x,y,z);
    const rot = new THREE.Quaternion().setFromAxisAngle(V(0,1,0),yaw), size = V(s,sy,s);
    const tf = v => v.multiply(size).applyQuaternion(rot).add(offset);
    const v=V(), n=V();
    for(const {geo,mat} of lib[id].parts) {
      const [,color,label] = mat.name.split('_'), gl = litGK[color], motion = GK[id]?.[label];
      const [p,d,angle,speed] = motion || [[0,0,0],[0,1,0],0,0];
      const pivot = tf(V(...p)), axis = V(...d).applyQuaternion(rot);
      const base = b.pos.length/3, {position,normal,color:C} = geo.attributes, P = werte(position), N = werte(normal), F = werte(C), fs = C.itemSize;
      for(let i=0;i<position.count;i++) {
        tf(v.fromArray(P,i*3));
        n.fromArray(N,i*3).divide(size).normalize().applyQuaternion(rot);
        const ao = .51+.49*THREE.MathUtils.smoothstep(v.y-y,0,Math.min(.62,sy*.38));
        const k=ao*(.42+.71*Math.max(0,n.y*.74+n.z*.49-n.x*.48));
        const h=(.074+.15*Math.max(0,-n.y))*Math.exp(-Math.max(0,v.y-LAVA_Y)/2.75)*ao;
        b.pos.push(v.x,v.y,v.z);
        b.col.push(F[i*fs]*k+h+(gl?.[0]||0),F[i*fs+1]*k+h*.25+(gl?.[1]||0),F[i*fs+2]*k*.88+.002+(gl?.[2]||0));
        b.joint.push(pivot.x,pivot.y,pivot.z,angle);
        b.axle.push(axis.x,axis.y,axis.z,speed);
        b.phase.push(phase,gl?1:0);
      }
      for(const i of geo.index.array)b.indices.push(base+i);
    }
  }
  function finishKit() {
    for(const [name,b] of batches) {
      const g = new THREE.BufferGeometry();
      for(const [key,a,n] of [['position',b.pos,3],['color',b.col,3],['joint',b.joint,4],['axle',b.axle,4],['phaseGlow',b.phase,2]]) g.setAttribute(key,new THREE.Float32BufferAttribute(a,n));
      g.setIndex(b.indices); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
      const mesh = new THREE.Mesh(g,surface); mesh.name = 'Glutkrone_'+name; b.parent.add(mesh);
    }
    batches.clear();
  }
  // Wandradius der Halle: am Lavaspiegel groß, nach oben als Kuppel geschlossen
  const wr = (a) => WALL_R + 5 * Math.sin(a * 3 + 1) + 3 * Math.sin(a * 7 + 2.2);
  const Y0 = LAVA_Y - 2, DOME = 58;
  const wallAt = (a, y) => { const s = Math.min(0.999, Math.max(0, (y - Y0) / DOME)); return wr(a) * Math.pow(Math.sqrt(1 - s * s), 0.55); };
  const polar = (a, rad, y = 0) => V(Math.sin(a) * rad, y, Math.cos(a) * rad);

  // ---- Lavafälle: Stellen rund um die Halle (nicht direkt hinter dem Ankunftsfelsen)
  const falls = [];
  for (let i = 0; i < 12; i++) { const a = 0.48 + i * (Math.PI * 2 - 0.96) / 11 + (r() - 0.5) * 0.16; falls.push({ a, w: 5 + r() * 4.5, top: 22 + r() * 13, seed: r() * 40 }); }
  for (let i = 0; i < 10; i++) { const a = 0.3 + i * (Math.PI * 2 - 0.6) / 9 + 0.27 + (r() - 0.5) * 0.12; falls.push({ a, w: 1.4 + r() * 1.4, top: 10 + r() * 9, seed: r() * 40 }); }
  for (const f of falls) f.rad = wallAt(f.a, f.top) - 1.4;
  // Glut an der Wand hinter und neben den Fällen
  const fallGlow = (x, y, z) => { const a = Math.atan2(x, z), rad = Math.hypot(x, z); if (rad < 40) return 0; let k = 0; for (const f of falls) { let d = Math.abs(a - f.a); d = Math.min(d, Math.PI * 2 - d) * rad; const reach = 2.5 + f.w * 1.5; if (d < reach && y < f.top + 5) k += (1 - d / reach) ** 2 * (f.w > 4 ? 0.2 : 0.11); } return Math.min(0.3, k); };

  // ---- Hallenwand und Kuppel
  {
    const SEG = 88, ROWS = 18, pos = [], idx = [];
    for (let j = 0; j <= ROWS; j++) { const ph = j / ROWS * Math.PI / 2, y = Y0 + DOME * Math.sin(ph); for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, ai = (i % SEG) / SEG * Math.PI * 2; const bump = (Math.sin(ai * 11 + j * 1.7) * 1.6 + Math.sin(ai * 23 - j * 2.3) * 0.9 + (makeRng(i % SEG * 131 + j * 7919)() - 0.5) * 2.6) * (j === ROWS ? 0 : 1); const p = polar(a, Math.max(0.01, wallAt(ai, y) + bump), y); pos.push(p.x, p.y, p.z); } }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < SEG; i++) { if (L.gang && (j === 1 || j === 2) && (i === SEG - 1 || i === 0)) continue; const k = j * (SEG + 1) + i; idx.push(k, k + 1, k + SEG + 1, k + 1, k + SEG + 2, k + SEG + 1); }   // Durchbruch für den Gang aus dem Spawnraum
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    rock.add(g, new THREE.Color(0x2a2422), { jitter: 0.22, addFn: fallGlow, rng: r, glow: 1.6 });
  }
  // Tropfsteine an der Decke
  for (let i = 0; i < Math.round(70 * (0.6 + 0.4 * Q)); i++) {
    const a = r() * 6.283, rad = 8 + Math.sqrt(r()) * 50, s = Math.min(0.995, rad / wr(a)), yc = Y0 + DOME * Math.sqrt(Math.max(0, 1 - Math.pow(s, 2 / 0.55))) - 0.6, len = 3 + r() * r() * 11;
    if (yc - len < 16) continue;
    if (falls.some(f => { const q = polar(f.a, f.rad); return yc - len < f.top + 4 && Math.hypot(q.x - Math.sin(a) * rad, q.z - Math.cos(a) * rad) < f.w * 0.8 + 1.5; })) continue;   // nicht in die Köpfe über den Lavafällen
    const width=.5+len*.13;
    model('Zapfen',Math.sin(a)*rad,yc+1.12,Math.cos(a)*rad,r()*6,width*1.7,len+1.12);
  }
  // Felsbrocken: Auslässe über den Fällen, Sockel an ihrem Fuß, Felsnase hinter dem Ankunftsportal
  const boulder = (x, y, z, sx, sy, sz, glow = 1) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, s = makeRng(Math.floor((x * 13 + z * 7 + y) * 100)); const seen = new Map(); for (let i = 0; i < P.count; i++) { const key = `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; if (!seen.has(key)) seen.set(key, 0.78 + s() * 0.44); const k = seen.get(key); P.setXYZ(i, P.getX(i) * k * sx + x, P.getY(i) * k * sy + y, P.getZ(i) * k * sz + z); } rock.add(g, pick(), { rng: r, glow: 1, addFn: glow > 1.5 ? fallGlow : null }); };
  for (const f of falls) {
    const big = f.w > 4, p = polar(f.a, f.rad + 2.6, f.top + 1.4), t = polar(f.a + Math.PI / 2, 1, 0);
    boulder(p.x + t.x * f.w * 0.62, p.y - 0.3, p.z + t.z * f.w * 0.62, big ? 2.6 : 1.3, big ? 3 : 1.6, big ? 3.4 : 1.8, 2.2); boulder(p.x - t.x * f.w * 0.62, p.y - 0.5, p.z - t.z * f.w * 0.62, big ? 2.4 : 1.2, big ? 2.8 : 1.5, big ? 3.2 : 1.8, 2.2);
    boulder(p.x, p.y + (big ? 2.4 : 1.4), p.z, f.w * 0.75, big ? 1.9 : 1.1, big ? 3.6 : 2, 1.6);
    const b = polar(f.a, f.rad + 3.5, LAVA_Y); boulder(b.x, b.y + 0.2, b.z, f.w * 0.9, 1.6, 3, 2.4);
  }
  // Felsnase um die Mündung des Gangs: links, rechts und oben, dazwischen bleibt die Öffnung frei
  boulder(-5.2, 3, 86.5, 3, 7, 6.5, 1.2); boulder(5.2, 3, 86.5, 3, 7, 6.5, 1.2); boulder(0, 9.6, 86.5, 7, 2.6, 6, 1.0); boulder(-9.5, 0, 83, 5, 4.5, 6, 1.4); boulder(9.5, -0.5, 83, 5.5, 4.5, 6, 1.4);

  // ---- Basaltsäulen
  const column = (target,x,z,rad,y0,y1) => {
    if(target===near) model('Saum',x,y0,z,r()*1.05,rad,y1-y0);
    else target.add(new THREE.CylinderGeometry(rad,rad*1.04,y1-y0,6,1).rotateY(r()*1.05).translate(x,(y0+y1)/2,z),pick(),{jitter:.12,rng:r});
  };
  // Rand aller Flächen: Kranz aus Säulen, nach außen zur Lava abgestuft
  let acc = 0;
  for (let i = 0; i < L.rim.length; i++) {
    const p = L.rim[i]; acc += 0.55; if (acc < 1.08) continue; acc = 0;
    const tall = r() < 0.12 ? 0.5 + r() * 0.9 : 0.06 + r() * 0.3;
    column(near, p.x + p.nx * 0.42, p.z + p.nz * 0.42, 0.62 + r() * 0.1, LAVA_Y - 0.4, p.y + tall, 1.5);
    column(near, p.x + p.nx * (1.35 + r() * 0.2), p.z + p.nz * (1.35 + r() * 0.2), 0.6 + r() * 0.14, LAVA_Y - 0.4, Math.max(LAVA_Y + 0.3, p.y - 0.5 - r() * 1.3), 1.6);
    if (r() < 0.7) column(near, p.x + p.nx * (2.25 + r() * 0.3), p.z + p.nz * (2.25 + r() * 0.3), 0.55 + r() * 0.15, LAVA_Y - 0.4, Math.max(LAVA_Y + 0.15, p.y - 1.5 - r() * 1.4), 1.7);
  }
  // Deckung auf der Plattform: Gruppen unterschiedlich hoher Säulen
  for (const c of L.cover) {
    model(c.r>1.3?'Deckung':'Kern',c.x,0,c.z,c.seed*.01,c.r,c.h);
  }
  // Säulenbündel im Lavasee (Kulisse)
  for (let i = 0; i < 9; i++) {
    const a = 0.5 + i * 0.67 + r() * 0.3, d = 43 + r() * 20, cx = Math.sin(a) * d, cz = Math.cos(a) * d, hmax = 5 + r() * 12;
    if (Math.abs(cx) < 9 && cz > 20) continue;
    for (let k = 0; k < 11; k++) { const b = r() * 6.283, e = Math.sqrt(r()) * 3.2; column(rock, cx + Math.cos(b) * e, cz + Math.sin(b) * e, 0.7 + r() * 0.35, LAVA_Y - 0.5, LAVA_Y + 0.6 + hmax * (1 - e / 4.2) * (0.55 + r() * 0.45), 2.2); }
  }
  // Körper unter den Flächen (damit man zwischen den Randsäulen nicht hindurchsieht)
  near.add(new THREE.CylinderGeometry(PLAT_R - 0.2, PLAT_R - 0.6, -LAVA_Y + 0.4, 40, 1, true).translate(0, LAVA_Y / 2 - 0.25, 0), BASALT[2], { rng: r });
  for (const c of [L.island, L.ledge]) near.add(new THREE.CylinderGeometry(c.r - 0.2, c.r - 0.5, c.y - LAVA_Y + 0.4, 24, 1, true).translate(c.x, (c.y + LAVA_Y) / 2 - 0.25, c.z), BASALT[2], { rng: r });
  for (const d of L.dams) { const len = d.z1 - d.z0 + 1.2, ym = (d.y0 + d.y1) / 2; near.add(new THREE.BoxGeometry(L.HW * 2 - 0.3, ym - LAVA_Y + 1.2, len).translate(0, (ym + LAVA_Y) / 2 - 0.7, (d.z0 + d.z1) / 2), BASALT[2], { rng: r }); }
  // ---- Spawnraum und Gänge: Wände aus Felsblöcken am Rand der begehbaren Zellen, darüber eine Decke; Fackelschein ist eingebacken
  const gangLights = L.gangLights || [];
  if (L.gang) {
    const C = 0.75, y0 = L.ledge.y, inside = (x, z) => L.walk(x, z, 0.05) && z > 79.6;
    const glowAt = (x, y, z) => { let k = 0; for (const [lx, lz] of gangLights) { const d2 = (x - lx) ** 2 + (y - y0 - 2.2) ** 2 + (z - lz) ** 2; if (d2 < 90) k += 0.42 / (1 + d2 / 3.5); } return Math.min(0.65, k); };
    const gr = makeRng(L.seed ^ 0x6a17);
    for (let z = 76; z < 150; z += C) for (let x = -15; x < 18; x += C) { const cx = x + C / 2, cz = z + C / 2;
      if (inside(cx, cz)) { if (cz > 80.5) { const g = new THREE.BoxGeometry(C * 1.25, 0.6, C * 1.25).translate(cx, y0 + 5.1 + gr() * 0.3 + (Math.hypot(cx - L.room.x, cz - L.room.z) < L.room.r ? 1.6 : 0), cz); rock.add(g, BASALT[2], { rng: gr, jitter: 0.25, addFn: glowAt, glow: 0.6 }); } continue; }
      let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (inside(cx + dx * C, cz + dz * C)) { edge = true; break; }
      if (!edge || cz < 80.2) continue; const h = 5.4 + gr() * 0.9 + (Math.hypot(cx - L.room.x, cz - L.room.z) < L.room.r + 1.5 ? 1.6 : 0);
      rock.add(new THREE.BoxGeometry(C * 1.15, h, C * 1.15).translate(cx + (gr() - 0.5) * 0.12, y0 - 0.4 + h / 2, cz + (gr() - 0.5) * 0.12), BASALT[Math.floor(gr() * BASALT.length)], { rng: gr, jitter: 0.3, addFn: glowAt, glow: 0.6 }); }
  }
  group.add(rock.mesh(rockMat), near.mesh(rockMat));

  // ---- Begehbarer Boden: gemalte Basaltplatten, zum Rand und zu den Lavabecken hin von der Glut gefärbt
  const floorMat = new THREE.MeshBasicMaterial({ map: basaltTex(r), vertexColors: true });
  {
    const pos = [], col = [], uv = [], idx = []; let n = 0;
    const heat = (x, z) => { let k = 0; for (const p of L.pools) { const d = Math.hypot(x - p.x, z - p.z); k += Math.max(0, 1 - (d - p.r) / 3.2) ** 2 * 0.9; } return k; };
    const vert = (x, y, z, edge) => { const h = heat(x, z) + edge * 0.5, v = 0.82 + r() * 0.3; pos.push(x, y, z); uv.push(x / 2.7, z / 2.7); col.push(v + h * 0.55, v * (1 - h * 0.25) + h * 0.06, v * (1 - h * 0.5)); return n++; };
    // Scheiben als Ringe
    const disc = (cx, cz, rad, y, rings, seg) => { const base = n; vert(cx, y, cz, 0); for (let j = 1; j <= rings; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 6.283, rr = rad * j / rings; vert(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, j === rings ? 1 : j === rings - 1 ? 0.35 : 0); }
      for (let i = 0; i < seg; i++) idx.push(base, base + 1 + (i + 1) % seg, base + 1 + i);
      for (let j = 1; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + 1 + (j - 1) * seg + i, b = base + 1 + (j - 1) * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); } };
    disc(0, 0, PLAT_R + 0.15, 0, 14, 72); disc(L.island.x, L.island.z, L.island.r + 0.15, L.island.y + 0.005, 4, 28); disc(L.ledge.x, L.ledge.z, L.ledge.r + 0.15, L.ledge.y + 0.005, 5, 32);
    if (L.gang) { const C = 0.75; for (let z = 79.5; z < 148; z += C) for (let x = -14; x < 17; x += C) { if (!L.walk(x + C / 2, z + C / 2, z > 82 ? 0.75 : 0.2)) continue; const y = L.ledge.y + 0.004, a = vert(x, y, z, 0), b = vert(x + C, y, z, 0), c = vert(x, y, z + C, 0), d = vert(x + C, y, z + C, 0); idx.push(a, c, b, b, c, d); }
      disc(L.room.x, L.room.z, L.room.r + 0.2, L.ledge.y + 0.008, 6, 40); }
    for (const d of L.dams) { const S = 8; const base = n; for (let j = 0; j <= S; j++) { const z = d.z0 - 0.5 + (d.z1 - d.z0 + 1) * j / S, y = L.pathY(Math.max(d.z0, Math.min(d.z1, z))) + 0.012; for (const x of [-L.HW - 0.1, 0, L.HW + 0.1]) vert(x, y, z, x ? 1 : 0); } for (let j = 0; j < S; j++) for (let i = 0; i < 2; i++) { const a = base + j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, floorMat); m.matrixAutoUpdate = false; group.add(m);
  }

  // ---- Lava: See, Becken und glühende Risse im Boden
  const lavaMat = new THREE.ShaderMaterial({ uniforms: { t: U.t, heat: U.heat, fogc: { value: fogColor } },
    vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float t; uniform float heat; uniform vec3 fogc; varying vec3 vW; varying float vD; ${NOISE}
      void main(){ vec2 p = vW.xz * 0.15; float a = vn(p + vec2(t * 0.05, t * 0.035)); float b = vn(p * 2.3 - vec2(t * 0.04, -t * 0.06) + a * 1.6); float c = vn(p * 5.3 + b * 2.0 + vec2(0.0, t * 0.05));
        float v = b * 0.62 + c * 0.38; float crust = smoothstep(0.44 + (heat - 1.0) * 0.06, 0.6 + (heat - 1.0) * 0.06, v);
        vec3 hot = mix(vec3(1.0, 0.86, 0.36), vec3(1.0, 0.3, 0.03), smoothstep(0.05, 0.46, v));
        vec3 col = mix(hot, vec3(0.13, 0.035, 0.02), crust * 0.94); col += vec3(0.35, 0.08, 0.0) * (1.0 - crust) * (0.5 + 0.5 * sin(t * 1.3 + v * 11.0)) * 0.25 * heat;
        col = mix(col, fogc * 1.6, smoothstep(50.0, 190.0, vD) * 0.7); gl_FragColor = vec4(col, 1.0); }` });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(WALL_R + 12, 40).rotateX(-Math.PI / 2), lavaMat); lake.position.y = LAVA_Y; lake.matrixAutoUpdate = false; lake.updateMatrix(); group.add(lake);
  {
    const parts = []; for (const p of L.pools) parts.push(new THREE.CircleGeometry(p.r, 20).rotateX(-Math.PI / 2).translate(p.x, 0.03, p.z));
    const pos = []; for (const g of parts) { const q = g.toNonIndexed(); pos.push(...q.attributes.position.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, lavaMat); m.matrixAutoUpdate = false; group.add(m);
    // Steinkranz um jedes Becken
    const kr = new Rock(); for (const p of L.pools) for (let i = 0; i < Math.round(p.r * 7); i++) { const a = i / Math.round(p.r * 7) * 6.283 + r() * 0.2, d = p.r + 0.05 + r() * 0.2; kr.add(new THREE.CylinderGeometry(0.2 + r() * 0.12, 0.26 + r() * 0.1, 0.12 + r() * 0.26, 6).translate(p.x + Math.cos(a) * d, 0.08, p.z + Math.sin(a) * d), pick(), { rng: r, addFn: () => 0.09 }); }
    group.add(kr.mesh(rockMat));
  }
  // Risse: gezackte Bänder vom Rand und von den Becken zur Mitte
  {
    const core = [], halo = [];
    const ribbon = (out, pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, wa = 1 - i / pts.length * 0.75, wb = 1 - (i + 1) / pts.length * 0.75; out.push(ax + nx * wa, 0, az + nz * wa, ax - nx * wa, 0, az - nz * wa, bx + nx * wb, 0, bz + nz * wb, ax - nx * wa, 0, az - nz * wa, bx - nx * wb, 0, bz - nz * wb, bx + nx * wb, 0, bz + nz * wb); } };
    const crack = (x, z, dir, len) => { const pts = [[x, z]]; let a = dir; for (let s = 0; s < len; s += 0.9) { a += (r() - 0.5) * 1.1; x += Math.sin(a) * 0.9; z += Math.cos(a) * 0.9; if (Math.hypot(x, z) > PLAT_R - 0.8) break; pts.push([x, z]); if (r() < 0.13 && len > 5) crack(x, z, a + (r() < 0.5 ? 0.9 : -0.9), len * 0.4); } ribbon(core, pts, 0.045); ribbon(halo, pts, 0.2); };
    for (const p of L.pools) for (let k = 0; k < 2; k++) { const a = Math.atan2(-p.x, -p.z) + (r() - 0.5) * 2.2; crack(p.x + Math.sin(a) * p.r, p.z + Math.cos(a) * p.r, a, 6 + r() * 7); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.283; crack(Math.sin(a) * (PLAT_R - 1), Math.cos(a) * (PLAT_R - 1), a + Math.PI + (r() - 0.5), 5 + r() * 8); }
    const mk = (arr, y, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const m = new THREE.Mesh(g, mat); m.position.y = y; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); return m; };
    mk(halo, 0.018, new THREE.MeshBasicMaterial({ color: 0xd03a08, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    var crackMat = new THREE.MeshBasicMaterial({ color: 0xff6a18, side: THREE.DoubleSide }); mk(core, 0.024, crackMat);
  }

  // ---- Lavafälle: ein Netz für alle, Fließmuster im Shader (vU.y wächst nach unten, das Muster wandert mit der Zeit abwärts)
  {
    const pos = [], uv = [], sd = [], idx = []; let n = 0;
    for (const f of falls) {
      const o = polar(f.a, 1, 0), t = polar(f.a + Math.PI / 2, 1, 0);
      // Profil: aus dem Fels heraus über die Kante, dann senkrecht in den See
      const prof = [[f.rad + 3.2, f.top + 0.9], [f.rad + 1.3, f.top + 0.55], [f.rad + 0.25, f.top - 0.5], [f.rad, f.top - 2.2]];
      const steps = 7; for (let k = 1; k <= steps; k++) prof.push([f.rad - 0.15 * k / steps, f.top - 2.2 + (LAVA_Y - 0.3 - f.top + 2.2) * k / steps]);
      let len = 0; const base = n;
      prof.forEach(([rad, y], k) => { if (k) len += Math.hypot(rad - prof[k - 1][0], y - prof[k - 1][1]); const wk = f.w * (k < 2 ? 0.8 : 1) / 2; for (const s of [-1, 1]) { pos.push(o.x * rad + t.x * wk * s, y, o.z * rad + t.z * wk * s); uv.push(s * 0.5 + 0.5, len / 6); sd.push(f.seed, f.w); n++; } });
      for (let k = 0; k < prof.length - 1; k++) { const a = base + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: U.t, heat: U.heat },
      vertexShader: 'attribute vec2 sd; varying vec2 vU; varying vec2 vS; void main(){ vU = uv; vS = sd; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float t; uniform float heat; varying vec2 vU; varying vec2 vS; ${NOISE}
        void main(){ float x = (vU.x - 0.5) * 2.0; float w = vS.y; vec2 q = vec2(vU.x * w * 0.9 + vS.x, vU.y * 1.3 - t * 0.85);
          float f1 = vn(q * vec2(1.6, 0.5)); float f2 = vn(q * vec2(4.0, 1.1) + 7.0 - vec2(0.0, t * 0.6)); float flow = f1 * 0.6 + f2 * 0.4;
          float edge = 1.0 - smoothstep(0.62, 1.0, abs(x) + (flow - 0.5) * 0.5);
          vec3 col = mix(vec3(1.0, 0.27, 0.03), vec3(1.0, 0.88, 0.4), smoothstep(0.38, 0.75, flow) * (1.0 - abs(x) * 0.55));
          col = mix(col, vec3(0.3, 0.06, 0.015), smoothstep(0.45, 0.22, flow) * 0.6); col *= 0.92 + 0.14 * heat;
          gl_FragColor = vec4(col, edge); }` });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; group.add(m);
  }
  // Leuchten am Fuß und an der Kante der Fälle, über den Becken (ein Punktnetz)
  {
    const pts = [];
    for (const f of falls) { const b = polar(f.a, f.rad - 0.5, LAVA_Y + 1.2); pts.push(b.x, b.y, b.z); if (f.w > 4) { const tp = polar(f.a, f.rad + 0.6, f.top); pts.push(tp.x, tp.y, tp.z); const md = polar(f.a, f.rad - 0.3, (f.top + LAVA_Y) / 2); pts.push(md.x, md.y, md.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    var glowBig = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW, color: 0xff5a14, size: 17, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glowBig.frustumCulled = false; group.add(glowBig);
    const p2 = []; for (const p of L.pools) p2.push(p.x, 0.5, p.z);
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
    const pg = new THREE.Points(g2, new THREE.PointsMaterial({ map: GLOW, color: 0xff6a1c, size: 7, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pg.frustumCulled = false; group.add(pg);
  }
  // Aufsteigende Glutfunken in der ganzen Halle (Bewegung im Shader)
  {
    const N = Math.round(520 * Q), sd = new Float32Array(N * 4), pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 62; sd[i * 4] = Math.sin(a) * d; sd[i * 4 + 1] = Math.cos(a) * d; sd[i * 4 + 2] = r(); sd[i * 4 + 3] = 0.5 + r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
    const mat = new THREE.PointsMaterial({ map: GLOW, color: 0xff8a2a, size: 0.34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.t = U.t; sh.uniforms.heat = U.heat; sh.uniforms.y0 = { value: LAVA_Y };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sd; uniform float t; uniform float heat; uniform float y0; varying float vA;')
        .replace('#include <begin_vertex>', `float k = fract(sd.z + t * 0.035 * sd.w * (0.7 + 0.3 * heat));
          vec3 transformed = vec3(sd.x + sin(t * 0.7 + sd.z * 40.0) * 1.2, y0 + k * 30.0, sd.y + cos(t * 0.6 + sd.z * 31.0) * 1.2);
          vA = sin(k * 3.14159) * (0.45 + 0.55 * sin(t * 3.0 + sd.z * 90.0));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= max(vA, 0.0);');
    };
    const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 4; group.add(m);
  }

  // ---- Portale, Fackeln, Requisiten
  const portalMat = (c1, c2) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.t, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, on: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; uniform float on; uniform vec3 c1; uniform vec3 c2; varying vec2 vU; ${NOISE}
      void main(){ vec2 p = vU - 0.5; float d = length(p) * 2.0; float w1 = d * 3.2 - t * 0.9, w2 = -d * 4.5 + t * 0.6; vec2 q1 = mat2(cos(w1), -sin(w1), sin(w1), cos(w1)) * p, q2 = mat2(cos(w2), -sin(w2), sin(w2), cos(w2)) * p; float s = vn(q1 * 7.0 + 3.0); float s2 = vn(q2 * 13.0 + vec2(t * 0.2, 9.0));
        vec3 col = mix(c1, c2, s * 0.7 + s2 * 0.5) * (0.7 + 0.6 * s2); float al = smoothstep(1.0, 0.82, d) * (0.72 + 0.28 * s) * on; gl_FragColor = vec4(col, al); }` });
  const lam = (c, x = {}) => new THREE.MeshLambertMaterial({ color: c, ...x });
  // Ankunft: gotischer Bogen im Fels, das Portal dahinter ist erloschen
  const arrive = new THREE.Group(); arrive.position.set(L.arrival.x, L.ledge.y, L.arrival.z); group.add(arrive);
  model('Ankunft',0,0,0,Math.PI,1,1,arrive);
  const arriveDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.3), portalMat(0x3a1c6a, 0x9a70ff)); arriveDisc.position.set(0, 2.25, -0.25); arriveDisc.rotation.y = Math.PI; arriveDisc.material.uniforms.on.value = 0.55; arriveDisc.renderOrder = 5; arrive.add(arriveDisc);
  // Heimweg: zwei Basaltpfeiler mit Portal (erscheint nach dem Sieg)
  const exit = new THREE.Group(); exit.name = "GK_exit"; exit.position.set(L.exit.x, 0, L.exit.z); exit.rotation.y = Math.atan2(-L.exit.x, -L.exit.z); group.add(exit);
  model('Heimkehr',0,0,0,0,1,1,exit);
  const exitDisc = new THREE.Mesh(new THREE.CircleGeometry(1.75, 32), portalMat(0x1c6a5a, 0x9affd8)); exitDisc.scale.y = 1.2; exitDisc.position.y = 2.15; exitDisc.renderOrder = 5; exit.add(exitDisc);
  const exitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x7affd0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.55 })); exitGlow.scale.setScalar(7); exitGlow.position.y = 2.2; exit.add(exitGlow);
  // Fackeln an Vorsprung, Insel und Dämmen
  const N = L.neu, [D0, D1] = L.dams, torches = [-1, 1].flatMap(k => [N(k * 3.6, 66), [k * (L.HW + 0.5), D1.z1 + 0.4], [k * (L.HW + 0.5), D1.z0 - 0.2], [k * (L.HW + 0.5), D0.z1 + 0.2], [k * (L.HW + 0.6), D0.z0 + 0.4]]), modelN = (key, x, y, z, ...o) => { const [a, b] = N(x, z); model(key, a, y ?? L.heightAt(a, b), b, ...o); };
  const flames = [];
  for(const [x,z] of torches){
    const y=L.heightAt(x*.8,z);
    model('Fackel',x,y,z,Math.atan2(-x,2));flames.push(x,y+2.2,z);
  }
  for (const [x, z, yaw] of gangLights) { model('Fackel', x, L.ledge.y, z, yaw, 0.9); flames.push(x, L.ledge.y + 2.0, z); }
  if (L.room) { for (const k of [-1, 1]) { model('Becken', L.room.x + k * 4.2, L.ledge.y, L.room.z - 2.5, 0, 1.1); model('Banner', L.room.x + k * 4.4, L.ledge.y, L.room.z + 6.1, Math.atan2(-k * 4.4, -6.1), 1, 0.9); flames.push(L.room.x + k * 4.2, L.ledge.y + 1.4, L.room.z - 2.5); }
    for (const [n, dx, dz, rot, sc] of [['Schaedel', -5.8, 2.5, 0.6, 1.2], ['Urne', 6.2, 1.8, 0.3, 1.1], ['Truemmer', -6.6, -1.4, 1.2, 0.9], ['Helm', 5.0, -4.3, 2, 1.0], ['Klinge', -4.6, -4.4, 0.8, 1]]) model(n, L.room.x + dx, L.ledge.y, L.room.z + dz, rot, sc);
    for (const [x, z, n, rot, sc] of (L.gangDeco || [])) model(n, x, L.ledge.y, z, rot, sc);
    for (const o of L.gangSchmuck || []) if (lib['GK_' + o.n] && o.n !== 'Rad') model(o.n, o.x, L.ledge.y + (o.hoch || 0), o.z, o.rot, o.s); }   // an die Wand gerückt, mit Kollision (layout4.js)
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flames, 3));
  const flameGlow = new THREE.Points(fg, new THREE.PointsMaterial({ map: GLOW, color: 0xffb050, size: 1.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); flameGlow.frustumCulled = false; group.add(flameGlow);
  // Knochen und Trümmer als Zeichen früherer Besucher
  for (const [n, x, z, rot, s] of [['Skull', -4.5, 63, 0.6, 1.3], ['Skull', 2.6, 41.8, 2, 1.2], ['Bricks', 5.2, 63.9, 0.4, 1], ['Skull', -3, 20.5, 1, 1.4], ['Pot1Broken', -5.6, 64.8, 0, 1], ['Bricks', -4.3, 36.8, 2, 1], ['Skull', 9, -6, 4, 1], ['Skull', -11, 4, 2, 1]]) { modelN(({Skull:'Schaedel',Bricks:'Truemmer',Pot1Broken:'Urne'})[n],x,null,z,rot,s); }
  // Fest eingebaute Anker, außerhalb der begehbaren Fläche bis zum Lavasee abgestützt.
  function socket(key,x,y,z,yaw,s,r) {
    model('Saum',x,LAVA_Y-.5,z,yaw,r,y-LAVA_Y+.51);
    model(key,x,y,z,yaw,s);
  }
  const socketN = (key,x,y,z,...o) => { const [a,b]=N(x,z); socket(key,a,y,b,...o); };   // Plätze aus der ersten Fassung, umgerechnet (layout5.js)
  const bz = (L.dams[1].z0+L.dams[1].z1)/2, by = L.pathY(bz);
  model('DammTor',0,by-.11,bz);
  for(const k of [-1,1]) {
    model('Saum',k*3.48,LAVA_Y-.5,bz,0,1.08,by-LAVA_Y+.41);
    model('Kaefig',k*2.08,by+5.786,bz,0,.836);
    socketN('Banner',k*4.76,L.ledge.y+.21,55.01,-k*.42,1.12,.76);
    socketN('Banner',k*4.12,L.island.y+.25,33.16,-k*.33,.92,.72);
    socketN('Becken',k*5.61,.66,24.76,0,1.32,1.57);
    socketN('Siegel',k*11.06,.58,-23.76,-k*.48,1.28,1.47);
    modelN('Turm',k*18,LAVA_Y-.28,-30,-k*.46,1.54);
    modelN('Turm',k*17,LAVA_Y-.28,34,-k*.42,1.23);
    modelN('Rippen',k*11.13,LAVA_Y-.17,44,-k*.67,2.63);
    modelN('Schlot',k*10.45,LAVA_Y-.24,26,k,1.91);
    modelN('Druse',k*6.58,L.ledge.y-.12,61.54,k,1.31);
    modelN('Lilie',k*6.1,L.ledge.y,59.3,k,.72);
    if(rich) {
      socketN('Stalagmit',k*8.15,.42,38.85,k,1.49,1.63);
      modelN('Druse',k*7.58,.46,39.58,k,.88);
      modelN('Lilie',k*5.6,L.island.y,41.4,k,.84);
      modelN('Rad',k*26,20.15,-29,-k*.72,1.48);
      modelN('Kette',k*26,53,-29,-k*.72,2.23,8.29);
    }
  }
  socketN('Thron',0,.32,-34,0,2.48,10);
  modelN('Rad',0,27.8,-34,0,2.08);
  modelN('Kette',0,54.1,-34,0,3.32,5.81);
  for(const f of falls) if(f.w>4) {
    const p=polar(f.a,f.rad-f.w*.28,f.top+.53);
    model('FallMaul',p.x,p.y-.56,p.z,f.a+Math.PI,f.w*.458);
  }
  for(let i=0;i<(rich?36:14);i++){
    const a=deco()*6.283, d=PLAT_R+5+deco()*28, x=d*Math.sin(a),z=d*Math.cos(a);
    if((z>19&&Math.abs(x)<12)||(z < -21&&Math.abs(x)<12))continue;
    model(i%4===0?'Geysir':'Scholle',x,LAVA_Y,z,a,.76+deco()*1.14);
  }
  // Kleine Funde am Ankunftsfelsen und an der Insel.
  for(const [key,x,z,rot,s] of [
    ['Helm',-4.6,61,.66,.97],['Splitter',-3.7,62,.36,.83],
    ['Klinge',-5.1,59.9,.47,.86],['Lilie',-5.74,63.74,.29,.69],
    ['Splitter',4.7,61.5,.23,.7],['Schaedel',4.6,60.1,.62,.94],
    ['Lilie',-2.9,35.5,2.11,.74],['Splitter',3.5,43,.6,.75],
  ]) modelN(key,x,null,z,rot,s);
  // Drachenschmiede auf einem eigenen Felssims rechts der Ankunft.
  if(rich) {
    const y=2.8, [ax,az]=N(9.38,58.74);
    socket('Altar',ax+0.000,y,az+0.000,-1.23,1.42,3.22);
    model('Ei',ax+0.000,y+1.649,az+0.000,-1.23,1.39);
    model('Kelch',ax-0.220,y+1.649,az+0.680,-.8,.73);
    model('Amboss',ax-1.269,y,az-1.520,-.8,1.16);
    model('Hammer',ax-1.320,y+.99,az-1.510,-.81,.69);
    model('Schild',ax-1.150,y,az+1.320,-1.28,.97);
    model('Splitter',ax-2.150,y,az+0.470,.21,.811);
    model('Becken',ax+1.090,y,az-1.420,0,.92);
  }
  // Weiche Kontaktschatten auf waagerechten Böden, ohne Schattenkarte.
  if(rich) {
    const pos=[], idx=[], alpha=[];
    function shade(x,y,z,rx,rz=rx) {
      const o=alpha.length/4;
      pos.push(x,y+.013,z); alpha.push(0,0,0,.68);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        pos.push(x+rx*Math.sin(a),y+.013,z+rz*Math.cos(a)); alpha.push(0,0,0,0);
        idx.push(o,o+j+1,o+1+(j+1)%12);
      }
    }
    for(const c of L.cover) shade(c.x,0,c.z,c.r*1.52);
    for(const [x,z,r] of [[-5.22,62,1.56],[-5.58,64.78,.74],[5.49,60,1.5],[-4.53,36.69,1.43],[2.65,41.8,1.08],[-3,20.5,.72],[9,-6,.62],[-11,4,.65]]) { const [a,b]=N(x,z); shade(a,L.heightAt(a,b),b,r); }
    for(const k of [-1,1]){
      { const [a,b]=N(k*3.6,66); shade(a,L.ledge.y,b,.64); }
      shade(k*2,L.ledge.y,L.arrival.z,1.23,.86);
      { const [a,b]=N(k*6.59,61.54); shade(a,L.ledge.y,b,1.248); }
    }
    { const [a,b]=N(9.38,58.74); shade(a,2.81,b,1.87,2.21); shade(a-1.27,2.81,b-1.52,1.04); shade(a-1.15,2.81,b+1.32,.87); }
    const geo=new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(alpha,4));
    group.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide})));
  }
  finishKit();

  // ---- Licht für Kreaturen und Requisiten (der Fels selbst ist eingebrannt)
  const hemi = new THREE.HemisphereLight(0x6a3020, 0xff7a34, 1.7); group.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb888, 1.1); sun.position.set(10, 40, 25); group.add(sun);
  const core = new THREE.PointLight(0xff5a20, 14, 60, 1.1); core.position.set(0, 9, 0); group.add(core);

  const W = hatHimmel(['dunst']) ? new Wetter(group, { leicht: istLeicht(), karte: false, wind: [0.5, 0.25], sonne: [0, -1, 0] }) : null, LUFT5 = { sonne: [0, -1, 0], glut: 0.16, farbe: [1.0, 0.34, 0.08], schaerfe: 1.3 };
  W?.glut({ n: 260, hoehe: 13, tempo: 1.1 }).staub({ n: 260, farbe: [0.40, 0.31, 0.30], hell: 0.3, asche: true, groesse: 0.011, hoehe: 9, dichte: 0.85 }).schwaden({ n: 44, farbe: [0.46, 0.17, 0.09], dichte: 0.44, hoehe: 1.9, breite: 5, B: 48, y: 0.05, licht: 0.4 }).decke({ y: 27, sack: 7, R: 62, farbe: [0.20, 0.10, 0.10], hell: [1.0, 0.36, 0.10], glut: 0.75, dichte: 0.80, mass: 0.0080, zug: [0.010, 0.005], dreht: 0.010 });
  // ---- Zustand und Laufzeit
  let heatT = 1, exitOn = 0, exitTarget = 0, emit = 0;
  const tmp = V();
  const world = {
    group, fog: new THREE.Fog(fogColor.getHex(), 38, 185), background: new THREE.Color(0x160604), falls,
    reset() { heatT = 1; U.heat.value = 1; exitOn = exitTarget = 0; exit.visible = false; },
    dispose() { disposeGroup(group); },
    onObj(ev) { if (ev.k === 'l3portal') { exitTarget = 1; exit.visible = true; } else if (ev.k === 'l3phase') heatT = 1 + ev.p * 0.55; },
    update(dt, t, camPos, fx) {
      nimmLuft(W ? { ...LUFT5, glut: 0.16 + (U.heat.value - 1) * 0.14 } : null, t); W?.update(dt, t, camPos);
      FROST.value = 0;
      U.t.value = t; U.heat.value += (heatT - U.heat.value) * Math.min(1, dt * 0.8);
      exitOn += (exitTarget - exitOn) * Math.min(1, dt * 1.5); exitDisc.material.uniforms.on.value = exitOn; exitGlow.material.opacity = exitOn * (0.45 + Math.sin(t * 3) * 0.1); exitDisc.rotation.z = t * 0.2;
      glowBig.material.opacity = 0.26 + Math.sin(t * 1.7) * 0.04 + (U.heat.value - 1) * 0.12; flameGlow.material.size = 1.5 + Math.sin(t * 13) * 0.12 + Math.sin(t * 31) * 0.06;
      crackMat.color.setRGB(0.95, 0.2 + Math.sin(t * 1.1) * 0.04 + (U.heat.value - 1) * 0.16, 0.03); core.intensity = 12 + U.heat.value * 3 + Math.sin(t * 2.3) * 1.2;
      if (!fx) return;
      // Blasen in den Lavabecken und Spritzer am Fuß der nächsten Fälle
      emit += dt * 14 * Q; let n = Math.floor(emit); emit -= n;
      while (n-- > 0) {
        if (Math.random() < 0.6) { const p = L.pools[Math.floor(Math.random() * L.pools.length)]; if (Math.hypot(p.x - camPos.x, p.z - camPos.z) < 28) { const a = Math.random() * 6.283, d = Math.random() * p.r * 0.85; fx.emit(tmp.set(p.x + Math.cos(a) * d, 0.1, p.z + Math.sin(a) * d), 2, Math.random() < 0.5 ? 0xff7a20 : 0xffc050, { speed: 1.1, life: 0.9, gravity: 2.4, spread: 0.6, dir: V(0, 1.4, 0) }); } }
        else { const f = falls[Math.floor(Math.random() * 12)], b = polar(f.a, f.rad - 0.6, LAVA_Y + 0.3); if (b.distanceTo(camPos) < 75) fx.emit(b, 5, 0xff8a30, { speed: 3.2, life: 1.3, gravity: 3.5, spread: 1, dir: V(0, 2.6, 0), jitter: f.w * 0.7 }); }
      }
      for (const [x, y, z] of [[flames[0], flames[1], flames[2]], [flames[3], flames[4], flames[5]]]) if (Math.random() < dt * 9) fx.emit(tmp.set(x, y - 0.1, z), 1, 0xffa040, { speed: 0.4, life: 0.6, gravity: -2 });
    },
  };
  world.reset();
  return world;
}
