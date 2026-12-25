// Verlustfrei gepackte Modelle und Listen (tools/assets/packen.mjs): Beginnt eine Datei mit „RWZ1“, wird sie hier ausgepackt, sonst bleibt sie, wie sie ist.
const MARKE = 0x315a5752;
export async function entpacke(b) {
  if (b.byteLength < 17) return b; const K = new DataView(b); if (K.getUint32(0, true) !== MARKE) return b; const art = K.getUint8(4), lang = K.getUint32(8, true), ab = K.getUint32(12, true);
  const roh = await new Response(new Blob([new Uint8Array(b, 16)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); if (roh.byteLength !== lang) throw new Error('Packung beschädigt'); if (!art) return roh;
  // Liste aus 16-Bit-Zahlen: gespeichert ist der Abstand zur vorigen, erst alle unteren, dann alle oberen Bytes
  const D = new Uint8Array(roh), N = (lang - ab) >> 1, aus = new Uint8Array(lang); aus.set(D.subarray(0, ab)); if (ab + N * 2 < lang) aus.set(D.subarray(ab + N * 2), ab + N * 2);
  if (ab & 1) throw new Error('Packung beschädigt'); const Z = new Uint16Array(aus.buffer, ab, N); let vor = 0; for (let i = 0, u = ab, o = ab + N; i < N; i++) { const z = D[u + i] | D[o + i] << 8; Z[i] = vor = (vor + ((z >> 1) ^ -(z & 1))) & 65535; } return aus.buffer;
}
// Eine Datei holen und bei Bedarf auspacken
export async function hole(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return entpacke(await r.arrayBuffer()); }
