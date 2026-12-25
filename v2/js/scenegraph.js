// Weltmatrizen sparen: three rechnet vor jedem Bild die Matrix jedes Knotens neu, auch in ausgeblendeten Zweigen (das ganze Schloss,
// während man in einer Ebene ist, ferne Tiere, volle Vorratslisten). Hier werden ausgeblendete Zweige übersprungen und erst
// nachgeholt, wenn sie wieder zu sehen sind. Feste Gruppen (still) lösen außerdem keine Neuberechnung ihrer Kinder mehr aus.
import * as THREE from 'three';

THREE.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate === true) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; force = true;
  }
  const list = this.children;
  for (let i = 0, l = list.length; i < l; i++) { const c = list[i]; if (c.visible) c.updateMatrixWorld(force); else if (force) c.matrixWorldNeedsUpdate = true; }
};

// Blick des Spielers (setzt main.js je Bild). hinten(): liegt der Punkt weiter als min Meter weg und deutlich hinter dem Rücken?
// Solche Figuren werden weder gezeichnet noch bewegt, bis man sich umdreht (gut 90° zu jeder Seite bleiben immer wach).
export const VIEW = { x: 0, z: 0, fx: 0, fz: -1 };
export function setView(pos, quat) { const f = FWD.set(0, 0, -1).applyQuaternion(quat), l = Math.hypot(f.x, f.z); VIEW.x = pos.x; VIEW.y = pos.y; VIEW.z = pos.z; if (l > 0.35) { VIEW.fx = f.x / l; VIEW.fz = f.z / l; } else VIEW.fx = VIEW.fz = 0; }
const FWD = new THREE.Vector3();
export function hinten(x, z, min) { const dx = x - VIEW.x, dz = z - VIEW.z; return dx * VIEW.fx + dz * VIEW.fz < -0.5 && dx * dx + dz * dz > min * min; }

// Ferne Figuren bewegen sich nicht in jedem Bild: Takt(Entfernung) = jedes wievielte Bild. In den Bildern dazwischen bleiben auch die
// Knochen-Matrizen und ihre Textur auf der Grafikkarte, wie sie sind (skeleton.rast).
export const takt = (d, nah = 30) => d < nah ? 1 : d < nah * 1.9 ? 2 : 3;
export const knochenVon = (root) => { const l = []; root.traverse(o => { if (o.isSkinnedMesh && !l.includes(o.skeleton)) l.push(o.skeleton); }); return l; };
const skelUpdate = THREE.Skeleton.prototype.update;
THREE.Skeleton.prototype.update = function () { if (this.rast && this.da) return; this.da = true; skelUpdate.call(this); };

// Gruppe, die sich nie bewegt (Szene, Weltgruppe, zusammengefasste Bausteine)
export function still(o) { o.updateMatrix(); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; return o; }
