// Ebene 3 – Die verlassene Kohlemine: Irrgarten aus dem Seed, Kollision, Gefahren, Platzierung von Ausbau, Gleisen, Lampen, Beute und Gegnern.
// Aufbau: 7 × 6 Streckenkreuze im Abstand von 9,6 m. Aus dem Seed entstehen Lage von Eingang und Wächterhalle, der Verlauf der Strecken,
// Ringschlüsse, eingestürzte Stummel, der alte Teil, eine abgerissene Gleisbrücke mit Umweg, Schluchten, Fallen und alle Requisiten.
// Gleicher Seed = gleiche Mine auf jedem Gerät: hier wird ausschließlich makeRng(seed) benutzt.
import { Footprints } from './placing.js';
import { Colliders } from './collide.js';
import { makeRng } from './rng.js';
import { pickVariant } from './variant.js';

export const GS = 0.8;                         // Rasterweite (m)
const SP = 14, NX = 7, NZ = 6;                 // Knotenabstand in Rasterzellen, Zahl der Kreuze
const HALLE = 19, NEST = 10;                   // Halbmesser der Wächterhalle (m), halbe Breite des Kristallnests (Zellen)
const X0 = -56, Z0 = -80, CW = 140, CH = 170;  // Rasterursprung und -größe
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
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
  const entry = { id: N, x: nodeX(S), z: nodeZ(S) + SP * GS + 0.4 }, arena = { id: N + 1, x: nodeX(G), z: nodeZ(G) - SP * GS - HALLE + 2.4, r: HALLE };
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
  const chambers = [{ n: station, kind: 'station', h: 5 }, ...(deep[0] != null ? [{ n: deep[0], kind: 'floez', h: 4 }] : []), ...(deep[1] != null ? [{ n: deep[1], kind: 'lager', h: 4 }] : [])].filter(c => !special.has(c.n) || c.kind !== 'station');
  // Nest der Kristallwitwe: große Kammer auf dem richtigen Weg, etwa nach zwei Dritteln (gerade Stelle im Weg: ihr Lager ersetzt die Gruppe dort)
  let nest = null; for (let o = 0; o < 40 && nest == null; o++) { const k = 2 * Math.round((path.length * 0.68 + (o % 2 ? -2 : 2) * ((o % 20 + 1) >> 1)) / 2), n = path[k]; if (n == null || k < 3 || k > path.length - 3 || special.has(n) || n === station || adj[station].has?.(n) || [...adj[station]].includes(n) || o < 20 && maze.stubs.some(s => s[0] === n) || chambers.some(c => c.n === n || [...adj[n]].includes(c.n))) continue; nest = n; }
  // Kurzer Weg ohne passende Stelle: dann zwischen zwei Gruppen (ungerade Stelle), damit Veshra auf keiner Karte fehlt; die Gruppen direkt daneben entfallen
  if (nest == null) for (let k = path.length - 3; k > 2 && nest == null; k--) { const n = path[k]; if (!special.has(n) && n !== station && ![...adj[station]].includes(n) && !chambers.some(c => c.n === n || [...adj[n]].includes(c.n))) nest = n; }
  const nestK = nest == null ? -9 : path.indexOf(nest);
  if (nest != null) chambers.push({ n: nest, kind: 'nest', h: NEST });
  for (const c of chambers) { const nd = nodes[c.n], i = cx(nd.x), j = cz(nd.z); rect(i - c.h, j - c.h, i + c.h, j + c.h); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) set(i + (sx < 0 ? -c.h : c.h - 1), j + (sz < 0 ? -c.h : c.h - 1), 0); nd.chamber = c.kind; nd.h = c.h; }
  // Eingestürzte Stummel
  const stubs = maze.stubs.filter(s => s[0] !== nest && s[1] !== nest).map(([a, b]) => { const A = nodes[a], B = nodes[b], dx = Math.sign(B.x - A.x), dz = Math.sign(B.z - A.z), len = 5.6; drift(A.x, A.z, A.x + dx * len, A.z + dz * len, 4); return { x: A.x + dx * (len - 0.9), z: A.z + dz * (len - 0.9), dx, dz, a, b }; });
  // Eingangshalle (Süden) und Wächterhalle (Norden)
  drift(nodes[S].x, nodes[S].z, entry.x, entry.z, 5); rect(cx(entry.x) - 5, cz(entry.z) - 3, cx(entry.x) + 5, cz(entry.z) + 5);
  drift(nodes[G].x, nodes[G].z, arena.x, arena.z, 5);
  for (let j = cz(arena.z - arena.r) - 1; j <= cz(arena.z + arena.r) + 1; j++) for (let i = cx(arena.x - arena.r) - 1; i <= cx(arena.x + arena.r) + 1; i++) { const x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS; if (Math.hypot(x - arena.x, (z - arena.z) * 1.04) < arena.r) set(i, j); }
  const pillars = [];
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = arena.x + Math.cos(a) * HALLE * 0.62, z = arena.z + Math.sin(a) * HALLE * 0.62; rect(cx(x) - 1, cz(z) - 1, cx(x) + 1, cz(z) + 1, 0); pillars.push({ x: X0 + cx(x) * GS, z: Z0 + cz(z) * GS }); }
  // Nischen: kleine Ausbrüche in den Stößen, damit die Strecken nicht wie mit dem Lineal gezogen wirken
  for (let j = 2; j < CH - 2; j++) for (let i = 2; i < CW - 2; i++) { if (grid[i + j * CW] || r() > 0.06) continue; const nb = walk(i + 1, j) + walk(i - 1, j) + walk(i, j + 1) + walk(i, j - 1); if (nb === 1 && !(walk(i + 1, j + 1) && walk(i - 1, j - 1)) && !(walk(i - 1, j + 1) && walk(i + 1, j - 1))) grid[i + j * CW] = 2; }
  for (let k = 0; k < grid.length; k++) if (grid[k] === 2) grid[k] = 1;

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
    if (kind === 'bruecke') { const hw = 0.9; p.bridge = hw; p.safe = e.horiz ? { x0: A0 - 0.4, x1: A1 + 0.4, z0: e.lat - hw, z1: e.lat + hw } : { x0: e.lat - hw, x1: e.lat + hw, z0: A0 - 0.4, z1: A1 + 0.4 }; }
    pits.push(p); return p;
  }
  if (cutEdge) addPit(cutEdge, 'bruch', 7);
  { // Bohlenbrücke über eine Schlucht: auf dem richtigen Weg, im letzten Drittel
    const c = railEdges.filter(plain).filter(e => idx(e) >= path.length * 0.55 && idx(e) < path.length - 2); const e = c.length ? c[Math.floor(r() * c.length)] : railEdges.filter(plain)[0];
    if (e) addPit(e, 'bruecke', 5); }
  { // Einbrechender Boden: morsche Bohlen über einem alten Schacht, bevorzugt im alten Teil und auf dem Weg zu einer Sackgasse
    const c = sideEdges.filter(plain).sort((p, q) => (q.old - p.old) || ((dead.includes(q.a) || dead.includes(q.b)) - (dead.includes(p.a) || dead.includes(p.b))) || (p.a - q.a) || (p.b - q.b));
    if (c[0]) addPit(c[0], 'boden', 4, { ledge: true }); }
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
    if (e) { e.use = 'enge'; const A = e.A, B = e.B, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, horiz = e.horiz, i = cx(mx), j = cz(mz); if (horiz) rect(i - 2, j - 2, i + 2, j, 0); else rect(i - 2, j - 2, i, j + 2, 0); squeezes.push({ x: mx + (horiz ? 0 : -1.2), z: mz + (horiz ? -1.2 : 0), rot: horiz ? 0 : Math.PI / 2 }); }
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
        const lose = []; let ok = true, tor = true; for (let b = 0; b <= 6 && ok; b++) for (let a = -3; a <= 3; a++) { const [i, j] = zelle(a, b); if (i < 2 || j < 2 || i > CW - 3 || j > CH - 3) ok = false; else if (walk(i, j)) lose.push([i, j]); }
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
  const seg = (ax, az, bx, bz, rr, tag) => { col.addSeg(ax, az, bx, bz, rr, tag); colP.addSeg(ax, az, bx, bz, rr, tag); };
  const circle = (x, z, rr, tag) => { const c = col.addCircle(x, z, rr, tag), d = colP.addCircle(x, z, rr, tag); return [c, d]; };
  for (let j = 1; j < CH; j++) { let run = -1; for (let i = 0; i <= CW; i++) { const b = i < CW && walk(i, j) !== walk(i, j - 1); if (b && run < 0) run = i; if (!b && run >= 0) { seg(X0 + run * GS, Z0 + j * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }
  for (let i = 1; i < CW; i++) { let run = -1; for (let j = 0; j <= CH; j++) { const b = j < CH && walk(i, j) !== walk(i - 1, j); if (b && run < 0) run = j; if (!b && run >= 0) { seg(X0 + i * GS, Z0 + run * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }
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

  // ---- Firsthöhe: Strecken 3,2 m, Kammern höher, die Wächterhalle wölbt sich bis 11 m
  const ceilAt = (x, z) => {
    let h = 3.15;
    for (const c of chambers) { const nd = nodes[c.n], d = Math.max(Math.abs(x - nd.x), Math.abs(z - nd.z)); if (d < c.h * GS + 0.5) h = Math.max(h, 3.15 + (c.kind === 'nest' ? 3.2 : 1.5) * Math.min(1, (c.h * GS + 0.5 - d) / 2)); }
    for (const g of grotten) { const d = Math.max(Math.abs(x - g.x), Math.abs(z - g.z)); if (d < 2.4) h = Math.max(h, 3.15 + 0.9 * Math.min(1, (2.4 - d) / 1.2)); }
    const da = Math.hypot(x - arena.x, z - arena.z); if (da < arena.r + 1) h = Math.max(h, 3.15 + 7.8 * Math.max(0, Math.cos(Math.min(1, da / (arena.r + 1)) * Math.PI / 2)));
    const de = Math.max(Math.abs(x - entry.x), Math.abs(z - entry.z - 0.8)); if (de < 4.2) h = Math.max(h, 3.15 + 1.2 * Math.min(1, (4.2 - de) / 1.5));
    for (const p of pits) { const d = Math.max(Math.abs(x - p.cx) - (p.x1 - p.x0) / 2, Math.abs(z - p.cz) - (p.z1 - p.z0) / 2); if (d < 1.6) h = Math.max(h, 3.15 + 1.1 * Math.min(1, (1.6 - d) / 1.6)); }
    return h;
  };

  // ---- Ausstattung
  // Gleise liegen von Plattenrand zu Plattenrand: Stücke von 2,4 m, so gestreckt oder gestaucht (l), dass sie genau aufgehen
  const railNode = new Set(); for (const e of edges) if (e.rail) { railNode.add(e.a); railNode.add(e.b); }
  const PLATTE = 0.93, gleise = (x0, z0, ux, uz, von, bis) => { const n = Math.max(1, Math.round((bis - von) / 2.4)), d = (bis - von) / n; if (d < 0.6) return; for (let i = 0; i < n; i++) { const t = von + (i + 0.5) * d; rails.push({ x: x0 + ux * t, z: z0 + uz * t, rot: ux ? Math.PI / 2 : 0, l: d / 2.4 }); } };
  const frames = [], rails = [], props = [], lamps = [], webs = [], signs = [], planks = [], seams = [], decals = [];
  const prop = (n, x, z, rot = 0, s = 1, y = 0, solid = 0) => { const p = { n, x, y, z, rot, s, solid }; props.push(p); return p; };   // solid: Radius der Kollision, wird am Ende angelegt
  const lamp = (x, z, y, green, k = 1) => lamps.push({ x, y, z, c: green ? [0.55, 1.0, 0.5] : [1.0, 0.72, 0.42], k, green });   // warmes Öllicht, grün an alten Strecken
  const glowAt = (x, y, z, c, k, R = 5) => lamps.push({ x, y, z, c, k, R, soft: 2.2, hidden: true });
  // Abschnitte einer Strecke, die frei bleiben müssen (Schlucht, Falle, Dampf): [von, bis] in Metern hinter A
  const keepOut = (e) => { const out = []; const T = (x, z) => e.horiz ? (x - e.A.x) * e.ux : (z - e.A.z) * e.uz;
    for (const p of pits) if (p.edge === e) { const a = T(p.horiz ? p.a0 : p.cx, p.horiz ? p.cz : p.a0), b = T(p.horiz ? p.a1 : p.cx, p.horiz ? p.cz : p.a1); out.push([Math.min(a, b) - 0.9, Math.max(a, b) + 0.9, p]); }
    for (const v of vents) { const t = T(v.x, v.z); if (Math.abs((e.horiz ? v.z : v.x) - e.lat) < 0.5 && t > 0 && t < e.len) out.push([t - 1.0, t + 1.0]); }
    for (const q of plates) { const t = T(q.x, q.z); if (Math.abs((e.horiz ? q.z : q.x) - e.lat) < 1.2 && t > 0 && t < e.len) out.push([t - 1.2, t + 1.2]); }
    for (const g of grotten) if (g.edge === e) out.push([g.t - 1.5, g.t + 1.5]);   // Durchschlupf in die Grotte: davor steht und hängt nichts
    if (e.a === nest) out.push([-1, NEST * GS + 0.4]); if (e.b === nest) out.push([e.len - NEST * GS - 0.4, e.len + 1]);   // im Kristallnest kein Ausbau
    return out; };
  for (const e of edges) {
    const { A, B, horiz, ux, uz, len, wM } = e, rot = horiz ? Math.PI / 2 : 0, ko = keepOut(e), free = (t, m = 0) => !ko.some(([a, b]) => t > a - m && t < b + m);
    const pit = ko.find(k => k[2])?.[2];
    const wallRot = (s) => horiz ? (s > 0 ? 0 : Math.PI) : (s > 0 ? Math.PI / 2 : -Math.PI / 2); // Rücken des Bausteins an den Stoß auf Seite s
    // Türstöcke alle 2,4 m, im alten Teil morsch, schief oder gebrochen
    for (let t = 2.4; t < len - 1.2; t += 2.4) {
      const { x, z } = e.at(t);
      if (!walkAt(x, z) || !free(t)) continue;
      const kind = e.old ? (r() < 0.22 ? 'bruch' : 'alt') : r() < 0.06 ? 'alt' : 'neu';
      frames.push({ x, z, rot, w: wM, kind, tilt: e.old ? (r() - 0.5) * 0.14 : (r() - 0.5) * 0.03 });
      if (kind !== 'bruch' && free(t + 1.2, 0.3) && r() < (e.old ? 0.35 : 0.75)) planks.push({ x: x + ux * 1.2, z: z + uz * 1.2, rot, w: wM, old: e.old });
      if (e.old && r() < 0.55) webs.push({ x, z, rot, w: wM, side: r() < 0.5 ? -1 : 1 });
    }
    // Lampen: am richtigen Weg bläulich-weiß und dichter, in Nebenstrecken spärlich, im alten Teil grün
    const spots = e.main || e.rail ? [0.3, 0.7] : e.old ? (r() < 0.6 ? [0.5] : []) : r() < 0.75 ? [0.5] : [];
    for (const f of spots) { let t = len * f; if (!free(t)) t = t < len / 2 ? Math.max(1.2, (ko[0]?.[0] ?? t) - 0.6) : Math.min(len - 1.2, (ko[0]?.[1] ?? t) + 0.6); const { x, z } = e.at(t); lamp(x, z, 2.55, e.old || (!e.main && !e.rail && r() < 0.5), e.main ? 1 : 0.8); }
    // Gleis: endet an abgerissenen Brücken, läuft über Bohlenbrücken weiter
    if (e.rail) { const u = e.ux || e.uz, p0 = e.at(0), von = u * GS / 2 + PLATTE, bis = len + u * GS / 2 - PLATTE, g = (a, b) => gleise(p0.x, p0.z, e.ux, e.uz, a, b);
      if (pit && pit.kind === 'bruch') { const k = ko.find(q => q[2]); g(von, k[0] - 0.35); g(k[1] + 0.35, bis); } else g(von, bis); }   // am Bruch liegen schon 1,25 m Gleis_Bruch (keepOut rechnet 0,9 m Rand dazu)
    // Kohleflöz an einem Stoß
    if (!e.old && r() < 0.5 && !ko.length) seams.push({ x: e.at(len / 2).x, z: e.at(len / 2).z, horiz, w: wM, side: r() < 0.5 ? -1 : 1, len: 4 + r() * 3 });
    // Kleinkram an den Stößen: zwei bis vier Dinge je Strecke
    const things = e.old ? ['Fels_1', 'Fels_3', 'Knochen', 'Skull', 'Stalagmit', 'Leuchtpilz', 'Leuchtpilz', 'Balkenschutt', 'Fels_1'] : ['Kohlehaufen', 'CrateWooden', 'Barrel', 'Fels_1', 'BucketWooden_1', 'Werkzeug', 'Schubkarre', 'Seilrolle', 'Holzstapel', 'Leiter', 'Stalagmit', 'Fels_3', 'Leuchtpilz'];
    const nThings = 2 + Math.floor(r() * 3);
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
    if (r() < (e.old ? 0.9 : 0.35)) { const t = 1.5 + r() * (len - 3); if (free(t)) { const p = e.at(t, (r() - 0.5) * (wM - 1.4)); props.push({ n: 'Stalaktit', x: p.x, y: 3.12, z: p.z, rot: r() * 6.28, s: 0.7 + r() * 0.7, top: true }); } }
    if (!e.old && r() < 0.3) { const t = 2 + r() * (len - 4); if (free(t)) { const p = e.at(t, (r() < 0.5 ? -1 : 1) * (wM / 2 - 0.5)); props.push({ n: 'Kette', x: p.x, y: 3.0, z: p.z, rot: r() * 6.28, s: 1, top: true }); } }
    if (r() < 0.4) { const t = 2 + r() * (len - 4), s = r() < 0.5 ? -1 : 1, p = e.at(t, s * (wM / 2 + 0.02)); props.push({ n: 'Erzader', x: p.x, y: 1.0 + r() * 0.8, z: p.z, rot: wallRot(s), s: 0.8 + r() * 0.5, wall: true }); const g = e.at(t, s * (wM / 2 - 0.5)); glowAt(g.x, 1.3, g.z, [0.85, 0.55, 0.16], 0.45, 3.4); }
    for (let k = 0; k < 2; k++) if (r() < 0.55) { const t = 1 + r() * (len - 2); if (free(t, -0.2)) { const p = e.at(t, (r() - 0.5) * (wM - 1.2)); decals.push({ k: 'pfuetze', x: p.x, z: p.z, s: 0.5 + r() * 0.7, rot: r() * 6.28 }); } }
  }
  // Kreuze: Drehplatte auf dem Gleis, Wegweiser an echten Abzweigen des richtigen Wegs, Lampe an Nebenkreuzen
  for (const n of railNode) { const nd = nodes[n]; prop('Drehplatte', nd.x + GS / 2, nd.z + GS / 2, 0, 1, 0); }
  for (let k = 0; k < path.length; k++) {
    const nd = nodes[path[k]];
    const fork = nd.deg >= 3 || (cut && (path[k] === cut[0] || path[k] === cut[1]));
    if (fork && k + 1 < path.length && (k % 2 === 0 || path[k] === cut?.[0] || path[k] === cut?.[1])) { const nx = nodes[path[k + 1]], pv = nodes[path[k - 1] ?? S], sx = (nx.x - nd.x) || -(pv.x - nd.x) || 1, sz = (nx.z - nd.z) || -(pv.z - nd.z) || 1; signs.push({ x: nd.x + GS / 2 + Math.sign(sx) * 1.45, z: nd.z + GS / 2 + Math.sign(sz) * 1.45, dir: Math.atan2(nx.x - nd.x, nx.z - nd.z) }); }
  }
  for (const nd of nodes.slice(0, N)) if (nd.deg >= 3 && !onPath.has(nd.id) && r() < 0.6) lamp(nd.x, nd.z, 2.6, nd.old || r() < 0.5, 0.8);
  // Abstellgleis: ein Stück Gleis mit Prellbock und Lore in einer Nebenstrecke direkt am Weg (führt in die Irre)
  { const e = edges.find(q => !q.main && !q.old && !q.use && !q.broken && (onPath.has(q.a) || onPath.has(q.b)) && nodes[q.a].deg + nodes[q.b].deg > 3);
    if (e) { const A = nodes[onPath.has(e.a) ? e.a : e.b], B = nodes[onPath.has(e.a) ? e.b : e.a], ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z), rot = ux ? Math.PI / 2 : 0, an = railNode.has(A.id) ? GS / 2 : 0, x0 = A.x + (uz ? an : 0), z0 = A.z + (ux ? an : 0);   // schließt an die Drehplatte an, wenn dort eine liegt
      gleise(x0, z0, ux, uz, an ? (ux || uz) * an + PLATTE : 1.4, 8.6); prop('Lore', x0 + ux * 5.6, z0 + uz * 5.6, rot, 1, 0.1, 0.6); props.push({ n: 'Prellbock', x: x0 + ux * 8.3, y: 0, z: z0 + uz * 8.3, rot, s: 1 }); } }
  // Stummel: Geröll bis unter die Firste, davor ein gebrochener Türstock
  for (const s of stubs) { const rot = Math.atan2(s.dx, s.dz); props.push({ n: 'Geroell', x: s.x, y: 0, z: s.z, rot: rot + Math.PI, s: 0.82, k: 2.4 }); seg(s.x - s.dz * 1.6 - s.dx * 1.3, s.z - s.dx * 1.6 - s.dz * 1.3, s.x + s.dz * 1.6 - s.dx * 1.3, s.z + s.dx * 1.6 - s.dz * 1.3, 0.4, 'ding'); frames.push({ x: s.x - s.dx * 2.6, z: s.z - s.dz * 2.6, rot: s.dx ? Math.PI / 2 : 0, w: 4 * GS, kind: 'bruch', tilt: 0.1 }); lamp(s.x - s.dx * 3.4, s.z - s.dz * 3.4, 2.5, true, 0.6); props.push({ n: 'Balkenschutt', x: s.x - s.dx * 2.0 + s.dz * 0.6, y: 0, z: s.z - s.dz * 2.0 + s.dx * 0.6, rot: rot + 0.6, s: 0.8, fest: 1 }); }
  for (const q of squeezes) { props.push({ n: 'Geroell', x: q.x, y: 0, z: q.z, rot: q.rot + Math.PI / 2, s: 0.5, k: 2 }); prop('Fels_2', q.x + 0.9, q.z + 0.6, 1, 0.8, 0).fest = 1; frames.push({ x: q.x, z: q.z, rot: q.rot ? 0 : Math.PI / 2, w: 2.4, kind: 'bruch', tilt: 0.2 }); }
  // Schluchten: Warnlampen an beiden Kanten, abgerissene Gleise, Geröll am Rand
  for (const p of pits) {
    for (const [a, s] of [[p.a0, -1], [p.a1, 1]]) {
      const P = (da, q) => p.horiz ? { x: a + s * da, z: p.lat + q } : { x: p.lat + q, z: a + s * da };
      if (p.kind !== 'boden') { const l = P(0.9, (p.w / 2 - 0.5) * (a === p.a0 ? 1 : -1)); lamps.push({ x: l.x, y: 2.5, z: l.z, c: [1.0, 0.62, 0.3], k: 0.9, warn: true }); const st = P(0.45, -(p.w / 2 - 0.45) * (a === p.a0 ? 1 : -1)); props.push({ n: 'Fels_3', x: st.x, y: 0, z: st.z, rot: a, s: 1.1 }); }
      if (p.kind === 'bruch') { const g = P(0.05, 0); props.push({ n: 'Gleis_Bruch', x: g.x, y: 0, z: g.z, rot: p.horiz ? (s < 0 ? -Math.PI / 2 : Math.PI / 2) : (s < 0 ? Math.PI : 0), s: 1 }); const w = P(1.6, (p.w / 2 - 0.7) * (a === p.a0 ? -1 : 1)); props.push({ n: 'Warnschild', x: w.x, y: 0, z: w.z, rot: p.horiz ? (s < 0 ? -Math.PI / 2 : Math.PI / 2) : (s < 0 ? Math.PI : 0), s: 1, solid: 0.3 }); }
    }
    // schwaches Leuchten aus der Tiefe, damit man den Abgrund erkennt
    lamps.push({ x: p.cx, y: -3.2, z: p.cz, c: [0.1, 0.5, 0.62], k: 1.0, R: 8, soft: 9, hidden: true, deep: true });
    if (p.kind === 'boden') lamps.push({ x: p.cx + (p.horiz ? 0 : 0.6), y: 2.5, z: p.cz + (p.horiz ? 0.6 : 0), c: [0.35, 1.0, 0.62], k: 0.7, green: true });
  }
  // Fallen und Dampf: sichtbare Bauteile
  for (const q of plates) { props.push({ n: 'Druckplatte', x: q.x, y: 0, z: q.z, rot: 0, s: 1 }); props.push({ n: 'Stalaktit', x: q.x + 0.3, y: 3.1, z: q.z - 0.2, rot: q.x, s: 1.3, top: true }); props.push({ n: 'Fels_3', x: q.x + 1.3, y: 0, z: q.z + 0.9, rot: 1, s: 0.8 }); glowAt(q.x, 0.4, q.z, [0.9, 0.3, 0.14], 0.55, 3.2); }
  for (const v of vents) { const wx = v.horiz ? v.x : v.lat + v.side * (v.w / 2 - 0.02), wz = v.horiz ? v.lat + v.side * (v.w / 2 - 0.02) : v.z; v.px = wx; v.pz = wz; v.rot = v.horiz ? (v.side > 0 ? 0 : Math.PI) : (v.side > 0 ? Math.PI / 2 : -Math.PI / 2); props.push({ n: 'Dampfrohr', x: wx, y: 0, z: wz, rot: v.rot, s: 1, flat: true }); decals.push({ k: 'russ', x: v.horiz ? v.x : v.lat - v.side * (v.w / 2 - 0.3), z: v.horiz ? v.lat - v.side * (v.w / 2 - 0.3) : v.z, s: 1.3, rot: 0 }); }
  for (const c of carts) { c.stop = circle(c.x1 + (c.horiz ? 0 : 1.1), c.z1 + (c.horiz ? 1.1 : 0), 0.7, 'lore'); for (const k of c.stop) k.off = true; }
  // Kammern
  for (const c of chambers) {
    const nd = nodes[c.n], R = c.h * GS - 0.9;
    lamp(nd.x - 1.6, nd.z - 1.4, 3.3, c.kind !== 'station', 1.2); lamp(nd.x + 1.7, nd.z + 1.5, 3.3, c.kind === 'floez', 1.0);
    if (c.kind === 'station') { prop('Lore', nd.x + 2.4, nd.z - 2.3, 0.3, 1, 0.1, 0.6); props.push({ n: 'Lore_Ladung', x: nd.x + 2.4, y: 0.1, z: nd.z - 2.3, rot: 0.3, s: 1 }); prop('Lore', nd.x - 2.5, nd.z + 2.2, 1.9, 1, 0.1, 0.6); prop('Kohlehaufen', nd.x - 2.6, nd.z - 2.5, 1, 1.2, 0, 0.7); prop('CrateWooden', nd.x + 2.8, nd.z + 2.6, 0.4, 1, 0, 0.5); prop('Barrel', nd.x + 2.0, nd.z + 3.0, 0, 1, 0, 0.4); prop('Holzstapel', nd.x - 2.9, nd.z - 0.2, Math.PI / 2, 1, 0, 0.6); props.push({ n: 'Werkzeug', x: nd.x + c.h * GS - 0.12, y: 0, z: nd.z - 0.4, rot: Math.PI / 2, s: 1, flat: true }); prop('Seilrolle', nd.x - 1.2, nd.z + 3.2, 1, 1, 0); props.push({ n: 'Kette', x: nd.x + 0.4, y: 4.5, z: nd.z + 0.4, rot: 0, s: 1.6, top: true }); }
    else if (c.kind === 'floez') { for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; prop('Kohlehaufen', nd.x + Math.cos(a) * R * 0.9, nd.z + Math.sin(a) * R * 0.9, a, 0.9 + (k % 2) * 0.4, 0, 0.6); } props.push({ n: 'Werkzeug', x: nd.x + 0.8, y: 0, z: nd.z - c.h * GS + 0.12, rot: Math.PI, s: 1, flat: true }); prop('Schubkarre', nd.x - 1.0, nd.z + 0.9, 2.2, 1, 0, 0.5); seams.push({ x: nd.x, z: nd.z - c.h * GS, horiz: true, w: 0, side: 1, len: 5, wall: true }, { x: nd.x - c.h * GS, z: nd.z, horiz: false, w: 0, side: 1, len: 5, wall: true }); }
    else if (c.kind === 'nest') continue;   // siehe unten: Kristallnest
    else { prop('CrateWooden', nd.x - R, nd.z - R + 0.3, 0.2, 1, 0, 0.5); prop('CrateWooden', nd.x - R + 1.0, nd.z - R, 1.1, 1, 0, 0.5); prop('Barrel', nd.x + R, nd.z - R + 0.2, 0, 1, 0, 0.4); prop('Barrel', nd.x + R - 0.8, nd.z - R, 0, 1, 0, 0.4); prop('Fels_2', nd.x + R - 0.3, nd.z + R - 0.4, 2, 1, 0, 0.7); prop('Holzstapel', nd.x, nd.z + R + 0.1, 0, 1, 0, 0.6); prop('Knochen', nd.x - R + 0.4, nd.z + R - 0.6, 0.8, 1, 0); }
  }
  // Eingangshalle: das Tor von Ebene 1 liegt im Rücken, zwei Lampen, Kisten, Werkzeug
  lamp(entry.x - 2.2, entry.z + 0.5, 3.4, false, 1.3); lamp(entry.x + 2.2, entry.z + 1.6, 3.4, false, 1.1);
  prop('CrateWooden', entry.x - 3.2, entry.z + 2.9, 0.3, 1, 0, 0.5); prop('Barrel', entry.x - 3.2, entry.z + 1.8, 0, 1, 0, 0.4); prop('Foerderkorb', entry.x + 2.75, entry.z + 2.65, Math.PI, 0.8, 0, 1.05); props.push({ n: 'Werkzeug', x: entry.x + 3.88, y: 0, z: entry.z + 0.2, rot: Math.PI / 2, s: 1, flat: true }); prop('Holzstapel', entry.x - 3.3, entry.z - 0.6, Math.PI / 2, 1, 0, 0.6); prop('Seilrolle', entry.x + 3.0, entry.z - 1.3, 0.5, 1, 0);   // Förderkorb: der Schachtkorb, mit dem man eingefahren ist
  gleise(nodes[S].x + GS / 2, nodes[S].z, 0, 1, railNode.has(S) ? GS / 2 + PLATTE : 0, SP * GS);
  // Wächterhalle: Kristalle an den Felssäulen, Portal an der Nordwand
  const portal = { x: arena.x, z: arena.z - arena.r + 1.7 };
  for (const p of pillars) { props.push({ n: 'Felssaeule', x: p.x, y: 0, z: p.z, rot: p.x * 3, s: 1.15 }); props.push({ n: 'Kristall', x: p.x + Math.sign(arena.x - p.x) * 1.25, y: 0, z: p.z + Math.sign(arena.z - p.z) * 0.9, rot: p.z, s: 1.1 }); lamps.push({ x: p.x + Math.sign(arena.x - p.x) * 1.3, y: 1.0, z: p.z + Math.sign(arena.z - p.z) * 0.9, c: [0.22, 0.95, 0.82], k: 1.5, crystal: true }); }
  for (const [a, s] of [[213, 1.5], [325, 1.4], [165, 1.1], [13, 1.3], [119, 1.0], [58, 1.1], [240, 1.2], [299, 1.25], [143, 1.35], [36, 1.45]]) { const dx = Math.cos(a / 57.3) * (HALLE - 1.35), dz = Math.sin(a / 57.3) * (HALLE - 1.35); props.push({ n: 'Kristall', x: arena.x + dx, y: 0, z: arena.z + dz, rot: dx + dz, s }); lamps.push({ x: arena.x + dx * 0.93, y: 1.1, z: arena.z + dz * 0.93, c: [0.22, 0.95, 0.82], k: 1.3 * s, crystal: true }); }
  for (let k = 0; k < 14; k++) { const a = k * 0.7 + 0.3, d = 4.5 + (k % 4) * 3.6; props.push({ n: 'Stalaktit', x: arena.x + Math.cos(a) * d, y: ceilAt(arena.x + Math.cos(a) * d, arena.z + Math.sin(a) * d) - 0.1, z: arena.z + Math.sin(a) * d, rot: a, s: 1.6 + (k % 3) * 0.6, top: true }); }
  lamps.push({ x: portal.x, y: 2.2, z: portal.z + 1.4, c: [1.0, 0.38, 0.12], k: 1.8, hidden: true });   // rot glimmender Durchgang zur Wüste
  // weiches Grundlicht der Halle (kein Leuchtpunkt), damit der Kampf lesbar bleibt
  lamps.push({ x: arena.x, y: 5.5, z: arena.z, c: [0.3, 0.75, 0.8], k: 3.4, R: HALLE + 7, soft: 150, hidden: true, crystal: true });
  gleise(nodes[G].x + GS / 2, nodes[G].z, 0, -1, railNode.has(G) ? PLATTE - GS / 2 : 0, 12);
  lamp(nodes[G].x + GS / 2, nodes[G].z - 5, 2.55, false, 1);

  // ---- Erzlicht-Ergänzungen: Dampfwinde an der Verladestation, Felsbohrer an der Abbaufront, Amethystdrusen in Nischen der
  // Wächterhalle (mit Schieferwand dahinter), Schmelzfeuer an Rastplätzen. Nichts davon würfelt: gleiche Karte je Seed wie zuvor.
  const fires = [];
  const clearAround = (x, z, rad) => { for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (!p.top && !p.wall && p.n !== 'Lore' && Math.hypot(p.x - x, p.z - z) < rad) props.splice(i, 1); } };
  const fire = (x, z) => { prop('Feuerkorb', x, z, (x * 7 + z * 3) % 6.283, 1, 0, 0.5); lamps.push({ x, y: 1.35, z, c: [1.0, 0.5, 0.18], k: 1.5, crystal: true }); fires.push({ x, y: 1.25, z }); };
  for (const sd of [-1, 1]) fire(portal.x + sd * 3.0, portal.z + 1.0);   // Feuerkörbe am Durchgang zur Wüste: das Ziel ist quer durch die Halle zu sehen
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
  fire(entry.x - 2.1, entry.z + 3.4);
  for (const a of [Math.PI + 0.13, -0.15]) {   // Drusen in der Wächterhalle, links und rechts, dahinter Schieferwand als Nische
    const ux = Math.cos(a), uz = Math.sin(a), d = arena.r - 2.0, x = arena.x + ux * d, z = arena.z + uz * d;
    props.push({ n: 'Felswand', x: arena.x + ux * (arena.r - 0.35), y: 0, z: arena.z + uz * (arena.r - 0.35), rot: Math.atan2(-ux, -uz), s: 1.05 });
    props.push({ n: 'Geode', x, y: 0, z, rot: Math.atan2(-ux, -uz), s: 1 }); circle(x, z, 1.0, 'ding');
    lamps.push({ x: x - ux * 0.8, y: 1.2, z: z - uz * 0.8, c: [0.6, 0.32, 1.0], k: 1.5, crystal: true });
  }
  // Einrichtung am Rand der Wächterhalle: Feuerkörbe ringsum, Dampfwinde und Felsbohrer aus der alten Abbauzeit, Loren, Kohle und Tropfsteine. Die Mitte bleibt frei
  { const an = (g, ab = 1.6) => { const ux = Math.cos(g / 57.3), uz = Math.sin(g / 57.3), d = HALLE - ab; return { x: arena.x + ux * d, z: arena.z + uz * d, ux, uz, rot: Math.atan2(-ux, -uz) }; };
    for (const g of [73, 107, 28, 152, 205, 335, 232, 308]) { const p = an(g, 1.5); fire(p.x, p.z); }
    { const p = an(46, 1.9), q = p.rot + Math.PI, c = Math.cos(q), s = -Math.sin(q); props.push({ n: 'Dampfwinde', x: p.x, y: 0, z: p.z, rot: q, s: 1.1 }); for (const o of [-0.75, 0.85]) circle(p.x + c * o, p.z + s * o, 0.9, 'ding'); lamps.push({ x: p.x - p.ux, y: 1.8, z: p.z - p.uz, c: [0.75, 0.83, 1.0], k: 0.9, crystal: true, leuchte: true }); }
    { const p = an(131, 2.5); props.push({ n: 'Bohrer', x: p.x, y: 0, z: p.z, rot: p.rot, s: 1 }); circle(p.x, p.z, 0.9, 'ding'); circle(p.x + p.ux * 1.2, p.z + p.uz * 1.2, 0.8, 'ding'); lamps.push({ x: p.x - p.ux * 1.4, y: 2.4, z: p.z - p.uz * 1.4, c: [1.0, 0.72, 0.4], k: 1.1, R: 7, soft: 3, hidden: true }); }
    for (const [g, n, s, r0, ab] of [[82, 'Lore', 1, 0.6, 1.7], [98.5, 'Kohlehaufen', 1.3, 0.8, 1.6], [64, 'Holzstapel', 1.1, 0.7, 1.4], [115, 'Schubkarre', 1, 0.5, 1.9], [20.5, 'Stalagmit', 1.6, 0.55, 1.2], [174, 'Stalagmit', 1.8, 0.6, 1.2], [198, 'Stalagmit', 1.5, 0.5, 1.2], [342, 'Stalagmit', 1.7, 0.6, 1.2], [222, 'Fels_2', 1.5, 0.9, 1.5], [317, 'Fels_1', 1.4, 0.9, 1.5], [252, 'Stalagmit', 1.9, 0.6, 1.2], [288, 'Stalagmit', 1.6, 0.55, 1.2], [157, 'Fels_3', 1.6, 0.6, 1.4], [6, 'Fels_1', 1.2, 0.8, 1.3]]) { const p = an(g, ab); prop(n, p.x, p.z, n === 'Lore' ? p.rot + Math.PI / 2 : p.rot, s, n === 'Lore' ? 0.1 : 0, r0); if (n === 'Lore') props.push({ n: 'Lore_Ladung', x: p.x, y: 0.1, z: p.z, rot: p.rot + Math.PI / 2, s: 1 }); }
    for (const [g, d, s] of [[100, 6, 1.6], [20, 5, 1.3], [250, 8, 1.7], [170, 11, 1.4], [320, 12, 1.5]]) decals.push({ k: s > 1.45 ? 'russ' : 'pfuetze', x: arena.x + Math.cos(g / 57.3) * d, z: arena.z + Math.sin(g / 57.3) * d, s, rot: g }); }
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
      for (let k = 0, n = 1 + (q() < 0.55 ? 1 : 0); k < n; k++) {
        let kind = e.old ? (q() < 0.5 ? 'gebeine' : q() < 0.5 ? 'pilz' : 'einsturz') : q() < 0.72 ? zone : KINDS[Math.floor(q() * KINDS.length)];
        if (!e.old && !e.rail && !e.main && rests < 3 && q() < 0.12) { kind = 'rast'; rests++; }
        for (let tries = 0; tries < 6; tries++) {
          const t = qr(t0, t1), sd = q() < 0.5 ? -1 : 1, c = e.at(t, sd * (wM / 2 - 0.5));
          if (!free(t, 1.9) || !walkAt(c.x, c.z) || props.some(p => !p.top && Math.hypot(p.x - c.x, p.z - c.z) < 2.3) || signs.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 2) || lamps.some(l => !l.hidden && !l.crystal && Math.hypot(l.x - c.x, l.z - c.z) < 0.9)) continue;
          const dir = q() < 0.5 ? -1 : 1;
          for (const [n2, du, inset, sc, art] of GROUPS[kind]) {
            const p = e.at(t + du * dir, sd * (wM / 2 - inset)); if (art !== 'w' && !walkAt(p.x, p.z)) continue;
            if (art === 'w') props.push({ n: n2, x: p.x, y: n2 === 'Erzader' ? qr(1.0, 1.7) : 0, z: p.z, rot: wallRot(sd), s: sc, ...(n2 === 'Erzader' ? { wall: true } : { flat: true }) });
            else if (art === 't') props.push({ n: n2, x: p.x, y: 3.12, z: p.z, rot: qr(0, 6.28), s: sc, top: true });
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
  const chests = dead.map((n, k) => { const nd = nodes[n], nb = nodes[[...adj[n]][0] ?? (cut[0] === n ? cut[1] : cut[0])], dx = Math.sign(nd.x - nb.x), dz = Math.sign(nd.z - nb.z), back = (nd.chamber ? nd.h * GS : 1.6) - 0.75; return { id: 'm' + k, x: nd.x + dx * back, z: nd.z + dz * back, rot: Math.atan2(-dx, -dz), node: n }; });
  for (const c of chests) for (let i = props.length - 1; i >= 0; i--) if (Math.hypot(props[i].x - c.x, props[i].z - c.z) < 1.5 && !props[i].top && !props[i].wall) props.splice(i, 1);
  const bossChest = { id: 'mboss', x: arena.x + 4.4, z: portal.z + 1.2, rot: 0.5 };

  // ---- Gegner: Gruppen an Kreuzen. Sackgassen sind bewacht, im alten Teil hausen Skorpione
  const camps = [], ambush = [];
  const groupsMain = [['kumpel', 'kumpel'], ['fledermaus', 'fledermaus', 'fledermaus'], ['kumpel', 'geist'], ['kumpel', 'kumpel', 'geist'], ['geist', 'geist']];
  let gi = Math.floor(r() * 5);
  for (let k = 2; k < path.length - 1; k += 2) { const nd = nodes[path[k]]; if (path[k] === nest) { gi++; camps.push({ id: 'nest', x: nd.x, z: nd.z, mobs: ['witwe'], tight: 0, wake: 20 }); } else if (Math.abs(k - nestK) === 1) { if (k > nestK) { const m = nodes[nest]; camps.push({ id: 'nest', x: m.x, z: m.z, mobs: ['witwe'], tight: 0, wake: 20 }); } } else if (k % 4 === 0 && !nd.chamber) ambush.push({ id: 'a' + k, x: nd.x, z: nd.z, mobs: ['kumpel', 'kumpel'], r: 6.5 }); else camps.push({ id: 'p' + k, x: nd.x + 0.4, z: nd.z + 0.4, mobs: groupsMain[gi++ % groupsMain.length], tight: 1.3, wake: 26 }); }
  const mimicAt = new Set([Math.floor(r() * dead.length), (Math.floor(r() * dead.length) + 3) % dead.length]);
  dead.forEach((n, k) => { const nd = nodes[n]; if (mimicAt.has(k)) { camps.push({ id: 'mim' + k, x: nd.x * 0.4 + chests[k].x * 0.6, z: nd.z * 0.4 + chests[k].z * 0.6, mobs: ['mimic'], tight: 0, wake: 18 }); return; } camps.push({ id: 'd' + k, x: (nd.x + chests[k].x) / 2, z: (nd.z + chests[k].z) / 2, mobs: nd.old ? ['skorpion', 'skorpion'] : k % 3 === 0 ? ['kumpel', 'geist'] : k % 3 === 1 ? ['fledermaus', 'fledermaus', 'fledermaus'] : ['kumpel', 'kumpel'], tight: 1.0, wake: 24 }); });
  for (const nd of nodes.slice(0, N)) if (nd.old && nd.deg >= 2 && !onPath.has(nd.id) && r() < 0.45) camps.push({ id: 'o' + nd.id, x: nd.x, z: nd.z, mobs: ['skorpion', 'skorpion', 'fledermaus'], tight: 1.2, wake: 24 });
  // Hinterhalt aus einem Nebenstollen: an der abgerissenen Brücke warten Fledermäuse über der Schlucht
  if (cutEdge) { const p = pits.find(q => q.kind === 'bruch'), u = nodes[cut[0]]; if (p) ambush.push({ id: 'abruch', x: u.x, z: u.z, mobs: ['fledermaus', 'fledermaus', 'kumpel'], r: 5.5 }); }

  // Wegführung für Gegner: nächstes Kreuz mit freier Sicht
  const blockedLoS = (ax, az, bx, bz) => col.blocked(ax, az, bx, bz, 0.2);
  const nearNode = (x, z) => {
    let best = -1, bd = 1e9;
    const fi = Math.round(x / (SP * GS) + (NX - 1) / 2), fj = Math.round(z / (SP * GS) + (NZ - 1) / 2);
    const cand = [N, N + 1]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = fi + di, j = fj + dj; if (i >= 0 && j >= 0 && i < NX && j < NZ) cand.push(i + j * NX); }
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
      pendels.push({ id: 'pendel' + pendels.length, edge: e, x: c.x, z: c.z, horiz: e.horiz, lat: e.lat, along, w: e.wM, per: 2.7 + q() * 0.8, ph: q() * 6.283, len: 2.5, amp: Math.max(0.45, Math.min(1, Math.asin(Math.min(0.95, (e.wM / 2 - 0.1) / 2.28)) - 0.27)) });   // Ausschlag nur bis kurz vor den Stoß
      lamp(c.x + (e.horiz ? 1.6 : 0), c.z + (e.horiz ? 0 : 1.6), 2.6, false, 0.7); }
    for (let i = 0; i < 80 && drops.length < 6; i++) { const e = cand[Math.floor(q() * cand.length)]; if (!e) continue; const t = 1.2 + 2.4 * Math.max(1, Math.round((0.8 + q() * (e.len - 4)) / 2.4)), c = e.at(t, (q() - 0.5) * 0.8);   // zwischen zwei Türstöcken
      if (pendels.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 5) || drops.some(d => Math.hypot(d.x - c.x, d.z - c.z) < 10) || Math.hypot(c.x - entry.x, c.z - entry.z) < 10 || !walkAt(c.x, c.z)) continue;
      drops.push({ id: 'tropf' + drops.length, x: c.x, z: c.z, y: ceilAt(c.x, c.z) - 0.05, s: 0.9 + q() * 0.5 }); }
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
        if (q() < 0.55) { const t = 2 + q() * (e.len - 4); if (free(t)) { const sd = q() < 0.5 ? -1 : 1, p = e.at(t, sd * (e.wM / 2 - 0.8)); props.push({ n: 'Geroell', x: p.x, y: 0, z: p.z, rot: wallRot(sd) + Math.PI / 2, s: 0.3 + q() * 0.1, k: 1.6, solid: 0.85 });   // kleine Halde am Stoß: sichtbare Größe passt zur Kollision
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
  if (nest != null) { const nd = nodes[nest], R = NEST * GS, stelle = [[-5.4, -1], [5.4, -1], [1, -5.4], [1, 5.4], [5.4, 1], [-5.4, 1], [-1, 5.4], [-1, -5.4]];
    for (const L0 of [props, lamps, webs, decals]) for (let i = L0.length - 1; i >= 0; i--) { const p = L0[i]; if (Math.max(Math.abs(p.x - nd.x), Math.abs(p.z - nd.z)) < R + 0.2 && (L0 !== lamps || !p.hidden) && p.n !== 'Drehplatte') L0.splice(i, 1); }   // die Drehplatte bleibt, sonst enden die Gleise mitten im Raum
    stelle.forEach(([a, b], i) => { const quer = Math.abs(a) < 2, x = nd.x + (quer ? a * (R - 0.95) : a), z = nd.z + (quer ? b : b * (R - 0.95)), rot = quer ? (a < 0 ? Math.PI / 2 : -Math.PI / 2) : (b < 0 ? 0 : Math.PI), ei = i % 2 === 1 || i === 6;
      miniDeko.push(ei ? { n: 'Z_Ei', x, z, y: 0, rot: rot + i * 1.3, s: 1 + (i % 3) * 0.12 } : { n: 'Z_Kokon', x, z, y: 0, rot, s: 0.95 + (i % 3) * 0.08 }); nestRect.push([x, z]); circle(x, z, ei ? 0.62 : 0.55, 'ding');
      if (ei) lamps.push({ x: x + (quer ? -a * 0.7 : 0), y: 0.9, z: z + (quer ? 0 : -b * 0.7), c: [0.24, 0.95, 0.85], k: 1.25, R: 7, soft: 3, crystal: true }); });
    for (const [sx, sz, rot] of [[-1, -1, 0], [-1, 1, Math.PI / 2], [1, 1, Math.PI], [1, -1, -Math.PI / 2]]) miniDeko.push({ n: 'Z_Eckennetz', x: nd.x + sx * (R - 0.75), z: nd.z + sz * (R - 0.75), y: 3.15, rot, s: 1.15 });
    for (const [dx, dz, s] of [[3.9, 3.5, 1.7], [-4.0, -3.4, 1.5], [-3.6, 4.2, 1.3], [4.3, -4.0, 1.4]]) miniDeko.push({ n: 'Z_Netz', x: nd.x + dx, z: nd.z + dz, y: 0.035, rot: dx * 3, s });
    lamps.push({ x: nd.x, y: 4.2, z: nd.z, c: [0.35, 0.85, 0.82], k: 2.3, R: 15, soft: 70, hidden: true, crystal: true }); }
  // ---- Aufräumen: Was lose am Stoß oder an der Firste steht, weicht Stempeln, Gleisen, Fallen und den anderen Dingen aus (ohne Würfel).
  // Die festen Zusammenstellungen (Einstürze, Maschinen, Säulen, Gleisenden) bleiben, wo sie sind. Findet sich kein Platz, entfällt das Teil.
  const taken = new Footprints(FOOT3, 4), high = new Footprints(FOOT3, 4), stoss = new Footprints(FOOT3, 4);   // Boden, Firste, Wandfläche
  { const at = (f, lx, lz) => { const c = Math.cos(f.rot), s = Math.sin(f.rot); return [f.x + lx * c + lz * s, f.z - lx * s + lz * c]; };
    const box = (F, f, lx, lz, hx, hz, tag) => { const [x, z] = at(f, lx, lz); F.add(F.rect(x, z, hx, hz, f.rot), tag); };
    for (const f of frames) { const h = f.w / 2;
      if (f.kind === 'bruch') { box(taken, f, -h + 0.22, 0.04, 0.2, 0.18, 'stempel'); box(taken, f, h * 0.15, 0.36, h * 0.3, 0.24, 'stempel'); box(taken, f, h - 0.35, 0.45, 0.27, 1.12, 'stempel'); box(stoss, f, 0, 0, h + 0.1, 0.2, 'stempel'); box(high, f, -h * 0.4, 0.1, h * 0.6, 0.25, 'stempel'); }
      else { for (const sd of [-1, 1]) box(taken, f, sd * (h - 0.24), 0, 0.23, 0.17, 'stempel'); box(stoss, f, 0, 0, h + 0.1, 0.17, 'stempel'); box(high, f, 0, 0, h, 0.2, 'kappe'); } }
    for (const p of planks) box(high, p, 0, 0, p.w / 2 - 0.3, 1.28, 'verzug');
    for (const l of lamps) if (!l.hidden && (!l.crystal || l.leuchte)) high.add(high.rect(l.x, l.z, 0.18, 0.18), 'lampe');
    for (const q of rails) box(taken, q, 0, 0, 0.56, 1.2 * q.l, 'gleis');
    for (const s of signs) taken.add(taken.rect(s.x, s.z, 0.3, 0.3), 'schild');
    for (const c of chests) taken.add(taken.rect(c.x, c.z, 0.65, 0.65), 'truhe'); for (const [x, z] of nestRect) taken.add(taken.rect(x, z, 0.8, 0.8), 'nest');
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
    for (const p of props) if (p.n === 'Stalaktit') { const q = 0.35 * p.s; p.y = Math.max(p.y, Math.min(ceilAt(p.x, p.z), ceilAt(p.x + q, p.z), ceilAt(p.x - q, p.z), ceilAt(p.x, p.z + q), ceilAt(p.x, p.z - q)) - 0.05); if (walkAt(p.x, p.z)) p.s = Math.min(p.s, Math.max(0.5, (p.y - 2.05) / 0.95)); }   // über Wegen bleibt die Spitze über Kopfhöhe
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
    // Stollenmund in der Eingangshalle: zwei Türstöcke und zwei Lampen, die in jeder Stimmung brennen; sonst blickte man beim Start ins Schwarze
    { const mitte = (z) => { let a = 0, b = 0; while (walkAt(entry.x - a, z) && a < 4) a += 0.1; while (walkAt(entry.x + b, z) && b < 4) b += 0.1; return entry.x + (b - a) / 2; }, c = VAR.id === 'lava' ? [1.0, 0.56, 0.22] : VAR.id === 'zerfall' ? [1.0, 0.6, 0.3] : [1.0, 0.72, 0.42], m = mitte(entry.z - 4), kind = VAR.id === 'zerfall' ? 'alt' : 'neu';
      frames.push({ x: m, z: entry.z - 3.35, rot: 0, w: 4, kind, tilt: 0.01 }, { x: m, z: entry.z - 5.75, rot: 0, w: 4, kind, tilt: -0.012 });
      lamps.push({ x: m, y: 2.95, z: entry.z - 2.35, c, k: 1.5, R: 11 }, { x: m, y: 2.5, z: entry.z - 6.6, c, k: 1.1 }); }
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
      const hell = (x, z) => { let s = 0; for (const l of lamps) { const dx = x - l.x, dz = z - l.z, dh = Math.hypot(dx, dz), R = l.R || 10.5; if (dh > R) continue; if (dh > 1.2) { const m = Math.ceil(dh / 0.45); let zu = false; for (let i = 1; i < m - 1 && !zu; i++) zu = !walkAt(l.x + dx * i / m, l.z + dz * i / m); if (zu) continue; } const d = Math.hypot(dh, 1.3 - l.y); s += (l.c[0] * 0.3 + l.c[1] * 0.59 + l.c[2] * 0.11) * l.k * (l.hidden ? 1.15 : 1.6) / (1 + d * d / (l.soft || 6)) * (1 - d / R) ** 2; } return s; };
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
        lamps.push({ x: nd.x + 0.9, y: 2.75, z: nd.z + 0.9, c: VAR.id === 'lava' ? [1.0, 0.56, 0.22] : [1.0, 0.66, 0.36], k: 1.35, R: 11, flicker: VAR.id === 'zerfall' }); }
      // Truhen in finsteren Sackgassen: ein Grubenlicht aus Kerzen neben der Truhe, damit der Fund lockt
      for (const c of chests) { if (hell(c.x, c.z) >= 0.16) continue; const co = Math.cos(c.rot || 0), si = Math.sin(c.rot || 0), sd0 = q() < 0.5 ? -1 : 1; let da = false;
        for (const [du, dv] of [[0.95, -0.1], [-0.95, -0.1], [1.05, 0.35], [-1.05, 0.35], [0.8, 0.75], [-0.8, 0.75]]) { const u = du * sd0, p = { n: 'Kerzen', x: c.x + u * co + dv * si, y: 0, z: c.z - u * si + dv * co, rot: q() * 6.28, s: 1.25 + q() * 0.2, solid: 0 }; if (da || !walkAt(p.x, p.z) || pitAt(p.x, p.z) || !taken.fit(p, 0.15, 0.03, (x, z) => inside(taken.of('Kerzen', x, z, p.rot, p.s), 0.05))) continue;
          taken.add(taken.of('Kerzen', p.x, p.z, p.rot, p.s), 'Kerzen'); props.push(p); lamps.push({ x: p.x, y: 0.75, z: p.z, c: warm, k: 1.2, R: 7.5, soft: 4.5, hidden: true }); da = true; } } }
    // Kollision erst jetzt: sie gehört zu dem, was wirklich dasteht
    for (const p of props) if (p.solid) circle(p.x, p.z, p.solid * (p.n === 'Holzstapel' ? Math.min(1, p.s) : 1), 'ding'); }
  // Keine Lampe hängt im Querbalken eines Türstocks: ein Stück den Gang entlang rücken
  for (const l of lamps) for (const f of l.hidden || l.crystal ? [] : frames) {
    const s = Math.sin(f.rot), c = Math.cos(f.rot), dx = l.x - f.x, dz = l.z - f.z, t = dx * s + dz * c; if (Math.abs(t) > 0.4 || Math.abs(dx * c - dz * s) > f.w / 2) continue;
    const k = (t < 0 ? -0.45 : 0.45) - t; if (walkAt(l.x + s * k, l.z + c * k)) { l.x += s * k; l.z += c * k; }
  }
  return {
    name: 'Die verlassene Kohlemine', variant: VAR.id, variantName: VAR.name, level: 3, seed, R: 150, col, colP, colFor: () => colP, heightAt, groundAt, ceil: 5.0, reward: 200,
    start: { x: entry.x, z: entry.z + 2.2, yaw: 0 },
    grid, X0, Z0, CW, CH, GS, walk, walkAt, pitCell, ceilAt, cx, cz, pitAt, setPit, resetHazards,
    maze: { ...maze, nodes, nearNode, entry, arena }, nodes, edges, chambers, stubs, grotten, squeezes, pillars, entry, arena, portal,
    taken, frames, rails, props, lamps, webs, signs, planks, seams, decals, pits, plates, vents, carts,
    miniDeko, chests, bossChest, camps, ambush, fires, pendels, drops, lavaStrips, cracks, wisps, shafts, critters: [],
    dead: dead.map((n) => ({ n, x: nodes[n].x, z: nodes[n].z })),
    fog: { x: arena.x, z: arena.z, r0: 140, r1: HALLE + 2 },
    boss: { key: 'waechter', x: arena.x, z: arena.z - 2.5 },
  };
}
