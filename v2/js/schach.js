// Zauberschach in der Kaminstube: ein richtiges Schachspiel. Figur anzeigen und Abzug drücken, Zielfeld anzeigen und noch einmal drücken.
// Gegner ist Kasimir, der Schachgeist (vier Stärken, rechnet in einem eigenen Prozess), oder ein Mitspieler am selben Brett. Alle im Schloss sehen dieselbe Partie.
import * as THREE from 'three';
import { lib } from './assets.js';
import { GLOW } from './fx.js';
import { Board } from './board.js';
import { Partie, STAERKEN, feld, linie, reihe, name, suche } from './schachki.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ART = [null, 'Bauer', 'Springer', 'Laeufer', 'Turm', 'Dame', 'Koenig'], DE = ['', '', 'S', 'L', 'T', 'D', 'K'], WEISS = new THREE.Color(0xf4e6c4), SCHWARZ = new THREE.Color(0x4a3a6e);
const S = 0.88 * 0.82 / 8, OBEN = 0.7305, HOCH = 0.055;

// m: Lage des Tischs, tafel: { m, w } Lage der Bedientafel · ton(name) · gewonnen(stärke) · netz: { sende(k, daten) }
export function macheSchach({ g, m, tafel, ton = () => {}, gewonnen = () => {}, netz = null, platz = () => 0 }) {
  const root = new THREE.Group(); root.name = 'schach'; root.applyMatrix4(m); g.add(root); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
  const Z = { v: 0, zuege: [], modus: 'ki', staerke: 1, mensch: 1 }; let P = new Partie(), figuren = [], gewaehlt = -1, ziele = [], ueber = -1, denkt = 0, ende = '', meldung = 'Du spielst Weiß. Zeig auf eine Figur und drück den Abzug.', letzter = null, frage = 0, jubel = 0;
  // Figuren: je Art ein Netz mit Farben je Exemplar
  const netze = {}; for (let a = 1; a <= 6; a++) { const e = lib['SM_F_' + ART[a] + '_T']; if (!e) continue; const L = e.parts.map(p => { const mat = p.mat.clone(); mat.emissiveMap = null; mat.emissive?.setScalar(0); const im = new THREE.InstancedMesh(p.geo, mat, 20); im.setColorAt(0, WEISS); im.count = 0; im.frustumCulled = false; im.raycast = () => {}; root.add(im); return im; }); netze[a] = L; }
  // Markierungen: gewähltes Feld, erlaubte Ziele, Feld unter dem Zeiger, letzter Zug
  const markGeo = new THREE.PlaneGeometry(S * 0.94, S * 0.94).rotateX(-Math.PI / 2), mark = new THREE.InstancedMesh(markGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 art; varying vec4 vA; varying vec2 vU; void main(){ vA = art; vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float t; varying vec4 vA; varying vec2 vU; void main(){ float r = length(vU), k = max(abs(vU.x), abs(vU.y)); float a = vA.w < 0.5 ? smoothstep(0.30, 0.22, r) * 0.9 + smoothstep(0.55, 0.2, r) * 0.3 : vA.w < 1.5 ? smoothstep(0.10, 0.0, abs(r - 0.82)) : smoothstep(0.78, 0.98, k) * 0.9 + 0.12; gl_FragColor = vec4(vA.rgb * a * (0.75 + 0.25 * sin(t * 4.0)), 1.0); }' }), 40), markArt = new THREE.InstancedBufferAttribute(new Float32Array(160), 4);
  markGeo.setAttribute('art', markArt); mark.count = 0; mark.frustumCulled = false; mark.position.y = OBEN + 0.003; mark.renderOrder = 3; mark.raycast = () => {}; root.add(mark);
  const geist = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x7fc8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); geist.scale.setScalar(0.34); geist.position.set(0, 1.15, -0.95); root.add(geist);
  const dreh = () => Z.modus === 'ki' && Z.mensch < 0 ? -1 : 1, ort = (f, o = V()) => { const d = dreh(); return o.set((linie(f) - 3.5) * S * d, OBEN, (3.5 - reihe(f)) * S * d); };
  const aufbauen = () => { figuren = []; const tot = { 1: [], [-1]: [] }; for (let f = 0; f < 120; f++) if (!(f & 0x88) && P.b[f]) figuren.push({ a: Math.abs(P.b[f]), s: Math.sign(P.b[f]), f, p: ort(f), hub: 0, tot: false });
    const zahl = [0, 8, 2, 2, 2, 1, 1]; for (const s of [1, -1]) for (let a = 5; a >= 1; a--) for (let i = figuren.filter(q => q.a === a && q.s === s).length; i < zahl[a]; i++) tot[s].push({ a, s, f: -1, tot: true, hub: 0 }); for (const s of [1, -1]) tot[s].forEach((q, i) => { q.p = abseits(s, i); figuren.push(q); }); male(); };
  const abseits = (s, i) => V((s * dreh() > 0 ? 1 : -1) * (0.485 + (i % 2) * 0.0) , OBEN - 0.002, (i - 7) * 0.052).multiply(V(1, 1, s * dreh() > 0 ? 1 : -1)), MA = new THREE.Matrix4(), Q = new THREE.Quaternion(), QS = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI), E = V(1, 1, 1), T = V();
  function male() {
    const n = [0, 0, 0, 0, 0, 0, 0]; for (const q of figuren) { const L = netze[q.a]; if (!L) continue; T.copy(q.p); T.y += q.hub; E.setScalar(q.tot ? 0.62 : 1); MA.compose(T, q.s * dreh() < 0 ? Q.identity() : QS, E); for (const im of L) { im.setMatrixAt(n[q.a], MA); im.setColorAt(n[q.a], q.s > 0 ? WEISS : SCHWARZ); } n[q.a]++; }
    for (let a = 1; a <= 6; a++) for (const im of netze[a] || []) { im.count = n[a]; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  }
  const marken = () => { let n = 0; const an = (f, r, gr, b, art) => { ort(f, T); MA.makeTranslation(T.x, 0, T.z); mark.setMatrixAt(n, MA); markArt.setXYZW(n++, r, gr, b, art); }; if (letzter) { an(letzter & 127, 0.35, 0.30, 0.12, 2); an(letzter >> 7 & 127, 0.45, 0.38, 0.14, 2); } if (gewaehlt >= 0) an(gewaehlt, 0.3, 1.0, 0.75, 2); for (const z of ziele) { const f = z >> 7 & 127; if (P.b[f] || (z >> 17) === 1) an(f, 1.0, 0.35, 0.25, 1); else an(f, 0.35, 1.0, 0.7, 0); }
    if (ueber >= 0 && !ende && dran()) an(ueber, 0.5, 0.75, 1.0, 1); if (!ende && P.schach()) an(P.koenig(P.zug), 1.0, 0.15, 0.1, 2); mark.count = n; mark.visible = n > 0; mark.instanceMatrix.needsUpdate = true; markArt.needsUpdate = true; };
  const dran = () => !ende && !denkt && (Z.modus !== 'ki' || P.zug === Z.mensch);
  // Zug ausführen: Figuren bewegen, schlagen, melden
  function spiele(z, eigen = true) {
    const v = z & 127, n = z >> 7 & 127, art = z >> 17, s = P.zug, wer = P.b[v], schlag = art === 1 ? n - 16 * s : n, opfer = figuren.find(q => q.f === schlag && q.s === -s && !q.tot); if (opfer) { const i = figuren.filter(q => q.tot && q.s === -s).length; opfer.tot = true; opfer.f = -1; opfer.weg = { von: opfer.p.clone(), zu: abseits(-s, i), k: -0.35 }; }
    const q = figuren.find(x => x.f === v && !x.tot); if (q) { q.f = n; q.weg = { von: q.p.clone(), zu: ort(n), k: 0 }; if (z >> 14 & 7) q.wird = z >> 14 & 7; } if (art === 2) { const gr = n & 112, [tv, tn] = (n & 7) === 6 ? [gr + 7, gr + 5] : [gr, gr + 3], t = figuren.find(x => x.f === tv); if (t) { t.f = tn; t.weg = { von: t.p.clone(), zu: ort(tn), k: -0.25 }; } }
    P.ziehe(z); Z.zuege.push(z); letzter = z; gewaehlt = -1; ziele = []; ton(opfer ? 'schachschlag' : 'schachzug'); ende = P.ende(); const sch = P.schach(), text = (art === 2 ? ((n & 7) === 6 ? '0-0' : '0-0-0') : DE[Math.abs(wer)] + name(v) + (opfer ? '×' : '–') + name(n)) + (z >> 14 ? '' : '') + (ende === 'matt' ? '#' : sch ? '+' : '');
    if (ende === 'matt') { const sieger = -P.zug; meldung = Z.modus === 'ki' ? sieger === Z.mensch ? 'Schachmatt! Du hast Kasimir besiegt.' : 'Schachmatt. Kasimir kichert leise.' : `Schachmatt! ${sieger > 0 ? 'Weiß' : 'Schwarz'} gewinnt.`; jubel = 3; if (Z.modus === 'ki' && sieger === Z.mensch) { ton('levelUp'); if (eigen) gewonnen(Z.staerke); } else ton(Z.modus === 'ki' ? 'down' : 'levelUp'); }
    else if (ende) { meldung = ende === 'patt' ? 'Patt – unentschieden.' : `Unentschieden: ${P.grund}.`; ton('rune'); } else meldung = `${text}${sch ? ' · Schach!' : ''} · ${P.zug > 0 ? 'Weiß' : 'Schwarz'} ist am Zug`; if (sch && !ende) ton('schach'); marken(); brett.invalidate();
  }
  // Kasimir denkt: eigener Prozess, sonst eine kurze Suche gleich hier
  let arbeiter = null; const antwort = (r) => { if (r.id !== frage || !denkt) return; const warte = Math.max(0, 700 - (performance.now() - denkt)); setTimeout(() => { if (r.id !== frage || !denkt) return; denkt = 0; if (r.zug) { spiele(r.zug); teile(); } }, warte); };
  const denke = () => { if (Z.modus !== 'ki' || ende || P.zug === Z.mensch) return; denkt = performance.now(); frage++; brett.invalidate(); const auf = { id: frage, zuege: Z.zuege.slice(), staerke: Z.staerke }, hier = () => { const K = new Partie(); for (const z of auf.zuege) K.ziehe(z); antwort({ id: auf.id, ...suche(K, { ...STAERKEN[auf.staerke], tiefe: Math.min(3, STAERKEN[auf.staerke].tiefe), zeit: 60 }) }); };
    try { if (!arbeiter) { arbeiter = new Worker(new URL('./schachki.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' }); arbeiter.onmessage = (e) => antwort(e.data); arbeiter.onerror = () => { arbeiter = { postMessage: null }; if (denkt) hier(); }; } if (arbeiter.postMessage) arbeiter.postMessage(auf); else setTimeout(hier, 50); } catch { arbeiter = { postMessage: null }; setTimeout(hier, 50); } };
  const teile = () => { Z.v++; netz?.sende('schach', { ...Z, zuege: Z.zuege.slice() }); };
  const neu = (o = {}) => { Object.assign(Z, o); Z.zuege = []; P = new Partie(); frage++; denkt = 0; ende = ''; gewaehlt = -1; ziele = []; letzter = null; jubel = 0; meldung = Z.modus === 'ki' ? Z.mensch > 0 ? 'Du spielst Weiß und beginnst.' : 'Du spielst Schwarz. Kasimir beginnt.' : 'Zwei Spieler: Weiß beginnt.'; aufbauen(); marken(); brett.invalidate(); };
  const beginne = (o) => { neu(o); ton('blatt'); teile(); denke(); };
  // ---- Bedientafel
  const brett = new Board(tafel.w, 768, 640); brett.mesh.applyMatrix4(tafel.m); g.add(brett.mesh);
  brett.set((ui) => { const { W } = ui; ui.frame('Zauberschach', Z.modus === 'ki' ? `gegen Kasimir (${STAERKEN[Z.staerke].name})` : 'zwei Spieler'); ui.wrap(denkt ? 'Kasimir denkt nach …' : meldung, W / 2, 128, W - 90, { size: 26, align: 'center', color: ende ? '#ffe2a0' : '#e4edf5', maxLines: 2 });
    ui.text('Gegner', 40, 206, { size: 22, color: '#9a8eaa', bold: true }); STAERKEN.forEach((s, i) => ui.button(36 + i * 176, 226, 168, 62, s.name, () => beginne({ modus: 'ki', staerke: i }), { sel: Z.modus === 'ki' && Z.staerke === i, size: 23 }));
    ui.button(36, 300, 344, 62, 'Gegen einen Mitspieler', () => beginne({ modus: 'zwei' }), { sel: Z.modus === 'zwei', size: 23 }); ui.button(388, 300, 344, 62, Z.mensch > 0 ? 'Farbe: Weiß' : 'Farbe: Schwarz', () => beginne({ mensch: -Z.mensch }), { size: 23, off: Z.modus !== 'ki' });
    ui.button(36, 384, 344, 74, 'Neues Spiel', () => beginne({}), { size: 27, color: '#9aff9a' }); ui.button(388, 384, 344, 74, 'Zug zurück', () => { const n = Z.modus === 'ki' ? P.zug === Z.mensch || ende ? 2 : 1 : 1; frage++; denkt = 0; const L = Z.zuege.slice(0, Math.max(0, Z.zuege.length - n)); setze(L); ton('blatt'); teile(); denke(); }, { size: 27, off: !Z.zuege.length });
    const L = []; for (let i = 0; i < Z.zuege.length; i += 2) L.push(`${i / 2 + 1}. ${kurz(i)} ${Z.zuege[i + 1] != null ? kurz(i + 1) : ''}`); ui.text(L.slice(-4).join('   ') || 'Noch kein Zug gespielt', W / 2, 500, { size: 22, align: 'center', color: '#b8acc8', maxW: W - 70 });
    ui.wrap('Zeig auf eine deiner Figuren und drück den Abzug. Leuchtende Punkte sind erlaubte Felder, rote Ringe ein Schlagzug.', W / 2, 548, W - 90, { size: 20, align: 'center', color: '#8a809a', maxLines: 2 }); });
  const kurz = (i) => { const z = Z.zuege[i]; return z == null ? '' : (z >> 17) === 2 ? ((z >> 7 & 7) === 6 ? '0-0' : '0-0-0') : name(z & 127) + name(z >> 7 & 127); };
  const setze = (L) => { P = new Partie(); for (const z of L) P.ziehe(z); Z.zuege = L; ende = P.ende(); letzter = L.at(-1) ?? null; gewaehlt = -1; ziele = []; meldung = ende ? 'Die Partie ist zu Ende.' : `${P.zug > 0 ? 'Weiß' : 'Schwarz'} ist am Zug`; aufbauen(); marken(); brett.invalidate(); };
  aufbauen(); marken(); const O = V(), D = V(), H = V();
  return {
    root, tafel: brett, Z, get partie() { return P; }, get ende() { return ende; }, get denkt() { return !!denkt; }, neu: beginne, spiele: (z) => { spiele(z); teile(); denke(); },
    // Strahl auf das Brett: Weltpunkt oder null; ueber = Feld
    zeige(o, d) { O.copy(o).applyMatrix4(inv); D.copy(d).transformDirection(inv); let t = (OBEN + HOCH * 0.6 - O.y) / D.y; let f = -1; if (t > 0 && t < 4.5) { H.copy(O).addScaledVector(D, t); if (Math.abs(H.x) < 4.6 * S && Math.abs(H.z) < 4.6 * S) { const k = dreh(), l = Math.min(7, Math.max(0, Math.floor(H.x * k / S + 4))), r = Math.min(7, Math.max(0, Math.floor(4 - H.z * k / S))); f = feld(l, r); } } if (f !== ueber) { ueber = f; marken(); } return f < 0 ? null : H.clone().applyMatrix4(root.matrixWorld); },
    drueck() {
      if (ueber < 0) return false; if (ende) { meldung = 'Die Partie ist zu Ende. „Neues Spiel“ beginnt eine neue.'; brett.invalidate(); return true; } if (!dran()) { ton('locked'); return true; }
      const z = ziele.find(q => (q >> 7 & 127) === ueber); if (z) { spiele(z); teile(); denke(); return true; }
      if (P.b[ueber] * P.zug > 0 && ueber !== gewaehlt) { gewaehlt = ueber; ziele = P.erlaubt().filter(q => (q & 127) === ueber && (!(q >> 14 & 7) || (q >> 14 & 7) === 5)); ton(ziele.length ? 'draw' : 'locked'); } else { gewaehlt = -1; ziele = []; } marken(); return true;
    },
    // Stand eines Mitspielers übernehmen (der neuere gilt)
    empfange(s) { if (!s || !Array.isArray(s.zuege) || !(s.v > Z.v) || s.zuege.length > 600) return; const alt = Z.zuege, weiter = s.modus === Z.modus && s.mensch === Z.mensch && s.zuege.length === alt.length + 1 && alt.every((q, i) => q === s.zuege[i]); frage++; denkt = 0; if (weiter && P.erlaubt().includes(s.zuege.at(-1))) spiele(s.zuege.at(-1), false); else { const K = new Partie(); for (const q of s.zuege) { if (!K.erlaubt().includes(q)) return; K.ziehe(q); } Object.assign(Z, { modus: s.modus === 'zwei' ? 'zwei' : 'ki', staerke: Math.max(0, Math.min(3, s.staerke | 0)), mensch: s.mensch < 0 ? -1 : 1 }); setze(s.zuege.slice()); } Object.assign(Z, { v: s.v, modus: s.modus === 'zwei' ? 'zwei' : 'ki', staerke: Math.max(0, Math.min(3, s.staerke | 0)), mensch: s.mensch < 0 ? -1 : 1 }); brett.invalidate(); },
    get stand() { return { ...Z, zuege: Z.zuege.slice() }; },
    update(dt, t, nah) {
      root.visible = brett.mesh.visible = nah; if (!nah) return; mark.material.uniforms.t.value = t; let neuMalen = false;
      for (const q of figuren) { const heb = q.f === gewaehlt && q.f >= 0 ? HOCH * 0.8 + Math.sin(t * 3) * 0.005 : 0; if (q.weg) { const w = q.weg; w.k += dt * 2.4; const k = Math.max(0, Math.min(1, w.k)), s = k * k * (3 - 2 * k); q.p.copy(w.von).lerp(w.zu, s); q.hub = Math.sin(k * Math.PI) * (q.tot ? 0.16 : 0.075); if (w.k >= 1) { q.weg = null; q.hub = 0; q.p.copy(w.zu); if (q.wird) { q.a = q.wird; q.wird = 0; ton('rune'); } } neuMalen = true; } else if (Math.abs(q.hub - heb) > 1e-4) { q.hub += (heb - q.hub) * Math.min(1, dt * 14); neuMalen = true; } }
      if (neuMalen) male(); const ki = Z.modus === 'ki', w = figuren.find(q => q.weg && !q.tot && q.s === -Z.mensch); geist.material.opacity += ((ki ? denkt ? 0.75 : 0.42 : 0) - geist.material.opacity) * Math.min(1, dt * 4); if (w && ki) T.copy(w.p).setY(OBEN + 0.2); else T.set(Math.sin(t * 0.9) * 0.06, 1.16 + Math.sin(t * 1.7) * 0.03, -0.98); geist.position.lerp(T, Math.min(1, dt * 7)); geist.scale.setScalar(0.32 + (denkt ? Math.sin(t * 9) * 0.05 : 0)); brett.update();
    },
    dispose() { arbeiter?.terminate?.(); },
  };
}
