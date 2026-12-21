// Views only. Keep the original seed, collisions, furniture, chests and scripts.
import { DoubleSide } from 'three';
import { lib } from './assets.js';

const names = {
  CommonTree_1:'Oak', CommonTree_3:'Oak', Birch_1:'Birch', Birch_4:'Birch',
  Pine_1:'Pine', Pine_3:'Pine', CherryBlossom_1:'Cherry', CherryBlossom_2:'Cherry', DeadTree_1:'Dead',
  Grass_Common_Short:'Grass', Grass_Wide_Short:'Sedge', Grass_Wispy_Short:'Fescue',
  Grass_Common_Tall:'Sedge', Grass_Wheat:'Wheat',
  Bush_Common:'Briar', Bush_Long_1:'Hedge', Bush_Large_Flowers:'Bloom',
  Mushroom_RedCap:'Amanita', Fern_1:'Fern', Pebble_Round_2:'Pebble',
  RockPath_Round_Small_1:'Path', Rock_Medium_1:'Moss', Rock_Medium_3:'Slate',
  Rock_Big_1:'Crag', Rock_Big_2:'Flint', PropWoodenFenceSingle:'Fence'
};
for (const [i, plant] of [[1,'Star'],[3,'Poppy'],[7,'Flax']]) {
  names['Flower_' + i + '_Single'] = plant;
  names['Flower_' + i + '_Group'] = plant + 'Group';
}
function replace(o) {
  const name = names[o.n];
  return name ? { ...o, n: 'RW_' + name } : o;
}

// Match existing planting heights and collision footprints. The originals
// in the GLB and the gallery stay at their authored dimensions in metres.
const fitted = new WeakSet();
const sizes = {
  Grass:[1,2.5,1], Fescue:[1,1.85,1], Sedge:[1,1.9,1], Wheat:[.9,1.52,.9],
  Oak:[.76,1,.76], Pine:[.89,.8,.89], Cherry:[1.24,1.47,1.24], Dead:[1.14,1.4,1.14],
  Moss:[1.19,1.32,1.19], Slate:[1.2,1.5,1.2], Crag:[1.21,1.17,1.21], Flint:[1.16,1.18,1.16],
  Bloom:[1,1.38,1.13], Hedge:[.61,1.49,.89], Briar:[.83,1.15,.88],
  Amanita:[1.72,1.8,1.72], Fern:[1.6,1.94,1.6], Fence:[1,.79,1]
};
for (const flower of ['Star','Flax','Poppy']) {
  sizes[flower] = [1.9,2.65,1.9];
  sizes[flower+'Group'] = [1.44,2.37,1.44];
}

// Bring the Windhain kit to its fitted sizes (also used by the ice level).
export function fitWindhain() {
  // toLambert() only restores DoubleSide automatically for textured foliage.
  for (const [name, entry] of Object.entries(lib)) if (name.startsWith('RW_')) {
    if (fitted.has(entry)) continue;
    const fit = sizes[name.slice(3).replace(/_fern$/, '')];
    entry.box.makeEmpty();
    for (const {geo,mat} of entry.parts) {
      mat.side = DoubleSide;
      if (fit) geo.scale(...fit);
      geo.computeBoundingBox();
      entry.box.union(geo.boundingBox);
    }
    fitted.add(entry);
  }
}

export function meadowView(L) {
  fitWindhain();
  const view = { ...L };
  for (const key of ['trees','flowers','wheat','bushes','small','stones','rocks','statics']) {
    view[key] = L[key].map(replace);
  }
  view.grass = L.grass.map(o => {
    const d = Math.hypot(o.x - L.pond.x, o.z - L.pond.z);
    if (Math.abs(d - L.pond.r) < 1.65 && o.n.endsWith('_Tall')) return { ...o, n:'RW_Reed' };
    return replace(o);
  });
  view.houses = L.houses.map(h => ({ ...h, pieces: [
    { n:'RW_House' + h.type, x:0, y:0, z:0, r:0 }
  ] }));
  // This decorative, non-colliding trap uses a world-space offset in layout1.
  // Some rotations put it directly in the door. Only adjust its rendered copy.
  const hut = L.houses.find(h => h.type === 'C');
  if (hut) {
    const [dx,dz] = hut.toW(1, hut.l / 2);
    view.statics = view.statics.map(o => {
      if (o.n !== 'BearTrapClosed' || Math.hypot(o.x-dx,o.z-dz) >= 1.65) return o;
      const [x,z] = hut.toW(3.2,-.55);
      return { ...o, x, z };
    });
  }
  return view;
}

