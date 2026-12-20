// Verzeichnis öffentlicher Lobbys – ohne eigenen Server. Eine feste PeerJS-Kennung dient als Treffpunkt: Der erste Host
// einer öffentlichen Lobby übernimmt sie und führt die Liste, alle weiteren Hosts melden sich dort alle 15 Sekunden.
// Geht der Listenführer, übernimmt der nächste Host die Kennung. Wer Lobbys sucht, fragt die Liste einmal ab.
import { peerOptions, PREFIX } from './net.js';
const DIR = PREFIX + 'verzeichnis', OPT = { reliable: true, serialization: 'json' };
const clean = (l) => ({ code: String(l?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), name: String(l?.name || 'Lobby').replace(/[<>]/g, '').slice(0, 28), n: Math.max(1, Math.min(4, l?.n | 0)), max: 4, wo: String(l?.wo || '').replace(/[<>]/g, '').slice(0, 28) });

export class LobbyDir {
  constructor() { this.peer = null; this.info = null; this.conn = null; this.keeper = null; this.list = new Map(); this.timer = 0; this.on = false; }
  // Host: eigene Lobby öffentlich machen. peer = Peer der Lobby, info() liefert { code, name, n, wo }
  publish(peer, info) {
    this.stop(); this.peer = peer; this.info = info; this.on = true;
    this.onErr = (e) => { if (this.on && e?.type === 'peer-unavailable' && String(e.message || '').includes(DIR)) this.claim(); };
    peer.on('error', this.onErr); this.link(); this.timer = setInterval(() => this.beat(), 15000);
  }
  link() {
    if (!this.on || this.keeper || !this.peer || this.peer.destroyed) return;
    let c; try { c = this.peer.connect(DIR, OPT); } catch (e) { return; }
    const lost = () => { if (this.conn === c) this.conn = null; if (this.on && !this.keeper) setTimeout(() => this.link(), 600 + Math.random() * 2400); };
    c.on('open', () => { this.conn = c; this.beat(); }); c.on('close', lost); c.on('error', lost);
  }
  // Niemand führt die Liste: selbst übernehmen (ist ein anderer schneller, melden wir uns bei ihm)
  claim() {
    if (!this.on || this.keeper || this.claiming) return; this.claiming = true;
    const k = new window.Peer(DIR, peerOptions());
    k.on('open', () => { this.claiming = false; if (!this.on) { k.destroy(); return; } this.keeper = k; });
    k.on('connection', (conn) => { conn.on('data', (m) => { if (m?.t === 'reg') this.list.set(conn.peer, { ...clean(m.l), ts: Date.now() }); else if (m?.t === 'unreg') this.list.delete(conn.peer); else if (m?.t === 'list') { try { conn.send({ t: 'lobbies', l: this.all() }); } catch (e) { /* weg */ } } }); conn.on('close', () => this.list.delete(conn.peer)); });
    k.on('error', () => { this.claiming = false; if (this.keeper === k) return; try { k.destroy(); } catch (e) { /* egal */ } if (this.on) setTimeout(() => this.link(), 800 + Math.random() * 2000); });
    k.on('disconnected', () => { try { k.reconnect(); } catch (e) { /* egal */ } });
  }
  all() { const now = Date.now(), out = this.on && this.info ? [clean(this.info())] : []; for (const [id, l] of this.list) { if (now - l.ts > 45000) this.list.delete(id); else out.push({ code: l.code, name: l.name, n: l.n, max: 4, wo: l.wo }); } return out.filter(l => l.code.length === 5).slice(0, 30); }
  beat() { if (this.on && this.conn?.open) { try { this.conn.send({ t: 'reg', l: clean(this.info()) }); } catch (e) { /* weg */ } } }
  stop() {
    if (!this.on && !this.keeper) return; this.on = false; clearInterval(this.timer);
    try { this.conn?.open && this.conn.send({ t: 'unreg' }); this.conn?.close(); } catch (e) { /* egal */ }
    try { this.peer?.off?.('error', this.onErr); } catch (e) { /* egal */ }
    try { this.keeper?.destroy(); } catch (e) { /* egal */ }
    this.conn = null; this.keeper = null; this.list.clear(); this.claiming = false;
  }
}

// Liste der öffentlichen Lobbys einmal abfragen (leer, wenn gerade niemand eine führt)
export function fetchLobbies(wait = 7000) {
  return new Promise((res) => {
    if (!window.Peer) { res([]); return; }
    const p = new window.Peer(undefined, peerOptions()); let done = false;
    const end = (l) => { if (done) return; done = true; clearTimeout(t); try { p.destroy(); } catch (e) { /* egal */ } res(l); };
    const t = setTimeout(() => end([]), wait);
    p.on('open', () => { const c = p.connect(DIR, OPT); c.on('open', () => c.send({ t: 'list' })); c.on('data', (m) => { if (m?.t === 'lobbies') end((Array.isArray(m.l) ? m.l : []).map(clean).filter(l => l.code.length === 5)); }); c.on('error', () => end([])); });
    p.on('error', () => end([]));
  });
}
