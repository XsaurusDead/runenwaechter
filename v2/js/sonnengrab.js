// Sonnengrab/Sonnenfeuer · Wüsten-Paket für Ebene 4 (Die versunkene Wüste). Nur Daten, keine Spiellogik. Seit „Sonnenfeuer“
// kommen Kit (voll und mobil), Kreaturen und Effekte aus der überarbeiteten Fassung (gleiche Namen).
// Zuordnung der Gegner-Schlüssel aus layout4.js / level4.js zu den Kreaturen-Dateien, passende Looks für registerLooks(),
// die Angriffseffekte (RuneFX-IDs unter v2/assets/spells/<id>/) je Gegner und Angriff und die Bewegungsdaten des Kits.

// Gegner-Schlüssel -> Datei in v2/assets/creatures/<Name>.glb (ersetzt die Platzhalter in FILES von level4.js)
export const DESERT_FILES = {
  mumie: 'MummyGuard',
  sandskorpion: 'SandScorpion',
  wuestenkobra: 'SandCobra',
  schakal: 'DesertJackal',
  grabgeist: 'TombWraith',
  grabwaechter: 'TombGuardian',
  sandgolem: 'SandGolem',          // Mini-Boss (Faust + Sandstampfen), bewacht das dritte Relikt
  skarabaeus_klein: 'SwarmScarab', // Schwarm, vom Boss gerufen
  skarabaeus: 'ScarabKing',        // Endgegner „Kheret, der Skarabäuskönig“
  fennek: 'Fennec',                // Tier (Critter)
};

// Für registerLooks(). Alle Gegner haben Idle, Move, Attack, Hit und Death; zusätzliche Clips stehen in den Kommentaren.
// Die Figuren sind bereits farbig: TINT aus level4.js für diese Schlüssel weglassen.
// death: null lässt den eingebauten Zusammenbruch laufen, 'Death' spielt stattdessen den Clip der Figur.
export const DESERT_LOOKS = {
  mumie:            { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.2 },        // + Rise (steigt aus dem Sarg, 1,6 s)
  sandskorpion:     { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.0 },        // + Pinch, Emerge (bricht aus dem Sand)
  wuestenkobra:     { s: 0.85, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.1 },     // Attack = Spucken (w4gift); + Bite
  schakal:          { s: 0.9, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', hit: 'Hit', death: null, bar: 1.55, runSpeed: 1.4 }, // + Howl, Eating
  grabgeist:        { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.6 },        // Attack = Fluch (w4fluch); + Claw; schwebt von selbst
  grabwaechter:     { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.8 },        // + Sweep, Block
  sandgolem:        { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 4.3,
                      attacks: ['Attack', 'Stomp', 'Roar'] },                                                                         // atk 0 Faust, 1 Sandstampfen, 2 Brüllen
  skarabaeus_klein: { s: 1.2, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 0.75, runSpeed: 1.6 },
  skarabaeus:       { s: 0.8, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 0, bossBar: 5.4,
                      attacks: ['Attack', 'Burrow', 'Volley', 'Whirl', 'Swarm', 'Roar', 'Sonnenstrahl', 'Hornsturm', 'Himmelssturz', 'Sandstoss', 'Sandwoge', 'Scherentanz'], ausklang: true },                                          // 0 Scherenhieb, 1 Eingraben/Hervorbrechen, 2 Giftsalve, 3 Sandwirbel, 4 Skarabäenschwarm, 5 Phasenwechsel
  fennek:           { s: 1, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', graze: 'Eating', bar: 0.95 },
};

// Angriffseffekte: [RuneFX-ID, Phase]. Flug zeigt nach -Z (dir), Flächen haben Radius 1 (scale [r, 1, r]),
// der Reliktstrahl ist 1 m lang entlang +Y (scale [b, länge, b]).
export const DESERT_FX = {
  mumie:            { hieb: ['mumienhieb', 'impact'] },
  sandskorpion:     { stich: ['skorpionstich', 'impact'] },
  wuestenkobra:     { laden: ['kobragift', 'cast'], geschoss: ['kobragift', 'flight'], einschlag: ['kobragift', 'impact'] },   // Projektil w4gift
  schakal:          { biss: ['schakalbiss', 'impact'] },
  grabgeist:        { laden: ['grabfluch', 'cast'], geschoss: ['grabfluch', 'flight'], einschlag: ['grabfluch', 'impact'] },    // Projektil w4fluch
  grabwaechter:     { hieb: ['chepesch', 'cast'], rundhieb: ['chepesch', 'area'], treffer: ['chepesch', 'impact'] },
  sandgolem:        { faust: ['golemfaust', 'impact'], stampfen: ['golemstampf', 'area'], staub: ['golemstampf', 'impact'] },
  skarabaeus_klein: { biss: ['kaeferbiss', 'impact'] },
  skarabaeus:       { schere: ['scherenhieb', 'area'], schereTreffer: ['scherenhieb', 'impact'],
                      eingraben: ['eingraben', 'area'], ausbruch: ['eingraben', 'impact'],
                      salveLaden: ['giftsalve', 'cast'], salve: ['giftsalve', 'flight'], salveEinschlag: ['giftsalve', 'impact'],
                      wirbel: ['sandwirbel', 'area'],
                      schwarm: ['kaeferschwarm', 'flight'], schwarmLandung: ['kaeferschwarm', 'area'],
                      sandWarnung: ['sandregen', 'area'], sand: ['sandregen', 'flight'], sandEinschlag: ['sandregen', 'impact'],   // Phase 2 (66 %)
                      totenruf: ['totenruf', 'area'] },                                                                          // Phase 3 (33 %)
  welt:             { warnung: ['sandbann', 'area'], pfeil: ['pfeilfalle', 'flight'], pfeilTreffer: ['pfeilfalle', 'impact'],
                      reliktLaden: ['reliktstrahl', 'area'], reliktStrahl: ['reliktstrahl', 'beam'], einsturz: ['einsturz', 'impact'] },
};

// Vorschlag, welche Effekte zu den fx-/obj-Ereignissen aus level4.js passen.
export const DESERT_EVENT_FX = {
  f4ring: ['sandbann', 'area'],        // Warnkreis, life = ev.d
  f4sand: ['eingraben', 'impact'],     // Sandausbruch (Kheret taucht auf, Gegner brechen hervor), scale = ev.r
  f4wirbel: ['sandwirbel', 'area'],    // scale = ev.r, life = ev.d
  f4pfeil: ['pfeilfalle', 'flight'],   // Pfeil aus der Wand, danach pfeilfalle/impact
  w4relikt: ['reliktstrahl', 'area'],  // st 1 = laden (Ladekreis), st 2 = beam nach oben
  w4einsturz: ['einsturz', 'impact'],  // scale 4.6 = Lochradius
};

export const DESERT_FX_IDS = ['mumienhieb', 'skorpionstich', 'kobragift', 'schakalbiss', 'grabfluch', 'chepesch', 'golemfaust', 'golemstampf',
  'kaeferbiss', 'scherenhieb', 'eingraben', 'giftsalve', 'sandwirbel', 'kaeferschwarm', 'sandregen', 'totenruf', 'sandbann', 'pfeilfalle',
  'reliktstrahl', 'einsturz'];

// Bewegungsdaten des Kits im Format der MOV-Tabelle von rfmove.js:
// [Drehung rad/s, Achse x, y, z, Schwingen rad, Schwingen Hz, Heben m, Heben Hz, Skala min, max, Skala y, Skala Hz, Gleiten].
// Jeder bewegte Kit-Teil SG_<Name>_Teil<i> trägt sie als extras.mov (in three.js: userData.mov).
// Aufruf nach loadKit: Object.assign(MOV, desertMov(kitScene)), oder in rfmove.js direkt userData.mov lesen.
export function desertMov(root) {
  const out = {};
  root.traverse((o) => { if (o.userData && Array.isArray(o.userData.mov)) out[o.name] = o.userData.mov; });
  return out;
}

// Lädt die Kreaturen, das Kit und die Effekte. Aufruf im load() von level4.js:
//   await loadDesert({ loadCreature, loadKit }, preloadRunes);
export async function loadDesert({ loadCreature, loadKit, light = false }, preloadRunes) {
  await Promise.all([
    loadKit(light ? 'assets/sonnengrab_mobil.glb' : 'assets/sonnengrab.glb'),   // Mobil-Fassung (Sonnenfeuer): dieselben 100 Namen, leichtere Geometrie
    ...Object.entries(DESERT_FILES).map(([k, f]) => loadCreature(k, `assets/creatures/${f}.glb`)),
    preloadRunes ? preloadRunes(DESERT_FX_IDS) : null,
  ]);
}
