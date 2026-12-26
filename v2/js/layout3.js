// Ebene 3 – Die verlassene Kohlemine: Irrgarten aus dem Seed, Kollision, Gefahren, Platzierung von Ausbau, Gleisen, Lampen, Beute und Gegnern.
// Aufbau: 7 × 6 Streckenkreuze im Abstand von 9,6 m. Aus dem Seed entstehen Lage von Eingang und Wächterhalle, der Verlauf der Strecken,
// Ringschlüsse, eingestürzte Stummel, der alte Teil, eine abgerissene Gleisbrücke mit Umweg, Schluchten, Fallen und alle Requisiten.
// Gleicher Seed = gleiche Mine auf jedem Gerät: hier wird ausschließlich makeRng(seed) benutzt.
import { Footprints } from './placing.js';
import { Colliders } from './collide.js';
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';
import { koenigshalle } from './arenaplan.js';
import { hoehle, stadt } from './bauplan3.js';
import { planeSaele, richteSaal, saalwand, koenigsstrecken } from './saele3.js';

export const GS = 1.25;                        // Rasterweite (m): Strecken sind 5 bis 6,25 m breit
export const WEIT = GS / 0.8, FIRST = 4.9;     // Maßstab des Ausbaus gegenüber dem Bausatz (für 0,8 m gebaut), Firsthöhe der Strecken
const SP = 14, NX = 7, NZ = 6;                 // Knotenabstand in Rasterzellen, Zahl der Kreuze
const HALLE = 19, FELS = 20.7, NEST = 9;                   // Halbmesser der Wächterhalle (m) und des Hohlraums im Fels dahinter, halbe Breite des Kristallnests (Zellen)
const X0 = -95, Z0 = -102.5, CW = 152, CH = 168, STOLLEN = 129;  // Rasterursprung und -größe; ab Zeile STOLLEN liegt nur noch die Stadthöhle
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const TORWAND = 58.75;                         // Nordwand der Stadthöhle (z), hier münden die Stollen
export const PIT_FALL = 6.5;                   // so tief fällt der Spieler in eine Schlucht
const PIT_SIM = 2.6;                           // Tiefe, mit der die Simulation rechnet (Geschosse fliegen darüber hinweg)
export const PIT_EDGE = 0.25;                  // so weit darf man über die Kante treten, bevor man fällt

function bfs(adj, from, M) { const prev = new Int16Array(M).fill(-1), d = new Int16Array(M).fill(-1), q = [from]; d[from] = 0; for (let h = 0; h < q.length; h++) for (const n of adj[q[h]]) if (d[n] < 0) { d[n] = d[q[h]] + 1; prev[n] = q[h]; q.push(n); } return { prev, d }; }
const ekey = (a, b) => a < b ? a + ':' + b : b + ':' + a;

// ---------------------------------------------------------------- Irrgarten als Graph
// adj = begehbare Verbindungen. cut = Strecke mit abgerissener Brücke (gebaut, aber nicht begehbar), bypass = ihr Umweg.
function tryMaze(r) {
  const N = NX * NZ, id = (i, j) => i + j * NX;
  const adj = Array.from({ length: N }, () => new Set());
  const S = id(1 + Math.floor(r() * 5), NZ - 1), G = id(1 + Math.floor(r() * 5), 0);
  const grow = 0.5 + r() * 0.3, oldEast = r() < 0.5;
  const seen = new Uint8Array(N), stack = [S]; seen[S] = 1;
  // „Wachsender Baum“: meist vom jüngsten Kreuz weiter (lange Strecken), manchmal von einem beliebigen (Abzweige, Sackgassen)
  while (stack.length) {
    const k = r() < grow ? stack.length - 1 : Math.floor(r() * stack.length);
    const c = stack[k], ci = c % NX, cj = Math.floor(c / NX);
    const opts = DIRS.map(([dx, dz]) => [ci + dx, cj + dz]).filter(([i, j]) => i >= 0 && j >= 0 && i < NX && j < NZ && !seen[id(i, j)]);
    if (!opts.length) { stack.splice(k, 1); continue; }
    const [ni, nj] = opts[Math.floor(r() * opts.length)], n = id(ni, nj);
    adj[c].add(n); adj[n].add(c); seen[n] = 1; stack.push(n);
  }
  const sol = () => { const { prev, d } = bfs(adj, S, N), p = []; if (d[G] < 0) return p; for (let n = G; n >= 0; n = prev[n]) p.unshift(n); return p; };
  const path0 = sol();
  if (path0.length < 11 || path0.length > 21) return null;
  const link = (a, b) => { adj[a].add(b); adj[b].add(a); };
  // Abgerissene Gleisbrücke: eine Strecke des richtigen Wegs ist unterbrochen, der Umweg führt über zwei Nachbarkreuze
  let cut = null, bypass = [];
  const cands = []; for (let k = 3; k + 4 < path0.length; k++) cands.push(k);
  r.shuffle(cands);
  for (const k of cands) {
    const u = path0[k], v = path0[k + 1], ui = u % NX, uj = Math.floor(u / NX), vi = v % NX, vj = Math.floor(v / NX), horiz = uj === vj;
    const sides = r() < 0.5 ? [1, -1] : [-1, 1];
    for (const s of sides) {
      const u2i = ui + (horiz ? 0 : s), u2j = uj + (horiz ? s : 0), v2i = vi + (horiz ? 0 : s), v2j = vj + (horiz ? s : 0);
      if (u2i < 0 || u2j < 0 || u2i >= NX || u2j >= NZ || v2i < 0 || v2j < 0 || v2i >= NX || v2j >= NZ) continue;
      const u2 = id(u2i, u2j), v2 = id(v2i, v2j);
      if ([u2, v2].some(n => n === S || n === G || path0.includes(n))) continue;
      cut = [u, v]; bypass = [[u, u2], [u2, v2], [v2, v]];
      adj[u].delete(v); adj[v].delete(u); for (const [a, b] of bypass) link(a, b);
      break;
    }
    if (cut) break;
  }
  const path = sol(), onPath = new Set(path);
  if (path.length < 12 || path.length > 24) return null;
  // Wände zwischen Nachbarn ohne Strecke
  const walls = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (const [dx, dz] of [[1, 0], [0, 1]]) { const ni = i + dx, nj = j + dz; if (ni < NX && nj < NZ && !adj[id(i, j)].has(id(ni, nj)) && !(cut && ekey(id(i, j), id(ni, nj)) === ekey(cut[0], cut[1]))) walls.push([id(i, j), id(ni, nj)]); }
  r.shuffle(walls);
  // Ringschlüsse abseits des richtigen Wegs (der Umweg über den Ring ist lang)
  const loops = [], nLoops = 2 + Math.floor(r() * 2);
  for (const [a, b] of walls) { if (loops.length >= nLoops) break; if ((onPath.has(a) && onPath.has(b)) || a === S || b === S || a === G || b === G) continue; const dd = bfs(adj, a, N).d[b]; if (dd < 5 || dd > 11) continue; loops.push([a, b]); link(a, b); }
  // Eingestürzte Stummel: sehen aus wie Abzweige, enden nach wenigen Metern im Geröll
  const stubs = [], nStubs = 2 + Math.floor(r() * 2);
  for (const [a, b] of walls) { if (stubs.length >= nStubs) break; if (adj[a].has(b)) continue; const [p, q] = onPath.has(a) ? [a, b] : onPath.has(b) ? [b, a] : [null, null]; if (p == null || p === S || p === G || (cut && (p === cut[0] || p === cut[1])) || stubs.some(s => s[0] === p || s[0] === q || s[1] === p)) continue; stubs.push([p, q]); }
  // Gebaute Verbindungen je Kreuz (mit der abgerissenen Strecke) und echte Sackgassen
  const deg = (n) => adj[n].size + (cut && (n === cut[0] || n === cut[1]) ? 1 : 0);
  const dead = []; for (let n = 0; n < N; n++) if (deg(n) === 1 && n !== S && n !== G) dead.push(n);
  if (dead.length < 5 || dead.length > 10) return null;
  const final = sol(); if (final.join() !== path.join()) return null; // Ringe dürfen den richtigen Weg nicht abkürzen
  // Nächster Schritt von a nach b (für die Wegführung der Gegner). Zusatzknoten: N = Eingangshalle, N+1 = Wächterhalle
  const M = N + 2, nav = adj.map(s => new Set(s)); nav.push(new Set([S]), new Set([G])); nav[S].add(N); nav[G].add(N + 1);
  const hop = Array.from({ length: M }, () => new Int16Array(M).fill(-1));
  for (let b = 0; b < M; b++) { const { prev } = bfs(nav, b, M); for (let a = 0; a < M; a++) hop[a][b] = a === b ? a : prev[a]; }
  return { NX, NZ, N, S, G, adj, path, dead, loops, stubs, hop, id, cut, bypass, oldEast, deg };
}
export function makeMaze(seed = 49) {
  for (let k = 0; k < 400; k++) { const m = tryMaze(makeRng(((seed >>> 0) * 2654435761 + k * 40503 + 17) >>> 0)); if (m) { m.attempt = k; return m; } }
  throw new Error('Kein gültiger Irrgarten für Seed ' + seed);
}

// ---------------------------------------------------------------- Layout
// Grundflächen der Minen-Bauteile [x0, x1, z0, z1] in Metern (Bausatz „Erzlicht“, Größe 1), für das Aufräumen am Ende des Layouts
const FOOT3 = {
  Balkenschutt: [-1.1, 1.0, -1.05, 0.75], Barrel: [-0.39, 0.39, -0.39, 0.39], Bohrer: [-0.85, 0.85, -2.3, 0.87], BucketWooden_1: [-0.25, 0.25, -0.25, 0.25], CrateWooden: [-0.47, 0.47, -0.51, 0.51],
  Dampfrohr: [-1.29, 1.29, -0.62, 0.03], Dampfwinde: [-1.32, 1.54, -0.66, 0.82], Drehplatte: [-0.95, 0.95, -0.95, 0.95], Druckplatte: [-0.87, 0.87, -0.87, 0.87], Fels_1: [-0.45, 0.55, -0.4, 0.45], Fels_2: [-0.9, 0.8, -0.65, 0.85],
  Fels_3: [-0.34, 0.32, -0.34, 0.34], Felssaeule: [-1.14, 1.08, -1.12, 1.06], Felswand: [-2.17, 2.24, -0.49, 0.47], Feuerkorb: [-0.47, 0.5, -0.49, 0.49], Foerderkorb: [-1.12, 1.12, -1, 1.06], Geode: [-1, 1.03, -0.75, 0.87],
  Geroell: [-2.4, 2.5, -1.5, 1.4], Gleis_Bruch: [-0.55, 0.56, -1.17, 1.2], Helm: [-0.24, 0.24, -0.24, 0.27], Holzstapel: [-1.24, 1.31, -0.58, 0.58], Knochen: [-0.34, 0.38, -0.55, 0.45], Kohlehaufen: [-0.65, 0.75, -0.7, 0.7],
  Kerzen: [-0.16, 0.19, -0.19, 0.16], Lore_Kipp: [-1.1, 0.12, -0.84, 0.84], Kristall: [-0.52, 0.5, -0.56, 0.52], Leiter: [-0.28, 0.28, -0.05, 0.6], Leuchtpilz: [-0.32, 0.28, -0.34, 0.27], Lore: [-0.54, 0.54, -0.84, 0.84], Marken: [-0.33, 0.33, -0.05, 0.12],
  Prellbock: [-0.65, 0.65, -0.2, 0.92], Proben: [-0.31, 0.31, -0.21, 0.21], Schubkarre: [-0.39, 0.39, -0.7, 0.85], Seilrolle: [-0.3, 0.56, -0.31, 0.32], Skull: [-0.22, 0.22, -0.31, 0.28], Stalagmit: [-0.45, 0.42, -0.43, 0.38],
  Vesper: [-0.23, 0.29, -0.13, 0.15], Warnschild: [-0.77, 0.77, -0.28, 0.28], Werkzeug: [-0.63, 0.68, -0.38, 0.05], Erzader: [-0.8, 0.8, -0.28, 0.2], Stalaktit: [-0.46, 0.42, -0.44, 0.4], Kette: [-0.1, 0.1, -0.1, 0.1],
};

export function makeLayout3(seed = 49) {
  seed = (seed >>> 0) || 49;
  const r = makeRng((seed * 7919 + 5) >>> 0);
  const maze = makeMaze(seed), VAR = pickVariant(3, seed);   // Stimmung aus dem Seed: Standard, Glutschacht, Verfallene Stollen, Nebelgrube
  const { N, S, G, adj, path, dead, cut, bypass } = maze;
  const nodeX = (n) => (n % NX - (NX - 1) / 2) * SP * GS, nodeZ = (n) => (Math.floor(n / NX) - (NZ - 1) / 2) * SP * GS;
  const isOld = (n) => maze.oldEast ? n % NX >= 5 : n % NX <= 1;
  const nodes = []; for (let n = 0; n < N; n++) nodes.push({ id: n, x: nodeX(n), z: nodeZ(n), old: isOld(n), deg: maze.deg(n) });
  const HO = hoehle(nodeX(S) + GS / 2, TORWAND), entry = { id: N, x: HO.gx, z: TORWAND + 7.5 }, arena = { id: N + 1, x: nodeX(G) + GS / 2, z: nodeZ(G) - SP * GS - HALLE + 2.4, r: HALLE };
  nodes.push(entry, arena);
  const onPath = new Set(path), pathEdge = new Set(); for (let i = 0; i + 1 < path.length; i++) pathEdge.add(ekey(path[i], path[i + 1]));
  const byKey = new Set(bypass.map(([a, b]) => ekey(a, b))), cutKey = cut ? ekey(cut[0], cut[1]) : '';

  // ---- Raster: 1 = Sohle, 3 = Schlucht (offen, aber ohne Boden)
  const grid = new Uint8Array(CW * CH);
  const cx = (x) => Math.floor((x - X0) / GS + 1e-6), cz = (z) => Math.floor((z - Z0) / GS + 1e-6);
  const set = (i, j, v = 1) => { if (i > 0 && j > 0 && i < CW - 1 && j < CH - 1) grid[i + j * CW] = v; };
  const walk = (i, j) => i >= 0 && j >= 0 && i < CW && j < CH && grid[i + j * CW] !== 0;
  const pitCell = (i, j) => i >= 0 && j >= 0 && i < CW && j < CH && grid[i + j * CW] === 3;
  const walkAt = (x, z) => walk(cx(x), cz(z));
  const rect = (i0, j0, i1, j1, v = 1) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) set(i, j, v); };
  // Strecke der Breite w (Zellen) von A nach B, entlang einer Achse
  const drift = (ax, az, bx, bz, w) => {
    const h = Math.floor(w / 2);
    if (Math.abs(ax - bx) > Math.abs(az - bz)) rect(Math.min(cx(ax), cx(bx)) - h, cz(az) - h, Math.max(cx(ax), cx(bx)) - h + w, cz(az) - h + w);
    else rect(cx(ax) - h, Math.min(cz(az), cz(bz)) - h, cx(ax) - h + w, Math.max(cz(az), cz(bz)) - h + w);
  };
  // Strecken: rail = mit Gleis (der ursprüngliche Hauptweg samt abgerissener Brücke), main = Teil des richtigen Wegs
  const edges = [];
  const addEdge = (a, b, broken) => {
    const k = ekey(a, b), main = pathEdge.has(k), rail = broken || (main && !byKey.has(k)), old = (nodes[a].old && nodes[b].old) || VAR.id === 'zerfall', w = rail ? 5 : 4;   // verfallene Stollen: überall Ausbau wie im alten Teil
    const A = nodes[a], B = nodes[b], horiz = Math.abs(A.x - B.x) > 1, ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z), h = Math.floor(w / 2);
    // Querschnitt in Zellen und Mittellinie in Metern (ungerade Breiten liegen eine halbe Zelle versetzt)
    const l0 = (horiz ? cz(A.z) : cx(A.x)) - h, lat = (horiz ? Z0 : X0) + (l0 + w / 2) * GS;
    const e = { a, b, key: k, main, rail, old, w, broken: !!broken, loop: maze.loops.some(l => ekey(l[0], l[1]) === k), A, B, horiz, ux, uz, l0, lat, wM: w * GS, len: SP * GS, use: null,
      // Punkt auf der Strecke: t Meter hinter A, q Meter seitlich der Mittellinie
      at(t, q = 0) { return horiz ? { x: A.x + ux * t, z: lat + q } : { x: lat + q, z: A.z + uz * t }; } };
    edges.push(e); drift(A.x, A.z, B.x, B.z, w); return e;
  };
  for (let a = 0; a < N; a++) for (const b of adj[a]) if (a < b) addEdge(a, b, false);
  const cutEdge = cut ? addEdge(cut[0], cut[1], true) : null;
  const edgeOf = (a, b) => edges.find(e => e.key === ekey(a, b));
  // Kammern: Verladestation in der Mitte des Wegs, dazu die zwei tiefsten Sackgassen
  const depth = (n) => { let d = 0, c = n, p = -1; while (!onPath.has(c)) { const nx = [...adj[c]].find(q => q !== p); if (nx == null) break; p = c; c = nx; d++; if (d > 40) break; } return d; };
  const special = new Set([S, G, ...(cut || []), ...bypass.flat()]);
  let station = path[Math.floor(path.length * 0.5)]; for (let o = 0; o < 6 && special.has(station); o++) station = path[Math.floor(path.length * 0.5) + (o % 2 ? -1 : 1) * (1 + (o >> 1))] ?? station;
  const deep = [...dead].filter(n => !special.has(n)).sort((a, b) => depth(b) - depth(a) || a - b).slice(0, 2);
  const chambers = [{ n: station, kind: 'station', h: 6 }, ...(deep[0] != null ? [{ n: deep[0], kind: 'floez', h: 5 }] : []), ...(deep[1] != null ? [{ n: deep[1], kind: 'lager', h: 5 }] : [])].filter(c => !special.has(c.n) || c.kind !== 'station');
  // Nest der Kristallwitwe: große Kammer auf dem richtigen Weg, etwa nach zwei Dritteln (gerade Stelle im Weg: ihr Lager ersetzt die Gruppe dort)
  const aussen = (n) => n % NX === 0 || n % NX === NX - 1;   // äußere Spalten: hier liegen die großen Hallen
  const neben = (n) => n === G - 1 || n === G + 1 || aussen(n);   // läge neben dem Königstor und bräche in die Wächterhalle durch
  let nest = null; for (let o = 0; o < 40 && nest == null; o++) { const k = 2 * Math.round((path.length * 0.68 + (o % 2 ? -2 : 2) * ((o % 20 + 1) >> 1)) / 2), n = path[k]; if (n == null || neben(n) || k < 3 || k > path.length - 3 || special.has(n) || n === station || adj[station].has?.(n) || [...adj[station]].includes(n) || o < 20 && maze.stubs.some(s => s[0] === n) || chambers.some(c => c.n === n || [...adj[n]].includes(c.n))) continue; nest = n; }
  // Kurzer Weg ohne passende Stelle: dann zwischen zwei Gruppen (ungerade Stelle), damit Veshra auf keiner Karte fehlt; die Gruppen direkt daneben entfallen
  if (nest == null) for (let k = path.length - 3; k > 2 && nest == null; k--) { const n = path[k]; if (!neben(n) && !special.has(n) && n !== station && ![...adj[station]].includes(n) && !chambers.some(c => c.n === n || [...adj[n]].includes(c.n))) nest = n; }
  if (nest == null) for (let k = path.length - 3; k > 2 && nest == null; k--) { const n = path[k]; if (!special.has(n) && n !== station && ![...adj[station]].includes(n) && !chambers.some(c => c.n === n || [...adj[n]].includes(c.n))) nest = n; }
  const nestK = nest == null ? -9 : path.indexOf(nest);
  if (nest != null) chambers.push({ n: nest, kind: 'nest', h: NEST });
  for (const c of chambers) if (aussen(c.n) && c.kind !== 'nest') c.h = Math.min(c.h, 5);
  // Große Hallen am Rand (saele3.js): Zugang, Fläche und Kennung im Raster (feld: 1 + Nummer der Halle, 255 = Stadthöhle)
  const SA = planeSaele({ NX, NZ, GS, nodeX, nodeZ, r: makeRng((seed * 7349 + 1201) >>> 0), frei: (n) => nest == null || n !== nest && !(aussen(nest) && nest % NX === n % NX && Math.abs(nest - n) <= NX) }), feld = SA.feld = new Uint8Array(CW * CH);
  for (const s of SA.liste) { const nd = nodes[s.n], c = cx(nd.x), d = cz(nd.z); rect(s.dx < 0 ? c - 5 : c, d - 2, s.dx < 0 ? c : c + 6, d + 3); for (let j = 1; j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) if (s.boden(X0 + (i + 0.5) * GS, Z0 + (j + 0.5) * GS)) { set(i, j); feld[i + j * CW] = s.nr + 1; } }
  for (const c of chambers) { const nd = nodes[c.n], i = cx(nd.x), j = cz(nd.z); rect(i - c.h, j - c.h, i + c.h, j + c.h); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) set(i + (sx < 0 ? -c.h : c.h - 1), j + (sz < 0 ? -c.h : c.h - 1), 0); nd.chamber = c.kind; nd.h = c.h; }
  // Eingestürzte Stummel
  const stubs = maze.stubs.filter(s => s[0] !== nest && s[1] !== nest).map(([a, b]) => { const A = nodes[a], B = nodes[b], dx = Math.sign(B.x - A.x), dz = Math.sign(B.z - A.z), len = 7 * GS; drift(A.x, A.z, A.x + dx * len, A.z + dz * len, 4); return { x: A.x + dx * (len - 1.4), z: A.z + dz * (len - 1.4), dx, dz, a, b }; });
  // Eingangshalle (Süden) und Wächterhalle (Norden)
  { const c = cx(nodes[S].x), a = cz(nodes[S].z) - 2, b = cz(TORWAND); rect(c - 2, a, c + 3, b - 3); rect(c - 1, b - 3, c + 2, b + 3); }
  drift(nodes[G].x, nodes[G].z, arena.x, arena.z, 5);
  for (let j = cz(arena.z - FELS) - 3; j <= cz(arena.z + FELS) + 3; j++) for (let i = cx(arena.x - FELS) - 3; i <= cx(arena.x + FELS) + 3; i++) { const x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS; if (Math.hypot(x - arena.x, z - arena.z) < FELS) set(i, j); else if (Math.hypot(x - arena.x, z - arena.z) < FELS + 1.6 && !(z > arena.z && Math.abs(x - arena.x) < 3.2)) set(i, j, 0); }   // ringsum bleibt Fels stehen
  for (let j = cz(arena.z + 21); j <= cz(arena.z + 25.2); j++) for (let i = cx(arena.x) - 3; i <= cx(arena.x) + 3; i++) set(i, j);   // Vorhof: hier weitet sich der Stollen vor dem Königstor
  const pillars = [];   // vier tragende Säulen auf den Schrägen
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = arena.x + Math.cos(a) * HALLE * 0.62, z = arena.z + Math.sin(a) * HALLE * 0.62; for (let j = cz(z) - 2; j <= cz(z) + 2; j++) for (let i = cx(x) - 2; i <= cx(x) + 2; i++) if (Math.hypot(X0 + (i + 0.5) * GS - x, Z0 + (j + 0.5) * GS - z) < 0.82) set(i, j, 0); pillars.push({ x, z }); }
  // Nischen: kleine Ausbrüche in den Stößen, damit die Strecken nicht wie mit dem Lineal gezogen wirken
  for (let j = 2; j < STOLLEN - 2; j++) for (let i = 2; i < CW - 2; i++) { if (grid[i + j * CW] || r() > 0.06 || SA.nah(X0 + (i + 0.5) * GS, Z0 + (j + 0.5) * GS)) continue; const nb = walk(i + 1, j) + walk(i - 1, j) + walk(i, j + 1) + walk(i, j - 1); if (nb === 1 && !(walk(i + 1, j + 1) && walk(i - 1, j - 1)) && !(walk(i - 1, j + 1) && walk(i + 1, j - 1))) grid[i + j * CW] = 2; }
  for (let k = 0; k < grid.length; k++) if (grid[k] === 2) grid[k] = 1;
  // Stadthöhle: ab der Torwand gilt nur noch ihr eigener Umriss
  for (let j = Math.round((TORWAND - Z0) / GS); j < CH; j++) for (let i = 0; i < CW; i++) grid[i + j * CW] = 0;
  for (let j = Math.round((TORWAND - Z0) / GS); j < CH - 1; j++) for (let i = 1; i < CW - 1; i++) if (HO.boden(X0 + (i + 0.5) * GS, Z0 + (j + 0.5) * GS)) { set(i, j); feld[i + j * CW] = 255; }

  // ---- Gefahren verteilen: je Strecke höchstens eine, nichts in Kammern, an Eingang oder Halle
  const plain = (e) => !e.use && !nodes[e.a].chamber && !nodes[e.b].chamber && !e.loop;
  const idx = (e) => Math.min(path.indexOf(e.a) < 0 ? 99 : path.indexOf(e.a), path.indexOf(e.b) < 0 ? 99 : path.indexOf(e.b));
  const mainEdges = edges.filter(e => e.main).sort((p, q) => idx(p) - idx(q));
  const railEdges = mainEdges.filter(e => e.rail), sideEdges = edges.filter(e => !e.main && !e.broken);
  // Strecke, die von A (näher am Eingang) nach B läuft: für Dinge, die eine Richtung brauchen
  const fwd = (e) => { const ia = path.indexOf(e.a), ib = path.indexOf(e.b); return ia >= 0 && ib >= 0 && ib < ia ? { A: e.B, B: e.A, s: -1 } : { A: e.A, B: e.B, s: 1 }; };
  const pits = [], plates = [], vents = [], carts = [], squeezes = [];
  // Schlucht quer durch eine Strecke: n Zellen lang, mittig auf der Strecke
  function addPit(e, kind, n, o = {}) {
    e.use = kind;
    const c = e.horiz ? cx(e.A.x + e.ux * e.len / 2) : cz(e.A.z + e.uz * e.len / 2), a0 = c - Math.floor(n / 2), a1 = a0 + n;
    let l0 = e.l0, l1 = e.l0 + e.w;
    const ledge = o.ledge ? (r() < 0.5 ? -1 : 1) : 0; if (ledge < 0) l0 += 1; else if (ledge > 0) l1 -= 1;      // schmaler Sims an einem Stoß bleibt stehen
    if (e.horiz) rect(a0, l0, a1, l1, 3); else rect(l0, a0, l1, a1, 3);
    const A0 = (e.horiz ? X0 : Z0) + a0 * GS, A1 = (e.horiz ? X0 : Z0) + a1 * GS, Q0 = (e.horiz ? Z0 : X0) + l0 * GS, Q1 = (e.horiz ? Z0 : X0) + l1 * GS;
    const p = { id: kind + pits.length, kind, horiz: e.horiz, x0: e.horiz ? A0 : Q0, x1: e.horiz ? A1 : Q1, z0: e.horiz ? Q0 : A0, z1: e.horiz ? Q1 : A1, a0: A0, a1: A1, q0: Q0, q1: Q1, lat: e.lat, w: e.wM, open: kind !== 'boden', safe: null, ledge, edge: e, rail: e.rail, bars: [],
      cx: e.horiz ? (A0 + A1) / 2 : (Q0 + Q1) / 2, cz: e.horiz ? (Q0 + Q1) / 2 : (A0 + A1) / 2 };
    if (kind === 'bruecke') { const hw = 1.1; p.bridge = hw; p.safe = e.horiz ? { x0: A0 - 0.4, x1: A1 + 0.4, z0: e.lat - hw, z1: e.lat + hw } : { x0: e.lat - hw, x1: e.lat + hw, z0: A0 - 0.4, z1: A1 + 0.4 }; }
    pits.push(p); return p;
  }
  if (cutEdge) addPit(cutEdge, 'bruch', 5);
  { // Bohlenbrücke über eine Schlucht: auf dem richtigen Weg, im letzten Drittel
    const c = railEdges.filter(plain).filter(e => idx(e) >= path.length * 0.55 && idx(e) < path.length - 2); const e = c.length ? c[Math.floor(r() * c.length)] : railEdges.filter(plain)[0];
    if (e) addPit(e, 'bruecke', 4); }
  { // Einbrechender Boden: morsche Bohlen über einem alten Schacht, bevorzugt im alten Teil und auf dem Weg zu einer Sackgasse
    const c = sideEdges.filter(plain).sort((p, q) => (q.old - p.old) || ((dead.includes(q.a) || dead.includes(q.b)) - (dead.includes(p.a) || dead.includes(p.b))) || (p.a - q.a) || (p.b - q.b));
    if (c[0]) addPit(c[0], 'boden', 3, { ledge: true }); }
  { // Rollende Lore: längste gerade Gleisstrecke; die Lore kommt dem Spieler entgegen und zerschellt am Streckenende
    let best = null;
    for (let k = 1; k + 1 < path.length; k++) {
      const e1 = edgeOf(path[k], path[k + 1]); if (!e1 || !e1.rail || !plain(e1)) continue;
      const e2 = k + 2 < path.length ? edgeOf(path[k + 1], path[k + 2]) : null, n1 = nodes[path[k + 1]];
      const straight = e2 && e2.rail && plain(e2) && e2.horiz === e1.horiz && !n1.chamber;
      const score = (straight ? 2 : 1) + r() * 0.5; if (!best || score > best.score) best = { k, e1, e2: straight ? e2 : null, score };
    }
    if (best) {
      const A = nodes[path[best.k]], B = nodes[path[best.k + (best.e2 ? 2 : 1)]], e = best.e1, len = best.e2 ? 2 * e.len : e.len, ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z);
      e.use = 'lore'; if (best.e2) best.e2.use = 'lore';
      const P = (t) => e.horiz ? { x: A.x + ux * t, z: e.lat } : { x: e.lat, z: A.z + uz * t };
      const from = P(len - 1.6), to = P(2.6), trig = P(4.2);
      carts.push({ id: 'lore0', x0: from.x, z0: from.z, x1: to.x, z1: to.z, len: len - 4.2, ux: -ux, uz: -uz, horiz: e.horiz, tx: trig.x, tz: trig.z, lat: e.lat, speed: best.e2 ? 6.6 : 5.2, warn: 1.15 });
    }
  }
  { // Dampfaustritt im Takt: zwei auf dem Gleisweg, einer in einer Nebenstrecke
    const pick = (list, n) => { const c = list.filter(plain); r.shuffle(c); return c.slice(0, n); };
    for (const e of [...pick(railEdges.filter(e => idx(e) >= 1), 2), ...pick(sideEdges, 1)]) {
      e.use = 'dampf'; const t = e.len * (0.4 + r() * 0.2), side = r() < 0.5 ? -1 : 1, p = e.at(t, 0);
      vents.push({ id: 'dampf' + vents.length, x: p.x, z: p.z, horiz: e.horiz, side, w: e.wM, lat: e.lat, per: 3.8 + r() * 1.2, ph: r() * 4, warn: 0.75, on: 1.5,
        x0: e.horiz ? p.x - 0.75 : e.lat - e.wM / 2, x1: e.horiz ? p.x + 0.75 : e.lat + e.wM / 2, z0: e.horiz ? e.lat - e.wM / 2 : p.z - 0.75, z1: e.horiz ? e.lat + e.wM / 2 : p.z + 0.75 });
    }
    // Steinschlag-Fallen mit Druckplatte: auf dem Umweg (ohne Gleis) und in Nebenstrecken
    const by = edges.filter(e => byKey.has(e.key) && plain(e)); r.shuffle(by);
    for (const e of [...by.slice(0, 1), ...pick(sideEdges, 2)]) {
      e.use = 'platte'; const t = e.len * (0.42 + r() * 0.16), q = (r() - 0.5) * 0.8, p = e.at(t, q);
      plates.push({ id: 'platte' + plates.length, x: p.x, z: p.z, r: 2.3, horiz: e.horiz });
    }
    // Teilverbruch auf dem richtigen Weg: der halbe Querschnitt liegt voll Geröll, man zwängt sich vorbei
    const e = pick(mainEdges.filter(e => idx(e) >= 1), 1)[0];
    if (e) { e.use = 'enge'; const A = e.A, B = e.B, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, horiz = e.horiz, i = cx(mx), j = cz(mz); if (horiz) rect(i - 2, j - 2, i + 2, j, 0); else rect(i - 2, j - 2, i, j + 2, 0); squeezes.push({ x: mx + (horiz ? 0 : -1.2 * WEIT), z: mz + (horiz ? -1.2 * WEIT : 0), rot: horiz ? 0 : Math.PI / 2 }); }
  }

  // ---- Seitengrotten: kleine Kammern im Gestein zwischen den Strecken (Durchschlupf drei Zellen breit, dahinter fünf mal fünf Zellen). Hier findet
  // Platz, was in den engen Stollen keinen hätte (lebensplan.js). Nur an Strecken ohne Gefahr und ohne Kammer; eigener Würfel.
  const grotten = [];
  { const q = makeRng((seed * 48271 + 31) >>> 0), kand = [];
    for (const e of edges) {
      if (e.use || e.broken || nodes[e.a].chamber || nodes[e.b].chamber || e.a === S || e.b === S || e.a === G || e.b === G) continue;
      const m = e.horiz ? cx(e.A.x + e.ux * e.len / 2) : cz(e.A.z + e.uz * e.len / 2);
      for (const sd of [-1, 1]) {
        const zelle = (a, b) => { const l = sd < 0 ? e.l0 - 1 - b : e.l0 + e.w + b; return e.horiz ? [m + a, l] : [l, m + a]; };
        const lose = []; let ok = true, tor = true; for (let b = 0; b <= 6 && ok; b++) for (let a = -3; a <= 3; a++) { const [i, j] = zelle(a, b); if (i < 2 || j < 2 || i > CW - 3 || j > CH - 3) ok = false; else if (SA.nah(X0 + (i + 0.5) * GS, Z0 + (j + 0.5) * GS)) ok = false; else if (walk(i, j)) lose.push([i, j]); }
        for (let a = -1; a <= 1; a++) { const [i, j] = zelle(a, -1); if (!walk(i, j)) tor = false; }
        if (!ok || !tor || lose.length > 3) continue;   // bis zu drei einzelne Nischenzellen dürfen verschwinden, mehr wäre ein Nachbarstollen
        kand.push({ e, sd, zelle, lose, m, w: (e.main ? 1 : 0) + (onPath.has(e.a) || onPath.has(e.b) ? 0.6 : 0) + q() });
      }
    }
    while (grotten.length < 7 && kand.length) {
      let best = null, bw = -1e9; for (const k of kand) { const [i, j] = k.zelle(0, 3), x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS, d = grotten.reduce((s, g) => Math.min(s, Math.hypot(g.x - x, g.z - z)), 24), w = k.w + d * 0.12; if (d > 7 && w > bw) { bw = w; best = { k, x, z }; } }
      if (!best) break; const { k, x, z } = best, e = k.e; for (const [i, j] of k.lose) set(i, j, 0);
      for (let b = 0; b <= 5; b++) for (let a = -2; a <= 2; a++) { if (b === 0 && Math.abs(a) === 2 || b === 5 && Math.abs(a) === 2) continue; const [i, j] = k.zelle(a, b); set(i, j); }
      e.use = 'grotte'; grotten.push({ x, z, dx: e.horiz ? 0 : k.sd, dz: e.horiz ? k.sd : 0, edge: e, side: k.sd, t: Math.abs((e.horiz ? X0 : Z0) + (k.m + 0.5) * GS - (e.horiz ? e.A.x : e.A.z)) });
      for (let i = kand.length - 1; i >= 0; i--) if (kand[i].e === e) kand.splice(i, 1);
    }
  }

  // ---- Kollision: Felskanten in Läufen zusammengefasst. col = Gegner und Geschosse (mit Sperren an den Schluchten), colP = Spieler (kann hineinfallen)
  const col = new Colliders(4, 150), colP = new Colliders(4, 150);
  const seg = (ax, az, bx, bz, rr, tag) => [col.addSeg(ax, az, bx, bz, rr, tag), colP.addSeg(ax, az, bx, bz, rr, tag)];
  // Oberkanten für den Besen: Was über ein Bauteil gesetzt wird (setz), hält Flieger nur bis zu dessen Dach auf
  let dach = 1e9; const HOCH3 = { HausA: 11.2, HausB: 11.6, HausC: 10.8, Schmiede: 10, Kran: 6, Lampe: 3.4, Pochwerk: 7.6, Speicher: 6.9, Stand: 2.7, Kanzel: 7.1, Steg: 6.3, Hochofen: 11.4, Giesserei: 5.4, Drehkran: 9.8, Pumpwerk: 6.7, Zahnradwand: 7.2, Steinbrecher: 5.9, Kristallader_Wand: 6.7, Kristallader_Boden: 5.2, Zwergentafel: 2.2, Goldlager: 3.4, Runenamboss: 5.4, Kristallschleife: 3.8, Erzbunker: 7.8, Zwergenwaechter: 9.8, Zwergentor: 13.2, Quellkopf: 6.3, Amboss: 1.6, Becken: 2.6 };
  const unterm = (n, o) => { dach = (HOCH3[n.replace(/^(B3|EH|WE3)_/, '')] ?? 1e9) * (o?.sy || 1); }, bisDach = (l) => { for (const c of l) c.top = dach; return l; };
  const circle = (x, z, rr, tag) => { const c = col.addCircle(x, z, rr, tag), d = colP.addCircle(x, z, rr, tag); return [c, d]; };
  const kante = (i, j, k, l) => { const a = walk(i, j); return a !== walk(k, l) && !feld[a ? i + j * CW : k + l * CW]; };   // in den großen Höhlen folgt die Wand dem Umriss, nicht dem Raster
  for (let j = 1; j < CH; j++) { let run = -1; for (let i = 0; i <= CW; i++) { const b = i < CW && kante(i, j, i, j - 1); if (b && run < 0) run = i; if (!b && run >= 0) { seg(X0 + run * GS, Z0 + j * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }
  for (let i = 1; i < CW; i++) { let run = -1; for (let j = 0; j <= CH; j++) { const b = j < CH && kante(i, j, i - 1, j); if (b && run < 0) run = j; if (!b && run >= 0) { seg(X0 + i * GS, Z0 + run * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }
  for (const s of SA.liste) saalwand(s, (a, b, c, d, rr) => seg(a, b, c, d, rr, 'fels'));
  { const P = [[HO.gx + 1.95, TORWAND - 0.2], [HO.gx + 2.3, TORWAND + 0.9], [HO.gx + 7.5, TORWAND + 1.0]], a0 = -Math.atan2(HO.B, 7.9), n = 60; for (let i = 0; i <= n; i++) { const [x, z] = HO.rand(a0 + (Math.PI - 2 * a0) * i / n); P.push([HO.x + (x - HO.x) * 0.955, HO.z + (z - HO.z) * 0.955]); }
    P.push([HO.gx - 7.5, TORWAND + 1.0], [HO.gx - 2.3, TORWAND + 0.9], [HO.gx - 1.95, TORWAND - 0.2]); for (let i = 0; i + 1 < P.length; i++) seg(...P[i], ...P[i + 1], 0.25, 'fels'); }
  // Sperren für Gegner: 0,3 m innerhalb der Schlucht, an Brücken bleibt eine Gasse frei
  for (const p of pits) {
    const d = 0.3, bar = (a0, q0, a1, q1) => { const c = p.horiz ? col.addSeg(a0, q0, a1, q1, 0.12, 'schlucht') : col.addSeg(q0, a0, q1, a1, 0.12, 'schlucht'); c.off = !p.open; p.bars.push(c); };
    const ch = p.bridge ? p.bridge + 0.34 : 0;
    for (const a of [p.a0 + d, p.a1 - d]) { if (ch) { bar(a, p.q0, a, p.lat - ch); bar(a, p.lat + ch, a, p.q1); } else bar(a, p.q0, a, p.q1); }
    if (ch) for (const s of [-1, 1]) bar(p.a0 + d, p.lat + s * ch, p.a1 - d, p.lat + s * ch);
    if (p.ledge) { const q = p.ledge < 0 ? p.q0 + d : p.q1 - d; bar(p.a0 + d, q, p.a1 - d, q); }
  }
  // Höhe: die Simulation rechnet mit flachen Gruben (Geschosse fliegen darüber), der Spieler fällt tief
  const pitAt = (x, z, m = 0) => { for (const p of pits) if (p.open && x > p.x0 + m && x < p.x1 - m && z > p.z0 + m && z < p.z1 - m && !(p.safe && x > p.safe.x0 && x < p.safe.x1 && z > p.safe.z0 && z < p.safe.z1)) return p; return null; };
  const heightAt = (x, z) => pitAt(x, z) ? -PIT_SIM : 0;
  const groundAt = (x, z) => pitAt(x, z, PIT_EDGE) ? -PIT_FALL : 0;
  const setPit = (id, open) => { const p = pits.find(q => q.id === id); if (!p) return null; p.open = open; for (const c of p.bars) c.off = !open; return p; };
  // Ausgangszustand der Fallen (neuer Run auf derselben Karte)
  const resetHazards = () => { for (const p of pits) setPit(p.id, p.kind !== 'boden'); for (const c of carts) for (const k of c.stop) k.off = true; };

  // ---- Firsthöhe: Strecken 4,9 m, Kammern höher, die Kuppel der Wächterhalle steigt bis 12 m, die großen Hallen bis 14 m
  const ceilAt = (x, z) => {
    let h = FIRST;
    for (const c of chambers) { const nd = nodes[c.n], d = Math.max(Math.abs(x - nd.x), Math.abs(z - nd.z)); if (d < c.h * GS + 0.5) h = Math.max(h, FIRST + (c.kind === 'nest' ? 4.6 : 2.6) * Math.min(1, (c.h * GS + 0.5 - d) / 3.2)); }
    for (const g of grotten) { const d = Math.max(Math.abs(x - g.x), Math.abs(z - g.z)); if (d < 3.7) h = Math.max(h, FIRST + 1.1 * Math.min(1, (3.7 - d) / 1.8)); }
    const da = Math.hypot(x - arena.x, z - arena.z); if (da < 19.7) h = Math.max(h, 7.0 + 5.2 * Math.sqrt(Math.max(0, 1 - (da / 19.25) ** 2)));   // Kassettenkuppel
    { const d = Math.max(Math.abs(x - arena.x) - 2.4, Math.abs(z - arena.z - 23.6) - 1.4); if (z > arena.z + 21 && d < 1.6) h = Math.max(h, FIRST + 1.3 * Math.min(1, (1.6 - d) / 1.6)); }   // Vorhof des Königstors
    if (z > TORWAND + 0.1) h = Math.max(h, HO.hoch(x, z));
    { const s = SA.bei(x, z); if (s) h = Math.max(h, s.hoch(x, z)); }
    for (const p of pits) { const d = Math.max(Math.abs(x - p.cx) - (p.x1 - p.x0) / 2, Math.abs(z - p.cz) - (p.z1 - p.z0) / 2); if (d < 1.6) h = Math.max(h, FIRST + 1.4 * Math.min(1, (1.6 - d) / 1.6)); }
    return h;
  };

  // ---- Ausstattung
  // Gleise liegen von Plattenrand zu Plattenrand: Stücke von 2,4 m, so gestreckt oder gestaucht (l), dass sie genau aufgehen
  const railNode = new Set(); for (const e of edges) if (e.rail) { railNode.add(e.a); railNode.add(e.b); }
  const PLATTE = 0.93, gleise = (x0, z0, ux, uz, von, bis) => { const n = Math.max(1, Math.round((bis - von) / 2.4)), d = (bis - von) / n; if (d < 0.6) return; for (let i = 0; i < n; i++) { const t = von + (i + 0.5) * d; rails.push({ x: x0 + ux * t, z: z0 + uz * t, rot: ux ? Math.PI / 2 : 0, l: d / 2.4 }); } };
  koenigsstrecken(edges, SA.liste, makeRng((seed * 5557 + 77) >>> 0), VAR.id === 'zerfall' ? 5 : 9);
  const boegen = [], pfeiler = [], pflaster = [];   // Königsstrecken
  const frames = [], rails = [], props = [], lamps = [], webs = [], signs = [], planks = [], seams = [], decals = [];
  const LH = 3.35;   // hier hängen die Grubenlampen
  const prop = (n, x, z, rot = 0, s = 1, y = 0, solid = 0) => { const p = { n, x, y, z, rot, s, solid }; props.push(p); return p; };   // solid: Radius der Kollision, wird am Ende angelegt
  const lamp = (x, z, y, green, k = 1) => lamps.push({ x, y, z, c: green ? [0.55, 1.0, 0.5] : [1.0, 0.72, 0.42], k, green });   // warmes Öllicht, grün an alten Strecken
  const glowAt = (x, y, z, c, k, R = 5) => lamps.push({ x, y, z, c, k, R, soft: 2.2, hidden: true });
  // Abschnitte einer Strecke, die frei bleiben müssen (Schlucht, Falle, Dampf): [von, bis] in Metern hinter A
  const keepOut = (e) => { const out = []; const T = (x, z) => e.horiz ? (x - e.A.x) * e.ux : (z - e.A.z) * e.uz;
    for (const p of pits) if (p.edge === e) { const a = T(p.horiz ? p.a0 : p.cx, p.horiz ? p.cz : p.a0), b = T(p.horiz ? p.a1 : p.cx, p.horiz ? p.cz : p.a1); out.push([Math.min(a, b) - 0.9, Math.max(a, b) + 0.9, p]); }
    for (const v of vents) { const t = T(v.x, v.z); if (Math.abs((e.horiz ? v.z : v.x) - e.lat) < 0.5 && t > 0 && t < e.len) out.push([t - 1.0, t + 1.0]); }
    for (const q of plates) { const t = T(q.x, q.z); if (Math.abs((e.horiz ? q.z : q.x) - e.lat) < 1.2 && t > 0 && t < e.len) out.push([t - 1.2, t + 1.2]); }
    for (const g of grotten) if (g.edge === e) out.push([g.t - 2.3, g.t + 2.3]);   // Durchschlupf in die Grotte: davor steht und hängt nichts
    if (e.a === nest) out.push([-1, NEST * GS + 0.4]); if (e.b === nest) out.push([e.len - NEST * GS - 0.4, e.len + 1]);   // im Kristallnest kein Ausbau
    return out; };
  for (const e of edges) {
    const { A, B, horiz, ux, uz, len, wM } = e, rot = horiz ? Math.PI / 2 : 0, ko = keepOut(e), free = (t, m = 0) => !ko.some(([a, b]) => t > a - m && t < b + m);
    const pit = ko.find(k => k[2])?.[2];
    const wallRot = (s) => horiz ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2); // Rücken des Bausteins an den Stoß auf Seite s
    // Türstöcke alle 3,75 m, im alten Teil morsch, schief oder gebrochen. In den Königsstrecken tragen steinerne Bögen den Berg (saele3.js)
    for (let t = 3.75; t < len - 1.9; t += 3.75) {
      const { x, z } = e.at(t);
      if (!walkAt(x, z) || !free(t) || e.stein) continue;
      const kind = e.old ? (r() < 0.22 ? 'bruch' : 'alt') : r() < 0.06 ? 'alt' : 'neu';
      frames.push({ x, z, rot, w: wM, kind, tilt: e.old ? (r() - 0.5) * 0.14 : (r() - 0.5) * 0.03 });
      if (kind !== 'bruch' && free(t + 1.875, 0.4) && r() < (e.old ? 0.35 : 0.75)) planks.push({ x: x + ux * 1.875, z: z + uz * 1.875, rot, w: wM, old: e.old });
      if (e.old && r() < 0.55) webs.push({ x, z, rot, w: wM, side: r() < 0.5 ? -1 : 1 });
    }
    // Königsstrecke: drei Steinbögen, dazwischen Wandpfeiler mit Laterne, ohne Gleis gepflastert
    if (e.stein) { for (const t of [2.9, 8.75, 14.6]) { const c = e.at(t); if (!free(t, 0.3) || !walkAt(c.x, c.z)) continue; boegen.push({ x: c.x, z: c.z, rot, w: wM }); for (const s of [-1, 1]) { const f = e.at(t, s * (wM / 2 - 0.42)); circle(f.x, f.z, 0.46, 'wall'); } }
      for (const t of [5.8, 11.7]) for (const s of [-1, 1]) { const f = e.at(t, s * (wM / 2 - 0.05)); if (!free(t, 0.6) || walkAt(e.at(t, s * (wM / 2 + 0.5)).x, e.at(t, s * (wM / 2 + 0.5)).z)) continue; pfeiler.push({ x: f.x, z: f.z, rot: wallRot(-s) }); const g = e.at(t, s * (wM / 2 - 0.55)), q = e.at(t, s * (wM / 2 - 1.3)); circle(g.x, g.z, 0.5, 'wall'); lamps.push({ x: q.x, y: 2.65, z: q.z, c: [1.0, 0.66, 0.36], k: 1.0, R: 8, soft: 6, crystal: true, hidden: true }); }
      if (!e.rail) for (let t = 2; t < len; t += 4) { const c = e.at(t); if (free(t, 1.6)) for (const s of [-1, 1]) { const f = e.at(t, s * 1.02); pflaster.push({ x: f.x, z: f.z, rot: rot + (s > 0 ? 0 : Math.PI) }); } } }
    // Lampen: am richtigen Weg bläulich-weiß und dichter, in Nebenstrecken spärlich, im alten Teil grün
    const spots = e.main || e.rail ? [0.2, 0.5, 0.8] : e.old ? (r() < 0.6 ? [0.3, 0.72] : [0.5]) : r() < 0.75 ? [0.3, 0.7] : [0.5];
    for (const f of spots) { let t = len * f; if (!free(t)) t = t < len / 2 ? Math.max(1.2, (ko[0]?.[0] ?? t) - 0.6) : Math.min(len - 1.2, (ko[0]?.[1] ?? t) + 0.6); const { x, z } = e.at(t); lamp(x, z, LH, e.old || (!e.main && !e.rail && r() < 0.5), e.main ? 1 : 0.8); }
    // Gleis: endet an abgerissenen Brücken, läuft über Bohlenbrücken weiter
    if (e.rail) { const u = e.ux || e.uz, p0 = e.at(0), von = u * GS / 2 + PLATTE, bis = len + u * GS / 2 - PLATTE, g = (a, b) => gleise(p0.x, p0.z, e.ux, e.uz, a, b);
      if (pit && pit.kind === 'bruch') { const k = ko.find(q => q[2]); g(von, k[0] - 0.35); g(k[1] + 0.35, bis); } else g(von, bis); }   // am Bruch liegen schon 1,25 m Gleis_Bruch (keepOut rechnet 0,9 m Rand dazu)
    // Kohleflöz an einem Stoß
    if (!e.old && r() < 0.5 && !ko.length) seams.push({ x: e.at(len / 2).x, z: e.at(len / 2).z, horiz, w: wM, side: r() < 0.5 ? -1 : 1, len: 6 + r() * 5 });
    // Kleinkram an den Stößen: zwei bis vier Dinge je Strecke
    const things = e.old ? ['Fels_1', 'Fels_3', 'Knochen', 'Skull', 'Stalagmit', 'Leuchtpilz', 'Leuchtpilz', 'Balkenschutt', 'Fels_1'] : ['Kohlehaufen', 'CrateWooden', 'Barrel', 'Fels_1', 'BucketWooden_1', 'Werkzeug', 'Schubkarre', 'Seilrolle', 'Holzstapel', 'Leiter', 'Stalagmit', 'Fels_3', 'Leuchtpilz'];
    const nThings = 4 + Math.floor(r() * 4);
    for (let k = 0; k < nThings; k++) {
      const t = 1.6 + r() * (len - 3.2), s = r() < 0.5 ? -1 : 1, what = r.pick(things); if (!free(t, 0.4)) continue;
      const big = what === 'Holzstapel' || what === 'Balkenschutt', inset = what === 'Leiter' ? 0.16 : big ? 0.75 : 0.55, p = e.at(t, s * (wM / 2 - inset));
      if (!walkAt(p.x, p.z) || props.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.3)) continue;
      const along = horiz ? 0 : Math.PI / 2;
      if (what === 'Leiter') { const f = e.at(t, s * (wM / 2 - 0.66)); props.push({ n: what, x: f.x, y: 0, z: f.z, rot: wallRot(s), s: 1, lean: 0.21 }); continue; }
      if (what === 'Werkzeug') { const f = e.at(t, s * (wM / 2 - 0.12)); props.push({ n: what, x: f.x, y: 0, z: f.z, rot: wallRot(s), s: 1, flat: true }); continue; }
      if (what === 'Leuchtpilz') { const pp = e.at(t, s * (wM / 2 - 0.3)); props.push({ n: what, x: pp.x, y: 0, z: pp.z, rot: r() * 6.28, s: 0.9 + r() * 0.6 }); glowAt(pp.x, 0.35, pp.z, [0.16, 0.85, 0.7], 0.7, 4.2); continue; }
      prop(what, p.x, p.z, big ? along + (r() - 0.5) * 0.2 : r() * 6.28, what === 'Kohlehaufen' ? 0.55 : what === 'Stalagmit' ? 0.7 + r() * 0.5 : 1, 0, what === 'CrateWooden' || what === 'Barrel' ? 0.45 : big ? 0.6 : 0);
    }
    // Tropfsteine und Ketten an der Firste, Erzadern am Stoß, Pfützen auf der Sohle
    if (r() < (e.old ? 0.9 : 0.35)) { const t = 1.5 + r() * (len - 3); if (free(t)) { const p = e.at(t, (r() - 0.5) * (wM - 1.4)); props.push({ n: 'Stalaktit', x: p.x, y: FIRST - 0.03, z: p.z, rot: r() * 6.28, s: 1.2 + r() * 1.1, top: true }); } }
    if (!e.old && r() < 0.3) { const t = 2 + r() * (len - 4); if (free(t)) { const p = e.at(t, (r() < 0.5 ? -1 : 1) * (wM / 2 - 0.5)); props.push({ n: 'Kette', x: p.x, y: FIRST - 0.3, z: p.z, rot: r() * 6.28, s: 1.6, top: true }); } }
    if (r() < 0.4) { const t = 2 + r() * (len - 4), s = r() < 0.5 ? -1 : 1, p = e.at(t, s * (wM / 2 + 0.02)); props.push({ n: 'Erzader', x: p.x, y: 1.1 + r() * 1.7, z: p.z, rot: wallRot(s), s: 1.2 + r() * 0.8, wall: true }); const g = e.at(t, s * (wM / 2 - 0.5)); glowAt(g.x, 1.3, g.z, [0.85, 0.55, 0.16], 0.45, 3.4); }
    for (let k = 0; k < 2; k++) if (r() < 0.55) { const t = 1 + r() * (len - 2); if (free(t, -0.2)) { const p = e.at(t, (r() - 0.5) * (wM - 1.2)); decals.push({ k: 'pfuetze', x: p.x, z: p.z, s: 0.5 + r() * 0.7, rot: r() * 6.28 }); } }
  }
  // Kreuze: Drehplatte auf dem Gleis, Wegweiser an echten Abzweigen des richtigen Wegs, Lampe an Nebenkreuzen
  for (const n of railNode) { const nd = nodes[n]; prop('Drehplatte', nd.x + GS / 2, nd.z + GS / 2, 0, 1, 0); }
  for (let k = 0; k < path.length; k++) {
    const nd = nodes[path[k]];
    const fork = nd.deg >= 3 || (cut && (path[k] === cut[0] || path[k] === cut[1]));
    if (fork && k + 1 < path.length && (k % 2 === 0 || path[k] === cut?.[0] || path[k] === cut?.[1])) { const nx = nodes[path[k + 1]], pv = nodes[path[k - 1] ?? S], sx = (nx.x - nd.x) || -(pv.x - nd.x) || 1, sz = (nx.z - nd.z) || -(pv.z - nd.z) || 1; signs.push({ x: nd.x + GS / 2 + Math.sign(sx) * 1.45 * WEIT, z: nd.z + GS / 2 + Math.sign(sz) * 1.45 * WEIT, dir: Math.atan2(nx.x - nd.x, nx.z - nd.z) }); }
  }
  for (const nd of nodes.slice(0, N)) if (nd.deg >= 3 && !onPath.has(nd.id) && r() < 0.6) lamp(nd.x, nd.z, LH, nd.old || r() < 0.5, 0.8);
  // Abstellgleis: ein Stück Gleis mit Prellbock und Lore in einer Nebenstrecke direkt am Weg (führt in die Irre)
  { const e = edges.find(q => !q.main && !q.old && !q.use && !q.broken && (onPath.has(q.a) || onPath.has(q.b)) && nodes[q.a].deg + nodes[q.b].deg > 3);
    if (e) { const A = nodes[onPath.has(e.a) ? e.a : e.b], B = nodes[onPath.has(e.a) ? e.b : e.a], ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z), rot = ux ? Math.PI / 2 : 0, an = railNode.has(A.id) ? GS / 2 : 0, x0 = A.x + (uz ? an : 0), z0 = A.z + (ux ? an : 0);   // schließt an die Drehplatte an, wenn dort eine liegt
      gleise(x0, z0, ux, uz, an ? (ux || uz) * an + PLATTE : 1.4, 8.6); prop('Lore', x0 + ux * 5.6, z0 + uz * 5.6, rot, 1, 0.1, 0.6); props.push({ n: 'Prellbock', x: x0 + ux * 8.3, y: 0, z: z0 + uz * 8.3, rot, s: 1 }); } }
  // Stummel: Geröll bis unter die Firste, davor ein gebrochener Türstock
  for (const s of stubs) { const rot = Math.atan2(s.dx, s.dz), k = WEIT; props.push({ n: 'Geroell', x: s.x, y: 0, z: s.z, rot: rot + Math.PI, s: 0.82 * k, k: 2.4 }); seg(s.x - s.dz * 1.6 * k - s.dx * 1.3 * k, s.z - s.dx * 1.6 * k - s.dz * 1.3 * k, s.x + s.dz * 1.6 * k - s.dx * 1.3 * k, s.z + s.dx * 1.6 * k - s.dz * 1.3 * k, 0.5, 'ding'); frames.push({ x: s.x - s.dx * 2.6 * k, z: s.z - s.dz * 2.6 * k, rot: s.dx ? Math.PI / 2 : 0, w: 4 * GS, kind: 'bruch', tilt: 0.1, ende: true }); lamp(s.x - s.dx * 3.4 * k, s.z - s.dz * 3.4 * k, LH, true, 0.7); props.push({ n: 'Balkenschutt', x: s.x - s.dx * 2.0 * k + s.dz * 0.9, y: 0, z: s.z - s.dz * 2.0 * k + s.dx * 0.9, rot: rot + 0.6, s: 1.1, fest: 1 }); }
  for (const q of squeezes) { props.push({ n: 'Geroell', x: q.x, y: 0, z: q.z, rot: q.rot + Math.PI / 2, s: 0.5 * WEIT, k: 2 }); prop('Fels_2', q.x + 1.4, q.z + 0.9, 1, 1.2, 0).fest = 1; frames.push({ x: q.x, z: q.z, rot: q.rot ? 0 : Math.PI / 2, w: 2.4 * WEIT, kind: 'bruch', tilt: 0.2 }); }
  // Schluchten: Warnlampen an beiden Kanten, abgerissene Gleise, Geröll am Rand
  for (const p of pits) {
    for (const [a, s] of [[p.a0, -1], [p.a1, 1]]) {
      const P = (da, q) => p.horiz ? { x: a + s * da, z: p.lat + q } : { x: p.lat + q, z: a + s * da };
      if (p.kind !== 'boden') { const l = P(0.9, (p.w / 2 - 0.5) * (a === p.a0 ? 1 : -1)); lamps.push({ x: l.x, y: 3.0, z: l.z, c: [1.0, 0.62, 0.3], k: 1.2, warn: true }); const st = P(0.45, -(p.w / 2 - 0.45) * (a === p.a0 ? 1 : -1)); props.push({ n: 'Fels_3', x: st.x, y: 0, z: st.z, rot: a, s: 1.1 }); }
      if (p.kind === 'bruch') { const g = P(0.05, 0); props.push({ n: 'Gleis_Bruch', x: g.x, y: 0, z: g.z, rot: p.horiz ? (s < 0 ? -Math.PI / 2 : Math.PI / 2) : (s < 0 ? Math.PI : 0), s: 1 }); const w = P(1.6, (p.w / 2 - 0.7) * (a === p.a0 ? -1 : 1)); props.push({ n: 'Warnschild', x: w.x, y: 0, z: w.z, rot: p.horiz ? (s < 0 ? -Math.PI / 2 : Math.PI / 2) : (s < 0 ? Math.PI : 0), s: 1, solid: 0.3 }); }
    }
    // schwaches Leuchten aus der Tiefe, damit man den Abgrund erkennt
    lamps.push({ x: p.cx, y: -3.2, z: p.cz, c: [0.1, 0.5, 0.62], k: 1.0, R: 8, soft: 9, hidden: true, deep: true });
    if (p.kind === 'boden') lamps.push({ x: p.cx + (p.horiz ? 0 : 0.6), y: 2.5, z: p.cz + (p.horiz ? 0.6 : 0), c: [0.35, 1.0, 0.62], k: 0.7, green: true });
  }
  // Fallen und Dampf: sichtbare Bauteile
  for (const q of plates) { props.push({ n: 'Druckplatte', x: q.x, y: 0, z: q.z, rot: 0, s: 1 }); props.push({ n: 'Stalaktit', x: q.x + 0.3, y: FIRST, z: q.z - 0.2, rot: q.x, s: 1.9, top: true }); props.push({ n: 'Fels_3', x: q.x + 1.3, y: 0, z: q.z + 0.9, rot: 1, s: 0.8 }); glowAt(q.x, 0.4, q.z, [0.9, 0.3, 0.14], 0.55, 3.2); }
  for (const v of vents) { const wx = v.horiz ? v.x : v.lat + v.side * (v.w / 2 - 0.02), wz = v.horiz ? v.lat + v.side * (v.w / 2 - 0.02) : v.z; v.px = wx; v.pz = wz; v.rot = v.horiz ? (v.side > 0 ? 0 : Math.PI) : (v.side > 0 ? Math.PI / 2 : -Math.PI / 2); props.push({ n: 'Dampfrohr', x: wx, y: 0, z: wz, rot: v.rot, s: 1, flat: true }); decals.push({ k: 'russ', x: v.horiz ? v.x : v.lat - v.side * (v.w / 2 - 0.3), z: v.horiz ? v.lat - v.side * (v.w / 2 - 0.3) : v.z, s: 1.3, rot: 0 }); }
  for (const c of carts) { c.stop = circle(c.x1 + (c.horiz ? 0 : 1.1), c.z1 + (c.horiz ? 1.1 : 0), 0.7, 'lore'); for (const k of c.stop) k.off = true; }
  // Kammern
  for (const c of chambers) {
    const nd = nodes[c.n], R = c.h * GS - 0.9;
    lamp(nd.x - 2.6, nd.z - 2.3, 4.0, c.kind !== 'station', 1.5); lamp(nd.x + 2.7, nd.z + 2.4, 4.0, c.kind === 'floez', 1.4); if (c.kind !== 'nest') lamp(nd.x + 2.6, nd.z - 2.6, 4.0, false, 1.2);
    if (c.kind === 'station') { prop('Lore', nd.x + 4.20, nd.z - 4.02, 0.3, 1, 0.1, 0.6); props.push({ n: 'Lore_Ladung', x: nd.x + 4.20, y: 0.1, z: nd.z - 4.02, rot: 0.3, s: 1 }); prop('Lore', nd.x - 4.38, nd.z + 3.85, 1.9, 1, 0.1, 0.6); prop('Kohlehaufen', nd.x - 4.55, nd.z - 4.38, 1, 1.2, 0, 0.7); prop('CrateWooden', nd.x + 4.90, nd.z + 4.55, 0.4, 1, 0, 0.5); prop('Barrel', nd.x + 3.50, nd.z + 5.25, 0, 1, 0, 0.4); prop('Holzstapel', nd.x - 5.08, nd.z - 0.35, Math.PI / 2, 1, 0, 0.6); props.push({ n: 'Werkzeug', x: nd.x + c.h * GS - 0.12, y: 0, z: nd.z - 0.70, rot: Math.PI / 2, s: 1, flat: true }); prop('Seilrolle', nd.x - 2.10, nd.z + 5.60, 1, 1, 0); props.push({ n: 'Kette', x: nd.x + 0.70, y: 7.0, z: nd.z + 0.70, rot: 0, s: 2.2, top: true }); }
    else if (c.kind === 'floez') { for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; prop('Kohlehaufen', nd.x + Math.cos(a) * R * 0.9, nd.z + Math.sin(a) * R * 0.9, a, 0.9 + (k % 2) * 0.4, 0, 0.6); } props.push({ n: 'Werkzeug', x: nd.x + 0.8, y: 0, z: nd.z - c.h * GS + 0.12, rot: Math.PI, s: 1, flat: true }); prop('Schubkarre', nd.x - 1.0, nd.z + 0.9, 2.2, 1, 0, 0.5); seams.push({ x: nd.x, z: nd.z - c.h * GS, horiz: true, w: 0, side: 1, len: 5, wall: true }, { x: nd.x - c.h * GS, z: nd.z, horiz: false, w: 0, side: 1, len: 5, wall: true }); }
    else if (c.kind === 'nest') continue;   // siehe unten: Kristallnest
    else { prop('CrateWooden', nd.x - R, nd.z - R + 0.3, 0.2, 1, 0, 0.5); prop('CrateWooden', nd.x - R + 1.0, nd.z - R, 1.1, 1, 0, 0.5); prop('Barrel', nd.x + R, nd.z - R + 0.2, 0, 1, 0, 0.4); prop('Barrel', nd.x + R - 0.8, nd.z - R, 0, 1, 0, 0.4); prop('Fels_2', nd.x + R - 0.3, nd.z + R - 0.4, 2, 1, 0, 0.7); prop('Holzstapel', nd.x, nd.z + R + 0.1, 0, 1, 0, 0.6); prop('Knochen', nd.x - R + 0.4, nd.z + R - 0.6, 0.8, 1, 0); }
  }
  // Aus dem Stollen durchs Königstor die Hauptstraße hinunter, an der Drehplatte nach Osten unter die Rutsche des Speichers
  { const gz = TORWAND + 26.2; gleise(HO.gx, nodes[S].z, 0, 1, railNode.has(S) ? GS / 2 + PLATTE : 0, gz - nodes[S].z - PLATTE); props.push({ n: 'Drehplatte', x: HO.gx, y: 0, z: gz, rot: 0, s: 1, fest: 1 }); gleise(HO.gx, gz, 1, 0, PLATTE, 14.2); }
  // Wächterhalle: Halle der Zwergenkönige (arenaplan.js), der Durchgang zur Wüste steht in der Nordnische
  const portal = { x: arena.x, z: arena.z - arena.r + 0.2 }, halle = koenigshalle(arena, pillars, portal, { seg, circle, lamps });
  lamps.push({ x: portal.x, y: 2.2, z: portal.z + 1.4, c: [1.0, 0.38, 0.12], k: 1.8, hidden: true });   // rot glimmender Durchgang zur Wüste
  gleise(nodes[G].x + GS / 2, nodes[G].z, 0, -1, railNode.has(G) ? PLATTE - GS / 2 : 0, 7.4);
  lamp(nodes[G].x + GS / 2, nodes[G].z - 5.5, LH, false, 1.2);

  // ---- Erzlicht-Ergänzungen: Dampfwinde an der Verladestation, Felsbohrer an der Abbaufront, Schmelzfeuer an Rastplätzen. Nichts davon würfelt: gleiche Karte je Seed wie zuvor.
  const fires = [];
  const clearAround = (x, z, rad) => { for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (!p.top && !p.wall && p.n !== 'Lore' && Math.hypot(p.x - x, p.z - z) < rad) props.splice(i, 1); } };
  const fire = (x, z) => { prop('Feuerkorb', x, z, (x * 7 + z * 3) % 6.283, 1, 0, 0.5); lamps.push({ x, y: 1.35, z, c: [1.0, 0.5, 0.18], k: 1.5, crystal: true }); fires.push({ x, y: 1.25, z }); };
  for (const c of chambers) {
    const nd = nodes[c.n], used = [...adj[c.n]].map(q => [Math.sign(nodes[q].x - nd.x), Math.sign(nodes[q].z - nd.z)]);
    for (const q of stubs) if (q.a === c.n) used.push([q.dx, q.dz]);
    const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => !used.some(([ux, uz]) => ux === dx && uz === dz) && !(cut && cut.includes(c.n)));
    if (c.kind === 'station' && open.length) {   // Dampfwinde an einer Wand ohne Strecke, längs zur Wand
      const [dx, dz] = open[0], d = c.h * GS - 1.3, x = nd.x + dx * d, z = nd.z + dz * d;
      for (const o of [-0.75, 0.85]) clearAround(x + (dx ? 0 : o), z + (dx ? o : 0), 1.25);
      props.push({ n: 'Dampfwinde', x, y: 0, z, rot: dx ? Math.PI / 2 : 0, s: 1 }); for (const o of [-0.7, 0.8]) circle(x + (dx ? 0 : o), z + (dx ? o : 0), 0.85, 'ding');
      lamps.push({ x: x - dx * 0.9, y: 1.6, z: z - dz * 0.9, c: [0.75, 0.83, 1.0], k: 0.8, crystal: true, leuchte: true });   // leuchte: hier hängt eine Lampe, die Welt wählt sie nach der Farbe
    }
    if (c.kind === 'floez') {   // Felsbohrer: steht quer zum Eingang und frisst sich in den Stoß
      const nb = nodes[[...adj[c.n]][0] ?? c.n], ex = Math.sign(nd.x - nb.x), ez = Math.sign(nd.z - nb.z), sx = -ez || (ex ? 0 : 1), sz = ex, k = 0.85;
      const d = c.h * GS - 2.3 * k - 0.05, x = nd.x + sx * d, z = nd.z + sz * d;
      for (const o of [-0.3, 1.1]) clearAround(x + sx * o, z + sz * o, 1.3);
      props.push({ n: 'Bohrer', x, y: 0, z, rot: Math.atan2(-sx, -sz), s: k }); circle(x, z, 0.8, 'ding'); circle(x + sx * 1.1, z + sz * 1.1, 0.7, 'ding');
      lamps.push({ x: x - sx * 0.6 + ex * 0.9, y: 2.2, z: z - sz * 0.6 + ez * 0.9, c: [1.0, 0.72, 0.4], k: 0.9, R: 5, soft: 2.2, hidden: true });
    }
    if (c.kind === 'lager') { clearAround(nd.x, nd.z, 1.0); fire(nd.x + 0.3, nd.z - 0.2); }
  }
  // ---- Reviere und Gruppen: die Mine ist in Abschnitte geteilt (Kristallgang, Pilzgrund, Tropfsteinstrecke, Kohlerevier, Vorratsstrecke,
  // im alten Teil Gebeine). Je Strecke stehen ein bis zwei feste Zusammenstellungen von Bausteinen am Stoß; Gleis, Fallen und Kammern bleiben frei.
  // Eigener Würfel: die übrige Karte bleibt je Seed unverändert.
  { const q = makeRng((seed * 2654435761 + 977) >>> 0), qr = (a, b) => a + q() * (b - a);
    const KINDS = ['kristall', 'pilz', 'tropf', 'kohle', 'vorrat', 'schrein'];
    const zones = []; for (let i = 0; i < 6; i++) { const nd = nodes[Math.floor(q() * N)]; zones.push({ x: nd.x + qr(-3, 3), z: nd.z + qr(-3, 3), k: KINDS[i] }); }
    const zoneAt = (x, z) => zones.reduce((b, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(b.x - x, b.z - z) ? c : b).k;
    // Teil: [Name, Versatz längs, Abstand vom Stoß, Größe, Art]  Art: 'w' = hängt flach am Stoß, 't' = an der Firste, 's' = massiv, 'g' = glüht
    const GROUPS = {
      kristall: [['Kristall', 0, 0.5, 0.5], ['Kristall', 0.75, 0.36, 0.3], ['Kristall', -0.65, 0.32, 0.24], ['Leuchtpilz', 1.35, 0.3, 0.8], ['Fels_1', -1.3, 0.42, 0.7], ['Erzader', 0.2, -0.02, 1.0, 'w']],
      pilz: [['Leuchtpilz', 0, 0.35, 1.5], ['Leuchtpilz', 0.5, 0.6, 0.9], ['Leuchtpilz', -0.55, 0.3, 1.1], ['Leuchtpilz', 1.0, 0.28, 0.7], ['Leuchtpilz', -1.1, 0.55, 0.8], ['Knochen', 0.2, 0.85, 1], ['Fels_3', 1.5, 0.4, 0.6]],
      tropf: [['Stalagmit', 0, 0.45, 1.1], ['Stalagmit', 0.6, 0.3, 0.7], ['Stalagmit', -0.7, 0.6, 0.85], ['Stalagmit', 1.3, 0.5, 0.5], ['Stalaktit', 0.1, 0.5, 1.2, 't'], ['Stalaktit', -0.8, 0.8, 0.8, 't'], ['Fels_1', -1.5, 0.35, 0.6]],
      kohle: [['Kohlehaufen', 0, 0.6, 0.6], ['Schubkarre', 1.25, 0.62, 1, 's'], ['Werkzeug', -0.9, 0.12, 1, 'w'], ['Helm', -1.3, 0.4, 1], ['Kohlehaufen', -0.3, 0.3, 0.35], ['BucketWooden_1', 0.5, 0.3, 1]],
      vorrat: [['Barrel', 0, 0.5, 1, 's'], ['CrateWooden', 0.95, 0.52, 1, 's'], ['Barrel', -0.85, 0.45, 0.9, 's'], ['BucketWooden_1', 1.75, 0.35, 1], ['Seilrolle', -1.7, 0.45, 1], ['Kerzen', 0.45, 1.0, 1, 'g']],
      schrein: [['Kerzen', 0, 0.3, 1.2, 'g'], ['Kerzen', 0.55, 0.42, 0.9], ['Marken', -0.5, 0.36, 1.2], ['Helm', 0.95, 0.3, 1], ['Proben', -0.95, 0.32, 1.1], ['Kristall', 0.2, 0.18, 0.18], ['Werkzeug', 0, 0.12, 1, 'w']],
      gebeine: [['Knochen', 0, 0.5, 1.2], ['Skull', 0.5, 0.35, 1.2], ['Knochen', -0.8, 0.32, 0.9], ['Kerzen', 0.9, 0.3, 0.9, 'g'], ['Balkenschutt', -1.6, 0.7, 0.6], ['Leuchtpilz', 1.5, 0.28, 0.7]],
      einsturz: [['Fels_2', 0, 0.6, 0.6], ['Fels_1', 0.9, 0.4, 0.8], ['Fels_3', -0.8, 0.45, 0.7], ['Balkenschutt', 0.3, 0.9, 0.6], ['Fels_1', -1.5, 0.3, 0.5]],
      rast: [['Feuerkorb', 0, 0.62, 1, 'f'], ['Holzstapel', 1.5, 0.7, 0.8, 's'], ['Vesper', -0.85, 0.4, 1.2], ['Helm', -1.3, 0.55, 1], ['BucketWooden_1', 0.85, 0.3, 1]],
    };
    const GLOW = { kristall: [[0.22, 0.95, 0.82], 0.85, 4.6], pilz: [[0.16, 0.85, 0.7], 0.9, 4.6], vorrat: [[1.0, 0.62, 0.25], 0.5, 3.2], schrein: [[1.0, 0.62, 0.25], 0.7, 3.6], gebeine: [[1.0, 0.6, 0.25], 0.45, 3.0] };
    let rests = 0;
    for (const e of edges) {
      if (e.broken) continue;
      const { horiz, len, wM } = e, ko = keepOut(e), free = (t, m = 0) => !ko.some(([a, b]) => t > a - m && t < b + m);
      const wallRot = (sd) => horiz ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2);
      const t0 = e.A.chamber ? e.A.h * GS + 1.6 : 2.4, t1 = len - (e.B.chamber ? e.B.h * GS + 1.6 : 2.4); if (t1 - t0 < 1) continue;
      const mid = e.at(len / 2), zone = zoneAt(mid.x, mid.z);
      for (let k = 0, n = 2 + (q() < 0.55 ? 1 : 0); k < n; k++) {
        let kind = e.old ? (q() < 0.5 ? 'gebeine' : q() < 0.5 ? 'pilz' : 'einsturz') : q() < 0.72 ? zone : KINDS[Math.floor(q() * KINDS.length)];
        if (!e.old && !e.rail && !e.main && rests < 3 && q() < 0.12) { kind = 'rast'; rests++; }
        for (let tries = 0; tries < 6; tries++) {
          const t = qr(t0, t1), sd = q() < 0.5 ? -1 : 1, c = e.at(t, sd * (wM / 2 - 0.5));
          if (!free(t, 1.9) || !walkAt(c.x, c.z) || props.some(p => !p.top && Math.hypot(p.x - c.x, p.z - c.z) < 2.3) || signs.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 2) || lamps.some(l => !l.hidden && !l.crystal && Math.hypot(l.x - c.x, l.z - c.z) < 0.9)) continue;
          const dir = q() < 0.5 ? -1 : 1;
          for (const [n2, du, inset, sc, art] of GROUPS[kind]) {
            const p = e.at(t + du * dir, sd * (wM / 2 - inset)); if (art !== 'w' && !walkAt(p.x, p.z)) continue;
            if (art === 'w') props.push({ n: n2, x: p.x, y: n2 === 'Erzader' ? qr(1.0, 1.7) : 0, z: p.z, rot: wallRot(sd), s: sc, ...(n2 === 'Erzader' ? { wall: true } : { flat: true }) });
            else if (art === 't') props.push({ n: n2, x: p.x, y: FIRST - 0.03, z: p.z, rot: qr(0, 6.28), s: sc, top: true });
            else if (art === 'f') fire(p.x, p.z);
            else { props.push({ n: n2, x: p.x, y: 0, z: p.z, rot: n2 === 'Schubkarre' || n2 === 'Holzstapel' ? (horiz ? 0 : Math.PI / 2) + qr(-0.2, 0.2) : n2 === 'Marken' ? wallRot(sd) + Math.PI + qr(0, 6.28) * 0.08 - 0.25 : qr(0, 6.28), s: sc * qr(0.92, 1.08), solid: art === 's' ? (n2 === 'Holzstapel' ? 0.55 : 0.42) : 0 }); }
          }
          const gl = GLOW[kind]; if (gl) glowAt(c.x, kind === 'kristall' || kind === 'pilz' ? 0.5 : 0.35, c.z, gl[0], gl[1], gl[2]);
          if (kind === 'tropf') decals.push({ k: 'pfuetze', x: c.x, z: c.z, s: qr(0.6, 1.1), rot: qr(0, 6.28) });
          break;
        }
      }
    }
  }
  // ---- Beute: Truhe in jeder Sackgasse (an der Rückwand, frei anzuzielen), Bosstruhe in der Halle
  const chests = dead.map((n, k) => { const nd = nodes[n], nb = nodes[[...adj[n]][0] ?? (cut[0] === n ? cut[1] : cut[0])], dx = Math.sign(nd.x - nb.x), dz = Math.sign(nd.z - nb.z), back = (nd.chamber ? nd.h * GS : 2 * GS) - 0.85; return { id: 'm' + k, x: nd.x + dx * back, z: nd.z + dz * back, rot: Math.atan2(-dx, -dz), node: n }; });
  for (const c of chests) for (let i = props.length - 1; i >= 0; i--) if (Math.hypot(props[i].x - c.x, props[i].z - c.z) < 1.5 && !props[i].top && !props[i].wall) props.splice(i, 1);
  const bossChest = { id: 'mboss', x: arena.x + 4.9, z: arena.z - 15.6, rot: -0.3 };

  // ---- Gegner: Gruppen an Kreuzen. Sackgassen sind bewacht, im alten Teil hausen Skorpione
  const camps = [], ambush = [];
  const groupsMain = [['kumpel', 'kumpel'], ['fledermaus', 'fledermaus', 'fledermaus'], ['kumpel', 'geist'], ['kumpel', 'kumpel', 'geist'], ['geist', 'geist']];
  let gi = Math.floor(r() * 5);
  for (let k = 2; k < path.length - 1; k += 2) { const nd = nodes[path[k]]; if (path[k] === nest) { gi++; camps.push({ id: 'nest', x: nd.x, z: nd.z, mobs: ['witwe'], tight: 0, wake: 20 }); } else if (Math.abs(k - nestK) === 1) { if (k > nestK) { const m = nodes[nest]; camps.push({ id: 'nest', x: m.x, z: m.z, mobs: ['witwe'], tight: 0, wake: 20 }); } } else if (k % 4 === 0 && !nd.chamber) ambush.push({ id: 'a' + k, x: nd.x, z: nd.z, mobs: ['kumpel', 'kumpel', 'kumpel'], r: 9 }); else camps.push({ id: 'p' + k, x: nd.x + 0.4, z: nd.z + 0.4, mobs: groupsMain[gi++ % groupsMain.length], tight: 1.3, wake: 26 }); }
  const mimicAt = new Set([Math.floor(r() * dead.length), (Math.floor(r() * dead.length) + 3) % dead.length]);
  dead.forEach((n, k) => { const nd = nodes[n]; if (mimicAt.has(k)) { camps.push({ id: 'mim' + k, x: nd.x * 0.4 + chests[k].x * 0.6, z: nd.z * 0.4 + chests[k].z * 0.6, mobs: ['mimic'], tight: 0, wake: 18 }); return; } camps.push({ id: 'd' + k, x: (nd.x + chests[k].x) / 2, z: (nd.z + chests[k].z) / 2, mobs: nd.old ? ['skorpion', 'skorpion'] : k % 3 === 0 ? ['kumpel', 'geist'] : k % 3 === 1 ? ['fledermaus', 'fledermaus', 'fledermaus'] : ['kumpel', 'kumpel'], tight: 1.0, wake: 24 }); });
  for (const nd of nodes.slice(0, N)) if (nd.old && nd.deg >= 2 && !onPath.has(nd.id) && r() < 0.45) camps.push({ id: 'o' + nd.id, x: nd.x, z: nd.z, mobs: ['skorpion', 'skorpion', 'fledermaus'], tight: 1.2, wake: 24 });
  // Hinterhalt aus einem Nebenstollen: an der abgerissenen Brücke warten Fledermäuse über der Schlucht
  if (cutEdge) { const p = pits.find(q => q.kind === 'bruch'), u = nodes[cut[0]]; if (p) ambush.push({ id: 'abruch', x: u.x, z: u.z, mobs: ['fledermaus', 'fledermaus', 'fledermaus', 'kumpel'], r: 8 }); }

  // Wegführung für Gegner: nächstes Kreuz mit freier Sicht
  const blockedLoS = (ax, az, bx, bz) => col.blocked(ax, az, bx, bz, 0.2);
  const nearNode = (x, z) => {
    let best = -1, bd = 1e9;
    const fi = Math.round(x / (SP * GS) + (NX - 1) / 2), fj = Math.round(z / (SP * GS) + (NZ - 1) / 2);
    const cand = [N, N + 1]; if (z > TORWAND - 6) for (let i = N + 2; i < N + 7; i++) cand.push(i); { const s = SA.bei(x, z); if (s?.ids) cand.push(...s.ids); } for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = fi + di, j = fj + dj; if (i >= 0 && j >= 0 && i < NX && j < NZ) cand.push(i + j * NX); }
    for (const n of cand) { const nd = nodes[n], d = Math.hypot(nd.x - x, nd.z - z); if (d < bd && (d < 1.2 || !blockedLoS(x, z, nd.x, nd.z))) { bd = d; best = n; } }
    return best;
  };

  // ---- Neue Fallen: Pendelbeile, die quer durch eine Strecke schwingen, und lose Tropfsteine, die herabstürzen, wenn jemand darunter tritt
  const pendels = [], drops = [], lavaStrips = [], cracks = [], wisps = [], shafts = [];
  { const q = makeRng((seed * 69069 + 1013) >>> 0), cand = edges.filter(e => !e.use && !e.broken && !e.rail && e.len > 7 && !chambers.some(c => c.n === e.a || c.n === e.b));
    for (let i = 0; i < 40 && pendels.length < 4; i++) { const e = cand[Math.floor(q() * cand.length)]; if (!e || pendels.some(p => p.edge === e)) continue;
      const t = e.len * (0.4 + q() * 0.2), c = e.at(t), along = e.horiz ? c.x : c.z; if (Math.hypot(c.x - entry.x, c.z - entry.z) < 12) continue;
      for (let k = props.length - 1; k >= 0; k--) { const p = props[k]; if (!p.top && !p.wall && Math.abs((e.horiz ? p.x : p.z) - along) < 1.3 && Math.abs((e.horiz ? p.z : p.x) - e.lat) < e.wM / 2 + 0.3) props.splice(k, 1); }
      for (let k = frames.length - 1; k >= 0; k--) if (Math.abs((e.horiz ? frames[k].x : frames[k].z) - along) < 0.9 && Math.abs((e.horiz ? frames[k].z : frames[k].x) - e.lat) < 1) frames.splice(k, 1);
      pendels.push({ id: 'pendel' + pendels.length, edge: e, x: c.x, z: c.z, horiz: e.horiz, lat: e.lat, along, w: e.wM, per: 3.1 + q() * 0.8, ph: q() * 6.283, len: 2.5 * WEIT, amp: Math.max(0.45, Math.min(1, Math.asin(Math.min(0.95, (e.wM / 2 - 0.1) / (2.28 * WEIT))) - 0.27)) });   // Ausschlag nur bis kurz vor den Stoß
      lamp(c.x + (e.horiz ? 2.2 : 0), c.z + (e.horiz ? 0 : 2.2), LH, false, 1.0); }
    for (let i = 0; i < 80 && drops.length < 6; i++) { const e = cand[Math.floor(q() * cand.length)]; if (!e) continue; const t = 1.875 + 3.75 * Math.max(1, Math.min(3, Math.round((0.8 + q() * (e.len - 4)) / 3.75))), c = e.at(t, (q() - 0.5) * 1.4);   // zwischen zwei Türstöcken
      if (pendels.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 5) || drops.some(d => Math.hypot(d.x - c.x, d.z - c.z) < 10) || Math.hypot(c.x - entry.x, c.z - entry.z) < 10 || !walkAt(c.x, c.z)) continue;
      drops.push({ id: 'tropf' + drops.length, x: c.x, z: c.z, y: ceilAt(c.x, c.z) - 0.05, s: 1.4 + q() * 0.7 }); }
  }
  // ---- Stimmung: Lampenfarben und -anzahl, zusätzliche Glut, Schutt und Gerippe (eigener Würfel, die Karte bleibt gleich)
  // Zu jedem Schein die sichtbare Quelle merken, solange die Farben noch die ursprünglichen sind (siehe „Scheine und dunkle Strecken“ unten)
  const merkeQuelle = () => { for (const l of lamps) if (l.hidden && !l.deep && !l.crystal && !l.quelle) { const [a, b] = l.c; l.quelle = b > a ? /Leuchtpilz|Kristall/ : a === 0.85 || b === 0.4 ? /Erzader/ : b === 0.62 || b === 0.6 || b === 0.7 ? /Kerzen/ : null; } }; merkeQuelle();
  { const q = makeRng((seed * 48271 + 4049) >>> 0);
    if (VAR.id === 'lava') {
      for (const l of lamps) l.c = l.crystal ? [1.0, 0.36, 0.1] : l.green ? [1.0, 0.3, 0.06] : [1.0, 0.56, 0.22];
      // Lavarinnen: entlang eines Stoßes fließt ein schmaler Glutstrom (verbrennt, wer hineintritt), in Kammern und an Kreuzen bricht der Boden auf
      for (const e of edges) { if (e.broken || q() < 0.45) continue; const ko = keepOut(e), sd = q() < 0.5 ? -1 : 1, lat = e.lat + sd * (e.wM / 2 - 0.38);
        let t0 = 2.7; const ends = [...ko.map(k => [k[0], k[1]]).sort((a, b) => a[0] - b[0]), [e.len - 2.7, e.len]];   // Abstand zu den Kreuzen: keine Rinne quer vor einer Seitenstrecke
        for (const [a0, a1] of ends) { const t1 = Math.min(a0, e.len - 2.7); if (t1 - t0 > 2.5) { const A = e.at(t0, sd * (e.wM / 2 - 0.38)), B = e.at(t1, sd * (e.wM / 2 - 0.38)); lavaStrips.push({ x0: Math.min(A.x, B.x) - (e.horiz ? 0 : 0.3), x1: Math.max(A.x, B.x) + (e.horiz ? 0 : 0.3), z0: Math.min(A.z, B.z) - (e.horiz ? 0.3 : 0), z1: Math.max(A.z, B.z) + (e.horiz ? 0.3 : 0), horiz: e.horiz, dir: q() < 0.5 ? 1 : -1 });
            for (let tt = t0 + 1.5; tt < t1; tt += 3.2) { const g = e.at(tt, sd * (e.wM / 2 - 0.5)); lamps.push({ x: g.x, y: 0.3, z: g.z, c: [1.0, 0.38, 0.06], k: 0.9, R: 4, soft: 2.4, hidden: true }); } }
          t0 = Math.max(t0, a1); }
        for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (p.top || p.wall) continue; if (lavaStrips.some(b => p.x > b.x0 - 0.25 && p.x < b.x1 + 0.25 && p.z > b.z0 - 0.25 && p.z < b.z1 + 0.25)) props.splice(i, 1); } }
      for (const c of chambers) { const nd = nodes[c.n]; for (let k = 0; k < 3; k++) cracks.push({ x: nd.x + (q() - 0.5) * c.h * GS, z: nd.z + (q() - 0.5) * c.h * GS, s: 1.6 + q() * 1.4, rot: q() * 6.28 }); }
      for (const nd of nodes.slice(0, N)) if (q() < 0.55) cracks.push({ x: nd.x + (q() - 0.5) * 1.2, z: nd.z + (q() - 0.5) * 1.2, s: 1.2 + q() * 1.2, rot: q() * 6.28 });
      for (let i = cracks.length - 1; i > 0; i--) if (cracks.some((o, j) => j < i && Math.hypot(o.x - cracks[i].x, o.z - cracks[i].z) < (o.s + cracks[i].s) * 0.68)) cracks.splice(i, 1);   // Risssterne überlagern sich nicht zu einem grellen Knäuel
      for (const c of cracks) lamps.push({ x: c.x, y: 0.2, z: c.z, c: [1.0, 0.42, 0.08], k: 0.7 * c.s, R: 3 + c.s, soft: 2, hidden: true });
      for (const p of pits) lamps.push({ x: p.cx, y: -2.0, z: p.cz, c: [1.0, 0.36, 0.06], k: 2.4, R: 9, soft: 6, hidden: true, lava: true });   // Glut aus der Tiefe
      for (const e of edges) if (q() < 0.35) { const t = 2 + q() * (e.len - 4), sd = q() < 0.5 ? -1 : 1, p = e.at(t, sd * (e.wM / 2 + 0.02)); props.push({ n: 'Erzader', x: p.x, y: 0.9 + q() * 0.9, z: p.z, rot: e.horiz ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2), s: 0.9 + q() * 0.5, wall: true }); const g = e.at(t, sd * (e.wM / 2 - 0.5)); lamps.push({ x: g.x, y: 1.2, z: g.z, c: [1.0, 0.4, 0.1], k: 0.6, R: 3.6, soft: 2.2, hidden: true }); }
    } else if (VAR.id === 'zerfall') {
      for (let i = lamps.length - 1; i >= 0; i--) { const l = lamps[i]; if (l.hidden || l.crystal) continue; if (q() < 0.35) lamps.splice(i, 1); else { l.c = [1.0, 0.6, 0.3]; l.k *= 0.8; l.flicker = true; } }
      // Einstürze: Geröllhalden und quer liegende Balken (lassen eine Gasse frei), umgekippte Loren, Gerippe, überall Spinnweben
      for (const e of edges) { if (e.broken) continue; const ko = keepOut(e), free = (t) => !ko.some(([a, b]) => t > a - 1.2 && t < b + 1.2), wallRot = (sd) => e.horiz ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (q() < 0.55) { const t = 2 + q() * (e.len - 4); if (free(t)) { const sd = q() < 0.5 ? -1 : 1, p = e.at(t, sd * (e.wM / 2 - 1.0)); props.push({ n: 'Geroell', x: p.x, y: 0, z: p.z, rot: wallRot(sd) + Math.PI / 2, s: 0.42 + q() * 0.14, k: 1.6, solid: 1.1 });   // kleine Halde am Stoß: sichtbare Größe passt zur Kollision
          const b = e.at(t + 0.9, sd * (e.wM / 2 - 0.9)); props.push({ n: 'Balkenschutt', x: b.x, y: 0, z: b.z, rot: (e.horiz ? 0 : Math.PI / 2) + (q() - 0.5) * 0.6, s: 0.9 }); } }
        if (q() < 0.3) { const t = 2 + q() * (e.len - 4); if (free(t)) { const p = e.at(t, (q() < 0.5 ? -1 : 1) * (e.wM / 2 - 0.5)); props.push({ n: q() < 0.5 ? 'Knochen' : 'Skull', x: p.x, y: 0, z: p.z, rot: q() * 6.28, s: 1 + q() * 0.3 }); } }
        for (let t = 2.4; t < e.len - 1.2; t += 2.4) if (q() < 0.4) { const c = e.at(t); webs.push({ x: c.x, z: c.z, rot: e.horiz ? Math.PI / 2 : 0, w: e.wM, side: q() < 0.5 ? -1 : 1 }); } }
      for (const c of chambers) { const nd = nodes[c.n]; props.push({ n: 'Lore', x: nd.x - 1.4, y: 0.45, z: nd.z + 1.6, rot: 0.6, s: 1, roll: 1.45, kipp: 1 }); }   // liegt auf der Seite
      // Tageslicht fällt durch Risse in der Firste: helle Schächte mit Staub, darunter ein warmer Lichtfleck
      for (let i = 0; i < 160 && shafts.length < 9; i++) { const e = edges[Math.floor(q() * edges.length)]; if (!e || e.broken || e.len < 6) continue; const c = e.at(2 + q() * (e.len - 4), (q() - 0.5) * 0.6);
        if (!walkAt(c.x, c.z) || shafts.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 14) || Math.hypot(c.x - entry.x, c.z - entry.z) < 8 || pendels.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 4)) continue;
        const y = ceilAt(c.x, c.z); shafts.push({ x: c.x, z: c.z, y, r: 0.55 + q() * 0.35, tilt: (q() - 0.5) * 0.25 });
        lamps.push({ x: c.x, y: 0.6, z: c.z, c: [1.0, 0.9, 0.68], k: 1.3, R: 5.5, soft: 3, hidden: true }); }
    } else if (VAR.id === 'nebel') {
      for (let i = lamps.length - 1; i >= 0; i--) { const l = lamps[i]; if (l.hidden) continue; if (!l.crystal && q() < 0.25) { lamps.splice(i, 1); continue; } l.c = l.crystal ? [0.4, 0.95, 0.8] : [1.0, 0.7, 0.42]; l.k *= 0.9; }
      // Irrlichter schweben durch die Strecken, überall Wasser auf der Sohle, Leuchtpilze und Kerzen an kleinen Grabstellen
      for (const e of edges) { if (q() < 0.5) wisps.push({ x: e.at(e.len / 2).x, z: e.at(e.len / 2).z, horiz: e.horiz, len: e.len * 0.7, ph: q() * 6.28 });
        for (let k = 0; k < 3; k++) if (q() < 0.6) { const t = 1 + q() * (e.len - 2), p = e.at(t, (q() - 0.5) * (e.wM - 1)); decals.push({ k: 'pfuetze', x: p.x, z: p.z, s: 0.8 + q() * 0.9, rot: q() * 6.28 }); }
        if (q() < 0.35) { const t = 2 + q() * (e.len - 4), sd = q() < 0.5 ? -1 : 1, p = e.at(t, sd * (e.wM / 2 - 0.35)); for (let k = 0; k < 4; k++) props.push({ n: 'Leuchtpilz', x: p.x + (q() - 0.5) * 0.8, y: 0, z: p.z + (q() - 0.5) * 0.8, rot: q() * 6.28, s: 0.7 + q() * 0.8 }); lamps.push({ x: p.x, y: 0.35, z: p.z, c: [0.2, 0.9, 0.72], k: 0.8, R: 4.2, soft: 2.2, hidden: true }); }
        if (q() < 0.18) { const t = 2 + q() * (e.len - 4), sd = q() < 0.5 ? -1 : 1, p = e.at(t, sd * (e.wM / 2 - 0.45)); props.push({ n: 'Kerzen', x: p.x, y: 0, z: p.z, rot: q() * 6.28, s: 1.3 }); props.push({ n: 'Skull', x: p.x + 0.35, y: 0, z: p.z - 0.2, rot: q() * 6.28, s: 1 }); lamps.push({ x: p.x, y: 0.5, z: p.z, c: [1.0, 0.7, 0.35], k: 0.6, R: 3.4, soft: 2, hidden: true }); } }
    }
  }
  merkeQuelle();
  // ---- Kristallnest: Kokons und Eier an den Wänden, Netze in den Ecken und am Boden, türkises Glimmen (Modelle aus bosswerk.glb, minibosse.js)
  const miniDeko = [], nestRect = [];
  if (nest != null) { const nd = nodes[nest], R = NEST * GS, stelle = [[-7.6, -1], [7.6, -1], [1, -7.6], [1, 7.6], [7.6, 1], [-7.6, 1], [-1, 7.6], [-1, -7.6]];
    for (const L0 of [props, lamps, webs, decals]) for (let i = L0.length - 1; i >= 0; i--) { const p = L0[i]; if (Math.max(Math.abs(p.x - nd.x), Math.abs(p.z - nd.z)) < R + 0.2 && (L0 !== lamps || !p.hidden) && p.n !== 'Drehplatte') L0.splice(i, 1); }   // die Drehplatte bleibt, sonst enden die Gleise mitten im Raum
    stelle.forEach(([a, b], i) => { const quer = Math.abs(a) < 2, x = nd.x + (quer ? a * (R - 0.95) : a), z = nd.z + (quer ? b : b * (R - 0.95)), rot = quer ? (a < 0 ? Math.PI / 2 : -Math.PI / 2) : (b < 0 ? 0 : Math.PI), ei = i % 2 === 1 || i === 6;
      miniDeko.push(ei ? { n: 'Z_Ei', x, z, y: 0, rot: rot + i * 1.3, s: 1 + (i % 3) * 0.12 } : { n: 'Z_Kokon', x, z, y: 0, rot, s: 0.95 + (i % 3) * 0.08 }); nestRect.push([x, z]); circle(x, z, ei ? 0.62 : 0.55, 'ding');
      if (ei) lamps.push({ x: x + (quer ? -a * 0.7 : 0), y: 0.9, z: z + (quer ? 0 : -b * 0.7), c: [0.24, 0.95, 0.85], k: 1.25, R: 7, soft: 3, crystal: true }); });
    for (const [sx, sz, rot] of [[-1, -1, 0], [-1, 1, Math.PI / 2], [1, 1, Math.PI], [1, -1, -Math.PI / 2]]) miniDeko.push({ n: 'Z_Eckennetz', x: nd.x + sx * (R - 1.1), z: nd.z + sz * (R - 1.1), y: 4.6, rot, s: 1.7 });
    for (const [dx, dz, s] of [[5.5, 4.9, 2.3], [-5.6, -4.8, 2.1], [-5.0, 5.9, 1.8], [6.0, -5.6, 1.9]]) miniDeko.push({ n: 'Z_Netz', x: nd.x + dx, z: nd.z + dz, y: 0.035, rot: dx * 3, s });
    lamps.push({ x: nd.x, y: 5.6, z: nd.z, c: [0.35, 0.85, 0.82], k: 2.6, R: 20, soft: 110, hidden: true, crystal: true }); }
  // ---- Aufräumen: Was lose am Stoß oder an der Firste steht, weicht Stempeln, Gleisen, Fallen und den anderen Dingen aus (ohne Würfel).
  // Die festen Zusammenstellungen (Einstürze, Maschinen, Säulen, Gleisenden) bleiben, wo sie sind. Findet sich kein Platz, entfällt das Teil.
  const taken = new Footprints(FOOT3, 4), high = new Footprints(FOOT3, 4), stoss = new Footprints(FOOT3, 4);   // Boden, Firste, Wandfläche
  { const at = (f, lx, lz) => { const c = Math.cos(f.rot), s = Math.sin(f.rot); return [f.x + lx * c + lz * s, f.z - lx * s + lz * c]; };
    const box = (F, f, lx, lz, hx, hz, tag) => { const [x, z] = at(f, lx, lz); F.add(F.rect(x, z, hx, hz, f.rot), tag); };
    for (const f of frames) { const h = f.w / 2;
      if (f.kind === 'bruch') { box(taken, f, -h + 0.34, 0.06, 0.3, 0.26, 'stempel'); box(taken, f, h * 0.15, 0.5, h * 0.3, 0.34, 'stempel'); box(taken, f, h - 0.5, 0.6, 0.4, 1.5, 'stempel'); box(stoss, f, 0, 0, h + 0.1, 0.2, 'stempel'); box(high, f, -h * 0.4, 0.1, h * 0.6, 0.25, 'stempel'); }
      else { for (const sd of [-1, 1]) box(taken, f, sd * (h - 0.37), 0, 0.34, 0.24, 'stempel'); box(stoss, f, 0, 0, h + 0.1, 0.17, 'stempel'); box(high, f, 0, 0, h, 0.2, 'kappe'); } }
    for (const b of boegen) for (const sd of [-1, 1]) { box(taken, b, sd * (b.w / 2 - 0.42), 0, 0.55, 0.75, 'bogen'); box(stoss, b, sd * (b.w / 2), 0, 0.5, 0.75, 'bogen'); box(high, b, 0, 0, b.w / 2, 0.7, 'bogen'); }
    for (const b of pfeiler) { box(taken, b, 0, 0.55, 0.62, 0.75, 'pfeiler'); box(stoss, b, 0, 0, 0.62, 0.4, 'pfeiler'); }
    for (const p of planks) box(high, p, 0, 0, p.w / 2 - 0.45, 1.75, 'verzug');
    for (const l of lamps) if (!l.hidden && (!l.crystal || l.leuchte)) high.add(high.rect(l.x, l.z, 0.18, 0.18), 'lampe');
    for (const q of rails) box(taken, q, 0, 0, 0.56, 1.2 * q.l, 'gleis');
    for (const s of signs) taken.add(taken.rect(s.x, s.z, 0.3, 0.3), 'schild');
    for (const c of chests) taken.add(taken.rect(c.x, c.z, 0.65, 0.65), 'truhe'); for (const [x, z] of nestRect) taken.add(taken.rect(x, z, 0.8, 0.8), 'nest');
    taken.add(taken.rect(HO.x, HO.z, HO.A + 1, HO.B + 0.2), 'stadt');   // die Stadt stellt selbst auf
    taken.add(taken.rect(bossChest.x, bossChest.z, 0.8, 0.8), 'truhe'); taken.add(taken.rect(portal.x, portal.z, 3.0, 0.9), 'portal');
    for (const b of lavaStrips) taken.add(taken.rect((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2), 'lava');
    for (const p of pits) taken.add(taken.rect(p.cx, p.cz, (p.x1 - p.x0) / 2 + 0.25, (p.z1 - p.z0) / 2 + 0.25), 'schlucht');
    for (const p of pendels) taken.add(p.horiz ? taken.rect(p.x, p.z, 1.0, p.w / 2) : taken.rect(p.x, p.z, p.w / 2, 1.0), 'pendel');
    for (const s of seams) { const o = s.side * (s.w / 2); stoss.add(s.horiz ? stoss.rect(s.x, s.z + o, s.len / 2, 0.3) : stoss.rect(s.x + o, s.z, 0.3, s.len / 2), 'floez'); taken.add(s.horiz ? taken.rect(s.x, s.z + o, s.len / 2, 0.2) : taken.rect(s.x + o, s.z, 0.2, s.len / 2), 'floez'); }
    for (const d of drops) high.add(high.rect(d.x, d.z, 0.4 * d.s, 0.4 * d.s), 'tropf');
    const LOSE = /^(Balkenschutt|Barrel|BucketWooden_1|CrateWooden|Fels_[123]|Helm|Holzstapel|Knochen|Kohlehaufen|Kerzen|Kristall|Leiter|Leuchtpilz|Marken|Proben|Schubkarre|Seilrolle|Skull|Stalagmit|Vesper|Warnschild|Werkzeug)$/;
    const ROH = /^(Fels_|Stalagmit|Kohlehaufen|Kristall|Leuchtpilz|Balkenschutt)/;   // Gestein und Schutt dürfen ein Stück im Stoß stecken
    const fest = (p) => p.fest || !LOSE.test(p.n) && !p.top && !p.wall;
    const wandnah = (x, z) => { for (let d = 0.1; d < 2.4; d += 0.1) if (!walkAt(x + d, z) || !walkAt(x - d, z) || !walkAt(x, z + d) || !walkAt(x, z - d)) return d; return 2.4; };
    const inside = (q, m) => { if (!q) return true; const hx = Math.max(0.05, q.hx - m), hz = Math.max(0.05, q.hz - m); for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q.x + a * hx * q.c + b * hz * q.s, z = q.z - a * hx * q.s + b * hz * q.c; if (!walkAt(x, z) || pitAt(x, z)) return false; } return true; };
    for (const p of props) if (fest(p) && !p.kipp && p.n !== 'Lore_Ladung' && p.n !== 'Stalaktit') { const q = taken.add(taken.of(p.n, p.x, p.z, p.rot, p.s), p.n); if (q && /^(Dampfrohr|Dampfwinde|Bohrer|Felswand|Geode)$/.test(p.n)) stoss.add({ ...q }, p.n); }
    for (const p of props) if (p.kipp) { const e = { n: 'Lore_Kipp', x: p.x, z: p.z, rot: p.rot, s: 1 };   // umgekippte Loren: freier Fleck in der Kammer
      if (taken.fit(e, 3, 0.1, (x, z) => inside(taken.of(e.n, x, z, e.rot, 1), 0))) { p.x = e.x; p.z = e.z; const q = taken.add(taken.of(e.n, e.x, e.z, e.rot, 1), 'Lore'); circle(q.x, q.z, 0.75, 'ding'); } else p.n = ''; }
    const weg = new Set(props.filter(p => !p.n)), slide = (p, F, reach, room) => {   // entlang des Stoßes verschieben: Wandteile
      const c = Math.cos(p.rot), s = Math.sin(p.rot), x0 = p.x, z0 = p.z, tief = p.n === 'Leiter' ? 1.3 : 0.9, wall = (x, z) => { for (let d = 0; d < tief; d += 0.1) if (!walkAt(x + s * (d - 0.3), z + c * (d - 0.3))) return true; return false; };
      for (let d = 0; d <= reach; d += 0.2) for (const sd of d ? [1, -1] : [1]) { const x = x0 + c * d * sd, z = z0 - s * d * sd, q = F[0].of(p.n, x, z, p.rot, p.s); if (!q) return true;
        if (F.some(f => f.hit(q, 0.03)) || room && (!wall(x, z) || !wall(x + c * q.hx, z - s * q.hx) || !wall(x - c * q.hx, z + s * q.hx))) continue;
        p.x = x; p.z = z; for (const f of F) f.add({ ...q }, p.n); return true; }
      return false; };
    // erst die Wand (Erzadern, Werkzeug, Leitern), dann die Firste, dann alles Lose am Boden: Großes vor Kleinem
    for (const p of props) if (!p.fest && p.wall) { const s0 = p.s; if (!slide(p, [stoss], 3.4, true)) { p.s = s0 * 0.75; if (!slide(p, [stoss], 3.4, true)) weg.add(p); } }
    for (const p of props) if (!p.fest && (p.n === 'Werkzeug' || p.n === 'Leiter')) { if (!slide(p, [taken, stoss], 3.4, true)) weg.add(p); }
    for (const p of props) if (!p.fest && p.top) { const q0 = wandnah(p.x, p.z); if (!high.fit(p, 1.5, 0.02, (x, z) => walkAt(x, z) && wandnah(x, z) > Math.min(0.5, q0))) weg.add(p); else high.add(high.of(p.n, p.x, p.z, p.rot, p.s), p.n); }
    // Tropfsteine sitzen an der wirklichen Decke: über Kammern und Schluchten liegt sie höher als in den Strecken
    for (const p of props) if (p.n === 'Stalaktit') { const q = 0.35 * p.s; p.y = Math.max(p.y, Math.min(ceilAt(p.x, p.z), ceilAt(p.x + q, p.z), ceilAt(p.x - q, p.z), ceilAt(p.x, p.z + q), ceilAt(p.x, p.z - q)) - 0.05); if (walkAt(p.x, p.z)) p.s = Math.min(p.s, Math.max(0.5, (p.y - 2.4) / 0.95)); }   // über Wegen bleibt die Spitze über Kopfhöhe
    const area = (p) => { const f = FOOT3[p.n]; return f ? (f[1] - f[0]) * (f[3] - f[2]) * p.s * p.s : 0; };
    const lose = props.filter(p => LOSE.test(p.n) && !p.fest && p.n !== 'Werkzeug' && p.n !== 'Leiter').map((p, i) => [p, i]).sort((a, b) => area(b[0]) - area(a[0]) || a[1] - b[1]).map(a => a[0]);
    for (const p of lose) { const m = ROH.test(p.n) ? 0.22 : 0.05, w0 = wandnah(p.x, p.z) + 0.35, s0 = p.s; let ok = false;
      for (const k of [1, 0.8, 0.62]) { p.s = s0 * k; if (k < 1 && !/^(Holzstapel|Balkenschutt|Kohlehaufen|Fels_|Stalagmit|Kristall|Leuchtpilz|Knochen)/.test(p.n)) break;
        if (taken.fit(p, area(p) < 0.6 ? 2.4 : 1.8, 0.03, (x, z) => wandnah(x, z) < w0 && inside(taken.of(p.n, x, z, p.rot, p.s), m)) ) { ok = true; break; } }
      if (ok && !inside(taken.of(p.n, p.x, p.z, p.rot, p.s), m + 0.12)) { const x0 = p.x, z0 = p.z; ok = false;   // steckt im Fels: vom Stoß abrücken
        for (let d = 0.1; d < 0.9 && !ok; d += 0.1) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = taken.of(p.n, x0 + ax * d, z0 + az * d, p.rot, p.s); if (inside(q, m + 0.06) && !taken.hit(q, 0.02)) { p.x = x0 + ax * d; p.z = z0 + az * d; ok = true; break; } } }
      if (ok) taken.add(taken.of(p.n, p.x, p.z, p.rot, p.s), p.n); else weg.add(p); }
    for (let i = props.length - 1; i >= 0; i--) if (weg.has(props[i])) props.splice(i, 1);
    // Gasse: Jede begehbare Strecke behält überall 1,2 m Durchgang, sonst bleiben Verfolger an Fässern hängen. Was zu eng steht, kommt
    // weg, so wenig wie möglich und Kleines zuerst. Ebenso der Weg in jede Sackgasse bis vor die Truhe; ist dort schon der Fels zu eng,
    // genügen 0,84 m.
    { const CC = 0.2, rad = (p) => p.solid * (p.n === 'Holzstapel' ? Math.min(1, p.s) : 1);
      const strecken = edges.filter(e => maze.hop[e.a][e.b] === e.b).map(e => [nodes[e.a], nodes[e.b]]); dead.forEach((n, k) => { const nb = [...adj[n]][0]; if (nb != null) strecken.push([nodes[nb], chests[k]]); });
      for (const [A, B] of strecken) for (const RR of [0.6, 0.42]) {
        const bx = Math.min(A.x, B.x) - 2.4, bz = Math.min(A.z, B.z) - 2.4, nx = Math.ceil((Math.abs(A.x - B.x) + 4.8) / CC) + 1, nz = Math.ceil((Math.abs(A.z - B.z) + 4.8) / CC) + 1, X1 = bx + nx * CC, Z1 = bz + nz * CC;
        const near = col.all.filter(c => !c.off && (c.t === 0 ? c.x > bx - 2 && c.x < X1 + 2 && c.z > bz - 2 && c.z < Z1 + 2 : Math.max(c.ax, c.bx) > bx - 1 && Math.min(c.ax, c.bx) < X1 + 1 && Math.max(c.az, c.bz) > bz - 1 && Math.min(c.az, c.bz) < Z1 + 1));
        const lose2 = props.filter(p => p.solid && p.x > bx - 1 && p.x < X1 + 1 && p.z > bz - 1 && p.z < Z1 + 1); if (!lose2.length) break;
        const fuell = (g, x0, z0, x1, z1, hit) => { for (let i = Math.max(0, Math.floor((x0 - bx) / CC)); i <= Math.min(nx - 1, Math.ceil((x1 - bx) / CC)); i++) for (let j = Math.max(0, Math.floor((z0 - bz) / CC)); j <= Math.min(nz - 1, Math.ceil((z1 - bz) / CC)); j++) if (hit(bx + i * CC, bz + j * CC)) g[i + j * nx] = 1; };
        const rund = (g, x, z, r) => fuell(g, x - r, z - r, x + r, z + r, (u, v) => (u - x) ** 2 + (v - z) ** 2 < r * r);
        const base = new Uint8Array(nx * nz);
        for (const c of near) if (c.t === 0) rund(base, c.x, c.z, c.r + RR); else { const r = c.r + RR, dx = c.bx - c.ax, dz = c.bz - c.az, l2 = dx * dx + dz * dz || 1e-9; fuell(base, Math.min(c.ax, c.bx) - r, Math.min(c.az, c.bz) - r, Math.max(c.ax, c.bx) + r, Math.max(c.az, c.bz) + r, (u, v) => { const t = Math.max(0, Math.min(1, ((u - c.ax) * dx + (v - c.az) * dz) / l2)); return (u - c.ax - dx * t) ** 2 + (v - c.az - dz * t) ** 2 < r * r; }); }
        const offen = (list) => { const g = base.slice(); for (const p of list) rund(g, p.x, p.z, rad(p) + RR);
          const q = [], um = (N2, w) => { const ci = Math.round((N2.x - bx) / CC), cj = Math.round((N2.z - bz) / CC); for (let i = Math.max(0, ci - 7); i <= Math.min(nx - 1, ci + 7); i++) for (let j = Math.max(0, cj - 7); j <= Math.min(nz - 1, cj + 7); j++) { const k = i + j * nx; if (g[k] !== 1) { g[k] = w; if (w === 2) q.push(k); } } }; um(B, 3); um(A, 2);
          const geh = (m) => { if (g[m] === 3) return true; if (!g[m]) { g[m] = 2; q.push(m); } return false; };   // 1 = zu, 2 = besucht, 3 = Ziel
          while (q.length) { const k = q.pop(), i = k % nx; if (i > 0 && geh(k - 1) || i < nx - 1 && geh(k + 1) || k >= nx && geh(k - nx) || k + nx < g.length && geh(k + nx)) return true; }
          return false; };
        if (offen(lose2)) break; if (!offen([])) continue;
        let da = lose2.slice().sort((p, q) => area(q) - area(p)); const raus = []; while (!offen(da)) raus.push(da.pop());
        for (const p of raus.slice().reverse()) if (offen([...da, p])) da.push(p);
        for (const p of raus) if (!da.includes(p)) props.splice(props.indexOf(p), 1); break; } }
    // Stollenmund hinter dem Königstor: zwei Türstöcke und zwei Lampen, die in jeder Stimmung brennen; sonst blickte man beim Start ins Schwarze
    { const mitte = (z) => { let a = 0, b = 0; while (walkAt(HO.gx - a, z) && a < 4) a += 0.1; while (walkAt(HO.gx + b, z) && b < 4) b += 0.1; return HO.gx + (b - a) / 2; }, c = VAR.id === 'lava' ? [1.0, 0.56, 0.22] : VAR.id === 'zerfall' ? [1.0, 0.6, 0.3] : [1.0, 0.72, 0.42], m = mitte(TORWAND - 2.5), kind = VAR.id === 'zerfall' ? 'alt' : 'neu';
      frames.push({ x: m, z: TORWAND - 2.2, rot: 0, w: 3 * GS, kind, tilt: 0.01 }, { x: nodes[S].x + GS / 2, z: TORWAND - 5.9, rot: 0, w: 5 * GS, kind, tilt: -0.012 });
      lamps.push({ x: m, y: LH, z: TORWAND - 4.1, c, k: 1.9, R: 14 }); }
    // Scheine und dunkle Strecken: Hat das Aufräumen Pilze, Kerzen oder Erz versetzt, wandert ihr Schein mit; ist die Quelle weg, erlischt er.
    // Wo danach über mehr als 3,6 m kein Licht hinkommt, steht eine kleine Lichtinsel am Stoß (eigener Würfel, nur Kleinteile ohne Kollision).
    for (let i = lamps.length - 1; i >= 0; i--) { const l = lamps[i]; if (!l.quelle) continue; let n = 0, x = 0, z = 0; for (const p of props) if (l.quelle.test(p.n) && Math.hypot(p.x - l.x, p.z - l.z) < 2.4) { n++; x += p.x; z += p.z; }
      if (!n) lamps.splice(i, 1); else if (Math.hypot(x / n - l.x, z / n - l.z) > 0.9) { l.x = x / n; l.z = z / n; } }
    { const q = makeRng((seed * 40503 + 7331) >>> 0), warm = [1.0, 0.68, 0.34], tuerkis = [0.2, 0.92, 0.74];
      const INSEL = {
        grab: [warm, [['Kerzen', 0, 0.42, 1.35], ['Skull', 0.42, 0.36, 1.1], ['Kerzen', -0.45, 0.5, 1.0], ['Knochen', 1.0, 0.45, 1.0], ['Marken', -0.95, 0.4, 1.2]]],
        rast: [warm, [['Kerzen', 0, 0.45, 1.3], ['Vesper', 0.55, 0.5, 1.2], ['Helm', -0.55, 0.45, 1], ['BucketWooden_1', 1.15, 0.42, 1], ['Kerzen', -1.0, 0.55, 0.9]]],
        pilz: [tuerkis, [['Leuchtpilz', 0, 0.42, 1.5], ['Leuchtpilz', 0.6, 0.38, 1.0], ['Leuchtpilz', -0.6, 0.5, 1.15], ['Fels_1', 1.3, 0.45, 0.7], ['Leuchtpilz', -1.15, 0.4, 0.75]]],
        kristall: [tuerkis, [['Kristall', 0, 0.5, 0.55], ['Kristall', 0.7, 0.42, 0.34], ['Kristall', -0.6, 0.4, 0.26], ['Fels_3', -1.15, 0.45, 0.8], ['Leuchtpilz', 1.25, 0.4, 0.8]]],
      };
      const hell = (x, z) => { let s = 0; for (const l of lamps) { const dx = x - l.x, dz = z - l.z, dh = Math.hypot(dx, dz), R = l.R || 13; if (dh > R) continue; if (dh > 1.2) { const m = Math.ceil(dh / 0.45); let zu = false; for (let i = 1; i < m - 1 && !zu; i++) zu = !walkAt(l.x + dx * i / m, l.z + dz * i / m); if (zu) continue; } const d = Math.hypot(dh, 1.3 - l.y); s += (l.c[0] * 0.3 + l.c[1] * 0.59 + l.c[2] * 0.11) * l.k * (l.hidden ? 1.15 : 1.6) / (1 + d * d / (l.soft || 10)) * (1 - d / R) ** 2; } return s; };
      let letzte = '';
      for (const e of edges) { if (e.a === nest || e.b === nest) continue; const ko = keepOut(e); let lauf = 0, von = 0; const inseln = [];
        for (let t = 0; t <= e.len + 0.6; t += 0.6) { const p = e.at(Math.min(t, e.len)); if (t <= e.len && walkAt(p.x, p.z) && hell(p.x, p.z) < 0.1) { if (!lauf) von = t; lauf += 0.6; } else { if (lauf > 3.6) inseln.push(von + lauf / 2); lauf = 0; } }
        for (const mitte of inseln) { const art = VAR.id === 'lava' ? (q() < 0.5 ? 'grab' : 'rast') : ['grab', 'pilz', 'kristall', 'rast'].filter(k => k !== letzte && (k !== 'rast' || !e.old))[Math.floor(q() * (e.old ? 3 : 4)) % 3] || 'pilz', [farbe, teile] = INSEL[art], sd0 = q() < 0.5 ? -1 : 1, dir = q() < 0.5 ? -1 : 1; let da = false;
          for (const dt of [0, 0.9, -0.9, 1.8, -1.8]) { for (const sd of [sd0, -sd0]) { const t = mitte + dt; if (t < 1 || t > e.len - 1 || ko.some(([a, b]) => t > a - 0.4 && t < b + 0.4)) continue;
              for (const [n, du, inset, sc] of teile) { const c = e.at(t + du * dir, sd * (e.wM / 2 - inset)), p = { n, x: c.x, y: 0, z: c.z, rot: n === 'Marken' ? (e.horiz ? (sd > 0 ? Math.PI : 0) : -sd * Math.PI / 2) + q() * 0.5 - 0.25 : q() * 6.28, s: sc * (0.92 + q() * 0.16), solid: 0 }; if (!walkAt(c.x, c.z) || pitAt(c.x, c.z) || pendels.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 1.6) || lavaStrips.some(b => c.x > b.x0 - 0.3 && c.x < b.x1 + 0.3 && c.z > b.z0 - 0.3 && c.z < b.z1 + 0.3)) { if (!da) break; continue; }
                const w0 = wandnah(p.x, p.z) + 0.35, m = ROH.test(n) ? 0.22 : 0.05; if (!taken.fit(p, 0.7, 0.03, (x, z) => wandnah(x, z) < w0 && inside(taken.of(n, x, z, p.rot, p.s), m))) { if (!da) break; continue; }
                taken.add(taken.of(n, p.x, p.z, p.rot, p.s), n); props.push(p); if (!da) lamps.push({ x: p.x, y: 0.75, z: p.z, c: farbe, k: farbe === warm ? 1.15 : 1.25, R: 7.5, soft: 4.5, hidden: true }); da = true; }
              if (da) break; } if (da) break; }
          if (da) letzte = art; } }
      // Kammern, denen die Stimmung alle Lampen genommen hat: eine brennt noch
      for (const c of chambers) { const nd = nodes[c.n], P = [[0, 0], [2, 2], [-2, 2], [2, -2], [-2, -2]].filter(([a, b]) => walkAt(nd.x + a, nd.z + b)); if (!P.length || P.reduce((s, [a, b]) => s + hell(nd.x + a, nd.z + b), 0) / P.length >= 0.34) continue;
        lamps.push({ x: nd.x + 0.9, y: 3.6, z: nd.z + 0.9, c: VAR.id === 'lava' ? [1.0, 0.56, 0.22] : [1.0, 0.66, 0.36], k: 1.35, R: 11, flicker: VAR.id === 'zerfall' }); }
      // Truhen in finsteren Sackgassen: ein Grubenlicht aus Kerzen neben der Truhe, damit der Fund lockt
      for (const c of chests) { if (hell(c.x, c.z) >= 0.16) continue; const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0), sd0 = q() < 0.5 ? -1 : 1; let da = false;
        for (const [du, dv] of [[0.95, -0.1], [-0.95, -0.1], [1.05, 0.35], [-1.05, 0.35], [0.8, 0.75], [-0.8, 0.75]]) { const u = du * sd0, p = { n: 'Kerzen', x: c.x + u * co + dv * si, y: 0, z: c.z - u * si + dv * co, rot: q() * 6.28, s: 1.25 + q() * 0.2, solid: 0 }; if (da || !walkAt(p.x, p.z) || pitAt(p.x, p.z) || !taken.fit(p, 0.15, 0.03, (x, z) => inside(taken.of('Kerzen', x, z, p.rot, p.s), 0.05))) continue;
          taken.add(taken.of('Kerzen', p.x, p.z, p.rot, p.s), 'Kerzen'); props.push(p); lamps.push({ x: p.x, y: 0.75, z: p.z, c: warm, k: 1.2, R: 7.5, soft: 4.5, hidden: true }); da = true; } } }
    // Kollision erst jetzt: sie gehört zu dem, was wirklich dasteht
    for (const p of props) if (p.solid) {
      if (p.n === 'Geroell') { const c = Math.cos(p.rot), w = Math.sin(p.rot), k = p.s, x = p.x - w * 0.3 * k, z = p.z - c * 0.3 * k; seg(x - c * 1.0 * k, z + w * 1.0 * k, x + c * 1.0 * k, z - w * 1.0 * k, 1.05 * k, 'ding'); }   // Halde liegt längs am Stoß
      else if (p.n !== 'Balkenschutt' || p.s > 0.8) circle(p.x, p.z, p.solid * (p.n === 'Holzstapel' ? Math.min(1, p.s) : 1), 'ding'); } }   // über kniehohe Balken steigt man hinweg
  // Keine Lampe hängt im Querbalken eines Türstocks: ein Stück den Gang entlang rücken
  for (const l of lamps) for (const f of l.hidden || l.crystal ? [] : frames) {
    const s = Math.sin(f.rot), c = Math.cos(f.rot), dx = l.x - f.x, dz = l.z - f.z, t = dx * s + dz * c; if (Math.abs(t) > 0.4 || Math.abs(dx * c - dz * s) > f.w / 2) continue;
    const k = (t < 0 ? -0.45 : 0.45) - t; if (walkAt(l.x + s * k, l.z + c * k)) { l.x += s * k; l.z += c * k; }
  }
  // Gebrochene Türstöcke: Der herabgestürzte Balken sperrt den Spieler dort, wo er unter Brusthöhe liegt. Am hohen Ende geht es darunter durch.
  // Gesperrt wird nur, wenn daneben wirklich ein Durchgang bleibt. Drehung und Maßstab wie in world3.js (jeder zweite steht andersherum).
  frames.forEach((f, nr) => { if (f.kind !== 'bruch') return;
    const breit = f.w > 3.6, schmal = f.w < 2.8, sx = f.w / (breit ? 4 : schmal ? 2.4 : 3.2), sg = nr % 2 ? -1 : 1, h = f.w / 2, s = Math.sin(f.rot), c = Math.cos(f.rot), [a0, b0, a1, b1] = breit ? [-0.1, 0.36, 0.9, 0.55] : schmal ? [0, 0.33, 0.75, 0.52] : [-0.1, 0.32, 0.85, 0.53];
    const ort = (x, z0) => { const z = z0 * 1.35; return [f.x + sg * (x * sx * c + z * s), f.z + sg * (z * c - x * sx * s)]; }, [ax, az] = ort(a0, b0), [bx, bz] = ort(a1, b1);
    const Q = 0.1, nx = Math.floor((h - 0.3) / Q), nz = 22, zu = (i, k) => { const p = { x: f.x + (i * c + k * s) * Q, z: f.z + (k * c - i * s) * Q }; return colP.resolve(p, 0.38); };   // 8 cm Luft je Seite
    const durch = () => { const da = new Set(), l = []; for (let i = -nx; i <= nx; i++) if (!zu(i, -nz)) { da.add(i + '|' + -nz); l.push([i, -nz]); }
      for (const [i, k] of l) for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, z = k + dk, n = x + '|' + z; if (Math.abs(x) > nx || Math.abs(z) > nz || da.has(n) || zu(x, z)) continue; if (z === nz) return true; da.add(n); l.push([x, z]); } return false; };
    if (!f.ende && !durch()) return;
    const sperre = colP.addSeg(ax, az, bx, bz, 0.1, 'balken'); if (!f.ende && !durch()) sperre.off = true; });   // ende: dahinter liegt ohnehin nur die Halde
  // ---- Bergmannsstadt in der großen Höhle (bauplan3.js): Häuser, Lampen, Kollision, Beiwerk. Eigene Würfelreihe, der Irrgarten bleibt davon unberührt
  const bauten = [], stadtteile = [], stadtfeuer = []; let muehlbach = null, seilbahn = null, lichtschacht = null;
  { const q = makeRng((seed * 60493 + 911) >>> 0), alt = VAR.id === 'zerfall', FARBE = { lampe: VAR.id === 'lava' ? [1.0, 0.58, 0.24] : alt ? [1.0, 0.6, 0.3] : [1.0, 0.71, 0.4], feuer: [1.0, 0.56, 0.24], rune: [0.3, 0.88, 0.8], wasser: [0.25, 0.8, 0.86], glut: [1.0, 0.44, 0.12], kristall: VAR.id === 'lava' ? [1.0, 0.5, 0.2] : [0.24, 0.9, 0.84], kristall2: VAR.id === 'lava' ? [1.0, 0.34, 0.2] : [0.66, 0.36, 1.0] };
    const licht = (x, z, y, art, k, R, soft) => lamps.push({ x, y, z, c: FARBE[art], k: k * (art === 'lampe' && alt ? 0.72 : 1), R, soft: soft || 11, hidden: true, stadt: art, flicker: alt && art === 'lampe' && q() < 0.4 });
    const wseg = (ax, az, bx, bz, rr) => bisDach(seg(ax, az, bx, bz, rr, 'wall')), wkreis = (x, z, rr) => bisDach(circle(x, z, rr, 'wall'));
    const kasten = (P, x0, x1, z0, z1, rr = 0.25) => { const A = x0 + rr, B = x1 - rr, C = z0 + rr, D = z1 - rr; for (const [a, b, d, e] of [[A, C, B, C], [B, C, B, D], [B, D, A, D], [A, D, A, C]]) wseg(...P(a, b), ...P(d, e), rr); };
    const drehung = (P) => { const [x0, z0] = P(0, 0), [x1, z1] = P(0, 1); return Math.atan2(x1 - x0, z1 - z0); };
    stadt({ H: HO, r: q, setz: (n, x, z, rot, o) => { unterm(n, o); bauten.push({ n, x, y: 0, z, rot, ...o, sx: o?.sx || 1, sy: o?.sy || 1, sz: o?.sz || 1 }); }, seg: wseg, circle: wkreis, licht,
      feuer: (x, z) => stadtfeuer.push({ x, y: 1.14, z, b: 0.8, h: 1.25, funken: 10 }), esse: (x, z) => stadtfeuer.push({ x, y: 1.18, z, b: 0.9, h: 0.7, funken: 6, esse: true }),
      // Pochwerk: Halle mit Trog und Welle, daneben die Radgrube; der Mühlbach kommt aus dem Fels, fällt über das Rad und läuft ab
      werk: (P) => { kasten(P, -3.2, 3.2, -2.45, 1.65); for (const x of [-2.85, 2.85]) wkreis(...P(x, 2.05), 0.42); kasten(P, 3.1, 5.5, -5.7, 2.95); const w = drehung(P), [x, z] = P(4.25, -0.2), a = P(5.25, 0), b = P(4.25, 0);
        stadtteile.push({ n: 'B3_Wasserrad', x, y: 2.55, z, rot: w + Math.PI / 2, v: 0.55 });
        muehlbach = { quer: [a[0] - b[0], a[1] - b[1]], gischt: { x: P(4.25, 2.1)[0], y: 0.55, z: P(4.25, 2.1)[1] }, strahlen: [
          { breit: 0.86, bahn: [[-6.2, 5.32], [-4.5, 5.31], [-2.6, 5.3], [-0.62, 5.29]].map(([v, y]) => { const c = P(4.25, v); return [c[0], y, c[1]]; }) },
          { breit: 0.84, bahn: [[-0.62, 5.29], [-0.3, 5.22], [0.05, 5.04], [0.5, 4.74], [1.0, 4.36], [1.5, 3.86], [1.9, 3.2], [2.12, 2.5], [2.2, 1.7], [2.24, 1.0], [2.26, 0.46]].map(([v, y]) => { const c = P(4.25, v); return [c[0], y, c[1]]; }) }] }; },
      // Förderturm: Schachtring, vier Füße, Schrägstützen, Windenhaus
      turm: (P) => { wkreis(...P(0, 0), 1.85); for (const x of [-2.6, 2.6]) for (const z of [-2.3, 2.3]) wkreis(...P(x, z), 0.58); kasten(P, 5.3, 8.7, -2.1, 2.1); kasten(P, 4.55, 5.6, -1.8, 1.8); wkreis(...P(-3.1, 1.3), 0.85); wkreis(...P(3.2, 1.6), 0.45);
        const [x, z] = P(1.06, 0); stadtteile.push({ n: 'B3_Seilrad', x, y: 9.65, z, rot: drehung(P), v: 1.5, takt: 0.32 }); const s0 = P(1.5, -1.9); seilbahn = { a: [s0[0], 8.0, s0[1]], durch: 0.9 }; },
      speicher: (P) => { for (const x of [-1.75, 1.75]) for (const z of [-1.6, 1.6]) wkreis(...P(x, z), 0.58); wkreis(...P(2.75, -0.6), 0.5); wkreis(...P(-2.9, 0.6), 0.9); if (seilbahn) { const e = P(0.3, 0.2); seilbahn.b = [e[0], 8.1, e[1]]; } } });
    // Beiwerk. frei: nicht in einem Haus, nicht im Gleis, nicht mitten auf der Hauptstraße
    const U = (x) => HO.gx + x, W = (v) => HO.zN + v, gelegt = [], frei = (x, z, rr) => HO.boden(x, z) && HO.boden(x + rr, z) && HO.boden(x - rr, z) && !colP.resolve({ x, z }, rr) && !(Math.abs(x - HO.gx) < 2.7 + rr && z < W(33)) && !(Math.abs(z - W(26.2)) < 1.1 + rr && x > HO.gx) && !gelegt.some(g => Math.hypot(g[0] - x, g[1] - z) < g[2] + rr);
    const stell = (n, x, z, rot, s, solid, rr = solid || 0.35, y = 0) => { const p = { n, x, y, z, rot, s, solid: 0 }; props.push(p); if (solid) circle(x, z, solid, 'ding'); gelegt.push([x, z, rr]); return p; };
    const um = (n, u, v, rad, s, solid, rr) => { for (let i = 0; i < 14; i++) { const a = q() * 6.283, d = i ? rad * (0.25 + 0.75 * q()) : 0, x = U(u) + Math.cos(a) * d, z = W(v) + Math.sin(a) * d; if (!frei(x, z, rr)) continue; return stell(n, x, z, q() * 6.28, s * (0.92 + q() * 0.16), solid, rr); } return null; };
    // Gleisende unter der Schurre, volle Lore am Kran, Prellbock
    stell('Lore', U(13.5), W(26.2), Math.PI / 2, 1, 0.62, 1.0, 0.1); stell('Lore_Ladung', U(13.5), W(26.2), Math.PI / 2, 1, 0, 0.1, 0.1); stell('Prellbock', U(14.75), W(26.2), Math.PI / 2, 1, 0.45, 0.7);
    stell('Lore', U(5.4), W(26.2), Math.PI / 2, 1, 0.62, 1.0, 0.1);
    // Vorräte an den Häusern
    for (const [u, v, l] of [[-7.4, 10.0, 'BBC'], [-7.2, 18.9, 'BCK'], [-13.4, 21.0, 'CBE'], [-12.2, 30.4, 'HE'], [-5.0, 34.6, 'BC'], [12.6, 22.8, 'CCB'], [6.6, 14.6, 'KE'], [7.0, 11.4, 'HB'], [15.0, 30.2, 'CBE'], [18.0, 14.6, 'KH'], [6.2, 30.0, 'BE'], [-9.0, 22.6, 'CK']])
      for (const c of l) { const [n, s, so, rr] = { B: ['Barrel', 1, 0.4, 0.45], C: ['CrateWooden', 1, 0.5, 0.6], K: ['Kohlehaufen', 1.1, 0.7, 0.8], E: ['BucketWooden_1', 1.1, 0, 0.3], H: ['Holzstapel', 1, 0.6, 1.0] }[c]; um(n, u, v, 1.9, s, so, rr); }
    um('Schubkarre', 10.6, 13.4, 1.8, 1, 0.5, 0.8); um('Schubkarre', -11.4, 27.8, 1.6, 1, 0.5, 0.8); um('Seilrolle', 6.8, 21.0, 1.2, 1.2, 0.3, 0.45); um('Werkzeug', 9.6, 6.2, 1.2, 1, 0, 0.6);
    // Kristalle, Pilze und Fels am Fuß der Wände, große Drusen hoch oben und Tropfsteine an der Kuppel
    const kalt = VAR.id !== 'lava';
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + (q() - 0.5) * 0.09, [x0, z0] = HO.rand(a), w = 0.9 + q() * 0.035, x = HO.x + (x0 - HO.x) * w, z = HO.z + (z0 - HO.z) * w, k = q(); if (HO.amTor(x, z) > 0.2) continue;
      const [n, s, so, rr] = k < 0.3 ? ['Kristall', 0.9 + q() * 1.1, 0.5, 0.6] : k < 0.52 ? ['Leuchtpilz', 1.2 + q() * 0.9, 0, 0.45] : k < 0.72 ? ['Fels_2', 0.9 + q() * 0.5, 0.75, 0.9] : k < 0.86 ? ['Stalagmit', 1.1 + q() * 0.9, 0.45, 0.6] : ['Fels_1', 1.1 + q() * 0.4, 0.45, 0.6];
      if (!frei(x, z, rr)) continue; stell(n, x, z, q() * 6.28, s, so && so * Math.min(1.3, s), rr); if (k < 0.52) lamps.push({ x, y: 0.9, z, c: k < 0.3 ? (kalt ? [0.3, 0.72, 1.0] : [1.0, 0.42, 0.16]) : [0.25, 0.92, 0.72], k: 0.8, R: 5.5, soft: 4, hidden: true, stadt: 'kristall' }); }
    for (let i = 0; i < 34; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * 0.82, x = HO.x + Math.cos(a) * d * HO.A, z = HO.z + Math.sin(a) * d * HO.B; if (HO.rho(x, z) > 0.8 || Math.hypot(x - U(1), z - W(20)) < 3.4 || bauten.some(b => /Turm|turm|Saeule/.test(b.n) && Math.hypot(b.x - x, b.z - z) < 3.6)) continue; props.push({ n: q() < 0.24 ? 'Kristall' : 'Stalaktit', x, y: HO.hoch(x, z) + 0.12, z, rot: q() * 6.28, s: 1.6 + q() * 1.9, top: true, kuppel: true, solid: 0 }); }
    // Licht: ein Schacht bis an die Oberfläche fällt mitten auf die Straße, dazu ein weicher Grundschein in der Kuppel
    lichtschacht = { x: HO.x + 1.3, z: HO.z, y: 18.9, r: 2.55, tilt: 0.068, gross: true };
    lamps.push({ x: HO.x + 1.2, y: 3.4, z: HO.z, c: VAR.id === 'lava' ? [1.0, 0.66, 0.42] : [0.86, 0.9, 1.0], k: alt ? 0.75 : 1.0, R: 15, soft: 26, hidden: true, stadt: 'himmel' });
    for (const [u, v] of [[-6, 14], [6, 14], [-6, 26], [6, 26]]) lamps.push({ x: U(u), y: 9.6, z: W(v), c: VAR.id === 'lava' ? [1.0, 0.5, 0.26] : VAR.id === 'nebel' ? [0.5, 0.78, 0.86] : [0.62, 0.72, 0.9], k: 0.62, R: 26, soft: 130, hidden: true, stadt: 'himmel' });
    // Fund hinter dem Förderturm, bewacht
    { const x = U(18.7), z = W(15.4); chests.push({ id: 'mstadt', x, z, rot: Math.PI - 0.5, node: N }); gelegt.push([x, z, 1.2]); camps.push({ id: 'stadt', x: x - 2.0, z: z + 0.2, mobs: ['fledermaus', 'fledermaus'], tight: 0.8, wake: 7 }); licht(x - 0.6, z - 0.6, 1.4, 'lampe', 0.7, 6, 5); }
  }
  // ---- Große Hallen einrichten (saele3.js)
  const saalbauten = [], saalteile = [], saalfeuer = [], teiche = [];
  { const q = makeRng((seed * 90007 + 313) >>> 0), alt = VAR.id === 'zerfall', heiss = VAR.id === 'lava', FARBE = { lampe: heiss ? [1.0, 0.58, 0.24] : alt ? [1.0, 0.6, 0.3] : [1.0, 0.71, 0.4], feuer: [1.0, 0.54, 0.22], glut: [1.0, 0.42, 0.12], rune: heiss ? [1.0, 0.5, 0.2] : [0.3, 0.88, 0.8], pilz: heiss ? [1.0, 0.5, 0.24] : [0.2, 0.88, 0.76], wasser: [0.25, 0.8, 0.86], kristall: heiss ? [1.0, 0.5, 0.2] : [0.24, 0.9, 0.86], kristall2: heiss ? [1.0, 0.34, 0.24] : [0.70, 0.38, 1.0] };
    for (const s of SA.liste) { const gelegt = [];
      const K = { r: q, heiss, seg: (a, b, c, d, rr) => bisDach(seg(a, b, c, d, rr, 'wall')), circle: (x, z, rr) => bisDach(circle(x, z, rr, 'wall')), setz: (n, x, z, rot, o) => { unterm(n, o); saalbauten.push({ n, x, y: 0, z, rot, ...o, sx: o?.sx || 1, sy: o?.sy || 1, sz: o?.sz || 1, saal: s.nr }); },
        licht: (x, z, y, art, k, R, soft) => lamps.push({ x, y, z, c: FARBE[art], k: k * (art === 'lampe' && alt ? 0.75 : 1), R, soft: soft || 11, hidden: true, stadt: art, flicker: alt && art === 'lampe' && q() < 0.3 }),
        feuer: (x, z, b, h, y, esse) => saalfeuer.push({ x, y, z, b, h, funken: esse ? 6 : 10, esse, saal: s.nr }), lagerfeuer: (x, z) => { props.push({ n: 'Feuerkorb', x, y: 0, z, rot: 0.4, s: 1.15, solid: 0 }); circle(x, z, 0.62, 'ding'); gelegt.push([x, z, 1.1]); lamps.push({ x, y: 1.5, z, c: [1.0, 0.5, 0.18], k: 2.4, R: 13, soft: 9, hidden: true }); fires.push({ x, y: 1.25, z }); },
        frei: (x, z, rr, bis = 0.93) => s.rho(x, z) < bis && !colP.resolve({ x, z }, rr) && !gelegt.some(g => Math.hypot(g[0] - x, g[1] - z) < g[2] + rr) && !lavaStrips.some(b => x > b.x0 - rr && x < b.x1 + rr && z > b.z0 - rr && z < b.z1 + rr) && !teiche.some(o => Math.hypot(o.x - x, o.z - z) < o.r + rr * 0.5),
        prop: (n, x, z, rot, sc, solid, y = 0, rr = solid || 0.4, top = false) => { props.push({ n, x, y, z, rot, s: sc, solid: 0, ...(top ? { top: true } : {}) }); if (top) return; if (solid) for (const c of circle(x, z, solid, 'ding')) c.top = (/Kristall|Amethyst|Leuchtpilz/.test(n) ? 1.3 : 2.4) * sc + 0.4; gelegt.push([x, z, rr]); },
        gleis: gleise, truhe: (id, x, z, rot) => { chests.push({ id: 'm' + id + s.nr, x, z, rot, node: s.n }); gelegt.push([x, z, 1.4]); lamps.push({ x: x + Math.sin(rot) * 0.9, y: 1.2, z: z + Math.cos(rot) * 0.9, c: [1.0, 0.7, 0.36], k: 1.1, R: 7, soft: 4.5, hidden: true }); }, lager: (id, x, z, mobs, tight, wake) => camps.push({ id: 'saal' + s.nr + id, x, z, mobs, tight, wake }),
        lava: (x0, z0, x1, z1, horiz) => lavaStrips.push({ x0, x1, z0, z1, horiz, dir: s.dx < 0 ? 1 : -1 }), teich: (x, z, r) => teiche.push({ x, z, r, saal: s.nr, art: s.thema }),
        rad: (P, rot) => { const [x, z] = P(1.06, 0); saalteile.push({ n: 'B3_Seilrad', x, y: 9.65, z, rot: rot + s.rot, v: 1.5, takt: 0.32, saal: s.nr }); } };
      s.wege = richteSaal(s, K); }
    // Kammern und Kreuzungen: Bauteile der Stadt in die Ecken, wo Platz ist
    const passt = (x, z, rr) => walkAt(x, z) && !pitAt(x, z, rr) && !colP.resolve({ x, z }, rr) && !chests.some(c => Math.hypot(c.x - x, c.z - z) < rr + 1.3), stelle = (n, x, z, rot, rr, lx = 0, lz = 0, k = 0) => { if (!passt(x, z, rr)) return false; saalbauten.push({ n, x, y: 0, z, rot, sx: 1, sy: 1, sz: 1, saal: -1 }); circle(x, z, rr * 0.8, 'wall'); if (k) lamps.push({ x: x + lx * Math.cos(rot) + lz * Math.sin(rot), y: 2.7, z: z - lx * Math.sin(rot) + lz * Math.cos(rot), c: FARBE.lampe, k, R: 11, soft: 8, hidden: true }); return true; };
    const ECK = { station: [['B3_Kran', 1.1, 2.9], ['B3_Lampe', 0.4, 1.3], ['B3_Stand', 1.8, 2.5], ['B3_Lampe', 0.4, 1.3]], floez: [['B3_Pochwerk', 1.6, 2.4], ['B3_Lampe', 0.4, 1.3]], lager: [['B3_Stand', 1.8, 2.5], ['B3_Lampe', 0.4, 1.3], ['B3_Stand', 1.8, 2.5]] };
    for (const c of chambers) { const nd = nodes[c.n], ecken = [[1, 1], [-1, 1], [-1, -1], [1, -1]], off = Math.floor(q() * 4); let i = 0; for (const [n, rr, ab] of ECK[c.kind] || []) for (let v = 0; v < 4; v++) { const [a, b] = ecken[(off + i++) % 4], d = c.h * GS - ab; if (stelle(n, nd.x + a * d, nd.z + b * d, Math.atan2(-a, -b), rr, 0, 1.4, n === 'B3_Lampe' ? 1.8 : 1.2)) break; } }
    // Kristallnest: Kristallkronen in den Ecken, Drusen und Pilze am Fuß der Wände, Zapfen und eine Kristallader unter der Decke; die Mitte bleibt frei zum Kämpfen (eigene Würfel)
    if (nest != null) { const nd = nodes[nest], R = NEST * GS, w = makeRng((seed * 4211 + 77) >>> 0), z = (a, b) => a + w() * (b - a), nah = (x, y, rr) => nestRect.some(([a, b]) => Math.hypot(a - x, b - y) < rr + 0.7);
      const steht = (n, x, y, sc, solid) => { const rr = Math.max(0.25, solid * sc); if (!passt(x, y, rr) || nah(x, y, rr)) return false; props.push({ n, x, y: sc > 2.5 ? -0.2 : 0, z: y, rot: z(0, 6.28), s: sc, solid: 0 }); if (solid) for (const c of circle(x, y, solid * sc, 'ding')) c.top = 1.3 * sc + 0.4; return true; };
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => { const A = i % 2 ? 'Amethyst' : 'Kristall', B = i % 2 ? 'Kristall' : 'Amethyst', d = R - 2.5, x = nd.x + a * d, y = nd.z + b * d; if (steht(A, x, y, z(4.0, 4.9), 0.36)) lamps.push({ x: x - a * 1.2, y: 2.6, z: y - b * 1.2, c: FARBE[i % 2 ? 'kristall2' : 'kristall'], k: 2.0, R: 12, soft: 9, hidden: true });
        steht(B, x - a * 2.6, y + b * 0.7, z(2.3, 2.9), 0.36); steht(B, x + a * 0.7, y - b * 2.6, z(1.8, 2.5), 0.36); steht(A, x - a * 1.9, y - b * 1.9, z(0.8, 1.2), 0.3); });
      for (const [a, b, u, v] of [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0]]) for (const t of [-6.4, -5.2, -4.1, 4.1, 5.2, 6.4]) { const d = R - z(0.75, 1.1), x = nd.x + a * d + u * t, y = nd.z + b * d + v * t, k = w(); if (k < 0.40) steht('Kristall', x, y, z(0.9, 1.6), 0.36); else if (k < 0.62) steht('Leuchtpilz', x, y, z(1.4, 2.4), 0); else if (k < 0.82) steht('Stalagmit', x, y, z(1.2, 2.0), 0.3); else steht('Amethyst', x, y, z(0.9, 1.5), 0.36); }
      for (let i = 0; i < 14; i++) { const x = nd.x + z(-0.86, 0.86) * R, y = nd.z + z(-0.86, 0.86) * R; props.push({ n: 'Stalaktit', x, y: ceilAt(x, y) + 0.15, z: y, rot: z(0, 6.28), s: z(1.6, 3.2), solid: 0, top: true }); }
      for (const [dx, dz] of [[-4.2, 3.4], [4.4, -3.2]]) { const x = nd.x + dx, y = nd.z + dz, h = ceilAt(x, y); saalbauten.push({ n: 'EH_Kristallader_Decke', x, y: h + 0.35, z: y, rot: z(0, 6.28), sx: 1, sy: 1, sz: 1, saal: -1 }); lamps.push({ x, y: h - 2.6, z: y, c: FARBE.kristall, k: 1.3, R: 11, soft: 9, hidden: true }); } }
    for (const nd of nodes) { if (nd.old || chambers.some(c => c.n === nd.id) || nd.id >= N || q() > 0.5) continue; const a = q() < 0.5 ? 1 : -1, b = q() < 0.5 ? 1 : -1; for (const [f, g] of [[a, b], [-a, -b], [a, -b], [-a, b]]) if (stelle('B3_Lampe', nd.x + GS / 2 + f * 2.45, nd.z + GS / 2 + g * 2.45, Math.PI / 4 * (f === g ? 1 : -1), 0.42, 0, 0, 1.5)) break; } }
  // Wegpunkte in der Stadt: um die Häuser herum
  { const P = [[0, 20], [0, 31], [6.2, 10.6], [18.6, 23.0], [-7.0, 24.6]].map(([u, v], i) => ({ id: N + 2 + i, x: HO.gx + u, z: HO.zN + v, old: false, deg: 1 })), M0 = N + 2, nav = Array.from({ length: M0 + P.length }, (_, a) => new Set(a < N ? adj[a] : [])), bind = (a, b) => { nav[a].add(b); nav[b].add(a); };
    bind(S, N); bind(G, N + 1); bind(N, M0); bind(M0, M0 + 1); bind(N, M0 + 2); bind(M0, M0 + 2); bind(M0, M0 + 3); bind(M0, M0 + 4); bind(M0 + 1, M0 + 4); nodes.push(...P);
    for (const s of SA.liste) { s.ids = s.wege.map(([x, z], i) => { nodes.push({ id: nodes.length, x, z, old: false, deg: 1, saal: s.nr }); return nodes.length - 1; }); }
    while (nav.length < nodes.length) nav.push(new Set());
    for (const s of SA.liste) { bind(s.n, s.ids[0]); for (let i = 0; i < s.ids.length; i++) for (let k = 0; k < i; k++) { const a = nodes[s.ids[i]], b = nodes[s.ids[k]]; if (k === i - 1 && i < 2 || Math.hypot(a.x - b.x, a.z - b.z) < 17 && !col.blocked(a.x, a.z, b.x, b.z, 0.5)) bind(s.ids[i], s.ids[k]); }
      for (const i of s.ids) if (!nav[i].size) { const a = nodes[i], [k] = s.ids.filter(k => nav[k].size).sort((p, q) => Math.hypot(nodes[p].x - a.x, nodes[p].z - a.z) - Math.hypot(nodes[q].x - a.x, nodes[q].z - a.z)); bind(i, k); } }
    const M = nodes.length; maze.hop = Array.from({ length: M }, () => new Int16Array(M).fill(-1)); for (let b = 0; b < M; b++) { const { prev } = bfs(nav, b, M); for (let a = 0; a < M; a++) maze.hop[a][b] = a === b ? a : prev[a]; } }
  return {
    name: 'Die verlassene Kohlemine', variant: VAR.id, variantName: VAR.name, level: 3, seed, R: 170, weit: WEIT, first: FIRST, boegen, pfeiler, pflaster, saalbauten, saalteile, saalfeuer, teiche, saele: SA.liste, saalBei: SA.bei, imSaal: SA.feld, col, colP, colFor: () => colP, heightAt, groundAt, ceil: 5.0, reward: 200,
    start: { x: HO.gx, z: HO.zS - 3.8, yaw: 0 }, hoehle: HO, bauten, stadtteile, stadtfeuer, muehlbach, seilbahn, lichtschacht,
    grid, X0, Z0, CW, CH, GS, walk, walkAt, pitCell, ceilAt, cx, cz, pitAt, setPit, resetHazards,
    maze: { ...maze, nodes, nearNode, entry, arena }, nodes, edges, chambers, stubs, grotten, squeezes, pillars, entry, arena, portal, arenaBau: halle,
    taken, frames, rails, props, lamps, webs, signs, planks, seams, decals, pits, plates, vents, carts,
    miniDeko, chests, bossChest, camps, ambush, fires, pendels, drops, lavaStrips, cracks, wisps, shafts, critters: [],
    dead: dead.map((n) => ({ n, x: nodes[n].x, z: nodes[n].z })),
    fog: { x: arena.x, z: arena.z, r0: 205, r1: HALLE + 2 },
    boss: { key: 'waechter', x: arena.x, z: arena.z - 2.5 },
  };
}
