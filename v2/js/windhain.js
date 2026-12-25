// Views only. Keep the original seed, collisions, furniture, chests and scripts.
import { DoubleSide } from 'three';
import { lib } from './assets.js';
import { hausteile, turmteile } from './dorf.js';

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
    if (fitted.has(entry) || entry.hd) continue;   // hochaufgelöste Kits (hd.js) sind schon in den fertigen Maßen gebaut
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
  const spiegel = L.heightAt(L.pond.x, L.pond.z) + 1.05;   // Wasserspiegel des Teichs
  view.grass = L.grass.map(o => {
    const P = L.pond, dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz);
    if (Math.abs(d - P.r) < 1.65 && o.n.endsWith('_Tall')) {   // Schilf: höchstens knietief im Wasser, sonst weiter zum Ufer
      let q = d; while (q < P.r + 5 && spiegel - L.heightAt(P.x + dx / d * q, P.z + dz / d * q) > 0.3) q += 0.15;
      return { ...o, n:'RW_Reed', x: P.x + dx / d * q, z: P.z + dz / d * q };
    }
    return replace(o);
  });
  view.nests = L.nests?.map(n => ({ ...n, tree: replace(n.tree) }));   // das Seil hängt am Ast des gezeichneten Baums
  view.towers = L.towers.map((T, i) => ({ ...T, pieces: turmteile(i, T.pieces) })); view.towerPieces = turmteile(-1, L.towerPieces);   // Wachtürme und Turmruine (dorf.js)
  view.houses = L.houses.map(h => ({ ...h, pieces: hausteile(h) || [   // neues Dorf (dorf.js), sonst das alte Haus aus einem Stück
    { n:'RW_House' + h.type, x:0, y:0, z:0, r:0 }
  ] }));
  return view;
}

