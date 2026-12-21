// Kartenvarianten: Zu Beginn eines Runs entscheidet der Seed, in welcher Stimmung eine Ebene erscheint (für alle Spieler gleich).
// Testschalter: ?var=nacht (bzw. tag, herbst, gewitter, lava, zerfall, nebel, standard, frosttag, polarnacht, schneesturm, finsternis)
import { makeRng } from './rng.js';

export const VARIANTS = {
  1: [{ id: 'tag', name: 'Sommertag' }, { id: 'nacht', name: 'Mondnacht' }, { id: 'herbst', name: 'Herbstabend' }, { id: 'gewitter', name: 'Gewitter' }],
  2: [{ id: 'standard', name: 'Alte Förderstrecke' }, { id: 'lava', name: 'Glutschacht' }, { id: 'zerfall', name: 'Verfallene Stollen' }, { id: 'nebel', name: 'Nebelgrube' }],
  3: [{ id: 'frosttag', name: 'Frosttag' }, { id: 'polarnacht', name: 'Polarnacht' }, { id: 'schneesturm', name: 'Schneesturm' }, { id: 'finsternis', name: 'Sonnenfinsternis' }],
};
const force = (() => { try { return new URLSearchParams(location.search).get('var'); } catch (e) { return null; } })();

export function pickVariant(level, seed) {
  const list = VARIANTS[level]; if (!list) return null;
  if (force) { const f = list.find(v => v.id === force); if (f) return f; }
  const r = makeRng(((seed >>> 0) * 2654435761 + level * 97 + 13) >>> 0); r(); r();
  return list[Math.floor(r() * list.length) % list.length];
}
