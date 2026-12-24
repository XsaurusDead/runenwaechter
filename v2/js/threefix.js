// Zwei Sparmaßnahmen am Zeichnen von three, beide ohne Unterschied im Bild
import * as THREE from 'three';

// Durchsichtige beidseitige Materialien zeichnet three sonst zweimal (erst Rück-, dann Vorderseite) und sucht dafür in jedem Bild zweimal
// das Shaderprogramm neu. Bei Lichteffekten (additiv, ohne Tiefe) und flachen Formen ist das Ergebnis dasselbe: ein Durchgang genügt.
const M = THREE.Material.prototype, werte = M.setValues, FLACH = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry']);
const licht = (m) => !m.depthWrite && (m.blending === THREE.AdditiveBlending || (m.isMeshBasicMaterial && !m.map && !m.alphaMap && !m.vertexColors));   // auch einfarbige Schleier: gleiche Farbe übereinander, die Reihenfolge ist egal
M.setValues = function (v) { werte.call(this, v); if (v && this.transparent && this.side === THREE.DoubleSide && licht(this)) this.forceSinglePass = true; };
M.onBeforeRender = function (r, s, c, geo) { if (!this.forceSinglePass && this.transparent && this.side === THREE.DoubleSide && (licht(this) || FLACH.has(geo?.type))) this.forceSinglePass = true; };

// Punktlichter: three rechnet jedes Licht für jeden Bildpunkt voll aus, auch weit außerhalb seiner Reichweite (dort kommt null heraus) und wenn es
// gerade aus ist. Der Shader fragt jetzt zuerst nach Farbe und Abstand und überspringt den Rest.
{ const C = THREE.ShaderChunk, a = 'getPointLightInfo( pointLight, geometryPosition, directLight );', i = C.lights_fragment_begin.indexOf(a), b = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', j = C.lights_fragment_begin.indexOf(b, i);
  if (i > 0 && j > i) C.lights_fragment_begin = C.lights_fragment_begin.slice(0, i) + `{ vec3 zumLicht = pointLight.position - geometryPosition; if ( pointLight.color != vec3( 0.0 ) && ( pointLight.distance <= 0.0 || dot( zumLicht, zumLicht ) < pointLight.distance * pointLight.distance ) ) {
		` + C.lights_fragment_begin.slice(i, j + b.length) + ' } }' + C.lights_fragment_begin.slice(j + b.length); }
// Bilder holt das Spiel bis zu dreimal nach, wenn das Netz kurz aussetzt (für die Modelle macht das fetch in index.html)
{ const alt = THREE.ImageLoader.prototype.load;
  THREE.ImageLoader.prototype.load = function (url, ok, lauf, fehl) { let n = 0; const da = (b) => { const N = globalThis.NETZ, i = String(url).indexOf('assets/'); if (N && i >= 0) { N.da[String(url).slice(i)] = Infinity; N.n++; } ok?.(b); }, los = () => alt.call(this, url, da, lauf, (e) => { if (n < 3) setTimeout(los, 400 * 3 ** n++); else fehl?.(e); }); return los(); }; }
