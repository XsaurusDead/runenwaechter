// Ebene 2 – Die verlassene Kohlemine: fester Irrgarten auf einem Raster, Kollision, Platzierung von Ausbau, Gleisen, Lampen, Beute und Gegnern.
// Aufbau: 7 × 6 Streckenkreuze im Abstand von 9,6 m. Ein Irrgarten-Algorithmus mit festem Startwert legt die Strecken,
// dazu kommen zwei Ringschlüsse, drei eingestürzte Stummel, ein alter Teil im Osten, die Eingangshalle im Süden und die Wächterhalle im Norden.
import { Colliders } from './collide.js';
import { makeRng } from './rng.js';

export const GS = 0.8;                         // Rasterweite (m)
const SP = 12, NX = 7, NZ = 6;                 // Knotenabstand in Rasterzellen, Zahl der Kreuze
const X0 = -44, Z0 = -72, CW = 110, CH = 150;  // Rasterursprung und -größe
const SEED = 49;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---------------------------------------------------------------- Irrgarten als Graph
export function makeMaze(seed = SEED) {
  const r = makeRng(seed), N = NX * NZ, id = (i, j) => i + j * NX;
  const adj = Array.from({ length: N }, () => new Set());
  const S = id(3, NZ - 1), G = id(3, 0);
  const seen = new Uint8Array(N), stack = [S]; seen[S] = 1;
  // „Wachsender Baum“: meist vom jüngsten Kreuz weiter (lange Strecken), manchmal von einem beliebigen (Abzweige, Sackgassen)
  while (stack.length) {
    const k = r() < 0.62 ? stack.length - 1 : Math.floor(r() * stack.length);
    const c = stack[k], ci = c % NX, cj = Math.floor(c / NX);
    const opts = DIRS.map(([dx, dz]) => [ci + dx, cj + dz]).filter(([i, j]) => i >= 0 && j >= 0 && i < NX && j < NZ && !seen[id(i, j)]);
    if (!opts.length) { stack.splice(k, 1); continue; }
    const [ni, nj] = opts[Math.floor(r() * opts.length)], n = id(ni, nj);
    adj[c].add(n); adj[n].add(c); seen[n] = 1; stack.push(n);
  }
  const bfs = (from) => { const d = new Int16Array(N).fill(-1), prev = new Int16Array(N).fill(-1), q = [from]; d[from] = 0; for (let h = 0; h < q.length; h++) for (const n of adj[q[h]]) if (d[n] < 0) { d[n] = d[q[h]] + 1; prev[n] = q[h]; q.push(n); } return { d, prev }; };
  const sol = () => { const { prev } = bfs(S), p = []; for (let n = G; n >= 0; n = prev[n]) p.unshift(n); return p; };
  const path0 = sol(), onPath = new Set(path0);
  // Wände zwischen Nachbarn ohne Strecke
  const walls = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (const [dx, dz] of [[1, 0], [0, 1]]) { const ni = i + dx, nj = j + dz; if (ni < NX && nj < NZ && !adj[id(i, j)].has(id(ni, nj))) walls.push([id(i, j), id(ni, nj)]); }
  r.shuffle(walls);
  // Zwei Ringschlüsse abseits des richtigen Wegs (beide Enden sind keine Sackgassen, der Umweg ist lang)
  const loops = [];
  for (const [a, b] of walls) { if (loops.length >= 2) break; if ((onPath.has(a) && onPath.has(b)) || a === S || b === S || a === G || b === G) continue; const dd = bfs(a).d[b]; if (dd < 5 || dd > 11) continue; loops.push([a, b]); adj[a].add(b); adj[b].add(a); }
  // Drei eingestürzte Stummel: sehen aus wie Abzweige, enden nach wenigen Metern im Geröll
  const stubs = [];
  for (const [a, b] of walls) { if (stubs.length >= 3) break; if (adj[a].has(b)) continue; const [p, q] = onPath.has(a) ? [a, b] : onPath.has(b) ? [b, a] : [null, null]; if (p == null || p === S || p === G || stubs.some(s => s[0] === p || s[0] === q || s[1] === p)) continue; stubs.push([p, q]); }
  const path = sol();
  const dead = []; for (let n = 0; n < N; n++) if (adj[n].size === 1 && n !== S && n !== G) dead.push(n);
  // Nächster Schritt von a nach b (für die Wegführung der Gegner). Zusatzknoten: N = Eingangshalle, N+1 = Wächterhalle
  const M = N + 2; adj.push(new Set([S]), new Set([G])); adj[S].add(N); adj[G].add(N + 1);
  const hop = Array.from({ length: M }, () => new Int16Array(M).fill(-1));
  for (let b = 0; b < M; b++) { const { prev } = bfs2(adj, b, M); for (let a = 0; a < M; a++) hop[a][b] = a === b ? a : prev[a]; }
  adj[S].delete(N); adj[G].delete(N + 1); adj.length = N;
  return { NX, NZ, N, S, G, adj, path, dead, loops, stubs, hop, id };
}
function bfs2(adj, from, M) { const prev = new Int16Array(M).fill(-1), d = new Int16Array(M).fill(-1), q = [from]; d[from] = 0; for (let h = 0; h < q.length; h++) for (const n of adj[q[h]]) if (d[n] < 0) { d[n] = d[q[h]] + 1; prev[n] = q[h]; q.push(n); } return { prev, d }; }

// ---------------------------------------------------------------- Layout
export function makeLayout2() {
  const r = makeRng(SEED * 7919 + 5);
  const maze = makeMaze();
  const { N, S, G, adj, path, dead } = maze;
  const nodeX = (n) => (n % NX - (NX - 1) / 2) * SP * GS, nodeZ = (n) => (Math.floor(n / NX) - (NZ - 1) / 2) * SP * GS;
  const nodes = []; for (let n = 0; n < N; n++) nodes.push({ id: n, x: nodeX(n), z: nodeZ(n), old: n % NX >= 5, deg: adj[n].size });
  const entry = { id: N, x: nodeX(S), z: nodeZ(S) + SP * GS + 0.4 }, arena = { id: N + 1, x: nodeX(G), z: nodeZ(G) - SP * GS - 9.2, r: 11.6 };
  nodes.push(entry, arena);
  const onPath = new Set(path), pathEdge = new Set(); for (let i = 0; i + 1 < path.length; i++) pathEdge.add(path[i] + ':' + path[i + 1]).add(path[i + 1] + ':' + path[i]);

  // ---- Raster: 1 = begehbar
  const grid = new Uint8Array(CW * CH);
  const cx = (x) => Math.floor((x - X0) / GS + 1e-6), cz = (z) => Math.floor((z - Z0) / GS + 1e-6);
  const set = (i, j, v = 1) => { if (i > 0 && j > 0 && i < CW - 1 && j < CH - 1) grid[i + j * CW] = v; };
  const walk = (i, j) => i >= 0 && j >= 0 && i < CW && j < CH && grid[i + j * CW] === 1;
  const walkAt = (x, z) => walk(cx(x), cz(z));
  const rect = (i0, j0, i1, j1, v = 1) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) set(i, j, v); };
  // Strecke der Breite w (Zellen) von A nach B, entlang einer Achse
  const drift = (ax, az, bx, bz, w) => {
    const h = Math.floor(w / 2);
    if (Math.abs(ax - bx) > Math.abs(az - bz)) rect(Math.min(cx(ax), cx(bx)) - h, cz(az) - h, Math.max(cx(ax), cx(bx)) - h + w, cz(az) - h + w);
    else rect(cx(ax) - h, Math.min(cz(az), cz(bz)) - h, cx(ax) - h + w, Math.max(cz(az), cz(bz)) - h + w);
  };
  const edges = [];
  for (let a = 0; a < N; a++) for (const b of adj[a]) if (a < b) { const main = pathEdge.has(a + ':' + b), old = nodes[a].old && nodes[b].old; const w = main ? 5 : 4; edges.push({ a, b, main, old, w, loop: maze.loops.some(l => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a)) }); drift(nodes[a].x, nodes[a].z, nodes[b].x, nodes[b].z, w); }
  // Kammern: Verladestation in der Mitte des Wegs, dazu die zwei tiefsten Sackgassen
  const depth = (n) => { let d = 0, c = n, p = -1; while (!onPath.has(c)) { const nx = [...adj[c]].find(q => q !== p); if (nx == null) break; p = c; c = nx; d++; if (d > 40) break; } return d; };
  const station = path[Math.floor(path.length * 0.5)];
  const deep = [...dead].sort((a, b) => depth(b) - depth(a)).slice(0, 2);
  const chambers = [{ n: station, kind: 'station', h: 5 }, { n: deep[0], kind: 'floez', h: 4 }, { n: deep[1], kind: 'lager', h: 4 }];
  for (const c of chambers) { const nd = nodes[c.n], i = cx(nd.x), j = cz(nd.z); rect(i - c.h, j - c.h, i + c.h, j + c.h); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) set(i + (sx < 0 ? -c.h : c.h - 1), j + (sz < 0 ? -c.h : c.h - 1), 0); nd.chamber = c.kind; nd.h = c.h; }
  // Eingestürzte Stummel
  const stubs = maze.stubs.map(([a, b]) => { const A = nodes[a], B = nodes[b], dx = Math.sign(B.x - A.x), dz = Math.sign(B.z - A.z), len = 5.6; drift(A.x, A.z, A.x + dx * len, A.z + dz * len, 4); return { x: A.x + dx * (len - 0.9), z: A.z + dz * (len - 0.9), dx, dz, a, b }; });
  // Eingangshalle (Süden) und Wächterhalle (Norden)
  drift(nodes[S].x, nodes[S].z, entry.x, entry.z, 5); rect(cx(entry.x) - 5, cz(entry.z) - 3, cx(entry.x) + 5, cz(entry.z) + 5);
  drift(nodes[G].x, nodes[G].z, arena.x, arena.z, 5);
  for (let j = cz(arena.z - arena.r) - 1; j <= cz(arena.z + arena.r) + 1; j++) for (let i = cx(arena.x - arena.r) - 1; i <= cx(arena.x + arena.r) + 1; i++) { const x = X0 + (i + 0.5) * GS, z = Z0 + (j + 0.5) * GS; if (Math.hypot(x - arena.x, (z - arena.z) * 1.04) < arena.r) set(i, j); }
  const pillars = [];
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = arena.x + Math.cos(a) * 6.6, z = arena.z + Math.sin(a) * 6.6; rect(cx(x) - 1, cz(z) - 1, cx(x) + 1, cz(z) + 1, 0); pillars.push({ x: X0 + cx(x) * GS, z: Z0 + cz(z) * GS }); }
  // Nischen: kleine Ausbrüche in den Stößen, damit die Strecken nicht wie mit dem Lineal gezogen wirken
  for (let j = 2; j < CH - 2; j++) for (let i = 2; i < CW - 2; i++) { if (grid[i + j * CW] || r() > 0.05) continue; const nb = walk(i + 1, j) + walk(i - 1, j) + walk(i, j + 1) + walk(i, j - 1); if (nb === 1 && !(walk(i + 1, j + 1) && walk(i - 1, j - 1)) && !(walk(i - 1, j + 1) && walk(i + 1, j - 1))) grid[i + j * CW] = 2; }
  for (let k = 0; k < grid.length; k++) if (grid[k] === 2) grid[k] = 1;
  // Teilverbruch auf dem richtigen Weg: der halbe Querschnitt liegt voll Geröll, man zwängt sich vorbei
  const squeezes = [];
  { const e = edges.filter(q => q.main && !nodes[q.a].chamber && !nodes[q.b].chamber)[Math.floor(path.length * 0.3)] || edges.find(q => q.main); const A = nodes[e.a], B = nodes[e.b], mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, horiz = Math.abs(A.x - B.x) > 1;
    const i = cx(mx), j = cz(mz); if (horiz) rect(i - 2, j - 2, i + 2, j, 0); else rect(i - 2, j - 2, i, j + 2, 0);
    squeezes.push({ x: mx + (horiz ? 0 : -1.2), z: mz + (horiz ? -1.2 : 0), rot: horiz ? 0 : Math.PI / 2 }); }

  // ---- Kollision: Kanten zwischen begehbar und Fels, in Läufen zusammengefasst
  const col = new Colliders(4, 150);
  for (let j = 1; j < CH; j++) { let run = -1; for (let i = 0; i <= CW; i++) { const b = i < CW && walk(i, j) !== walk(i, j - 1); if (b && run < 0) run = i; if (!b && run >= 0) { col.addSeg(X0 + run * GS, Z0 + j * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }
  for (let i = 1; i < CW; i++) { let run = -1; for (let j = 0; j <= CH; j++) { const b = j < CH && walk(i, j) !== walk(i - 1, j); if (b && run < 0) run = j; if (!b && run >= 0) { col.addSeg(X0 + i * GS, Z0 + run * GS, X0 + i * GS, Z0 + j * GS, 0.12, 'fels'); run = -1; } } }

  // ---- Firsthöhe: Strecken 3,2 m, Kammern höher, die Wächterhalle wölbt sich bis 9 m
  const ceilAt = (x, z) => {
    let h = 3.15;
    for (const c of chambers) { const nd = nodes[c.n], d = Math.max(Math.abs(x - nd.x), Math.abs(z - nd.z)); if (d < c.h * GS + 0.5) h = Math.max(h, 3.15 + 1.5 * Math.min(1, (c.h * GS + 0.5 - d) / 2)); }
    const da = Math.hypot(x - arena.x, z - arena.z); if (da < arena.r + 1) h = Math.max(h, 3.15 + 6.2 * Math.max(0, Math.cos(Math.min(1, da / (arena.r + 1)) * Math.PI / 2)));
    const de = Math.max(Math.abs(x - entry.x), Math.abs(z - entry.z - 0.8)); if (de < 4.2) h = Math.max(h, 3.15 + 1.2 * Math.min(1, (4.2 - de) / 1.5));
    return h;
  };

  // ---- Ausstattung
  const frames = [], rails = [], props = [], lamps = [], webs = [], signs = [], planks = [], seams = [];
  const prop = (n, x, z, rot = 0, s = 1, y = 0, solid = 0) => { props.push({ n, x, y, z, rot, s }); if (solid) col.addCircle(x, z, solid, 'ding'); };
  const lamp = (x, z, y, green, k = 1) => lamps.push({ x, y, z, c: green ? [0.35, 1.0, 0.62] : [0.5, 0.86, 1.0], k, green });
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b], horiz = Math.abs(A.x - B.x) > 1, len = SP * GS, ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z);
    const off = (e.w % 2 ? GS / 2 : 0), ox = horiz ? 0 : off, oz = horiz ? off : 0;      // Mitte der Strecke (ungerade Breiten liegen eine halbe Zelle versetzt)
    const wM = e.w * GS, rot = horiz ? Math.PI / 2 : 0;
    // Türstöcke alle 2,4 m, im alten Teil morsch, schief oder gebrochen
    for (let t = 2.4; t < len - 1.2; t += 2.4) {
      const x = A.x + ux * t + ox, z = A.z + uz * t + oz;
      if (!walkAt(x, z)) continue;
      const kind = e.old ? (r() < 0.22 ? 'bruch' : 'alt') : r() < 0.06 ? 'alt' : 'neu';
      frames.push({ x, z, rot, w: wM, kind, tilt: e.old ? (r() - 0.5) * 0.14 : (r() - 0.5) * 0.03 });
      if (kind !== 'bruch' && r() < (e.old ? 0.35 : 0.75)) planks.push({ x: x + ux * 1.2, z: z + uz * 1.2, rot, w: wM, old: e.old });
      if (e.old && r() < 0.55) webs.push({ x, z, rot, w: wM, side: r() < 0.5 ? -1 : 1 });
    }
    // Lampen: am richtigen Weg bläulich-weiß und dichter, in Nebenstrecken spärlich, im alten Teil grün
    const spots = e.main ? [0.3, 0.7] : e.old ? (r() < 0.6 ? [0.5] : []) : r() < 0.75 ? [0.5] : [];
    for (const t of spots) { const x = A.x + ux * len * t + ox, z = A.z + uz * len * t + oz; lamp(x, z, 2.55, e.old || (!e.main && r() < 0.5), e.main ? 1 : 0.8); }
    // Gleis auf dem richtigen Weg
    if (e.main) for (let t = 1.2; t < len; t += 2.4) { const x = A.x + ux * t + ox, z = A.z + uz * t + oz; if (Math.hypot(x - A.x, z - A.z) > 1.5 && Math.hypot(x - B.x, z - B.z) > 1.5) rails.push({ x, z, rot }); }
    // Kohleflöz an einem Stoß
    if (!e.old && r() < 0.45) seams.push({ x: A.x + ux * len * 0.5 + ox, z: A.z + uz * len * 0.5 + oz, horiz, w: wM, side: r() < 0.5 ? -1 : 1, len: 4 + r() * 3 });
    // Kleinkram
    if (r() < 0.5) { const t = 2 + r() * (len - 4), s = r() < 0.5 ? -1 : 1, x = A.x + ux * t + ox + (horiz ? 0 : s * (wM / 2 - 0.55)), z = A.z + uz * t + oz + (horiz ? s * (wM / 2 - 0.55) : 0); const what = r.pick(e.old ? ['Fels_1', 'Fels_3', 'Skull', 'Fels_1'] : ['Kohlehaufen', 'CrateWooden', 'Barrel', 'Fels_1', 'BucketWooden_1', 'PickaxeBronze']); prop(what, x, z, r() * 6.28, what === 'Kohlehaufen' ? 0.55 : 1, 0, what === 'CrateWooden' || what === 'Barrel' ? 0.45 : 0); }
  }
  // Kreuze: Drehplatte auf dem Gleis, Wegweiser an echten Abzweigen des richtigen Wegs, Lampe an jedem zweiten Kreuz
  for (let k = 0; k < path.length; k++) {
    const nd = nodes[path[k]]; prop('Drehplatte', nd.x + GS / 2, nd.z + GS / 2, 0, 1, 0);
    if (nd.deg >= 3 && k + 1 < path.length && k % 2 === 0) { const nx = nodes[path[k + 1]]; const pv = nodes[path[k - 1] ?? S], sx = (nx.x - nd.x) || -(pv.x - nd.x) || 1, sz = (nx.z - nd.z) || -(pv.z - nd.z) || 1; signs.push({ x: nd.x + GS / 2 + Math.sign(sx) * 1.45, z: nd.z + GS / 2 + Math.sign(sz) * 1.45, dir: Math.atan2(nx.x - nd.x, nx.z - nd.z) }); }
  }
  for (const nd of nodes.slice(0, N)) if (nd.deg >= 3 && !onPath.has(nd.id) && r() < 0.6) lamp(nd.x, nd.z, 2.6, nd.old || r() < 0.5, 0.8);
  // Abstellgleis: ein Stück Gleis mit Prellbock und Lore in einer Nebenstrecke direkt am Weg (führt in die Irre)
  { const e = edges.find(q => !q.main && !q.old && (onPath.has(q.a) || onPath.has(q.b)) && nodes[q.a].deg + nodes[q.b].deg > 3);
    if (e) { const A = nodes[onPath.has(e.a) ? e.a : e.b], B = nodes[onPath.has(e.a) ? e.b : e.a], ux = Math.sign(B.x - A.x), uz = Math.sign(B.z - A.z), rot = ux ? Math.PI / 2 : 0; for (let t = 2.6; t < 7.5; t += 2.4) rails.push({ x: A.x + ux * t, z: A.z + uz * t, rot }); prop('Lore', A.x + ux * 5.6, A.z + uz * 5.6, rot, 1, 0.1, 0.6); props.push({ n: 'Prellbock', x: A.x + ux * 8.3, y: 0, z: A.z + uz * 8.3, rot, s: 1 }); } }
  // Stummel: Geröll bis unter die Firste, davor ein gebrochener Türstock
  for (const s of stubs) { const rot = Math.atan2(s.dx, s.dz); props.push({ n: 'Geroell', x: s.x, y: 0, z: s.z, rot: rot + Math.PI, s: 0.82, k: 2.4 }); col.addSeg(s.x - s.dz * 1.6 - s.dx * 1.3, s.z - s.dx * 1.6 - s.dz * 1.3, s.x + s.dz * 1.6 - s.dx * 1.3, s.z + s.dx * 1.6 - s.dz * 1.3, 0.4, 'ding'); frames.push({ x: s.x - s.dx * 2.6, z: s.z - s.dz * 2.6, rot: s.dx ? Math.PI / 2 : 0, w: 4 * GS, kind: 'bruch', tilt: 0.1 }); lamp(s.x - s.dx * 3.4, s.z - s.dz * 3.4, 2.5, true, 0.6); }
  for (const q of squeezes) { props.push({ n: 'Geroell', x: q.x, y: 0, z: q.z, rot: q.rot + Math.PI / 2, s: 0.5, k: 2 }); prop('Fels_2', q.x + 0.9, q.z + 0.6, 1, 0.8, 0); frames.push({ x: q.x, z: q.z, rot: q.rot ? 0 : Math.PI / 2, w: 2.4, kind: 'bruch', tilt: 0.2 }); }
  // Kammern
  for (const c of chambers) {
    const nd = nodes[c.n], R = c.h * GS - 0.9;
    lamp(nd.x - 1.6, nd.z - 1.4, 3.3, c.kind !== 'station', 1.2); lamp(nd.x + 1.7, nd.z + 1.5, 3.3, c.kind === 'floez', 1.0);
    if (c.kind === 'station') { prop('Lore', nd.x + 2.4, nd.z - 2.3, 0.3, 1, 0.1, 0.6); props.push({ n: 'Lore_Ladung', x: nd.x + 2.4, y: 0.1, z: nd.z - 2.3, rot: 0.3, s: 1 }); prop('Lore', nd.x - 2.5, nd.z + 2.2, 1.9, 1, 0.1, 0.6); prop('Kohlehaufen', nd.x - 2.6, nd.z - 2.5, 1, 1.2, 0, 0.7); prop('CrateWooden', nd.x + 2.8, nd.z + 2.6, 0.4, 1, 0, 0.5); prop('Barrel', nd.x + 2.0, nd.z + 3.0, 0, 1, 0, 0.4); }
    else if (c.kind === 'floez') { for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.6; prop('Kohlehaufen', nd.x + Math.cos(a) * R * 0.9, nd.z + Math.sin(a) * R * 0.9, a, 0.9 + (k % 2) * 0.4, 0, 0.6); } prop('PickaxeBronze', nd.x + 0.8, nd.z - 1.2, 1.2, 1, 0.05); seams.push({ x: nd.x, z: nd.z - c.h * GS, horiz: true, w: 0, side: 1, len: 5, wall: true }, { x: nd.x - c.h * GS, z: nd.z, horiz: false, w: 0, side: 1, len: 5, wall: true }); }
    else { prop('CrateWooden', nd.x - R, nd.z - R + 0.3, 0.2, 1, 0, 0.5); prop('CrateWooden', nd.x - R + 1.0, nd.z - R, 1.1, 1, 0, 0.5); prop('Barrel', nd.x + R, nd.z - R + 0.2, 0, 1, 0, 0.4); prop('Barrel', nd.x + R - 0.8, nd.z - R, 0, 1, 0, 0.4); prop('Fels_2', nd.x + R - 0.3, nd.z + R - 0.4, 2, 1, 0, 0.7); }
  }
  // Eingangshalle: das Tor von Ebene 1 liegt im Rücken, zwei Lampen, Kisten
  lamp(entry.x - 2.2, entry.z + 0.5, 3.4, false, 1.3); lamp(entry.x + 2.2, entry.z + 1.6, 3.4, false, 1.1);
  prop('CrateWooden', entry.x - 3.2, entry.z + 2.9, 0.3, 1, 0, 0.5); prop('Barrel', entry.x - 3.2, entry.z + 1.8, 0, 1, 0, 0.4); prop('Lore', entry.x + 2.6, entry.z + 2.4, 1.3, 1, 0.1, 0.6); prop('PickaxeBronze', entry.x + 3.3, entry.z + 0.2, 2, 1, 0.05);
  for (let t = 1.2; t < SP * GS; t += 2.4) rails.push({ x: nodes[S].x + GS / 2, z: nodes[S].z + t, rot: 0 });
  // Wächterhalle: Kristalle an den Felssäulen, Portal an der Nordwand
  const portal = { x: arena.x, z: arena.z - arena.r + 1.7 };
  for (const p of pillars) { props.push({ n: 'Felssaeule', x: p.x, y: 0, z: p.z, rot: p.x * 3, s: 1.15 }); props.push({ n: 'Kristall', x: p.x + Math.sign(arena.x - p.x) * 1.25, y: 0, z: p.z + Math.sign(arena.z - p.z) * 0.9, rot: p.z, s: 1.1 }); lamps.push({ x: p.x + Math.sign(arena.x - p.x) * 1.3, y: 1.0, z: p.z + Math.sign(arena.z - p.z) * 0.9, c: [0.22, 0.95, 0.82], k: 1.5, crystal: true }); }
  for (const [dx, dz, s] of [[-8.6, -5.6, 1.4], [8.4, -5.9, 1.3], [-9.8, 2.6, 1.0], [9.9, 2.2, 1.2], [-4.8, 8.6, 0.9], [5.2, 8.4, 1.0]]) { props.push({ n: 'Kristall', x: arena.x + dx, y: 0, z: arena.z + dz, rot: dx + dz, s }); lamps.push({ x: arena.x + dx * 0.93, y: 1.1, z: arena.z + dz * 0.93, c: [0.22, 0.95, 0.82], k: 1.3 * s, crystal: true }); }
  lamps.push({ x: portal.x, y: 2.2, z: portal.z + 1.4, c: [0.3, 0.9, 0.85], k: 1.6, crystal: true });
  // weiches Grundlicht der Halle (kein Leuchtpunkt), damit der Kampf lesbar bleibt
  lamps.push({ x: arena.x, y: 5.5, z: arena.z, c: [0.3, 0.75, 0.8], k: 2.6, R: 17, soft: 60, hidden: true, crystal: true });
  for (let t = 1.2; t < SP * GS + 3; t += 2.4) rails.push({ x: nodes[G].x + GS / 2, z: nodes[G].z - t, rot: 0 });
  lamp(nodes[G].x + GS / 2, nodes[G].z - 5, 2.55, false, 1);

  // ---- Beute: Truhe in jeder Sackgasse (an der Rückwand), Bosstruhe in der Halle
  const chests = dead.map((n, k) => { const nd = nodes[n], nb = nodes[[...adj[n]][0]], dx = Math.sign(nd.x - nb.x), dz = Math.sign(nd.z - nb.z), back = (nd.chamber ? nd.h * GS : 1.6) - 0.75; return { id: 'm' + k, x: nd.x + dx * back, z: nd.z + dz * back, rot: Math.atan2(-dx, -dz), node: n }; });
  const bossChest = { id: 'mboss', x: arena.x + 4.4, z: portal.z + 1.2, rot: 0.5 };

  // ---- Gegner: Gruppen an Kreuzen. Sackgassen sind bewacht, im alten Teil hausen Spinnen
  const camps = [], ambush = [];
  const groupsMain = [['kumpel', 'kumpel'], ['fledermaus', 'fledermaus', 'fledermaus'], ['kumpel', 'geist'], ['kumpel', 'kumpel', 'geist'], ['geist', 'geist']];
  let gi = 0;
  for (let k = 2; k < path.length - 1; k += 2) { const nd = nodes[path[k]]; if (k % 4 === 0 && !nd.chamber) ambush.push({ id: 'a' + k, x: nd.x, z: nd.z, mobs: ['kumpel', 'kumpel'], r: 6.5 }); else camps.push({ id: 'p' + k, x: nd.x + 0.4, z: nd.z + 0.4, mobs: groupsMain[gi++ % groupsMain.length], tight: 1.3, wake: 26 }); }
  dead.forEach((n, k) => { const nd = nodes[n]; if (k % 4 === 3) { camps.push({ id: 'mim' + k, x: nd.x * 0.4 + chests[k].x * 0.6, z: nd.z * 0.4 + chests[k].z * 0.6, mobs: ['mimic'], tight: 0, wake: 18 }); return; } camps.push({ id: 'd' + k, x: (nd.x + chests[k].x) / 2, z: (nd.z + chests[k].z) / 2, mobs: nd.old ? ['skorpion', 'skorpion'] : k % 3 === 0 ? ['kumpel', 'geist'] : k % 3 === 1 ? ['fledermaus', 'fledermaus', 'fledermaus'] : ['kumpel', 'kumpel'], tight: 1.0, wake: 24 }); });
  for (const nd of nodes.slice(0, N)) if (nd.old && nd.deg >= 2 && !onPath.has(nd.id) && r() < 0.45) camps.push({ id: 'o' + nd.id, x: nd.x, z: nd.z, mobs: ['skorpion', 'skorpion', 'fledermaus'], tight: 1.2, wake: 24 });

  // Wegführung für Gegner: nächstes Kreuz mit freier Sicht
  const blockedLoS = (ax, az, bx, bz) => col.blocked(ax, az, bx, bz, 0.2);
  const nearNode = (x, z) => {
    let best = -1, bd = 1e9;
    const fi = Math.round(x / (SP * GS) + (NX - 1) / 2), fj = Math.round(z / (SP * GS) + (NZ - 1) / 2);
    const cand = [N, N + 1]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = fi + di, j = fj + dj; if (i >= 0 && j >= 0 && i < NX && j < NZ) cand.push(i + j * NX); }
    for (const n of cand) { const nd = nodes[n], d = Math.hypot(nd.x - x, nd.z - z); if (d < bd && (d < 1.2 || !blockedLoS(x, z, nd.x, nd.z))) { bd = d; best = n; } }
    return best;
  };

  return {
    name: 'Die verlassene Kohlemine', level: 2, seed: SEED, R: 150, col, heightAt: () => 0, ceil: 4.4, reward: 200,
    start: { x: entry.x, z: entry.z + 2.2, yaw: 0 },
    grid, X0, Z0, CW, CH, GS, walk, walkAt, ceilAt, cx, cz,
    maze: { ...maze, nodes, nearNode, entry, arena }, nodes, edges, chambers, stubs, squeezes, pillars, entry, arena, portal,
    frames, rails, props, lamps, webs, signs, planks, seams,
    chests, bossChest, camps, ambush, critters: [],
    dead: dead.map((n, k) => ({ n, x: nodes[n].x, z: nodes[n].z })),
    fog: { x: arena.x, z: arena.z, r0: 120, r1: 13.5 },
    boss: { key: 'waechter', x: arena.x, z: arena.z - 2.5 },
  };
}
