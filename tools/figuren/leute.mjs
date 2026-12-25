// Eigenheiten der Magier und des Händlers. Prunk-Skins (Name_Farbe) erben die Rolle ihres Magiers. Gesten in leutegesten.mjs und gesten.mjs: [Geste, Dauer, Seite, Stärke]
const WER = {
  Aldren: [['bart', 3.4], ['stabschau', 2.6], ['gruss', 1.9], ['stuetzen', 3.8]],                                       // der alte Gelehrte
  Brann: [['aufstossen', 2.0], ['bart', 3.0], ['strecken2', 2.8], ['nacken', 1.9, 1], ['wurf', 2.6]],                    // der Schmied
  Corvin: [['umsehen', 2.6, 1], ['neigen', 1.6, 1], ['zeichnen', 3.4], ['staub', 2.2], ['kreisen', 3.4]],                 // der Rabe
  Kael: [['wurf', 2.6], ['einfall', 3.0], ['nacken', 1.8, -1], ['pusten', 3.4], ['gewicht', 2.2, 1]],                     // das Feuer
  Naia: [['kreisen', 3.6], ['haar', 2.1], ['schwingen', 2.8], ['pusten', 3.4], ['atem', 2.0]],                            // das Wasser
  Niva: [['pusten', 3.6], ['tanzen', 3.0], ['staub', 2.1], ['haar', 2.0], ['kreisen', 3.4]],                              // das Eis
  Orin: [['einkehr', 5.6], ['lauschen', 2.6], ['zeichnen', 3.4], ['verbeugung', 2.4]],                                     // der Elf
  Sylva: [['lauschen', 2.6], ['schwingen', 2.8], ['kreisen', 3.6], ['haar', 2.0], ['schau', 1.8, -1]],                    // der Wald
  Tiko: [['wurf', 2.6], ['tanzen', 3.0], ['ohren', 0.9, 1], ['lauschen', 2.4], ['gaehnen', 2.8], ['kichern', 1.7, 1, 0.6]], // der Fuchs
  Vesper: [['zeichnen', 3.4], ['gaehnen', 2.8], ['schwingen', 2.8], ['gruss', 1.9], ['kreisen', 3.4]],                    // die Nacht
  Haendler: [['bart', 3.2], ['gewicht', 2.2, 1], ['gruss', 1.9], ['umsehen', 2.6, -1], ['lachen', 2.0]],
};
const REDEN = { dauer: 6.4, tun: [['sprechen', 0.1, 6.2], ['betonen', 0.3, 2.3], ['schultern', 2.5, 1.4], ['mahnen', 3.7, 2.3]] }, REDEN2 = { dauer: 6.4, tun: [['sprechen', 0.1, 6.2], ['weisen', 0.2, 1.9], ['betonen', 1.7, 2.1], ['einfall', 3.5, 2.8]] };
// Schwebende Skins stehen nicht: Gesten, die Boden brauchen, werden ersetzt
const SCHWEBT = { aufstossen: ['stabschau', 2.6], stuetzen: ['einkehr', 5.0], gewicht: ['atem', 2.0] };
export function rolle(name, f) {
  const wer = name.split('_')[0], ruhe = WER[wer]; if (!ruhe) return null; const schwebt = (f.clips.Move?.D ?? 0) > 1.3, L = ruhe.map(g => schwebt && SCHWEBT[g[0]] ? SCHWEBT[g[0]] : [...g]); if (f.nr.Fl10 !== undefined) L.push(['fluegelbreit', 1.6]);
  // stand: dazu ein kurzer Stand ohne Gesten (Clip Ruhe) für Mitspieler und Spiegelbild, siehe mages.js
  return { stand: wer !== 'Haendler', ruhe: L, dauer: 16.8, kraft: 0.85, clip: { Move: 0.8, Attack: 0.8, Fallen: 0.7, Auftritt: 0.55, Pose: 0.5, Nicken: 1.3, Zeigen: 0.9, Lachen: 0.8, Muenzwurf: 0.6 }, dazu: { Winken: [['froh', 0.05, 2.5]], Jubel: [['froh', 0.05, 2.1, 1, 0.7]], ...(f.nr.Muenze !== undefined ? { Zeigen: [['froh', 0.05, 2.3, 1, 0.5]] } : {}) }, neu: { Reden: /^(Aldren|Orin|Corvin|Vesper|Haendler)$/.test(wer) ? REDEN2 : REDEN } };
}
