// Der eine GLB-Lader für alles: Die Modelle sind mit Meshopt gepackt (tools/assets/glb_pack.mjs), das Auspacken braucht seinen Decoder
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import './threefix.js';
import './luft.js';

export const lader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
