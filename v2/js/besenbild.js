// Flugbesen (assets/besen): je Rang und Skin ein Modell mit Skelett, drei Bewegungen (Idle = schwebt, Ladung = volle Fahrt, Wirken = Schub beim Aufsteigen),
// Federung in Kurven, Funken und einem Schweifband. Stoffe und Bilder sind die der Zauberstäbe, es kommt kein weiteres Bild dazu.
// macheBesen(rang, skin) → { root, bereit, update(dt, t, { v, steig, kurve, auf }), schub(), dispose }   Flug nach −Z, Sitz im Ursprung, 4 Zeichenbefehle je Besen.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ZEIT, ladeStoffe, ladeFunken, rauschen, flaeche, licht, satt, istLeicht, Funkenflug } from './staebe.js';
import { lader } from './lader.js';

const ORT = 'assets/besen/';
export const RAENGE = ['gewoehnlich', 'selten', 'episch', 'legendaer', 'mythisch', 'goettlich'];
// Bänder: Art des Schweifs · Funkentafel: 0 Rauch 1 Funke 2 Stern 3 Schneeflocke 4 Blatt 5 Blüte 6 Flamme 7 Glut 8 Tropfen 9 Blase 10 Feder 11 12 15 Runen 13 Blitz 14 Splitter
const WIND = 0, FEUER = 1, STERNE = 2, BLITZ = 3, REGENBOGEN = 4, RAUCH = 5, WASSER = 6, SEIDE = 7;
// b: [Art, Farben, Breite m, Dauer s, Stränge] · f: Bilder und Farben der Funken, g Steigen (−Fallen), gr Größe m, l Dauer s, n Funken je s in Ruhe und voller Fahrt
const T = (art, bf, breite, bild, f, x = {}) => ({ b: [art, bf, breite, x.d ?? 0.9, x.s ?? 3], bild, f, g: 0, w: 1, gr: 0.030, l: 1.2, n: [4, 40], stoss: 40, ...x });
const S = (name, farbe, thema) => ({ name, farbe, thema });
const BLATT = { g: -0.25, gr: 0.036, l: 1.7, n: [1.2, 18] }, FEIN = { gr: 0.040, l: 1.6, n: [5, 56], d: 1.2 }, GLUT = { g: 0.45, gr: 0.034, l: 0.95, n: [8, 70], d: 0.85 }, RUHIG = { gr: 0.034, l: 1.6, n: [3, 28], d: 1.1 };
const TAFEL = {
  gewoehnlich: [
    S('Reisigbesen', 0xffb050, T(WIND, ['#ffe6b8', '#e8c890', '#b8a070'], 0.16, [4, 0], ['#e8a030', '#ffd890'], BLATT)),
    S('Heubündel', 0xffd860, T(WIND, ['#fff0b0', '#f0d070', '#d0a040'], 0.16, [4, 1], ['#f0d060', '#fff0a0'], { ...BLATT, n: [2, 30] })),
    S('Kürbisnacht', 0xff8a1c, T(RAUCH, ['#ffb040', '#7a3ab0', '#241038'], 0.22, [6, 0], ['#ff8a20', '#b060ff'], { ...GLUT, n: [5, 40] })),
    S('Pilzzweig', 0x7affc0, T(STERNE, ['#ffffff', '#6affc0', '#2a9a70'], 0.18, [0, 9], ['#8affc8', '#ffe0a0'], { ...RUHIG, g: 0.12 })),
    S('Küchenbesen', 0x8ae0ff, T(WASSER, ['#ffffff', '#a0e8ff', '#5ab0e8'], 0.18, [9, 9], ['#c8f4ff', '#ffc8f0'], { g: 0.18, gr: 0.050, l: 2.0, n: [2, 28] })),
    S('Strandgut', 0x5ae0d0, T(WASSER, ['#ffffff', '#5ae0d8', '#2a80b0'], 0.20, [8, 9], ['#a0f0ff', '#e8fff8'], { ...RUHIG, g: -0.3 })),
    S('Bienenkorb', 0xffc020, T(WIND, ['#fff0a0', '#ffc840', '#e89010'], 0.16, [8, 2], ['#ffb818', '#ffe080'], { ...RUHIG, g: -0.35, gr: 0.028 })),
    S('Bambuswind', 0xa0e060, T(WIND, ['#f0ffd0', '#a8e070', '#5aa850'], 0.17, [4, 4], ['#a8d850', '#d8f090'], BLATT)),
    S('Vogelnest', 0x8ac8ff, T(WIND, ['#ffffff', '#c0d8e8', '#90a8b8'], 0.16, [10, 4], ['#e8d8c0', '#a8c860'], { ...BLATT, gr: 0.044 })),
    S('Zuckerstange', 0xff6a90, T(SEIDE, ['#ffffff', '#ff7aa0', '#ffffff'], 0.18, [2, 3], ['#ffd0e0', '#ffffff'], RUHIG)),
    S('Vogelscheuche', 0xe8a850, T(RAUCH, ['#ffd080', '#5a4a38', '#1c1814'], 0.18, [4, 10], ['#c88830', '#2c2830'], { ...BLATT, n: [2, 26] })),
  ],
  selten: [
    S('Silberschweif', 0x6ac8ff, T(WIND, ['#ffffff', '#8ad4ff', '#3a80ff'], 0.20, [10, 2], ['#c8e4ff', '#7ac8ff'], { g: -0.12, gr: 0.034, l: 1.6, n: [2, 24], d: 1.1 })),
    S('Eisvogel', 0x20b8ff, T(WASSER, ['#ffffff', '#30b8f8', '#0a60c0'], 0.20, [10, 8], ['#30b0f0', '#ff9a40'], RUHIG)),
    S('Flusslibelle', 0x40ffb8, T(STERNE, ['#ffffff', '#50ffc0', '#2080c0'], 0.18, [2, 0], ['#80ffd0', '#a0e0ff'], FEIN)),
    S('Wolkenbruch', 0x90b8ff, T(WASSER, ['#ffffff', '#a0c0f0', '#5070b0'], 0.24, [8, 13], ['#a8d0ff', '#fff0a0'], { g: -0.7, w: 0, gr: 0.030, l: 1.2, n: [14, 60] })),
    S('Papierdrache', 0xff6a5a, T(REGENBOGEN, ['#ffffff', '#ffffff', '#ffffff'], 0.16, [14, 2], ['#ff8a70', '#70c8ff'], RUHIG)),
    S('Uhrwerk', 0xffb868, T(RAUCH, ['#ffd8a0', '#c8c0b8', '#706860'], 0.20, [1, 0], ['#ffc070', '#fff0d0'], { g: -0.5, w: 0, gr: 0.030, l: 0.7, n: [6, 50] })),
    S('Harfenklang', 0xffd890, T(SEIDE, ['#ffffff', '#ffd88a', '#a0c8ff'], 0.22, [2, 0], ['#ffe8b0', '#c0d8ff'], FEIN)),
    S('Koi', 0xff7a48, T(WASSER, ['#ffffff', '#ff9a70', '#e8f0ff'], 0.24, [9, 8], ['#d0f0ff', '#ffb090'], { ...RUHIG, g: 0.2 })),
    S('Frostkufe', 0x9ae8ff, T(STERNE, ['#ffffff', '#b0f0ff', '#5aa8f0'], 0.22, [3, 14], ['#e0fbff', '#9ae0ff'], { ...FEIN, g: -0.2 })),
    S('Feuerwerk', 0xff5080, T(FEUER, ['#fff0c0', '#ff6090', '#6040ff'], 0.20, [2, 1], ['#ff6090', '#60e0ff'], { ...GLUT, g: -0.2, n: [6, 110], gr: 0.040 })),
    S('Waldgeist', 0x70f0a0, T(SEIDE, ['#ffffff', '#70f0a8', '#2a8a60'], 0.22, [4, 0], ['#90e870', '#b0ffd0'], { ...RUHIG, g: 0.06 })),
  ],
  episch: [
    S('Amethystkralle', 0xb45cff, T(BLITZ, ['#ffffff', '#c060ff', '#5a10d0'], 0.24, [14, 13], ['#d090ff', '#f0c8ff'], { gr: 0.032, l: 0.9, n: [5, 44] })),
    S('Spinnenkönigin', 0xd040ff, T(SEIDE, ['#ffffff', '#e0d0f0', '#7030a0'], 0.24, [0, 12], ['#d060ff', '#e8e0f0'], RUHIG)),
    S('Quallentraum', 0x60c8ff, T(WASSER, ['#ffffff', '#80b0ff', '#c060ff'], 0.26, [9, 0], ['#a0d8ff', '#ffa0f0'], { ...FEIN, g: 0.12 })),
    S('Sturmrufer', 0x70b8ff, T(BLITZ, ['#ffffff', '#80c8ff', '#2050ff'], 0.28, [13, 1], ['#c0e8ff', '#ffffff'], { gr: 0.040, l: 0.35, n: [8, 70] })),
    S('Giftkessel', 0x90ff30, T(RAUCH, ['#d0ff60', '#70d020', '#183808'], 0.26, [9, 0], ['#a0ff40', '#d0ff90'], { ...FEIN, g: 0.3 })),
    S('Kristallmine', 0x40e8e0, T(STERNE, ['#ffffff', '#50f0e8', '#8050f0'], 0.22, [14, 2], ['#70f0e8', '#d090ff'], FEIN)),
    S('Mondsichel', 0xc0c8ff, T(SEIDE, ['#ffffff', '#c0ccff', '#5058c0'], 0.24, [2, 0], ['#e0e8ff', '#a0a8ff'], FEIN)),
    S('Geisterschiff', 0x60ffd0, T(RAUCH, ['#b0ffe8', '#40c8a0', '#0c2c38'], 0.30, [0, 12], ['#70ffd8', '#c0fff0'], FEIN)),
    S('Rabenschwinge', 0x9060ff, T(RAUCH, ['#a080ff', '#30205a', '#08060e'], 0.28, [10, 10], ['#3a3050', '#6a50b0'], { ...BLATT, gr: 0.048, n: [3, 34] })),
    S('Neonpfeil', 0xff30c0, T(BLITZ, ['#ffffff', '#ff40c8', '#20e0ff'], 0.18, [1, 1], ['#ff50d0', '#40f0ff'], { g: 0, w: 0, gr: 0.032, l: 0.6, n: [8, 90], d: 1.3 })),
    S('Rosenkönigin', 0xff4078, T(SEIDE, ['#ffe0e8', '#ff5080', '#a01848'], 0.24, [5, 5], ['#ff5080', '#ffa0b8'], { ...BLATT, n: [4, 50] })),
  ],
  legendaer: [
    S('Phönixschwinge', 0xff7a18, T(FEUER, ['#fff0a0', '#ff7a14', '#c01c04'], 0.30, [6, 7], ['#ffb040', '#ff5a14'], { g: 0.5, gr: 0.036, l: 0.9, n: [8, 70], d: 0.8 })),
    S('Löwenherz', 0xffb830, T(FEUER, ['#fffad0', '#ffc030', '#c85008'], 0.28, [7, 2], ['#ffc040', '#fff0a0'], GLUT)),
    S('Pharao', 0x30c8ff, T(SEIDE, ['#ffffff', '#ffc840', '#2080e0'], 0.28, [0, 2], ['#ffd870', '#60d0ff'], FEIN)),
    S('Samurai', 0xff4060, T(SEIDE, ['#fff0f0', '#ff4058', '#701020'], 0.26, [5, 5], ['#ffa8c0', '#ff7090'], { ...BLATT, n: [4, 56] })),
    S('Greif', 0xf0c060, T(WIND, ['#ffffff', '#f8e0a0', '#c89840'], 0.30, [10, 2], ['#f0d8a0', '#ffffff'], { ...BLATT, gr: 0.050, n: [3, 36] })),
    S('Einhorn', 0xffa0e8, T(REGENBOGEN, ['#ffffff', '#ffffff', '#ffffff'], 0.30, [2, 2], ['#ffc0f0', '#c0e0ff'], { ...FEIN, n: [8, 80] })),
    S('Wikinger', 0x80c0ff, T(WIND, ['#ffffff', '#a0d0ff', '#4070b0'], 0.32, [3, 12], ['#e0f0ff', '#90c0ff'], RUHIG)),
    S('Rennturbine', 0x40c0ff, T(FEUER, ['#ffffff', '#50c0ff', '#2040ff'], 0.20, [1, 7], ['#a0e0ff', '#ffb050'], { ...GLUT, g: 0, w: 0, l: 0.5, n: [8, 110], d: 0.7 })),
    S('Karussell', 0xffd070, T(REGENBOGEN, ['#ffffff', '#ffffff', '#ffffff'], 0.26, [2, 9], ['#ffe090', '#ff90c0'], { ...FEIN, n: [8, 80] })),
    S('Sonnenkrone', 0xffd020, T(STERNE, ['#ffffff', '#ffd840', '#ff9010'], 0.28, [5, 2], ['#ffd030', '#fff0a0'], { ...BLATT, n: [5, 64] })),
    S('Krake', 0xff6080, T(WASSER, ['#ffffff', '#6080e0', '#301060'], 0.32, [9, 8], ['#a0c0ff', '#ff90a8'], { ...FEIN, g: 0.2 })),
  ],
  mythisch: [
    S('Drachenwyrm', 0xff3a1a, T(FEUER, ['#ffb060', '#e02a10', '#4a0418'], 0.30, [7, 0], ['#ff5a20', '#ff2a10'], { g: 0.4, gr: 0.030, l: 1.1, n: [8, 70], d: 1.0 })),
    S('Seelensense', 0x50ff90, T(RAUCH, ['#c0ffd0', '#30d870', '#04140a'], 0.32, [0, 12], ['#70ffa0', '#d0ffe0'], { ...FEIN, g: 0.2, n: [8, 70] })),
    S('Frostdrache', 0x70e0ff, T(FEUER, ['#ffffff', '#70d8ff', '#1040a0'], 0.32, [3, 14], ['#e0fbff', '#80d8ff'], { ...FEIN, g: -0.1, n: [8, 80] })),
    S('Schwarzes Loch', 0xa050ff, T(RAUCH, ['#ffb060', '#7030d0', '#040208'], 0.36, [2, 1], ['#ffc080', '#b080ff'], { ...FEIN, n: [10, 90] })),
    S('Vulkanherz', 0xff6010, T(FEUER, ['#ffe080', '#ff5008', '#200806'], 0.36, [7, 6], ['#ff8020', '#ff4008'], { ...GLUT, g: -0.6, gr: 0.044, n: [12, 100] })),
    S('Hydra', 0x60ff50, T(RAUCH, ['#d0ff70', '#40a840', '#08200c'], 0.34, [8, 0], ['#90ff50', '#50e080'], { ...FEIN, g: -0.4 })),
    S('Blutmond', 0xff2040, T(SEIDE, ['#ffd0c0', '#ff2038', '#400010'], 0.32, [8, 2], ['#ff3048', '#ffa090'], { ...FEIN, g: -0.3 })),
    S('Zeitenwende', 0x40e0ff, T(SEIDE, ['#ffffff', '#ffc860', '#30c0e0'], 0.30, [15, 11], ['#ffd880', '#60e0ff'], { ...FEIN, gr: 0.052, n: [6, 60] })),
    S('Leerenauge', 0xe040c0, T(BLITZ, ['#ffffff', '#d030b0', '#300848'], 0.30, [12, 0], ['#f060d0', '#a040ff'], { ...FEIN, gr: 0.048 })),
    S('Donnergott', 0xfff080, T(BLITZ, ['#ffffff', '#ffe860', '#60a0ff'], 0.36, [13, 1], ['#fff4a0', '#a0d0ff'], { gr: 0.050, l: 0.35, n: [14, 110] })),
    S('Fenrir', 0x60a0ff, T(RAUCH, ['#e0f0ff', '#5080c0', '#080c18'], 0.34, [3, 0], ['#d0e8ff', '#70a0ff'], { ...FEIN, n: [8, 80] })),
  ],
  goettlich: [
    S('Himmelsthron', 0xffe08a, T(SEIDE, ['#ffffff', '#ffd060', '#8ac8ff'], 0.30, [2, 2], ['#ffe08a', '#c0e4ff'], { gr: 0.044, l: 1.6, n: [8, 80], d: 1.3 })),
    S('Weltenbaum', 0x90ff70, T(STERNE, ['#ffffff', '#90ff78', '#40a0ff'], 0.34, [4, 2], ['#a0f070', '#fff0a0'], { ...BLATT, g: -0.1, n: [10, 90], d: 1.4 })),
    S('Galaxie', 0xa080ff, T(STERNE, ['#ffffff', '#c070ff', '#3060ff'], 0.42, [2, 0], ['#ffffff', '#d090ff'], { ...FEIN, l: 2.0, n: [16, 120], d: 1.6 })),
    S('Seraph', 0xfff0c0, T(SEIDE, ['#ffffff', '#fff0b0', '#ffb860'], 0.36, [10, 2], ['#ffffff', '#ffe0a0'], { ...BLATT, g: -0.08, gr: 0.050, n: [8, 80], d: 1.4 })),
    S('Regenbogenbrücke', 0xff90e0, T(REGENBOGEN, ['#ffffff', '#ffffff', '#ffffff'], 0.42, [2, 14], ['#ffffff', '#ffd0ff'], { ...FEIN, n: [12, 110], d: 1.8 })),
    S('Genesis', 0x60ffe0, T(BLITZ, ['#ffffff', '#60ffe0', '#ffd060'], 0.32, [15, 12], ['#80ffe8', '#ffe090'], { ...FEIN, gr: 0.052, n: [8, 80], d: 1.4 })),
    S('Phönixsonne', 0xffa020, T(FEUER, ['#ffffff', '#ffb030', '#ff3010'], 0.44, [6, 2], ['#ffc040', '#fff0b0'], { ...GLUT, gr: 0.050, n: [16, 120], d: 1.2 })),
    S('Mondgöttin', 0xc8d8ff, T(SEIDE, ['#ffffff', '#c8d8ff', '#9070ff'], 0.36, [2, 5], ['#f0f4ff', '#c0b0ff'], { ...FEIN, l: 2.0, n: [10, 90], d: 1.6 })),
    S('Götterdämmerung', 0xff7040, T(FEUER, ['#ffffff', '#ff8040', '#4030c0'], 0.44, [7, 13], ['#ff9040', '#80b0ff'], { ...GLUT, gr: 0.044, n: [16, 120], d: 1.2 })),
    S('Himmelsdrache', 0x50e0b0, T(WIND, ['#ffffff', '#80f0d0', '#ffd060'], 0.44, [0, 2], ['#e0fff0', '#ffe090'], { ...FEIN, gr: 0.060, l: 2.0, n: [10, 90], d: 1.6 })),
    S('Prisma', 0xffffff, T(REGENBOGEN, ['#ffffff', '#ffffff', '#ffffff'], 0.38, [14, 2], ['#ffffff', '#e0f0ff'], { ...FEIN, n: [12, 110], d: 1.5 })),
  ],
};
export const SKINS = Object.fromEntries(RAENGE.map(r => [r, TAFEL[r].map(({ name, farbe }) => ({ name, farbe }))]));

const modelle = new Map(), P1 = new THREE.Vector3(), V1 = new THREE.Vector3(), N1 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), C1 = new THREE.Color(), kl = THREE.MathUtils.clamp, EINS = new THREE.Matrix4();
const hol = (n) => { if (!modelle.has(n)) modelle.set(n, lader.loadAsync(`${ORT}${n}${istLeicht() ? '_mobil' : ''}.glb`).catch(e => { modelle.delete(n); throw e; })); return modelle.get(n); };
const schluessel = (rang, skin) => `${rang}_${TAFEL[rang]?.[skin] ? skin : 0}`;
export const ladeBesen = (rang, skin = 0) => Promise.all([hol(schluessel(rang, skin)).catch(e => { if (!skin) throw e; return hol(`${rang}_0`); }), ladeStoffe()]);   // vorab laden
const inWelt = (o) => { o.matrixAutoUpdate = false; o.updateMatrixWorld = function () { this.matrixWorld.copy(EINS); }; o.updateWorldMatrix = o.updateMatrixWorld; o.frustumCulled = false; return o; };   // hängt am Besen, liegt aber in Weltkoordinaten

// ================================================================ Schweifband: Verlauf des Besenendes in der Welt, je Strang ein Band, das sich zum Auge dreht
class Band {
  constructor([art, farben, breite, dauer, straenge]) {
    const S_ = this.S = istLeicht() ? Math.min(2, straenge) : straenge, K = this.K = istLeicht() ? 20 : 34, n = S_ * K * 2, g = this.geo = new THREE.BufferGeometry(), ix = []; this.dauer = dauer; this.breite = breite * 0.5; this.lauf = []; this.vor = new THREE.Vector3();
    this.a = {}; for (const [k, z] of [['position', 3], ['weg', 3], ['lage', 3]]) g.setAttribute(k, this.a[k] = new THREE.BufferAttribute(new Float32Array(n * z), z).setUsage(THREE.DynamicDrawUsage));
    for (let s = 0; s < S_; s++) for (let i = 0; i < K - 1; i++) { const a = (s * K + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const c = farben.map(f => new THREE.Color(f)); this.u = { zeit: ZEIT, rausch: { value: rauschen() }, kraft: { value: 0 }, f1: { value: c[0] }, f2: { value: c[1] }, f3: { value: c[2] ?? c[1] }, art: { value: art } };
    const m = new THREE.ShaderMaterial({ name: 'Besenschweif', uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 weg, lage; varying vec3 vL; varying float vN; void main(){ vL = vec3(lage.x, sign(lage.y) * 0.5 + 0.5, lage.z); vN = fract(lage.z * 0.37); vec4 p = viewMatrix * vec4(position, 1.0); vec3 d = mat3(viewMatrix) * weg, q = cross(d, p.xyz); p.xyz += normalize(q + vec3(1e-5, 0.0, 0.0)) * lage.y; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 vL; varying float vN; uniform float zeit, kraft, art; uniform vec3 f1, f2, f3; uniform sampler2D rausch;
      void main(){ float vS = floor(vN * 100.0 + 0.5) * 0.01, l = vL.x, q = vL.y, mi = 1.0 - abs(q * 2.0 - 1.0), t = zeit, aus = smoothstep(0.0, 0.12, l) * (1.0 - l) * (1.0 - l), A = 0.0, H = 0.0, dk = 0.0; vec3 F = mix(f2, f3, smoothstep(0.15, 0.95, l));
        vec4 a = texture2D(rausch, vec2(l * 1.3 - t * 0.9, q * 0.5 + vS)), b = texture2D(rausch, vec2(l * 2.7 - t * 1.7, q * 1.1 - vS)); float n = a.r * 0.6 + b.g * 0.5;
        if (art < 0.5) { for (int i = 0; i < 4; i++) { float k = float(i), z = fract(sin(k * 12.9898 + vS * 78.233 + 1.0) * 43758.5453), w = 0.16 + 0.23 * k + 0.09 * sin(l * (3.0 + 2.0 * z) - t * (2.0 + z) + z * 6.28), e = max(0.0, 1.0 - abs(q - w) * (9.0 + 9.0 * z)), p = 0.35 + 0.65 * smoothstep(0.30, 0.75, texture2D(rausch, vec2(l * 0.7 - t * (0.8 + 0.4 * z), z)).r); A += e * e * p * 0.55; H += pow(e, 6.0) * p * 0.55; } }
        else if (art < 1.5) { float k = smoothstep(l * 0.90 - 0.06, l * 0.90 + 0.26, n * 1.15 - 0.08 + mi * 0.10); A = k * smoothstep(0.0, 0.8, mi) * 0.42; H = A * smoothstep(0.34, 0.0, l) * mi * 0.45; dk = 1.3; F = mix(mix(f1, f2, smoothstep(0.02, 0.22, l + 0.35 * (0.7 - n))), f3, smoothstep(0.30, 0.85, l)) * 0.9; aus = smoothstep(0.0, 0.10, l) * smoothstep(1.0, 0.6, l); }
        else if (art < 2.5) { vec2 z = vec2(l * 26.0 + t * 0.6, q * 5.0 + vS * 9.0), c = floor(z); float r = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), st = pow(max(0.0, 1.0 - length(fract(z) - 0.5) * 2.4), 3.0) * step(0.62, r) * (0.55 + 0.45 * sin(t * 9.0 + r * 40.0)); A = pow(mi, 1.5) * (0.22 + 0.6 * smoothstep(0.45, 0.8, n)) + st * 1.4 * smoothstep(0.0, 0.3, mi); H = st; }
        else if (art < 3.5) { float z = floor(t * 16.0), w = 0.5 + 0.34 * (texture2D(rausch, vec2(l * 2.2 + z * 0.37, vS + z * 0.11)).r - 0.45) * 2.2 * smoothstep(0.0, 0.2, l), w2 = 0.5 - 0.34 * (texture2D(rausch, vec2(l * 3.1 - z * 0.23, vS - z * 0.17)).g - 0.45) * 2.2 * smoothstep(0.0, 0.2, l); float e = pow(max(0.0, 1.0 - abs(q - w) * 7.0), 3.0) + 0.6 * pow(max(0.0, 1.0 - abs(q - w2) * 9.0), 3.0); A = pow(mi, 2.0) * (0.14 + 0.35 * smoothstep(0.45, 0.8, n)) + e * 0.9; H = e * 0.8; }
        else if (art < 4.5) { vec3 h = clamp(abs(fract(q * 0.86 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); F = h * h * (3.0 - 2.0 * h); A = smoothstep(0.0, 0.22, mi) * (0.42 + 0.5 * smoothstep(0.4, 0.8, n)); H = smoothstep(0.62, 0.86, n) * mi * 0.6; }
        else if (art < 5.5) { A = smoothstep(0.25 + l * 0.25, 0.80, n + mi * 0.25) * smoothstep(0.0, 0.7, mi) * 0.55; H = 0.0; dk = 0.85; F = mix(f2, f3, smoothstep(0.0, 0.5, l + 0.3 * (n - 0.5))); aus = smoothstep(0.0, 0.08, l) * smoothstep(1.0, 0.5, l); A += pow(mi, 3.0) * smoothstep(0.35, 0.0, l) * 0.5; }
        else if (art < 6.5) { float w = 0.5 + 0.10 * sin(l * 14.0 - t * 6.0 + vS * 6.28), e = smoothstep(0.42, 0.30, abs(q - w)), r = smoothstep(0.24, 0.36, abs(q - w)) * e; A = e * (0.24 + 0.55 * smoothstep(0.45, 0.75, n)) + r * 0.5; H = r * smoothstep(0.5, 0.8, n) + smoothstep(0.72, 0.9, n) * e; dk = 0.25; }
        else { float w = 0.5 + 0.20 * sin(l * 9.0 - t * 3.2 + vS * 6.28), e = pow(max(0.0, 1.0 - abs(q - w) * 3.2), 1.6), k = pow(max(0.0, 1.0 - abs(q - w) * 16.0), 2.0), p = smoothstep(0.86, 1.0, fract(l * 2.0 - t * 0.9 - vS)); A = e * (0.26 + 0.42 * n) + k * 0.45; H = k * (0.35 + 1.2 * p); dk = 0.35; }
        A *= aus * kraft; H *= aus * kraft; gl_FragColor = vec4(F * A * 1.25 + mix(f1, vec3(1.0), 0.25) * H * 0.9, clamp(A * dk, 0.0, 0.9));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.netz = inWelt(new THREE.Mesh(g, m)); this.netz.renderOrder = 6; this.netz.name = 'besenschweif'; this.netz.visible = false;
  }
  // p: Enden der Stränge (Welt); zurück: Richtung nach hinten; v 0..1; m: Maßstab
  update(dt, p, zurueck, v, m) {
    const L = this.lauf, t = ZEIT.value, K = this.K; let e = L[0]; if (e && e.p[0].distanceToSquared(p[0]) > 16) { L.length = 0; e = null; }
    const weit = this.vor.distanceTo(p[0]); this.vor.copy(p[0]); const eigen = Math.max(0, 2.6 * m * v - weit / Math.max(dt, 1e-3)) * dt; if (eigen > 0) for (const q of L) for (const x of q.p) x.addScaledVector(zurueck, eigen);   // steht der Besen (Auslage), weht das Band trotzdem
    while (L.length && t - L[L.length - 1].t > this.dauer) frei.push(L.pop());
    if (!L.length || t - L[0].t > this.dauer / (K - 2)) { const q = L.length >= K - 1 ? L.pop() : frei.pop() || { p: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }; q.t = t; L.unshift(q); p.forEach((x, i) => q.p[i].copy(x)); }
    this.u.kraft.value += (kl(v * 1.5 - 0.12, 0, 1) - this.u.kraft.value) * (1 - Math.exp(-dt * 6)); const an = this.netz.visible = this.u.kraft.value > 0.01 && L.length > 1; if (!an) return;
    const { position: A, weg: W, lage: G } = this.a, n = L.length;
    for (let s = 0; s < this.S; s++) for (let i = 0; i < K; i++) {
      const q = i === 0 ? p[s] : L[Math.min(i - 1, n - 1)].p[s], h = i <= 1 ? p[s] : L[Math.min(i - 2, n - 1)].p[s], z = L[Math.min(i, n - 1)].p[s]; V1.subVectors(z, h); if (V1.lengthSq() < 1e-8) V1.copy(zurueck);
      const l = i === 0 ? 0 : i > n ? 1 : kl((t - L[i - 1].t) / this.dauer, 0, 1), b = this.breite * m * (0.22 + 0.95 * Math.sin(Math.PI * Math.min(1, l * 0.94 + 0.06))) * (0.6 + 0.4 * v), j = (s * K + i) * 2;
      for (let k = 0; k < 2; k++) { A.setXYZ(j + k, q.x, q.y, q.z); W.setXYZ(j + k, V1.x, V1.y, V1.z); G.setXYZ(j + k, l, k ? b : -b, s); }
    }
    A.needsUpdate = W.needsUpdate = G.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); this.netz.material.dispose(); this.netz.removeFromParent(); }
}
const frei = [];

// Ersatz, falls gar keine Datei da ist: Stiel und Kegel
function notbesen(farbe) { const g = new THREE.Group(), h = new THREE.MeshLambertMaterial({ color: 0x7a5230 }), r = new THREE.MeshLambertMaterial({ color: farbe }), s = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.4, 10), h), k = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62, 14), r); s.rotation.x = k.rotation.x = -Math.PI / 2; s.position.z = -0.24; k.position.z = 0.70; g.add(s, k); return g; }

const STRANG = [[-0.075, 0.03], [0.075, 0.03], [0, -0.055]], federung = (x, z) => { const w = 15 - 10 * z, d = 0.95 - 0.55 * z; return (ziel, dt) => { const n = dt > 0.02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { x.v += ((ziel - x.x) * w * w - 2 * d * w * x.v) * h; x.x += x.v * h; } return x.x; }; };
export class Besen {
  constructor(rang, skin = 0) {
    if (!TAFEL[rang]) rang = 'gewoehnlich'; const e = TAFEL[rang][skin] || TAFEL[rang][0]; this.rang = rang; this.skin = skin; this.thema = e.thema; this.root = new THREE.Group(); this.root.name = `besen_${rang}_${skin}`; this.innen = new THREE.Group(); this.root.add(this.innen);
    this.l = 0; this.stoss = 0; this.welle = 9; this.auf = null; this.k = { x: 0, v: 0 }; this.s = { x: 0, v: 0 }; this.fk = federung(this.k, 0.35); this.fs = federung(this.s, 0.35); this.rest = 0; this.hinten = 1.0; this.ph = Math.random() * 6; const f = () => ({ value: satt(new THREE.Color(), e.farbe) });
    this.u = { zeit: ZEIT, uLade: { value: 0 }, uStoss: { value: 0 }, uMisch: { value: 0 }, uWelle: { value: 9 }, uFarbe: f(), uGrund: f() }; this.enden = STRANG.map(() => new THREE.Vector3());
    this.bereit = this.lade().catch(x => { console.warn('Besen fehlt, es bleibt beim einfachen Modell:', rang, skin, x?.message || x); if (!this.weg) this.innen.add(notbesen(e.farbe)); return false; });
  }
  async lade() {
    const [g, [map, rel]] = await ladeBesen(this.rang, this.skin); if (this.weg) return false; const s = this.modell = SkeletonUtils.clone(g.scene), F = this.f1 = flaeche(map, rel, this.u), L = this.f2 = licht(this.u); this.dreher = []; this.lenker = [];
    s.traverse(o => {
      if (o.isMesh) { const li = /Licht/.test(o.material.name); o.material = li ? L : F; o.frustumCulled = false; if (li) o.renderOrder = 6; }
      const { dreh: d, lenk: l } = o.isBone ? o.userData : {}; if (d) this.dreher.push({ o, ax: new THREE.Vector3(d[0], d[1], d[2]), u: d.slice(3), w: Math.random(), q: o.quaternion.clone() });
      if (l) { const a = { v: 0, x: 0 }, b = { v: 0, x: 0 }, m = (q) => q && { ax: new THREE.Vector3(q[0], q[1], q[2]), g: q[3] * Math.PI / 180 }; this.lenker.push({ o, k: m(l[0]), s: m(l[1]), fk: federung(a, l[2]), fs: federung(b, l[2]), q: o.quaternion.clone() }); }
    });
    this.mixer = new THREE.AnimationMixer(s); this.akt = {}; for (const c of g.animations) { const a = this.akt[c.name] = this.mixer.clipAction(c), w = c.name === 'Wirken'; if (w) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } a.enabled = true; a.setEffectiveWeight(c.name === 'Idle' ? 1 : 0); if (!w) { a.play(); a.time = Math.random() * c.duration; } }
    this.innen.add(s); this.band = new Band(this.thema.b); this.root.add(this.band.netz); const t = await ladeFunken(); if (t && !this.weg) { this.flug = new Funkenflug(t, istLeicht() ? 90 : 200); inWelt(this.flug.netz); this.root.add(this.flug.netz); } return true;
  }
  // v Tempo 0..1 · steig −1..1 (hoch) · kurve −1..1 (rechts) · auf 0..1 (Erscheinen und Aufsteigen; ohne Angabe 1)
  update(dt, t, { v = 0, steig = 0, kurve = 0, auf = 1 } = {}) {
    dt = Math.min(dt, 0.1); ZEIT.value = t; v = kl(v, 0, 1); const u = this.u; this.l += (v - this.l) * (1 - Math.exp(-dt * 4)); this.stoss *= Math.exp(-dt * 3.2); this.welle += dt * 8; if (this.auf !== null && this.auf < 0.6 && auf >= 0.6) this.schub(); this.auf = auf;
    const a = 1 - kl(auf, 0, 1), gr = a > 0 ? Math.max(0.001, 1 - a * a * a + Math.sin(Math.PI * Math.min(1, a * 1.6)) * 0.10 * (1 - a)) : 1, k = this.fk(kl(kurve, -1, 1), dt), st = this.fs(kl(steig, -1, 1), dt), I = this.innen; I.visible = auf > 0.005; I.scale.setScalar(gr);
    I.rotation.set(st * 0.10 + a * a * 0.5, 0, -k * 0.24 + a * a * Math.PI * 3); I.position.set(0, Math.sin(t * 1.9 + this.ph) * 0.012 * (1 - this.l * 0.7) + Math.sin(t * 23 + this.ph) * 0.0016 * this.l - a * a * 0.30, 0);
    u.uLade.value = this.l; u.uStoss.value = Math.min(1.2, this.stoss + a * (1 - a) * 2.4); u.uWelle.value = this.welle; if (!this.mixer) return;
    const A = this.akt, wi = A.Wirken, w = wi?.isRunning() ? 1 - THREE.MathUtils.smoothstep(wi.time / wi.getClip().duration, 0.70, 1) : 0, f = THREE.MathUtils.smoothstep(this.l, 0.04, 0.85); wi?.setEffectiveWeight(w); A.Ladung?.setEffectiveWeight(f * (1 - w)); A.Idle?.setEffectiveWeight((1 - f) * (1 - w));
    for (const d of this.dreher) d.o.quaternion.copy(d.q); for (const d of this.lenker) d.o.quaternion.copy(d.q); this.mixer.update(dt);
    for (const d of this.dreher) { d.q.copy(d.o.quaternion); const [b, c, e, g] = d.u; d.w = (d.w + (b + ((e ?? c ?? b) - b) * f + ((g ?? e ?? b) - b) * this.stoss * 0.6) * dt) % 1; d.o.quaternion.multiply(Q1.setFromAxisAngle(d.ax, d.w * Math.PI * 2)); }
    for (const d of this.lenker) { if (!this.dreher.some(x => x.o === d.o)) d.q.copy(d.o.quaternion); if (d.k) d.o.quaternion.multiply(Q1.setFromAxisAngle(d.k.ax, d.k.g * d.fk(kurve, dt))); if (d.s) d.o.quaternion.multiply(Q1.setFromAxisAngle(d.s.ax, d.s.g * d.fs(steig, dt))); }
    this.schweif(dt, v * (1 - a));
  }
  schweif(dt, v) {
    let da = this.innen.visible; for (let o = this.root; o && da; o = o.parent) da = o.visible; if (!da) { if (this.band) this.band.netz.visible = false; if (this.flug) this.flug.netz.visible = false; return; }
    this.root.updateWorldMatrix(true, false); const W = this.root.matrixWorld, m = Math.cbrt(Math.abs(W.determinant())) || 1; N1.set(0, 0, 1).transformDirection(W); this.enden.forEach((p, i) => p.set(STRANG[i][0] + this.k.x * -0.10, STRANG[i][1] + this.s.x * -0.06, this.hinten - 0.08).applyMatrix4(W)); this.band?.update(dt, this.enden, N1, v, m);
    if (!this.flug) return; const T = this.thema; this.flug.netz.visible = true; this.rest = Math.min(12, this.rest + dt * (T.n[0] + (T.n[1] - T.n[0]) * v) * (istLeicht() ? 0.55 : 1)); while (this.rest >= 1) { this.rest--; this.funke(W, m, v, 1); }
    this.flug.netz.visible = ZEIT.value < this.flug.zuletzt;
  }
  funke(W, m, v, k) {
    const T = this.thema, r = Math.random, w = r() * 6.283, h = 0.45 + r() * 0.55, ra = 0.05 + 0.07 * r(); P1.set(Math.cos(w) * ra, Math.sin(w) * ra, h * this.hinten).applyMatrix4(W); V1.set(Math.cos(w) * 0.25 + (r() - 0.5) * 0.3, Math.sin(w) * 0.25 + (r() - 0.5) * 0.3, 0.15 + v * 1.4 + (k > 1 ? 1.2 * r() : 0)).transformDirection(W).multiplyScalar(m * (0.10 + 0.7 * v * r() + (k > 1 ? 0.8 : 0)));
    const i = r() < 0.62 ? 0 : 1; C1.set(T.f[i % T.f.length]); this.flug.neu(P1, V1, T.gr * m * k * (0.45 + 0.75 * r()) * (T.bild[i % T.bild.length] === 0 ? 0.6 : 1) * (T.w > 0.3 ? 1 : -1), T.l * (0.6 + 0.7 * r()), T.g * m * (0.7 + 0.6 * r()), T.bild[i % T.bild.length], C1);
  }
  // Schub: Ausschlag der Flügel, Lichtwelle und Funkenstoß (läuft beim Aufsteigen von selbst)
  schub() {
    this.stoss = 1; this.welle = -4.6; const a = this.akt?.Wirken; if (a) { a.reset(); a.setEffectiveWeight(1); a.play(); }
    if (this.flug && this.innen.visible) { this.root.updateWorldMatrix(true, false); const W = this.root.matrixWorld, m = Math.cbrt(Math.abs(W.determinant())) || 1; for (let i = 0; i < this.thema.stoss * (istLeicht() ? 0.5 : 1); i++) this.funke(W, m, 0.5, 1.25); }
  }
  dispose() { this.weg = true; this.root.removeFromParent(); this.f1?.dispose(); this.f2?.dispose(); this.mixer?.stopAllAction(); this.modell?.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.flug?.dispose(); this.band?.dispose(); }
}
export function macheBesen(rang = 'gewoehnlich', skin = 0) { const b = new Besen(rang, skin); return { root: b.root, bereit: b.bereit, update: (dt, t, z) => b.update(dt, t, z), schub: () => b.schub(), dispose: () => b.dispose(), besen: b }; }
