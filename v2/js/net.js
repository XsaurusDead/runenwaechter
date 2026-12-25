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
      catch (e) { peer.destroy(); if (tries === 3 || e?.type !== 'unavailable-id' && tries > 0) throw e; if (e?.type !== 'unavailable-id') await new Promise(r => setTimeout(r, 1200)); }   // Code vergeben: anderer Code; Vermittlungsserver nicht erreicht: einmal neu
    }
    this.role = 'host';
    this.peer.on('connection', conn => {
      // Ein Mitspieler kann mehrere Anläufe brauchen (join): Es zählt immer nur seine neueste Leitung
      const gilt = () => this.conns.get(conn.peer) === conn, weg = () => { if (gilt()) { this.conns.delete(conn.peer); this.fire('disconnect', conn.peer); } };
      conn.on('open', () => { const alt = this.conns.get(conn.peer); if (alt) { this.conns.delete(conn.peer); this.fire('disconnect', conn.peer); try { alt.close(); } catch (e) { /* egal */ } } this.conns.set(conn.peer, conn); this.fire('connect', conn.peer, conn.metadata); });
      conn.on('data', msg => { if (gilt()) this.fire('message', conn.peer, msg); });
      conn.on('close', weg); conn.on('error', weg);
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
    let peer; for (let n = 0; ; n++) { peer = new window.Peer(undefined, peerOptions()); try { await waitOpen(peer); break; } catch (e) { peer.destroy(); if (n) throw e; await new Promise(r => setTimeout(r, 1200)); weg(peer); } }
    weg(peer); this.peer = peer; this.role = 'client'; this.keepSignal(peer);
    // Bis zu drei Anläufe: Der erste Verbindungsaufbau scheitert im WLAN manchmal, und der Host kann sich gerade neu beim Vermittlungsserver anmelden
    for (let n = 0; ; n++) {
      if (n) this.fire('anlauf', n + 1);
      try { await this.verbinde(peer, cid, 7000 + n * 2000); return; }
      catch (e) { weg(peer); if (n === 2 || peer.destroyed || n === 1 && e.fehlt) throw e; await new Promise(r => setTimeout(r, e.fehlt ? 1800 : 400)); weg(peer); }
    }
  }
  // Ein Anlauf vom Gast zum Host; e.fehlt: Der Vermittlungsserver kennt keine Lobby mit diesem Code
  verbinde(peer, cid, frist) {
    return new Promise((res, rej) => {
      const conn = peer.connect(PREFIX + this.code, { reliable: true, serialization: 'json', metadata: { cid } });
      if (!conn) { rej(new Error('Keine Verbindung zum Vermittlungsserver')); return; }
      let offen = false; const lost = () => { if (this.hostConn === conn) this.fire('hostlost'); };
      const ende = (e) => { clearTimeout(t); peer.off('error', fehler); if (e) { try { conn.close(); } catch (x) { /* egal */ } rej(e); } else res(); };
      const nichts = (fehlt) => Object.assign(new Error('Lobby nicht gefunden. Stimmt der Code?'), { fehlt }), t = setTimeout(() => ende(nichts(false)), frist);
      const fehler = (e) => ende(e?.type === 'peer-unavailable' ? nichts(true) : e instanceof Error ? e : new Error(String(e?.type || e))); peer.on('error', fehler);
      conn.on('open', () => { if (offen) return; offen = true; this.hostConn = conn; ende(); });
      conn.on('data', msg => { if (this.hostConn === conn) this.fire('message', 'host', msg); });
      conn.on('close', () => { if (offen) lost(); }); conn.on('error', (e) => { if (offen) lost(); else ende(e instanceof Error ? e : new Error(String(e?.type || e))); });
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
