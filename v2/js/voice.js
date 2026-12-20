// Sprachchat in der Nähe: jeder Spieler ruft jeden anderen direkt an (WebRTC über dieselbe PeerJS-Verbindung wie die Lobby).
// Je näher die Figuren beieinander stehen, desto lauter; ab VOX.weit Metern ist man nicht mehr zu hören. Die Richtung
// kommt als Links-Rechts-Verteilung dazu. Jede Stimme hat ihren eigenen Lautstärkeregler (Einstellungen → Stimmen).
const KEY = 'runenwaechter2.stimme';
// modus: 2 = sprechen und hören, 1 = nur hören (Mikrofon stumm), 0 = aus · laut = alle Stimmen · per = Lautstärke je Spielerplatz
export const VOX = { modus: 2, laut: 1, weit: 32, per: {} };
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of Object.keys(VOX)) if (typeof o[k] === typeof VOX[k]) VOX[k] = o[k]; } catch (e) { /* egal */ }
export const saveVoice = () => { try { localStorage.setItem(KEY, JSON.stringify(VOX)); } catch (e) { /* egal */ } applyMic(); };

let peer = null, mySlot = 0, stream = null, ctx = null, micOk = false, starting = null;
const calls = new Map();   // Spielerplatz -> { call, el, src, gain, pan }

function applyMic() { if (stream) for (const t of stream.getAudioTracks()) t.enabled = micOk && VOX.modus === 2; }
function silentStream() { const d = ctx.createMediaStreamDestination(); const o = ctx.createGain(); o.gain.value = 0; o.connect(d); return d.stream; }
function drop(slot) { const c = calls.get(slot); if (!c) return; calls.delete(slot); try { c.call.close(); } catch (e) { /* weg */ } try { c.gain?.disconnect(); c.src?.disconnect(); c.pan?.disconnect(); } catch (e) { /* weg */ } if (c.el) { c.el.srcObject = null; } }
function hook(slot, call) {
  if (slot == null || slot === mySlot) { try { call.close(); } catch (e) { /* egal */ } return; }
  drop(slot); const c = { call }; calls.set(slot, c);
  call.on('stream', (rs) => {
    if (calls.get(slot) !== c || c.src) return;
    // Chromium spielt einen WebRTC-Strom nur über Web Audio ab, wenn er zugleich an einem (stummen) Audio-Element hängt
    c.el = new Audio(); c.el.muted = true; c.el.srcObject = rs; c.el.play().catch(() => {});
    c.src = ctx.createMediaStreamSource(rs); c.gain = ctx.createGain(); c.gain.gain.value = 0;
    c.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (c.pan) c.src.connect(c.gain).connect(c.pan).connect(ctx.destination); else c.src.connect(c.gain).connect(ctx.destination);
  });
  call.on('close', () => { if (calls.get(slot) === c) drop(slot); });
  call.on('error', () => { if (calls.get(slot) === c) drop(slot); });
}

// Beim Erstellen oder Betreten einer Lobby (Knopfdruck): Mikrofon holen und auf Anrufe hören. Ohne Mikrofon hört man nur zu.
export function voiceStart(p) {
  peer = p; if (!peer) return Promise.resolve();
  try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); } catch (e) { return Promise.resolve(); }
  peer.on('call', (call) => { (starting || Promise.resolve()).then(() => { try { call.answer(stream); hook(call.metadata?.slot, call); } catch (e) { /* egal */ } }); });
  if (stream) return Promise.resolve();
  starting = (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); micOk = true; }
    catch (e) { stream = silentStream(); micOk = false; }
    applyMic();
  })();
  return starting;
}
// Liste aller Teilnehmer (Platz -> Peer-Kennung). Der höhere Platz ruft den niedrigeren an, so entsteht jede Verbindung genau einmal.
export function voiceSync(map, slot) {
  mySlot = slot; if (!peer) return;
  (starting || Promise.resolve()).then(() => {
    for (const s of [...calls.keys()]) if (!(s in map)) drop(s);
    for (const [k, id] of Object.entries(map)) { const s = +k; if (s === mySlot || calls.has(s) || mySlot < s || !stream) continue; try { hook(s, peer.call(id, stream, { metadata: { slot: mySlot } })); } catch (e) { /* egal */ } }
  });
}
export function voiceStop() { for (const s of [...calls.keys()]) drop(s); peer = null; }
export const voiceInfo = () => ({ mic: micOk, on: [...calls.entries()].filter(([, c]) => c.src).map(([s]) => s), gains: [...calls.entries()].map(([s, c]) => [s, c.gain ? Math.round(c.gain.gain.value * 100) / 100 : null]) });

// Jedes Bild: Lautstärke und Richtung je Stimme. me = { x, z, yaw } oder null (im Menü: alle normal laut),
// others = [{ slot, x, z, near }]  near = false: steht in einer anderen Welt (Schloss / Ebene) und ist nicht zu hören
export function voiceUpdate(me, others) {
  if (!ctx || !calls.size) return;
  for (const [slot, c] of calls) {
    if (!c.gain) continue;
    const o = others?.find(q => q.slot === slot); let g = 1, pan = 0;
    if (me && o) {
      if (!o.near) g = 0;
      else { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz), k = d < 3 ? 1 : Math.max(0, 1 - (d - 3) / (VOX.weit - 3)); g = k * k; if (d > 0.5) pan = Math.max(-1, Math.min(1, (dx * -Math.cos(me.yaw) + dz * Math.sin(me.yaw)) / d)) * 0.75; }
    }
    g *= VOX.modus ? VOX.laut * (VOX.per[slot] ?? 1) : 0;
    c.gain.gain.setTargetAtTime(g, ctx.currentTime, 0.1); if (c.pan) c.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.1);
  }
}
