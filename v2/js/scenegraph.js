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
  for (let i = 0, l = list.length; i < l; i++) { const c = list[i], s = c.skelett; if ((c.visible || c.leise) && !(s !== null && s.rast && s.da)) c.updateMatrixWorld(force); else if (force) c.matrixWorldNeedsUpdate = true; }
};

// Knochen: three läuft beim Einsammeln je Bild auch durch alle Knochen aller Figuren (rund drei Viertel aller Knoten), obwohl nur gezeichnet wird, was daran hängt.
// Zweige aus lauter Knochen und leeren Gruppen sind deshalb ausgeblendet (leise), ihre Matrizen rechnen oben trotzdem mit. Hängt später jemand etwas daran, ist der Zweig wieder zu sehen.
// skelett (am obersten Knochen): Ruht die Figur in diesem Bild (skeleton.rast), bleiben auch die Matrizen der Knochen stehen, samt Waffe in der Hand.
THREE.Object3D.prototype.skelett = null; THREE.Object3D.prototype.leise = false;
const dazu = THREE.Object3D.prototype.add, abbild = THREE.Object3D.prototype.copy;
THREE.Object3D.prototype.add = function () { for (let p = this; p !== null && p.leise; p = p.parent) { p.leise = false; p.visible = true; } return dazu.apply(this, arguments); };
THREE.Object3D.prototype.copy = function (q, tief) { abbild.call(this, q, tief); if (q.leise) this.visible = true; return this; };
function leise(o) { let leer = o.isBone || o.type === 'Object3D' || o.type === 'Group'; for (const c of o.children) if (!leise(c)) leer = false; if (leer && o.visible) { o.visible = false; o.leise = true; } return leer; }

// Blick des Spielers (setzt main.js je Bild). hinten(): liegt der Punkt weiter als min Meter weg und deutlich hinter dem Rücken?
// Solche Figuren werden weder gezeichnet noch bewegt, bis man sich umdreht. Wach bleiben 90° zu jeder Seite, bei waagerechtem Blick 75°:
// das Bild der Quest reicht bis 55°, der Rest ist Vorrat für schnelle Kopfdrehungen und große Körper (steiler Blick sieht seitlich weiter).
export const VIEW = { x: 0, z: 0, fx: 0, fz: -1, eng: 0, rand: 0 };
export function setView(pos, quat) { const f = FWD.set(0, 0, -1).applyQuaternion(quat), l = Math.hypot(f.x, f.z); VIEW.x = pos.x; VIEW.y = pos.y; VIEW.z = pos.z; if (l > 0.35) { VIEW.fx = f.x / l; VIEW.fz = f.z / l; } else VIEW.fx = VIEW.fz = 0; VIEW.eng = l > 0.86 ? 0.26 : 0; VIEW.rand = l > 0.96 ? 0.4 : 0; }
const FWD = new THREE.Vector3();
export function hinten(x, z, min) {
  const dx = x - VIEW.x, dz = z - VIEW.z, q = dx * dx + dz * dz, v = dx * VIEW.fx + dz * VIEW.fz; if (q <= min * min) return false;
  return v < -0.5 || VIEW.eng > 0 && v < VIEW.eng * Math.sqrt(q) - 1;
}

// Sichtsperre der Ebene: world.sperre(cx, cy, cz, B, b) prüft einen Kasten wie bei den Bausteinen, wahr = von hier aus hinter Mauer, Fels oder Hauswand.
// Figuren und Truhen dahinter werden weder gezeichnet noch bewegt. r = halbe Breite, h = Höhe, reichlich gewählt (Ausfallschritt, Schweif, Waffe).
let sperre = null; const KASTEN = new Float64Array(6);
export const setSperre = (f) => { sperre = f || null; };
export function verborgen(x, y, z, r = 2, h = 3) { if (!sperre) return false; const K = KASTEN; K[0] = x - r; K[1] = y - 0.3; K[2] = z - r; K[3] = x + r; K[4] = y + h; K[5] = z + r; return sperre(VIEW.x, VIEW.y, VIEW.z, K, 0); }
// Höhle unter der Landschaft (G = Plan, H = Hoehle oder Grotte): oben und unten sehen einander nur nahe am Tor
export function unterTage(G, H, B, b) { if (!H) return false; if (B[b + 1] < G.y0 + 5 && G.abstand((B[b] + B[b + 3]) / 2, (B[b + 2] + B[b + 5]) / 2) < 1.5) return !H.nah; return H.k > 0.985; }

// Ferne Figuren bewegen sich nicht in jedem Bild: Takt(Entfernung) = jedes wievielte Bild. In den Bildern dazwischen bleiben auch die
// Knochen-Matrizen und ihre Textur auf der Grafikkarte, wie sie sind (skeleton.rast).
const takt = (d, nah = 30) => d < nah ? 1 : d < nah * 1.9 ? 2 : d < 75 ? 3 : d < 100 ? 5 : 8;   // ab 75 m ist eine Figur keine 30 Bildpunkte hoch
// Neben dem Bild (mehr als 66° seitlich, bei waagerechtem Blick reicht das Bild der Quest bis 55°) genügt jedes vierte Bild: Dreht man sich hin, bewegt sich die Figur sofort wieder in jedem.
export function taktBei(x, z, d, nah) { const t = takt(d, nah); if (t > 3 || d < 4 || !VIEW.rand) return t; return (x - VIEW.x) * VIEW.fx + (z - VIEW.z) * VIEW.fz < VIEW.rand * d - 1.5 ? 4 : t; }
export function knochenVon(root) {
  const l = []; root.traverse(o => { if (o.isSkinnedMesh && !l.includes(o.skeleton)) l.push(o.skeleton); });
  for (const s of l) for (const b of s.bones) if (!b.parent?.isBone) { b.skelett = s; leise(b); } return l;
}
// Die Knochen gehen sofort auf die Grafikkarte, also beim Einsammeln der Szene und bevor das erste Netz gezeichnet wird. three lädt sie sonst erst beim Zeichnen hoch:
// mitten im Bild unterbricht das die Kacheln der Brille. Mit VR-Turbo schiebt super-three jedes Hochladen sogar ans Ende des Bildes (setDeferTextureUploads): Hände, Stab und
// Besen hingen im Flug ein Bild hinterher. Dort gehen die Knochen deshalb am Zeichner vorbei direkt auf ihre Textur.
const skelUpdate = THREE.Skeleton.prototype.update; let zeichner = null;
export const knochenVorab = (renderer) => { zeichner = renderer; };
function hoch(T) {
  const P = globalThis.RW_TURBO ? zeichner.properties.get(T) : null; if (!P?.__webglTexture) { zeichner.initTexture(T); return; }
  const gl = zeichner.getContext(), B = T.image; zeichner.state.bindTexture(gl.TEXTURE_2D, P.__webglTexture, gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, B.width, B.height, gl.RGBA, gl.FLOAT, B.data); zeichner.state.unbindTexture(); P.__version = T.version;
}
THREE.Skeleton.prototype.update = function () { if (this.rast && this.da) return; this.da = true; skelUpdate.call(this); if (zeichner && this.boneTexture) hoch(this.boneTexture); };

// Gruppe, die sich nie bewegt (Szene, Weltgruppe, zusammengefasste Bausteine)
export function still(o) { o.updateMatrix(); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; return o; }
