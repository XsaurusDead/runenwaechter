// Netze eines Bausatzes als JSON (für dorf/platten.py):   node netzdump.mjs <kit.glb> <Regex der Namen> <ziel.json>
import fs from 'fs'; import { lies, netzteil } from './glb_lesen.mjs';
const [kit, re, ziel] = process.argv.slice(2), G = lies(kit), { J } = G, R = new RegExp(re), out = {};
for (const i of J.scenes[0].nodes) { const q = J.nodes[i]; if (!R.test(q.name) || q.mesh === undefined) continue; out[q.name] = J.meshes[q.mesh].primitives.map(p => { const T = netzteil(G, p); return { n: T.n, P: [...T.P], W: [...T.W], I: [...T.I] }; }); if (q.children || q.translation) console.log('Achtung', q.name); }
fs.writeFileSync(ziel, JSON.stringify(out)); console.log(Object.keys(out).length);
