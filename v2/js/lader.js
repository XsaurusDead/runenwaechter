// Der eine GLB-Lader für alles: Die Modelle sind mit Meshopt gepackt (tools/assets/glb_pack.mjs), das Auspacken braucht seinen Decoder
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const lader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Durchsichtige beidseitige Materialien zeichnet three sonst zweimal (erst Rück-, dann Vorderseite) und sucht dafür in jedem Bild zweimal
// das Shaderprogramm neu. Bei Lichteffekten (additiv, ohne Tiefe) und flachen Formen ist das Ergebnis dasselbe: ein Durchgang genügt.
const M = THREE.Material.prototype, werte = M.setValues, FLACH = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry']);
const licht = (m) => m.blending === THREE.AdditiveBlending && !m.depthWrite;
M.setValues = function (v) { werte.call(this, v); if (v && this.transparent && this.side === THREE.DoubleSide && licht(this)) this.forceSinglePass = true; };
M.onBeforeRender = function (r, s, c, geo) { if (!this.forceSinglePass && this.transparent && this.side === THREE.DoubleSide && (licht(this) || FLACH.has(geo?.type))) this.forceSinglePass = true; };
