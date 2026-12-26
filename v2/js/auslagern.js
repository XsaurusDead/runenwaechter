// Arbeitsspeicher: Die Netze der Bausätze einer Ebene werden nur gebraucht, solange diese Ebene gebaut und gespielt wird. Bisher blieb jede besuchte Ebene
// bis zum Ende der Sitzung geladen. nurEbene(id) lagert beim Betreten einer Ebene die Zahlenfelder aller anderen Ebenen in je einen Blob aus (den hält der
// Browser außerhalb der Seite, bei knappem Speicher auf der Platte) und holt die der betretenen Ebene zurück. Bilder, Stoffe und die Einträge in lib bleiben.
// Was in der Szene steht, zu Figuren oder Boss-Effekten gehört oder mit einem anderen Baustein geteilt wird, bleibt immer geladen.
import { lib, verdraengt, creatures, animated } from './assets.js';
import { bossmodelle } from './bosswerk.js';

const VORSATZ = { 1: /^(MH|NH|LW|WS|BL|B1|AR1)_/, 2: /^(RK|FN|B2|AR2)_/, 3: /^(EH|GW|B3|AR3)_/, 4: /^(DG|WK|B4|AR4)_/, 5: /^(GT|HG|B5|AR5)_/ };
const IMMER = /^MH_(Fallenpfeil|Giftdorn|Felsbrocken)(_|$)/;   // Geschosse (view.js): auch andere Ebenen verschießen sie, dazu winzig
const FORT = new Map();   // Ebene -> { blob, stellen: [[Objekt, Feld, Feldart, Puffer im Blob, seine Größe, Stelle darin, Länge]] }
let reihe = Promise.resolve();   // immer nur ein Umräumen zugleich

const istFeld = (x) => ArrayBuffer.isView(x) && !(x instanceof DataView);
// Jedes Zahlenfeld eines Netzes: Ecken, Dreiecksliste, Fernlisten in userData
function felder(geo, fn) {
  if (!geo) return; for (const a of Object.values(geo.attributes)) fn(a.isInterleavedBufferAttribute ? a.data : a, 'array'); if (geo.index) fn(geo.index, 'array');
  const u = geo.userData; for (const k in u) { const v = u[k]; if (istFeld(v)) fn(u, k); else if (Array.isArray(v)) v.forEach((x, i) => { if (istFeld(x)) fn(v, i); }); }
}
const netze = (e, fn) => { for (const p of e?.parts || []) { felder(p.geo, fn); for (const g of p.stufen || []) felder(g, fn); } };

async function weg(ebenen, szene) {
  const R = new Map(), boss = bossmodelle(); for (const id of ebenen) for (const [n, e] of Object.entries(lib)) if (VORSATZ[id].test(n) && !IMMER.test(n) && !boss.has(n) && !R.has(e)) R.set(e, id); if (!R.size) return;
  for (const n of boss) netze(lib[n], (o, k) => { const f = o[k]; if (f && f.buffer.byteLength > 2 * f.byteLength) o[k] = f.slice(); });   // eigene Kopie: ihre Fernlisten sind sonst Ausschnitte der ganzen Listendatei und hielten sie fest
  const bleibt = new Set(), halte = (o, k) => { if (o[k]) bleibt.add(o[k].buffer); };   // Netze der Szene geben ihre Felder nach dem Hochladen ab
  for (const e of [...Object.values(lib), ...[...verdraengt.values()].map(o => o.alt)]) if (e && !R.has(e)) netze(e, halte);
  for (const w of [szene, ...[...Object.values(creatures), ...Object.values(animated)].map(c => c.scene)]) w.traverse(o => felder(o.geometry, halte));
  for (const id of ebenen) {
    const teile = [], ort = new Map(), stellen = [], da = new Map(); let lang = 0;
    for (const [e, i] of R) if (i === id) netze(e, (o, k) => {
      const f = o[k], b = f?.buffer; if (!f?.length || bleibt.has(b)) return; let s = da.get(o); if (!s) da.set(o, s = new Set()); if (s.has(k)) return; s.add(k);
      if (!ort.has(b)) { ort.set(b, lang); teile.push(b); lang += b.byteLength; const rest = -lang & 7; if (rest) { teile.push(new Uint8Array(rest)); lang += rest; } }
      stellen.push([o, k, f.constructor, ort.get(b), b.byteLength, f.byteOffset, f.length]);
    });
    if (lang < 1e6) continue; const blob = new Blob(teile);
    try { if ((await blob.slice(-8).arrayBuffer()).byteLength !== 8) continue; } catch (e) { console.warn('Auslagern nicht möglich, die Ebene bleibt geladen:', id, e); continue; }   // erst wenn der Blob wirklich liegt, wird geleert
    FORT.set(id, { blob, stellen }); for (const [o, k, Art] of stellen) o[k] = new Art(0);
  }
}
async function hol(id) {
  const f = FORT.get(id); if (!f) return; const b = await f.blob.arrayBuffer(), P = new Map();
  // jedes Netz bekommt wieder seinen eigenen Puffer: Aus einem gemeinsamen könnte beim nächsten Umräumen nichts fort, solange ein einziges Netz noch in der Szene steht
  for (const [o, k, Art, ab, gr, stelle, n] of f.stellen) { let p = P.get(ab); if (!p) P.set(ab, p = b.slice(ab, ab + gr)); o[k] = new Art(p, stelle, n); } FORT.delete(id);
}
// fertig: Ebenen, deren Bausätze vollständig geladen sind (nur die dürfen fort). Schlägt das Zurückholen fehl, wirft nurEbene
export const nurEbene = (id, fertig, szene) => reihe = reihe.catch(() => {}).then(async () => { await hol(id); await weg([...fertig].filter(e => e !== id && VORSATZ[e] && !FORT.has(e)), szene).catch(e => console.warn('Auslagern übersprungen:', e)); });
export const ausgelagert = () => [...FORT].map(([id, f]) => [id, f.blob.size]);
