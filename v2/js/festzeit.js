// Festschmuck im Schloss: vom 1. Dezember bis zum 6. Januar (Datum des Geräts), danach lädt das Spiel davon nichts mehr.
// Ganz abschalten: AN = false. Zum Ausprobieren ?fest=1 oder ?fest=0 an die Adresse hängen.
const AN = true, d = new Date(), m = d.getMonth() + 1, t = d.getDate(), wahl = new URLSearchParams(globalThis.location?.search || '').get('fest');
export const FEST = wahl !== null ? wahl !== '0' : AN && (m === 12 || m === 1 && t <= 6);
export const FESTTAG = m === 12 && t >= 24 && t <= 26 ? 'weihnacht' : m === 12 && t === 31 || m === 1 && t === 1 ? 'neujahr' : '';
export const HEUTE = () => { const q = new Date(); return `${q.getFullYear()}-${q.getMonth() + 1}-${q.getDate()}`; };
