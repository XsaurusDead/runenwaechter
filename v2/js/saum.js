// Beine unter dem Gewand: Die Laufbewegung drückte Knie und Schienbeine durch die Roben. Alles vom Bein, was in der Ruhe rundum vom Gewand
// verdeckt ist, wird beim Laden aus dem Netz genommen; Stiefel und sichtbare Beine (kurze Röcke, offene Mäntel) bleiben. Kostet nichts im Spiel.
import * as THREE from 'three';

// Saumhöhe je Modell (gemessen mit messeSaum, 0 = Beine bleiben ganz). Fehlt ein Modell hier, wird beim Laden gemessen.
export const SAUM = { Aldren_Granat: 0.29, Aldren_Jade: 0.15, Aldren_Amethyst: 0.27, Aldren_Bernstein: 0.27, Aldren_Perlmutt: 0.13, Brann_Smaragd: 0.21, Brann_Saphir: 0.21, Brann_Glut: 0.21, Brann_Onyx: 0.21, Brann_Perlmutt: 0.19, Corvin_Smaragd: 0.15, Corvin_Granat: 0.15, Corvin_Perlmutt: 0.15, Corvin_Bernstein: 0.19, Corvin_Saphir: 0.15, Kael_Obsidian: 0.39, Kael_Eisblau: 0.25, Kael_Jade: 0.29, Kael_Amethyst: 0.31, Kael_Elfenbein: 0.31, Naia_Granat: 0.15, Naia_Elfenbein: 0.11, Naia_Pflaume: 0.13, Naia_Saphir: 0.15, Naia_Sakura: 0.11, Niva_Saphir: 0.11, Niva_Sakura: 0.29, Niva_Granat: 0.11, Niva_Onyx: 0.15, Niva_Smaragd: 0.29, Orin_Onyx: 0.37, Orin_Glut: 0.31, Orin_Eisblau: 0.17, Orin_Jade: 0.31, Orin_Pflaume: 0.17, Sylva_Sakura: 0.19, Sylva_Bernstein: 0.25, Sylva_Eisblau: 0.21, Sylva_Pflaume: 0.29, Sylva_Obsidian: 0.31, Tiko_Saphir: 0.25, Tiko_Jade: 0.25, Tiko_Sakura: 0.13, Tiko_Elfenbein: 0.21, Tiko_Obsidian: 0.25, Vesper_Sakura: 0.31, Vesper_Smaragd: 0.23, Vesper_Glut: 0.25, Vesper_Perlmutt: 0.09, Vesper_Obsidian: 0.11, Aldren: 0.25, Brann: 0.21, Corvin: 0.31, Kael: 0.39, Naia: 0.37, Niva: 0.25, Orin: 0.37, Sylva: 0.41, Tiko: 0.23, Vesper: 0.27 };
const AZ = 24, HO = 48, H = 0.02, BEIN = /^(Leg|Knee|Foot)-?1$/, FERTIG = new WeakSet(), P = new THREE.Vector3();
const netzeVon = (scene) => { const L = []; scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.index && !o.name.startsWith('Schmuck')) L.push(o); }); return L; };
// Ruhelage eines Netzes: Matrix je Knochen und Knochen, die zu den Beinen gehören
const ruhe = (o, scene) => { const M = new THREE.Matrix4(), T = new THREE.Matrix4(), K = o.skeleton.bones; return { istB: K.map(b => BEIN.test(b.name)), R: K.map((k, i) => { M.identity(); for (let q = k; q && q !== scene; q = q.parent) M.premultiply(T.compose(q.position, q.quaternion, q.scale)); return M.clone().multiply(o.skeleton.boneInverses[i]).multiply(o.bindMatrix); }) }; };
export function kuerzeBeine(scene, name) {
  const netze = netzeVon(scene).filter(o => !FERTIG.has(o.geometry)); if (!netze.length) return; const y0 = SAUM[name] ?? messeSaum(scene); for (const o of netze) FERTIG.add(o.geometry); if (!y0) return;
  for (const o of netze) {
    const g = o.geometry, A = g.attributes.position, J = g.attributes.skinIndex, G = g.attributes.skinWeight, { istB, R } = ruhe(o, scene), n = A.count, oben = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let s = 0, k = J.getX(i); if (istB[k]) s += G.getX(i); const k2 = J.getY(i); if (istB[k2]) s += G.getY(i); if (s < 0.3) continue; if (istB[J.getZ(i)]) s += G.getZ(i); if (istB[J.getW(i)]) s += G.getW(i); if (s > 0.5 && P.fromBufferAttribute(A, i).applyMatrix4(R[k]).y > y0) oben[i] = 1; }
    const ohne = (I) => { const neu = new I.constructor(I.length); let m = 0; for (let t = 0; t < I.length; t += 3) { const a = I[t], c = I[t + 1], d = I[t + 2]; if (oben[a] && oben[c] && oben[d]) continue; neu[m] = a; neu[m + 1] = c; neu[m + 2] = d; m += 3; } return m < I.length ? neu.slice(0, m) : I; };
    const neu = ohne(g.index.array); if (neu !== g.index.array) g.setIndex(new THREE.BufferAttribute(neu, 1)); if (g.userData.listen) g.userData.listen = g.userData.listen.map(ohne);
  }
}
// Zylinder um die Körpermitte: je Richtung und Höhe der größte Abstand von Gewand und Bein. Ergebnis: Höhe, über der das Gewand rundum geschlossen ist und außen liegt
export function messeSaum(scene) {
  const rock = new Float32Array(AZ * HO), bein = new Float32Array(AZ * HO);
  for (const o of netzeVon(scene)) {
    const g = o.geometry, A = g.attributes.position, J = g.attributes.skinIndex, G = g.attributes.skinWeight, { istB, R } = ruhe(o, scene), n = A.count, pos = new Float32Array(n * 3), b = new Uint8Array(n);
    for (let i = 0; i < n; i++) { let k = 0, w = -1, s = 0; for (let j = 0; j < 4; j++) { const c = G.getComponent(i, j), q = J.getComponent(i, j); if (c > w) { w = c; k = q; } if (istB[q]) s += c; } b[i] = s > 0.5 ? 1 : 0; P.fromBufferAttribute(A, i).applyMatrix4(R[k]).toArray(pos, i * 3); }
    const I = g.index; for (let t = 0; t < I.count; t += 3) {
      const a = I.getX(t), c = I.getX(t + 1), d = I.getX(t + 2), L = b[a] + b[c] + b[d]; if (L && L < 3) continue; const F = L ? bein : rock, ya = pos[a * 3 + 1], yc = pos[c * 3 + 1], yd = pos[d * 3 + 1]; if (Math.min(ya, yc, yd) > HO * H) continue;
      const gr = Math.max(Math.hypot(pos[a * 3] - pos[c * 3], ya - yc, pos[a * 3 + 2] - pos[c * 3 + 2]), Math.hypot(pos[a * 3] - pos[d * 3], ya - yd, pos[a * 3 + 2] - pos[d * 3 + 2]), Math.hypot(pos[c * 3] - pos[d * 3], yc - yd, pos[c * 3 + 2] - pos[d * 3 + 2])), S = Math.min(24, Math.ceil(gr / 0.012));
      for (let u = 0; u <= S; u++) for (let v = 0; v <= S - u; v++) { const p = u / S, q = v / S, r = 1 - p - q, x = pos[a * 3] * p + pos[c * 3] * q + pos[d * 3] * r, y = ya * p + yc * q + yd * r, z = pos[a * 3 + 2] * p + pos[c * 3 + 2] * q + pos[d * 3 + 2] * r, h = Math.floor(y / H); if (h < 0 || h >= HO) continue; const f = Math.floor((Math.atan2(x, z) / 6.2832 + 0.5) * AZ) % AZ + h * AZ, w = Math.hypot(x, z); if (w > F[f]) F[f] = w; }
    }
  }
  let saum = HO; for (let h = HO - 1; h >= 0; h--) { let zu = 0, b = 0; for (let a = 0; a < AZ; a++) { const i = h * AZ + a; if (bein[i]) b++; if (rock[i] > 0.05 && rock[i] > bein[i] - 0.004) zu++; } if (zu < AZ - 1) { if (b || saum < HO) break; continue; } saum = h; }
  return saum >= HO ? 0 : Math.round((saum * H + 0.03) * 100) / 100;
}

// Gewand und Beine in den Bewegungen aufeinander abstimmen: Der Oberkörper neigt sich vor, die Beine hängen aber nicht an ihm. Schwingt das Gewand
// vorn oder hinten nicht weit genug mit, stechen die Beine hindurch. Winkel um die Querachse, minus = nach vorn. Schwebende Figuren ziehen dann
// die Beine nach, laufende heben das Gewand und machen etwas kleinere Schritte. Ändert die Spuren einmal beim Laden.
const Q = new THREE.Quaternion(), QX = new THREE.Quaternion(), E = new THREE.Euler(), GLATT = new WeakSet();
export function stimmeAb(clips, P = { v: 0.12, h: 0.08, lauf: 0.3, z: -0.03, sz: 0.06 }) {
  for (const c of clips) {
    if (GLATT.has(c)) continue; GLATT.add(c); if (c.name === 'Fallen') continue;
    const spur = (n) => { const i = c.tracks.findIndex(t => t.name === n + '.quaternion'), t = c.tracks[i]; return { n, i, t, s: t?.createInterpolant(new Float32Array(4)), d: [], z: [] }; }, lies = (s, t) => s.s ? Q.fromArray(s.s.evaluate(t)) : Q.identity(), x = (s, t) => E.setFromQuaternion(lies(s, t)).x, zz = (s, t) => E.setFromQuaternion(lies(s, t)).z;
    const leib = spur('Body'), bein = [spur('Leg-1'), spur('Leg1')], vorn = [spur('RockV-1'), spur('RockV1')], hint = [spur('RockH-1'), spur('RockH1')], seit = [spur('RockS-1'), spur('RockS1')], schurz = spur('Schurz'); if (!bein[1].t && !vorn[1].t) continue;
    const N = Math.max(2, Math.ceil(c.duration * 30) + 1), zeit = Float32Array.from({ length: N }, (_, i) => c.duration * i / (N - 1)), wurzel = c.tracks.find(t => t.name === 'Root.position'); let hoch = 0; if (wurzel) { for (let i = 1; i < wurzel.values.length; i += 3) hoch += wurzel.values[i]; hoch /= wurzel.times.length; }
    const a = hoch > 0.08 ? 1 : P.lauf;
    for (let i = 0; i < N; i++) {
      const t = zeit[i], k = x(leib, t); let dv = 0;
      for (const s of [0, 1]) {
        const b = x(bein[s], t), v = Math.max(0, k + x(vorn[s], t) - b + P.v), bn = b + v * a, h = Math.max(0, bn + P.h - k - x(hint[s], t)), rv = -v * (1 - a);
        const z = zz(bein[s], t), q = s ? 1 : -1; bein[s].z.push(-Math.max(0, z * q - P.z) * q); seit[s].z.push(P.sz * q); bein[s].d.push(v * a); vorn[s].d.push(rv); hint[s].d.push(h); seit[s].d.push((rv + h) / 2); dv += rv / 2;
      }
      schurz.d.push(dv);
    }
    for (const s of [...bein, ...vorn, ...hint, ...seit, schurz]) {
      if (s.d.every(d => Math.abs(d) < 0.01) && s.z.every(d => Math.abs(d) < 0.01)) continue; const w = new Float32Array(N * 4); for (let i = 0; i < N; i++) lies(s, zeit[i]).premultiply(QX.setFromEuler(E.set(s.d[i], 0, s.z[i] || 0))).toArray(w, i * 4);
      const neu = new THREE.QuaternionKeyframeTrack(s.n + '.quaternion', zeit, w); if (s.i >= 0) c.tracks[s.i] = neu; else c.tracks.push(neu);
    }
  }
}
