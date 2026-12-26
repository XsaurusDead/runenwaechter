// Spielstand, Schwierigkeitsgrade, Ebenen, Kosmetik und Erfolge.
// Alles außer den drei Start-Magiern und ihren Basiszaubern ist am Anfang gesperrt:
// Zauber kauft man im Laden mit Münzen, alles andere schalten Erfolge frei.
import { SPELLS, UPGRADES, CHARACTERS, GOETTLICH } from './spells.js';
import { PRUNK } from './prunkdaten.js';

// ================================================================ Schwierigkeit und Ebenen
// loot = Faktor auf die Chancen für seltene, epische und legendäre Zauber
// ruhe: Pausen und Ansagen der Gegner (größer = gemächlicher), tempo: Laufgeschwindigkeit, zugleich: so viele greifen einen Spieler gleichzeitig an,
// stufe: Bosse kennen mit jeder Stufe mehr eigene Angriffe (bosse.js, Feld s) ·
// heil/heilPause: Lebensregeneration je Sekunde und Wartezeit nach einem Treffer, mana: Manaregeneration, traenke/manaTraenke: Vorrat zu Beginn
export const DIFFS = [
  { id: 'leicht', stufe: 0, name: 'Leicht', color: 0x7ae06a, hp: 0.55, dmg: 0.45, spawn: 0.65, ruhe: 1.5, tempo: 0.88, zugleich: 2, heil: 2.6, heilPause: 3, mana: 5.5, traenke: 2, manaTraenke: 1, coins: 1, loot: 1, lootText: 'Grundchance' },
  { id: 'mittel', stufe: 1, name: 'Mittel', color: 0xffd23a, hp: 0.85, dmg: 0.75, spawn: 0.9, ruhe: 1.15, tempo: 0.95, zugleich: 3, heil: 1.7, heilPause: 4, mana: 4.6, traenke: 1, manaTraenke: 0, coins: 1.5, loot: 1.25, lootText: 'Chance ×1,25' },
  { id: 'schwer', stufe: 2, name: 'Schwer', color: 0xff8a3a, hp: 1.25, dmg: 1.15, spawn: 1.15, ruhe: 1, tempo: 1, zugleich: 5, heil: 1.2, heilPause: 5, mana: 4, traenke: 1, manaTraenke: 0, coins: 2.2, loot: 1.5, lootText: 'Chance ×1,5' },
  { id: 'experte', stufe: 3, name: 'Experte', color: 0xff4a5a, hp: 1.8, dmg: 1.6, spawn: 1.4, ruhe: 0.9, tempo: 1.05, zugleich: 9, heil: 1, heilPause: 6, mana: 4, traenke: 1, manaTraenke: 0, coins: 3.5, loot: 2, lootText: 'Chance ×2' },
];
export const LEVELS = [
  { id: 1, name: 'Offenes Grasland', sub: 'Finde den Schlüssel zum Portal', built: true, need: null, lat: 0.5, lon: 0.6 },
  { id: 2, name: 'Das Frostschloss', sub: 'Gletschertal mit dem Schloss aus Eis', built: false, need: ['wiese', 1], lat: 0.859, lon: 4.301 },
  { id: 3, name: 'Die verlassene Kohlemine', sub: 'Bergmannsstadt und Irrgarten unter der Erde', built: false, need: ['frost', 1], lat: 0.05, lon: 2.3 },
  { id: 4, name: 'Die versunkene Wüste', sub: 'Oasenstadt und Pyramiden in einer riesigen Höhle', built: false, need: ['grube', 1], lat: -0.706, lon: 5.676 },
  { id: 5, name: 'Der Höllenschlund', sub: 'Die Schwarze Festung des Lavadrachen', built: false, need: ['wueste', 1], lat: -0.45, lon: 4.2 },
];
const ELS = [['feuer', 'Feuer', 0xff7a20], ['eis', 'Eis', 0x8fe4ff], ['sturm', 'Sturm', 0x7ab8ff], ['natur', 'Natur', 0x7ae06a], ['schatten', 'Schatten', 0xa060e0], ['arkan', 'Arkan', 0xd09aff]];

// ================================================================ Kosmetik
// Aussehen des Händlers (selbst erzeugte Figur, siehe wizard.js)
export const LOOKS = { haendler: { skin: 0xd8a888, hair: 0xd8d8e0, beard: 'lang', hairStyle: 'kurz', height: 0.98 } };
// Skins der Magier: je Figur sechs fertige Modelle. Der erste ist der Grundlook, die übrigen kauft man im Skin-Laden.
// [Magier, Skin, Platz, Farbe, Akzent]
const SKIN_ROWS = [
  ['aldren', 'Saphir', 1, '#3159b0', '#59eaff'],
  ['aldren', 'Granat', 2, '#b62448', '#ffd83a'],
  ['aldren', 'Jade', 3, '#24714b', '#68ffbd'],
  ['aldren', 'Amethyst', 4, '#713dab', '#f593ff'],
  ['aldren', 'Bernstein', 5, '#d87728', '#6effee'],
  ['aldren', 'Perlmutt', 6, '#ebe2fc', '#fc69ec'],
  ['brann', 'Bernstein', 1, '#d87728', '#6effee'],
  ['brann', 'Smaragd', 2, '#078a88', '#56ffff'],
  ['brann', 'Saphir', 3, '#3159b0', '#59eaff'],
  ['brann', 'Glut', 4, '#b42e24', '#ffcb19'],
  ['brann', 'Onyx', 5, '#302842', '#c07cff'],
  ['brann', 'Perlmutt', 6, '#ebe2fc', '#fc69ec'],
  ['corvin', 'Onyx', 1, '#302842', '#c07cff'],
  ['corvin', 'Smaragd', 2, '#078a88', '#56ffff'],
  ['corvin', 'Granat', 3, '#b62448', '#ffd83a'],
  ['corvin', 'Perlmutt', 4, '#ebe2fc', '#fc69ec'],
  ['corvin', 'Bernstein', 5, '#d87728', '#6effee'],
  ['corvin', 'Saphir', 6, '#3159b0', '#59eaff'],
  ['kael', 'Glut', 1, '#b42e24', '#ffcb19'],
  ['kael', 'Obsidian', 2, '#383043', '#ff4b14'],
  ['kael', 'Eisblau', 3, '#51b5d7', '#71fdff'],
  ['kael', 'Jade', 4, '#24714b', '#68ffbd'],
  ['kael', 'Amethyst', 5, '#713dab', '#f593ff'],
  ['kael', 'Elfenbein', 6, '#f6dfad', '#3fffe8'],
  ['naia', 'Smaragd', 1, '#078a88', '#56ffff'],
  ['naia', 'Granat', 2, '#b62448', '#ffd83a'],
  ['naia', 'Elfenbein', 3, '#f6dfad', '#3fffe8'],
  ['naia', 'Pflaume', 4, '#912969', '#fc86ff'],
  ['naia', 'Saphir', 5, '#3159b0', '#59eaff'],
  ['naia', 'Sakura', 6, '#ef7899', '#ff72c5'],
  ['niva', 'Eisblau', 1, '#51b5d7', '#71fdff'],
  ['niva', 'Saphir', 2, '#3159b0', '#59eaff'],
  ['niva', 'Sakura', 3, '#ef7899', '#ff72c5'],
  ['niva', 'Granat', 4, '#b62448', '#ffd83a'],
  ['niva', 'Onyx', 5, '#302842', '#c07cff'],
  ['niva', 'Smaragd', 6, '#078a88', '#56ffff'],
  ['orin', 'Elfenbein', 1, '#f6dfad', '#3fffe8'],
  ['orin', 'Onyx', 2, '#302842', '#c07cff'],
  ['orin', 'Glut', 3, '#b42e24', '#ffcb19'],
  ['orin', 'Eisblau', 4, '#51b5d7', '#71fdff'],
  ['orin', 'Jade', 5, '#24714b', '#68ffbd'],
  ['orin', 'Pflaume', 6, '#912969', '#fc86ff'],
  ['sylva', 'Jade', 1, '#24714b', '#68ffbd'],
  ['sylva', 'Sakura', 2, '#ef7899', '#ff72c5'],
  ['sylva', 'Bernstein', 3, '#d87728', '#6effee'],
  ['sylva', 'Eisblau', 4, '#51b5d7', '#71fdff'],
  ['sylva', 'Pflaume', 5, '#912969', '#fc86ff'],
  ['sylva', 'Obsidian', 6, '#383043', '#ff4b14'],
  ['tiko', 'Granat', 1, '#b62448', '#ffd83a'],
  ['tiko', 'Saphir', 2, '#3159b0', '#59eaff'],
  ['tiko', 'Jade', 3, '#24714b', '#68ffbd'],
  ['tiko', 'Sakura', 4, '#ef7899', '#ff72c5'],
  ['tiko', 'Elfenbein', 5, '#f6dfad', '#3fffe8'],
  ['tiko', 'Obsidian', 6, '#383043', '#ff4b14'],
  ['vesper', 'Amethyst', 1, '#713dab', '#f593ff'],
  ['vesper', 'Sakura', 2, '#ef7899', '#ff72c5'],
  ['vesper', 'Smaragd', 3, '#078a88', '#56ffff'],
  ['vesper', 'Glut', 4, '#b42e24', '#ffcb19'],
  ['vesper', 'Perlmutt', 5, '#ebe2fc', '#fc69ec'],
  ['vesper', 'Obsidian', 6, '#383043', '#ff4b14'],
];
export const SKIN_PRICE = [0, 0, 300, 500, 800, 1200, 2000]; // nach Platz
// Stufe je Platz: Name und Farbe im Skin-Laden
export const SKIN_STUFE = [null, { name: 'Grundlook', farbe: '#b8c4d4' }, { name: 'Selten', farbe: '#4a9aff' }, { name: 'Episch', farbe: '#b868ff' }, { name: 'Mythisch', farbe: '#ff4f86' }, { name: 'Legendär', farbe: '#ffb82e' }, { name: 'Göttlich', farbe: '#7dfff0' }];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const SKINS = SKIN_ROWS.map(([char, name, slot, color, accent]) => ({ id: char + ':' + name, char, name, slot, color, accent, price: SKIN_PRICE[slot], file: `assets/mages/${cap(char)}/${cap(char)}_${name}.glb`, prunk: PRUNK[`${cap(char)}_${name}`] ? `${cap(char)}_${name}` : null, titel: PRUNK[`${cap(char)}_${name}`]?.titel || name, text: PRUNK[`${cap(char)}_${name}`]?.text || '' }));

// preis: wer den Erfolg nicht abwarten will, kauft das Stück bei Olwin mit Münzen
const I = (id, name, need, x = {}) => ({ id, name, need, preis: 0, ...x });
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
  // Stabwerkstatt des Projektinhabers (je ein GLB unter assets/staebe/, beim Start geladen)
  ...[['eisbruch', 'Eisbruch', ['frost', 1], 0x9cefff], ['feuerschwinge', 'Feuerschwinge', ['hoelle', 1], 0xff4b11], ['donnerkeil', 'Donnerkeil', ['el_sturm', 1], 0xffeb38],
    ['jadekobra', 'Jadekobra', ['el_natur', 1], 0x95ff36], ['nachtwache', 'Nachtwache', ['el_schatten', 1], 0xc454ff], ['mondweber', 'Mondweber', ['nebel', 1], 0x57ceff],
    ['kirschklang', 'Kirschklang', ['wiese', 2], 0xff8da9], ['rosenhain', 'Rosenhain', ['schatzsucher', 1], 0xff487b], ['flutkrone', 'Flutkrone', ['wettlauf', 1], 0x36fce6],
    ['sonnenwerk', 'Sonnenwerk', ['goldrausch', 2], 0xff9e14]].map(([id, name, need, glow]) => I(id, name, need, { model: 'Stab_' + name, glow, kit: `assets/staebe/Stab_${name}.glb` })),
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
// Preise beim Stabmacher: je höher die Erfolgsstufe, desto teurer
for (const [liste, p] of [[WANDS, [600, 1000, 1600, 2400, 2400]], [CHARMS, [150, 250, 400, 600, 800]], [TRAILS, [300, 550, 850, 1200, 1200]]]) for (const x of liste) if (x.need) x.preis = p[x.need[1] - 1];
// Wer welchen Magier freischaltet
export const CHAR_NEED = { tiko: ['wiese', 2], brann: ['grube', 1], corvin: ['grube', 2], naia: ['schatzsucher', 1], orin: ['hoelle', 1], vesper: ['hoelle', 2] };

// ================================================================ Erfolge
// stat = Zähler im Profil, tiers = Schwellen. Ein Erfolg ist immer EIN Eintrag, der sich Stufe für Stufe erweitert.
const DN = ['Leicht', 'Mittel', 'Schwer', 'Experte'];
const A = (id, name, desc, stat, tiers, x = {}) => ({ id, name, desc, stat, tiers, ...x });
export const ACHIEVEMENTS = [
  A('jaeger', 'Kreaturenjäger', 'Gegner besiegt', 'kills', [100, 500, 1500, 4000, 10000]),
  A('bosstoeter', 'Bosstöter', 'Bosse besiegt', 'bossKills', [1, 10, 30, 75]),
  A('wiese', 'Wiesenwanderer', 'Ebene 1 abgeschlossen', 'lvl1', [1, 2, 3, 4], { labels: DN }),
  A('frost', 'Frostbrecher', 'Ebene 2 abgeschlossen', 'lvl2', [1, 2, 3, 4], { labels: DN }),
  A('grube', 'Grubenlicht', 'Ebene 3 abgeschlossen', 'lvl3', [1, 2, 3, 4], { labels: DN }),
  A('wueste', 'Grabräuber', 'Ebene 4 abgeschlossen', 'lvl4', [1, 2, 3, 4], { labels: DN }),
  A('hoelle', 'Höllenbezwinger', 'Ebene 5 abgeschlossen', 'lvl5', [1, 2, 3, 4], { labels: DN }),
  A('marathon', 'Marathon', 'Alle 5 Ebenen in einem Run', 'marathon', [1, 2, 3, 4], { labels: DN }),
  A('unberuehrt', 'Unberührt', 'Verschiedene Ebenen ohne Schaden abgeschlossen', 'flawless', [1, 2, 3, 4, 5]),
  A('wettlauf', 'Wettlauf', 'Eine Ebene abgeschlossen in unter', 'speed', [1, 2, 3], { labels: ['8 Minuten', '6 Minuten', '4 Minuten'] }),
  A('nebel', 'Nebelläufer', 'Einen Boss im Nebel besiegt', 'nebel', [1]),
  A('purist', 'Purist', 'Eine Ebene nur mit Basiszaubern abgeschlossen', 'purist', [1, 2, 3], { labels: DN.slice(1) }),
  A('trankveraechter', 'Trankverächter', 'Ebene 5 ohne Heiltrank abgeschlossen', 'noPotion5', [1]),
  A('ueberleben', 'Überlebenskünstler', 'Eine Ebene mit höchstens 10 % Leben abgeschlossen', 'survivor', [1]),
  A('sammler', 'Sammler', 'Zauber im Laden freigeschaltet', 'shopSpells', [5, 15, 30], { perks: ['5 % Rabatt im Laden', '10 % Rabatt im Laden', '15 % Rabatt im Laden'] }),
  A('goldrausch', 'Goldrausch', 'Münzen insgesamt verdient', 'coinsEarned', [1000, 5000, 20000, 50000]),
  A('legendaer', 'Legendär', 'Legendäre Zauber gefunden', 'legendFound', [1, 5, 12]),
  A('mythos', 'Uraltes Blut', 'Verschiedene mythische Zauber gefunden', 'mythen', [1, 3, 5]),
  A('vollesbuch', 'Volles Buch', 'Eine Ebene mit 4 Zaubern in Episch oder besser abgeschlossen', 'fullBook', [1]),
  ...ELS.map(([el, n]) => A('el_' + el, `Meister: ${n}`, `Gegner mit ${n}zaubern besiegt`, 'el_' + el, [250, 1000, 3000])),
  ...CHARACTERS.map(c => c.id).map(c => A('treue_' + c, `Treue: ${c[0].toUpperCase() + c.slice(1)}`, `Ebenen als ${c[0].toUpperCase() + c.slice(1)} abgeschlossen`, 'char_' + c, [5, 20, 50])),
  A('lebensretter', 'Lebensretter', 'Mitspieler wiederbelebt', 'revives', [5, 25, 100]),
  A('gefaehrten', 'Gefährten', 'Ebenen zu viert abgeschlossen', 'coop4', [1, 10, 50]),
  A('schatzsucher', 'Schatzsucher', 'Truhen geplündert', 'chests', [25, 100, 400]),
  A('kette', 'Kettenreaktion', 'Gegner mit einem einzigen Zauber besiegt', 'chain', [5, 8, 12]),
  A('scharfschuetze', 'Scharfschütze', 'Treffer aus über 30 m Entfernung', 'sniper', [10, 100]),
  A('zeichner', 'Zeichenkünstler', 'Zauber gewirkt', 'casts', [500, 5000, 25000]),
  A('makellos', 'Makellose Rune', 'Sehr sauber gezeichnete Zauber', 'clean', [50, 500]),
  A('kartograf', 'Kartograf', 'Alle Sackgassen der Mine erkundet', 'kartograf', [1]),
  // Im Schloss
  A('katze', 'Katzenfreund', 'Die Schlosskatze gestreichelt', 'katze', [1, 15, 60]),
  A('schachmeister', 'Zauberschach', 'Partien gegen den Schachgeist gewonnen', 'schach', [1, 5, 20]),
  A('sterngucker', 'Sterngucker', 'Himmelswunder im Teleskop entdeckt', 'sterne', [3, 7, 12]),
  A('funkenwerfer', 'Funkenwerfer', 'Punkte mit fünf Funkenpfeilen', 'wurfBest', [60, 110, 170]),
  A('leseratte', 'Leseratte', 'Verschiedene Bücher der Bibliothek gelesen', 'gelesen', [3, 7, 12]),
  A('buchfaenger', 'Bücherfänger', 'Fliegende Bücher gefangen', 'buchfang', [3, 20, 60]),
  A('gaertner', 'Grüner Daumen', 'Pflanzen im Wintergarten gegossen', 'gegossen', [5, 30]),
  A('forscher', 'Kreaturenforscher', 'Verschiedene Kreaturen besiegt (siehe Museum)', 'studien', [5, 15, 30]),
  A('sternsammler', 'Sternsammler', 'Gefallene Sterne vor dem Besen aufgehoben', 'sternstaub', [5, 25, 100]),
  A('besenritt', 'Besenritt', 'Rundflüge auf dem Schlossbesen', 'besenflug', [1, 10]),
  A('ritterschlag', 'Ritterschlag', 'Verschiedene Ritterrüstungen gegrüßt', 'ritter', [2, 6]),
  A('uebungsmeister', 'Übungsmeister', 'Strohpuppen im Übungssaal umgehauen', 'puppen', [5, 50, 250]),
  A('kurator', 'Kurator', 'Fundstücke im Museum bestaunt', 'funde', [3, 7]),
];
const ACH = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

// Was eine Stufe freischaltet (aus den need-Angaben der Dinge zusammengesucht)
const REWARDS = {};
const addReward = (need, text) => { if (!need) return; (REWARDS[need[0] + ':' + need[1]] ||= []).push(text); };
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

// ================================================================ Spielstände: drei Speicherplätze und ein Spielername
// Platz 1 nutzt den bisherigen Schlüssel – wer schon gespielt hat, findet seinen Fortschritt dort wieder.
export const SLOTS = [1, 2, 3];
const keyOf = (n) => n === 1 ? 'runenwaechter2.profil' : 'runenwaechter2.profil.' + n;
// Vorführung (Adresse mit ?vorfuehrung): eigene Spielstände nur im Arbeitsspeicher, mit allen Besen, Münzen, Rubinen und offenen Ebenen. Die echten Spielstände werden weder gelesen noch geändert
const VORFUEHRUNG = (() => { try { return new URLSearchParams(location.search).has('vorfuehrung'); } catch (e) { return false; } })(), PROBE = {};
if (VORFUEHRUNG) for (const n of SLOTS) PROBE[keyOf(n)] = JSON.stringify({ v: 6, label: 'Vorführung', coins: 50000, rubine: 5, besen: { da: Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [i, [0]])), an: 5, skin: {} } });
const probe = (k) => VORFUEHRUNG && /^runenwaechter2\.(profil|slot)/.test(k);
const read = (k, d = null) => { if (probe(k)) return PROBE[k] ?? d; try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } };
const write = (k, v) => { if (probe(k)) { if (v == null) delete PROBE[k]; else PROBE[k] = v; return; } try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* egal */ } };
let slot = SLOTS.includes(+read('runenwaechter2.slot')) ? +read('runenwaechter2.slot') : 1;
// Beschädigte oder fremde Angaben (abgebrochenes Speichern, umbenannter Zauber) auf gültige Werte bringen, damit kein Spielstand das Spiel blockiert
const istObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), ganz = (v, von, bis, sonst) => Number.isInteger(v) && v >= von && v <= bis ? v : sonst;
function saubern(p) {
  for (const k of ['costume', 'skins', 'shop', 'up', 'stats', 'ach', 'best', 'gear']) if (!istObj(p[k])) p[k] = {};
  p.sterne = Array.isArray(p.sterne) ? [...new Set(p.sterne.filter(x => typeof x === 'string'))].slice(0, 40) : [];
  for (const id of Object.keys(p.shop)) if (!Object.hasOwn(SPELLS, id) || SPELLS[id].base) delete p.shop[id]; else p.shop[id] = 1;
  for (const [id, u] of Object.entries(p.up)) { const v = UPGRADES.map((g, i) => Math.min(g.max, ganz(u?.[i], 0, 99, 0))); if (p.shop[id] && v.some(n => n)) p.up[id] = v; else delete p.up[id]; }
  if (!(p.erstattet > 0)) delete p.erstattet; p.rubine = Number.isFinite(p.rubine) ? Math.max(0, Math.round(p.rubine)) : 0;
  for (const k of ['stats', 'ach', 'best']) for (const [id, v] of Object.entries(p[k])) if (typeof v === 'number' ? !Number.isFinite(v) : v == null) delete p[k][id];
  p.coins = Number.isFinite(p.coins) ? Math.max(0, Math.round(p.coins)) : 0; if (!Array.isArray(p.start)) p.start = [null, null]; p.start = [p.start[0], p.start[1]].map(id => SPELLS[id] ? id : null);
  if (!CHARACTERS.some(c => c.id === p.char)) p.char = 'aldren'; for (const k of ['costume', 'skins']) for (const [id, v] of Object.entries(p[k])) if (v == null || typeof v === 'object') delete p[k][id];
  p.level = ganz(p.level, 1, LEVELS.length, 1); p.diff = ganz(p.diff, 0, DIFFS.length - 1, 0); return p;
}
function load(n = slot) {
  let p = {};
  try { p = JSON.parse(read(keyOf(n)) || '{}'); } catch (e) { p = {}; }
  if (!istObj(p)) p = {};
  const out = { v: 6, coins: 0, rubine: 0, char: 'aldren', costume: {}, skins: {}, wand: 'lehrling', charm: null, trail: 'standard', start: [null, null], shop: {}, up: {}, stats: {}, ach: {}, best: {}, diff: 0, level: 1, ...p }; for (const k of ['costume', 'skins', 'shop', 'stats', 'ach', 'best']) if (!istObj(out[k])) out[k] = {};
  // Stand aus der Vorschau von Phase 1 übernehmen
  if (!p.v && Object.keys(p).length) { out.stats = { kills: p.kills || 0, casts: p.casts || 0, runs: p.runs || 0, wins: p.wins || 0, coinsEarned: p.coins || 0 }; for (const k of ['kills', 'casts', 'runs', 'wins']) delete out[k]; }
  // Stand vor den zehn neuen Magiern: alte Namen auf die neuen umziehen, alte Kostüme verfallen
  if ((p.v || 0) < 3) {
    const MAP = { aldric: 'kael', yselda: 'niva', mirela: 'tiko', thorn: 'sylva', nyx: 'corvin' };
    out.char = MAP[out.char] || out.char; out.costume = {}; out.v = 3;
    for (const [a, b] of Object.entries(MAP)) { if (out.stats['char_' + a]) { out.stats['char_' + b] = out.stats['char_' + a]; delete out.stats['char_' + a]; } if (out.ach['treue_' + a]) { out.ach['treue_' + b] = out.ach['treue_' + a]; delete out.ach['treue_' + a]; } }
  }
  // Stand vor dem Frostschloss (v3): die Lavahalle war Ebene 3 und ist jetzt Ebene 4 – Siege, Bestzeiten und Marken ziehen mit um
  if ((p.v || 0) < 4 && Object.keys(p).length) {
    const st = out.stats; if (st.lvl3 != null) { st.lvl4 = st.lvl3; delete st.lvl3; } if (st.noPotion3 != null) { st.noPotion4 = st.noPotion3; delete st.noPotion3; }
    if (st.flawlessMask & 8) { st.flawlessMask = (st.flawlessMask & ~8) | 16; }
    const best = {}; for (const [k, v] of Object.entries(out.best || {})) best[k.startsWith('3:') ? '4' + k.slice(1) : k] = v; out.best = best;
    if (out.level === 3) out.level = 4;
    out.v = 4;
  }
  // Stand vor der neuen Reihenfolge (v4): Mine 2 -> 3, Frostschloss 3 -> 2, Höllenschlund 4 -> 5 (Ebene 4 ist jetzt die versunkene
  // Wüste). Siege, Bestzeiten, Marken ohne Schaden und „ohne Heiltrank“ ziehen mit um.
  if ((out.v || 0) < 5) {
    const MOVE = { 2: 3, 3: 2, 4: 5 }, st = out.stats, old = { ...st };
    for (const [a, b] of Object.entries(MOVE)) { delete st['lvl' + a]; }
    for (const [a, b] of Object.entries(MOVE)) if (old['lvl' + a] != null) st['lvl' + b] = old['lvl' + a];
    if (st.noPotion4 != null) { st.noPotion5 = st.noPotion4; delete st.noPotion4; }
    if (st.flawlessMask) { let m = st.flawlessMask & ~(4 | 8 | 16); for (const [a, b] of Object.entries(MOVE)) if (st.flawlessMask & (1 << a)) m |= 1 << b; st.flawlessMask = m; }
    const best = {}; for (const [k, v] of Object.entries(out.best || {})) { const [lv, rest] = [k.split(':')[0], k.slice(k.indexOf(':'))]; best[(MOVE[lv] ?? lv) + rest] = v; } out.best = best;
    if (MOVE[out.level]) out.level = MOVE[out.level];
    out.v = 5;
  }
  // Stand vor den Verbesserungen (v5): Seltenheiten kaufte man einzeln (shop[id] = 0 bis 3). Jetzt zählt nur noch „freigeschaltet“ und die
  // Seltenheit ist Fundglück; was für Selten, Episch und Legendär bezahlt wurde, kommt als Münzen zurück.
  if ((out.v || 0) < 6) {
    let zurueck = 0; for (const [id, r] of Object.entries(out.shop)) if (Object.hasOwn(SPELLS, id) && !SPELLS[id].base) zurueck += [0, 400, 1300, 3300][ganz(r, 0, 3, 0)];
    if (zurueck) { out.coins = (Number.isFinite(out.coins) ? out.coins : 0) + zurueck; out.erstattet = zurueck; }
    out.v = 6;
  }
  return saubern(out);
}
export const profile = load();
export function saveProfile() { profile.saved = Date.now(); write(keyOf(slot), JSON.stringify(profile)); }
const swap = (p) => { for (const k of Object.keys(profile)) delete profile[k]; Object.assign(profile, p); };
// Den gewählten Spielstand löschen (Name des Platzes bleibt)
export function resetProfile() { const label = profile.label; write(keyOf(slot), null); swap(load()); if (label) { profile.label = label; saveProfile(); } }

export const activeSlot = () => slot;
export const slotLabel = (n) => slotInfo(n).label;
// Kurzinfo für die Auswahl: leer oder Name, Münzen, Siege, Magier, zuletzt gespielt
export function slotInfo(n) {
  let p = null; try { p = JSON.parse(read(keyOf(n)) || 'null'); } catch (e) { p = null; }
  const st = p?.stats || {}, empty = !p || !(st.runs || p.coins || Object.keys(p.shop || {}).length || p.saved);
  return { n, empty, label: (p?.label || '').trim() || 'Spielstand ' + n, coins: p?.coins || 0, wins: st.wins || 0, runs: st.runs || 0, kills: st.kills || 0, char: p?.char || null, saved: p?.saved || 0 };
}
// Auf einen anderen Platz wechseln (nur im Hauptmenü): der Spielstand wird in place ersetzt, alle Module sehen sofort den neuen
export function useSlot(n) { if (!SLOTS.includes(n)) return; slot = n; write('runenwaechter2.slot', String(n)); swap(load(n)); }
export function renameSlot(n, label) {
  label = String(label || '').replace(/[<>]/g, '').trim().slice(0, 24);
  if (n === slot) { profile.label = label; saveProfile(); return; }
  const p = load(n); p.label = label; p.saved = p.saved || Date.now(); write(keyOf(n), JSON.stringify(p));
}
export function deleteSlot(n) { if (n === slot) { resetProfile(); return; } const label = slotInfo(n).label; write(keyOf(n), null); if (!/^Spielstand \d$/.test(label)) renameSlot(n, label); }
// Spielername (gilt für alle Spielstände): steht über der Figur und an der Lobby
export const playerName = () => String(read('runenwaechter2.name', '') || '').trim().slice(0, 16);
export function setPlayerName(v) { write('runenwaechter2.name', String(v || '').replace(/[<>]/g, '').trim().slice(0, 16) || null); }

export const stat = (k) => profile.stats[k] || 0;
export const addStat = (k, n = 1) => { profile.stats[k] = (profile.stats[k] || 0) + n; };
// Besiegte Kreatur für das Museum merken; zählt nebenbei, wie viele verschiedene es sind
export const merkeSieg = (k) => { if (typeof k !== 'string' || !/^[\w-]{1,40}$/.test(k)) return; addStat('tot_' + k); if (profile.stats['tot_' + k] === 1) profile.stats.studien = Object.keys(profile.stats).filter(x => x.startsWith('tot_')).length; };
export const maxStat = (k, v) => { if (v > (profile.stats[k] || 0)) profile.stats[k] = v; };

export function tierOf(a) { const v = stat(a.stat); let t = 0; while (t < a.tiers.length && v >= a.tiers[t]) t++; return t; }
export const hasTier = (need) => !need || (ACH[need[0]] ? tierOf(ACH[need[0]]) >= need[1] : false);
export const needText = (need) => { const a = ACH[need[0]]; return a ? `Erfolg „${a.name}“ – Stufe ${need[1]}: ${a.desc} ${a.labels ? '(' + tierLabel(a, need[1]) + ')' : tierLabel(a, need[1])}` : ''; };
export const charUnlocked = (id) => VORFUEHRUNG || hasTier(CHAR_NEED[id]);
export const levelUnlocked = (l) => VORFUEHRUNG || hasTier(l.need);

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
const rabatt = (p) => Math.round(p * (1 - discount()) / 5) * 5, NULL3 = [0, 0, 0];
export const spellOwned = (id) => !!profile.shop[id];
// Mythische Zauber kennt man, sobald man einen gefunden hat (dann auch im Übungssaal)
export const mythosBekannt = (id) => !!profile.stats['myth_' + id];
export const merkeMythos = (id) => { if (!SPELLS[id]?.mythisch) return; addStat('myth_' + id); profile.stats.mythen = Object.keys(profile.stats).filter(x => x.startsWith('myth_')).length; };
export const spellPrice = () => rabatt(150);
const bezahlt = (price) => { profile.coins -= price; delete profile.erstattet; };
export function buySpell(id) {
  const price = spellPrice(); if (spellOwned(id) || SPELLS[id].gross || profile.coins < price) return false;
  bezahlt(price); profile.shop[id] = 1; profile.stats.shopSpells = normal().length;
  saveProfile(); return true;
}
const normal = () => Object.keys(profile.shop).filter(id => !SPELLS[id].gross);
// Rubine lassen nur Bosse fallen (sehr selten); jeder göttliche Zauber kostet einen
export function rubinDazu(n = 1) { profile.rubine = (profile.rubine || 0) + n; addStat('rubineGefunden', n); saveProfile(); }
export function kaufeGoettlich(id) {
  const s = SPELLS[id]; if (!s?.goettlich || spellOwned(id) || (profile.rubine || 0) < GOETTLICH.preis) return false;
  profile.rubine -= GOETTLICH.preis; profile.shop[id] = 1; profile.stats.goettlich = Object.keys(profile.shop).filter(k => SPELLS[k].goettlich).length;
  saveProfile(); return true;
}
// Verbesserungen eines Zaubers [Fundchance, Schaden, Zauberzeit]; k = Platz in UPGRADES
export const upOf = (id) => profile.up[id] || NULL3;
export const upSum = (id) => upOf(id).reduce((a, b) => a + b, 0);
export const upPrice = (id, k) => { const g = UPGRADES[k], n = upOf(id)[k]; return n >= g.max ? null : rabatt(g.p0 + n * g.p1); };
export function buyUpgrade(id, k) {
  const price = upPrice(id, k); if (!spellOwned(id) || price == null || profile.coins < price) return false;
  bezahlt(price); const u = [...upOf(id)]; u[k]++; profile.up[id] = u;
  saveProfile(); return true;
}
// Was aus Truhen fallen kann: { Zauber: Stufe der Fundchance }
export const lootPool = () => Object.fromEntries(normal().map(id => [id, upOf(id)[0]]));
// Startzauber aus dem Zimmer: höchstens zwei, gewöhnlich (mit den eigenen Verbesserungen); bessere Seltenheiten gibt es nur als Fund.
// Göttliche Zauber haben nur eine Stufe und fallen nie aus Truhen: Man trägt sie als Startzauber.
export function startSlots() { return profile.start.map(id => (id && SPELLS[id] && spellOwned(id)) ? { id, rarity: SPELLS[id].goettlich ? 5 : 0 } : null); }

// ---- Ausrüstung
// Skins: der Grundlook gehört jedem, die anderen kauft man im Skin-Laden
export const costumesFor = (charId) => SKINS.filter(k => k.char === charId);
export const skinOwned = (k) => k.slot === 1 || !!profile.skins[k.id];
export function currentCostume(charId = profile.char) { const list = costumesFor(charId); const k = list.find(x => x.name === profile.costume[charId]); return k && skinOwned(k) ? k : list[0]; }
export function buySkin(k) { if (skinOwned(k) || profile.coins < k.price) return false; profile.coins -= k.price; profile.skins[k.id] = 1; profile.stats.skinsOwned = Object.keys(profile.skins).length; saveProfile(); return true; }
// Stäbe, Anhänger und Leuchtspuren: durch Erfolge frei oder bei Olwin gekauft (art: 's', 'a' oder 't')
export const gearOwned = (art, x) => !x.need || hasTier(x.need) || !!profile.gear[art + ':' + x.id];
export function buyGear(art, x) { if (gearOwned(art, x) || !x.preis || profile.coins < x.preis) return false; profile.coins -= x.preis; profile.gear[art + ':' + x.id] = 1; saveProfile(); return true; }
export const currentWand = () => { const w = WANDS.find(x => x.id === profile.wand); return w && gearOwned('s', w) ? w : WANDS[0]; };
export const currentCharm = () => { const c = CHARMS.find(x => x.id === profile.charm); return c && gearOwned('a', c) ? c : null; };
export const currentTrail = () => { const t = TRAILS.find(x => x.id === profile.trail); return t && gearOwned('t', t) ? t : TRAILS[0]; };

// ---- Abschluss einer Ebene: Statistik fortschreiben. r = { level, diff, time, win, coins, noDamage, potions, onlyBase, hpFrac, epicSlots, players, fogBoss }
export function recordRun(r) {
  addStat('runs');
  if (r.coins > 0) { profile.coins += r.coins; addStat('coinsEarned', r.coins); }
  if (!r.win) return;
  addStat('wins'); addStat('char_' + profile.char);
  maxStat('lvl' + r.level, r.diff + 1);
  if (r.noDamage) { const m = (profile.stats.flawlessMask || 0) | (1 << r.level); profile.stats.flawlessMask = m; profile.stats.flawless = LEVELS.filter(l => m & (1 << l.id)).length; }
  maxStat('speed', r.time <= 240 ? 3 : r.time <= 360 ? 2 : r.time <= 480 ? 1 : 0);
  if (r.onlyBase && r.diff >= 1) maxStat('purist', r.diff);
  if (r.level === LEVELS.at(-1).id && r.potions === 0) maxStat('noPotion' + r.level, 1);
  if (r.hpFrac <= 0.1) maxStat('survivor', 1);
  if (r.epicSlots >= 4) maxStat('fullBook', 1);   // Zauberplätze in Episch oder Legendär
  if (r.players >= 4) addStat('coop4');
  if (r.fogBoss) maxStat('nebel', 1);
  const key = r.level + ':' + r.diff; if (!profile.best[key] || r.time < profile.best[key]) profile.best[key] = r.time;
}
