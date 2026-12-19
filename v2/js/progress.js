// Spielstand, Schwierigkeitsgrade, Ebenen, Kosmetik und Erfolge.
// Alles außer den drei Start-Magiern und ihren Basiszaubern ist am Anfang gesperrt:
// Zauber kauft man im Laden mit Münzen, alles andere schalten Erfolge frei.
import { SPELLS, RARITY, CHARACTERS } from './spells.js';

// ================================================================ Schwierigkeit und Ebenen
export const DIFFS = [
  { id: 'leicht', name: 'Leicht', color: 0x7ae06a, hp: 0.75, dmg: 0.7, spawn: 0.8, coins: 1, loot: 0, lootText: 'meist gewöhnlich' },
  { id: 'mittel', name: 'Mittel', color: 0xffd23a, hp: 1, dmg: 1, spawn: 1, coins: 1.5, loot: 0.05, lootText: 'öfter selten' },
  { id: 'schwer', name: 'Schwer', color: 0xff8a3a, hp: 1.5, dmg: 1.4, spawn: 1.3, coins: 2.2, loot: 0.11, lootText: 'öfter episch' },
  { id: 'experte', name: 'Experte', color: 0xff4a5a, hp: 2.2, dmg: 1.9, spawn: 1.6, coins: 3.5, loot: 0.18, lootText: 'beste Chance auf legendär' },
];
export const LEVELS = [
  { id: 1, name: 'Offenes Grasland', sub: 'Finde den Schlüssel zum Dungeon-Tor', built: true, need: null, lat: 0.5, lon: 0.6 },
  { id: 2, name: 'Die verlassene Kohlemine', sub: 'Ein Irrgarten unter der Erde', built: false, need: ['wiese', 1], lat: 0.05, lon: 2.3 },
  { id: 3, name: 'Der Höllenschlund', sub: 'Die Lavahalle des Endbosses', built: false, need: ['grube', 1], lat: -0.45, lon: 4.2 },
];
const ELS = [['feuer', 'Feuer', 0xff7a20], ['eis', 'Eis', 0x8fe4ff], ['sturm', 'Sturm', 0x7ab8ff], ['natur', 'Natur', 0x7ae06a], ['schatten', 'Schatten', 0xa060e0], ['arkan', 'Arkan', 0xd09aff]];

// ================================================================ Kosmetik
// Aussehen der Magier (Figur im Spiegel, später Mitspieler-Figur)
export const LOOKS = {
  aldric: { skin: 0xe0a880, hair: 0x7a3a1c, beard: 'voll', hairStyle: 'kurz', height: 1.0 },
  yselda: { skin: 0xf0d2c0, hair: 0xe8eef8, beard: null, hairStyle: 'lang', height: 0.95 },
  mirela: { skin: 0xc89070, hair: 0x2a2440, beard: null, hairStyle: 'zopf', height: 0.96 },
  thorn: { skin: 0xb88a60, hair: 0x5a4a2a, beard: 'lang', hairStyle: 'wild', height: 1.03 },
  nyx: { skin: 0xd8c8d8, hair: 0x18101e, beard: null, hairStyle: 'lang', height: 0.97 },
  haendler: { skin: 0xd8a888, hair: 0xd8d8e0, beard: 'lang', hairStyle: 'kurz', height: 0.98 },
};
// Kostüme: hat = spitz | krempe | kapuze | reif | geweih | krone | maske, robe/trim/hatc = Farben, glow = leuchtender Saum
const C = (id, name, char, hat, robe, trim, hatc, need = null, x = {}) => ({ id, name, char, hat, robe, trim, hatc, need, ...x });
export const COSTUMES = [
  // je Magier: 1 Start + 3 über „Charaktertreue“
  C('aldric0', 'Glutrobe', 'aldric', 'spitz', 0xa03a20, 0xe8b040, 0x7a2a18),
  C('aldric1', 'Aschewanderer', 'aldric', 'krempe', 0x4a4444, 0xff7a20, 0x2e2a2a, ['treue_aldric', 1]),
  C('aldric2', 'Schmiedemeister', 'aldric', 'reif', 0x6a2a1a, 0xc8c8d0, 0xc9a227, ['treue_aldric', 2]),
  C('aldric3', 'Phönixornat', 'aldric', 'krone', 0xd04a18, 0xffe070, 0xffc030, ['treue_aldric', 3], { glow: 0xff8a20 }),
  C('yselda0', 'Frostgewand', 'yselda', 'spitz', 0x3a7ab8, 0xd8f0ff, 0x2a5a90),
  C('yselda1', 'Schneepelz', 'yselda', 'kapuze', 0xe8eef4, 0x8fb8d8, 0xd8e2ec, ['treue_yselda', 1]),
  C('yselda2', 'Gletscherseide', 'yselda', 'reif', 0x5ab0d0, 0xffffff, 0xc8e8ff, ['treue_yselda', 2]),
  C('yselda3', 'Winterkönigin', 'yselda', 'krone', 0x2a4a8a, 0xbfe8ff, 0xd8f4ff, ['treue_yselda', 3], { glow: 0x8fe4ff }),
  C('mirela0', 'Sturmmantel', 'mirela', 'krempe', 0x5a4ab0, 0xffe070, 0x3a2e7a),
  C('mirela1', 'Wolkenläuferin', 'mirela', 'kapuze', 0x8a9ac8, 0xffffff, 0x6a7ab0, ['treue_mirela', 1]),
  C('mirela2', 'Gewitterjägerin', 'mirela', 'spitz', 0x2a2a4a, 0x7ab8ff, 0x1c1c36, ['treue_mirela', 2]),
  C('mirela3', 'Himmelsruferin', 'mirela', 'krone', 0x4a6ad8, 0xfff0a0, 0xfff0a0, ['treue_mirela', 3], { glow: 0x9ac8ff }),
  C('thorn0', 'Hainkutte', 'thorn', 'kapuze', 0x3f7a3a, 0xb89a5a, 0x2e5a2c),
  C('thorn1', 'Mooswanderer', 'thorn', 'krempe', 0x5a6a3a, 0x8a5a30, 0x4a5a2a, ['treue_thorn', 1]),
  C('thorn2', 'Hirschhüter', 'thorn', 'geweih', 0x6a4a2a, 0xd8c890, 0x5a3e24, ['treue_thorn', 2]),
  C('thorn3', 'Waldkönig', 'thorn', 'geweih', 0x2a5a2a, 0xffd870, 0x244a24, ['treue_thorn', 3], { glow: 0x9aff6a }),
  C('nyx0', 'Schattentuch', 'nyx', 'kapuze', 0x3a2456, 0x9a70d0, 0x2a1840),
  C('nyx1', 'Nachtfalter', 'nyx', 'maske', 0x1c1826, 0x7a5ab0, 0x141018, ['treue_nyx', 1]),
  C('nyx2', 'Mondsichel', 'nyx', 'reif', 0x2a2a4a, 0xd8d8f0, 0xd8d8f0, ['treue_nyx', 2]),
  C('nyx3', 'Leerenweberin', 'nyx', 'krone', 0x140c1c, 0xc040ff, 0x8a3ad8, ['treue_nyx', 3], { glow: 0xb050ff }),
  // für alle Magier
  C('wiesenlaeufer', 'Wiesenläufer', null, 'krempe', 0x6a9a4a, 0xf0e0a0, 0x8a6a3a, ['wiese', 3]),
  C('graslandfuerst', 'Graslandfürst', null, 'krone', 0x3a7a3a, 0xffd870, 0xffd870, ['wiese', 4]),
  C('kumpel', 'Grubenkittel', null, 'kapuze', 0x4a4a52, 0xffb040, 0x3a3a40, ['grube', 2]),
  C('steiger', 'Steigerrock', null, 'krempe', 0x2a2e36, 0xc8c8d0, 0x1e2026, ['grube', 3]),
  C('kohlefuerst', 'Kohlefürst', null, 'krone', 0x16161c, 0x5ad8c0, 0x5ad8c0, ['grube', 4], { glow: 0x5ad8c0 }),
  C('russrobe', 'Rußrobe', null, 'kapuze', 0x3a1c16, 0xff6a20, 0x2a1410, ['hoelle', 1]),
  C('lavaornat', 'Lavaornat', null, 'geweih', 0x5a1408, 0xffa020, 0x3a0c04, ['hoelle', 3], { glow: 0xff5a10 }),
  C('hoellenfuerst', 'Höllenfürst', null, 'krone', 0x1c0808, 0xff3a10, 0xff3a10, ['hoelle', 4], { glow: 0xff3a10 }),
  C('marathoni', 'Dauerläufer', null, 'reif', 0x7a5a8a, 0xffe2a0, 0xffe2a0, ['marathon', 3]),
  C('geist', 'Geist', null, 'kapuze', 0xd8e8f0, 0xffffff, 0xe8f4fa, ['unberuehrt', 3], { glow: 0xbfe8ff, ghost: true }),
  C('nebelmantel', 'Nebelmantel', null, 'kapuze', 0x8a94a0, 0xc8d0d8, 0x7a848e, ['nebel', 1]),
  C('flickenrobe', 'Flickenrobe', null, 'krempe', 0x7a5a3a, 0xb04a3a, 0x5a4428, ['ueberleben', 1]),
  C('kaufmann', 'Kaufmannsrock', null, 'krempe', 0x6a3a5a, 0xd8b040, 0x4a2840, ['goldrausch', 1]),
  C('goldsaum', 'Goldsaum', null, 'spitz', 0x2a2a3a, 0xffc830, 0x2a2a3a, ['goldrausch', 2]),
  C('schatzmeister', 'Schatzmeister', null, 'reif', 0x5a1c2a, 0xffc830, 0xffc830, ['goldrausch', 3]),
  C('koenigsornat', 'Königsornat', null, 'krone', 0x7a1428, 0xffd850, 0xffd850, ['goldrausch', 4], { glow: 0xffd850 }),
  C('gefaehrten', 'Gefährtenmantel', null, 'spitz', 0x3a5a8a, 0xf0f0f0, 0x8a3a3a, ['gefaehrten', 3]),
  ...ELS.map(([el, n, col]) => C('el_' + el, n + 'ornat', null, el === 'natur' ? 'geweih' : el === 'schatten' ? 'maske' : 'spitz', dark(col, 0.45), col, dark(col, 0.3), ['el_' + el, 3], { glow: col })),
];
function dark(c, k) { return (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k); }

const I = (id, name, need, x = {}) => ({ id, name, need, ...x });
export const WANDS = [
  I('lehrling', 'Lehrlingsstab', null, { model: 'Stab_Lehrling', glow: 0xb48cff }),
  I('wurzelholz', 'Wurzelholz', ['bosstoeter', 1], { model: 'Stab_Wurzelholz', glow: 0x6aff9a }),
  I('elfenbein', 'Elfenbein', ['bosstoeter', 2], { model: 'Stab_Elfenbein', glow: 0x7ad8ff }),
  I('knochen', 'Knochenstab', ['bosstoeter', 3], { model: 'Stab_Knochen', glow: 0xff4a3a }),
  I('drachenhorn', 'Drachenhorn', ['bosstoeter', 4], { model: 'Stab_Drachenhorn', glow: 0xff8a20 }),
  I('gold', 'Goldener Zauberstab', ['marathon', 4], { model: 'Stab_Gold', glow: 0xfff2c0 }),
  I('urholz', 'Urholz', ['purist', 3], { model: 'Stab_Urholz', glow: 0x9aff5a }),
  I('sternenholz', 'Sternenholz', ['vollesbuch', 1], { model: 'Stab_Sternenholz', glow: 0xd8e8ff }),
  I('falkenfeder', 'Falkenfeder', ['scharfschuetze', 2], { model: 'Stab_Falkenfeder', glow: 0xffc04a }),
];
// Stabanhänger: shape bestimmt die kleine Figur am Griff
export const CHARMS = [
  I('zahn', 'Wolfszahn', ['jaeger', 1], { shape: 'zahn', color: 0xf0ead8 }),
  I('seide', 'Spinnenseide', ['jaeger', 2], { shape: 'kugel', color: 0xe8e8f0 }),
  I('stachel', 'Wespenstachel', ['jaeger', 3], { shape: 'zahn', color: 0xf0c020 }),
  I('schuppe', 'Natternschuppe', ['jaeger', 4], { shape: 'scheibe', color: 0x4ab86a }),
  I('klaue', 'Drachenklaue', ['jaeger', 5], { shape: 'zahn', color: 0x2a1c1c, glow: 0xff5a10 }),
  I('sanduhr', 'Sanduhr', ['wettlauf', 3], { shape: 'sanduhr', color: 0xe8c880 }),
  I('korken', 'Unberührter Korken', ['trankveraechter', 1], { shape: 'zylinder', color: 0xb08850 }),
  I('laeufer', 'Läuferband', ['marathon', 2], { shape: 'ring', color: 0xd04a4a }),
  I('herz', 'Lebensfunke', ['lebensretter', 1], { shape: 'kugel', color: 0xff5a7a, glow: 0xff5a7a }),
  I('engel', 'Schutzfeder', ['lebensretter', 3], { shape: 'feder', color: 0xffffff, glow: 0xfff0c0 }),
  I('muenze', 'Glücksmünze', ['schatzsucher', 1], { shape: 'scheibe', color: 0xffc830 }),
  I('schluessel', 'Dietrich', ['schatzsucher', 2], { shape: 'schluessel', color: 0xc8c8d0 }),
  I('kelch', 'Kleiner Kelch', ['schatzsucher', 3], { shape: 'sanduhr', color: 0xffd850 }),
  I('feder', 'Schreibfeder', ['zeichner', 1], { shape: 'feder', color: 0x4a6ad8 }),
  I('tinte', 'Tintenfass', ['zeichner', 2], { shape: 'zylinder', color: 0x1c1c3a }),
  I('runenstein', 'Runenstein', ['zeichner', 3], { shape: 'kristall', color: 0x8a8a9a, glow: 0xb48cff }),
  I('grubenlampe', 'Grubenlampe', ['kartograf', 1], { shape: 'laterne', color: 0x5a4a2a, glow: 0xffc04a }),
  ...ELS.map(([el, n, col]) => I('kr_' + el, n + 'kristall', ['el_' + el, 1], { shape: 'kristall', color: col, glow: col })),
];
// Leuchtspuren beim Zeichnen: color null = Weiß, beim Einrasten immer die Zauberfarbe
export const TRAILS = [
  I('standard', 'Lichtspur', null, { color: 0xffffff, size: 0.03 }),
  I('glut', 'Glutspur', ['marathon', 1], { color: 0xffa050, size: 0.034, spark: 0xff6a20 }),
  I('gold', 'Goldspur', ['legendaer', 1], { color: 0xffd860, size: 0.034 }),
  I('sternenstaub', 'Sternenstaub', ['legendaer', 2], { color: 0xd8e8ff, size: 0.03, spark: 0xffffff }),
  I('komet', 'Kometenschweif', ['legendaer', 3], { color: 0x9ad8ff, size: 0.045, spark: 0x60b0ff }),
  I('funken', 'Funkenspur', ['kette', 1], { color: 0xfff0a0, size: 0.03, spark: 0xffe060 }),
  I('blitz', 'Blitzspur', ['kette', 3], { color: 0xa0c8ff, size: 0.036, spark: 0xffffff }),
  I('silber', 'Silberspur', ['makellos', 1], { color: 0xdde4f0, size: 0.026 }),
  I('rune', 'Runenspur', ['makellos', 2], { color: 0xc8a0ff, size: 0.04, spark: 0xb48cff }),
];
// Wer welchen Magier freischaltet
export const CHAR_NEED = { thorn: ['wiese', 2], nyx: ['hoelle', 2] };

// ================================================================ Erfolge
// stat = Zähler im Profil, tiers = Schwellen. Ein Erfolg ist immer EIN Eintrag, der sich Stufe für Stufe erweitert.
const DN = ['Leicht', 'Mittel', 'Schwer', 'Experte'];
const A = (id, name, desc, stat, tiers, x = {}) => ({ id, name, desc, stat, tiers, ...x });
export const ACHIEVEMENTS = [
  A('jaeger', 'Kreaturenjäger', 'Gegner besiegt', 'kills', [100, 500, 1500, 4000, 10000]),
  A('bosstoeter', 'Bosstöter', 'Bosse besiegt', 'bossKills', [1, 10, 30, 75]),
  A('wiese', 'Wiesenwanderer', 'Ebene 1 abgeschlossen', 'lvl1', [1, 2, 3, 4], { labels: DN }),
  A('grube', 'Grubenlicht', 'Ebene 2 abgeschlossen', 'lvl2', [1, 2, 3, 4], { labels: DN }),
  A('hoelle', 'Höllenbezwinger', 'Ebene 3 abgeschlossen', 'lvl3', [1, 2, 3, 4], { labels: DN }),
  A('marathon', 'Marathon', 'Alle 3 Ebenen in einem Run', 'marathon', [1, 2, 3, 4], { labels: DN }),
  A('unberuehrt', 'Unberührt', 'Verschiedene Ebenen ohne Schaden abgeschlossen', 'flawless', [1, 2, 3]),
  A('wettlauf', 'Wettlauf', 'Eine Ebene abgeschlossen in unter', 'speed', [1, 2, 3], { labels: ['8 Minuten', '6 Minuten', '4 Minuten'] }),
  A('nebel', 'Nebelläufer', 'Einen Boss im Nebel besiegt', 'nebel', [1]),
  A('purist', 'Purist', 'Eine Ebene nur mit Basiszaubern abgeschlossen', 'purist', [1, 2, 3], { labels: DN.slice(1) }),
  A('trankveraechter', 'Trankverächter', 'Ebene 3 ohne Heiltrank abgeschlossen', 'noPotion3', [1]),
  A('ueberleben', 'Überlebenskünstler', 'Eine Ebene mit höchstens 10 % Leben abgeschlossen', 'survivor', [1]),
  A('sammler', 'Sammler', 'Zauber im Laden freigeschaltet', 'shopSpells', [5, 15, 30], { perks: ['5 % Rabatt im Laden', '10 % Rabatt im Laden', '15 % Rabatt im Laden'] }),
  A('goldrausch', 'Goldrausch', 'Münzen insgesamt verdient', 'coinsEarned', [1000, 5000, 20000, 50000]),
  A('legendaer', 'Legendär', 'Legendäre Zauber gefunden', 'legendFound', [1, 10, 25]),
  A('vollesbuch', 'Volles Buch', 'Eine Ebene mit 4 legendären Zaubern abgeschlossen', 'fullBook', [1]),
  ...ELS.map(([el, n]) => A('el_' + el, `Meister: ${n}`, `Gegner mit ${n}zaubern besiegt`, 'el_' + el, [250, 1000, 3000])),
  ...['aldric', 'yselda', 'mirela', 'thorn', 'nyx'].map(c => A('treue_' + c, `Treue: ${c[0].toUpperCase() + c.slice(1)}`, `Ebenen als ${c[0].toUpperCase() + c.slice(1)} abgeschlossen`, 'char_' + c, [5, 20, 50])),
  A('lebensretter', 'Lebensretter', 'Mitspieler wiederbelebt', 'revives', [5, 25, 100]),
  A('gefaehrten', 'Gefährten', 'Ebenen zu viert abgeschlossen', 'coop4', [1, 10, 50]),
  A('schatzsucher', 'Schatzsucher', 'Truhen geplündert', 'chests', [25, 100, 400]),
  A('kette', 'Kettenreaktion', 'Gegner mit einem einzigen Zauber besiegt', 'chain', [5, 8, 12]),
  A('scharfschuetze', 'Scharfschütze', 'Treffer aus über 30 m Entfernung', 'sniper', [10, 100]),
  A('zeichner', 'Zeichenkünstler', 'Zauber gewirkt', 'casts', [500, 5000, 25000]),
  A('makellos', 'Makellose Rune', 'Sehr sauber gezeichnete Zauber', 'clean', [50, 500]),
  A('kartograf', 'Kartograf', 'Alle Sackgassen der Mine erkundet', 'kartograf', [1]),
];
const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

// Was eine Stufe freischaltet (aus den need-Angaben der Dinge zusammengesucht)
const REWARDS = {};
const addReward = (need, text) => { if (!need) return; (REWARDS[need[0] + ':' + need[1]] ||= []).push(text); };
for (const c of COSTUMES) addReward(c.need, `Kostüm „${c.name}“`);
for (const w of WANDS) addReward(w.need, `Zauberstab „${w.name}“`);
for (const c of CHARMS) addReward(c.need, `Anhänger „${c.name}“`);
for (const t of TRAILS) addReward(t.need, `Leuchtspur „${t.name}“`);
for (const [c, need] of Object.entries(CHAR_NEED)) addReward(need, `Magier ${CHARACTERS.find(x => x.id === c)?.name || c}`);
for (const l of LEVELS) addReward(l.need, `Zugang zu Ebene ${l.id}`);
for (const a of ACHIEVEMENTS) (a.perks || []).forEach((p, i) => addReward([a.id, i + 1], p));
// Stufen ohne Gegenstand geben Münzen
export const tierCoins = (a, tier) => REWARDS[a.id + ':' + tier] ? 0 : 100 * tier;
export const tierReward = (a, tier) => REWARDS[a.id + ':' + tier]?.join(', ') || `${tierCoins(a, tier)} Münzen`;
export const tierLabel = (a, tier) => a.labels ? a.labels[tier - 1] : a.tiers[tier - 1].toLocaleString('de-DE');

// ================================================================ Spielstand
const KEY = 'runenwaechter2.profil';
function load() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { p = {}; }
  const out = { v: 2, coins: 0, char: 'aldric', costume: {}, wand: 'lehrling', charm: null, trail: 'standard', start: [null, null], shop: {}, stats: {}, ach: {}, best: {}, diff: 0, level: 1, ...p };
  // Stand aus der Vorschau von Phase 1 übernehmen
  if (!p.v) { out.stats = { kills: p.kills || 0, casts: p.casts || 0, runs: p.runs || 0, wins: p.wins || 0, coinsEarned: p.coins || 0 }; for (const k of ['kills', 'casts', 'runs', 'wins']) delete out[k]; }
  return out;
}
export const profile = load();
export function saveProfile() { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch (e) { /* egal */ } }
export function resetProfile() { try { localStorage.removeItem(KEY); } catch (e) { /* egal */ } for (const k of Object.keys(profile)) delete profile[k]; Object.assign(profile, load()); }

export const stat = (k) => profile.stats[k] || 0;
export const addStat = (k, n = 1) => { profile.stats[k] = (profile.stats[k] || 0) + n; };
export const maxStat = (k, v) => { if (v > (profile.stats[k] || 0)) profile.stats[k] = v; };

export function tierOf(a) { const v = stat(a.stat); let t = 0; while (t < a.tiers.length && v >= a.tiers[t]) t++; return t; }
export const hasTier = (need) => !need || (ACH[need[0]] ? tierOf(ACH[need[0]]) >= need[1] : false);
export const needText = (need) => { const a = ACH[need[0]]; return a ? `Erfolg „${a.name}“ – Stufe ${need[1]}: ${a.desc} ${a.labels ? '(' + tierLabel(a, need[1]) + ')' : tierLabel(a, need[1])}` : ''; };
export const charUnlocked = (id) => hasTier(CHAR_NEED[id]);
export const levelUnlocked = (l) => hasTier(l.need);

// Neu erreichte Stufen: gibt [{ a, tier, reward }] zurück, zahlt Münzen aus und merkt sich den Stand
export function collectAchievements() {
  const out = [];
  for (const a of ACHIEVEMENTS) {
    const t = tierOf(a), seen = profile.ach[a.id] || 0;
    for (let i = seen + 1; i <= t; i++) { const c = tierCoins(a, i); if (c) { profile.coins += c; addStat('coinsEarned', c); } out.push({ a, tier: i, reward: tierReward(a, i) }); }
    if (t > seen) profile.ach[a.id] = t;
  }
  return out;
}

// ---- Laden
export const discount = () => [0, 0.05, 0.1, 0.15][tierOf(ACH.sammler)];
export const shopLevel = (id) => profile.shop[id] ?? -1;                 // höchste gekaufte Seltenheit, -1 = gesperrt
export const shopPrice = (id) => { const n = shopLevel(id) + 1; return n > 3 ? null : Math.round(RARITY[n].price * (1 - discount()) / 5) * 5; };
export function buySpell(id) {
  const price = shopPrice(id); if (price == null || profile.coins < price) return false;
  profile.coins -= price; profile.shop[id] = shopLevel(id) + 1;
  profile.stats.shopSpells = Object.keys(profile.shop).length;
  saveProfile(); return true;
}
// Startzauber aus dem Zimmer: höchstens zwei, in der gekauften Seltenheit, höchstens Episch (Legendäres gibt es nur als Fund)
export const startRarity = (id) => Math.min(2, shopLevel(id));
export function startSlots() { return profile.start.map(id => (id && SPELLS[id] && shopLevel(id) >= 0) ? { id, rarity: startRarity(id) } : null); }

// ---- Ausrüstung
export const costumesFor = (charId) => COSTUMES.filter(c => !c.char || c.char === charId);
export function currentCostume(charId = profile.char) { const id = profile.costume[charId]; const c = COSTUMES.find(x => x.id === id && (!x.char || x.char === charId)); return c && hasTier(c.need) ? c : COSTUMES.find(x => x.char === charId); }
export const currentWand = () => { const w = WANDS.find(x => x.id === profile.wand); return w && hasTier(w.need) ? w : WANDS[0]; };
export const currentCharm = () => { const c = CHARMS.find(x => x.id === profile.charm); return c && hasTier(c.need) ? c : null; };
export const currentTrail = () => { const t = TRAILS.find(x => x.id === profile.trail); return t && hasTier(t.need) ? t : TRAILS[0]; };

// ---- Abschluss einer Ebene: Statistik fortschreiben. r = { level, diff, time, win, coins, noDamage, potions, onlyBase, hpFrac, legendSlots, players, fogBoss }
export function recordRun(r) {
  addStat('runs');
  if (r.coins > 0) { profile.coins += r.coins; addStat('coinsEarned', r.coins); }
  if (!r.win) return;
  addStat('wins'); addStat('char_' + profile.char);
  maxStat('lvl' + r.level, r.diff + 1);
  if (r.noDamage) { const m = (profile.stats.flawlessMask || 0) | (1 << r.level); profile.stats.flawlessMask = m; profile.stats.flawless = [1, 2, 3].filter(l => m & (1 << l)).length; }
  maxStat('speed', r.time <= 240 ? 3 : r.time <= 360 ? 2 : r.time <= 480 ? 1 : 0);
  if (r.onlyBase && r.diff >= 1) maxStat('purist', r.diff);
  if (r.level === 3 && r.potions === 0) maxStat('noPotion3', 1);
  if (r.hpFrac <= 0.1) maxStat('survivor', 1);
  if (r.legendSlots >= 4) maxStat('fullBook', 1);
  if (r.players >= 4) addStat('coop4');
  if (r.fogBoss) maxStat('nebel', 1);
  const key = r.level + ':' + r.diff; if (!profile.best[key] || r.time < profile.best[key]) profile.best[key] = r.time;
}
