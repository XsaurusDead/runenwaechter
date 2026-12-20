// Bildeffekte. Zwei Wege, weil die Quest 3 und ein PC sehr verschieden viel Rechenkraft haben:
//  • Browser (Bildschirm): echte Nachbearbeitung über einen EffectComposer – Leuchten (Bloom), Linsenreflexe der Sonne,
//    Farbgebung (Kontrast, Sättigung, Vignette, feines Filmkorn) und Kantenglättung (SMAA oder FXAA).
//  • VR (Quest 3): kein Vollbild-Durchgang (der kostet in Stereo doppelt und hebt das MSAA der Brille auf). Stattdessen
//    Tonwertkurve und Helligkeit am Renderer, 4× MSAA der Brille, Foveated Rendering und Linsenreflexe als Sprites in der Welt.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

// Farbgebung und Linsenreflexe in einem Durchgang (spart einen Bildschirm-Durchlauf)
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, contrast: { value: 1.06 }, saturation: { value: 1.08 }, vignette: { value: 0.32 }, grain: { value: 0.025 }, t: { value: 0 },
    sun: { value: new THREE.Vector2(0.5, 0.5) }, sunOn: { value: 0 }, sunCol: { value: new THREE.Color(1, 0.86, 0.6) }, aspect: { value: 1 }, warm: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float contrast, saturation, vignette, grain, t, sunOn, aspect, warm; uniform vec2 sun; uniform vec3 sunCol; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 ghost(vec2 uv, vec2 c, float r, vec3 col){ vec2 d = (uv - c) * vec2(aspect, 1.0); float k = smoothstep(r, r * 0.55, length(d)); return col * k; }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      // Linsenreflexe: Halo um die Sonne, Geisterbilder auf der Achse Sonne – Bildmitte, ein feiner Strahlenkranz
      if (sunOn > 0.001) {
        vec2 ax = vec2(0.5) - sun; vec2 ds = (vUv - sun) * vec2(aspect, 1.0); float dl = length(ds);
        vec3 f = sunCol * (0.3 * exp(-dl * 10.0) + 0.06 * exp(-dl * 2.5));
        float ang = atan(ds.y, ds.x); f += sunCol * pow(max(0.0, cos(ang * 6.0)), 40.0) * exp(-dl * 6.0) * 0.22;
        f += ghost(vUv, sun + ax * 0.6, 0.05, vec3(0.35, 0.55, 1.0)) * 0.18 + ghost(vUv, sun + ax * 1.15, 0.09, vec3(0.6, 1.0, 0.5)) * 0.12;
        f += ghost(vUv, sun + ax * 1.55, 0.035, vec3(1.0, 0.5, 0.3)) * 0.22 + ghost(vUv, sun + ax * 2.0, 0.14, vec3(0.5, 0.4, 1.0)) * 0.07;
        float ring = smoothstep(0.02, 0.0, abs(length((vUv - 0.5 - ax * 0.25) * vec2(aspect, 1.0)) - 0.42)); f += vec3(0.6, 0.7, 1.0) * ring * 0.05;
        col += f * sunOn;
      }
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * contrast + 0.5; col += vec3(0.02, 0.008, -0.012) * warm;
      vec2 v = vUv - 0.5; col *= 1.0 - vignette * dot(v, v) * 1.6;
      col += (h(vUv * 913.0 + t) - 0.5) * grain;
      gl_FragColor = vec4(max(col, 0.0), c.a); }`,
};

export const TONE = { film: THREE.ACESFilmicToneMapping, weich: THREE.AgXToneMapping, natur: THREE.NeutralToneMapping };

export function makePost(renderer, scene, camera) {
  // Das Bild wird wie immer direkt gezeichnet (gleiche Farben wie ohne Effekte, mit dem MSAA des Browsers) und dann als Textur
  // durch die Effektkette geschickt; der letzte Durchgang schreibt wieder auf den Bildschirm.
  let composer = null, mode = null, bloom = null, grade = null, aa = null, fxaa = null, grab = null, size = new THREE.Vector2();
  const tmp = new THREE.Vector3(), ray = new THREE.Raycaster();
  function build(m) {
    composer?.dispose?.(); composer = null; mode = m; if (m === 'aus') return;
    renderer.getDrawingBufferSize(size);
    grab?.dispose(); grab = new THREE.FramebufferTexture(size.x, size.y); grab.colorSpace = THREE.NoColorSpace;
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new TexturePass(grab));
    if (m === 'voll') { bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.32, 0.45, 0.9); composer.addPass(bloom); } else bloom = null;
    grade = new ShaderPass(GradeShader); composer.addPass(grade);
    if (m === 'voll') { aa = new SMAAPass(size.x, size.y); composer.addPass(aa); fxaa = null; }   // zusätzlich zum MSAA: glättet auch Kanten in Shadern und Sprites
    else { fxaa = new ShaderPass(FXAAShader); fxaa.material.uniforms.resolution.value.set(1 / size.x, 1 / size.y); composer.addPass(fxaa); aa = null; }
  }
  addEventListener('resize', () => { if (mode && mode !== 'aus') build(mode); });
  return {
    // m: 'aus' | 'leicht' (Farbgebung + FXAA) | 'voll' (+ Bloom, Linsenreflexe, SMAA, MSAA-Ziel)
    set(m) { if (m !== mode) build(m); },
    get active() { return !!composer && !renderer.xr.isPresenting; },
    // sun: Richtung zur Sonne (Welt) oder null; occluders: Objekte, die die Sonne verdecken können
    render(dt, t, sun, occluders) {
      grade.uniforms.t.value = t % 10; grade.uniforms.aspect.value = size.x / size.y;
      let on = 0;
      if (sun && mode === 'voll') {
        camera.getWorldPosition(tmp); const p = tmp.clone().addScaledVector(sun, 500).project(camera);
        const vis = p.z < 1 && Math.abs(p.x) < 1.25 && Math.abs(p.y) < 1.25;
        if (vis) { ray.set(tmp, sun); ray.far = 400; const hit = occluders?.length && ray.intersectObjects(occluders, false).length > 0;
          on = hit ? 0 : Math.max(0, 1 - Math.max(Math.abs(p.x), Math.abs(p.y)) * 0.75); grade.uniforms.sun.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); }
      }
      grade.uniforms.sunOn.value += (on - grade.uniforms.sunOn.value) * Math.min(1, dt * 8);
      renderer.setRenderTarget(null); renderer.render(scene, camera); renderer.copyFramebufferToTexture(grab);
      composer.render(dt);
    },
  };
}
