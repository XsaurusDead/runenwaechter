// Peer-to-Peer-Netzwerk über PeerJS (WebRTC). Kein eigener Server nötig:
// Der kostenlose PeerJS-Vermittlungsserver bringt die Spieler nur zusammen,
// danach laufen die Daten direkt zwischen den Geräten.
export const MAX_PLAYERS = 4;
export const PROTOCOL = 2;
export const PREFIX = 'runenwaechter3-';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function peerOptions() {
  const opts = { debug: 1, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }] } };
  // Zum Testen mit eigenem Server: ?peer=localhost:9000
  const custom = new URLSearchParams(location.search).get('peer');
  if (custom) { const [host, port] = custom.split(':'); Object.assign(opts, { host, port: +port || 9000, path: '/', secure: location.protocol === 'https:' && host !== 'localhost' }); }
  return opts;
}

export function makeCode() { let c = ''; for (let i = 0; i < 5; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]; return c; }

function waitOpen(peer) {
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('Zeitüberschreitung beim Verbinden mit dem Vermittlungsserver')), 15000);
    peer.on('open', id => { clearTimeout(t); res(id); });
    peer.on('error', err => { clearTimeout(t); rej(err); });
  });
}

export class Net {
  constructor() {
    this.role = 'offline'; // offline | host | client
    this.peer = null; this.conns = new Map(); this.hostConn = null;
    this.handlers = {}; this.code = null; this.tok = null;   // tok: laufender Aufbau; close() macht ihn ungültig
  }
  on(type, fn) { this.handlers[type] = fn; }
  fire(type, ...a) { this.handlers[type]?.(...a); }

  async host() {
    if (!window.Peer) throw new Error('Netzwerkbibliothek nicht geladen'); this.tok = null;
    for (let tries = 0; tries < 4; tries++) {
      this.code = makeCode();
      const peer = new window.Peer(PREFIX + this.code, peerOptions());
      try { await waitOpen(peer); this.peer = peer; break; }
      catch (e) { peer.destroy(); if (e?.type !== 'unavailable-id' || tries === 3) throw e; }
    }
    this.role = 'host';
    this.peer.on('connection', conn => {
      conn.on('open', () => { this.conns.set(conn.peer, conn); this.fire('connect', conn.peer, conn.metadata); });
      conn.on('data', msg => this.fire('message', conn.peer, msg));
      conn.on('close', () => { this.conns.delete(conn.peer); this.fire('disconnect', conn.peer); });
      conn.on('error', () => { this.conns.delete(conn.peer); this.fire('disconnect', conn.peer); });
    });
    this.keepSignal(this.peer);
    return this.code;
  }

  // Verbindung zum Vermittlungsserver halten (für neue Mitspieler und Sprachanrufe): bei einem Abriss mit wachsendem Abstand neu versuchen
  keepSignal(peer) {
    let wait = 1000, t = 0; peer.on('open', () => { wait = 1000; });
    peer.on('disconnected', () => { if (t || peer.destroyed) return; t = setTimeout(() => { t = 0; if (peer.destroyed || !peer.disconnected) return; try { peer.reconnect(); } catch (e) { /* egal */ } }, wait); wait = Math.min(20000, wait * 1.8); });
  }

  // cid: Kennung dieses Geräts, daran erkennt der Host einen Mitspieler wieder, dessen Verbindung abgerissen war
  async join(code, cid) {
    if (!window.Peer) throw new Error('Netzwerkbibliothek nicht geladen');
    const tok = this.tok = {}, weg = (peer) => { if (this.tok === tok) return; try { peer.destroy(); } catch (e) { /* egal */ } throw new Error('Abgebrochen'); };
    this.code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const peer = new window.Peer(undefined, peerOptions());
    try { await waitOpen(peer); } catch (e) { peer.destroy(); throw e; }
    weg(peer); this.peer = peer; this.role = 'client'; this.keepSignal(peer);
    return new Promise((res, rej) => {
      const conn = peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json', metadata: { cid } });
      const lost = () => { if (this.hostConn === conn) this.fire('hostlost'); };
      const t = setTimeout(() => rej(new Error('Lobby nicht gefunden. Stimmt der Code?')), 12000);
      peer.on('error', err => { clearTimeout(t); rej(err?.type === 'peer-unavailable' ? new Error('Lobby nicht gefunden. Stimmt der Code?') : err); });
      conn.on('open', () => { clearTimeout(t); this.hostConn = conn; res(); });
      conn.on('data', msg => { if (this.hostConn === conn) this.fire('message', 'host', msg); });
      conn.on('close', lost); conn.on('error', lost);
    });
  }

  // Laufende Stände (Haltung, Schnappschuss) überholen sich selbst: Staut sich die Leitung, wird einer ausgelassen, statt immer weiter hinterherzuhinken
  stau(c) { return (c?.dataChannel?.bufferedAmount || 0) > 48000; }
  sendLive(msg) { if (!this.stau(this.hostConn)) this.send(msg); }
  sendLiveTo(peerId, msg) { if (!this.stau(this.conns.get(peerId))) this.sendTo(peerId, msg); }
  // Client -> Host
  send(msg) { try { this.hostConn?.open && this.hostConn.send(msg); } catch (e) { /* Verbindung weg */ } }
  // Host -> einzelner Client (über Peer-ID)
  sendTo(peerId, msg) { const c = this.conns.get(peerId); try { c?.open && c.send(msg); } catch (e) { /* weg */ } }
  broadcast(msg, except) { for (const [id, c] of this.conns) if (id !== except) { try { c.open && c.send(msg); } catch (e) { /* weg */ } } }
  kick(peerId) { const c = this.conns.get(peerId); try { c?.close(); } catch (e) { /* egal */ } this.conns.delete(peerId); }

  // grace: so viele Millisekunden bleiben die Leitungen noch offen, damit ein Abschied ankommt
  close(grace = 0) {
    this.tok = null; const all = [this.hostConn, ...this.conns.values()].filter(Boolean), peer = this.peer;
    this.conns = new Map(); this.hostConn = null; this.peer = null; this.role = 'offline'; this.code = null;
    const zu = () => { for (const c of all) { try { c.close(); } catch (e) { /* egal */ } } try { peer?.destroy(); } catch (e) { /* egal */ } };
    if (grace) setTimeout(zu, grace); else zu();
  }
}
