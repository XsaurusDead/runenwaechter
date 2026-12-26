// Fliegen auf dem Besen. Linker Griff (Browser: V) steigt auf, am Boden noch einmal gedrückt steigt man wieder ab.
// Steuerung: linker Stick fliegt, wohin man schaut (Blick hoch oder runter lenkt mit), rechter Stick hoch/runter oder A steigt und sinkt, Stick eindrücken gibt Schub.
// Die Kamera bleibt immer waagerecht, nur der Besen legt sich in die Kurve: das hält den Magen ruhig. Über Dächer, Felsen und Kronen führt die Höhenkarte (flugkarte.js).
// Flugkraft: Ein Besen trägt 30 Sekunden am Stück (FLUG in besen.js, mehr über den Skilltree), die Anzeige schwebt vorn am Stiel. Ist sie leer, sinkt er langsam zu einem
// sicheren Platz und ruht dann 30 Sekunden. Wer früher absteigt, bei dem füllt sie sich am Boden wieder.
// Bossarenen sind gesperrt: Dort hält eine Wand aus Licht den Besen auf, und wer drin steht, kann nicht aufsteigen.
import * as THREE from 'three';
import { macheBesen, ladeBesen } from './besenbild.js';
import { BESEN, FLUG } from './besen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), kl = THREE.MathUtils.clamp, glatt = THREE.MathUtils.smoothstep, dreh = (w) => Math.atan2(Math.sin(w), Math.cos(w));
export const SITZ = 0.80;            // so weit sitzt der Besen unter den Augen
const SCHWEBEN = 0.35, HOCH = 18, BREIT = 0.42, RAUM = 2.0;   // Schwebehöhe, höchster Flug über dem Boden, Halbmesser gegen Hindernisse, Platz bis zur Decke

// Sperren einer Ebene: Kreise { x, z, r }. layout.flugSperren zählt, sonst ergibt sie sich aus der Bossarena
export const sperren = (L) => L?.flugSperren || [];
// Flugregeln einer Ebene, einmal nach dem Bau (main.js, buildLevel):
//   flugSperren Kreise ohne Flug (Bossarenen, das Eisschloss mit seinem Hof, die große Pyramide) · flugRand Kreis, den man nicht verlässt
//   flugMass { R, oben } Maß der Höhenkarte (nur offenes Land) · flugHoch höchster Flug über dem Boden · flugNass(x, z) hier kann man nicht absteigen
export function flugplan(L) {
  const A = L.arenaBau, S = L.flugSperren = []; if (A && A.x != null) S.push({ x: A.x, z: A.z, r: (A.R || 18) + 2 });
  if (L.level === 1) { L.flugRand = { r: L.R - 3 }; L.flugMass = { R: L.R + 12, oben: 70 }; }
  else if (L.level === 2) { L.flugRand = { r: L.R - 9 }; L.flugMass = { R: L.R + 6, oben: 90 }; if (L.castle) S.push({ x: L.castle.x, z: L.castle.z, r: L.castle.P + 2 }); }
  else if (L.level === 3) { if (L.arena) S.push({ x: L.arena.x, z: L.arena.z, r: (L.arena.r || 20) + 1.5 }); L.flugCol = L.colP || L.col; }
  else if (L.level === 4) { L.flugRand = { r: L.R - 10 }; L.flugMass = { R: L.R + 2, oben: 27 }; if (L.great) S.push({ x: L.great.x, z: L.great.z, r: L.great.S * 0.62 }); }   // Blick von unterhalb der Höhlendecke: Zapfen, Ketten und Lampen dort oben sind keine Dächer
  else if (L.level === 5) { L.flugRand = null; L.flugNass = (x, z) => !L.walk(x, z, 0.5); L.flugFrei = (x, z) => L.walk(x, z, 0.4) || Math.hypot(x, z) < 74 || L.gangFrei(x, z); }
}
export const gesperrt = (L, x, z) => sperren(L).some(q => Math.hypot(x - q.x, z - q.z) < q.r);

// ================================================================ Fahrtwind: feine Striche, die am Kopf vorbeiziehen (ein Zeichenbefehl)
class Fahrtwind {
  constructor(scene, n) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) a.set([r(), r(), r(), r()], i * 4); g.setAttribute('w', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.u = { mitte: { value: V() }, weg: { value: V() }, dir: { value: V(0, 0, -1) }, kraft: { value: 0 }, farbe: { value: new THREE.Color(0xdcefff) } };
    const m = new THREE.ShaderMaterial({ name: 'Fahrtwind', uniforms: this.u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 w; uniform vec3 mitte, weg, dir; uniform float kraft; varying float vA; varying vec2 vU;
      void main() { vec3 B = vec3(14.0, 9.0, 14.0), p = mod(w.xyz * B - weg, B) - 0.5 * B; float l = length(p); vec3 q = mitte + p + dir * position.y * (0.5 + 1.6 * kraft) * (0.6 + w.w); vec4 v = viewMatrix * vec4(q, 1.0); vec3 d = mat3(viewMatrix) * dir, s = normalize(cross(d, v.xyz) + vec3(1e-5, 0.0, 0.0));
        v.xyz += s * position.x * 0.0055; vU = position.xy; vA = smoothstep(1.3, 3.0, l) * smoothstep(6.8, 4.6, l) * kraft * (0.35 + 0.65 * w.w); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying float vA; varying vec2 vU; uniform vec3 farbe; void main() { float a = vA * (1.0 - vU.x * vU.x) * smoothstep(0.0, 0.35, vU.y) * smoothstep(1.0, 0.65, vU.y) * 0.34; gl_FragColor = vec4(farbe * a, a); }` });
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.visible = false; this.netz.renderOrder = 11; this.netz.raycast = () => {}; this.netz.name = 'Fahrtwind'; scene.add(this.netz);
  }
  update(kopf, v, dt, kraft) { const u = this.u; if (!(this.netz.visible = kraft > 0.02)) return; u.kraft.value = kraft; u.mitte.value.copy(kopf); u.weg.value.addScaledVector(v, dt * 1.4); for (const [a, b] of [['x', 14], ['y', 9], ['z', 14]]) u.weg.value[a] %= b; if (v.lengthSq() > 0.1) u.dir.value.copy(v).normalize(); }
}

// ================================================================ Flugkraft: ein Kranz aus dreißig Lichtern mit den Sekunden darin, schwebt vorn über dem Stiel, am unteren Rand des Blicks
class Kraftanzeige {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = c.height = 160; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.sig = '';
    this.netz = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ name: 'Flugkraft', map: this.tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    this.netz.name = 'Flugkraft'; this.netz.renderOrder = 12; this.netz.raycast = () => {}; this.netz.position.set(0, 0.46, -1.02); this.netz.rotation.x = -0.5; this.male(30, 30);
  }
  // Neu gemalt wird nur, wenn eine Sekunde vergangen ist
  male(rest, max, leer = false) {
    const n = Math.ceil(rest), an = Math.ceil(rest / max * 30), sig = n + '|' + an + '|' + leer; if (sig === this.sig) return; this.sig = sig; const g = this.c.getContext('2d'), f = leer || n <= 5 ? '#ff6a5a' : n <= 10 ? '#ffc05a' : '#9ff0ff'; g.clearRect(0, 0, 160, 160);
    const r = g.createRadialGradient(80, 80, 6, 80, 80, 78); r.addColorStop(0, 'rgba(8,14,34,0.78)'); r.addColorStop(0.72, 'rgba(8,14,34,0.62)'); r.addColorStop(1, 'rgba(8,14,34,0)'); g.fillStyle = r; g.beginPath(); g.arc(80, 80, 79, 0, 6.3); g.fill();
    for (let i = 0; i < 30; i++) { const w = i / 30 * Math.PI * 2 - Math.PI / 2, x = 80 + Math.cos(w) * 63, y = 80 + Math.sin(w) * 63, hell = i < an; g.fillStyle = hell ? f : 'rgba(150,170,210,0.28)'; g.shadowColor = f; g.shadowBlur = hell ? 9 : 0; g.beginPath(); g.arc(x, y, hell ? 4.6 : 3, 0, 6.3); g.fill(); }
    g.shadowBlur = 8; g.fillStyle = leer ? f : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${leer ? 62 : 58}px Cinzel, Georgia, serif`; g.fillText(leer ? '↓' : n, 80, 84); g.shadowBlur = 0; this.tex.needsUpdate = true;
  }
  dispose() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); this.tex.dispose(); }
}

// ================================================================ Der eigene Flug
export class Fliegen {
  // o: { scene, rig, leicht, wahl(): { nr, skin }, werte: Fähigkeiten (besen, flugZ, flugP, flugS, flugW, flugX), sfx, wind(k, v), sag(text, unter), gelandet() }
  constructor(o) { Object.assign(this, o); this.an = false; this.k = 0; this.y = 0; this.v = V(); this.yaw = 0; this.kurve = 0; this.alt = V(); this.bild = null; this.bildKey = ''; this.ueber = true; this.schub = false; this.sperrT = 0; this.stoss = 0; this.zug = 0; this.band = new Fahrtwind(this.scene, this.leicht ? 46 : 90); this.pfad = V(); this.anzeige = new Kraftanzeige(); this.rest = this.max(); this.leer = false; this.zweiter = false; this.tick = 0; this.ortT = 0; this.ort = null; }
  vmax() { return FLUG.tempo * (1 + this.werte.besen); }
  max() { return FLUG.zeit + this.werte.flugZ; }
  rast() { return Math.max(8, FLUG.rast - this.werte.flugP); }
  // Neue Ebene: volle Kraft
  frisch() { this.rest = this.max(); this.leer = false; }
  // Ein Sieg bläst dem Besen etwas Wind zu
  sieg() { if (this.werte.flugK && !this.leer) this.rest = Math.min(this.max(), this.rest + this.werte.flugK); }
  // Flugkraft: läuft im Flug ab, füllt sich am Boden. Nur, solange das Spiel läuft
  takt(dt, L) {
    const M = this.max(); if (!this.an) { if (this.rest < M) { this.rest = Math.min(M, this.rest + dt * M / this.rast()); if (this.leer && this.rest >= M) { this.leer = false; this.sfx('besenbereit'); this.sag('Dein Besen ist wieder bereit', ''); } } return; }
    const h = this.rig.headPos(); this.luft += dt; if (this.leer) {
      const tief = this.hoehe(L) < 0.62; if (tief && this.gut(L, h.x, h.z)) this.ab(L);
      else if ((this.sinkT += dt) > 14 && (tief || this.sinkT > 25) && this.letzt) { this.ab(L); this.rig.teleport(this.letzt.x, this.letzt.z, null, L); this.sag('Der Wind trägt dich zurück', 'zum letzten festen Boden'); }   // über Lava oder Abgrund ringsum zu
      return;
    }
    if ((this.ortT -= dt) <= 0) { this.ortT = 0.5; if (this.gut(L, h.x, h.z)) this.letzt = { x: h.x, z: h.z }; }
    this.rest -= dt; if (this.rest <= 0) {
      if (this.werte.flugX && !this.zweiter) { this.zweiter = true; this.rest = this.werte.flugX; this.bild?.schub(); this.sfx('besenauf'); this.sag('Zweiter Wind!', `Noch ${this.werte.flugX} Sekunden in der Luft`); }
      else { this.rest = 0; this.leer = true; this.ortT = this.sinkT = 0; this.ort = null; this.sfx('besenleer'); this.rig.pulse('left', 0.7, 220); this.sag('Deinem Besen geht der Wind aus', 'Er trägt dich sanft zu Boden'); }
    } else { const s = Math.ceil(this.rest); if (s <= 5 && s !== this.tick) { this.sfx('besentick'); this.rig.pulse('left', 0.3, 40); } this.tick = s; }
  }
  // Fester Platz zum Landen? Kein Abgrund, keine Lava, kein Dach darunter, nichts im Weg
  gut(L, x, z) {
    if (L.pitAt?.(x, z) || L.flugNass?.(x, z) || gesperrt(L, x, z) || L.flugFrei && !L.flugFrei(x, z) || L.walkAt && !L.walkAt(x, z)) return false; const g = this.boden(L, x, z), K = L.flugkarte; if (K && !K.laub(x, z)) { const T = K.hoch(x, z); if (T > g + 1.0 && this.y > T - 0.6) return false; }
    const p = { x, z }; (L.flugCol || (L.offen || !L.colFor ? L.col : L.colFor(0))).resolve(p, BREIT, g + 0.7); return Math.hypot(p.x - x, p.z - z) < 0.12;
  }
  // Der nächste feste Platz rundum, null: hier geht es schon
  platz(L, x, z) { if (this.gut(L, x, z)) return null; const w0 = this.yaw; for (let r = 1.2; r < 34; r += r < 8 ? 1.2 : 2.4) for (let i = 0; i < 16; i++) { const w = w0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3927, a = x + Math.sin(w) * r, c = z + Math.cos(w) * r; if (this.gut(L, a, c)) return { x: a, z: c }; } return null; }
  // Modell schon laden, bevor man zum ersten Mal aufsteigt
  vorladen() { const w = this.wahl(); if (w) ladeBesen(BESEN[w.nr].rang, w.skin).catch(() => {}); }
  boden(L, x, z) { return L.flugBoden ? L.flugBoden(x, z) : L.heightAt(x, z); }
  // Höhe über dem Boden, auf dem man stehen könnte (Stockwerke zählen mit)
  steh(L, x, z) { const y = this.rig.dolly.position.y; return L.groundAt ? L.groundAt(x, z, y) : L.heightAt(x, z); }
  hoehe(L) { const h = this.rig.headPos(); return this.rig.dolly.position.y - this.steh(L, h.x, h.z); }

  auf(L) {
    const w = this.wahl(), h = this.rig.headPos(); if (this.leer || this.rest < 4) { const s = Math.ceil((this.leer ? this.max() - this.rest : 4 - this.rest) * this.rast() / this.max()); this.sfx('locked'); this.sag('Dein Besen ruht sich aus', s === 1 ? 'Noch eine Sekunde' : `Noch ${s} Sekunden`); return false; }
    if (L.drin?.(h.x, h.z)) { this.sfx('locked'); this.sag('Hier unten ist es zu eng', `In ${L.grotte?.name ? 'der ' + L.grotte.name : 'den Eisgrotten'} geht es nur zu Fuß`); return false; }
    if (gesperrt(L, h.x, h.z)) { this.sfx('locked'); this.sag('Hier fliegt kein Besen', 'In Bossarenen kämpft man zu Fuß'); return false; }
    this.nr = w.nr; const key = w.nr + '_' + w.skin; if (this.bildKey !== key) { this.bild?.dispose(); this.bild = macheBesen(BESEN[w.nr].rang, w.skin); this.bildKey = key; this.scene.add(this.bild.root); this.bild.root.add(this.anzeige.netz); }
    this.an = true; this.zweiter = false; this.tick = 0; this.luft = this.sinkT = this.ortT = 0; this.letzt = { x: h.x, z: h.z }; this.rig.flug = this; this.rig.jumpY = this.rig.jumpV = this.rig.dashT = 0; this.rig.sturz = false; this.y = this.rig.dolly.position.y; this.v.set(0, 0, 0); this.yaw = this.rig.headYaw(); this.ueber = !this.unterDach(L, h.x, h.z, this.y); this.sfx('besenauf'); return true;
  }
  // Absteigen; aus der Höhe (gefallen, Arena) fällt man in einer Wurfbahn zu Boden
  ab(L) { if (!this.an) return; if (L) { const f = this.hoehe(L); if (f > 0.05) { this.rig.jumpY = f; this.rig.jumpV = 0.01; } } this.an = false; if (this.rig.flug === this) this.rig.flug = null; this.schub = false; this.sfx('besenab'); this.gelandet?.(this.luft); }
  // Sofort weg (Ebenenwechsel, Schloss)
  aus() { this.an = false; this.k = 0; if (this.rig.flug === this) this.rig.flug = null; if (this.bild) this.bild.root.visible = false; this.band.netz.visible = false; this.wind(0, 0); this.v.set(0, 0, 0); }
  um(L) {
    if (!this.an) return this.auf(L); const h = this.rig.headPos();
    if (L.pitAt?.(h.x, h.z) || L.flugNass?.(h.x, h.z)) { this.sfx('locked'); this.sag('Hier ist kein Boden', 'Such dir einen festen Platz zum Absteigen'); return false; }
    if (this.hoehe(L) > 1.1) { this.sfx('locked'); this.sag('Noch zu hoch', 'Absteigen kannst du am Boden'); return false; } this.ab(L); return true;
  }
  // Die Ebene hat den Spieler umgesetzt
  umgesetzt() { this.y = this.rig.dolly.position.y + SCHWEBEN; this.v.set(0, 0, 0); this.ueber = true; }

  unterDach(L, x, z, y) { const K = L.flugkarte; return !!K && !K.laub(x, z) && K.hoch(x, z) > y + 1.0; }
  decke(L, x, z) { return L.ceilAt ? L.ceilAt(x, z, this.y) : typeof L.ceil === 'number' ? L.ceil : Infinity; }
  // Die niedrigste Decke bis eine knappe halbe Sekunde voraus: so sinkt der Besen rechtzeitig, bevor ein Raum niedriger wird
  voraus(L, x, z, g) { let De = this.decke(L, x, z); if (De < Infinity) for (const k of [0.15, 0.3, 0.45]) { const a = x + this.v.x * k, c = z + this.v.z * k; if (L.flugFrei ? !L.flugFrei(a, c) : L.walkAt && !L.walkAt(a, c)) break; const D = this.decke(L, a, c); if (D - RAUM > g + SCHWEBEN) De = Math.min(De, D); } return De; }
  // Darf der Besen von hier nach (x, z)? Setzt dabei Höhe und Lage über oder unter Dächern. false: zu
  frei(L, x, z) {
    if (L.flugFrei && !L.flugFrei(x, z)) return false; const g = this.boden(L, x, z); if (g > this.y + 1.1) return false; { const D = this.decke(L, x, z) - RAUM; if (D < 1e6 && D > g + SCHWEBEN && this.y > D + 0.62) { this.sturz = D; this.sturzT = 0.35; return false; } }   // Türsturz: erst sinken, dann hindurch
    if (g + SCHWEBEN > this.y) this.y = g + SCHWEBEN; const K = L.flugkarte; if (!K || K.laub(x, z)) return true;
    const T = K.hoch(x, z); if (T <= this.y) { this.ueber = true; return true; } if (!this.ueber) return true;
    if (T - this.y < 1.0) { if (T > Math.max(g, 0) + this.oben(L) + 0.6) return false; this.y = T + 0.12; return true; }   // Hang, Dachkante, Felsen: mit hinauf
    if (this.y - g > 3.2) { if (T < Math.max(g, 0) + this.oben(L) + 0.6) this.zug = 7; return false; }                      // weit oben: nicht darunter wegtauchen, der Besen zieht darüber
    this.ueber = false; return true;                                                                        // darunter hinein (Torbogen, Brücke, Vordach); Wände hält die Kollision
  }
  oben(L) { return L.flugHoch ?? HOCH; }

  // Ein Bild Flug statt der Schritte in rig.update(). e: { mx, mz, hoch, sprint, frozen }. Gibt das Tempo in der Ebene zurück
  schritt(dt, e, L) {
    const R = this.rig, d = R.dolly, kopf = R.headPos(), blick = R.camera.getWorldDirection(this.pfad), n = Math.hypot(blick.x, blick.z) || 1, fx = blick.x / n, fz = blick.z / n, neig = Math.asin(kl(blick.y, -1, 1)), max = this.vmax(), leer = this.leer; let l = Math.hypot(e.mx, e.mz), mx = e.mx, mz = e.mz; if (l > 1) { mx /= l; mz /= l; l = 1; } if (e.frozen) mx = mz = l = 0;
    this.schub = !!e.sprint && !e.frozen && !leer && mz < -0.3; const tempo = max * (leer ? 0.5 : this.schub ? 1.35 + this.werte.flugS : 1) * (this.k < 1 ? 0.35 : 1), vor = -mz; let zx = (vor * fx - mx * fz) * tempo, zz = (vor * fz + mx * fx) * tempo;
    if (leer && !e.frozen && l < 0.25) { if ((this.ortT -= dt) <= 0) { this.ortT = 0.5; this.ort = this.platz(L, kopf.x, kopf.z); } const o = this.ort; if (o) { const dx = o.x - kopf.x, dz = o.z - kopf.z, d = Math.hypot(dx, dz) || 1, v = Math.min(3.2, d * 1.6 + 0.4); zx = dx / d * v; zz = dz / d * v; } }   // ohne Lenken: von selbst zum nächsten festen Platz
    let zy = e.frozen ? 0 : kl(e.hoch || 0, -1, 1) * Math.min(7.5, max * 0.6); if (vor > 0.25 && !e.hoch) { const w = neig > 0 ? Math.max(0, neig - 0.20) : Math.min(0, neig + 0.34); zy += Math.sin(kl(w * 1.25, -1.2, 1.2)) * tempo * vor; } if (leer && !e.frozen) zy = Math.min(zy, 0) * 0.5 - FLUG.sink;   // sinkt sanft, steigen geht nicht mehr
    const kv = 1 - Math.exp(-dt * (l > 0.1 ? 2.3 * (1 + this.werte.flugW) : 2.6)); this.v.x += (zx - this.v.x) * kv; this.v.z += (zz - this.v.z) * kv; this.v.y += (zy - this.v.y) * (1 - Math.exp(-dt * 4)); if (e.frozen) this.v.set(0, 0, 0);
    let wx = this.v.x * dt, wz = this.v.z * dt; if (R.dashT > 0 && !e.frozen) { const t = Math.min(dt, R.dashT); R.dashT -= dt; wx += R.dashD.x * R.dashD.v * 1.6 * t; wz += R.dashD.z * R.dashD.v * 1.6 * t; }
    if (this.zug > 0) { this.v.y = Math.max(this.v.y, this.zug); this.zug = 0; } this.y += this.v.y * dt; const x0 = kopf.x, z0 = kopf.z; let x = x0, z = z0; const weit = Math.hypot(wx, wz), st = Math.max(1, Math.ceil(weit / 0.28)), col = L.flugCol || (L.offen || !L.colFor ? L.col : L.colFor(0));
    if (this.ueber && this.unterDach(L, x, z, this.y - 0.2)) { const T = L.flugkarte.hoch(x, z); if (T - this.y < 1.4) this.y = Math.max(this.y, T + 0.12); else this.ueber = false; }   // von oben auf ein Dach gesunken: es trägt
    for (let i = 0; i < st; i++) {
      const p = { x: x + wx / st, z: z + wz / st }; col.resolve(p, BREIT, this.y + 0.7); L.schacht?.(p, this.y);
      if (this.sperre(L, p)) { this.sperrT -= dt; if (this.sperrT <= 0) { this.sperrT = 4; this.sfx('locked'); this.sag('Ab hier zu Fuß', 'In Bossarenen fliegt kein Besen. Lande und steig mit dem linken Griff ab'); } }
      if (this.frei(L, p.x, p.z)) { x = p.x; z = p.z; } else if (this.frei(L, p.x, z)) { x = p.x; this.v.z *= 0.5; } else if (this.frei(L, x, p.z)) { z = p.z; this.v.x *= 0.5; } else { const k = this.sturzT > 0 ? 0.88 : 0.4; this.v.x *= k; this.v.z *= k; break; }
    }
    d.position.x += x - x0; d.position.z += z - z0;
    // Höhe: nie unter die Schwebehöhe, nie zu hoch über das Land (draußen ab Geländehöhe 0, sonst sackte der Besen über Schluchten ab), unter Dächern flach
    const g = this.boden(L, x, z), dach = !this.ueber && this.unterDach(L, x, z, this.y); let hi = (L.flugMass ? Math.max(g, 0) : g) + this.oben(L); const De = this.voraus(L, x, z, g); if (De < Infinity) hi = Math.min(hi, Math.max(g + SCHWEBEN, De - RAUM)); const sinkt = this.sturzT > 0; if (sinkt) { this.sturzT -= dt; hi = Math.min(hi, Math.max(g + SCHWEBEN, this.sturz)); } if (dach) hi = Math.min(hi, g + 0.55);
    if (this.y > hi) { this.y += Math.max(-11 * dt, (hi - this.y) * (1 - Math.exp(-dt * (dach || sinkt ? 9 : 4)))); if (this.v.y > 0) this.v.y *= 0.8; } if (this.y < g + SCHWEBEN) { this.y += (g + SCHWEBEN - this.y) * (1 - Math.exp(-dt * 10)); if (this.v.y < 0) this.v.y = 0; }
    { const D = this.decke(L, x, z); if (D < Infinity) { const m = Math.max(g + SCHWEBEN, D - RAUM + 0.15); if (this.y > m) this.y = Math.max(m, this.y - 16 * dt); } }   // nie in den Fels über dem Kopf; zügig, aber nie ruckartig hinunter
    const f = this.y - d.position.y; d.position.y += Math.abs(f) > 3 ? f : f * (1 - Math.exp(-dt * 11)); R.jumpY = 0; return Math.hypot(this.v.x, this.v.z);
  }
  // Arena: weich hinausschieben. true, wenn sie im Weg war
  sperre(L, p) { let h = false; const r = L.flugRand; if (r) { const d = Math.hypot(p.x - (r.x || 0), p.z - (r.z || 0)); if (d > r.r) { const k = r.r / d; p.x = (r.x || 0) + (p.x - (r.x || 0)) * k; p.z = (r.z || 0) + (p.z - (r.z || 0)) * k; } } for (const q of sperren(L)) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < q.r) { const k = q.r / (d || 1); p.x = q.x + dx * k; p.z = q.z + dz * k; h = true; } } return h; }

  // Besen unter dem Spieler, Wind und Klang. Nach rig.update() und auch ohne Flug (klingt aus)
  zeig(dt, t, L) {
    const an = this.an, R = this.rig; this.k = kl(this.k + dt * (an ? 1.45 : -2.2), 0, 1); const B = this.bild; if (!B) return; if (this.k <= 0) { if (B.root.visible) { B.root.visible = false; B.update(dt, t, { v: 0, auf: 0 }); this.band.netz.visible = false; this.wind(0, 0); } return; }
    const h = R.headPos(), v = Math.hypot(this.v.x, this.v.z), max = this.vmax(), hy = R.headYaw(), fahrt = v > 1.2 ? Math.atan2(this.v.x, this.v.z) : hy, ziel = v > 1.2 && Math.abs(dreh(fahrt - hy)) < 1.6 ? hy + dreh(fahrt - hy) * 0.55 : hy, vorher = this.yaw;
    this.yaw = dreh(this.yaw + dreh(ziel - this.yaw) * (1 - Math.exp(-dt * 6))); const w = kl(-dreh(this.yaw - vorher) / Math.max(dt, 1e-3) / 1.9, -1, 1); this.kurve += (w - this.kurve) * (1 - Math.exp(-dt * 7));
    const g = an ? 0 : 1 - this.k; B.root.visible = true; B.root.position.set(h.x - Math.sin(this.yaw) * 0.05, h.y - SITZ - g * 0.35, h.z - Math.cos(this.yaw) * 0.05); if (!an) { this.v.multiplyScalar(Math.exp(-dt * 3)); }
    B.root.rotation.set(0, this.yaw + Math.PI, 0); B.update(dt, t, { v: Math.min(1, v / max), steig: kl(this.v.y / 6, -1, 1), kurve: this.kurve, auf: an ? glatt(this.k, 0, 1) : this.k }); this.anzeige.male(this.rest, this.max(), this.leer && an); this.anzeige.netz.visible = this.k > 0.4; this.anzeige.netz.material.opacity = this.rest <= 10 || this.luft < 2 ? 1 : 0.6; this.anzeige.netz.scale.setScalar(glatt(this.k, 0.4, 1) * (an && this.rest <= 5 ? 1 + 0.08 * Math.sin(t * (this.leer ? 5 : 9)) : 1));
    const kraft = an ? glatt(this.v.length() / 14, 0.38, 1.25) : 0; this.band.update(h, this.v, dt, kraft); this.wind(an ? this.k : 0, this.v.length() / 21);
  }
  // Muster zum Vorwärmen der Shader
  async muster(t) { const w = this.wahl(), b = macheBesen(BESEN[w.nr].rang, w.skin); await b.bereit; this.anzeige.netz.visible = true; b.root.add(this.anzeige.netz); b.update(0.1, t, { v: 1 }); b.update(0.1, t + 0.1, { v: 1 }); return b.root; }
}

// ================================================================ Mitspieler auf dem Besen
export class Mitbesen {
  constructor(scene) { this.scene = scene; this.k = 0; this.key = ''; this.kurve = 0; this.vy = 0; this.y = 0; }
  // an: fliegt · wahl: [Nummer, Skin] · f: Figur { x, y (Augen), z, yaw, v (m/s) }
  update(dt, t, an, wahl, f, sicht) {
    this.k = kl(this.k + dt * (an ? 1.45 : -2.4), 0, 1); if (this.k <= 0 || !sicht) { if (this.b) this.b.root.visible = false; return; }
    const nr = BESEN[wahl?.[0]] ? wahl[0] : 0, key = nr + '_' + (wahl?.[1] | 0); if (key !== this.key) { this.b?.dispose(); this.b = macheBesen(BESEN[nr].rang, wahl?.[1] | 0); this.scene.add(this.b.root); this.key = key; }
    const dw = dreh(f.yaw - (this.yaw ?? f.yaw)); this.yaw = f.yaw; this.kurve += (kl(-dw / Math.max(dt, 1e-3) / 1.9, -1, 1) - this.kurve) * (1 - Math.exp(-dt * 6)); const vy = Math.abs(f.y - this.y) > 2 ? 0 : (f.y - this.y) / Math.max(dt, 1e-3); this.y = f.y; this.vy += (vy - this.vy) * (1 - Math.exp(-dt * 6));
    const B = this.b; B.root.visible = true; B.root.position.set(f.x - Math.sin(f.yaw) * 0.05, f.y - 1.07 - (an ? 0 : (1 - this.k) * 0.35), f.z - Math.cos(f.yaw) * 0.05); B.root.rotation.set(0, f.yaw + Math.PI, 0); B.update(dt, t, { v: Math.min(1, f.v / FLUG.tempo), steig: kl(this.vy / 6, -1, 1), kurve: this.kurve, auf: an ? glatt(this.k, 0, 1) : this.k });
  }
  dispose() { this.b?.dispose(); this.b = null; }
}
