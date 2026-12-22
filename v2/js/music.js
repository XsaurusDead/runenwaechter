// Musik: je Zustand eine Liste von Stücken (Menü, Schloss, Ebenen, Bosse, Pause, Ende) mit weichem Überblenden.
// Die Dateien liegen in assets/music/<datei>.ogg. Hat ein Zustand mehrere Stücke, laufen sie nacheinander in gemischter
// Reihenfolge; ein einzelnes Stück läuft in Schleife. Ein ausgeblendeter Zustand merkt sich Stück und Stelle, damit er nach
// Pause oder Bosskampf dort weiterläuft. Bosse von Grasland (1) und Mine (3) teilen sich drei Stücke: bei jedem Kampf wird
// neu gelost. Frostschloss (2), versunkene Wüste (4) und Höllenschlund (5) haben eigene Stücke.
const BOSS = ['boss_1', 'boss_2', 'boss_3'];
export const LISTS = {
  menu: ['menu_1', 'menu_2'], hub: ['hub_1', 'hub_2'],
  stage1: ['stage1_1', 'stage1_2', 'stage1_3'], stage2: ['frost_1', 'frost_2'], stage3: ['stage2_1', 'stage2_2', 'stage2_3'], stage4: ['wueste_1', 'wueste_2'], stage5: ['stage3'],
  boss1: BOSS, boss2: ['frostboss'], boss3: BOSS, boss4: ['wuestenboss'], boss5: ['endboss_1', 'endboss_2', 'endboss_3'], pause: ['pause'], ende: ['ende'],
};
// Titel und Urheber der Stücke (für die Anzeige im Einstellungsmenü und die Quellenangabe)
export const CREDITS = {
  menu_1: ['Spiral of Time', 'Guillermo Guareschi'], menu_2: ['glass house', 'numbthefeelings'], hub_1: ['Face The Future', 'Aylex'], hub_2: ['Lounge', 'Chill Pulse'],
  stage1_1: ['Medieval Village', 'Walen'], stage1_2: ['Breton', 'Pufino'], stage1_3: ['Ballad', 'Pufino'],
  stage2_1: ['Area 16', 'Project Ex'], stage2_2: ['Arbiters Trial', 'Pufino'], stage2_3: ['Arrival', 'Aylex'],
  boss_1: ['Roar', 'Zambolino'], boss_2: ['Back To Life', 'Aylex'], boss_3: ['Adrenaline Drive', 'Aylex'],
  endboss_1: ['Metal Is Trash', 'Pufino'], endboss_2: ['Iron Pulse', 'Nebulite'], endboss_3: ['Machine Head', 'Zambolino'],
  stage3: ['Der Höllenschlund', 'Runenwächter (eigenes Stück)'], frost_1: ['Gletschertal', 'Runenwächter (eigenes Stück)'], frost_2: ['Polarlicht', 'Runenwächter (eigenes Stück)'], frostboss: ['Hrimgar', 'Runenwächter (eigenes Stück)'], wueste_1: ['Sandmeer', 'Runenwächter (eigenes Stück)'], wueste_2: ['Grabkammer', 'Runenwächter (eigenes Stück)'], wuestenboss: ['Der Skarabäuskönig', 'Runenwächter (eigenes Stück)'], pause: ['Atempause', 'Runenwächter (eigenes Stück)'], ende: ['Heimkehr', 'Runenwächter (eigenes Stück)'],
};
export const TRACKS = Object.keys(LISTS);
const players = {}; let current = null, wanted = null, unlocked = false, master = 0.55, timer = null;
try { const v = parseFloat(localStorage.getItem('runenwaechter2.musik')); if (v >= 0 && v <= 1) master = v; } catch (e) { /* egal */ }

function player(id) {
  if (!players[id]) {
    const list = LISTS[id] || [id], a = new Audio(); a.preload = 'none'; a.volume = 0; a.loop = list.length === 1;
    const p = players[id] = { a, vol: 0, list, i: Math.floor(Math.random() * list.length), fails: 0 };
    const load = () => { a.src = `assets/music/${list[p.i]}.ogg`; };
    p.next = (random) => { if (list.length > 1) p.i = random ? (p.i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length : (p.i + 1) % list.length; load(); };
    a.addEventListener('ended', () => { p.next(true);   // nach dem Ende sofort ein anderes, zufälliges Stück aus dem Pool
      if (id === current) a.play().catch(() => {}); });
    // fehlt eine Datei, geht es mit der nächsten weiter (höchstens einmal durch die Liste)
    a.addEventListener('error', () => { if (++p.fails <= list.length) { p.next(false); if (id === current) a.play().catch(() => {}); } });
    a.addEventListener('playing', () => { p.fails = 0; });
    load();
  }
  return players[id];
}
function step() {
  let busy = false;
  for (const [id, p] of Object.entries(players)) {
    const target = id === current ? 1 : 0, d = target - p.vol; if (Math.abs(d) < 0.001) { if (target === 0 && !p.a.paused) p.a.pause(); continue; }
    p.vol += Math.sign(d) * Math.min(Math.abs(d), 0.05); p.a.volume = Math.max(0, Math.min(1, p.vol * p.vol * master)); busy = true;
  }
  if (!busy) { clearInterval(timer); timer = null; }
}
// Nach dem ersten Klick oder Tastendruck darf der Browser Ton abspielen
export function unlockMusic() { if (unlocked) return; unlocked = true; if (wanted) { const w = wanted; current = null; setMusic(w); } }
// Zustand wechseln (null = Stille). restart: neu beginnen (bei mehreren Stücken wird ein anderes gelost) statt an der gemerkten Stelle weiterzuspielen
export function setMusic(id, { restart = false } = {}) {
  wanted = id; if (!unlocked || id === current) return;
  current = id;
  if (id) { const p = player(id); if (restart) { if (p.list.length > 1) p.next(true); else { try { p.a.currentTime = 0; } catch (e) { /* noch nicht geladen */ } } } p.a.play().catch(() => {}); }
  if (!timer) timer = setInterval(step, 50);
}
// Anderer Browser-Tab oder Brille abgesetzt: Musik hält an und läuft danach an derselben Stelle weiter
document.addEventListener('visibilitychange', () => {
  const p = players[current]; if (!unlocked || !p) return;
  if (!document.hidden) p.a.play().catch(() => {}); else for (const q of Object.values(players)) q.a.pause();
});
export const currentMusic = () => wanted;
// Datei, die gerade läuft (z. B. 'stage1_2'), und ihr Titel
export const currentTrack = () => { const p = players[current]; return p ? p.list[p.i] : null; };
export const trackInfo = () => { const t = currentTrack(), c = t && CREDITS[t]; return c ? { file: t, title: c[0], artist: c[1], n: players[current].list.length } : null; };
// Zum nächsten Stück des laufenden Zustands springen
export function skipTrack() { const p = players[current]; if (!p || p.list.length < 2) return false; p.next(false); p.a.play().catch(() => {}); return true; }
export function musicVolume(v) {
  if (v == null) return master;
  master = Math.max(0, Math.min(1, v)); try { localStorage.setItem('runenwaechter2.musik', String(master)); } catch (e) { /* egal */ }
  for (const p of Object.values(players)) p.a.volume = Math.max(0, Math.min(1, p.vol * p.vol * master));
  return master;
}
