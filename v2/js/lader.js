// Der eine GLB-Lader für alles: Die Modelle sind mit Meshopt gepackt (tools/assets/glb_pack.mjs), das Auspacken braucht seinen Decoder
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { entpacke } from './packung.js';
import { merkeFein } from './feinbild.js';
import './threefix.js';
import './luft.js';

class Lader extends GLTFLoader {
  load(url, fertig, stand, fehler) { super.load(url, (g) => { try { merkeFein(url, g); } catch (e) { console.warn('Feine Bilder:', e); } fertig(g); }, stand, fehler); }   // Brille: Der Packer holt die feinen Fassungen dieser Bilder später nach (feinbild.js)
  parse(daten, pfad, fertig, fehler) { if (!(daten instanceof ArrayBuffer)) return super.parse(daten, pfad, fertig, fehler); entpacke(daten).then(d => super.parse(d, pfad, fertig, fehler)).catch(e => { if (fehler) fehler(e); else console.error(e); }); }
}
export const lader = new Lader().setMeshoptDecoder(MeshoptDecoder);
