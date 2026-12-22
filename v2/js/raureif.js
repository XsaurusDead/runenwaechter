// Raureif/Nordlicht · Frost-Paket für Ebene 2 (Das Frostschloss). Nur Daten, keine Spiellogik. Seit „Nordlicht“ kommen Kit,
// Kreaturen und Effekte aus dem neuen Paket (gleiche Namen). Zuordnung der Gegner-Schlüssel aus layout2.js zu den Kreaturen-Dateien, passende Looks für registerLooks()
// und die Angriffseffekte (RuneFX-IDs unter v2/assets/spells/<id>/) je Gegner und Angriff.

// Gegner-Schlüssel -> Datei in v2/assets/creatures/<Name>.glb
export const FROST_FILES = {
  frostwolf: 'FrostWolf',
  frostritter: 'FrostKnight',
  schneegeist: 'SnowWraith',
  frostlaterne: 'FrostLantern',
  eisskorpion: 'IceScorpion',
  frostriese: 'FrostGiant',     // Mini-Boss am dritten Siegel
  koloss: 'FrostColossus',      // Endgegner der Ebene
  polarfuchs: 'PolarFox',       // Tier (Critter)
};

// Für registerLooks(). Alle Gegner haben Idle, Move, Attack, Hit und Death; zusätzliche Clips stehen in den Kommentaren.
// death: null lässt den eingebauten Zusammenbruch laufen, 'Death' spielt stattdessen den Clip der Figur.
export const FROST_LOOKS = {
  frostwolf:    { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 1.65, runSpeed: 1.5 },    // + Howl
  frostritter:  { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.75 },                    // + Sweep, Block
  schneegeist:  { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.55, fall: [0.25, 0.8] },                    // + Cast (Frosthauch); schwebt von selbst
  frostlaterne: { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.5, lift: 0.4 },          // Fernkampf
  eisskorpion:  { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 2.0 },                     // + Pinch
  frostriese:   { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 5.3,
                  attacks: ['Attack', 'Stomp', 'Throw', 'Roar'] },                                                                          // atk 0 Keule, 1 Stampfen, 2 Wurf, 3 Brüllen
  koloss:       { s: 1, idle: 'Idle', walk: 'Move', run: 'Move', attack: 'Attack', hit: 'Hit', death: null, bar: 0, bossBar: 7.4,
                  attacks: ['Attack', 'Leap', 'Volley', 'Cast', 'Breath', 'Slam', 'Roar', 'Triple', 'Charge', 'Pound', 'Glacier', 'Grip'], ausklang: true },                                                // wie beim Lavaboss: 0 Hieb, 1 Sprung, 2 Salve, 3 Ruf, 4 Atem; dazu 5 Bodenstoß, 6 Phasenwechsel
  polarfuchs:   { s: 1, idle: 'Idle', walk: 'Walk', run: 'Gallop', attack: 'Attack', death: 'Death', graze: 'Eating', bar: 0.95 },
};

// Angriffseffekte: [RuneFX-ID, Phase]. Flug zeigt nach -Z (dir), Flächen haben Radius 1 (scale [r, 1, r]),
// Kegel und Dornenlinie sind 1 m lang entlang -Z (scale [b, 1, länge] und yaw).
export const FROST_FX = {
  frostwolf:    { biss: ['wolfsbiss', 'impact'], geheul: ['frostgeheul', 'area'] },
  frostritter:  { hieb: ['eisklinge', 'cast'], rundhieb: ['eisklinge', 'area'], treffer: ['eisklinge', 'impact'] },
  schneegeist:  { klaue: ['geisterhauch', 'impact'], hauchLaden: ['geisterhauch', 'cast'], hauch: ['geisterhauch', 'area'] },
  frostlaterne: { laden: ['frostfunke', 'cast'], geschoss: ['frostfunke', 'flight'], einschlag: ['frostfunke', 'impact'] },
  eisskorpion:  { geschoss: ['eisstachel', 'flight'], stich: ['eisstachel', 'impact'] },
  frostriese:   { stampfen: ['riesenstampf', 'area'], staub: ['riesenstampf', 'impact'], brockenLaden: ['eisbrocken', 'cast'],
                  brocken: ['eisbrocken', 'flight'], brockenEinschlag: ['eisbrocken', 'impact'] },
  koloss:       { hieb: ['kolosshieb', 'area'], hiebTreffer: ['kolosshieb', 'impact'], sprung: ['sprungschlag', 'impact'],
                  salveLaden: ['kristallsalve', 'cast'], salve: ['kristallsalve', 'flight'], salveEinschlag: ['kristallsalve', 'impact'],
                  atemLaden: ['frostatem', 'cast'], atem: ['frostatem', 'area'], sturm: ['eissturm', 'area'],
                  zapfenWarnung: ['zapfenregen', 'area'], zapfen: ['zapfenregen', 'flight'], zapfenEinschlag: ['zapfenregen', 'impact'],
                  dornen: ['eisdornen', 'area'], dorn: ['eisdornen', 'impact'], phase: ['phasensturm', 'area'] },
  alle:         { warnung: ['bannkreis', 'area'] },
};
export const FROST_FX_IDS = ['wolfsbiss', 'frostgeheul', 'eisklinge', 'geisterhauch', 'frostfunke', 'eisstachel', 'riesenstampf', 'eisbrocken',
  'kolosshieb', 'eisdornen', 'kristallsalve', 'frostatem', 'eissturm', 'zapfenregen', 'bannkreis', 'phasensturm', 'sprungschlag'];

// Lädt die Kreaturen, das Kit (volle oder leichte Fassung) und die Effekte. Aufruf im load() von level2.js:
//   await loadFrost({ loadCreature, loadKit }, preloadRunes);
export async function loadFrost({ loadCreature, loadKit, light = false }, preloadRunes) {
  const hd = (k, f) => loadCreature(k, `assets/reifkrone/${f}${light ? '_mobil' : ''}.glb`).catch(() => loadCreature(k, `assets/creatures/${f}.glb`));   // Reifkrone-Fassung, sonst die bisherige
  await Promise.all([
    loadKit(light ? 'assets/raureif_mobil.glb' : 'assets/raureif.glb'),   // Mobil-Fassung: dieselben 100 Namen, vereinfachte Geometrie
    ...Object.entries(FROST_FILES).map(([k, f]) => hd(k, f)),
    preloadRunes ? preloadRunes(FROST_FX_IDS) : null,
  ]);
}
