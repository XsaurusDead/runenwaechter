# Klangerzeugung für die Musik von Runenwächter 2: Instrumente, Hall, Mischung, Lautheit.
# Reines numpy, keine Samples: alle Klänge entstehen hier per Synthese. Die Stücke stehen in compose.py.
import numpy as np, wave, math

SR = 44100
TAU = 2 * np.pi

# ---------------------------------------------------------------- Noten und Akkorde
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def n2m(s):
    """'D4', 'F#3', 'Bb2' -> MIDI-Nummer"""
    p = NOTE[s[0]]; i = 1
    while i < len(s) and s[i] in '#b': p += 1 if s[i] == '#' else -1; i += 1
    return 12 * (int(s[i:]) + 1) + p
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

def mel(s, bpb=None):
    """'D4:1 A4:1.5 r:1 | ...' -> [(schlag, dauer, midi)]. Mit bpb wird jeder Takt auf seine Länge geprüft."""
    out, t = [], 0.0
    for bi, bar in enumerate(s.split('|')):
        t0 = t
        for tok in bar.split():
            name, d = tok.split(':'); d = float(d)
            if name != 'r': out.append((t, d, n2m(name)))
            t += d
        if bpb and bar.strip() and abs((t - t0) - bpb) > 1e-6: raise ValueError(f'Takt {bi + 1} hat {t - t0} statt {bpb} Schläge: {bar}')
    return out

QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'sus4': [0, 5, 7], '7sus4': [0, 5, 7, 10],
        'dim': [0, 3, 6], '5': [0, 7], 'add9': [0, 4, 7, 14], 'm9': [0, 3, 7, 10, 14], 'sus2': [0, 2, 7], 'm6': [0, 3, 7, 9]}
class Chord:
    def __init__(self, sym):
        self.sym = sym; body, _, bass = sym.partition('/')
        i = 1
        while i < len(body) and body[i] in '#b': i += 1
        self.root = n2m(body[:i] + '0') % 12; self.iv = QUAL[body[i:]]; self.bass = (n2m(bass + '0') % 12) if bass else self.root
        self.pcs = [(self.root + x) % 12 for x in self.iv]
    def near(self, center, n=3, lo=None, hi=None):
        """n Akkordtöne möglichst nah an center (enge Lage)"""
        c = sorted(((abs(m - center), m) for m in range(int(center) - 12, int(center) + 13) if m % 12 in self.pcs and (lo is None or m >= lo) and (hi is None or m <= hi)))
        return sorted(m for _, m in c[:n])
    def ladder(self, low):
        """aufsteigende Akkordtöne ab dem Basston in der Nähe von low"""
        b = low + ((self.bass - low) % 12); out = [b]; m = b + 1
        while len(out) < 12:
            if m % 12 in self.pcs: out.append(m)
            m += 1
        return out
def chords(s):
    """'Dm:4 C:2 Dm:2' -> [(schlag, dauer, Chord)]"""
    out, t = [], 0.0
    for tok in s.replace('|', ' ').split():
        sym, d = tok.rsplit(':', 1); d = float(d); out.append((t, d, Chord(sym))); t += d
    return out

# ---------------------------------------------------------------- Bausteine
def lp(f, fc, order=2): return 1.0 / np.sqrt(1.0 + (f / fc) ** (2 * order))
def hp(f, fc, order=2): return 1.0 / np.sqrt(1.0 + (fc / np.maximum(f, 1e-6)) ** (2 * order))
def fftfilt(x, fn):
    n = x.shape[-1]; X = np.fft.rfft(x, axis=-1); f = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(X * fn(f), n, axis=-1)
def env_adsr(n, a, d, s, r, gate):
    """gate = Sekunden bis zum Loslassen; n = Gesamtlänge in Samples"""
    t = np.arange(n) / SR; e = np.where(t < a, t / max(a, 1e-5), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-5)))
    rel = t > gate; lvl = np.interp(gate, t, e) if gate < t[-1] else e[-1]
    e = np.where(rel, lvl * np.exp(-(t - gate) / max(r / 4, 1e-5)), e)
    k = int(0.004 * SR); e[-k:] *= np.linspace(1, 0, k)   # sicheres Ende ohne Knack
    return e
T = 2048
_tables = {}
def table(amps, phases=None):
    """eine Periode aus Teiltonstärken (bandbegrenzt)"""
    K = min(len(amps), T // 2 - 1); spec = np.zeros(T // 2 + 1, complex)
    ph = np.zeros(K) if phases is None else phases[:K]
    spec[1:K + 1] = amps[:K] * np.exp(1j * (ph - np.pi / 2)) * T / 2
    return np.fft.irfft(spec, T)
def wt(tab, freq, n, phase0=0.0):
    """Wellentabelle abspielen; freq = Zahl oder Verlauf (Vibrato)"""
    ph = (phase0 + (np.cumsum(np.broadcast_to(freq, (n,))) / SR)) % 1.0
    x = ph * T; i = x.astype(np.int64); fr = x - i
    return tab[i] * (1 - fr) + tab[(i + 1) % T] * fr
def saw_table(f, cutoff, tilt=1.0, rng=None):
    K = max(1, int(min(cutoff * 1.6, 17000) / f)); k = np.arange(1, K + 1)
    a = (1.0 / k ** tilt) * lp(k * f, cutoff, 2)
    return table(a, None if rng is None else rng.uniform(0, TAU, K))
def pan2(x, pan):
    """mono -> stereo, gleiche Leistung; pan -1..1"""
    a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)])

class Kit:
    """Instrumente. Jede Methode liefert ein Signal (mono oder stereo), Lautstärke über vel."""
    def __init__(self, seed=1):
        self.rng = np.random.default_rng(seed); self.cache = {}
    def noise(self, n): return self.rng.standard_normal(n)

    # ---- gezupfte Saite (Harfe, Laute, Zupfbass): Teiltöne mit eigenem Ausklang
    def pluck(self, m, vel=1.0, bright=1.0, decay=1.0, dur=None, pos=0.23):
        key = ('pl', round(m, 2), bright, decay, pos)
        if key not in self.cache:
            f = hz(m); n = int(min(4.5, (1.0 + 2.6 * decay) * (220 / f) ** 0.25) * SR); t = np.arange(n) / SR
            K = max(2, min(22, int(9000 * bright / f))); x = np.zeros(n)
            for k in range(1, K + 1):
                fk = k * f * math.sqrt(1 + 0.00016 * k * k); a = abs(math.sin(math.pi * k * pos)) / k ** (1.1 - 0.25 * bright)
                x += a * np.sin(TAU * fk * t + self.rng.uniform(0, TAU)) * np.exp(-t / (decay * 1.7 / (1 + 0.0011 * fk)))
            click = fftfilt(self.noise(int(0.012 * SR)), lambda fr: lp(fr, 3500) * hp(fr, 400)) * np.linspace(1, 0, int(0.012 * SR)) ** 2
            x[:len(click)] += click * 0.25 * bright; x[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
            x[-200:] *= np.linspace(1, 0, 200); self.cache[key] = x / np.max(np.abs(x))
        x = self.cache[key] * vel
        if dur is not None:
            n = min(len(x), int((dur + 0.12) * SR)); x = x[:n].copy(); k = min(n, int(0.12 * SR)); x[-k:] *= np.linspace(1, 0, k) ** 2
        return x
    # ---- Stabspiele und Glocken: unharmonische Teiltöne
    def _bars(self, key, m, ratios, amps, taus, click=0.0, length=None):
        k2 = (key, round(m, 2))
        if k2 not in self.cache:
            f = hz(m); n = int((length or max(taus) * 5) * SR); t = np.arange(n) / SR; x = np.zeros(n)
            for r, a, tau in zip(ratios, amps, taus):
                if r * f < 16000: x += a * np.sin(TAU * r * f * t + self.rng.uniform(0, TAU)) * np.exp(-t / (tau * (440 / f) ** 0.3))
            if click:
                c = fftfilt(self.noise(int(0.006 * SR)), lambda fr: hp(fr, 1500)) * np.linspace(1, 0, int(0.006 * SR)); x[:len(c)] += c * click
            x[:int(0.001 * SR)] *= np.linspace(0, 1, int(0.001 * SR)); x[-300:] *= np.linspace(1, 0, 300); self.cache[k2] = x / np.max(np.abs(x))
        return self.cache[k2]
    def celesta(self, m, vel=1.0): return vel * self._bars('cel', m, [1, 2, 3, 4.1, 5.3], [1, 0.42, 0.16, 0.08, 0.04], [1.1, 0.7, 0.4, 0.22, 0.12], click=0.08)
    def glock(self, m, vel=1.0): return vel * self._bars('glo', m, [1, 2.76, 5.4, 8.93], [1, 0.38, 0.14, 0.05], [1.7, 0.9, 0.45, 0.2], click=0.1)
    def xylo(self, m, vel=1.0): return vel * self._bars('xyl', m, [1, 3.0, 6.1, 9.2], [1, 0.3, 0.1, 0.04], [0.16, 0.06, 0.03, 0.015], click=0.45, length=0.7)
    def marimba(self, m, vel=1.0): return vel * self._bars('mar', m, [1, 4.0, 9.8], [1, 0.22, 0.05], [0.45, 0.12, 0.04], click=0.15, length=1.6)
    def tubular(self, m, vel=1.0): return vel * self._bars('tub', m, [0.5, 1, 1.19, 1.5, 2.0, 2.52, 3.0, 4.1], [0.25, 1, 0.5, 0.35, 0.6, 0.3, 0.25, 0.1], [3.5, 3.0, 2.4, 2.0, 1.6, 1.2, 0.9, 0.5], click=0.05, length=6.0)
    def anvil(self, vel=1.0, m=84.0): return vel * self._bars('anv', m, [1, 1.47, 2.09, 2.56, 3.52, 4.31, 5.6], [1, 0.8, 0.7, 0.5, 0.4, 0.25, 0.15], [0.5, 0.35, 0.3, 0.22, 0.15, 0.1, 0.06], click=0.6, length=1.6)
    def gong(self, vel=1.0):
        if 'gong' not in self.cache:
            n = int(6.0 * SR); t = np.arange(n) / SR; x = np.zeros(n)
            for _ in range(46):
                f = self.rng.uniform(70, 900); x += self.rng.uniform(0.3, 1) / (f / 90) ** 0.6 * np.sin(TAU * f * t + self.rng.uniform(0, TAU)) * np.exp(-t / self.rng.uniform(1.2, 3.2)) * (1 - np.exp(-t / self.rng.uniform(0.02, 0.35)))
            x[-2000:] *= np.linspace(1, 0, 2000); self.cache['gong'] = x / np.max(np.abs(x))
        return vel * self.cache['gong']
    def drip(self, vel=1.0, f=1500.0):
        n = int(0.16 * SR); t = np.arange(n) / SR; fr = f * (0.6 + 0.6 * np.minimum(1, t / 0.035))
        return vel * np.sin(TAU * np.cumsum(fr) / SR) * np.exp(-t / 0.035) * np.minimum(1, t / 0.002)

    # ---- Bläser
    def flute(self, m, dur, vel=1.0, vib=1.0, breath=1.0, bright=1.0):
        f = hz(m); n = int((dur + 0.16) * SR); t = np.arange(n) / SR
        v = 1 + 0.0055 * vib * np.clip((t - 0.18) / 0.3, 0, 1) * np.sin(TAU * 5.1 * t + self.rng.uniform(0, TAU))
        ph = TAU * np.cumsum(f * v) / SR
        x = np.sin(ph) + 0.30 * bright * np.sin(2 * ph + 0.6) + 0.10 * bright * np.sin(3 * ph + 1.1) + 0.035 * bright * np.sin(4 * ph)
        nz = fftfilt(self.noise(n), lambda fr: lp(fr, 3.2 * f, 1) * hp(fr, 0.8 * f, 1))
        chiff = np.exp(-t / 0.03)
        x = x * (1 + 0.04 * (v - 1) / 0.0055) + nz * (0.045 * breath + 0.22 * breath * chiff)
        return vel * x * env_adsr(n, 0.045, 0.25, 0.86, 0.32, dur) * 0.6
    def reed(self, m, dur, vel=1.0):
        """weiche Klarinette: ungerade Teiltöne"""
        f = hz(m); n = int((dur + 0.18) * SR); t = np.arange(n) / SR
        key = ('reed', round(m, 2))
        if key not in self.cache:
            K = max(1, int(5000 / f)); k = np.arange(1, K + 1); a = np.where(k % 2 == 1, 1.0 / k, 0.08 / k) * lp(k * f, 2200, 1); self.cache[key] = table(a)
        v = 1 + 0.004 * np.clip((t - 0.25) / 0.4, 0, 1) * np.sin(TAU * 4.8 * t + self.rng.uniform(0, TAU))
        x = wt(self.cache[key], f * v, n) + fftfilt(self.noise(n), lambda fr: lp(fr, 2500, 1) * hp(fr, 500, 1)) * 0.01
        return vel * x * env_adsr(n, 0.06, 0.3, 0.85, 0.35, dur) * 0.5
    def brass(self, m, dur, vel=1.0, bright=1.0, attack=0.06):
        """Horn/Posaune/Trompete: wird mit der Lautstärke heller. stereo"""
        f = hz(m); n = int((dur + 0.25) * SR); t = np.arange(n) / SR
        key = ('br', round(m, 2), bright)
        if key not in self.cache:
            self.cache[key] = (saw_table(f, 700 * bright, 1.0), saw_table(f, 3400 * bright, 0.85))
        dark, lite = self.cache[key]
        e = env_adsr(n, attack, 0.35, 0.8, 0.5, dur); out = np.zeros((2, n))
        for i, (det, pn) in enumerate(((-4, -0.35), (5, 0.35))):
            v = 2 ** (det / 1200) * (1 + 0.003 * np.clip((t - 0.3) / 0.4, 0, 1) * np.sin(TAU * 5 * t + self.rng.uniform(0, TAU)))
            p0 = self.rng.uniform(); mix = np.clip(e * vel, 0, 1) ** 1.6
            x = wt(dark, f * v, n, p0) * (1 - mix) + wt(lite, f * v, n, p0) * mix
            out += pan2(x * e, pn)
        return vel * out * 0.42
    # ---- Streicher
    def strings(self, m, dur, vel=1.0, attack=0.35, release=0.6, bright=1.0):
        """Streichergruppe als Fläche (vier leicht verstimmte Stimmen). stereo"""
        f = hz(m); n = int((dur + release * 1.2) * SR); t = np.arange(n) / SR
        key = ('st', round(m, 2), bright)
        if key not in self.cache: self.cache[key] = [saw_table(f, 4800 * bright, 1.05, self.rng) for _ in range(2)]
        e = env_adsr(n, attack, 1.5, 0.9, release, dur); out = np.zeros((2, n))
        for i, det in enumerate((-9, -3, 4, 10)):
            v = 2 ** (det / 1200) * (1 + 0.0035 * np.sin(TAU * self.rng.uniform(4.6, 5.8) * t + self.rng.uniform(0, TAU)))
            out += pan2(wt(self.cache[key][i % 2], f * v, n, self.rng.uniform()), (-0.7, 0.5, -0.3, 0.8)[i])
        return vel * out * e * 0.22
    def spicc(self, m, vel=1.0, length=0.13, bright=1.0):
        """kurzer, abgesetzter Streicherton (Ostinato). stereo, aus dem Zwischenspeicher"""
        key = ('sp', round(m, 2), length, bright)
        if key not in self.cache:
            f = hz(m); n = int((length + 0.22) * SR); t = np.arange(n) / SR; tab = saw_table(f, 3000 * bright, 1.05, self.rng); out = np.zeros((2, n))
            for i, det in enumerate((-7, 6, -2)):
                out += pan2(wt(tab, f * 2 ** (det / 1200), n, self.rng.uniform()), (-0.6, 0.6, 0.0)[i])
            e = np.minimum(1, t / 0.012) * np.exp(-np.maximum(0, t - length * 0.5) / 0.07)
            bite = fftfilt(self.noise(n), lambda fr: lp(fr, 3000) * hp(fr, 600)) * np.exp(-t / 0.015) * 0.5
            out = (out + bite) * e; out[:, -200:] *= np.linspace(1, 0, 200); self.cache[key] = out / np.max(np.abs(out))
        return vel * self.cache[key] * 0.5
    def solo(self, m, dur, vel=1.0, bright=1.0, attack=0.05, vib=1.0):
        """Solo-Streicher (Geige/Cello je nach Lage). mono"""
        f = hz(m); n = int((dur + 0.2) * SR); t = np.arange(n) / SR
        key = ('so', round(m, 2), bright)
        if key not in self.cache: self.cache[key] = saw_table(f, 3800 * bright, 1.0)
        v = 1 + 0.007 * vib * np.clip((t - 0.12) / 0.25, 0, 1) * np.sin(TAU * 5.6 * t + self.rng.uniform(0, TAU))
        x = wt(self.cache[key], f * v, n) + fftfilt(self.noise(n), lambda fr: lp(fr, 5000, 1) * hp(fr, 1500, 1)) * 0.02
        body = fftfilt(x, lambda fr: 1 + 0.9 * np.exp(-((fr - 500) / 220) ** 2) + 0.6 * np.exp(-((fr - 1100) / 350) ** 2) + 0.4 * np.exp(-((fr - 2700) / 600) ** 2))
        return vel * body * env_adsr(n, attack, 0.4, 0.85, 0.4, dur) * 0.4
    # ---- Chor: Teiltöne nach Vokalformanten gewichtet. stereo
    def choir(self, m, dur, vel=1.0, vowel='ah', attack=0.5, release=0.9):
        f = hz(m); n = int((dur + release * 1.2) * SR); t = np.arange(n) / SR
        key = ('ch', round(m, 2), vowel)
        if key not in self.cache:
            F = {'ah': [(660, 230, 1.0), (1100, 260, 0.45), (2700, 380, 0.18), (3400, 400, 0.08)], 'oh': [(450, 190, 1.0), (820, 230, 0.45), (2600, 350, 0.12)], 'oo': [(330, 160, 1.0), (760, 200, 0.28), (2400, 350, 0.07)]}[vowel]
            K = max(1, int(6500 / f)); k = np.arange(1, K + 1); a = np.zeros(K)
            for fc, bw, g in F: a += g * np.exp(-((k * f - fc) / bw) ** 2 / 2)
            a = (a + 0.10) / k ** 0.6; self.cache[key] = [table(a, self.rng.uniform(0, TAU, K)) for _ in range(2)]
        e = env_adsr(n, attack, 2.0, 0.9, release, dur); out = np.zeros((2, n))
        for i, det in enumerate((-12, -5, 3, 9, 14)):
            v = 2 ** (det / 1200) * (1 + 0.006 * np.sin(TAU * self.rng.uniform(4.5, 6.0) * t + self.rng.uniform(0, TAU)))
            out += pan2(wt(self.cache[key][i % 2], f * v, n, self.rng.uniform()), (-0.8, 0.6, -0.2, 0.9, -0.5)[i])
        air = fftfilt(self.noise(n), lambda fr: lp(fr, 6000, 1) * hp(fr, 1500, 1)) * 0.02
        return vel * (out + air) * e * 0.2
    def drone(self, m, dur, vel=1.0):
        f = hz(m); n = int((dur + 2.0) * SR); t = np.arange(n) / SR; tab = saw_table(f, 260, 1.0, self.rng); out = np.zeros((2, n))
        for det, pn in ((-6, -0.6), (5, 0.6), (0, 0.0)):
            out += pan2(wt(tab, f * 2 ** (det / 1200), n, self.rng.uniform()), pn)
        out += np.sin(TAU * f / 2 * t)[None, :] * 0.5
        lfo = 0.8 + 0.2 * np.sin(TAU * 0.07 * t + self.rng.uniform(0, TAU))
        return vel * out * env_adsr(n, 1.5, 3.0, 0.9, 2.0, dur) * lfo * 0.3

    # ---- Schlagwerk
    def taiko(self, vel=1.0, f0=62.0, tau=0.3):
        key = ('tk', f0, tau)
        if key not in self.cache:
            n = int((tau * 5 + 0.2) * SR); t = np.arange(n) / SR; pitch = f0 * (1 + 0.7 * np.exp(-t / 0.025)); ph = TAU * np.cumsum(pitch) / SR
            x = np.sin(ph) * np.exp(-t / tau) + 0.45 * np.sin(1.52 * ph) * np.exp(-t / (tau * 0.4)) + 0.2 * np.sin(2.3 * ph) * np.exp(-t / (tau * 0.25))
            x += fftfilt(self.noise(n), lambda fr: lp(fr, 900) * hp(fr, 90)) * np.exp(-t / 0.07) * 0.5 + fftfilt(self.noise(n), lambda fr: lp(fr, 4000) * hp(fr, 800)) * np.exp(-t / 0.008) * 0.5
            x[:40] *= np.linspace(0, 1, 40); x[-300:] *= np.linspace(1, 0, 300); self.cache[key] = x / np.max(np.abs(x))
        return vel * self.cache[key]
    def timp(self, m, vel=1.0):
        key = ('timpf', round(m, 2))
        if key not in self.cache:
            x = self._bars('timp', m, [1, 1.5, 1.99, 2.44, 2.9], [1, 0.6, 0.35, 0.2, 0.1], [0.55, 0.4, 0.28, 0.2, 0.12], length=2.4).copy()
            n = len(x); t = np.arange(n) / SR
            x += fftfilt(self.noise(n), lambda fr: lp(fr, 700) * hp(fr, 60)) * np.exp(-t / 0.03) * 0.5
            x[:30] *= np.linspace(0, 1, 30); self.cache[key] = x / np.max(np.abs(x))
        return vel * self.cache[key]
    def roll(self, m, dur, v0=0.2, v1=1.0, rate=17.0):
        """Paukenwirbel mit An- oder Abschwellen. mono"""
        n = int((dur + 1.5) * SR); x = np.zeros(n); hit = self.timp(m, 1.0); k = int(dur * rate)
        for i in range(k):
            s = int((i / rate + self.rng.uniform(-0.004, 0.004)) * SR); s = max(0, s); a = (v0 + (v1 - v0) * i / max(1, k - 1)) * self.rng.uniform(0.85, 1.0)
            e = min(n, s + len(hit)); x[s:e] += hit[:e - s] * a
        return x * 0.5
    def frame(self, vel=1.0, tip=False):
        """Rahmentrommel (Bodhrán): tiefer Schlag oder heller Tipp"""
        key = ('fr', tip)
        if key not in self.cache:
            n = int(0.5 * SR); t = np.arange(n) / SR; f0 = 190.0 if tip else 96.0
            x = np.sin(TAU * np.cumsum(f0 * (1 + 0.5 * np.exp(-t / 0.02))) / SR) * np.exp(-t / (0.05 if tip else 0.13))
            x += fftfilt(self.noise(n), lambda fr: lp(fr, 2500 if tip else 1200) * hp(fr, 200)) * np.exp(-t / 0.02) * (0.6 if tip else 0.35)
            x[:30] *= np.linspace(0, 1, 30); x[-200:] *= np.linspace(1, 0, 200); self.cache[key] = x / np.max(np.abs(x))
        return vel * self.cache[key]
    def shaker(self, vel=1.0, length=0.05):
        n = int((length + 0.08) * SR); t = np.arange(n) / SR
        return vel * fftfilt(self.noise(n), lambda fr: hp(fr, 5500, 2) * lp(fr, 12000, 2)) * np.minimum(1, t / 0.006) * np.exp(-t / length) * 0.5
    def tamb(self, vel=1.0):
        n = int(0.35 * SR); t = np.arange(n) / SR; x = fftfilt(self.noise(n), lambda fr: hp(fr, 4500, 2)) * np.exp(-t / 0.05) * 0.6
        for _ in range(7): x += 0.12 * np.sin(TAU * self.rng.uniform(4500, 9500) * t) * np.exp(-t / self.rng.uniform(0.05, 0.16))
        return vel * x * np.minimum(1, t / 0.003) * 0.5
    def snare(self, vel=1.0):
        n = int(0.3 * SR); t = np.arange(n) / SR
        x = fftfilt(self.noise(n), lambda fr: hp(fr, 900, 1) * lp(fr, 7000, 1)) * np.exp(-t / 0.085) + 0.5 * np.sin(TAU * 175 * t) * np.exp(-t / 0.05)
        return vel * x * np.minimum(1, t / 0.002) * 0.5
    def wood(self, vel=1.0, f=620.0):
        n = int(0.2 * SR); t = np.arange(n) / SR
        x = np.sin(TAU * f * t) * np.exp(-t / 0.035) + 0.4 * np.sin(TAU * f * 2.7 * t) * np.exp(-t / 0.015) + fftfilt(self.noise(n), lambda fr: hp(fr, 1500)) * np.exp(-t / 0.004) * 0.4
        return vel * x * np.minimum(1, t / 0.001) * 0.6
    def crash(self, vel=1.0, length=1.6):
        n = int(length * 4 * SR); t = np.arange(n) / SR; x = fftfilt(self.noise(n), lambda fr: hp(fr, 2500, 2) * lp(fr, 13000, 1)) * np.exp(-t / length)
        for _ in range(12): x += 0.08 * np.sin(TAU * self.rng.uniform(3000, 9000) * t + self.rng.uniform(0, TAU)) * np.exp(-t / (length * 0.7))
        x *= np.minimum(1, t / 0.004); x[-500:] *= np.linspace(1, 0, 500); return vel * x * 0.4
    def swell(self, dur, vel=1.0, lo=2500.0):
        """anschwellendes Becken/Rauschen bis zum Zielzeitpunkt (Ende des Signals = Höhepunkt)"""
        n = int((dur + 0.5) * SR); t = np.arange(n) / SR; x = fftfilt(self.noise(n), lambda fr: hp(fr, lo, 2) * lp(fr, 12000, 1))
        e = np.where(t < dur, (t / dur) ** 2.5, np.exp(-(t - dur) / 0.12)); return vel * x * e * 0.4
    def boom(self, vel=1.0):
        if 'boom' not in self.cache:
            n = int(2.8 * SR); t = np.arange(n) / SR
            x = np.sin(TAU * np.cumsum(46 * (1 + 1.2 * np.exp(-t / 0.05))) / SR) * np.exp(-t / 0.6) + fftfilt(self.noise(n), lambda fr: lp(fr, 300, 2)) * np.exp(-t / 0.4) * 0.6
            x[:60] *= np.linspace(0, 1, 60); x[-600:] *= np.linspace(1, 0, 600); self.cache['boom'] = x / np.max(np.abs(x))
        return vel * self.cache['boom']
    def rumble(self, dur, vel=1.0, hi=140.0):
        n = int(dur * SR); t = np.arange(n) / SR; x = fftfilt(self.noise(n), lambda fr: lp(fr, hi, 2) * hp(fr, 28, 2))
        return vel * x * (0.7 + 0.3 * np.sin(TAU * 0.11 * t + self.rng.uniform(0, TAU))) * 0.5

# ---------------------------------------------------------------- Stück: Spuren, Schleife, Hall, Lautheit
def kweight(x):
    """K-Bewertung (BS.1770) im Frequenzbereich"""
    def H(fr):
        z = np.exp(-1j * TAU * np.minimum(fr, 23999) / 48000)
        h1 = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + 0.73248077421585 * z * z)
        h2 = (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + 0.99007225036621 * z * z)
        return h1 * h2
    return fftfilt(x, H)
def lufs(x):
    """integrierte Lautheit (mit Gate) eines Stereosignals (2, n)"""
    y = kweight(x); bl = int(0.4 * SR); hop = bl // 4; nb = max(1, (y.shape[1] - bl) // hop + 1)
    p = np.array([np.sum(np.mean(y[:, i * hop:i * hop + bl] ** 2, axis=1)) for i in range(nb)])
    l = -0.691 + 10 * np.log10(np.maximum(p, 1e-12)); keep = l > -70
    if not keep.any(): return -99.0
    rel = -0.691 + 10 * np.log10(np.mean(p[keep])) - 10
    keep &= l > rel
    return float(-0.691 + 10 * np.log10(np.mean(p[keep]))) if keep.any() else -99.0

class Song:
    def __init__(self, name, bpm, bpb, bars, seed=1, t60=2.2, damp=6500.0, target=-16.0, ceil=-2.2):
        self.name = name; self.bpm = bpm; self.bpb = bpb; self.bars = bars; self.spb = 60.0 / bpm
        self.L = int(round(bars * bpb * self.spb * SR)); self.beats = bars * bpb
        self.kit = Kit(seed); self.rng = np.random.default_rng(seed + 1000)
        self.bus = {}; self.t60 = t60; self.damp = damp; self.target = target; self.ceil = ceil
    def track(self, name, level=-22.0, send=0.25, pan=0.0, lo=None, hi=None):
        """level: Ziel-Lautheit der Spur in LUFS (wird nach dem Rendern eingestellt), send: Anteil in den Hall"""
        self.bus[name] = dict(buf=np.zeros((2, self.L)), level=level, send=send, pan=pan, lo=lo, hi=hi); return name
    def add(self, name, beat, sig, gain=1.0, pan=None, human=0.006):
        """Signal bei Schlag beat einsetzen. Läuft es über das Ende hinaus, wird es an den Anfang gefaltet (Schleife)."""
        b = self.bus[name]; x = np.asarray(sig) * gain
        if x.ndim == 1: x = pan2(x, b['pan'] if pan is None else pan)
        start = int(round((beat % self.beats) * self.spb * SR + self.rng.normal(0, human) * SR)) % self.L
        n = x.shape[1]; off = 0
        while off < n:
            k = min(n - off, self.L - start); b['buf'][:, start:start + k] += x[:, off:off + k]; off += k; start = 0
    def add_loop(self, name, fn, gain=1.0, xf=3.0):
        """Durchgehender Klang über die ganze Schleife: fn(n) liefert n Samples (stereo); Anfang und Ende werden überblendet."""
        k = int(xf * SR); x = np.asarray(fn(self.L + k)) * gain
        if x.ndim == 1: x = pan2(x, self.bus[name]['pan'])
        w = np.sin(np.linspace(0, np.pi / 2, k)); x[:, :k] = x[:, :k] * w + x[:, self.L:self.L + k] * np.cos(np.linspace(0, np.pi / 2, k))
        self.bus[name]['buf'] += x[:, :self.L]
    def sec(self, beats): return beats * self.spb
    def reverb_ir(self):
        n = int((self.t60 * 1.3 + 0.1) * SR); t = np.arange(n) / SR; ir = np.zeros((2, n)); pre = int(0.018 * SR)
        for c in range(2):
            x = self.rng.standard_normal(n) * np.exp(-6.91 * t / self.t60)
            x = fftfilt(x, lambda fr: lp(fr, self.damp, 1) * hp(fr, 140, 1))
            # hohe Frequenzen klingen schneller ab
            x = x * 0.6 + fftfilt(x, lambda fr: lp(fr, 1400, 1)) * np.exp(t * 1.2 / self.t60) * 0.4
            x *= np.minimum(1, t / 0.03) ** 0.5
            for d, g in ((0.011, 0.5), (0.017, 0.38), (0.023, 0.3), (0.031, 0.26), (0.043, 0.2)):
                i = int((d + c * 0.0017) * SR); x[i] += g * 6
            ir[c] = np.roll(x, pre); ir[c, :pre] = 0
        return ir / np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True))
    def render(self, verbose=True):
        L = self.L; dry = np.zeros((2, L)); send = np.zeros((2, L)); rep = []
        for name, b in self.bus.items():
            x = b['buf']
            if b['lo'] or b['hi']: x = fftfilt(x, lambda fr: (hp(fr, b['lo'], 2) if b['lo'] else 1) * (lp(fr, b['hi'], 2) if b['hi'] else 1))
            l = lufs(x)
            if l < -90: rep.append((name, 'leer')); continue
            g = 10 ** ((b['level'] - l) / 20); x = x * g; dry += x; send += x * b['send']; rep.append((name, f'{l:.1f}->{b["level"]:.0f}'))
        # Hall als zyklische Faltung: die Hallfahne des Endes liegt im Anfang, die Schleife ist nahtlos
        ir = self.reverb_ir(); IR = np.fft.rfft(ir, L, axis=1); wet = np.fft.irfft(np.fft.rfft(send, axis=1) * IR, L, axis=1)
        mix = dry + wet * 1.0
        # Klangbalance der Summe: unter 42 Hz abschneiden, darüber sanft heller werden (bis +9 dB in den Höhen)
        mix = fftfilt(mix, lambda fr: hp(fr, 42, 2) * np.clip((np.maximum(fr, 1.0) / 700.0) ** 0.4, 1.0, 2.8))
        l = lufs(mix); mix *= 10 ** ((self.target - l) / 20)
        mix = limiter(mix, 10 ** (self.ceil / 20))
        # winzige Blende an der Naht: falls der Browser beim Wiederholen eine kurze Lücke lässt, knackt nichts
        k0, k1 = int(0.003 * SR), int(0.008 * SR)
        mix[:, :k0] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, k0)); mix[:, -k1:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, k1))
        if verbose: print(f'  {self.name}: {L / SR:.1f} s, Spuren ' + ', '.join(f'{a} {b}' for a, b in rep) + f' | Summe {l:.1f} -> {lufs(mix):.1f} LUFS, Spitze {20 * np.log10(np.max(np.abs(mix))):.1f} dBFS')
        return mix

def limiter(x, thr):
    """Spitzenbegrenzer mit Vorausschau (zyklisch, damit die Schleife nahtlos bleibt)"""
    peak = np.max(np.abs(x), axis=0)
    if peak.max() <= thr: return x
    w = int(0.004 * SR); pad = np.concatenate([peak[-w:], peak, peak[:w]])
    env = np.lib.stride_tricks.sliding_window_view(pad, 2 * w + 1).max(axis=1)
    g = np.minimum(1.0, thr / np.maximum(env, 1e-9))
    k = int(0.003 * SR); ker = np.hanning(2 * k + 1); ker /= ker.sum()
    g = np.convolve(np.concatenate([g[-k:], g, g[:k]]), ker, mode='valid')
    y = x * g
    return y * min(1.0, thr / np.max(np.abs(y)))

def write_wav(path, x):
    d = (np.clip(x.T, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
