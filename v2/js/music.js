// Musik: je Zustand ein eigenes Stück (Menü, Schloss, Ebenen, Bosse, Pause, Ende) mit weichem Überblenden.
// Die Stücke liegen als Dateien in assets/music/<name>.ogg und laufen in Schleife. Ein ausgeblendetes Stück merkt sich
// seine Stelle, damit es nach Pause oder Bosskampf dort weiterläuft.
export const TRACKS = ['menu', 'hub', 'stage1', 'stage2', 'stage3', 'boss1', 'boss2', 'boss3', 'pause', 'ende'];
const players = {}; let current = null, wanted = null, unlocked = false, master = 0.55, timer = null;
try { const v = parseFloat(localStorage.getItem('runenwaechter2.musik')); if (v >= 0 && v <= 1) master = v; } catch (e) { /* egal */ }

function player(id) {
  if (!players[id]) { const a = new Audio(`assets/music/${id}.ogg`); a.loop = true; a.preload = 'none'; a.volume = 0; a.addEventListener('error', () => { players[id].broken = true; }); players[id] = { a, vol: 0, broken: false }; }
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
// Stück wechseln (null = Stille). restart: von vorn beginnen statt an der gemerkten Stelle weiterzuspielen
export function setMusic(id, { restart = false } = {}) {
  wanted = id; if (!unlocked || id === current) return;
  current = id;
  if (id) { const p = player(id); if (!p.broken) { if (restart) { try { p.a.currentTime = 0; } catch (e) { /* noch nicht geladen */ } } p.a.play().catch(() => {}); } }
  if (!timer) timer = setInterval(step, 50);
}
export const currentMusic = () => wanted;
export function musicVolume(v) { if (v == null) return master; master = Math.max(0, Math.min(1, v)); try { localStorage.setItem('runenwaechter2.musik', String(master)); } catch (e) { /* egal */ } for (const p of Object.values(players)) p.a.volume = Math.max(0, Math.min(1, p.vol * p.vol * master)); return master; }
