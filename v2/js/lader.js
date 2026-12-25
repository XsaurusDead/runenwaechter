// Der eine GLB-Lader für alles: Die Modelle sind mit Meshopt gepackt (tools/assets/glb_pack.mjs), das Auspacken braucht seinen Decoder
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { entpacke } from './packung.js';
import './threefix.js';
import './luft.js';

class Lader extends GLTFLoader {
  parse(daten, pfad, fertig, fehler) { if (!(daten instanceof ArrayBuffer)) return super.parse(daten, pfad, fertig, fehler); entpacke(daten).then(d => super.parse(d, pfad, fertig, fehler)).catch(e => { if (fehler) fehler(e); else console.error(e); }); }
}
export const lader = new Lader().setMeshoptDecoder(MeshoptDecoder);
