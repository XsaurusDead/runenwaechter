// Luft: verbindet Himmel und Welt. Erweitert den Nebel von three für alle Materialien auf einmal (Shaderbausteine), ohne eigene Texturen:
//  • Dunst nimmt zur Sonne (oder zum Mond) hin deren Farbe an – ferne Berge gehen ohne Kante in den Himmel über, weil die Himmelskuppel dieselbe Formel benutzt
//  • Bodennebel: füllt Senken, wird nach oben dünner, zieht langsam
//  • Wolkenschatten: weiche Flecken, die mit dem Wind über das Gelände wandern (dämpfen nur das Sonnenlicht)
//  • Blitze erhellen auch den Dunst
// Gesteuert über ein gemeinsames Feld LUFT; die gerade sichtbare Welt schreibt es in jedem Bild (nimmLuft). Alles null = Nebel wie zuvor.
import * as THREE from 'three';

export const LUFT = new Float32Array(4 * 7);
// 0: Richtung zur Sonne, Stärke · 1: Farbe, Schärfe · 2: Bodennebel [Grundhöhe, Dicke, Dichte, Obergrenze] · 3: Farbe, Zeit
// 4: Wolkenschatten [Versatz x, z, Maß, Stärke] · 5: Farbe gegenüber der Sonne, Stärke · 6: Blitz
const C = THREE.ShaderChunk;
export const LUFT_GLSL = `
  // Farbe des Dunstes in Blickrichtung r
  vec3 luftfarbe(vec3 grund, vec3 r) { float s = dot(r, luftU[0].xyz); vec3 c = grund + luftU[1].rgb * (luftU[0].w * pow(max(s, 0.0), max(luftU[1].w, 1.0))); c = mix(c, luftU[5].rgb, luftU[5].w * smoothstep(0.1, -0.9, s)); return c + luftU[6].rgb; }`;
C.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth; varying vec3 vLuft; varying float vWolke; uniform vec4 luftU[7];
#endif`;
C.fog_vertex = `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z; vLuft = mvPosition.xyz * mat3( viewMatrix ); vWolke = 1.0;
  if ( luftU[4].w > 0.0 ) { vec2 wq = ( vLuft.xz + cameraPosition.xz ) * luftU[4].z + luftU[4].xy; float wn = sin( wq.x ) + sin( wq.y * 1.13 + 1.7 ) + sin( ( wq.x + wq.y ) * 0.71 + 3.1 ) + 0.55 * sin( wq.x * 1.9 - wq.y * 1.3 + 0.5 ) + 0.4 * sin( wq.y * 2.7 + wq.x * 0.6 ); vWolke = 1.0 - luftU[4].w * smoothstep( 0.25, 1.7, wn ); }
#endif`;
C.fog_pars_fragment = `
#ifdef USE_FOG
  #define LUFT
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vLuft; varying float vWolke; uniform vec4 luftU[7];
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  ${LUFT_GLSL}
#endif`;
C.fog_fragment = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  { float luftL = max( length( vLuft ), 1e-3 ); vec3 luftR = vLuft / luftL;
    if ( luftU[2].z > 0.0 ) {   // Bodennebel: Dichte nimmt mit der Höhe ab, entlang des Sehstrahls aufsummiert
      float d0 = ( cameraPosition.y - luftU[2].x ) / luftU[2].y, dy = vLuft.y / luftU[2].y, m = abs( dy ) > 1e-3 ? ( 1.0 - exp( - clamp( dy, -30.0, 30.0 ) ) ) / dy : 1.0; vec2 wp = vLuft.xz + cameraPosition.xz;
      float zug = 0.78 + 0.22 * ( sin( wp.x * 0.09 + luftU[3].w * 0.21 ) + sin( wp.y * 0.11 - luftU[3].w * 0.17 + wp.x * 0.05 ) );
      float o = luftU[2].z * exp( - max( d0, -6.0 ) ) * m * luftL * zug; gl_FragColor.rgb = mix( gl_FragColor.rgb, luftU[3].rgb + luftU[6].rgb * 0.6, min( 1.0 - exp( - o ), luftU[2].w ) ); }
    gl_FragColor.rgb = mix( gl_FragColor.rgb, luftfarbe( fogColor, luftR ), fogFactor ); }
#endif`;
{ const a = 'getDirectionalLightInfo( directionalLight, directLight );'; if (C.lights_fragment_begin.includes(a)) C.lights_fragment_begin = C.lights_fragment_begin.replace(a, a + '\n\t\t#ifdef LUFT\n\t\tdirectLight.color *= vWolke;\n\t\t#endif'); }
// Quest: Dunstfarbe und Bodennebel je Eckpunkt statt je Bildpunkt (ladeHimmel ruft das auf, bevor die Welten gebaut werden)
export function luftLeicht() {
  if (luftLeicht.an) return; luftLeicht.an = true;
  C.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth; varying vec4 vLuftA; varying float vWolke; uniform vec4 luftU[7]; uniform vec3 fogColor;
  ${LUFT_GLSL}
#endif`;
  C.fog_vertex = C.fog_vertex.replace('vLuft = mvPosition', 'vec3 vLuft = mvPosition').replace(/#endif\s*$/, `{ float luftL = max( length( vLuft ), 1e-3 ), o = 0.0;
    if ( luftU[2].z > 0.0 ) { float d0 = ( cameraPosition.y - luftU[2].x ) / luftU[2].y, dy = vLuft.y / luftU[2].y, m = abs( dy ) > 1e-3 ? ( 1.0 - exp( - clamp( dy, -30.0, 30.0 ) ) ) / dy : 1.0; vec2 wp = vLuft.xz + cameraPosition.xz;
      o = luftU[2].z * exp( - max( d0, -6.0 ) ) * m * luftL * ( 0.78 + 0.22 * ( sin( wp.x * 0.09 + luftU[3].w * 0.21 ) + sin( wp.y * 0.11 - luftU[3].w * 0.17 + wp.x * 0.05 ) ) ); }
    vLuftA = vec4( luftfarbe( fogColor, vLuft / luftL ), o ); }
#endif`);
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying vec3 vLuft;', 'varying vec4 vLuftA;').replace(LUFT_GLSL, '');
  C.fog_fragment = C.fog_fragment.replace(/\{ float luftL[\s\S]*$/, `if ( luftU[2].z > 0.0 ) gl_FragColor.rgb = mix( gl_FragColor.rgb, luftU[3].rgb + luftU[6].rgb * 0.6, min( 1.0 - exp( - vLuftA.w ), luftU[2].w ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, vLuftA.rgb, fogFactor );
#endif`);
}
THREE.UniformsLib.fog.luftU = { value: LUFT };   // Feld ohne isVector…: three gibt es beim Vervielfältigen der Uniforms als dasselbe Feld weiter
for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms?.fogColor) s.uniforms.luftU = { value: LUFT };

const V = new THREE.Vector3();
export const SCHLEIER = new THREE.Vector4(0.5, 0.5, 0.5, 0);   // Todesnebel: Farbe und Deckkraft (view.js setzt sie, solange jemand draußen steht)
// Farben sind Bildschirmfarben [r, g, b] 0..1. an: 0..1 blendet alles aus (z. B. im Todesnebel)
export function nimmLuft(M, t = 0, an = 1, blitz = 0) {
  const U = LUFT; if (!M) { U.fill(0); U[2 * 4 + 1] = 1; return; } an *= 1 - SCHLEIER.w;
  if (M.sonne) { V.set(...M.sonne).normalize(); U[0] = V.x; U[1] = V.y; U[2] = V.z; U[3] = (M.glut ?? 1) * an; U.set(M.farbe, 4); U[7] = M.schaerfe ?? 6; } else U[3] = 0;
  const B = M.boden; if (B) { U[8] = B.y; U[9] = B.dicke; U[10] = B.dichte * an; U[11] = B.max ?? 0.8; U.set(B.farbe, 12); } else { U[9] = 1; U[10] = 0; } U[15] = t;
  const W = M.schatten; if (W) { U[16] = -t * W.zug[0] * W.mass; U[17] = -t * W.zug[1] * W.mass; U[18] = W.mass; U[19] = W.k * an; } else U[19] = 0;
  if (M.gegen) { U.set(M.gegen.farbe, 20); U[23] = (M.gegen.k ?? 0.5) * an; } else U[23] = 0;
  U[24] = 0.30 * blitz; U[25] = 0.33 * blitz; U[26] = 0.42 * blitz;
}
