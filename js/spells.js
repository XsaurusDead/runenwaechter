// Zauber: Geste -> Zauber. Freigeschaltet über die gemeinsame Team-Stufe des Runs.
// gesture "tippen" = Abzug nur kurz drücken
export const SPELLS = [
  { id: 'pfeil', name: 'Arkaner Pfeil', gesture: 'tippen', gestureName: 'Kurz tippen', level: 1, mana: 4, color: 0xc08aff, desc: 'Schneller, zielsuchender Schuss' },
  { id: 'feuer', name: 'Feuerball', gesture: 'kreis', gestureName: 'Kreis', level: 1, mana: 15, color: 0xff7a20, desc: 'Explodiert und trifft Gruppen' },
  { id: 'blitz', name: 'Kettenblitz', gesture: 'zickzack', gestureName: 'Zickzack', level: 2, mana: 22, color: 0x7ad8ff, desc: 'Springt auf mehrere Gegner über' },
  { id: 'frost', name: 'Frostwelle', gesture: 'v', gestureName: 'V', level: 3, mana: 20, color: 0xa8f0ff, desc: 'Kegel aus Eis, verlangsamt' },
  { id: 'heil', name: 'Heilung', gesture: 'dreieck', gestureName: 'Dreieck', level: 4, mana: 35, color: 0x6aff8a, desc: 'Stellt Leben wieder her' },
  { id: 'meteor', name: 'Meteor', gesture: 'quadrat', gestureName: 'Quadrat', level: 5, mana: 45, color: 0xff4a1a, desc: 'Riesige Explosion am Zielort' },
];
export const SPELL_BY_GESTURE = Object.fromEntries(SPELLS.map(s => [s.gesture, s]));
