// Museum der Kreaturen: fünf Theaterbühnen, je Ebene eine. Tritt man heran, schwingt der Samtvorhang auf; dahinter leben Boss, Miniboss, Gegner und Tiere der Ebene
// vor einem Rundbild ihrer Welt (assets/schloss/buehne_N.webp, aufgenommen im Spiel). Zeigen und Abzug: Die Kreatur führt ihren Angriff vor, eine Tafel nennt Name, Leben und Siege.
// Geladen wird erst, wenn man im Museum in die Nähe kommt; wer weitergeht, gibt den Speicher wieder frei.
import * as THREE from 'three';
import { lib, creatures, loadCreature, spawnCreature, figurStufen } from './assets.js';
import { ENEMIES } from './sim.js';
import { BUEHNEN, BUEHNE } from './schlossplan.js';
import { zeichen } from './schlossschilder.js';
import { feuer } from './feuer.js';
import { GLOW } from './fx.js';
import { drachenhaut } from './drachenhaut.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lage = (x, y, z, ry = 0, s = [1, 1, 1]) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), V(...s));

// Schlüssel: [Datei, x, z, Drehung, Höhe auf der Bühne, Höhe über dem Boden, Bewegungen beim Vorführen]
const MH = 'morgenhain/', RK = 'reifkrone/', EH = 'erzherz/', DG = 'duenenglanz/', GT = 'glutthron/';
export const SCHAU = [
  { lvl: 1, name: 'Offenes Grasland', samt: 0x1f6a3c, licht: [0.95, 1.0, 0.80], staub: 0xd8ff9a, fern: [MH + 'figuren', 6], wesen: {
    orc: [MH + 'ForestGiant', 0.35, -3.2, -0.05, 3.3, 0, ['Schrei', 'Attack_Stampf', 'Attack_Wurf', 'Attack_Dreier']], keiler: [MH + 'ThornBoar', -1.55, -2.15, 0.45, 1.35, 0, ['Schrei', 'Attack_Stampf', 'Attack_Wuehlen']],
    wolf: [MH + 'BriarWolf', 1.55, -1.75, -0.5, 0.95, 0, ['Attack', 'Attack2']], spider: [MH + 'BrambleSpider', -0.35, -1.0, 0.15, 0.55, 0, ['Attack']], wasp: [MH + 'GroveSpirit', 1.95, -2.9, -0.4, 0.95, 0.95, ['Attack']], snake: [MH + 'ThornScout', 0.75, -0.95, -0.2, 0.95, 0, ['Attack']], rat: [MH + 'SporeDuelist', -1.75, -0.85, 0.5, 0.8, 0, ['Attack', 'Attack2']],
    stag: [MH + 'stag', -1.95, -3.35, 0.9, 1.45, 0, ['Eating']], fox: [MH + 'fox', 2.0, -0.75, -0.8, 0.42, 0, []], frog: [MH + 'frog', 0.15, -0.45, 0.4, 0.16, 0, ['Jump']] } },
  { lvl: 2, name: 'Das Frostschloss', samt: 0x24508e, licht: [0.80, 0.93, 1.0], staub: 0xffffff, fern: [RK + 'figuren', 6], wesen: {
    koloss: [RK + 'FrostColossus', 0.2, -3.2, 0, 3.4, 0, ['Roar', 'Slam', 'Triple', 'Pound']], frostriese: [RK + 'FrostGiant', -1.75, -2.6, 0.4, 2.1, 0, ['Roar', 'Stomp', 'Attack_Dreier']],
    frostwolf: [RK + 'FrostWolf', 1.5, -1.3, -0.5, 0.95, 0, ['Howl', 'Attack']], frostritter: [RK + 'FrostKnight', -0.95, -1.05, 0.25, 1.45, 0, ['Sweep', 'Attack', 'Block']], schneegeist: [RK + 'SnowWraith', 2.0, -2.7, -0.5, 1.4, 0.35, ['Cast', 'Attack']], frostlaterne: [RK + 'FrostLantern', 0.45, -1.0, -0.1, 0.95, 0, ['Attack']], eisskorpion: [RK + 'IceScorpion', -2.0, -0.85, 0.6, 0.7, 0, ['Pinch', 'Attack']], polarfuchs: [RK + 'PolarFox', 2.05, -0.6, -0.9, 0.42, 0, ['Eating']] } },
  { lvl: 3, name: 'Die verlassene Kohlemine', samt: 0x4a2a78, licht: [1.0, 0.86, 0.66], staub: 0xd0a0ff, fern: [EH + 'figuren', 6], wesen: {
    waechter: [EH + 'SkeletonCoalMiner', 0.25, -3.1, 0, 3.3, 0, ['Schrei', 'Attack_Hieb', 'Attack_Wirbel', 'Attack_Laterne']], witwe: [EH + 'CrystalWidow', -1.65, -2.2, 0.45, 1.5, 0, ['Schrei', 'Attack_Trommel', 'Attack_Stich']],
    kumpel: [EH + 'CryptKnight', 1.55, -1.7, -0.45, 1.45, 0, ['Attack', 'Attack2']], geist: [EH + 'LanternWraith', 2.0, -3.0, -0.4, 1.45, 0.3, ['Attack', 'Attack2']], skorpion: [EH + 'AmethystScorpion', 0.5, -0.95, -0.15, 0.7, 0, ['Attack', 'Attack2']], fledermaus: [EH + 'CaveBat', -0.7, -1.3, 0.2, 0.55, 1.75, ['Attack']], mimic: [EH + 'VaultMimic', -1.75, -0.8, 0.5, 0.9, 0, ['Attack', 'Attack2']] } },
  { lvl: 4, name: 'Die versunkene Wüste', samt: 0x9a6a1c, licht: [1.0, 0.90, 0.66], staub: 0xffe0a0, fern: [DG + 'figuren', 6], wesen: {
    skarabaeus: [DG + 'ScarabKing', 0.2, -3.15, 0, 2.9, 0, ['Roar', 'Hornsturm', 'Scherentanz', 'Attack']], sandgolem: [DG + 'SandGolem', -1.8, -2.6, 0.4, 2.0, 0, ['Roar', 'Stomp', 'Attack_Dreier']],
    mumie: [DG + 'MummyGuard', 1.75, -2.1, -0.4, 1.45, 0, ['Attack']], grabwaechter: [DG + 'TombGuardian', -0.95, -1.15, 0.25, 1.5, 0, ['Sweep', 'Attack', 'Block']], grabgeist: [DG + 'TombWraith', 2.05, -3.2, -0.5, 1.4, 0.4, ['Claw', 'Attack']], sandskorpion: [DG + 'SandScorpion', 0.55, -0.9, -0.15, 0.7, 0, ['Pinch', 'Attack']], wuestenkobra: [DG + 'SandCobra', -1.95, -0.85, 0.5, 0.85, 0, ['Bite', 'Attack']], schakal: [DG + 'DesertJackal', 1.7, -0.95, -0.6, 0.8, 0, ['Howl', 'Attack']],
    skarabaeus_klein: [DG + 'SwarmScarab', -0.25, -0.5, 0.2, 0.22, 0, ['Attack']], fennek: [DG + 'Fennec', 0.95, -1.7, -0.9, 0.4, 0, ['Eating']] } },
  { lvl: 5, name: 'Der Höllenschlund', samt: 0x8e1a20, licht: [1.0, 0.72, 0.46], staub: 0xff8a30, fern: [GT + 'figuren', 6], wesen: {
    azgor: ['creatures/Azgoroth', 0.35, -3.0, -0.1, 3.3, 0, ['Roar', 'Combo', 'WingGust', 'Stomp']], phoenix: ['creatures/AzgorothPhoenix', 0.35, -3.0, -0.1, 3.4, 0, ['Combo', 'TailSwipe', 'Spin']], glutritter: [GT + 'EmberKnight', -1.85, -2.3, 0.45, 1.95, 0, ['Schrei', 'Attack_Dreier', 'Attack_Flamme']],
    imp: [GT + 'CinderImp', 0.55, -0.85, -0.15, 0.85, 0, ['Attack', 'Attack2']], spitter: [GT + 'EmberCobra', -0.75, -0.95, 0.2, 0.9, 0, ['Attack', 'Attack2']], hound: [GT + 'HellHound', 1.7, -1.15, -0.5, 0.95, 0, ['Attack', 'Attack2']], brute: [GT + 'MagmaBrute', 2.05, -2.55, -0.45, 1.75, 0, ['Attack', 'Attack2']], watcher: [GT + 'SolarWatcher', -2.05, -1.0, 0.5, 0.75, 1.35, ['Attack', 'Attack2']] } },
];
const ART = (d, k) => k === 'phoenix' ? 'Endboss · zweite Gestalt' : d?.boss ? 'Endboss' : d?.mini ? 'Miniboss' : d?.ai === 'critter' ? 'Tier' : 'Gegner';

// ================================================================ Feste Teile: Wände, Bühnenrahmen, Podeste, Absperrungen
export function museumBau(b) {
  const r = b.r, h = r.b / 2, q = BUEHNE.b / 2;
  for (const s of [-1, 1]) { const M = (z0, z1) => b.M(s * h, 0, (z0 + z1) / 2, -s * PI / 2); b.feldwand(M(0, -5), 5, 'TTh'); b.feldwand(M(-10.2, -11), 0.8, 'h', false); b.feldwand(M(-16.2, -18), 1.8, 'T', false); b.feldwand(b.M(s * (h + q) / 2, 0, -18), h - q, 'T', false); }
  for (const z of [0, -18]) for (const s of [-1, 1]) b.setz('SB_Ecke', b.M(s * h, 0, z, z ? (s < 0 ? 0 : -PI / 2) : (s < 0 ? PI / 2 : PI)));
  { const p = b.P(0, 1.0, -8.6); b.flammen.push(...feuer({ x: p.x, y: p.y, z: p.z, bx: 0.36, h: 0.55, funken: 6 })); b.lampe(b.P(0, 1.85, -8.6), 5.6, { c: [1.0, 0.56, 0.26], r: 0.6, weit: 9, feuer: 0.6 }); b.schein(b.P(0, 1.3, -8.6), 1.3); b.funken.push([b.P(0, 1.3, -8.6), 0.5]); }   // Feuerschale auf der Rundbank: wirft ihr Licht von unten an das Drachenskelett
  for (const n of BUEHNEN) {
    const W = b.M(n.x, 0, n.z, n.ry), an = (name, x, y, z, ry = 0, s = [1, 1, 1], ton = null) => b.setz(name, W.clone().multiply(lage(x, y, z, ry, s)), ton);
    for (let i = 0; i < 3; i++) b.oberwand(W, (i - 1) * BUEHNE.b / 3, BUEHNE.b / 3, BUEHNE.h, r.h - 0.38);
    for (const s of [-1, 1]) { an('HB_Saeule', s * (q + 0.05), 0, 0.10, 0, [1.05, BUEHNE.h / 4.62, 1.05]); an('SB_Gesims', s * 1.3, 0.62, 0.14, 0, [1.3, 1, 1.2]); }
    an('HB_Kranz', 0, BUEHNE.h - 0.42, 0.16, 0, [(BUEHNE.b + 0.5) / 3.4, 0.72, 0.8]);
    for (const x of [-2.3, -0.77, 0.77, 2.3]) b.moebel('SM_Absperrung', ...im(n, x, 0.95)); for (const x of [-1.535, 0, 1.535]) { const [px, pz] = im(n, x, 0.95); b.moebel('SM_Kordel', px, pz, n.ry, { y: 0.9, s: [1.24, 1, 1] }); }
    const L = SCHAU[n.lvl - 1]; b.lampe(V(0, 4.4, -0.9).applyMatrix4(W), 6.5, { c: L.licht, r: 0.8, weit: 7, feuer: 0 }); b.lampen.at(-1).buehne = n.lvl; b.lampe(V(-1.6, 3.2, -0.4).applyMatrix4(W), 3.2, { c: L.licht, r: 0.8, weit: 6, feuer: 0 }); b.lampen.at(-1).buehne = n.lvl;
    for (const s of [-1, 1]) { const p = V(s * 1.9, 0.12, 0.40).applyMatrix4(W); b.lampe(p, 0.9, { r: 0.3, weit: 4, feuer: 0.25 }); }
    b.schilder.push({ m: W.clone().multiply(lage(0, BUEHNE.h + 0.16, 0.62)), w: 3.0, h: 0.62, text: L.name, sub: `Ebene ${n.lvl} · ${ENEMIES[Object.keys(L.wesen)[0]]?.name || ''}`, icon: 'museum', farbe: '#ffd070' });
  }
}
const im = (n, x, z) => { const c = Math.cos(n.ry), s = Math.sin(n.ry); return [n.x + c * x + s * z, n.z - s * x + c * z]; };

// ================================================================ Vorhang: zwei Hälften, die Falten werden beim Aufziehen tiefer, der Saum schwingt nach
const VORHANG = (samt, zeit) => new THREE.ShaderMaterial({ name: 'Vorhang', side: THREE.DoubleSide, fog: false, uniforms: { uK: { value: 0 }, uV: { value: 0 }, t: zeit, samt: { value: new THREE.Color(samt) } },
  vertexShader: `uniform float uK, uV, t; attribute float seite; varying vec3 vN, vP; varying vec2 vU;
    void main() { float u = uv.x, v = uv.y; float k = clamp(uK - (1.0 - v) * 0.10 * sin(uK * 3.1416), 0.0, 1.0), k2 = k * k * (3.0 - 2.0 * k), B = ${(BUEHNE.b / 2).toFixed(2)};
      float w = mix(B + 0.36, 0.70, k2), n = 7.0, a = mix(0.055, 0.12, k2) * (0.55 + 0.45 * smoothstep(0.0, 0.25, 1.0 - v)), ph = u * n * 6.2832 + sin(u * 9.0) * 0.5;
      float z = a * sin(ph) + 0.03 * sin(ph * 2.0 + 1.0) * a * 8.0 * 0.3 + (1.0 - v) * (0.018 * sin(t * 0.9 + u * 5.0) + uV * 0.10 * sin(t * 5.0 + u * 4.0));
      float x = seite * (B + 0.32 - u * w), raff = k2 * 0.18 * sin(v * 3.1416) * u; x += seite * raff; vec3 p = vec3(x, 0.012 + v * ${(BUEHNE.h - 0.08).toFixed(2)}, z - 0.22);
      float dz = a * n * 6.2832 * cos(ph) / w; vec3 nn = normalize(vec3(seite * dz, 0.05, 1.0)); vU = uv; vec4 e = modelViewMatrix * vec4(p, 1.0); vP = -e.xyz; vN = normalMatrix * nn; gl_Position = projectionMatrix * e; }`,
  fragmentShader: `uniform vec3 samt; varying vec3 vN, vP; varying vec2 vU;
    void main() { vec3 n = normalize(vN), v = normalize(vP); float nv = abs(dot(n, v)), oben = smoothstep(0.0, 1.0, vU.y); vec3 L = normalize(vec3(0.25, 0.75, 0.6)); float d = 0.25 + 0.55 * max(0.0, dot(gl_FrontFacing ? n : -n, L)) + 0.30 * pow(1.0 - nv, 2.0);
      vec3 c = samt * d * mix(1.25, 0.62, oben) * 1.5; float saum = smoothstep(0.032, 0.030, vU.y) + smoothstep(0.988, 0.990, vU.x), borte = step(0.045, vU.y) * step(vU.y, 0.056) + step(0.082, vU.y) * step(vU.y, 0.088); saum = min(1.0, saum + borte);
      float franse = 0.7 + 0.3 * sin(vU.x * 900.0) * step(vU.y, 0.03); c = mix(c, vec3(0.95, 0.66, 0.24) * (0.25 + d * 0.9) * franse, saum); gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
let TUCH = null; function tuch() {
  if (TUCH) return TUCH; const NX = 84, NY = 12, P = [], U = [], S = [], I = []; for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { P.push(s * i / NX * 2.6, j / NY * 5.2, 0); U.push(i / NX, j / NY); S.push(s); } for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = o + j * (NX + 1) + i; I.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } }
  TUCH = new THREE.BufferGeometry(); TUCH.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); TUCH.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); TUCH.setAttribute('seite', new THREE.Float32BufferAttribute(S, 1)); TUCH.setIndex(I); TUCH.boundingSphere = new THREE.Sphere(V(0, 2.6, 0), 4); return TUCH;
}
// Rundbild (oben im Bild, 180°, tan -0,36 … 1,2) und Bühnenboden (unten im Bild, 5,8 × 4,7 m von oben) als ein Netz
const RUND = 0.6, RB = 2.95, RT = BUEHNE.t - 0.1; let KULISSE = null;
function kulisse() {
  if (KULISSE) return KULISSE; const P = [], U = [], I = [], N = 48, M = 10, auge = 1.5, tu = -0.36, to = 1.2;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = (i / N - 0.5) * PI, x = Math.sin(a) * RB, z = -Math.cos(a) * RT, d = Math.hypot(x, z), y = j / M * (BUEHNE.h + 0.3), tan = (y - auge) / d; P.push(x, y, z); U.push(i / N, 1 - RUND + RUND * klemm((tan - tu) / (to - tu), 0.004, 0.996)); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; I.push(a, a + M + 1, a + 1, a + M + 1, a + M + 2, a + 1); }
  const o = P.length / 3; P.push(0, 0.001, 0); U.push(0.25, 0.004); for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * PI, x = Math.sin(a) * RB, z = -Math.cos(a) * RT; P.push(x, 0.001, z); U.push((x / 5.9 + 0.5) * 0.5, 0.004 + (-z / 4.7) * (1 - RUND - 0.012)); if (i < N) I.push(o, o + 2 + i, o + 1 + i); }
  KULISSE = new THREE.BufferGeometry(); KULISSE.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); KULISSE.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); KULISSE.setIndex(I); return KULISSE;
}
// Dunkler Raum hinter dem geschlossenen Vorhang: sonst blickt man am Saum und seitlich ins Freie
let ZU = null; const nische = () => ZU ||= new THREE.BoxGeometry(2 * RB, BUEHNE.h + 0.02, 0.8).translate(0, BUEHNE.h / 2 + 0.012, -0.4);
let DECKEL = null; const deckel = () => DECKEL ||= new THREE.PlaneGeometry(BUEHNE.b + 0.8, BUEHNE.t).rotateX(PI / 2).translate(0, BUEHNE.h + 0.02, -BUEHNE.t / 2);

// ================================================================ Betrieb
const PFAD = (leicht) => (d) => d.startsWith('creatures/') ? `assets/${d}${leicht ? 'Quest' : ''}.glb` : `assets/${d}${leicht ? '_mobil' : ''}.glb`;
// siege(key): so oft besiegt (Spielstand); ton: Klang
export function macheMuseum(b, { leicht = false, siege = () => 0, ton = () => {} } = {}) {
  const zeit = { value: 0 }, pfad = PFAD(leicht), M4 = new THREE.Matrix4(), S0 = [], tmp = V(), tmp2 = V(); let warte = Promise.resolve(), leer = 0, takt = 0;
  for (const n of BUEHNEN) {
    const g = new THREE.Group(); g.applyMatrix4(b.M(n.x, 0, n.z, n.ry)); b.g.add(g); const D = SCHAU[n.lvl - 1], stoff = VORHANG(D.samt, zeit), v = new THREE.Mesh(tuch(), stoff); g.add(v); const innen = new THREE.Group(); innen.visible = false; g.add(innen); g.updateMatrixWorld(true);
    const dunkel = new THREE.Mesh(deckel(), new THREE.MeshBasicMaterial({ color: 0x0c0a12, side: THREE.DoubleSide })); innen.add(dunkel);
    const zu = new THREE.Mesh(nische(), new THREE.MeshBasicMaterial({ color: 0x0c0a12, side: THREE.BackSide, fog: false })); g.add(zu);
    S0.push({ n, D, g, v, innen, zu, k: 0, ziel: 0, stand: 'leer', figuren: [], bild: null, wechsel: 0, mitte: b.P(...(([x, z]) => [x, 0, z])(im(n, 0, 1.2))) });
  }
  // Laden: Rundbild, dann eine Figur nach der anderen, damit nichts ruckelt. Bricht ab, sobald das Schloss verlassen wird (M.ruht): in den Ebenen darf nichts mehr nachladen
  const lade = async (s) => {
    s.stand = 'lädt'; const t = await new THREE.TextureLoader().loadAsync(`assets/schloss/buehne_${s.n.lvl}${leicht ? '_mobil' : ''}.webp`).catch(e => { console.warn('Rundbild fehlt', s.n.lvl); return null; }); if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; s.bild = new THREE.Mesh(kulisse(), new THREE.MeshBasicMaterial({ map: t, fog: false, side: THREE.DoubleSide })); s.innen.add(s.bild); }
    const eigene = {}; for (const [k, [datei]] of Object.entries(s.D.wesen)) { if (M.ruht) break; const key = 'mus_' + k; if (!creatures[key]) await loadCreature(key, pfad(datei)).catch(e => console.warn('Figur fehlt', k, e.message)); if (creatures[key] && (k === 'azgor' || k === 'phoenix')) creatures[key].stoff = drachenhaut(k, leicht); if (creatures[key]) eigene[key] = datei.split('/').pop() + (datei.startsWith('creatures/') && leicht ? 'Quest' : ''); await new Promise(r => setTimeout(r, 12)); }
    if (M.ruht) { for (const k in s.D.wesen) delete creatures['mus_' + k]; s.stand = 'da'; frei(s); return; }
    if (leicht || s.D.fern) await figurStufen(`assets/${s.D.fern[0]}${leicht ? '_mobil' : ''}_fern.bin`, eigene, leicht ? s.D.fern[1] : 11).catch(() => {}); if (leicht && s.n.lvl === 5) await figurStufen('assets/creatures/azgoroth_mobil_fern.bin', eigene, 7).catch(() => {});
    for (const [k, [, x, z, ry, H, y, zeigt]] of Object.entries(s.D.wesen)) { if (!creatures['mus_' + k]) continue; const c = spawnCreature('mus_' + k), h = c.box.max.y - c.box.min.y, f = H / h; c.root.scale.setScalar(f); c.root.position.set(x, y, z); c.root.rotation.y = ry; s.innen.add(c.root); const d = ENEMIES[k], w = { k, c, def: d, x, y, z, ry, H, zeigt: zeigt.filter(a => c.actions[a]), cur: null, naechste: 3 + Math.random() * 9, name: d?.name || k, art: ART(d, k), p: V(x, y + H * 0.5, z).applyMatrix4(s.g.matrixWorld), radius: Math.max(0.28, H * 0.42) }; spiele(w, 'Idle'); w.c.mixer.update(Math.random() * 3); s.figuren.push(w); }
    if (s.n.lvl === 5) gestalt(s, 'azgor');
    const ren = M.renderer; if (!M.ruht && ren && M.scene && M.kamera) { const sicht = s.innen.visible; s.innen.visible = true; await ren.compileAsync(s.innen, M.kamera, M.scene).catch(() => {}); s.innen.visible = sicht; s.innen.traverse(o => { if (o.isMesh) for (const k of ['map', 'normalMap', 'emissiveMap']) if (o.material[k]) s.hoch.push(o.material[k]); }); }
    s.stand = 'da'; if (M.ruht) frei(s);
  };
  const frei = (s) => { if (s.stand !== 'da') return; for (const w of s.figuren) { w.c.root.traverse(o => { if (o.isMesh) { for (const k of ['map', 'normalMap', 'emissiveMap']) o.material[k]?.dispose(); o.material.dispose(); o.geometry.dispose(); o.skeleton?.dispose(); } }); w.c.mixer.stopAllAction(); s.innen.remove(w.c.root); delete creatures['mus_' + w.k]; } if (s.bild) { s.bild.material.map.dispose(); s.bild.material.dispose(); s.innen.remove(s.bild); s.bild = null; } s.figuren = []; s.hoch = []; s.stand = 'leer'; s.k = 0; s.innen.visible = false; };
  for (const s of S0) s.hoch = [];
  const spiele = (w, name, einmal = false) => { const a = w.c.actions[name]; if (!a) return; a.reset(); a.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = true; if (w.cur && w.cur !== a) a.crossFadeFrom(w.cur, 0.25, false); a.play(); w.cur = a; w.ende = einmal ? a.getClip().duration - 0.25 : 0; };
  // Endboss der Ebene 5: Drache und Phönix teilen sich den Platz und wechseln
  const gestalt = (s, k) => { for (const w of s.figuren) if (w.k === 'azgor' || w.k === 'phoenix') { w.weg = w.k !== k; w.c.root.visible = !w.weg; if (!w.weg) { spiele(w, 'Idle'); } } s.wechsel = 26; };
  // Namenstafel, die über der gezeigten Kreatur schwebt
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 256; const tafelbild = new THREE.CanvasTexture(cv); tafelbild.colorSpace = THREE.SRGBColorSpace; const tafel = new THREE.Sprite(new THREE.SpriteMaterial({ map: tafelbild, transparent: true, depthTest: false, fog: false, opacity: 0 })); tafel.scale.set(1.25, 0.5, 1); tafel.renderOrder = 20; tafel.visible = false; b.g.add(tafel); let gezeigt = null, zeigT = 0;
  const maleTafel = (w) => {
    const g = cv.getContext('2d'); g.clearRect(0, 0, 640, 256); const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(38,24,46,0.94)'); v.addColorStop(1, 'rgba(16,10,24,0.94)'); g.fillStyle = v; g.beginPath(); g.roundRect(6, 6, 628, 244, 26); g.fill(); g.strokeStyle = '#e0b054'; g.lineWidth = 5; g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.roundRect(18, 18, 604, 220, 18); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; let q = 50; const F = (n) => `600 ${n}px "Cinzel", Palatino, Georgia, serif`; g.font = F(q); const b2 = g.measureText(w.name).width; if (b2 > 570) g.font = F(q *= 570 / b2); g.fillStyle = '#ffe2a0'; g.fillText(w.name, 320, 66); g.font = 'italic 29px Georgia, serif'; g.fillStyle = '#cdb6e2'; g.fillText(w.art, 320, 114);
    const n = siege(w.k), hp = w.def?.hp; g.font = '600 32px Georgia, serif'; g.fillStyle = '#ff9a8a'; if (hp) g.fillText('♥ ' + hp.toLocaleString('de-DE') + ' Leben', 180, 168); g.fillStyle = n ? '#a8f0a0' : '#a8a0b4'; g.fillText(w.def?.ai === 'critter' ? 'friedlich' : n ? '⚔ ' + n.toLocaleString('de-DE') + '× besiegt' : 'noch nie besiegt', hp ? 460 : 320, 168); g.font = 'italic 24px Georgia, serif'; g.fillStyle = '#e8c890'; g.fillText('Abzug: vorführen lassen', 320, 214); tafelbild.needsUpdate = true;
  };
  const strahl = new THREE.Ray(), kugel = new THREE.Sphere();
  const M = {
    renderer: null, scene: null, kamera: null, buehnen: S0, zeit,
    offen: () => S0.filter(s => s.ziel).map(s => s.n.lvl),
    // Worauf zeigt der Stab? Nur Kreaturen auf offenen Bühnen
    treffer(o, d, weit = 9) { strahl.origin.copy(o); strahl.direction.copy(d); let best = null, bd = weit; for (const s of S0) { if (s.k < 0.6) continue; for (const w of s.figuren) { if (w.weg) continue; kugel.center.copy(w.p); kugel.radius = w.radius; const h = strahl.intersectSphere(kugel, tmp); if (!h) continue; const e = h.distanceTo(o); if (e < bd) { bd = e; best = { w, s, punkt: h.clone(), weit: e }; } } } return best; },
    zeige(t) { if (!t) return; zeigT = 0.35; if (gezeigt !== t.w) { gezeigt = t.w; maleTafel(t.w); } },
    vorfuehren(t) { const { w, s } = t; if (!w.zeigt.length) { ton('click'); return; } if ((w.k === 'azgor' || w.k === 'phoenix') && w.dran >= 1) { gestalt(s, w.k === 'azgor' ? 'phoenix' : 'azgor'); w.dran = 0; M.blitz = s; ton('explode'); return; } w.dran = (w.dran || 0) + 1; const c = w.zeigt[(w.reihe = (w.reihe ?? -1) + 1) % w.zeigt.length]; spiele(w, c, true); ton(w.def?.boss ? 'slamWarn' : w.def?.ai === 'critter' ? 'blatt' : 'ambush'); },
    raeume() { M.ruht = true; for (const s of S0) frei(s); },
    update(dt, t, cam, S, fx) {
      M.ruht = false;
      const hier = S.has('museum'); leer = hier ? 0 : leer + dt; if (!hier) { if (leer > 20) for (const s of S0) frei(s); return; } zeit.value = t; takt++;
      const nah = S0.map(s => [Math.hypot(cam.x - s.mitte.x, cam.z - s.mitte.z), s]).sort((a, q) => a[0] - q[0]);
      nah.forEach(([d, s], i) => {
        if (s.stand === 'leer' && (d < 9 || i === 0 && d < 17) && i < (leicht ? 3 : 5) && !M.beschaeftigt) { M.beschaeftigt = true; s.stand = 'lädt'; warte = lade(s).catch(e => { console.warn('Bühne', e); s.stand = 'leer'; }).finally(() => { M.beschaeftigt = false; }); }
        if (leicht && s.stand === 'da' && i > 2 && d > 11 && s.k === 0) frei(s);
        if (s.hoch.length && M.renderer) M.renderer.initTexture(s.hoch.pop());   // je Bild ein Farbbild auf die Karte, solange der Vorhang noch zu ist
        const war = s.ziel; s.ziel = s.stand === 'da' && !s.hoch.length && i < 2 && d < (war ? 5.4 : 4.3) || (M.alle && s.stand === 'da') ? 1 : 0; if (war !== s.ziel) ton(s.ziel ? 'vorhangAuf' : 'vorhangZu', s);
        const vor = s.k; s.k = klemm(s.k + (s.ziel ? dt / 1.9 : -dt / 1.5)); s.v.material.uniforms.uK.value = s.k; const U = s.v.material.uniforms.uV; U.value += ((s.k !== vor ? 1 : 0) - U.value) * Math.min(1, dt * 2.5); s.innen.visible = s.k > 0; s.zu.visible = !s.innen.visible; if (!s.innen.visible) return;
        if (s.n.lvl === 5 && (s.wechsel -= dt) < 0) { gestalt(s, s.figuren.find(w => w.k === 'azgor')?.weg ? 'azgor' : 'phoenix'); M.blitz = s; }
        s.figuren.forEach((w, j) => { if (w.weg) return; w.dt = (w.dt || 0) + dt; if (leicht && (takt + j) % 2) return; const q = w.dt; w.dt = 0; w.c.mixer.update(q); if (w.ende && w.cur.time >= w.ende) { spiele(w, 'Idle'); w.naechste = 6 + Math.random() * 12; } else if (!w.ende && (w.naechste -= q) < 0 && w.zeigt.length) spiele(w, w.zeigt[Math.floor(Math.random() * w.zeigt.length)], true);
          // Wer nicht gerade vorführt, dreht sich ein wenig zum Besucher
          tmp.copy(cam); s.g.worldToLocal(tmp); const zu = Math.atan2(tmp.x - w.x, tmp.z - w.z), off = klemm(zu - w.ry, -0.6, 0.6); w.c.root.rotation.y += (w.ry + off * 0.7 - w.c.root.rotation.y) * Math.min(1, q * 1.4); });
        if (fx && Math.random() < dt * (leicht ? 5 : 9)) { tmp.set((Math.random() - 0.5) * 5, 0.2 + Math.random() * 3.6, -0.4 - Math.random() * 3.4).applyMatrix4(s.g.matrixWorld); fx.emit(tmp, 1, s.D.staub, { speed: 0.12, life: 2.4, gravity: s.n.lvl === 2 ? 0.25 : s.n.lvl === 5 ? -0.35 : -0.04, jitter: 0.3 }); }
        if (fx && M.blitz === s) { M.blitz = null; for (let i2 = 0; i2 < 5; i2++) { tmp.set(0.3 + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 2.2, -2.6).applyMatrix4(s.g.matrixWorld); fx.emit(tmp, 14, 0xffa030, { speed: 1.4, life: 0.9, gravity: -0.8, jitter: 0.4 }); } }
      });
      zeigT = Math.max(0, zeigT - dt); const o = tafel.material; o.opacity += ((zeigT > 0 ? 1 : 0) - o.opacity) * Math.min(1, dt * 9); tafel.visible = o.opacity > 0.02; if (tafel.visible && gezeigt) { tafel.position.copy(gezeigt.p); tafel.position.y += Math.min(gezeigt.H * 0.5 + 0.34, 1.2); tmp2.copy(cam).sub(tafel.position); const e = tmp2.length(); tafel.position.addScaledVector(tmp2.normalize(), Math.min(1.2, e * 0.25)); tafel.scale.set(0.30 * e, 0.12 * e, 1).clampScalar(0.1, 2.2); }
    },
  };
  return M;
}
