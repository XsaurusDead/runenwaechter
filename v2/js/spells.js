// Zauber, Seltenheiten und Charaktere als Daten.
// kind bestimmt die Wirkung (siehe sim.js): bolt, cone, chain, nova, strike, zone, buff, pulse, wall, field,
// barrier, channel, teleport, curse, trap, turret, eigen (zauberwesen.js).
// chance: Grundchance, dass ein Zauber in dieser Seltenheit aus einer Truhe fällt (der Rest ist gewöhnlich)
export const RARITY = [
  { id: 0, name: 'Gewöhnlich', color: 0xb8b8c4, dmg: 1.0, cd: 1.0 },
  { id: 1, name: 'Selten', color: 0x4a9aff, dmg: 1.25, cd: 0.9, chance: 0.08 },
  { id: 2, name: 'Episch', color: 0xb060ff, dmg: 1.55, cd: 0.8, chance: 0.03 },
  { id: 3, name: 'Legendär', color: 0xffc030, dmg: 1.9, cd: 0.7, chance: 0.01 },
];
// Mythisch (Stufe 4): eigene Zauber, die nur aus Truhen fallen. Nicht zu kaufen, nicht zu verbessern; ihre Grundwerte sind schon die eines voll ausgebauten Zaubers.
export const MYTHISCH = { id: 4, name: 'Mythisch', color: 0xd4001c, dmg: 1, cd: 1, chance: 0.005 };
// Göttlich (Stufe 5): nur bei Mirko gegen Rubine zu haben, die allein Bosse fallen lassen (rubin = Chance je Boss). Danach sind sie als Startzauber wählbar und fallen selten aus Truhen.
export const GOETTLICH = { id: 5, name: 'Göttlich', color: 0xfff0c4, dmg: 1, cd: 1, preis: 1, rubin: 0.01, chance: 0.01 };
export const seltenheit = (q) => q >= 5 ? GOETTLICH : q >= 4 ? MYTHISCH : RARITY[Math.max(0, q | 0)];
// Verbesserungen im Zauberladen, je Zauber einzeln. Reihenfolge = Platz im Spielstand (profile.up[id] = [Fundchance, Schaden, Zauberzeit]).
// step je Stufe: +20 % der Grundchance, +5 % Schaden, -6 % Zauberzeit. Preis der nächsten Stufe: p0 + Stufe * p1
export const UPGRADES = [
  { id: 'chance', name: 'Fundchance', max: 10, step: 0.2, p0: 50, p1: 25 },
  { id: 'schaden', name: 'Schaden', max: 10, step: 0.05, p0: 50, p1: 25 },
  { id: 'zeit', name: 'Zauberzeit', max: 5, step: 0.06, p0: 100, p1: 50 },
];
export const ELEMENT = {
  feuer: { name: 'Feuer', color: 0xff7a20 }, eis: { name: 'Eis', color: 0x8fe4ff }, sturm: { name: 'Sturm', color: 0x7ab8ff },
  natur: { name: 'Natur', color: 0x7ae06a }, schatten: { name: 'Schatten', color: 0xa060e0 }, arkan: { name: 'Arkan', color: 0xd09aff },
};

export const SPELLS = {
  // ---- Basiszauber (je Charakter zwei, immer verfügbar)
  glutpfeil: { name: 'Glutpfeil', el: 'feuer', rune: 'strich_v', kind: 'bolt', mana: 5, cd: 0.45, dmg: 14, speed: 27, proj: 'glut', desc: 'Schneller Feuerschuss', base: true },
  flammenwoge: { name: 'Flammenwoge', el: 'feuer', rune: 'dach', kind: 'cone', mana: 14, cd: 4, dmg: 26, range: 7, angle: 0.7, desc: 'Kurzer Feuerkegel', base: true },
  eissplitter: { name: 'Eissplitter', el: 'eis', rune: 'strich_h', kind: 'bolt', mana: 6, cd: 0.6, dmg: 6.5, count: 3, spread: 0.13, speed: 24, slow: 1.5, proj: 'eis', desc: 'Drei Splitter, verlangsamen', base: true },
  frostschild: { name: 'Frostschild', el: 'eis', rune: 'sieben', kind: 'buff', buff: 'schild', dur: 3.5, mana: 16, cd: 9, desc: 'Blockt Geschosse, halbiert Nahkampf', base: true },
  funkenschlag: { name: 'Funkenschlag', el: 'sturm', rune: 'strich_auf', kind: 'chain', mana: 6, cd: 0.55, dmg: 13, jumps: 2, range: 24, desc: 'Springt auf zwei Ziele', base: true },
  windstoss: { name: 'Windstoß', el: 'sturm', rune: 'winkel', kind: 'cone', mana: 12, cd: 5, dmg: 10, range: 8, angle: 0.75, knock: 7, desc: 'Stößt Gegner zurück', base: true },
  dornenwurf: { name: 'Dornenwurf', el: 'natur', rune: 'strich_ab', kind: 'bolt', mana: 5, cd: 0.5, dmg: 9, speed: 26, proj: 'dorn', dot: { dps: 4, t: 4 }, desc: 'Dorn, vergiftet über Zeit', base: true },
  heilendebluete: { name: 'Heilende Blüte', el: 'natur', rune: 'gamma', kind: 'pulse', mana: 24, cd: 14, heal: 22, radius: 7, self: true, desc: 'Heilt alle im Umkreis', base: true },
  schattenklinge: { name: 'Schattenklinge', el: 'schatten', rune: 'keil', kind: 'cone', mana: 5, cd: 0.55, dmg: 16, range: 4.5, angle: 0.65, leech: 0.25, leechMax: 5, desc: 'Naher Hieb mit Lebensraub', base: true },
  nachtschleier: { name: 'Nachtschleier', el: 'schatten', rune: 'sieben', kind: 'buff', buff: 'schleier', dur: 4, mana: 18, cd: 15, desc: 'Kurz unsichtbar: Gegner verlieren dich', base: true },
  sternschnuppe: { name: 'Sternschnuppe', el: 'arkan', rune: 'strich_auf', kind: 'bolt', mana: 5, cd: 0.5, dmg: 12, speed: 24, homing: 2.5, proj: 'stern', desc: 'Zielsuchender Sternfunke', base: true },
  sternenregen: { name: 'Sternenregen', el: 'arkan', rune: 'dach', kind: 'strike', mana: 16, cd: 6, dmg: 30, radius: 2.4, delay: 0.5, extra: 2, fx: 'donner', desc: 'Sterne stürzen auf den Zielort', base: true },
  hammerwurf: { name: 'Hammerwurf', el: 'feuer', rune: 'strich_v', kind: 'bolt', mana: 7, cd: 0.85, dmg: 17, speed: 19, radius: 1.4, proj: 'hammer', desc: 'Glühender Hammer mit kleiner Explosion', base: true },
  runenturm: { name: 'Runenturm', el: 'feuer', rune: 'gamma', kind: 'turret', mana: 22, cd: 16, dmg: 8, dur: 7, iv: 0.6, range: 16, desc: 'Kleiner Turm, schießt 7 s', base: true },
  wasserstrahl: { name: 'Wasserstrahl', el: 'eis', rune: 'strich_h', kind: 'bolt', mana: 5, cd: 0.5, dmg: 10, speed: 27, pierce: 1, slow: 0.8, proj: 'wasser', desc: 'Durchdringt einen Gegner und bremst kurz', base: true },
  flutring: { name: 'Flutring', el: 'eis', rune: 'keil', kind: 'nova', mana: 15, cd: 7, dmg: 14, radius: 5, slow: 2.5, desc: 'Welle um dich, verlangsamt', base: true },
  sonnenstrahl: { name: 'Sonnenstrahl', el: 'feuer', rune: 'strich_ab', kind: 'chain', mana: 6, cd: 0.6, dmg: 15, jumps: 1, range: 30, desc: 'Lichtstrahl, trifft sofort', base: true },
  lichtblitz: { name: 'Lichtblitz', el: 'feuer', rune: 'winkel', kind: 'nova', mana: 16, cd: 10, dmg: 8, radius: 5.5, stun: 1.2, desc: 'Blendet und betäubt Gegner um dich', base: true },
  mondsichel: { name: 'Mondsichel', el: 'schatten', rune: 'strich_v', kind: 'bolt', mana: 6, cd: 0.7, dmg: 11, speed: 21, life: 0.7, pierce: 2, hover: 0.7, proj: 'mond', desc: 'Sichel, schneidet durch zwei Gegner', base: true },
  mondfluch: { name: 'Mondfluch', el: 'schatten', rune: 'sieben', kind: 'curse', mana: 12, cd: 8, dmg: 6, amp: 1.3, dur: 6, range: 28, desc: 'Ziel nimmt 30 % mehr Schaden, 6 s', base: true },
  // ---- Findbare Zauber (30 Stück, im Laden freizuschalten)
  feuerball: { name: 'Feuerball', el: 'feuer', rune: 'kreis', kind: 'bolt', mana: 18, cd: 3.5, dmg: 34, speed: 16, radius: 2.6, homing: 1.5, proj: 'feuerball', desc: 'Explodiert und trifft Gruppen', legend: 'zerspringt in 3 Splitterbälle', L: { split: 3 } },
  meteor: { name: 'Meteor', el: 'feuer', rune: 'quadrat', kind: 'strike', mana: 38, cd: 11, dmg: 80, radius: 4, delay: 1.0, fx: 'meteor', desc: 'Großer Einschlag am Zielort', legend: '3 Nachmeteore', L: { extra: 3 } },
  eislanze: { name: 'Eislanze', el: 'eis', rune: 'pfeil', kind: 'bolt', mana: 14, cd: 3, dmg: 30, speed: 34, pierce: 3, slow: 2, proj: 'lanze', desc: 'Durchbohrt mehrere Gegner', legend: 'friert das erste Ziel 2 s ein', L: { stun: 2 } },
  frostnova: { name: 'Frostnova', el: 'eis', rune: 'raute', kind: 'nova', mana: 22, cd: 8, dmg: 24, radius: 6, slow: 3.5, desc: 'Eisring um dich', legend: 'Gegner zerspringen in Splitter', L: { shatter: 1 } },
  kettenblitz: { name: 'Kettenblitz', el: 'sturm', rune: 'zickzack', kind: 'chain', mana: 20, cd: 4.5, dmg: 28, jumps: 3, range: 30, desc: 'Springt auf 3 Gegner', legend: '+3 Sprünge', L: { jumps: 6 } },
  donnerschlag: { name: 'Donnerschlag', el: 'sturm', rune: 'nblitz', kind: 'strike', mana: 20, cd: 5, dmg: 48, radius: 2.6, delay: 0.4, fx: 'donner', desc: 'Blitz vom Himmel', legend: 'betäubt 1,5 s', L: { stun: 1.5 } },
  heilquell: { name: 'Heilquell', el: 'natur', rune: 'herz', kind: 'zone', zone: 'heil', mana: 30, cd: 16, heal: 10, radius: 3.2, dur: 5, self: true, desc: 'Heilzone für die Gruppe', legend: 'belebt Gefallene in der Zone', L: { revive: 1 } },
  steinhaut: { name: 'Steinhaut', el: 'natur', rune: 'haus', kind: 'buff', buff: 'stein', dur: 6, mana: 22, cd: 14, schutz: 0.5, desc: '50 % weniger Schaden', legend: 'wirft Nahkampfschaden zurück', L: { thorns: 25 } },
  schattenpfeil: { name: 'Schattenpfeil', el: 'schatten', rune: 'v', kind: 'bolt', mana: 12, cd: 2.2, dmg: 32, speed: 28, leech: 0.25, proj: 'schatten', desc: 'Geschoss mit Lebensraub', legend: 'durchbohrt und heilt pro Treffer', L: { pierce: 2 } },
  arkanesalve: { name: 'Arkane Salve', el: 'arkan', rune: 'stern', kind: 'bolt', mana: 18, cd: 4, dmg: 9, count: 5, spread: 0.11, speed: 22, homing: 4, proj: 'arkan', desc: 'Fünf zielsuchende Pfeile', legend: '9 Pfeile', L: { count: 9 } },
  // Feuer
  flammenwand: { name: 'Flammenwand', el: 'feuer', rune: 'welle', kind: 'wall', mana: 24, cd: 12, dmg: 18, hl: 4, dur: 6, range: 14, desc: 'Brennende Linie, 6 s', legend: 'die Wand wandert langsam vorwärts und brennt 8 s', L: { drift: 0.4, dur: 8 } },
  glutregen: { name: 'Glutregen', el: 'feuer', rune: 'krone', kind: 'bolt', mana: 22, cd: 7, dmg: 15, count: 5, spread: 0.14, speed: 13, lift: 5, radius: 1.8, proj: 'funke', desc: 'Fünf Brandgeschosse im Bogen', legend: 'hinterlässt Brandflächen', L: { burn: 1 } },
  phoenixfunke: { name: 'Phönixfunke', el: 'feuer', rune: 'haken', kind: 'bolt', mana: 14, cd: 3.2, dmg: 40, speed: 17, homing: 9, proj: 'phoenix', desc: 'Zielsuchender Funke', legend: 'springt bei Kill auf ein neues Ziel', L: { rebound: 3 } },
  drachenatem: { name: 'Drachenatem', el: 'feuer', rune: 'spirale', kind: 'channel', mode: 'cone', mana: 30, cd: 12, dmg: 7, iv: 0.2, dur: 2, range: 8, angle: 0.5, dot: { dps: 4, t: 3 }, desc: 'Gehaltener Feuerkegel, 2 s', legend: 'der Brand greift auf Nachbarn über', L: { dotSpread: 1 } },
  // Eis
  blizzard: { name: 'Blizzard', el: 'eis', rune: 'achter', kind: 'field', zone: 'blizzard', mana: 30, cd: 14, dmg: 12, radius: 4.5, dur: 5, slow: 1.2, range: 30, desc: 'Sturmzone am Zielort, 5 s', legend: 'doppelte Fläche', L: { radius: 6.4 } },
  eiswall: { name: 'Eiswall', el: 'eis', rune: 'torbogen', kind: 'barrier', mana: 20, cd: 14, dmg: 30, hl: 3.2, dur: 6, range: 12, slow: 2, desc: 'Barriere, 6 s', legend: 'explodiert am Ende', L: { burst: 1 } },
  gletscherspeer: { name: 'Gletscherspeer', el: 'eis', rune: 'dreieck', kind: 'bolt', mana: 26, cd: 7, dmg: 95, speed: 30, slow: 2.5, proj: 'speer', desc: 'Schwerer Einzeltreffer', legend: 'doppelter Schaden an Verlangsamten', L: { vsSlow: 2 } },
  // Sturm
  kugelblitz: { name: 'Kugelblitz', el: 'sturm', rune: 'acht', kind: 'bolt', mana: 26, cd: 12, dmg: 9, speed: 4.5, life: 6, proj: 'kugel', zap: { r: 5.5, iv: 0.5, n: 3 }, ghost: true, hover: 1.2, desc: 'Langsame Kugel, zappt die Umgebung', legend: 'zwei Kugeln', L: { count: 2, spread: 0.5 } },
  windklinge: { name: 'Windklinge', el: 'sturm', rune: 'halbmond', kind: 'bolt', mana: 14, cd: 3.5, dmg: 26, speed: 22, life: 0.85, pierce: 99, hover: 0.7, proj: 'klinge', desc: 'Breite, durchschneidende Sichel', legend: 'kehrt wie ein Bumerang zurück', L: { boom: 1 } },
  sturmfront: { name: 'Sturmfront', el: 'sturm', rune: 'w', kind: 'cone', mana: 22, cd: 8, dmg: 30, range: 10, angle: 0.8, knock: 9, desc: 'Druckwelle im Kegel', legend: 'zieht Gegner danach zusammen', L: { pull: 1 } },
  // Natur
  dornenranken: { name: 'Dornenranken', el: 'natur', rune: 'skurve', kind: 'field', zone: 'ranken', mana: 20, cd: 11, dmg: 8, radius: 3, dur: 3, root: 1, range: 26, desc: 'Fesselt am Zielort, 3 s', legend: 'greift auf Nachbarn über', L: { creep: 3 } },
  giftwolke: { name: 'Giftwolke', el: 'natur', rune: 'tropfen', kind: 'field', zone: 'wolke', mana: 20, cd: 10, dmg: 10, radius: 3.5, dur: 6, range: 26, desc: 'Giftzone, 6 s', legend: 'Tote hinterlassen eine neue Wolke', L: { respawn: 1 } },
  schwarmruf: { name: 'Schwarmruf', el: 'natur', rune: 'blatt', kind: 'bolt', mana: 18, cd: 6, dmg: 11, count: 4, spread: 0.22, speed: 13, homing: 7, proj: 'kaefer', desc: 'Vier zielsuchende Glühkäfer', legend: '8 Käfer, markieren ihre Ziele', L: { count: 8, spread: 0.14, mark: 5 } },
  // Schatten
  seelenernte: { name: 'Seelenernte', el: 'schatten', rune: 'sanduhr', kind: 'strike', mana: 22, cd: 7, dmg: 42, radius: 3.5, delay: 0.35, fx: 'seele', reap: 12, desc: 'Explosion, Kills geben Mana', legend: 'Kills lassen Heilseelen fallen', L: { soul: 1 } },
  schattenschritt: { name: 'Schattenschritt', el: 'schatten', rune: 'ecke', kind: 'teleport', mana: 14, cd: 6, dmg: 45, radius: 4, range: 12, desc: 'Teleport bis 12 m', legend: 'hinterlässt ein explodierendes Abbild', L: { decoy: 1 } },
  fluch: { name: 'Fluch der Schwäche', el: 'schatten', rune: 'auge', kind: 'curse', mana: 14, cd: 9, dmg: 8, amp: 1.4, dur: 8, range: 30, desc: 'Ziel nimmt 40 % mehr Schaden, 8 s', legend: 'springt bei Tod auf den Nächsten', L: { jump: 1 } },
  // Arkan
  arkanerstrahl: { name: 'Arkaner Strahl', el: 'arkan', rune: 'angelhaken', kind: 'channel', mode: 'ray', mana: 26, cd: 10, dmg: 8, iv: 0.2, dur: 2.5, range: 30, desc: 'Gehaltener Strahl, 2,5 s', legend: 'teilt sich auf 2 Ziele', L: { fork: 1 } },
  zeitblase: { name: 'Zeitblase', el: 'arkan', rune: 'kelch', kind: 'field', zone: 'zeit', mana: 28, cd: 22, radius: 6.5, dur: 6, tslow: 0.3, self: true, desc: 'Gegner und Geschosse 70 % langsamer', legend: 'eigene Abklingzeiten laufen doppelt so schnell', L: { fast: 1 } },
  runenfalle: { name: 'Runenfalle', el: 'arkan', rune: 'schleife', kind: 'trap', mana: 18, cd: 9, dmg: 55, radius: 3.2, range: 16, desc: 'Falle, explodiert bei Kontakt', legend: '3 Fallen', L: { count: 3 } },
  arkanesgeschuetz: { name: 'Arkanes Geschütz', el: 'arkan', rune: 'omega', kind: 'turret', mana: 30, cd: 20, dmg: 11, dur: 10, iv: 0.55, range: 20, desc: 'Kristallturm, schießt 10 s', legend: 'zwei Türme', L: { count: 2 } },
  // ---- 25 weitere Fundzauber. kind 'eigen': Ablauf in zauberwesen.js, Aussehen in zauberkunst2.js
  feuerrad: { name: 'Feuerrad', el: 'feuer', rune: 'kleeblatt', kind: 'eigen', mana: 22, cd: 9, dmg: 26, speed: 12.5, radius: 1.0, dur: 3.2, boden: true, desc: 'Brennendes Rad rollt los und prallt von Wänden ab', legend: 'wächst, kehrt um und rollt zu dir zurück', L: { kehrt: 1 } },
  vulkan: { name: 'Vulkanschlot', el: 'feuer', rune: 'hut', kind: 'eigen', mana: 34, cd: 16, dmg: 22, radius: 2.0, dur: 5, iv: 0.4, range: 28, desc: 'Ein Vulkan bricht am Zielort aus und schleudert 5 s Lavabomben', legend: 'endet in einem gewaltigen Ausbruch', L: { ausbruch: 1 } },
  flammenfuchs: { name: 'Flammenfuchs', el: 'feuer', rune: 'emm', kind: 'eigen', mana: 22, cd: 14, dmg: 13, dur: 8, iv: 0.65, speed: 9, dot: { dps: 4, t: 3 }, desc: 'Ein Geisterfuchs jagt 8 s lang Gegner', legend: 'zwei Füchse, jeder Kill verlängert die Jagd', L: { count: 2, laenger: 2 } },
  zuendrune: { name: 'Zündrune', el: 'feuer', rune: 'schluessel', kind: 'eigen', mana: 18, cd: 7, dmg: 46, radius: 3, delay: 1.8, range: 30, desc: 'Sprengrune haftet am Ziel und zündet nach 1,8 s', legend: 'springt auf bis zu drei Nachbarn über', L: { kette: 3 } },
  frostsphaere: { name: 'Frostsphäre', el: 'eis', rune: 'drei', kind: 'eigen', mana: 26, cd: 11, dmg: 8, speed: 4.6, dur: 4.5, iv: 0.13, slow: 1.5, desc: 'Schwebende Kugel, sprüht Eissplitter in alle Richtungen', legend: 'zerplatzt am Ende in einem Eissturm', L: { platzt: 1 } },
  lawine: { name: 'Lawine', el: 'eis', rune: 'treppe', kind: 'eigen', mana: 26, cd: 12, dmg: 38, speed: 11, hl: 4, range: 19, slow: 2.5, desc: 'Schneewalze reißt Gegner mit', legend: 'hinterlässt ein Eisfeld, das bremst und schadet', L: { eisfeld: 1 } },
  eissarg: { name: 'Eissarg', el: 'eis', rune: 'tee', kind: 'eigen', mana: 22, cd: 12, dmg: 62, dur: 3, range: 28, desc: 'Schließt ein Ziel 3 s in Eis ein und zerspringt', legend: 'die Splitter frieren alle im Umkreis ein', L: { splitter: 1 } },
  kristallkranz: { name: 'Kristallkranz', el: 'eis', rune: 'fahne', kind: 'eigen', mana: 24, cd: 15, dmg: 13, count: 6, dur: 9, radius: 2.3, self: true, slow: 1, desc: 'Sechs Kristalle kreisen um dich und fangen Geschosse ab', legend: 'am Ende schießen alle auf die nächsten Gegner', L: { salve: 1 } },
  wirbelsturm: { name: 'Wirbelsturm', el: 'sturm', rune: 'locken', kind: 'eigen', mana: 30, cd: 16, dmg: 5, iv: 0.3, radius: 4.5, dur: 6, speed: 3.4, boden: true, desc: 'Tornado zieht Gegner hinein und wirbelt sie herum', legend: 'lädt sich auf und schleudert Blitze', L: { blitze: 1 } },
  donnerspeer: { name: 'Donnerspeer', el: 'sturm', rune: 'blitz', kind: 'eigen', mana: 22, cd: 8, dmg: 32, speed: 36, radius: 3, zahl: 3, range: 40, desc: 'Der Speer bleibt stecken und ruft drei Blitze', legend: 'sieben Blitze, jeder stärker als der vorige', L: { zahl: 7 } },
  sturmschritt: { name: 'Sturmschritt', el: 'sturm', rune: 'pfeil_r', kind: 'eigen', schritt: true, mana: 16, cd: 7, dmg: 40, range: 11, radius: 1.5, desc: 'Du rast als Blitz durch deine Gegner hindurch', legend: 'jeder Kill lädt den Zauber sofort neu', L: { neuladen: 1 } },
  gewitterwolke: { name: 'Gewitterwolke', el: 'sturm', rune: 'natter', kind: 'eigen', mana: 24, cd: 17, dmg: 15, iv: 0.8, dur: 9, range: 12, self: true, desc: 'Eine Wolke folgt dir und trifft die nächsten Gegner', legend: 'ihre Blitze springen auf drei Ziele über', L: { springt: 3 } },
  baumhueter: { name: 'Baumhüter', el: 'natur', rune: 'ypsilon', kind: 'eigen', mana: 34, cd: 24, dmg: 26, dur: 14, radius: 2.6, speed: 3.6, desc: 'Ein Baumriese kämpft 14 s für dich und lenkt Gegner ab', legend: 'stampft Wurzeln aus dem Boden, die fesseln', L: { wurzeln: 1 } },
  pilzring: { name: 'Pilzring', el: 'natur', rune: 'pilz', kind: 'eigen', mana: 22, cd: 13, dmg: 12, count: 7, radius: 3.4, dur: 8, range: 24, dot: { dps: 5, t: 4 }, desc: 'Riesenpilze schleudern Gegner weg und vergiften sie', legend: 'ihre Sporen heilen dich und deine Mitspieler', L: { sporen: 4 } },
  felsdornen: { name: 'Felsdornen', el: 'natur', rune: 'zinne', kind: 'eigen', mana: 20, cd: 7, dmg: 40, range: 17, radius: 1.5, stun: 0.7, reihen: 1, desc: 'Steinspitzen brechen in einer Linie aus dem Boden', legend: 'drei Linien als Fächer', L: { reihen: 3 } },
  steinfaust: { name: 'Steinfaust', el: 'natur', rune: 'hammer', kind: 'eigen', mana: 28, cd: 11, dmg: 60, radius: 3, stun: 1.6, delay: 0.45, range: 28, desc: 'Eine Riesenfaust schlägt aus dem Boden und betäubt', legend: 'eine zweite Faust schlägt von oben zu', L: { doppelt: 1 } },
  seelenkette: { name: 'Seelenkette', el: 'schatten', rune: 'kreuz', kind: 'eigen', mana: 22, cd: 13, dmg: 18, count: 4, dur: 7, teilen: 0.5, radius: 9, range: 28, desc: 'Kettet vier Gegner aneinander: Schaden trifft alle', legend: 'kettet jeden Gegner im Umkreis', L: { count: 12, radius: 13 } },
  rabenschwarm: { name: 'Rabenschwarm', el: 'schatten', rune: 'raido', kind: 'eigen', mana: 22, cd: 12, dmg: 8, iv: 0.35, dur: 6, radius: 2.6, range: 30, desc: 'Raben umkreisen das Ziel und hacken 6 s auf es ein', legend: 'jeder Kill lässt den Schwarm wachsen', L: { waechst: 1 } },
  schreckgespenst: { name: 'Schreckgespenst', el: 'schatten', rune: 'trichter', kind: 'eigen', mana: 20, cd: 14, dmg: 28, range: 11, angle: 0.85, dur: 3.2, desc: 'Ein Riesengeist schreit, Gegner fliehen 3 s', legend: 'Fliehende nehmen 50 % mehr Schaden', L: { wehrlos: 1.5 } },
  blutpakt: { name: 'Blutpakt', el: 'schatten', rune: 'puls', kind: 'eigen', mana: 6, cd: 18, dur: 8, opfer: 15, staerke: 0.4, self: true, desc: 'Opfert 15 Leben: 8 s lang mehr Schaden', legend: 'jeder Kill heilt dich', L: { labsal: 7 } },
  sensenwirbel: { name: 'Sensenwirbel', el: 'schatten', rune: 'vier', kind: 'eigen', mana: 26, cd: 12, dmg: 42, radius: 5, runden: 2, self: true, desc: 'Eine Riesensense kreist zweimal um dich und richtet Schwache hin', legend: 'jede Hinrichtung schenkt eine weitere Runde', L: { mehr: 1 } },
  spiegelbild: { name: 'Spiegelbild', el: 'arkan', rune: 'falter', kind: 'eigen', mana: 28, cd: 22, dur: 9, count: 1, staerke: 0.4, self: true, desc: 'Dein Abbild wiederholt 9 s lang deine Zauber', legend: 'zwei Abbilder', L: { count: 2 } },
  machtkreis: { name: 'Machtkreis', el: 'arkan', rune: 'othala', kind: 'eigen', mana: 20, cd: 20, radius: 3.6, dur: 10, staerke: 0.3, self: true, desc: 'Im Kreis zaubert ihr stärker und Mana lädt schneller', legend: 'Geschosse aus dem Kreis durchbohren Gegner', L: { bohrt: 2 } },
  prisma: { name: 'Prisma', el: 'arkan', rune: 'sigma', kind: 'eigen', mana: 28, cd: 15, dmg: 9, iv: 0.25, count: 6, dur: 5.5, radius: 9, range: 22, desc: 'Ein Kristall dreht sich und zerlegt Licht in sechs Strahlen', legend: 'zwölf Strahlen in zwei gegenläufigen Kränzen', L: { count: 12 } },
  zeitumkehr: { name: 'Zeitumkehr', el: 'arkan', rune: 'fuenf', kind: 'eigen', mana: 26, cd: 28, sekunden: 5, laden: 3, self: true, desc: 'Gibt dir das Leben der letzten Sekunden zurück', legend: 'rettet dich 10 s lang einmal vor dem Tod', L: { rettung: 10 } },
  // ---- Fünf mythische Zauber (nur aus Truhen, 0,5 %)
  blutmond: { name: 'Blutmond', el: 'schatten', rune: 'sichelmond', kind: 'eigen', mythisch: true, mana: 40, cd: 32, dmg: 58, iv: 0.3, dur: 10, radius: 2.4, range: 38, heilt: 6, self: true, desc: 'Ein Blutmond geht auf: 10 s lang stürzen Mondstrahlen auf alle Gegner, jeder Kill heilt dich' },
  singularitaet: { name: 'Singularität', el: 'arkan', rune: 'labyrinth', kind: 'eigen', mythisch: true, mana: 45, cd: 30, dmg: 36, iv: 0.25, dur: 4.6, radius: 14, finale: 460, range: 32, desc: 'Ein Schwarzes Loch verschlingt alles im Umkreis und bricht als Supernova zusammen' },
  drachenzorn: { name: 'Zorn des Urdrachen', el: 'feuer', rune: 'klauen', kind: 'eigen', mythisch: true, mana: 45, cd: 32, dmg: 110, iv: 0.25, dur: 6, laenge: 46, breite: 4.5, desc: 'Der Urdrache fliegt über das Schlachtfeld und brennt eine Schneise hinein' },
  klingenthron: { name: 'Thron der tausend Klingen', el: 'sturm', rune: 'schwert', kind: 'eigen', mythisch: true, mana: 42, cd: 30, dmg: 74, count: 28, dur: 5, range: 34, finale: 380, radius: 7, self: true, desc: 'Schwerter erheben sich hinter dir und regnen auf alle Gegner, zuletzt fällt das Königsschwert' },
  weltenstille: { name: 'Weltenstille', el: 'eis', rune: 'ewig', kind: 'eigen', mythisch: true, mana: 45, cd: 36, dmg: 260, dur: 5, radius: 60, nachhall: 1, self: true, desc: 'Die Zeit steht 5 s still. Danach trifft aller Schaden noch einmal' },
  // ---- Fünf göttliche Zauber (je ein Rubin im Zauberladen)
  urknall: { name: 'Urknall', el: 'arkan', rune: 'saturn', kind: 'eigen', goettlich: true, mana: 50, cd: 45, dmg: 980, radius: 26, range: 24, dur: 7, iv: 0.22, stern: 62, kurz: 'Ein neues Universum entsteht', desc: 'Alles Licht erlischt, dann entsteht ein neues Universum: Der Knall zerreißt alles, seine Sterne jagen den Rest' },
  weltenbaum: { name: 'Weltenbaum', el: 'natur', rune: 'weltesche', kind: 'eigen', goettlich: true, mana: 50, cd: 48, dmg: 92, iv: 0.65, count: 4, dur: 12, radius: 19, range: 15, labsal: 6, finale: 300, kurz: 'Goldener Baum, der heilt und tötet', desc: 'Ein goldener Baum wächst bis in den Himmel: Wurzeln durchbohren Gegner, sein Licht heilt euch und ruft Gefallene zurück' },
  himmelsauge: { name: 'Auge der Götter', el: 'feuer', rune: 'sonnenauge', kind: 'eigen', goettlich: true, mana: 50, cd: 42, dmg: 60, iv: 0.15, dur: 8, radius: 3, range: 48, kurz: 'Himmelsstrahl folgt deinem Stab', desc: 'Ein Auge öffnet sich am Himmel. Sein Strahl brennt acht Sekunden lang dort, wohin dein Stab zeigt' },
  leviathan: { name: 'Ruf des Leviathan', el: 'eis', rune: 'dreizack', kind: 'eigen', goettlich: true, mana: 50, cd: 42, dmg: 330, count: 6, dur: 8.6, radius: 6, range: 34, finale: 420, kurz: 'Seeschlange springt durch die Reihen', desc: 'Der Boden wird zum Meer, und die große Seeschlange springt sechsmal durch die Reihen der Gegner' },
  walhall: { name: 'Tor nach Walhall', el: 'sturm', rune: 'ahnenkrone', kind: 'eigen', goettlich: true, mana: 50, cd: 45, dmg: 64, count: 7, dur: 12, radius: 1.8, range: 42, kurz: 'Sieben Walküren kämpfen für dich', desc: 'Das goldene Tor öffnet sich, und sieben Walküren fegen über das Schlachtfeld' },
};
for (const [id, s] of Object.entries(SPELLS)) { s.id = id; s.gross = !!(s.mythisch || s.goettlich); s.color = s.goettlich ? GOETTLICH.color : s.mythisch ? MYTHISCH.color : ELEMENT[s.el].color; }
export const FINDABLE = Object.values(SPELLS).filter(s => !s.base && !s.gross).map(s => s.id), MYTHEN = Object.values(SPELLS).filter(s => s.mythisch).map(s => s.id), GOETTER = Object.values(SPELLS).filter(s => s.goettlich).map(s => s.id);

// Die zehn Magier: je zwei eigene Basiszauber. model = Ordner und Dateipräfix der Figur (assets/mages/<model>/<model>_<Skin>.glb)
export const CHARACTERS = [
  { id: 'aldren', name: 'Aldren', title: 'Sternenmagier', el: 'arkan', base: ['sternschnuppe', 'sternenregen'], robe: 0x3159b0 },
  { id: 'kael', name: 'Kael', title: 'Feuerbeschwörer', el: 'feuer', base: ['glutpfeil', 'flammenwoge'], robe: 0xb03a20 },
  { id: 'niva', name: 'Niva', title: 'Frostkönigin', el: 'eis', base: ['eissplitter', 'frostschild'], robe: 0x51b5d7 },
  { id: 'sylva', name: 'Sylva', title: 'Waldhüterin', el: 'natur', base: ['dornenwurf', 'heilendebluete'], robe: 0x24714b },
  { id: 'tiko', name: 'Tiko', title: 'Fuchszauberer', el: 'sturm', base: ['funkenschlag', 'windstoss'], robe: 0xb62448 },
  { id: 'brann', name: 'Brann', title: 'Runenschmied', el: 'feuer', base: ['hammerwurf', 'runenturm'], robe: 0xd87728 },
  { id: 'corvin', name: 'Corvin', title: 'Rabenseher', el: 'schatten', base: ['schattenklinge', 'nachtschleier'], robe: 0x2a2440 },
  { id: 'naia', name: 'Naia', title: 'Gezeitenruferin', el: 'eis', base: ['wasserstrahl', 'flutring'], robe: 0x1f8a78 },
  { id: 'orin', name: 'Orin', title: 'Sonnenpriester', el: 'feuer', base: ['sonnenstrahl', 'lichtblitz'], robe: 0xe8d8a8 },
  { id: 'vesper', name: 'Vesper', title: 'Mondhexe', el: 'schatten', base: ['mondsichel', 'mondfluch'], robe: 0x713dab },
];
for (const c of CHARACTERS) c.model = c.name;

// Werte eines Zaubers in einer Seltenheit (Legendär überschreibt einzelne Parameter) mit den Verbesserungen up = [Fundchance, Schaden, Zauberzeit]
// aus dem Laden. Zauber ohne Schaden bekommen für „Schaden“ ihre eigene Wirkung stärker: Heilung, Schutz (Steinhaut), Bremsen (Zeitblase).
export function spellStats(id, rarity = 0, up = null) {
  const s = SPELLS[id]; if (s.gross) return { ...s, rarity: s.goettlich ? 5 : 4, heal: 0 };
  const R = RARITY[Math.min(3, rarity)], n = up?.[1] || 0, k = 1 + UPGRADES[1].step * n;
  const out = { ...s, rarity, dmg: (s.dmg || 0) * R.dmg * k, heal: (s.heal || 0) * R.dmg * k, cd: s.cd * R.cd * zeitK(up) };
  if (rarity === 3 && s.L) Object.assign(out, s.L, { legendary: true });
  if (s.staerke) out.staerke = s.staerke * (0.55 + 0.45 * R.dmg) * (1 + UPGRADES[1].step * 0.6 * n); if (s.sekunden) out.sekunden = s.sekunden + rarity + 0.3 * n;
  if (n) { if (s.dot) out.dot = { ...s.dot, dps: s.dot.dps * k }; if (s.schutz) out.schutz = s.schutz + 0.015 * n; if (s.tslow) out.tslow = s.tslow - 0.01 * n; if (out.thorns) out.thorns *= k; }
  return out;
}
// Zauberzeit: Anteil an Abklingzeit und Haltezeit beim Einrasten, der nach den Verbesserungen übrig bleibt
export const zeitK = (up) => 1 - UPGRADES[2].step * (up?.[2] || 0);
// Was die Verbesserung „Schaden“ bei diesem Zauber stärkt: [Name, Wert, Einheit]
const zahl = (v) => (v < 20 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString('de-DE');
export function wirkung(id, up = null, rarity = 0) {
  const S = spellStats(id, rarity, up);
  if (S.heal) return ['Heilung', zahl(S.heal), 'Leben je Sekunde'];
  if (S.schutz) return ['Schutz', (S.schutz * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %', 'weniger Schaden'];
  if (S.staerke) return [id === 'spiegelbild' ? 'Kraft des Abbilds' : 'Stärke', (id === 'spiegelbild' ? '' : '+') + zahl(S.staerke * 100) + ' %', id === 'spiegelbild' ? 'deines Schadens' : 'mehr Schaden'];
  if (S.sekunden) return ['Rückblick', zahl(S.sekunden) + ' s', 'zurück'];
  if (S.tslow) return ['Bremsen', zahl(100 - S.tslow * 100) + ' %', 'langsamer'];
  return ['Schaden', (S.count ? S.count + ' × ' : '') + zahl(S.dmg), 'Schaden'];
}
// Chancen [gewöhnlich, selten, episch, legendär] bei lvl Stufen „Fundchance“; k = Faktor aus Schwierigkeit und Boss-Truhe
export function rarityChances(lvl = 0, k = 1) {
  const f = (1 + UPGRADES[0].step * lvl) * k, l = Math.min(1, RARITY[3].chance * f), e = Math.min(1 - l, RARITY[2].chance * f), s = Math.min(1 - l - e, RARITY[1].chance * f);
  return [1 - l - e - s, s, e, l];
}
export function rollRarity(rng = Math.random, lvl = 0, k = 1) {
  const [, s, e, l] = rarityChances(lvl, k), x = rng();
  return x < l ? 3 : x < l + e ? 2 : x < l + e + s ? 1 : 0;
}

// Startgeschwindigkeiten der Geschosse eines Zaubers (Fächer um die Hochachse, optional mit Bogen).
// Wird von der Simulation und von der Vorhersage beim Zaubernden gleich benutzt.
export function boltVels(S, dx, dy, dz) {
  const n = S.count || 1, out = [];
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (S.spread || 0), ca = Math.cos(a), sa = Math.sin(a); out.push([(dx * ca - dz * sa) * S.speed, dy * S.speed + (S.lift || 0), (dx * sa + dz * ca) * S.speed]); }
  return out;
}
