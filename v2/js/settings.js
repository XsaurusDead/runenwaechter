import * as ss from '../../sternensiegel/control.js';
// Das eine Menü des Spiels (Pause und Einstellungen zusammen): eine schwebende Tafel, auf die man mit dem Stab (oder der Maus) zeigt.
// Öffnen: X am linken Controller, im Browser Esc oder O. Reiter: Spiel (weiter, befreien, zurück ins Schloss …), Ton, Stimmen, Grafik, Effekte, Steuerung. Einstellungen werden im Browser gespeichert.
import { Board } from './board.js';
import { musicVolume, trackInfo, skipTrack } from './music.js';
import { sfxVolume, ambientVolume, sfx } from './audio.js';

const KEY = 'runenwaechter2.einstellungen';
// rand: Schärfe am Bildrand (Foveation: 0 = überall scharf, 1 = am schnellsten), aufl: Auflösung in VR, drehen: Schritt in Grad (0 = weich), hz: Bildrate der Brille (0 = auto)
import { VOX, saveVoice, setMic, listMics } from './voice.js';
export const SET = { aura: true, rand: 1, aufl: 1, drehen: 30, vib: true, fps: false, hz: 0, maus: 1, invY: false, post: (() => { try { return /OculusBrowser|Quest|Pico/i.test(navigator.userAgent) ? 'aus' : 'voll'; } catch (e) { return 'voll'; } })(), ton: 'film',   /* auf der Brille selbst (2D-Ansicht vor VR) ohne Nachbearbeitung */ hell: 1, sonne: true, blitz: true };
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of Object.keys(SET)) if (typeof o[k] === typeof SET[k]) SET[k] = o[k]; } catch (e) { /* egal */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch (e) { /* egal */ } };

const REITER = [[5, 'Spiel'], [0, 'Ton'], [1, 'Stimmen'], [2, 'Grafik'], [3, 'Effekte'], [4, 'Steuerung']];
// ctx: { spiel(): { titel, unter, zeilen, knoepfe }, reiter(tab), quality(): 'hoch'|'mittel'|'niedrig', setQuality(q), apply(), stats(): { fps, calls, tris }, vr(): bool, where(): 'play'|'hub', online(): bool, onClose() }
export function makeSettings(ctx) {
  const board = new Board(1.08, 1024, 768, { onTop: true, order: 2050 }); board.mesh.visible = false; if (!board.werk) board.mesh.renderOrder = 2050;
  const S = { open: false, tab: 5, t: 0, frage: null, frageT: 0 };
  const set = (k, v) => { SET[k] = v; save(); ctx.apply(); sfx('click'); board.invalidate(); };
  const pct = (v) => `${Math.round(v * 100)} %`;
  function slider(ui, y, label, sub, v, fn, color) {
    ss.row(ui.g,36,y-4,952,76); ui.text(label, 52, y + 18, { maxW: 254, size: 28, bold: true, color: '#ffe2a0' }); ui.text(sub, 52, y + 50, { size: 20, color: '#a89cb8', maxW: 255 });
    const step = (d) => () => { fn(Math.round(Math.max(0, Math.min(1, v + d)) * 10) / 10); sfx('click'); board.invalidate(); };
    ui.button(318, y + 4, 62, 60, '–', step(-0.1), { size: 38, off: v <= 0.001 });
    for (let i = 1; i <= 10; i++) ui.button(390 + (i - 1) * 43, y + 12, 39, 44, '', () => { fn(i / 10); sfx('click'); board.invalidate(); }, { fill: i / 10 <= v + 0.001 ? color : 'rgba(255,255,255,0.08)' });
    ui.button(826, y + 4, 62, 60, '+', step(0.1), { size: 34, off: v >= 0.999 });
    ui.text(v <= 0.001 ? 'aus' : pct(v), 984, y + 34, { size: 28, bold: true, align: 'right', color: v <= 0.001 ? '#ff9a7a' : '#ffffff' });
  }
  function choice(ui, y, label, sub, options, cur, fn, { w = 150 } = {}) {
    ss.row(ui.g,36,y-4,952,76); ui.text(label, 52, y + 18, { maxW: 930 - options.length*(w+10), size: 28, bold: true, color: '#ffe2a0' }); ui.text(sub, 52, y + 50, { size: 20, color: '#a89cb8', maxW: 930 - options.length * (w + 10) });
    options.forEach(([val, name], i) => ui.button(984 - (options.length - i) * (w + 10) + 10, y + 4, w, 60, name, () => fn(val), { sel: val === cur, size: 25 }));
  }
  board.set((ui) => {
    const { W, H } = ui;
    ui.frame(S.tab === 5 ? 'Menü' : 'Einstellungen', ctx.vr() ? 'X schließt · mit dem Stab zeigen, Abzug drücken' : 'Esc oder O schließt');
    ui.tabs(REITER.map(r => r[1]), REITER.findIndex(r => r[0] === S.tab), 112, (i) => { S.tab = REITER[i][0]; S.frage = null; sfx('click'); ctx.reiter?.(S.tab); });
    const y0 = 196;
    if (S.tab === 5) {   // Spiel: wo man ist, was zu tun ist, und alles, was man im Pausenmenü braucht
      const q = ctx.spiel(); ui.text(q.titel, 52, y0 + 14, { size: 36, bold: true, color: '#ffe2a0', maxW: 920 }); ui.text(q.unter, 52, y0 + 52, { size: 23, color: '#b8acc8', maxW: 920 });
      if (q.ziel) ui.wrap(q.ziel, 52, y0 + 92, 920, 28, { size: 23, color: '#d8ecff', maxLines: 2 });
      const n = q.werte.length, bw = 936 / Math.max(1, n); q.werte.forEach(([k, v], i) => { ui.text(k, 52 + i * bw, y0 + 160, { size: 19, color: '#a89cb8', maxW: bw - 12 }); ui.text(String(v), 52 + i * bw, y0 + 186, { size: 25, bold: true, maxW: bw - 12 }); });
      q.knoepfe.forEach((k, i) => { const x = 44 + (i % 2) * 474, y = y0 + 224 + Math.floor(i / 2) * 84, frag = S.frage === k.id; ui.button(x, y, 462, 70, frag ? k.frage : k.label, () => { if (k.frage && !frag) { S.frage = k.id; S.frageT = 5; sfx('click'); board.invalidate(); return; } S.frage = null; sfx('click'); api.close(); k.fn(); }, { size: 27, color: frag ? '#ff9a7a' : k.farbe || '#ffffff', off: k.aus }); });
    } else if (S.tab === 1) {   // Sprachchat: an/aus, Mikrofon wählen (mit Pegel), alle Stimmen, jede Stimme einzeln
      const vo = ctx.voices ? ctx.voices() : { mic: false, list: [], mics: [] }, vset = (fn) => (v) => { fn(v); saveVoice(); sfx('click'); board.invalidate(); };
      choice(ui, y0, 'Sprachchat', vo.mic || !ctx.online() ? `wer näher steht, ist lauter · bis ${VOX.weit} m` : 'kein Mikrofon freigegeben – du hörst nur zu', [[2, 'sprechen'], [1, 'nur hören'], [0, 'aus']], VOX.modus, vset((v) => { VOX.modus = v; }), { w: 150 });
      // Mikrofon: mit ‹ › durch die Geräte blättern; der Balken zeigt, ob etwas ankommt
      const mics = vo.mics || [], cur = Math.max(0, mics.findIndex(m => m.id === vo.mikro)), pick = (d) => () => { if (mics.length < 2) return; const m = mics[(cur + d + mics.length) % mics.length]; sfx('click'); setMic(m.id).then(() => board.invalidate()); };
      ui.text('Mikrofon', 52, y0 + 98, { size: 30, bold: true, color: '#ffe2a0' });
      ui.text(!ctx.online() ? 'wählbar, sobald du in einer Lobby bist' : !vo.mic ? 'im Browser freigeben, dann Lobby neu betreten' : 'Pegel: sprich zum Testen', 52, y0 + 130, { size: 20, color: '#a89cb8', maxW: 255 });
      ui.button(318, y0 + 84, 62, 60, '‹', pick(-1), { size: 36, off: mics.length < 2 });
      ui.text(mics.length ? mics[cur].name : (vo.mic ? 'Standard-Mikrofon' : '–'), 604, y0 + 104, { size: 23, bold: true, align: 'center', maxW: 420 });
      ui.bar(394, y0 + 124, 420, 12, vo.pegel || 0, '#9aff9a');
      ui.button(826, y0 + 84, 62, 60, '›', pick(1), { size: 36, off: mics.length < 2 });
      ui.text(`${mics.length || (vo.mic ? 1 : 0)} Gerät${mics.length === 1 ? '' : 'e'}`, 984, y0 + 114, { size: 22, align: 'right', color: '#cbbfd8' });
      slider(ui, y0 + 164, 'Alle Stimmen', 'Lautstärke aller Mitspieler', VOX.laut, (v) => { VOX.laut = v; saveVoice(); }, '#7ad0ff');
      if (!vo.list.length) ui.text(ctx.online() ? 'Noch kein Mitspieler in der Lobby.' : 'Der Sprachchat läuft, sobald du in einer Lobby bist (Hauptmenü → Mehrspieler).', 52, y0 + 280, { size: 24, color: '#a89cb8', maxW: 920 });
      vo.list.slice(0, 3).forEach((p, i) => slider(ui, y0 + 246 + i * 80, p.name, p.on ? `Spieler ${p.slot + 1} · verbunden` : `Spieler ${p.slot + 1} · verbindet …`, VOX.per[p.slot] ?? 1, (v) => { VOX.per[p.slot] = v; saveVoice(); }, '#9aff9a'));
    } else if (S.tab === 0) {
      slider(ui, y0, 'Musik', 'Menü, Schloss, Ebenen, Bosse', musicVolume(), (v) => musicVolume(v), '#b48cff');
      slider(ui, y0 + 96, 'Effekte', 'Zauber, Treffer, Fallen', sfxVolume(), (v) => sfxVolume(v), '#ffc83a');
      slider(ui, y0 + 192, 'Umgebung', 'Klangteppich der Gebiete', ambientVolume(), (v) => ambientVolume(v), '#5ad0a0');
      const tr = trackInfo();
      ui.text('Jetzt läuft', 52, y0 + 318, { size: 22, color: '#a89cb8' });
      ui.text(tr ? `${tr.title}  ·  ${tr.artist}` : 'keine Musik', 52, y0 + 352, { size: 28, bold: true, maxW: 640 });
      ui.button(724, y0 + 304, 260, 64, 'Nächstes Stück ›', () => { if (skipTrack()) sfx('click'); S.t = 0.6; }, { off: !tr || tr.n < 2, size: 25 });
      ui.button(52, y0 + 392, 300, 56, 'Alles stumm', () => { musicVolume(0); sfxVolume(0); ambientVolume(0); }, { size: 24 });
      ui.button(366, y0 + 392, 300, 56, 'Standard', () => { musicVolume(0.55); sfxVolume(1); ambientVolume(1); sfx('click'); }, { size: 24 });
    } else if (S.tab === 2) {
      choice(ui, y0, 'Qualität', 'Gras und Details · ab der nächsten Ebene', [['hoch', 'hoch'], ['mittel', 'mittel'], ['niedrig', 'niedrig']], ctx.quality(), (q) => { ctx.setQuality(q); sfx('click'); });
      choice(ui, y0 + 96, 'Schärfe am Bildrand', '„schnell“ = flüssiger (nur in VR)', [[0, 'voll'], [0.5, 'mittel'], [1, 'schnell']], SET.rand, (v) => set('rand', v));
      choice(ui, y0 + 192, 'Auflösung in VR', 'gilt beim nächsten Start in VR', [[0.8, '80 %'], [1, '100 %'], [1.2, '120 %']], SET.aufl, (v) => set('aufl', v));
      const hz = ctx.hz(), st = ctx.stats();
      choice(ui, y0 + 288, 'Bildrate in VR', 'auto: 72 Hz, wenn 90 Hz nicht ruhig laufen', [[0, 'auto'], [72, '72 Hz'], [90, '90 Hz']], SET.hz, (v) => set('hz', v));
      choice(ui, y0 + 384, 'Bildrate anzeigen', SET.fps ? `${st.fps}${hz ? ` von ${Math.round(hz)}` : ''} Bilder/s  ·  ${st.calls} Aufrufe  ·  ${Math.round(st.tris / 1000)} Tsd. Dreiecke${ctx.stufe?.() ? `  ·  Ferne gröber (${ctx.stufe()})` : ''}` : 'Ruckelt es? Erst „Bildrand: schnell“, dann Qualität „mittel“', [[true, 'an'], [false, 'aus']], SET.fps, (v) => set('fps', v), { w: 120 });
    } else if (S.tab === 3) {   // Bildeffekte: im Browser echte Nachbearbeitung, in VR leichte Varianten (siehe post.js)
      const vr = ctx.vr();
      choice(ui, y0, 'Nachbearbeitung', vr ? 'nur im Browser – in VR zu teuer, dort wirken Farbstil und MSAA' : 'Leuchten, Linsenreflexe, Farbgebung, Kantenglättung', [['aus', 'aus'], ['leicht', 'leicht'], ['voll', 'voll']], SET.post, (v) => set('post', v), { w: 130 });
      choice(ui, y0 + 82, 'Farbstil', 'Tonwertkurve (wirkt auch in VR)', [['film', 'Film'], ['weich', 'Weich'], ['natur', 'Natürlich']], SET.ton, (v) => set('ton', v), { w: 150 });
      choice(ui, y0 + 164, 'Helligkeit', 'Belichtung des Bildes', [[0.85, 'dunkler'], [1, 'normal'], [1.18, 'heller']], SET.hell, (v) => set('hell', v), { w: 140 });
      choice(ui, y0 + 246, 'Sonnenblendung', 'Linsenreflexe der Sonne am Tag (nur Browser)', [[true, 'an'], [false, 'aus']], SET.sonne, (v) => set('sonne', v), { w: 120 });
      choice(ui, y0 + 328, 'Blitze', 'helle Blitze beim Gewitter (aus bei Lichtempfindlichkeit)', [[true, 'an'], [false, 'gedämpft']], SET.blitz, (v) => set('blitz', v), { w: 140 });
      choice(ui, y0 + 410, 'Skin-Aura', 'Bodenkreis und Spur deines Skins in deiner eigenen Sicht (Mitspieler sehen sie immer)', [[true, 'an'], [false, 'aus']], SET.aura, (v) => set('aura', v), { w: 120 });
    } else {
      if (ctx.vr()) {
      choice(ui, y0, 'Drehen', 'rechter Stick: in Schritten oder weich', [[30, '30°'], [45, '45°'], [90, '90°'], [0, 'weich']], SET.drehen, (v) => set('drehen', v), { w: 118 });
      choice(ui, y0 + 96, 'Vibration', 'Rückmeldung der Controller', [[true, 'an'], [false, 'aus']], SET.vib, (v) => set('vib', v), { w: 120 });
      } else {   // Browser: Maus statt Controller
      choice(ui, y0, 'Mausempfindlichkeit', 'wie schnell sich die Kamera dreht', [[0.5, 'langsam'], [1, 'normal'], [1.6, 'schnell'], [2.4, 'sehr schnell']], SET.maus, (v) => set('maus', v), { w: 150 });
      choice(ui, y0 + 96, 'Maus umkehren', 'nach oben schieben = nach unten schauen', [[false, 'aus'], [true, 'an']], SET.invY, (v) => set('invY', v), { w: 120 });
      }
      ui.text('Belegung', 52, y0 + 206, { size: 30, bold: true, color: '#ffe2a0' });
      const rows = ctx.vr()
        ? [['Linker Stick', 'laufen · drücken: sprinten'], ['Rechter Stick', 'drehen'], ['Rechter Abzug', 'Rune zeichnen und zaubern'], ['A', 'springen'], ['B', 'Dash: ausweichen, unverwundbar'], ['X', 'Menü'], ['Y', 'Skilltree'], ['Linker Abzug', 'Zauberbuch'], ['Linker Griff', 'Besen auf / ab · am Gürtel: Trank'], ['R-Stick im Flug', 'steigen und sinken'], ['R-Stick drücken', 'Holo-Karte']]
        : [['W A S D', 'laufen · Umschalt: sprinten'], ['Maus', 'umsehen und zielen'], ['Linke Taste', 'halten: Rune zeichnen'], ['Rechte Taste', 'erster Basiszauber'], ['1 – 6', 'Zauber sofort wirken'], ['Leertaste', 'springen'], ['C', 'Dash: ausweichen'], ['Tab', 'Skilltree'], ['Esc / O', 'Menü · Maus frei'], ['F', 'Zauberbuch'], ['H / M', 'Heil- / Manatrank'], ['V', 'Flugbesen auf / ab'], ['K', 'Holo-Karte']];
      rows.forEach(([k, v], i) => { const cx = 52 + (i % 2) * 478, cy = y0 + 248 + Math.floor(i / 2) * 40; ui.text(k, cx, cy, { size: 22, maxW:156, bold: true, color: '#ffffff' }); ui.text(v, cx + 170, cy, { size: 21, color: '#cbbfd8', maxW: 290 }); });
    }
    ui.text(ctx.where() === 'play' ? (ctx.online() ? 'Im Koop läuft das Spiel weiter, während das Menü offen ist.' : 'Das Spiel ist angehalten, solange das Menü offen ist.') : '', 52, H - 56, { size: 21, color: '#8a809a', maxW: 640 });
    ui.button(W - 276, H - 88, 236, 60, 'Schließen', () => api.close(), { size: 26, color: '#9aff9a' });
  });
  const api = {
    board, mesh: board.mesh, get open() { return S.open; },
    show(tab) { listMics(); if (tab != null) S.tab = tab; S.frage = null; ctx.reiter?.(S.tab); S.open = true; board.mesh.visible = true; board.invalidate(); board.update(); board.werk?.oeffne(); sfx('draw'); },
    close() { if (!S.open) return; S.open = false;
      if(board.werk)board.werk.schliesse(0.10);else if(board.pressed===board.hits.length-1 && board.pressTime!=null){
        board.update();setTimeout(()=>{if(!S.open)board.mesh.visible=false},88);
      }else board.mesh.visible=false;
      board.unpoint(); sfx('draw'); ctx.onClose?.(); },
    point(o, d) { return board.point(o, d, 5); },
    click() { return board.click(); },
    update(dt) { if (!S.open) return; S.t -= dt; if (S.t <= 0) { S.t = S.tab === 1 ? 0.15 : 0.5; if (S.frage && (S.frageT -= S.t) <= 0) { S.frage = null; board.invalidate(); } if (S.tab === 5 && !(S.takt = ((S.takt || 0) + 1) % 2)) board.invalidate(); const tr = S.tab === 0 && trackInfo(), sig = tr ? tr.title + tr.n : ''; if (SET.fps || S.tab === 1 || sig !== S.sig) { S.sig = sig; board.invalidate(); } } board.update(); },
  };
  return api;
}
