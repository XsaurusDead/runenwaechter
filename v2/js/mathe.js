// Abstände werden je Bild tausendfach gerechnet. Math.hypot ist in den Browsern langsam und je nach Fassung in der letzten Stelle verschieden;
// die einfache Wurzel ist fast doppelt so schnell und überall gleich (die Karten entstehen bei jedem Mitspieler selbst aus dem Seed).
const nativ = Math.hypot;
Math.hypot = function (a, b, c) { const n = arguments.length; return n === 2 ? Math.sqrt(a * a + b * b) : n === 3 ? Math.sqrt(a * a + b * b + c * c) : nativ(...arguments); };
