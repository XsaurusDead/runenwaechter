// Sprachchat in der Nähe: jeder Spieler ruft jeden anderen direkt an (WebRTC über dieselbe PeerJS-Verbindung wie die Lobby).
// Je näher die Figuren beieinander stehen, desto lauter; ab VOX.weit Metern ist man nicht mehr zu hören. Die Richtung
// kommt als Links-Rechts-Verteilung dazu. Jede Stimme hat ihren eigenen Lautstärkeregler (Einstellungen → Stimmen).
const KEY = 'runenwaechter2.stimme';
// modus: 2 = sprechen und hören, 1 = nur hören (Mikrofon stumm), 0 = aus · laut = alle Stimmen · per = Lautstärke je Spielerplatz
export const VOX = { modus: 2, laut: 1, weit: 32, per: {}, mikro: '' };   // mikro = Kennung des gewählten Mikrofons ('' = Standard des Geräts)
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k of Object.keys(VOX)) if (typeof o[k] === typeof VOX[k]) VOX[k] = o[k]; } catch (e) { /* egal */ }
export const saveVoice = () => { try { localStorage.setItem(KEY, JSON.stringify(VOX)); } catch (e) { /* egal */ } applyMic(); };

let peer = null, mySlot = 0, stream = null, ctx = null, micOk = false, starting = null;
let devices = [], meter = null, meterBuf = null, meterSrc = null;   // Mikrofone des Geräts, Pegelmesser am eigenen Mikrofon
const calls = new Map();   // Spielerplatz -> { call, el, src, gain, pan }

function applyMic() { if (stream) for (const t of stream.getAudioTracks()) t.enabled = micOk && VOX.modus === 2; }
function silentStream() { const d = ctx.createMediaStreamDestination(); const o = ctx.createGain(); o.gain.value = 0; o.connect(d); return d.stream; }
function drop(slot) { const c = calls.get(slot); if (!c) return; calls.delete(slot); try { c.call.close(); } catch (e) { /* weg */ } try { c.gain?.disconnect(); c.src?.disconnect(); c.pan?.disconnect(); } catch (e) { /* weg */ } if (c.el) { c.el.srcObject = null; } }
function hook(slot, call) {
  if (slot == null || slot === mySlot) { try { call.close(); } catch (e) { /* egal */ } return; }
  drop(slot); const c = { call, id: call.peer }; calls.set(slot, c);
  call.on('stream', (rs) => {
    if (calls.get(slot) !== c || c.src) return;
    // Chromium spielt einen WebRTC-Strom nur über Web Audio ab, wenn er zugleich an einem (stummen) Audio-Element hängt
    c.el = new Audio(); c.el.muted = true; c.el.srcObject = rs; c.el.play().catch(() => {});
    c.src = ctx.createMediaStreamSource(rs); c.gain = ctx.createGain(); c.gain.gain.value = 0;
    c.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    c.mess = ctx.createAnalyser(); c.mess.fftSize = 256; c.puffer = new Uint8Array(256); c.src.connect(c.mess);   // für die Lippen der Figur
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
    try { stream = await openMic(VOX.mikro); micOk = true; }
    catch (e) { try { stream = await openMic(''); micOk = true; } catch (e2) { stream = silentStream(); micOk = false; } }
    applyMic(); watchLevel(); listMics();
  })();
  return starting;
}
const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const openMic = (id) => navigator.mediaDevices.getUserMedia({ audio: id ? { ...AUDIO, deviceId: { exact: id } } : AUDIO });
function watchLevel() { try { meterSrc?.disconnect(); if (!micOk) { meter = null; return; } meter = ctx.createAnalyser(); meter.fftSize = 256; meterBuf = new Uint8Array(meter.fftSize); meterSrc = ctx.createMediaStreamSource(stream); meterSrc.connect(meter); } catch (e) { meter = null; } }
// Mikrofone des Geräts (Namen gibt der Browser erst nach der Freigabe heraus)
export async function listMics() { try { devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, name: (d.label || `Mikrofon ${i + 1}`).replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '') })); } catch (e) { devices = []; } return devices; }
try { navigator.mediaDevices?.addEventListener?.('devicechange', () => { listMics(); }); } catch (e) { /* egal */ }
// Anderes Mikrofon wählen: neuer Strom, in allen laufenden Gesprächen wird nur die Tonspur getauscht
export async function setMic(id) {
  if (!ctx) { VOX.mikro = id; saveVoice(); return false; }
  let fresh; try { fresh = await openMic(id); } catch (e) { return false; }
  const old = stream, track = fresh.getAudioTracks()[0]; stream = fresh; micOk = true; VOX.mikro = id; saveVoice(); watchLevel();
  for (const c of calls.values()) { try { const snd = c.call.peerConnection?.getSenders().find(q => q.track?.kind === 'audio' || !q.track); await snd?.replaceTrack(track); } catch (e) { /* dieses Gespräch behält die alte Spur */ } }
  try { old?.getTracks().forEach(t => t.stop()); } catch (e) { /* egal */ }
  listMics(); return true;
}
function level() { if (!meter) return 0; meter.getByteTimeDomainData(meterBuf); let m = 0; for (const v of meterBuf) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 60); }

// Wie laut ein Mitspieler gerade spricht (0…1), unabhängig von der eingestellten Lautstärke; stumm geschaltet: 0
export function stimme(slot) { const c = calls.get(slot); if (!c?.mess || !VOX.modus) return 0; c.mess.getByteTimeDomainData(c.puffer); let m = 0; for (const v of c.puffer) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 46); }

// Liste aller Teilnehmer (Platz -> Peer-Kennung). Der höhere Platz ruft den niedrigeren an, so entsteht jede Verbindung genau einmal.
export function voiceSync(map, slot) {
  mySlot = slot; if (!peer) return;
  (starting || Promise.resolve()).then(() => {
    for (const [s, c] of [...calls]) if (map[s] !== c.id) drop(s);   // weg oder nach einem Abriss unter neuer Kennung wieder da
    for (const [k, id] of Object.entries(map)) { const s = +k; if (s === mySlot || calls.has(s) || mySlot < s || !stream) continue; try { hook(s, peer.call(id, stream, { metadata: { slot: mySlot } })); } catch (e) { /* egal */ } }
  });
}
export function voiceStop() { for (const s of [...calls.keys()]) drop(s); peer = null; }
export const voiceInfo = () => ({ mics: devices, mikro: stream?.getAudioTracks?.()[0]?.getSettings?.().deviceId || VOX.mikro, pegel: level(), ctx: ctx?.state || 'aus', mic: micOk, on: [...calls.entries()].filter(([, c]) => c.src).map(([s]) => s), gains: [...calls.entries()].map(([s, c]) => [s, c.gain ? Math.round(c.gain.gain.value * 100) / 100 : null]) });

// Jedes Bild: Lautstärke und Richtung je Stimme. me = { x, z, yaw } oder null (im Menü: alle normal laut),
// others = [{ slot, x, z, near }]  near = false: steht in einer anderen Welt (Schloss / Ebene) und ist nicht zu hören
export function voiceUpdate(me, others) {
  if (!ctx || !calls.size) return;
  if (ctx.state === 'suspended') ctx.resume?.();   // manche Browser halten den Ton an, bis wieder etwas gedrückt wurde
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
