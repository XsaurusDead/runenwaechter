// Erfahrung und Fähigkeiten: Kurve der Stufen, Baum mit sechs Zweigen (Leben, Schaden, Mana, Ausdauer, Flug, Rüstung) und die Summe aller Wirkungen.
// Reine Daten ohne Grafik: main.js, cast.js und casting.js lesen SK (eigene Werte), die Simulation beim Host bekommt je Spieler nur, was fürs Netz nötig ist.
// Alle Spieler einer Lobby teilen sich die Erfahrung eines Runs: jeder bekommt je Stufe einen Punkt und baut seinen eigenen Baum. Neuer Run, neuer Baum.

export const ZWEIGE = [
  { id: 'leben', name: 'Leben', farbe: 0xff5a6a, zeichen: 'herz', satz: 'Mehr Leben, Heilung und Hilfe für die Gruppe' },
  { id: 'schaden', name: 'Schaden', farbe: 0xffa23a, zeichen: 'flamme', satz: 'Stärkere Zauber, kritische Treffer, Zerstörung' },
  { id: 'mana', name: 'Mana', farbe: 0x5ab4ff, zeichen: 'tropfen', satz: 'Mehr Mana, günstigere und schnellere Zauber' },
  { id: 'ausdauer', name: 'Ausdauer', farbe: 0x6ae88a, zeichen: 'stiefel', satz: 'Tempo, Dash und Sprünge' },
  { id: 'flug', name: 'Flug', farbe: 0xffe65a, zeichen: 'besen', satz: 'Länger, schneller und öfter auf dem Besen' },
  { id: 'ruestung', name: 'Rüstung', farbe: 0xc9a2ff, zeichen: 'schild', satz: 'Schutz, Dornen und Standfestigkeit' },
];

// ---- Stufen: so viel Erfahrung braucht der Schritt von Stufe n auf n + 1
export const BEDARF = (n) => Math.round(40 + 11 * (n - 1) + 0.25 * (n - 1) * (n - 1));
export const MAX_STUFE = 100;
const SUMME = [0]; for (let n = 1; n < MAX_STUFE; n++) SUMME.push(SUMME[n - 1] + BEDARF(n));
// Gesamte Erfahrung -> { stufe, hat, braucht }
export function stand(xp) { let s = 1; while (s < MAX_STUFE && xp >= SUMME[s]) s++; return { stufe: s, hat: Math.max(0, xp - SUMME[s - 1]), braucht: s >= MAX_STUFE ? 1 : BEDARF(s) }; }
export const xpFuer = (stufe) => SUMME[Math.min(MAX_STUFE, stufe) - 1];
// Erfahrung für einen Gegner: nach Leben und Schaden seiner Art, Minibosse und Bosse mit festem Zuschlag
export function xpWert(def) { if (!def || def.ai === 'critter') return 0; const b = 5 + Math.sqrt(Math.max(1, def.hp || 1)) * 1.1 + (def.dmg || 0) * 0.25; return Math.round(def.boss ? 260 + b * 3 : def.mini ? 95 + b * 1.5 : b); }

// ---- Der Baum. Ort: r = Ring (0 = Mitte), w = Grad neben der Mitte des Zweigs. art: klein, gross (Knoten an Gabelungen), krone (Endpunkt), bruecke (zwischen zwei Zweigen)
// nach: einer dieser Knoten muss mindestens einen Punkt haben. w_: Wirkung je Punkt. sagt(n): Text für n Punkte
const K = (id, name, zeichen, max, r, w, nach, werte, sagt, art = 'klein') => ({ id, name, zeichen, max, r, w, nach: [].concat(nach || []), werte, sagt, art });
const p = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const BAUM = {
  leben: [
    K('l0', 'Lebenskraft', 'herz', 5, 1, 0, null, { hp: 10 }, n => `+${10 * n} Leben`, 'gross'),
    K('l1', 'Wundheilung', 'blatt', 3, 2, -20, 'l0', { regen: 0.5 }, n => `+${p(0.5 * n)} Leben je Sekunde`),
    K('l2', 'Trankmeister', 'trank', 3, 3, -26, 'l1', { trank: 0.2 }, n => `Heiltränke heilen ${20 * n} % mehr`),
    K('l3', 'Erntedank', 'kelch', 3, 4, -20, 'l2', { killHp: 1.5 }, n => `Jeder Sieg heilt ${p(1.5 * n)} Leben`),
    K('l4', 'Blutdurst', 'zahn', 4, 4, -31, 'l2', { saug: 0.01 }, n => `${n} % deines Schadens heilt dich`),
    K('l5', 'Zweiter Atem', 'wind', 2, 5, -24, ['l3', 'l4'], { regenP: 1.5 }, n => `Heilung setzt nach Treffern ${p(1.5 * n)} s früher ein`),
    K('l6', 'Phönixherz', 'phoenix', 1, 6.2, -24, 'l5', { rette: 1 }, () => 'Einmal je Ebene überlebst du einen tödlichen Treffer mit halbem Leben', 'krone'),
    K('l7', 'Zähes Fleisch', 'herz', 4, 2, 0, 'l0', { hp: 12 }, n => `+${12 * n} Leben`),
    K('l8', 'Riesenblut', 'berg', 3, 3.2, 0, 'l7', { hpP: 0.05 }, n => `+${5 * n} % Leben`, 'gross'),
    K('l9', 'Lebensfülle', 'sonne', 3, 4.4, -7, 'l8', { voll: 0.04 }, n => `+${4 * n} % Schaden, solange du über 80 % Leben hast`),
    K('l10', 'Letzter Wille', 'schaedel', 3, 4.4, 7, 'l8', { wut: 0.06 }, n => `+${6 * n} % Schaden unter 40 % Leben`),
    K('l11', 'Titan', 'faust', 1, 6.2, 0, ['l9', 'l10'], { hp: 50, zaeh: 0.5 }, () => '+50 Leben und halb so lange verlangsamt', 'krone'),
    K('l12', 'Gemeinsinn', 'haende', 2, 2, 20, 'l0', { hilfeHp: 0.15 }, n => `Wen du wiederbelebst, der steht mit ${15 * n} % mehr Leben auf`),
    K('l13', 'Kraftspender', 'kreis', 3, 3, 26, 'l12', { aura: 0.5 }, n => `Mitspieler in deiner Nähe heilen ${p(0.5 * n)} Leben je Sekunde`),
    K('l14', 'Heilende Hände', 'stern', 3, 4.2, 22, 'l13', { heil: 0.12 }, n => `Heilzauber wirken ${12 * n} % stärker`),
    K('l15', 'Lebensbaum', 'baum', 1, 6.2, 24, 'l14', { hp: 20, regen: 1, aura: 1 }, () => '+20 Leben, dazu 1 Leben je Sekunde für dich und deine Nachbarn', 'krone'),
  ],
  schaden: [
    K('s0', 'Macht', 'flamme', 5, 1, 0, null, { dmg: 0.03 }, n => `+${3 * n} % Schaden`, 'gross'),
    K('s1', 'Glutherz', 'flamme', 3, 2, -22, 's0', { feuer: 0.06 }, n => `Feuer +${6 * n} %`),
    K('s2', 'Frostseele', 'flocke', 3, 3, -31, 's1', { eis: 0.06 }, n => `Eis +${6 * n} %`),
    K('s3', 'Gewitterruf', 'blitz', 3, 3, -17, 's1', { sturm: 0.06 }, n => `Sturm +${6 * n} %`),
    K('s4', 'Wurzelkraft', 'blatt', 3, 4.1, -31, 's2', { natur: 0.06 }, n => `Natur +${6 * n} %`),
    K('s5', 'Schattengriff', 'mond', 3, 4.1, -20, 's3', { schatten: 0.06 }, n => `Schatten +${6 * n} %`),
    K('s6', 'Sternenwissen', 'stern', 3, 5.1, -26, ['s4', 's5'], { arkan: 0.06 }, n => `Arkan +${6 * n} %`),
    K('s7', 'Meister der Elemente', 'prisma', 1, 6.3, -25, 's6', { alle: 0.12 }, () => 'Alle Elemente +12 %', 'krone'),
    K('s8', 'Scharfer Blick', 'auge', 5, 2, 0, 's0', { krit: 0.03 }, n => `${3 * n} % Chance auf kritische Treffer`),
    K('s9', 'Schwachstelle', 'ziel', 4, 3.2, 0, 's8', { kritD: 0.15 }, n => `Kritische Treffer +${15 * n} % Schaden`, 'gross'),
    K('s10', 'Meisterschütze', 'pfeil', 3, 4.4, -7, 's9', { weit: 0.05 }, n => `+${5 * n} % Schaden auf Ziele über 15 m`),
    K('s11', 'Hexentanz', 'faust', 3, 4.4, 7, 's9', { nah: 0.05 }, n => `+${5 * n} % Schaden auf Ziele unter 6 m`),
    K('s12', 'Todesstoß', 'schaedel', 1, 6.3, 0, ['s10', 's11'], { ende: 0.4 }, () => 'Gegner unter 25 % Leben erleiden 40 % mehr Schaden', 'krone'),
    K('s13', 'Weite Wirkung', 'welle', 3, 2, 22, 's0', { flaeche: 0.07 }, n => `Explosionen und Kreise ${7 * n} % größer`),
    K('s14', 'Bosstöter', 'krone', 4, 3, 28, 's13', { boss: 0.05 }, n => `+${5 * n} % Schaden gegen Bosse und Minibosse`),
    K('s15', 'Durchschlag', 'speer', 2, 4.2, 21, 's14', { durch: 1 }, n => `Geschosse durchbohren ${n} Gegner mehr`),
    K('s16', 'Doppelzauber', 'zwilling', 1, 6.3, 25, 's15', { doppel: 0.12 }, () => '12 % Chance, dass ein Zauber zweimal ausgelöst wird', 'krone'),
  ],
  mana: [
    K('m0', 'Manaquell', 'tropfen', 5, 1, 0, null, { mana: 10 }, n => `+${10 * n} Mana`, 'gross'),
    K('m1', 'Stetiger Fluss', 'welle', 4, 2, -21, 'm0', { manaR: 0.1 }, n => `Mana kommt ${10 * n} % schneller zurück`),
    K('m2', 'Seelenernte', 'schaedel', 3, 3, -28, 'm1', { killMana: 2 }, n => `Jeder Sieg bringt ${2 * n} Mana`),
    K('m3', 'Blaue Phiole', 'trank', 2, 4, -20, 'm2', { manaTrank: 0.3 }, n => `Manatränke wirken ${30 * n} % stärker`),
    K('m4', 'Tiefer Brunnen', 'tropfen', 3, 4, -32, 'm2', { mana: 15 }, n => `+${15 * n} Mana`),
    K('m5', 'Arkaner Strom', 'spirale', 1, 6.2, -25, ['m3', 'm4'], { frei: 0.15 }, () => '15 % Chance, dass ein Zauber kein Mana kostet', 'krone'),
    K('m6', 'Sparsamkeit', 'waage', 5, 2, 0, 'm0', { kosten: 0.03 }, n => `Zauber kosten ${3 * n} % weniger Mana`),
    K('m7', 'Grundlagen', 'buch', 3, 3.2, 0, 'm6', { basis: 0.06 }, n => `Basiszauber +${6 * n} % Schaden`, 'gross'),
    K('m8', 'Übervoll', 'sonne', 3, 4.4, -7, 'm7', { ueber: 0.05 }, n => `+${5 * n} % Schaden über 80 % Mana`),
    K('m9', 'Notreserve', 'kristall', 2, 4.4, 7, 'm7', { reserve: 0.3 }, n => `Unter 25 % Mana kommt es ${30 * n} % schneller zurück`),
    K('m10', 'Überladung', 'blitz', 1, 6.2, 0, ['m8', 'm9'], { ladung: 0.35 }, () => 'Jeder fünfte Zauber macht 35 % mehr Schaden', 'krone'),
    K('m11', 'Schnelle Finger', 'hand', 4, 2, 21, 'm0', { cd: 0.025 }, n => `Zauber laden ${p(2.5 * n)} % schneller`),
    K('m12', 'Runenkunde', 'rune', 3, 3, 28, 'm11', { rune: 0.1 }, n => `Runen rasten ${10 * n} % schneller ein`),
    K('m13', 'Kurze Pause', 'uhr', 3, 4.2, 21, 'm12', { cd: 0.03 }, n => `Zauber laden ${3 * n} % schneller`),
    K('m14', 'Echo der Zeit', 'uhr', 1, 6.2, 25, 'm13', { echo: 0.1 }, () => '10 % Chance bei jedem Sieg, dass alle Zauber sofort bereit sind', 'krone'),
  ],
  ausdauer: [
    K('a0', 'Langer Atem', 'lunge', 5, 1, 0, null, { aus: 12 }, n => `+${12 * n} Ausdauer`, 'gross'),
    K('a1', 'Leichter Schritt', 'stiefel', 4, 2, -21, 'a0', { lauf: 0.03 }, n => `Du läufst ${3 * n} % schneller`),
    K('a2', 'Marathon', 'weg', 3, 3, -28, 'a1', { sprintK: 0.12 }, n => `Sprinten kostet ${12 * n} % weniger`),
    K('a3', 'Spurt', 'wind', 3, 4.1, -20, 'a2', { sprintV: 0.05 }, n => `Sprint ${5 * n} % schneller`),
    K('a4', 'Tiefe Reserven', 'lunge', 3, 4.1, -32, 'a2', { aus: 15 }, n => `+${15 * n} Ausdauer`),
    K('a5', 'Windläufer', 'fluegel', 1, 6.2, -26, ['a3', 'a4'], { lauf: 0.08, sprintD: 0.15 }, () => '8 % schneller, und im Sprint erleidest du 15 % weniger Schaden', 'krone'),
    K('a6', 'Kurze Sätze', 'dash', 3, 2, 0, 'a0', { dashK: 0.12 }, n => `Dash kostet ${12 * n} % weniger`),
    K('a7', 'Weiter Satz', 'pfeil', 3, 3.2, 0, 'a6', { dashW: 0.1 }, n => `Dash ${10 * n} % weiter`, 'gross'),
    K('a8', 'Flinke Beine', 'uhr', 3, 4.4, -7, 'a7', { dashP: 0.12 }, n => `Dash lädt ${12 * n} % schneller`),
    K('a9', 'Nachbild', 'geist', 2, 4.4, 7, 'a7', { dashS: 0.12 }, n => `Nach dem Dash ${p(0.12 * n)} s länger unverwundbar`),
    K('a10', 'Donnerschritt', 'blitz', 1, 6.2, 0, ['a8', 'a9'], { dashB: 26 }, () => 'Dein Dash hinterlässt eine Druckwelle, die Gegner trifft', 'krone'),
    K('a11', 'Federkraft', 'feder', 3, 2, 21, 'a0', { sprung: 0.07 }, n => `Du springst ${7 * n} % höher`),
    K('a12', 'Zweite Lunge', 'lunge', 4, 3, 28, 'a11', { ausR: 0.12 }, n => `Ausdauer kommt ${12 * n} % schneller zurück`),
    K('a13', 'Sanfte Landung', 'feder', 2, 4.2, 21, 'a12', { sprungK: 0.35 }, n => `Springen kostet ${35 * n} % weniger`),
    K('a14', 'Doppelsprung', 'fluegel', 1, 6.2, 25, 'a13', { doppelS: 1 }, () => 'Du kannst in der Luft noch einmal springen', 'krone'),
  ],
  flug: [
    K('f0', 'Langer Flug', 'besen', 5, 1, 0, null, { flugZ: 2 }, n => `Der Besen trägt dich ${2 * n} s länger`, 'gross'),
    K('f1', 'Windschnitt', 'pfeil', 4, 2, -21, 'f0', { besen: 0.05 }, n => `Der Besen fliegt ${5 * n} % schneller`),
    K('f2', 'Rückenwind', 'wind', 3, 3, -28, 'f1', { flugS: 0.08 }, n => `Der Schub ist ${8 * n} % stärker`),
    K('f3', 'Kurvenlage', 'spirale', 3, 4.2, -21, 'f2', { flugW: 0.2 }, n => `Der Besen folgt dir ${20 * n} % flinker`),
    K('f4', 'Sternschnuppe', 'stern', 1, 6.2, -25, 'f3', { besen: 0.15, flugS: 0.15 }, () => 'Der Besen fliegt 15 % schneller, im Schub noch einmal 15 %', 'krone'),
    K('f5', 'Kurze Rast', 'uhr', 4, 2, 0, 'f0', { flugP: 2 }, n => `Ein leerer Besen ruht ${2 * n} s kürzer`),
    K('f6', 'Sternenholz', 'baum', 3, 3.2, 0, 'f5', { flugZ: 3 }, n => `Der Besen trägt dich ${3 * n} s länger`, 'gross'),
    K('f7', 'Siegeswind', 'schwert', 3, 4.4, -7, 'f6', { flugK: 1 }, n => `Jeder Sieg gibt dem Besen ${n} s Flugzeit zurück`),
    K('f8', 'Gute Pflege', 'haende', 3, 4.4, 7, 'f6', { flugP: 2 }, n => `Ein leerer Besen ruht noch ${2 * n} s kürzer`),
    K('f9', 'Zweiter Wind', 'fluegel', 1, 6.2, 0, ['f7', 'f8'], { flugX: 10 }, () => 'Geht dem Besen der Wind aus, trägt er dich einmal je Flug 10 s weiter', 'krone'),
    K('f10', 'Fahrtwind', 'schild', 3, 2, 21, 'f0', { luftS: 0.06 }, n => `Im Flug erleidest du ${6 * n} % weniger Schaden`),
    K('f11', 'Luftschlag', 'blitz', 3, 3, 28, 'f10', { luftD: 0.04 }, n => `+${4 * n} % Schaden im Flug`),
    K('f12', 'Ruhige Hand', 'tropfen', 3, 4.2, 21, 'f11', { luftM: 0.06 }, n => `Im Flug kosten Zauber ${6 * n} % weniger Mana`),
    K('f13', 'Sturmlandung', 'sonne', 1, 6.2, 25, 'f12', { flugL: 34 }, () => 'Beim Absteigen fegt eine Druckwelle die Gegner um dich zurück', 'krone'),
  ],
  ruestung: [
    K('r0', 'Harte Haut', 'schild', 5, 1, 0, null, { schutz: 0.02 }, n => `${2 * n} % weniger Schaden`, 'gross'),
    K('r1', 'Eisenbrust', 'ruestung', 3, 2, -21, 'r0', { nahS: 0.05 }, n => `${5 * n} % weniger Schaden im Nahkampf`),
    K('r2', 'Pfeilfänger', 'pfeil', 3, 3, -28, 'r1', { fernS: 0.05 }, n => `${5 * n} % weniger Schaden durch Geschosse und Flächen`),
    K('r3', 'Runenplatte', 'rune', 3, 4.2, -21, 'r2', { schutz: 0.025 }, n => `${p(2.5 * n)} % weniger Schaden`),
    K('r4', 'Runenschild', 'kreis', 1, 6.2, -25, 'r3', { schild: 18 }, () => 'Alle 18 Sekunden fängt ein Schild einen Treffer ganz ab', 'krone'),
    K('r5', 'Dornenhaut', 'dorn', 4, 2, 0, 'r0', { dorn: 6 }, n => `Angreifer im Nahkampf erleiden ${6 * n} Schaden`),
    K('r6', 'Frostpanzer', 'flocke', 2, 3.2, 0, 'r5', { frost: 1 }, n => `Angreifer im Nahkampf werden ${n} s verlangsamt`, 'gross'),
    K('r7', 'Rachedurst', 'schwert', 3, 4.4, -7, 'r6', { rache: 0.05 }, n => `Nach einem Treffer 4 s lang +${5 * n} % Schaden`),
    K('r8', 'Dorniger Griff', 'dorn', 3, 4.4, 7, 'r6', { dorn: 10 }, n => `Angreifer erleiden ${10 * n} Schaden mehr`),
    K('r9', 'Vergeltung', 'sonne', 1, 6.2, 0, ['r7', 'r8'], { welle: 30 }, () => 'Schwere Treffer lösen eine Druckwelle aus, die Gegner zurückwirft', 'krone'),
    K('r10', 'Fester Stand', 'berg', 2, 2, 21, 'r0', { zaeh: 0.2 }, n => `${20 * n} % kürzer verlangsamt`),
    K('r11', 'Nebelgänger', 'nebel', 3, 3, 28, 'r10', { nebel: 0.15 }, n => `Der Nebel schadet dir ${15 * n} % weniger`),
    K('r12', 'Wachsamkeit', 'auge', 3, 4.2, 21, 'r11', { luft: 0.08 }, n => `Nach einem Treffer ${p(0.08 * n)} s länger geschützt`),
    K('r13', 'Unbeugsam', 'krone', 1, 6.2, 25, 'r12', { letzte: 0.35 }, () => 'Unter 30 % Leben erleidest du 35 % weniger Schaden', 'krone'),
  ],
};
// Brücken zwischen zwei Zweigen: erreichbar von beiden Seiten
const BRUECKEN = [
  ['leben', K('b0', 'Blutrausch', 'schwert', 1, 4.8, 36, ['l14', 's2', 's4'], { rausch: 0.03 }, () => 'Jeder Sieg gibt 8 s lang +3 % Schaden, bis zu fünfmal', 'bruecke')],
  ['schaden', K('b1', 'Seelenfeuer', 'phoenix', 1, 4.8, 36, ['s14', 's15', 'm2', 'm4'], { kritM: 4 }, () => 'Kritische Treffer bringen 4 Mana', 'bruecke')],
  ['mana', K('b2', 'Fließender Geist', 'spirale', 1, 4.8, 36, ['m12', 'm13', 'a2', 'a4'], { tausch: 1 }, () => 'Fehlt dir Mana, zahlt deine Ausdauer den Rest', 'bruecke')],
  ['ausdauer', K('b3', 'Ausweichmeister', 'geist', 1, 4.8, 36, ['a12', 'a13', 'f1', 'f2'], { weich: 0.25 }, () => 'Ausweichen im letzten Moment: +25 Ausdauer und 5 s lang +25 % Schaden', 'bruecke')],
  ['flug', K('b5', 'Luftschild', 'schild', 1, 4.8, 36, ['f11', 'f12', 'r1', 'r2'], { luftA: 0.3 }, () => 'Nach dem Absteigen 6 s lang 30 % weniger Schaden', 'bruecke')],
  ['ruestung', K('b4', 'Zweite Haut', 'trank', 1, 4.8, 36, ['r11', 'r12', 'l2', 'l4'], { haut: 0.3 }, () => 'Nach jedem Trank 6 s lang 30 % weniger Schaden', 'bruecke')],
];
// Flache Liste mit Lage in der Ebene: x, y in Ringabständen, Zweig 0 zeigt nach oben, es geht im Uhrzeigersinn weiter. Die Grade im Baum gelten für fünf Zweige (72°)
const GRAD = 360 / ZWEIGE.length; export const RING = (r) => r * 1.08 + 0.68;
export const KNOTEN = [], NACH_ID = {};
ZWEIGE.forEach((z, i) => { const l = [...BAUM[z.id], ...BRUECKEN.filter(b => b[0] === z.id).map(b => b[1])]; for (const k of l) { const w = (i + k.w / 72) * GRAD * Math.PI / 180, R = RING(k.r); k.zweig = i; k.x = Math.sin(w) * R; k.y = Math.cos(w) * R; k.nr = KNOTEN.length; KNOTEN.push(k); NACH_ID[k.id] = k; } });
export const RADIUS = RING(6.3);
export const KANTEN = []; for (const k of KNOTEN) { if (!k.nach.length) KANTEN.push([null, k]); for (const v of k.nach) KANTEN.push([NACH_ID[v], k]); }
export const PUNKTE_MAX = KNOTEN.reduce((s, k) => s + k.max, 0);

// ---- Eigener Baum: { id: Punkte }. Summe aller Wirkungen in SK (feste Form, nie undefined)
const LEER = {}; for (const k of KNOTEN) for (const w in k.werte) LEER[w] = 0;
export const SK = { ...LEER };
export const summe = (baum) => { const s = { ...LEER }; for (const id in baum) { const k = NACH_ID[id]; if (k) for (const w in k.werte) s[w] += k.werte[w] * Math.min(k.max, baum[id]); } return s; };
export const setzeBaum = (baum) => Object.assign(SK, summe(baum));
export const ausgegeben = (baum) => Object.values(baum).reduce((a, b) => a + b, 0);
export const erreichbar = (baum, k) => !k.nach.length || k.nach.some(v => baum[v] > 0);
export const kannLernen = (baum, k, frei) => frei > 0 && (baum[k.id] || 0) < k.max && erreichbar(baum, k);

// ---- Was der Host über einen Spieler wissen muss (Schaden entsteht in der Simulation), kurz und geprüft: Werte aus dem Netz werden begrenzt
const NETZ = { dmg: 0.5, feuer: 0.5, eis: 0.5, sturm: 0.5, natur: 0.5, schatten: 0.5, arkan: 0.5, alle: 0.3, krit: 0.5, kritD: 1.5, weit: 0.4, nah: 0.4, ende: 0.8, boss: 0.5, saug: 0.1, flaeche: 0.5, durch: 4, heil: 0.6, basis: 0.4, hilfeHp: 0.5, aura: 6, dorn: 90, frost: 4, kritM: 8, dashB: 40, welle: 40, zaeh: 1, flugL: 40 };
export const fuerNetz = (s = SK) => { const o = {}; for (const k in NETZ) if (s[k]) o[k] = Math.round(s[k] * 1000) / 1000; return o; };
export const ausNetz = (o) => { const s = { ...LEER }; for (const k in NETZ) if (k in s) s[k] = Math.max(0, Math.min(NETZ[k], +o?.[k] || 0)); return s; };
