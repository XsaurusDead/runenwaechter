// Besensaal im Schloss: sechs schwebende Besen an den Seiten (noch nicht gefundene nur als dunkler Umriss), in der Mitte fliegt der eigene Magier den gewählten Besen vor,
// dazu die Tafel mit allen Skins (hubui.js bindet besenTafel ein). Freigeschaltet wird ein Besen, indem man ihn in einer Truhe findet.
import * as THREE from 'three';
import { macheBesen } from './besenbild.js';
import { MageFigure } from './mages.js';
import { GLOW } from './fx.js';
import { profile } from './progress.js';
import { BESEN, WUENSCHE, skinName, skinFarbe, skinPreis, besenStand, besenDa, skinDa, waehleBesen, kaufeBesenskin } from './besen.js';
import { STAENDER, PODEST } from './schlossplan.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hex = (c) => '#' + c.toString(16).padStart(6, '0'), dez = (v) => v.toLocaleString('de-DE'), glatt = THREE.MathUtils.smoothstep;
export const WAHL = { nr: 0, skin: 0 };
const nimmWahl = () => { const b = besenStand(); WAHL.nr = b.an ?? 0; WAHL.skin = b.skin[WAHL.nr] || 0; };

export function macheBesensaal(h, M, { gewand }) {
  const b = M.B.besen; if (!b) return null; const g = new THREE.Group(); g.name = 'Besensaal'; b.g.add(g); nimmWahl();
  const schein = (c, s, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: o })); q.scale.setScalar(s); q.raycast = () => {}; return q; };
  const stehe = STAENDER.map(([x, z], nr) => { const p = b.P(x, 1.62, z), q = { nr, p, halter: new THREE.Group(), stand: '', B: null, licht: schein(BESEN[nr].farbe, 1.5, 0.22) }; q.halter.position.copy(p); q.halter.rotation.y = b.r.ry + (x < 0 ? PI / 2 : -PI / 2) + (x < 0 ? -0.5 : 0.5); q.licht.position.copy(p); g.add(q.halter, q.licht); return q; });
  for (const q of stehe) h.dinge.neu({ id: 'besen' + q.nr, raum: 'besen', p: q.p, r: 0.75, weite: 4.6, text: () => besenDa(q.nr) ? `${BESEN[q.nr].name} ansehen` : `Unbekannter Besen (${BESEN[q.nr].stufe})`, tu() { WAHL.nr = q.nr; WAHL.skin = besenStand().skin[q.nr] || 0; h.ton?.('besenauf'); h.besenWahl?.(); } });
  // Vorflug: Figur mit dem Gewand des Spielers auf dem gewählten Besen, kreist langsam in der Luft über dem Podest
  const mitte = b.P(PODEST[0], 0, PODEST[1]), flieger = new THREE.Group(), fig = new MageFigure(0.9); fig.echt = true; fig.sockel = 0.01; flieger.position.set(mitte.x, mitte.y + 1.62, mitte.z); flieger.add(fig.root); fig.root.position.y = -0.56; g.add(flieger);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.86, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); ring.position.set(mitte.x, mitte.y + 0.27, mitte.z); ring.raycast = () => {}; g.add(ring);
  let vor = null, key = '', auf = 0, zeit = 0, geladen = false;
  const setze = () => { const k = WAHL.nr + '_' + WAHL.skin; if (k === key) return; key = k; vor?.dispose(); vor = macheBesen(BESEN[WAHL.nr].rang, WAHL.skin); flieger.add(vor.root); auf = 0; ring.material.color.set(skinFarbe(WAHL.nr, WAHL.skin)); };
  const SCHATTEN = new THREE.MeshBasicMaterial({ color: 0x0c0a16, transparent: true, opacity: 0.86, name: 'Besenschatten' });
  const steht = (q) => { const da = besenDa(q.nr), s = da ? besenStand().skin[q.nr] || 0 : 0, k = (da ? 'j' : 'n') + s; if (q.stand === k) return; q.stand = k; q.B?.dispose(); q.B = macheBesen(BESEN[q.nr].rang, s); q.halter.add(q.B.root); q.da = da; q.licht.material.opacity = da ? 0.24 : 0.07; if (!da) { const B = q.B; B.bereit.then(() => B.root.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (o.isSkinnedMesh) { o.material = SCHATTEN; } else o.visible = false; })); } };
  return {
    WAHL, flieger, fig, neu() { nimmWahl(); setze(); }, gekauft() { auf = 0; vor?.schub(); },
    // vor dem ersten Betreten der Bibliothek zum Aufwärmen
    async lade() { geladen = true; const f = gewand(); if (f) fig.set(f); setze(); for (const q of stehe) steht(q); await Promise.all([vor.bereit, ...stehe.map(q => q.B.bereit)]).catch(() => {}); return g; },
    update(dt, t, cam, S) {
      if (!S.has('besen')) return; if (!geladen) { geladen = true; } zeit += dt; const f = gewand(); if (f && fig.file !== f) fig.set(f); setze();
      for (const q of stehe) { steht(q); q.halter.position.y = q.p.y + Math.sin(t * 1.1 + q.nr) * 0.05; const an = WAHL.nr === q.nr; q.halter.scale.setScalar(q.halter.scale.x + ((an ? 0.92 : 0.78) - q.halter.scale.x) * Math.min(1, dt * 5)); if (q.da || q.B.root.visible) q.B.update(dt, t, { v: an ? 0.35 : 0.06 }); }
      auf = Math.min(1, auf + dt / 0.8); const v = 0.35 + 0.65 * glatt(Math.sin(t * 0.35), -0.4, 0.7), k = Math.sin(t * 0.55), w = t * 0.42; flieger.rotation.set(Math.sin(t * 0.8) * 0.07, w, -k * 0.20, 'YXZ'); flieger.position.y = mitte.y + 1.62 + Math.sin(t * 0.9) * 0.10; vor.update(dt, t, { v, kurve: k * 0.7, steig: Math.cos(t * 0.8) * 0.5, auf }); vor.root.rotation.y = PI; ring.rotation.y = -w; ring.material.opacity = 0.30 + 0.18 * Math.sin(t * 2.2);
      const da = besenDa(WAHL.nr); fig.root.visible = !!fig.model; if (fig.model) { fig.update(dt, false); const W = Math.sin(t * 0.3) > 0.55; fig.limbs(dt, { yawRel: Math.sin(t * 0.5) * 0.4, pitch: 0.05, l: V(0.10, -0.62, 0.40), r: W ? V(-0.42, 0.12 + Math.sin(t * 7) * 0.08, 0.28) : V(-0.16, -0.60, 0.36), frei: false, beuge: 0.26 }); fig.reite(1, v, t); fig.schau(dt, cam.distanceTo(flieger.position) < 5 ? cam : null); } void da;
    },
  };
}

// Bilder der Skins (assets/besen/Karten.webp: je Rang eine Zeile mit 11 Bildern, 160 × 160), solange sie fehlen ein Farbwirbel
const KARTEN = { da: false, bild: null };
function ladeKarten(neu) { if (KARTEN.bild) return; KARTEN.bild = new Image(); KARTEN.bild.onload = () => { KARTEN.da = true; neu(); }; KARTEN.bild.onerror = () => {}; KARTEN.bild.src = 'assets/besen/Karten.webp'; }
const rund = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

export function besenTafel(ui, { hub, S, tick, ok, no, say, meldung, gekauft, gewaehlt, neu }) {
  const { W, g } = ui, nr = WAHL.nr, B = BESEN[nr], da = besenDa(nr), b = besenStand(); ladeKarten(neu); ui.frame('Windhilds Besensaal', `${dez(profile.coins)} Münzen`);
  BESEN.forEach((q, i) => { const w = (W - 72 - 5 * 6) / 6, x = 36 + i * (w + 6), hat = besenDa(i); ui.button(x, 106, w, 62, hat ? q.name : '???', () => { WAHL.nr = i; WAHL.skin = b.skin[i] || 0; S.msg.besen = null; tick(); neu(); }, { sel: i === nr, sub: q.stufe, lock: !hat, size: 19, color: hat ? hex(q.farbe) : '#8a809a', align: hat ? 'center' : 'left' }); });
  const JE = 6, bw = (W - 72 - (JE - 1) * 8) / JE, bh = 176;
  for (let s = 0; s <= WUENSCHE; s++) {
    const x = 36 + (s % JE) * (bw + 8), y = 184 + Math.floor(s / JE) * (bh + 8), hat = da && skinDa(nr, s), an = b.an === nr && (b.skin[nr] || 0) === s && da, sel = WAHL.skin === s, farbe = hex(skinFarbe(nr, s)), auf = ui.button(x, y, bw, bh, '', () => { WAHL.skin = s; S.msg.besen = null; tick(); neu(); }, { sel }), m = 5;
    g.save(); rund(g, x + m, y + m, bw - 2 * m, bh - 2 * m, 12); g.clip(); const cx = x + bw / 2, cy = y + bh * 0.43, v = g.createRadialGradient(cx, cy, 4, cx, cy, bw * 0.62); v.addColorStop(0, farbe); v.addColorStop(0.42, farbe + '66'); v.addColorStop(1, 'rgba(10,8,20,0.95)'); g.fillStyle = '#0a0814'; g.fillRect(x, y, bw, bh); g.globalAlpha = hat ? 0.9 : 0.55; g.fillStyle = v; g.fillRect(x, y, bw, bh); g.globalAlpha = da ? hat ? 1 : 0.82 : 0.25;
    if (KARTEN.da) { const z = (auf || sel ? 1.06 : 1) * (bw - 2 * m); g.drawImage(KARTEN.bild, s * 160, nr * 160, 160, 160, cx - z / 2, cy - z / 2, z, z); }
    g.globalAlpha = 1; const u = g.createLinearGradient(0, y + bh - 64, 0, y + bh); u.addColorStop(0, 'rgba(6,5,14,0)'); u.addColorStop(0.5, 'rgba(6,5,14,0.78)'); u.addColorStop(1, 'rgba(6,5,14,0.95)'); g.fillStyle = u; g.fillRect(x, y + bh - 64, bw, 64); g.restore();
    g.save(); rund(g, x + m, y + m, bw - 2 * m, bh - 2 * m, 12); g.lineWidth = sel ? 5 : 2; g.strokeStyle = farbe; if (sel) { g.shadowColor = farbe; g.shadowBlur = 18; } g.stroke(); g.restore();
    ui.text(da ? skinName(nr, s) : '???', cx, y + bh - 36, { size: 18, bold: true, title: true, align: 'center', color: '#fff6e2', maxW: bw - 22 }); ui.text(an ? 'fliegst du' : hat ? s ? 'gekauft' : 'gefunden' : da ? `${dez(skinPreis(nr, s))} Münzen` : 'gesperrt', cx, y + bh - 16, { size: 15, bold: true, align: 'center', color: an ? '#ffd070' : hat ? '#9aff9a' : '#ffe2a0', maxW: bw - 20 });
  }
  // Zwölftes Feld: was dieser Besen kann
  { const x = 36 + 5 * (bw + 8), y = 184 + bh + 8; ui.text(B.stufe, x + bw / 2, y + 26, { size: 21, bold: true, title: true, align: 'center', color: hex(B.farbe), maxW: bw - 10 }); ui.text(`${dez(Math.round(B.tempo * 3.6))} km/h`, x + bw / 2, y + 62, { size: 25, bold: true, align: 'center', color: '#ffffff' }); ui.text('Tempo', x + bw / 2, y + 86, { size: 16, align: 'center', color: '#b8acc8' }); ui.text(`${(B.chance * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`, x + bw / 2, y + 122, { size: 25, bold: true, align: 'center', color: '#ffffff' }); ui.text('je Truhe', x + bw / 2, y + 146, { size: 16, align: 'center', color: '#b8acc8' }); }
  const s = WAHL.skin, hat = da && skinDa(nr, s), an = b.an === nr && (b.skin[nr] || 0) === s && da, name = da ? skinName(nr, s) : `${B.stufe}er Besen`;
  if (!meldung(ui, 574)) ui.text(da ? an ? `Mit „${name}“ brichst du zum nächsten Abenteuer auf.` : `„${name}“ fliegt dir auf dem Podest gerade vor.` : 'Diesen Besen hast du noch nicht gefunden. Er liegt mit etwas Glück in einer Truhe.', W / 2, 574, { size: 22, align: 'center', color: '#e8dcf4', maxW: W - 90 });
  if (!da) ui.button(W / 2 - 280, 606, 560, 74, 'Noch nicht gefunden', () => no(), { off: true, size: 27 });
  else if (hat) ui.button(W / 2 - 280, 606, 560, 74, an ? `„${name}“ ist startklar` : `„${name}“ nehmen`, () => { waehleBesen(nr, s); ok(); say(`Du fliegst jetzt „${name}“.`, '#9aff9a'); gewaehlt(); }, { off: an, size: 27, color: '#9aff9a' });
  else { const p = skinPreis(nr, s), kann = profile.coins >= p; ui.button(W / 2 - 280, 606, 560, 74, `„${name}“ kaufen · ${dez(p)} Münzen`, () => { if (kaufeBesenskin(nr, s)) { say(`„${name}“ gehört jetzt dir und ist startklar.`, '#9aff9a'); gekauft(); } else { no(); say(`Dafür fehlen dir ${dez(p - profile.coins)} Münzen.`); } }, { size: 27, color: kann ? '#ffe2a0' : '#8a809a' }); }
  ui.wrap('Besen liegen selten in Truhen. Im Abenteuer: linker Griff steigt auf, am Boden noch einmal steigt ab. Je seltener der Besen, desto schneller. In Bossarenen wird nicht geflogen.', W / 2, 708, W - 90, { size: 19, color: '#8a809a', align: 'center', maxLines: 2 });
}
