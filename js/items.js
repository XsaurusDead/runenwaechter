// Relikte (wie Items in "The Binding of Isaac"): Sie verändern Zauber und Werte und stapeln sich.
export const ITEMS = [
  { id: 'zwilling', name: 'Zwillingsfunke', desc: 'Arkaner Pfeil schießt +1 Pfeil', color: 0xc08aff, shape: 'twin', apply: m => { m.missiles += 1; } },
  { id: 'glutherz', name: 'Glutherz', desc: 'Feuerball-Explosion +40 % größer', color: 0xff6a20, shape: 'heart', apply: m => { m.fireRadius *= 1.4; } },
  { id: 'sturmkrone', name: 'Sturmkrone', desc: 'Kettenblitz springt auf +2 Gegner', color: 0x7ad8ff, shape: 'crown', apply: m => { m.chain += 2; } },
  { id: 'frostkristall', name: 'Frostkristall', desc: 'Frostwelle +50 % Schaden, längeres Einfrieren', color: 0xb0f0ff, shape: 'crystal', apply: m => { m.frost *= 1.5; } },
  { id: 'vampirzahn', name: 'Vampirzahn', desc: 'Jeder Sieg heilt dich um 4', color: 0xd02040, shape: 'fang', apply: m => { m.lifeOnKill += 4; } },
  { id: 'kristallherz', name: 'Kristallherz', desc: '+30 max. Leben', color: 0xff5a80, shape: 'heart', apply: m => { m.maxHp += 30; } },
  { id: 'mondstein', name: 'Mondstein', desc: '+30 % Mana-Regeneration', color: 0x9ab0ff, shape: 'moon', apply: m => { m.regen *= 1.3; } },
  { id: 'linse', name: 'Arkane Linse', desc: '+20 % Zauberschaden', color: 0xffd060, shape: 'eye', apply: m => { m.dmg *= 1.2; } },
  { id: 'federschuh', name: 'Federschuh', desc: '+20 % Laufgeschwindigkeit', color: 0xe0e0c0, shape: 'feather', apply: m => { m.speed *= 1.2; } },
  { id: 'phoenix', name: 'Phönixfeder', desc: 'Einmal wiederauferstehen', color: 0xff9a30, shape: 'feather', apply: m => { m.phoenix += 1; } },
  { id: 'splitter', name: 'Splitterkern', desc: 'Feuerball zerspringt in 3 Funken', color: 0xffa040, shape: 'star', apply: m => { m.fireSplit += 3; } },
  { id: 'echo', name: 'Echorune', desc: '20 % Chance: Zauber kostet kein Mana', color: 0x60ffc0, shape: 'rune', apply: m => { m.echo = 1 - (1 - m.echo) * 0.8; } },
  { id: 'dornen', name: 'Dornenmantel', desc: 'Angreifer im Nahkampf erleiden 20 Schaden', color: 0x6a9a3a, shape: 'thorn', apply: m => { m.thorns += 20; } },
  { id: 'sternenstaub', name: 'Sternenstaub', desc: 'Pfeile durchbohren 2 Gegner', color: 0xffffff, shape: 'star', apply: m => { m.pierce += 2; } },
  { id: 'gier', name: 'Goldene Gier', desc: '+50 % Gold', color: 0xffc83a, shape: 'coin', apply: m => { m.goldMul *= 1.5; } },
  { id: 'blutpakt', name: 'Blutpakt', desc: '+40 % Schaden, aber −20 max. Leben', color: 0x8a0a1a, shape: 'rune', apply: m => { m.dmg *= 1.4; m.maxHp -= 20; } },
  { id: 'irrlichtbegleiter', name: 'Irrlicht-Begleiter', desc: 'Ein Irrlicht kreist um dich und schießt mit', color: 0x60ffd0, shape: 'orb', apply: m => { m.familiars += 1; } },
  { id: 'meteorschauer', name: 'Meteorschauer', desc: 'Meteor bringt 3 kleine Meteore mit', color: 0xff4a1a, shape: 'star', apply: m => { m.meteorExtra += 3; } },
  { id: 'manakelch', name: 'Manakelch', desc: '+40 max. Mana', color: 0x4a8aff, shape: 'cup', apply: m => { m.maxMana += 40; } },
  { id: 'eulenauge', name: 'Eulenauge', desc: 'Zauber suchen ihr Ziel stärker', color: 0xd0a060, shape: 'eye', apply: m => { m.homing *= 1.8; } },
];
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export function baseMods() {
  return { missiles: 0, fireRadius: 1, chain: 0, frost: 1, lifeOnKill: 0, maxHp: 0, maxMana: 0, regen: 1, dmg: 1, speed: 1, phoenix: 0, fireSplit: 0, echo: 0, thorns: 0, pierce: 0, goldMul: 1, familiars: 0, meteorExtra: 0, homing: 1 };
}

export function computeMods(itemIds) {
  const m = baseMods();
  for (const id of itemIds) ITEM_BY_ID[id]?.apply(m);
  return m;
}

// Für den Host: kompakte Zauber-Modifikatoren, die mit jedem Zauber mitgeschickt werden
export function castMods(m) {
  return { d: +m.dmg.toFixed(3), ms: m.missiles, pi: m.pierce, fr: +m.fireRadius.toFixed(3), fs: m.fireSplit, ch: m.chain, fz: +m.frost.toFixed(3), mx: m.meteorExtra, h: +m.homing.toFixed(2) };
}
