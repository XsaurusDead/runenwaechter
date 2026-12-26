// Verbindet das Schloss mit dem Spiel: rechter Abzug und Zeiger, Karte, Spiegelbild, Mitspieler (Türen, Karte, Türschilder, geteilte Dinge), Klänge nach Entfernung.
import * as THREE from 'three';
import { LEVELS, DIFFS, profile, saveProfile, levelUnlocked, needText, costumesFor, currentCostume, skinOwned, stat, addStat } from './progress.js';
import { OG } from './schlossplan.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HOCH = V(0, 1, 0), warte = (ms) => new Promise(r => setTimeout(r, ms));
const HOERWEIT = 13;

// D: { G, rig, camera, renderer, scene, sfx, me, MP, net, online, playerName, avatars, stations, startRun, applyEquip, announce, transition, erfolge(), myPose, myLook }
export function verbindeSchloss(hub, D) {
  const { G, rig, me, MP, net, online, avatars } = D, L = hub.stations && D.layout, dinge = hub.dinge, karte = hub.karte; let art = '', M = null, wohnt = 0; const LEUTE = [], KOPF = V(), RICHT = V(), O = V(), R = V();
  hub.kamera = D.camera; hub.rig = rig; const ritt = hub.ritt; Object.assign(hub.museum, { renderer: D.renderer, scene: D.scene, kamera: D.camera }); hub.siege = (k) => stat('tot_' + k);
  hub.ton = (n, ort) => { const q = ort?.mitte || ort; if (q && Number.isFinite(q.x)) { const h = rig.headPos(); if (Math.hypot(q.x - h.x, q.z - h.z) > HOERWEIT || Number.isFinite(q.y) && Math.abs(q.y - h.y) > 4.4) return; } D.sfx(n); };
  const drin = () => G.state === 'hub', name = (i) => i === me.slot ? D.playerName() || G.char?.name : online() ? MP.roster[i]?.name : '';
  const vorn = () => { D.camera.getWorldDirection(RICHT).setY(0); if (RICHT.lengthSq() < 1e-4) RICHT.set(0, 0, -1); return RICHT.normalize(); };

  // ---- Mitspieler, die gerade im Schloss sind: Füße, Blickrichtung (Türen, Karte)
  const sammle = () => {
    LEUTE.length = 0; if (!drin()) return; const h = rig.headPos(); LEUTE.push({ x: h.x, y: rig.dolly.position.y, z: h.z, yaw: rig.headYaw() }); if (!online()) return;
    const P = MP.role === 'host' ? [...MP.remotes.values()].map(r => r.pose).filter(Boolean) : MP.poses.filter(p => p[0] !== me.slot); for (const p of P) if (p[9] === 0) { const a = avatars.get(p[0])?.fig.root; LEUTE.push({ x: p[1], y: a?.visible ? a.position.y : p[2] > OG + 0.4 ? OG : Math.max(0, p[2] - 1.6), z: p[3], yaw: p[4] }); }
  };
  hub.leute = () => LEUTE;
  // Im Spiegel: Mitspieler und Händler, die im selben Raum stehen
  hub.spiegeln = (id) => { const Q = []; for (const a of avatars.values()) { const p = a.fig.root.position; if (a.da && L.raumBei(p.x, p.z, p.y + 0.1).id === id) Q.push(a.fig.root, a.stab?.g); } for (const q of hub.personen.P) if (q.raum === id && q.wer) Q.push(q.wer.root); if (id === 'kostuem') Q.push(hub.personen.puppe.root); return Q; };
  hub.spiegel.haltung = () => drin() ? D.myPose() : null; hub.spiegel.look = () => D.myLook();

  Object.assign(hub.ctx, {
    vr: () => rig.mode === 'vr', zeiger: () => rig.mode === 'vr' ? rig.aimDir : null, platz: () => me.slot, name: (i) => name(i) || 'einem Gast', wer: () => LEUTE.length ? LEUTE : null,
    sende: (k, d) => { if (!online() || !drin()) return; if (MP.role === 'host') net.broadcast({ t: 'hub', k, d }); else net.send({ t: 'hub', k, d }); },
    muenzen: (n) => { profile.coins += n; addStat('coinsEarned', n); saveProfile(); D.stations.refresh(); }, erfolg: () => D.erfolge(), neu: () => D.stations.refresh(),
    blende: (text) => D.transition(async () => { D.announce([{ t: text, c: '#d8cce8' }], 3.4); await warte(1500); }),
    // Nächstes Kostüm im eigenen Schrank
    gewandDatei: () => currentCostume(G.char.id).file,
    gewand: () => { const c = G.char.id, E = costumesFor(c).filter(skinOwned); if (E.length < 2) return null; const i = E.findIndex(k => k.id === currentCostume(c).id), k = E[(i + 1) % E.length]; profile.costume[c] = k.name; saveProfile(); D.applyEquip(); D.stations.refresh(); return `„${k.titel}“ steht dir gut!`; },
    aufbruch: () => { const l = LEVELS[hub.level], di = Math.max(0, Math.min(DIFFS.length - 1, profile.diff || 0)); if (!l?.built || !levelUnlocked(l)) { D.sfx('locked'); dinge.sag(l?.need ? `${l.name} ist noch gesperrt. ${needText(l.need)}` : 'Diese Ebene ist noch gesperrt.', V(0, 2.5, -12.4), { dauer: 5, farbe: '#ffb080' }); return; } profile.level = l.id; saveProfile(); D.startRun(hub.level, di); },
  });

  return {
    // Worauf zeigt der Stab (oder das Fadenkreuz)? Gibt den Punkt zurück oder null
    get ritt() { return ritt.an; },
    zeige(o, d) {
      if (ritt.an) { D.stations.point(o, HOCH); dinge.D.ziel = null; art = 'ritt'; return null; }
      KOPF.copy(rig.headPos()); art = ''; M = null; O.copy(o); R.copy(d); if (dinge.teleskop.offen) { art = 'fern'; D.stations.point(o, HOCH); dinge.zeige(o, HOCH, KOPF); return null; }
      const k = karte.zeige(o, d); if (k) { art = 'karte'; D.stations.point(o, HOCH); dinge.D.ziel = null; return k; }
      let p = D.stations.point(o, d); const q = dinge.zeige(o, d, KOPF); if (p && !(q && q.distanceTo(o) < 0.35)) { art = 'tafel'; dinge.D.ziel = null; return p; } if (q) { if (p) D.stations.point(o, HOCH); art = 'ding'; return q; }
      if (hub.raum === 'museum') { M = hub.museum.treffer(o, d, 9); if (M) { hub.museum.zeige(M); art = 'museum'; return M.punkt; } } return null;
    },
    // Rechter Abzug oder Klick. true: etwas ist geschehen
    drueck() {
      if (ritt.an) return ritt.schub();
      if (art === 'fern') { dinge.teleskop.drueck(); return true; } if (art === 'karte') return karte.drueck(); if (art === 'tafel') return D.stations.click(); if (art === 'ding') return dinge.drueck(O, R);
      if (art === 'museum' && M) { hub.museum.vorfuehren(M); return true; } if (karte.offen) { karte.zu(); return true; } return false;
    },
    karte() { return !ritt.an && karte.umschalten(rig.headPos(), vorn()); },
    // Nachricht eines Mitspielers: { t: 'hub', k: 'ding' | 'schach' | 'uebung', d }
    empfange(m) { if (!drin() || !['ding', 'schach', 'uebung'].includes(m.k) || !m.d || typeof m.d !== 'object') return; try { if (m.k === 'uebung') hub.uebung?.fremd(m.d.p, m.d.m); else dinge.fremd({ k: m.k, d: m.d }); } catch (e) { console.warn('Schloss-Nachricht', e); } },
    // Neuer Mitspieler: der Stand der Schachpartie
    stand: () => ({ t: 'hub', k: 'schach', d: dinge.schach.stand }),
    vor() { sammle(); },
    // Nach den Figuren der Mitspieler: wer in einem Raum steht, den man nicht sieht, wird nicht gezeichnet; Türschilder und Karte tragen die Namen
    nach() {
      if (wohnt !== me.slot) { wohnt = me.slot; D.stations.versetze('spiegel', L.tafelSpiegel(wohnt)); }
      if (!drin()) return; for (const a of avatars.values()) { a.da = a.fig.root.visible; if (!a.da || !hub.sicht) continue; const p = a.fig.root.position, hier = hub.sicht.has(L.raumBei(p.x, p.z, p.y + 0.1).id); a.stab.bahn.visible = hier; if (!hier) { a.fig.root.visible = a.orb.visible = a.stab.g.visible = false; if (a.book) a.book.root.visible = false; } }
      const N = [0, 1, 2, 3].map(i => name(i) || ''); karte.namen(N); hub.zimmerschilder?.(N);
    },
    // Bewegung im Schloss: zu Fuß, oder auf dem Besen, dann führt der Flug
    schritt(dt, tempo, steht) { if (ritt.an && !drin()) ritt.ende(); rig.update(dt, tempo, 1.7, true, ritt.an ? null : L, steht || ritt.an); if (ritt.an && !steht) ritt.schritt(dt); },
    betreten() { ritt.ende?.(); const s = L.startFuer(me.slot); rig.teleport(s.x, s.z, s.yaw, L, s.y); },
    verlassen() { ritt.ende?.(); karte.zu(); dinge.seite.zu(); dinge.teleskop.zu(); for (const a of avatars.values()) a.stab.bahn.visible = true; hub.personen.ende(); hub.museum.raeume(); dinge.D.ziel = null; art = ''; },
  };
}
