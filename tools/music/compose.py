#!/usr/bin/env python3
# Die Musik von Runenwächter 2: sechzehn Stücke, komplett per Skript komponiert und gerendert (keine fremden Aufnahmen).
# Aufruf:  python3 compose.py [stück ...] [--out ../../v2/assets/music] [--wav /tmp/ordner]
# Ohne Namen entstehen alle Stücke. Braucht numpy und ffmpeg (libvorbis). Gleicher Aufruf = gleiche Dateien.
import sys, os, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import Song, mel, chords, n2m, write_wav, SR

# ---------------------------------------------------------------- Hilfen zum Arrangieren
def at(notes, beat): return [(b + beat, d, m) for b, d, m in notes]
def tr(notes, semis): return [(b, d, m + semis) for b, d, m in notes]
def root(c, low): return low + ((c.bass - low) % 12)
def chord_at(ch, beat):
    for b, d, c in ch:
        if b - 1e-6 <= beat < b + d - 1e-6: return c
    return ch[-1][2]
def sus(S, track, notes, fn, vel=0.8, gate=0.96, dyn=None, human=0.006, **kw):
    """gehaltene Töne: fn(midi, sekunden, vel)"""
    for b, d, m in notes: S.add(track, b, fn(m, S.sec(d) * gate, vel * S.rng.uniform(0.92, 1.04) * (dyn(b) if dyn else 1), **kw), human=human)
def hit(S, track, notes, fn, vel=0.8, dyn=None, human=0.006, damp=False, **kw):
    """angeschlagene Töne: fn(midi, vel). damp=True dämpft den Ton am Ende seiner Dauer (Zupfinstrumente)"""
    for b, d, m in notes:
        if damp: kw['dur'] = S.sec(d) + 0.1
        S.add(track, b, fn(m, vel * S.rng.uniform(0.9, 1.05) * (dyn(b) if dyn else 1), **kw), human=human)
def pad(S, track, ch, fn, center=62, n=3, vel=0.7, **kw):
    for b, d, c in ch:
        for m in c.near(center, n): S.add(track, b, fn(m, S.sec(d), vel * S.rng.uniform(0.92, 1.03), **kw), human=0.004)
def arp(ch, pattern, step, low):
    out = []
    for b, d, c in ch:
        lad = c.ladder(low)
        for i in range(int(round(d / step))): out.append((b + i * step, d - i * step, lad[pattern[i % len(pattern)]]))   # Dauer = bis zum Akkordwechsel
    return out
def roots(ch, low, rhythm):
    """rhythm: [(versatz im akkord, dauer, intervall über dem basston)]"""
    out = []
    for b, d, c in ch:
        for off, dur, iv in rhythm:
            if off < d - 1e-6: out.append((b + off, min(dur, d - off), root(c, low) + iv))
    return out
def strum(S, track, ch, start, bars, pattern, center=57, n=4, vel=0.6, bright=1.1, decay=0.6):
    """geschlagene Akkorde (Laute/Bouzouki): abwechselnd ab- und aufwärts, Saiten leicht versetzt"""
    for bar in range(bars):
        for i, off in enumerate(pattern):
            beat = start + bar * S.bpb + off; tones = chord_at(ch, beat).near(center, n); up = i % 2 == 1
            for j, m in enumerate(tones[::-1] if up else tones):
                S.add(track, beat + j * 0.013 / S.spb, S.kit.pluck(m, vel * (0.7 if up else 1.0) * S.rng.uniform(0.85, 1.05), bright, decay), human=0.003)
def drums(S, track, start, bars, pattern, table, vel=1.0, dyn=None):
    """pattern: [(versatz im takt, stärke, schlüssel)], table: schlüssel -> funktion(vel)"""
    for bar in range(bars):
        for off, v, key in pattern:
            b = start + bar * S.bpb + off; S.add(track, b, table[key](v * vel * S.rng.uniform(0.9, 1.05) * (dyn(b) if dyn else 1)), human=0.004)
def ramp(b0, b1, v0, v1): return lambda b: v0 + (v1 - v0) * min(1.0, max(0.0, (b - b0) / (b1 - b0)))
def third_below(notes, scale):
    """diatonische Unterterz in der Tonleiter scale (Tonklassen)"""
    out = []
    for b, d, m in notes:
        k = m - 1; steps = 0
        while True:
            if k % 12 in scale:
                steps += 1
                if steps == 2: break
            k -= 1
        out.append((b, d, k))
    return out

# Das Hauptthema (Titel, Endboss, Schluss): d-Moll, acht Takte
THEME = "D5:1 A5:1.5 G5:.5 F5:1 | E5:1.5 F5:.5 D5:2 | D5:1 A5:1.5 Bb5:.5 C6:1 | A5:3 r:1 | Bb5:1 A5:.5 G5:.5 F5:1 G5:1 | A5:1.5 F5:.5 D5:2 | C5:1 D5:1 E5:2 | D5:3 r:1"
THEME_CH = "Dm:4 | C:2 Dm:2 | Dm:2 Bb:1 C:1 | F:4 | Bb:3 C:1 | Dm:4 | C:2 A:2 | Dm:4"
THEME_B = "D5:2 F5:1 D5:1 | E5:2 G5:1 E5:1 | C5:1.5 B4:.5 C5:1 E5:1 | D5:3 r:1 | Bb4:1 D5:1 G5:1.5 F5:.5 | F5:1 D5:1 Bb4:2 | D5:2 C#5:2 | E5:2 A4:1 r:1"
THEME_B_CH = "Bb:4 | C:4 | Am:4 | Dm:4 | Gm:4 | Bb:4 | Asus4:2 A:2 | A:4"
HARP8 = [0, 2, 3, 4, 5, 4, 3, 2]

# ================================================================ Hauptmenü: Titelthema
def menu():
    S = Song('menu', 80, 4, 28, seed=11, t60=2.6, target=-16.5); K = S.kit
    S.track('harp', -23, 0.32, -0.25); S.track('pad', -25, 0.4); S.track('bass', -26, 0.15); S.track('flute', -19.5, 0.36, 0.2)
    S.track('horn', -20, 0.34, -0.1); S.track('viol', -21, 0.4); S.track('choir', -25, 0.5); S.track('timp', -23, 0.25); S.track('fx', -27, 0.4)
    intro = chords("Dm:4 Bb:4 Gm:4 A:4"); A = chords(THEME_CH); B = chords(THEME_B_CH)
    allc = intro + [(b + 16, d, c) for b, d, c in A] + [(b + 48, d, c) for b, d, c in A] + [(b + 80, d, c) for b, d, c in B]
    # Harfe durchgehend, anfangs leise
    hit(S, 'harp', arp(allc, HARP8, 0.5, 38), K.pluck, 0.6, dyn=lambda b: 0.95 if b < 16 else 1.0 if b < 80 else 0.9 - 0.25 * max(0, b - 104) / 8, damp=True, decay=1.1)
    pad(S, 'pad', [x for x in allc if x[0] < 16], K.strings, 62, 3, 0.4, attack=1.0, release=1.0, bright=0.6)
    pad(S, 'choir', [x for x in allc if x[0] < 16], K.choir, 57, 2, 0.35, vowel='oo', attack=1.2)
    # Streicherfläche und Bass ab dem Thema
    pad(S, 'pad', [x for x in allc if x[0] >= 16], K.strings, 62, 3, 0.6, attack=0.5, release=0.8, bright=0.8)
    sus(S, 'bass', roots([x for x in allc if x[0] >= 16], 36, [(0, 4, 0)]), K.strings, 0.7, attack=0.25, release=0.5, bright=0.5)
    # A: Flöte trägt das Thema
    sus(S, 'flute', at(mel(THEME, 4), 16), K.flute, 0.8)
    # A': Hörner eine Oktave tiefer, Flöte darüber, Pauke und Chor
    sus(S, 'horn', at(tr(mel(THEME, 4), -12), 48), K.brass, 0.75, bright=0.8, attack=0.08)
    sus(S, 'flute', at(mel(THEME, 4), 48), K.flute, 0.55)
    pad(S, 'choir', [(b + 48, d, c) for b, d, c in A], K.choir, 57, 3, 0.55, vowel='oo')
    hit(S, 'timp', [(48 + 8 * i, 1, 38) for i in range(4)] + [(48 + 28, 1, 45)], K.timp, 0.7)
    S.add('fx', 48 - 4, K.swell(S.sec(4), 0.8)); S.add('fx', 80 - 4, K.swell(S.sec(4), 0.9))
    # B: Geigen singen, Chor trägt; die letzten Takte werden ruhiger und führen in den Anfang zurück
    sus(S, 'viol', at(mel(THEME_B, 4), 80), K.strings, 0.8, attack=0.12, release=0.4, dyn=lambda b: 1.0 - 0.3 * max(0, b - 104) / 8)
    pad(S, 'choir', [(b + 80, d, c) for b, d, c in B], K.choir, 57, 3, 0.6, vowel='ah')
    S.add('timp', 80, K.timp(38, 0.8)); S.add('timp', 80 + 24, K.roll(45, S.sec(3.5), 0.15, 0.5))
    return S

# ================================================================ Schloss: gemütlicher Walzer, magische Bibliothek bei Nacht
def hub():
    S = Song('hub', 92, 3, 40, seed=23, t60=2.0, damp=4200, target=-17.5); K = S.kit
    S.track('cel', -20.5, 0.45, 0.25); S.track('harp', -24, 0.32, -0.3); S.track('bass', -24, 0.12); S.track('reed', -20.5, 0.35, -0.15)
    S.track('flute', -21.5, 0.38, 0.15); S.track('pad', -26, 0.45); S.track('glock', -28, 0.55, 0.4)
    P1c = chords("F:3 | C/E:3 | Dm:3 | Bb:3 | F/A:3 | Bb:3 | C:3 | F:3"); P2c = chords("Dm:3 | Am:3 | Bb:3 | F:3 | Gm:3 | Bb:3 | C:3 | C7:3"); Ic = chords("F:3 | Bb:3 | F:3 | C:3")
    sect = [(0, Ic), (12, P1c), (36, P2c), (60, P1c), (84, P2c), (108, Ic)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    P1 = "A5:2 C6:1 | G5:2 E5:1 | F5:1 A5:1 D6:1 | D6:2 Bb5:1 | C6:2 A5:1 | Bb5:1 A5:1 G5:1 | G5:2 E5:1 | F5:3"
    P2 = "D5:1 F5:1 A5:1 | A5:2 E5:1 | D5:1 F5:1 Bb5:1 | A5:3 | G5:1 Bb5:1 D6:1 | D6:1.5 C6:.5 Bb5:1 | C6:2 G5:1 | Bb5:1 G5:1 E5:1"
    # Walzerbegleitung: Zupfbass auf die Eins, Harfe auf Zwei und Drei; in der zweiten Hälfte fließende Achtel
    hit(S, 'bass', roots(allc, 41, [(0, 2, 0)]), K.pluck, 0.7, bright=0.6, decay=0.55)
    for b, d, c in allc:
        if b < 60 or b >= 108:
            for off, v in ((1, 0.5), (2, 0.45)):
                for m in c.near(56, 2): S.add('harp', b + off, K.pluck(m, v * S.rng.uniform(0.9, 1.05), 0.9, 0.9, dur=S.sec(0.9)), human=0.005)
    hit(S, 'harp', arp([x for x in allc if 60 <= x[0] < 108], [0, 2, 3, 4, 3, 2], 0.5, 48), K.pluck, 0.5, damp=True, decay=0.9)
    pad(S, 'pad', [x for x in allc if 60 <= x[0] < 108], K.strings, 55, 3, 0.55, attack=0.6, release=0.9, bright=0.7)
    # Einleitung und Ausklang: Celesta tupft die Akkorde
    for s in (0, 108):
        hit(S, 'cel', arp([(b + s, d, c) for b, d, c in Ic], [2, 4, 5], 1, 65), K.celesta, 0.55)
    # Melodien
    hit(S, 'cel', at(mel(P1, 3), 12), K.celesta, 0.8)
    sus(S, 'reed', at(tr(mel(P2, 3), -12), 36), K.reed, 0.8)
    sus(S, 'flute', at(mel(P1, 3), 60), K.flute, 0.7, vib=0.8); hit(S, 'cel', at(mel(P1, 3), 60), K.celesta, 0.45)
    sus(S, 'reed', at(tr(mel(P2, 3), -12), 84), K.reed, 0.75); sus(S, 'flute', at(mel(P2, 3), 84), K.flute, 0.5, vib=0.7)
    # Funkeln am Ende der Phrasen
    for s in (12 + 21, 36 + 21, 60 + 21, 84 + 21):
        c = chord_at(allc, s); lad = c.ladder(84)
        for i, m in enumerate(lad[:4]): S.add('glock', s + 1 + i * 0.33, K.glock(m, 0.5 - i * 0.05), pan=0.5 - i * 0.25)
    return S

# ================================================================ Ebene 1: offenes Grasland, heller Folk-Tanz
def stage1():
    S = Song('stage1', 112, 4, 40, seed=31, t60=1.6, target=-16.0); K = S.kit
    S.track('strum', -22.5, 0.18, -0.35); S.track('bass', -22.5, 0.08); S.track('whistle', -18.5, 0.3, 0.15); S.track('fiddle', -19.5, 0.28, -0.2)
    S.track('pad', -26.5, 0.4); S.track('drum', -21.5, 0.15); S.track('shake', -29, 0.1, 0.4)
    Ac = chords("D:4 | D:4 | G:4 | D:4 | D:4 | Bm:4 | G:2 A:2 | D:4"); Bc = chords("Bm:4 | G:4 | D:4 | A:4 | Bm:4 | G:4 | A:4 | A:4")
    Ic = chords("D:4 | D:4 | G:4 | A:4"); Tc = chords("D:4 | C:4 | G:4 | A:4")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Ac), (144, Tc)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    A = "F#5:.5 A5:.5 D6:1 A5:.5 F#5:.5 A5:1 | B5:.5 A5:.5 F#5:1 E5:.5 D5:.5 E5:1 | G5:.5 B5:.5 D6:1 B5:.5 G5:.5 B5:1 | A5:1.5 F#5:.5 D5:2 | F#5:.5 A5:.5 D6:1 E6:.5 D6:.5 B5:1 | D6:1 B5:.5 A5:.5 F#5:1 B5:1 | G5:.5 A5:.5 B5:1 A5:.5 G5:.5 E5:1 | F#5:1 E5:1 D5:2"
    B = "B4:1.5 D5:.5 F#5:2 | G5:1 F#5:.5 E5:.5 D5:2 | F#5:1.5 E5:.5 D5:1 A4:1 | C#5:1 E5:1 E5:2 | B4:1.5 D5:.5 F#5:1 B5:1 | B5:1 A5:.5 G5:.5 D5:2 | E5:1 A5:1 G5:.5 F#5:.5 E5:1 | E5:2 C#5:1 E5:1"
    Tm = "D6:2 A5:2 | C6:2 G5:2 | B5:2 G5:2 | A5:3 r:1"
    DMAJ = {2, 4, 6, 7, 9, 11, 1}
    strum(S, 'strum', allc, 0, 40, [0, 1.5, 2, 3, 3.5], vel=0.6)
    hit(S, 'bass', roots(allc, 38, [(0, 1.5, 0), (2, 1.5, 7)]), K.pluck, 0.8, bright=0.6, decay=0.5)
    tab = {'L': lambda v: K.frame(v), 't': lambda v: K.frame(v, tip=True)}
    drums(S, 'drum', 0, 40, [(0, 1.0, 'L'), (0.5, 0.3, 't'), (1, 0.55, 't'), (1.5, 0.5, 'L'), (2, 0.9, 'L'), (2.5, 0.3, 't'), (3, 0.6, 't'), (3.5, 0.4, 't')], tab, dyn=lambda b: 0.8 if b < 16 else 1.0)
    for i in range(16 * 2, 40 * 8): S.add('shake', i * 0.5, K.shaker(0.6 if i % 2 else 0.35, 0.04), human=0.004)
    wh = lambda m, d, v: K.flute(m, d, v, vib=0.6, breath=0.6, bright=1.5)
    sus(S, 'whistle', at(mel(A, 4), 16), wh, 0.8); sus(S, 'whistle', at(mel(A, 4), 48), wh, 0.82)
    sus(S, 'fiddle', at(third_below(mel(A, 4), DMAJ), 48), K.solo, 0.6, bright=1.1, attack=0.03)
    pad(S, 'pad', [x for x in allc if x[0] >= 48], K.strings, 62, 3, 0.55, attack=0.4, release=0.6)
    sus(S, 'fiddle', at(mel(B, 4), 80), K.solo, 0.85, bright=1.1, attack=0.04)
    sus(S, 'whistle', at(mel("r:2 F#5:2 | r:2 D5:2 | r:2 A5:2 | r:2 E5:2 | r:2 F#5:2 | r:2 G5:2 | r:2 A5:2 | r:4", 4), 80), wh, 0.45)
    sus(S, 'whistle', at(mel(A, 4), 112), wh, 0.85); sus(S, 'fiddle', at(tr(mel(A, 4), -12), 112), K.solo, 0.7, bright=1.1, attack=0.03)
    for bar in range(28, 36):
        for off in (1, 3): S.add('shake', bar * 4 + off, K.tamb(0.7))
    sus(S, 'whistle', at(mel(Tm, 4), 144), wh, 0.7); sus(S, 'fiddle', at(tr(mel(Tm, 4), -12), 144), K.solo, 0.55, bright=1.0)
    return S

# ================================================================ Ebene 2: verlassene Kohlemine, dunkel und weit
def stage2():
    S = Song('stage2', 60, 4, 22, seed=47, t60=4.2, damp=3400, target=-18.5); K = S.kit
    S.track('drone', -27, 0.2); S.track('dulc', -21, 0.55, -0.15); S.track('cello', -22, 0.45, 0.2); S.track('choir', -25, 0.6); S.track('pad', -28, 0.4)
    S.track('drip', -31, 0.85); S.track('clang', -30, 0.9); S.track('heart', -27, 0.2); S.track('tink', -34, 0.8, 0.5); S.track('cel', -27, 0.6, 0.3); S.track('wind', -34, 0.3)
    S.add_loop('drone', lambda n: K.drone(24, n / SR + 4)[:, SR:SR + n] + 0.6 * K.drone(31, n / SR + 4)[:, SR:SR + n])
    S.add_loop('wind', lambda n: np.stack([K.rumble(n / SR, 1.0, hi=380), K.rumble(n / SR, 1.0, hi=380)]))
    dul = lambda m, v: K.pluck(m, v, 1.25, 1.5, pos=0.12)
    hit(S, 'dulc', at(mel("C4:2 G4:2 | F4:1 Eb4:1 D4:2 | Eb4:2 C4:2", 4), 4), dul, 0.8)
    hit(S, 'dulc', at(mel("C4:1 G4:1 Ab4:2 | G4:2 F4:1 Eb4:1 | D4:4", 4), 20), dul, 0.8)
    sus(S, 'cello', at(mel("C3:2 Eb3:2 | G3:3 F3:1 | Ab3:2 G3:2 | F3:2 D3:2", 4), 32), K.solo, 0.8, bright=0.6, attack=0.12, vib=0.7)
    ch1 = chords("Cm:4 | Ab:4 | Fm:4 | G:4")
    pad(S, 'choir', [(b + 48, d, c) for b, d, c in ch1], K.choir, 55, 3, 0.7, vowel='oo', attack=0.9, release=1.5)
    hit(S, 'dulc', at(mel("r:1 G5:1 r:1 Eb5:1 | r:1 C5:1 r:1 Eb5:1 | r:1 Ab5:1 r:1 F5:1 | r:1 D5:1 r:1 B4:1", 4), 48), dul, 0.55)
    m4 = mel("C5:2 G5:2 | F5:1 Eb5:1 D5:2 | Eb5:1 D5:1 C5:1 B4:1 | C5:4", 4)
    hit(S, 'dulc', at(m4, 64), dul, 0.8); hit(S, 'cel', at(tr(m4, 12), 64), K.celesta, 0.6)
    sus(S, 'cello', at(mel("Eb3:4 | Ab3:2 C4:2 | C4:2 B3:2 | G3:4", 4), 64), K.solo, 0.7, bright=0.6, attack=0.15, vib=0.7)
    hit(S, 'dulc', [(80, 4, n2m('C3')), (84, 4, n2m('G2'))], dul, 0.6)
    low = [(4, chords("Cm:4 | Fm/C:4 | Cm:4")), (20, chords("Cm:4 | Ab:4 | G:4")), (32, chords("Cm:4 | Cm:4 | Ab:4 | G:4")), (48, ch1), (64, chords("Cm:4 | Fm:4 | Ab:2 G:2 | Cm:4"))]
    for s, ch in low: pad(S, 'pad', [(b + s, d, c) for b, d, c in ch], K.strings, 48, 3, 0.6, attack=1.2, release=1.8, bright=0.45)
    # Herzschlag, ferne Hackenschläge, Tropfen, Schläge im Berg
    for bar in range(8, 20):
        S.add('heart', bar * 4, K.taiko(0.7, 48, 0.22)); S.add('heart', bar * 4 + 0.5, K.taiko(0.45, 48, 0.18))
    for bar in list(range(8, 12)) + list(range(16, 20)):
        for off in (1.5, 3.5): S.add('tink', bar * 4 + off, K.anvil(0.5, 96 + S.rng.integers(0, 3)), pan=S.rng.uniform(0.2, 0.8))
    for _ in range(30): S.add('drip', S.rng.uniform(0, 88), K.drip(S.rng.uniform(0.4, 1.0), S.rng.uniform(1100, 2800)), pan=S.rng.uniform(-0.9, 0.9), human=0)
    for b, v in ((18, 0.9), (30.5, 0.6), (57, 0.8), (82, 0.7)): S.add('clang', b, K.anvil(v, 70 + S.rng.integers(0, 5)), pan=S.rng.uniform(-0.7, 0.7))
    return S

# ================================================================ Ebene 3: Lavahalle, bedrohlich und treibend
def stage3():
    S = Song('stage3', 126, 4, 40, seed=59, t60=2.2, target=-15.5); K = S.kit
    S.track('ost', -21.5, 0.2); S.track('drum', -20, 0.18); S.track('brass', -19.5, 0.3, -0.1); S.track('viol', -21, 0.4, 0.1); S.track('choir', -24, 0.5)
    S.track('bell', -25, 0.5); S.track('rumble', -30, 0.1); S.track('fx', -26, 0.35); S.track('boom', -26, 0.25)
    Ac = chords("Dm:4 | Dm:4 | Eb:4 | Dm:4 | Dm:4 | Bb:4 | Eb:4 | A:4"); Bc = chords("Gm:4 | Dm:4 | Eb:4 | Dm:4 | Gm:4 | Bb:4 | Eb:4 | A:4")
    Ic = chords("Dm:4 | Dm:4 | Dm:4 | Dm:4"); Oc = chords("Dm:4 | Eb:4 | Dm:4 | A:4")
    sect = [(0, Ic), (16, Ac), (48, Bc), (80, Ac), (112, Bc), (144, Oc)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    S.add_loop('rumble', lambda n: np.stack([K.rumble(n / SR, 1.0, hi=110), K.rumble(n / SR, 1.0, hi=110)]))
    # Ostinato der tiefen Streicher: Achtel mit phrygischem Nebenton auf d
    acc = [1, 0.6, 0.85, 0.6, 0.95, 0.6, 0.85, 0.7]
    vol = lambda b: (0.45 + 0.55 * b / 16 if b < 16 else 1.0 if b < 48 else 0.75 if b < 80 else 1.0 if b < 112 else 0.8 if b < 144 else 0.9 - 0.4 * (b - 144) / 16)
    for b, d, c in allc:
        r = root(c, 38); riff = [0, 0, 12, 0, 0, 12, 13, 12] if c.sym == 'Dm' else [0, 0, 12, 0, 0, 12, 7, 12]
        for i in range(8): S.add('ost', b + i * 0.5, K.spicc(r + riff[i], acc[i] * vol(b + i * 0.5), 0.14), human=0.004)
    tab = {'lo': lambda v: K.taiko(v, 66, 0.3), 'hi': lambda v: K.taiko(v, 104, 0.16)}
    base = [(0, 1.0, 'lo'), (1.5, 0.55, 'hi'), (2, 0.8, 'lo'), (3, 0.5, 'hi'), (3.5, 0.6, 'hi')]; fill = [(0, 1.0, 'lo'), (1.5, 0.55, 'hi'), (2, 0.8, 'lo'), (3, 0.5, 'hi'), (3.25, 0.55, 'hi'), (3.5, 0.7, 'hi'), (3.75, 0.85, 'lo')]
    light = [(0, 0.9, 'lo'), (2, 0.6, 'lo'), (3.5, 0.4, 'hi')]
    for bar in range(2, 40):
        b = bar * 4; pat = light if (48 <= b < 80 or 112 <= b < 144 or b >= 152) else fill if bar % 4 == 3 else base
        drums(S, 'drum', b, 1, pat, tab, vel=vol(b))
    for b in (16, 48, 80, 112, 144): S.add('boom', b, K.boom(1.0))
    S.add('fx', 16 - 8, K.swell(S.sec(8), 0.9)); S.add('fx', 80 - 4, K.swell(S.sec(4), 1.0)); S.add('fx', 80, K.crash(0.7)); S.add('fx', 16, K.crash(0.6))
    # A: tiefes Blech mit dem drohenden Motiv; beim zweiten Mal mit Streichern in der Oktave und Chor
    Am = "D4:3 Eb4:1 | D4:2 A3:2 | Bb3:3 C4:1 | D4:4 | D4:3 Eb4:1 | F4:2 D4:2 | Eb4:2 G4:2 | A4:3 r:1"
    Bm = "Bb4:2 D5:2 | A4:3 F4:1 | G4:2 Bb4:2 | A4:4 | Bb4:2 D5:2 | F5:3 D5:1 | Eb5:2 G5:2 | E5:2 C#5:2"
    sus(S, 'brass', at(tr(mel(Am, 4), -12), 16), K.brass, 0.85, bright=0.9)
    sus(S, 'brass', at(tr(mel(Am, 4), -12), 80), K.brass, 0.95, bright=1.0); sus(S, 'brass', at(mel(Am, 4), 80), K.brass, 0.7, bright=1.1)
    sus(S, 'viol', at(tr(mel(Am, 4), 12), 80), K.strings, 0.7, attack=0.1, release=0.35)
    pad(S, 'choir', [(b + 80, d, c) for b, d, c in Ac], K.choir, 57, 3, 0.7, vowel='ah')
    # B: Chor und hohe Streicher, Glocke auf jede zweite Eins
    for s in (48, 112):
        pad(S, 'choir', [(b + s, d, c) for b, d, c in Bc], K.choir, 57, 3, 0.75, vowel='ah')
        sus(S, 'viol', at(mel(Bm, 4), s), K.strings, 0.85, attack=0.12, release=0.4)
        sus(S, 'brass', roots([(b + s, d, c) for b, d, c in Bc], 38, [(0, 4, 0)]), K.brass, 0.6, bright=0.7)
        for i in range(4): S.add('bell', s + i * 8, K.tubular(50, 0.8))
    sus(S, 'brass', roots([(b + 144, d, c) for b, d, c in Oc], 38, [(0, 4, 0)]), K.brass, 0.6, bright=0.7, dyn=ramp(144, 160, 1.0, 0.5))
    return S

# ================================================================ Boss 1: der Waldriese, schwer und stampfend
def boss1():
    S = Song('boss1', 104, 4, 32, seed=67, t60=1.9, target=-14.8); K = S.kit
    S.track('riff', -20, 0.22, -0.15); S.track('ost', -22.5, 0.2, 0.2); S.track('drum', -19, 0.18); S.track('wood', -25, 0.2, 0.35); S.track('horn', -19, 0.3)
    S.track('viol', -20, 0.4); S.track('flute', -22, 0.35, 0.3); S.track('choir', -24.5, 0.5); S.track('fx', -25, 0.35); S.track('boom', -25.5, 0.25)
    Ac = chords("Gm:4 | Gm:4 | Eb:4 | D:4 | Gm:4 | Gm:4 | Cm:4 | D:4"); Bc = chords("Eb:4 | Bb:4 | Cm:4 | D:4 | Eb:4 | F:4 | Gm:4 | D:4")
    Ic = chords("Gm:4 | Gm:4 | Gm:4 | D:4"); Oc = chords("Gm:4 | Eb:4 | Cm:4 | D:4")
    sect = [(0, Ic), (16, Ac), (48, Bc), (80, Ac), (112, Oc)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    # Riff des tiefen Blechs
    for i, (b, d, c) in enumerate(allc):
        if c.sym == 'Gm': notes = mel("G2:1.5 G2:.5 Bb2:1 A2:1" if i % 2 == 0 else "G2:1.5 G2:.5 C3:1 Bb2:1", 4)
        else: r = root(c, 36); notes = [(0, 1.5, r), (1.5, 0.5, r), (2, 1, r + 7), (3, 1, r)]
        if not 48 <= b < 80: sus(S, 'riff', at(notes, b), K.brass, 0.9, gate=0.8, bright=0.75, attack=0.03)
        else: sus(S, 'riff', [(b, 4, root(c, 36))], K.brass, 0.7, bright=0.7)
    hit(S, 'ost', arp([x for x in allc if x[0] >= 8], [0, 1, 2, 1, 0, 1, 2, 1], 0.5, 43), lambda m, v: K.spicc(m, v, 0.13), 0.7, dyn=lambda b: 0.7 if 48 <= b < 80 else 1.0)
    tab = {'lo': lambda v: K.taiko(v, 64, 0.36), 'hi': lambda v: K.taiko(v, 96, 0.2), 'w': lambda v: K.wood(v, 330), 'W': lambda v: K.wood(v, 440)}
    stomp = [(0, 1.0, 'lo'), (1.5, 0.5, 'hi'), (2, 0.85, 'lo'), (3.5, 0.45, 'hi')]; half = [(0, 1.0, 'lo'), (2, 0.7, 'lo')]
    for bar in range(32):
        b = bar * 4; drums(S, 'drum', b, 1, half if 48 <= b < 80 else stomp, tab, vel=0.8 if b < 16 else 1.0)
        if bar >= 4 and not 48 <= b < 80: drums(S, 'wood', b, 1, [(1, 0.7, 'w'), (2.5, 0.4, 'W'), (3, 0.7, 'w'), (3.5, 0.35, 'W')], tab)
    for b in (16, 48, 80, 112): S.add('boom', b, K.boom(1.0)); S.add('fx', b, K.crash(0.65))
    S.add('fx', 12, K.swell(S.sec(4), 0.9)); S.add('fx', 76, K.swell(S.sec(4), 1.0))
    Am = "G4:2 Bb4:1 D5:1 | D5:1.5 C5:.5 Bb4:2 | G4:1 Bb4:1 Eb5:2 | D5:3 r:1 | G4:2 Bb4:1 D5:1 | G5:1.5 F5:.5 D5:2 | Eb5:1 D5:1 C5:1 Eb5:1 | D5:3 r:1"
    Bm = "G5:2 Eb5:2 | F5:2 D5:2 | Eb5:1.5 D5:.5 C5:2 | D5:1 F#4:1 A4:2 | G5:2 Bb5:2 | A5:2 F5:2 | G5:1.5 A5:.5 Bb5:2 | A5:2 F#5:2"
    run = mel("A5:.25 Bb5:.25 C6:.25 D6:.25")
    sus(S, 'horn', at(mel(Am, 4), 16), K.brass, 0.85, bright=1.0); sus(S, 'horn', at(tr(mel(Am, 4), -12), 16), K.brass, 0.6, bright=0.8)
    for s in (16, 80):
        for bar in (3, 7): sus(S, 'flute', at(run, s + bar * 4 + 3), K.flute, 0.8, gate=0.85, vib=0, bright=1.4)
    sus(S, 'viol', at(mel(Bm, 4), 48), K.strings, 0.85, attack=0.12, release=0.4)
    pad(S, 'choir', [(b + 48, d, c) for b, d, c in Bc], K.choir, 58, 3, 0.6, vowel='oh')
    sus(S, 'horn', at(mel(Am, 4), 80), K.brass, 0.95, bright=1.1); sus(S, 'horn', at(tr(mel(Am, 4), -12), 80), K.brass, 0.7, bright=0.85)
    sus(S, 'flute', at(tr(mel(Am, 4), 12), 80), K.flute, 0.6, vib=0.6, bright=1.3)
    pad(S, 'choir', [(b + 80, d, c) for b, d, c in Ac], K.choir, 58, 3, 0.65, vowel='ah')
    sus(S, 'viol', at(mel("G4:2 Bb4:2 | Eb5:2 G5:2 | C5:1 Eb5:1 G5:1 C6:1 | D6:3 r:1", 4), 112), K.strings, 0.8, attack=0.1, release=0.3)
    return S

# ================================================================ Boss 2: der Skelett-Kumpel, Totentanz im 6/8-Takt
def boss2():
    S = Song('boss2', 288, 6, 48, seed=71, t60=2.4, damp=4200, target=-15.0, ceil=-3.0); K = S.kit   # Zählzeit = Achtel
    S.track('bass', -21.5, 0.12); S.track('pizz', -24, 0.25, -0.3); S.track('xylo', -19.5, 0.3, 0.2); S.track('mar', -24, 0.3, -0.2); S.track('flute', -22.5, 0.35, 0.35)
    S.track('brass', -19.5, 0.3, -0.1); S.track('perc', -26.5, 0.2); S.track('anvil', -26, 0.6, 0.4); S.track('drum', -20.5, 0.2); S.track('fx', -26, 0.35)
    Ac = chords("Cm:6 | Cm:6 | G:6 | G:6 | Cm:6 | Fm:6 | G:6 | Cm:6"); Bc = chords("Ab:6 | Eb:6 | Fm:6 | G:6 | Ab:6 | Fm:6 | G:6 | G:6"); Ic = chords("Cm:6 | Cm:6 | G:6 | G:6")
    sect = [(0, Ic), (24, Ac), (72, Ac), (120, Bc), (168, Ac), (216, Bc), (264, Ic)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    hit(S, 'bass', roots(allc, 36, [(0, 2, 0), (3, 2, 7)]), K.pluck, 0.85, bright=0.6, decay=0.45)
    for b, d, c in allc:
        for off, v in ((1, 0.5), (2, 0.42), (4, 0.5), (5, 0.42)):
            for m in c.near(60, 3): S.add('pizz', b + off, K.pluck(m, v * S.rng.uniform(0.85, 1.05), 0.8, 0.3, dur=0.12), human=0.004)
    Am = "C5:1 Eb5:1 G5:1 C6:2 G5:1 | Eb5:2 D5:1 C5:3 | B4:1 D5:1 G5:1 B5:2 G5:1 | D5:2 F5:1 D5:3 | C5:1 Eb5:1 G5:1 C6:2 Eb6:1 | C6:2 Ab5:1 F5:3 | G5:1 F5:1 D5:1 B4:2 D5:1 | C5:3 r:3"
    Bm = "C5:3 Eb5:3 | Bb4:3 G4:3 | Ab4:2 C5:1 F5:3 | D5:2 B4:1 G4:3 | C5:3 Eb5:2 Ab5:1 | F5:2 Eb5:1 D5:1 C5:1 Ab4:1 | B4:1 D5:1 F5:1 Ab5:2 G5:1 | G5:2 F#5:1 G5:3"
    # Xylophon (Knochen) trägt den Tanz; lange Töne werden als Wirbel gespielt
    def bones(notes, s, vel):
        for b, d, m in at(notes, s):
            k = max(1, int(round(d))) if d >= 2 else 1
            for i in range(k): S.add('xylo', b + i, K.xylo(m, vel * (1.0 if i == 0 else 0.55) * S.rng.uniform(0.9, 1.05)), human=0.004)
    bones(mel(Am, 6), 24, 0.85); bones(mel(Am, 6), 72, 0.9); bones(tr(mel(Am, 6), 12), 72, 0.3)
    hit(S, 'mar', at(tr(mel(Am, 6), -12), 72), K.marimba, 0.7)
    sus(S, 'flute', at(tr(mel(Am, 6), 12), 72), K.flute, 0.55, gate=0.8, vib=0.3, bright=1.4)
    for s in (120, 216):
        sus(S, 'brass', at(tr(mel(Bm, 6), -12), s), K.brass, 0.9, gate=0.9, bright=0.95)
        hit(S, 'xylo', arp([(b + s, d, c) for b, d, c in Bc], [4, 5, 6, 5, 4, 5], 1, 60), K.xylo, 0.4)
    bones(mel(Am, 6), 168, 0.95); bones(tr(mel(Am, 6), 12), 168, 0.32); hit(S, 'mar', at(tr(mel(Am, 6), -12), 168), K.marimba, 0.75)
    sus(S, 'brass', roots([(b + 168, d, c) for b, d, c in Ac], 36, [(0, 5.5, 0)]), K.brass, 0.6, bright=0.7)
    sus(S, 'brass', at(tr(mel("C5:6 | C5:3 Eb5:3 | D5:6 | G4:5 r:1", 6), -12), 264), K.brass, 0.75, bright=0.8, dyn=ramp(264, 288, 1.0, 0.6))
    # Schlagwerk: Schellen auf den Hauptzeiten, Amboss auf jede zweite Vier, Klappern, Trommel in den lauten Teilen
    for bar in range(48):
        b = bar * 6; loud = b >= 120
        S.add('perc', b, K.tamb(0.7)); S.add('perc', b + 3, K.tamb(0.5))
        if bar % 2 == 1 and bar >= 3: S.add('anvil', b + 3, K.anvil(0.8, 84 + (bar % 4)))
        if bar % 4 == 3:
            for i in range(3): S.add('perc', b + 5 + i * 0.33, K.wood(0.5 + 0.15 * i, 900 + 200 * i), pan=0.4)
        if loud or 72 <= b < 120:
            S.add('drum', b, K.taiko(1.0 if loud else 0.7, 64, 0.3)); S.add('drum', b + 3, K.taiko(0.6 if loud else 0.4, 80, 0.2))
            if loud: S.add('drum', b + 5, K.taiko(0.4, 80, 0.16))
    for b in (72, 120, 168, 216): S.add('fx', b, K.crash(0.6)); S.add('fx', b - 6, K.swell(S.sec(6), 0.8))
    return S

# ================================================================ Boss 3: der Lavadrache – das Hauptthema in voller Besetzung
def boss3():
    S = Song('boss3', 144, 4, 48, seed=83, t60=2.3, target=-14.3); K = S.kit
    S.track('ost', -21.5, 0.2); S.track('ost2', -24.5, 0.25, 0.25); S.track('drum', -19.5, 0.18); S.track('snare', -24.5, 0.25, 0.15); S.track('timp', -22.5, 0.25)
    S.track('trp', -19, 0.3, 0.12); S.track('horn', -20.5, 0.32, -0.15); S.track('viol', -20.5, 0.4); S.track('choir', -23, 0.5); S.track('low', -22, 0.25)
    S.track('bell', -24.5, 0.5); S.track('fx', -24.5, 0.35); S.track('boom', -25.5, 0.25)
    Ac = chords(THEME_CH); Bc = chords(THEME_B_CH); Cc = chords("Dm:4 | Eb:4 | Dm:4 | Eb:4 | Gm:4 | A:4 | Bb:4 | A:4")
    Ic = chords("Dm:4 | Dm:4 | Dm:4 | Dm:4"); Oc = chords("Dm:4 | Bb:4 | Gm:4 | A:4")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Cc), (144, Ac), (176, Oc)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    vol = lambda b: (0.5 + 0.5 * b / 16 if b < 16 else 1.0 if b < 80 else 0.8 if b < 112 else 0.0 if b < 136 else 0.6 + 0.4 * (b - 136) / 8 if b < 144 else 1.0 if b < 176 else 0.9)
    # Ostinato: Achtel mit Betonung 3+3+2, in den vollen Teilen zusätzlich Sechzehntel der Bratschen
    for bar in range(48):
        for i in range(8):
            b = bar * 4 + i * 0.5; v = vol(b)
            if v <= 0: continue
            c = chord_at(allc, b); r = root(c, 38); acc = i in (0, 3, 6)
            S.add('ost', b, K.spicc(r + (12 if acc else 0), (1.0 if acc else 0.6) * v, 0.12), human=0.003)
    for bar in list(range(12, 20)) + list(range(36, 44)):
        for i in range(16):
            b = bar * 4 + i * 0.25; lad = chord_at(allc, b).ladder(57); S.add('ost2', b, K.spicc(lad[[0, 2, 1, 2][i % 4]], 0.7 if i % 4 == 0 else 0.5, 0.07), human=0.002)
    tab = {'lo': lambda v: K.taiko(v, 66, 0.28), 'hi': lambda v: K.taiko(v, 104, 0.15)}
    for bar in range(1, 48):
        for i in range(8):
            b = bar * 4 + i * 0.5; v = vol(b)
            if v <= 0: continue
            acc = i in (0, 3, 6); S.add('drum', b, tab['lo' if acc else 'hi']((1.0 if acc else 0.32) * v * S.rng.uniform(0.9, 1.05)), human=0.003)
    for bar in (11, 19, 27, 43):   # Wirbel der kleinen Trommel in die nächsten Abschnitte
        for i in range(8): S.add('snare', bar * 4 + 2 + i * 0.25, K.snare(0.35 + 0.08 * i), human=0.002)
    for b in (16, 48, 80, 144): S.add('boom', b, K.boom(1.0)); S.add('fx', b, K.crash(0.7))
    for b in (16, 48, 144): S.add('fx', b - 4, K.swell(S.sec(4), 0.9))
    # A: Trompeten und Hörner mit dem Hauptthema
    th = mel(THEME, 4)
    sus(S, 'trp', at(tr(th, -12), 16), K.brass, 0.85, bright=1.25, attack=0.04); sus(S, 'horn', at(tr(th, -24), 16), K.brass, 0.75, bright=0.85)
    sus(S, 'trp', at(tr(th, -12), 48), K.brass, 0.9, bright=1.25, attack=0.04); sus(S, 'horn', at(tr(th, -24), 48), K.brass, 0.8, bright=0.85)
    counter = "A5:4 | G5:2 A5:2 | A5:2 Bb5:1 C6:1 | C6:4 | D6:3 E6:1 | F6:2 D6:2 | E6:2 E6:2 | D6:4"
    sus(S, 'viol', at(mel(counter, 4), 48), K.strings, 0.75, attack=0.12, release=0.35)
    pad(S, 'choir', [(b + 48, d, c) for b, d, c in Ac], K.choir, 57, 3, 0.7, vowel='ah')
    hit(S, 'timp', [(b + 48, 1, root(c, 38)) for b, d, c in Ac], K.timp, 0.8)
    # B: Streicher singen den zweiten Gedanken über Chor und Blechfläche
    sus(S, 'viol', at(mel(THEME_B, 4), 80), K.strings, 0.9, attack=0.1, release=0.35); sus(S, 'viol', at(tr(mel(THEME_B, 4), -12), 80), K.strings, 0.6, attack=0.1, release=0.35)
    pad(S, 'choir', [(b + 80, d, c) for b, d, c in Bc], K.choir, 57, 3, 0.75, vowel='ah')
    pad(S, 'horn', [(b + 80, d, c) for b, d, c in Bc], K.brass, 53, 2, 0.5, bright=0.7)
    hit(S, 'timp', [(b + 80, 1, root(c, 38)) for b, d, c in Bc], K.timp, 0.7)
    # C: Atemholen – tiefes Blech, Glocke, Paukenwirbel, dann baut sich alles wieder auf
    sus(S, 'low', roots([(b + 112, d, c) for b, d, c in Cc], 26, [(0, 4, 0)]), K.brass, 0.85, bright=0.65)
    sus(S, 'low', roots([(b + 112, d, c) for b, d, c in Cc], 38, [(0, 4, 0)]), K.brass, 0.6, bright=0.75)
    pad(S, 'choir', [(b + 112, d, c) for b, d, c in Cc], K.choir, 55, 3, 0.6, vowel='oo')
    for i in range(6): S.add('bell', 112 + i * 4, K.tubular(50 if i % 2 == 0 else 51, 0.8)); S.add('boom', 112 + i * 4, K.boom(0.6))
    S.add('fx', 112, K.gong(0.9)); S.add('timp', 128, K.roll(38, S.sec(8), 0.1, 0.5)); S.add('timp', 136, K.roll(45, S.sec(8), 0.3, 1.0)); S.add('fx', 136, K.swell(S.sec(8), 1.0))
    sus(S, 'viol', at(mel("D5:4 | Eb5:4 | D5:4 | Eb5:4 | G5:4 | A5:4 | Bb5:4 | C#6:4", 4), 112), K.strings, 0.6, attack=0.4, release=0.5, dyn=ramp(112, 144, 0.6, 1.2))
    # A'': alles zusammen, Trompeten eine Oktave höher
    sus(S, 'trp', at(th, 144), K.brass, 0.85, bright=1.2, attack=0.04); sus(S, 'trp', at(tr(th, -12), 144), K.brass, 0.9, bright=1.25, attack=0.04); sus(S, 'horn', at(tr(th, -24), 144), K.brass, 0.85, bright=0.9)
    sus(S, 'viol', at(mel(counter, 4), 144), K.strings, 0.8, attack=0.12, release=0.35)
    pad(S, 'choir', [(b + 144, d, c) for b, d, c in Ac], K.choir, 57, 3, 0.8, vowel='ah')
    hit(S, 'timp', [(b + 144 + o, 1, root(c, 38)) for b, d, c in Ac for o in (0, 1.5) if o < d], K.timp, 0.85)
    # Schluss: Akkordschläge, die in den Anfang zurückführen
    for b, d, c in [(x[0] + 176, x[1], x[2]) for x in Oc]:
        for off, v in ((0, 1.0), (2.5, 0.75)):
            for m in c.near(57, 3): S.add('trp', b + off, K.brass(m, S.sec(0.9), 0.8 * v, bright=1.1, attack=0.03), human=0.003)
            S.add('timp', b + off, K.timp(root(c, 38), 0.9 * v)); S.add('low', b + off, K.brass(root(c, 26), S.sec(1.2), 0.8 * v, bright=0.7), human=0.003)
    return S

# ================================================================ Pause: ruhig und schwebend
def pause():
    S = Song('pause', 60, 4, 16, seed=97, t60=3.6, damp=3800, target=-19.5); K = S.kit
    S.track('pad', -23, 0.5); S.track('choir', -27, 0.6); S.track('harp', -25, 0.45, -0.3); S.track('cel', -22.5, 0.6, 0.25)
    ch = chords("Dm9:8 Bbmaj7:8 Fmaj7:8 Cadd9:8 Dm9:8 Bbmaj7:8 Gm7:8 A7sus4:8")
    pad(S, 'pad', ch, K.strings, 60, 4, 0.6, attack=1.6, release=2.4, bright=0.55)
    sus(S, 'pad', roots(ch, 38, [(0, 8, 0)]), K.strings, 0.55, attack=1.2, release=2.0, bright=0.4)
    pad(S, 'choir', ch, K.choir, 55, 3, 0.6, vowel='oo', attack=1.5, release=2.5)
    hit(S, 'harp', [(b + i, 1, c.ladder(45)[k]) for b, d, c in ch for i, k in enumerate((0, 2, 3, 4))], K.pluck, 0.5, decay=1.3)
    m = "r:2 D5:2 | A5:3 r:1 | r:2 F5:2 | D5:3 r:1 | r:2 E5:2 | C5:2 A4:2 | r:2 G5:2 | E5:3 r:1 | r:2 D5:2 | A5:2 C6:2 | r:2 A5:2 | F5:3 r:1 | r:2 Bb5:2 | G5:2 D5:2 | r:2 E5:2 | D5:2 A4:2"
    hit(S, 'cel', mel(m, 4), K.celesta, 0.7)
    return S

# ================================================================ Ende: feierlich und nachdenklich
def ende():
    S = Song('ende', 72, 4, 20, seed=101, t60=2.9, target=-17.5); K = S.kit
    S.track('pad', -24, 0.45); S.track('bass', -25, 0.15); S.track('harp', -23.5, 0.35, -0.25); S.track('horn', -19.5, 0.36); S.track('flute', -20.5, 0.38, 0.2)
    S.track('viol', -22, 0.42); S.track('choir', -25, 0.5); S.track('cello', -21, 0.4, -0.15); S.track('timp', -25, 0.25); S.track('bell', -26, 0.5); S.track('fx', -28, 0.4)
    P1c = chords("Dm:4 | Bb:4 | F:4 | C:4 | Dm:4 | Bb:4 | C:4 | Dm:4"); P2c = chords("F:4 | C/E:4 | Dm:4 | Bb:4 | F:4 | C:4 | Bb:2 C:2 | F:4"); Tc = chords("Dm:4 | Bb:4 | Gm:4 | A:4")
    allc = P1c + [(b + 32, d, c) for b, d, c in P2c] + [(b + 64, d, c) for b, d, c in Tc]
    pad(S, 'pad', allc, K.strings, 60, 3, 0.6, attack=0.7, release=1.0, bright=0.7)
    sus(S, 'bass', roots(allc, 36, [(0, 4, 0)]), K.strings, 0.6, attack=0.4, release=0.8, bright=0.45)
    hit(S, 'harp', arp([x for x in allc if x[0] < 32], [0, 2, 3, 4], 1, 38), K.pluck, 0.55, damp=True, decay=1.2)
    hit(S, 'harp', arp([x for x in allc if x[0] >= 32], HARP8, 0.5, 38), K.pluck, 0.5, damp=True, decay=1.1, dyn=lambda b: 1.0 if b < 64 else 0.8)
    sus(S, 'horn', mel("D4:2 A4:2 | G4:1 F4:1 D4:2 | C4:2 F4:2 | E4:3 r:1 | D4:2 A4:2 | Bb4:1 A4:1 F4:2 | G4:2 E4:2 | D4:4", 4), K.brass, 0.75, bright=0.7, attack=0.1)
    P2 = "A5:2 C6:2 | G5:3 E5:1 | F5:2 A5:2 | D5:3 r:1 | A5:2 C6:2 | C6:1 D6:1 E6:2 | D6:2 E6:2 | F6:4"
    sus(S, 'flute', at(mel(P2, 4), 32), K.flute, 0.8); sus(S, 'viol', at(tr(mel(P2, 4), -12), 32), K.strings, 0.7, attack=0.15, release=0.5)
    pad(S, 'choir', [(b + 32, d, c) for b, d, c in P2c], K.choir, 57, 3, 0.6, vowel='ah')
    S.add('timp', 28, K.roll(41, S.sec(4), 0.1, 0.5)); S.add('timp', 32, K.timp(41, 0.8)); S.add('bell', 32, K.tubular(53, 0.7)); S.add('fx', 28, K.swell(S.sec(4), 0.7))
    sus(S, 'cello', at(mel("D4:4 | D4:2 F4:2 | G4:2 Bb4:2 | A4:4", 4), 64), K.solo, 0.75, bright=0.7, attack=0.12)
    return S


# ================================================================ Ebene 3, Frostschloss: Gletschertal – Celesta, Harfe, Flöte über Streicherflächen (e-Moll)
def frost_1():
    S = Song('frost_1', 84, 4, 40, seed=131, t60=3.0, damp=7200, target=-17.0); K = S.kit
    S.track('cel', -22.5, 0.55, 0.25); S.track('harp', -24, 0.4, -0.25); S.track('pad', -24, 0.5); S.track('bass', -26, 0.18); S.track('flute', -19.5, 0.42, 0.1)
    S.track('glock', -26, 0.6, 0.3); S.track('choir', -26, 0.6); S.track('viol', -21.5, 0.45, -0.1); S.track('drum', -25, 0.25); S.track('fx', -28, 0.5)
    Ic = chords("Em9:4 | Cmaj7:4 | Em9:4 | Cmaj7:4"); Ac = chords("Em:4 | C:4 | G:4 | D:4 | Em:4 | C:4 | Am7:4 | B7sus4:4")
    Bc = chords("Cmaj7:4 | G:4 | D:4 | Em:4 | Cmaj7:4 | G:4 | Am7:4 | B7sus4:4"); Oc = chords("Em9:4 | Cmaj7:4 | Em9:4 | Em9:4")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Bc), (144, Oc)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    vol = lambda b: 0.7 if b < 16 else 1.0 if b < 144 else 0.85 - 0.35 * (b - 144) / 16
    hit(S, 'cel', arp(allc, [0, 2, 3, 4, 5, 4, 3, 2], 0.5, 64), K.celesta, 0.42, dyn=vol)
    hit(S, 'harp', arp([x for x in allc if x[0] >= 16], [0, 2, 3, 4], 1, 40), K.pluck, 0.5, damp=True, decay=1.3, dyn=vol)
    pad(S, 'pad', allc, K.strings, 60, 3, 0.55, attack=1.0, release=1.4, bright=0.55)
    sus(S, 'bass', roots(allc, 36, [(0, 4, 0)]), K.strings, 0.6, attack=0.6, release=1.0, bright=0.4)
    A = "E5:2 G5:1 F#5:1 | E5:3 B4:1 | D5:2 E5:1 D5:1 | B4:3 r:1 | E5:2 G5:1 A5:1 | B5:3 G5:1 | A5:2 G5:1 E5:1 | F#5:4"
    B = "G5:2 B5:2 | A5:3 F#5:1 | F#5:2 A5:2 | G5:3 E5:1 | G5:2 B5:2 | D6:3 B5:1 | C6:2 B5:1 A5:1 | B5:4"
    sus(S, 'flute', at(mel(A, 4), 16), K.flute, 0.75); sus(S, 'flute', at(mel(A, 4), 48), K.flute, 0.6); sus(S, 'viol', at(tr(mel(A, 4), -12), 48), K.strings, 0.6, attack=0.18, release=0.5)
    for s in (80, 112):
        sus(S, 'viol', at(mel(B, 4), s), K.strings, 0.75 if s == 80 else 0.85, attack=0.15, release=0.5)
        pad(S, 'choir', [(b + s, d, c) for b, d, c in Bc], K.choir, 57, 3, 0.55, vowel='oo', attack=1.0)
        hit(S, 'glock', at(mel("B5:1 r:3 | D6:1 r:3 | A5:1 r:3 | G5:1 r:3 | B5:1 r:3 | D6:1 r:3 | E6:1 r:3 | F#6:1 r:3", 4), s), K.glock, 0.5)
    sus(S, 'flute', at(mel(A, 4), 112), K.flute, 0.45)
    # leise Rahmentrommel im zweiten Teil, wie Schritte im Schnee
    drums(S, 'drum', 80, 16, [(0, 0.8, 'd'), (2, 0.5, 't'), (2.5, 0.35, 't')], {'d': lambda v: K.frame(v), 't': lambda v: K.frame(v, tip=True)}, vel=0.7)
    for b in (16, 80, 144): S.add('fx', b - 4, K.swell(S.sec(4), 0.6, lo=4000))
    return S

# ================================================================ Ebene 3: Polarlicht – ruhig und schwebend, Chor, Cello, Glocken (h-Moll)
def frost_2():
    S = Song('frost_2', 66, 4, 32, seed=137, t60=3.6, damp=6000, target=-18.5); K = S.kit
    S.track('pad', -23.5, 0.55); S.track('choir', -25.5, 0.65); S.track('cel', -23, 0.6, -0.25); S.track('cello', -21, 0.45, 0.15); S.track('bell', -27, 0.6, 0.2); S.track('harp', -25, 0.45, -0.3); S.track('fx', -29, 0.5)
    ch = chords("Bm9:8 Gmaj7:8 Dmaj7:8 A7sus4:8 Bm9:8 Em9:8 Gmaj7:8 F#7sus4:4 F#7:4")
    allc = ch + [(b + 64, d, c) for b, d, c in ch]
    pad(S, 'pad', allc, K.strings, 61, 4, 0.55, attack=1.8, release=2.6, bright=0.5)
    sus(S, 'pad', roots(allc, 35, [(0, 8, 0)]), K.strings, 0.5, attack=1.4, release=2.0, bright=0.35)
    pad(S, 'choir', allc, K.choir, 57, 3, 0.55, vowel='oo', attack=1.8, release=2.6)
    m = "r:2 F#5:2 | B5:3 r:1 | r:2 A5:2 | F#5:3 r:1 | r:2 D6:2 | C#6:2 A5:2 | r:2 E5:2 | F#5:3 r:1 | r:2 B5:2 | D6:2 F#6:2 | r:2 E6:2 | B5:3 r:1 | r:2 D6:2 | B5:2 G5:2 | r:2 A#5:2 | F#5:4"
    hit(S, 'cel', mel(m, 4), K.celesta, 0.6); hit(S, 'cel', at(mel(m, 4), 64), K.celesta, 0.45)
    hit(S, 'harp', [(b + i * 2, 2, c.ladder(47)[k]) for b, d, c in allc for i, k in enumerate((0, 2, 3, 2))], K.pluck, 0.42, decay=1.6)
    sus(S, 'cello', at(mel("B3:4 | D4:2 C#4:2 | A3:4 | F#3:4 | B3:4 | E4:2 D4:2 | D4:2 E4:2 | F#4:4 | G4:4 | F#4:2 E4:2 | D4:4 | A3:4 | B3:4 | G3:2 A3:2 | C#4:4 | B3:4", 4), 64), K.solo, 0.65, bright=0.6, attack=0.2)
    for i in range(8): S.add('bell', i * 16, K.tubular(59 if i % 2 == 0 else 54, 0.45))
    S.add('fx', 60, K.swell(S.sec(4), 0.6, lo=3500))
    return S

# ================================================================ Boss Ebene 3: Hrimgar, der Frostkoloss – treibend, eisige Glocken über Taiko und Blech (cis-Moll)
def frostboss():
    S = Song('frostboss', 148, 4, 48, seed=149, t60=1.9, target=-15.0); K = S.kit
    S.track('ost', -21, 0.18); S.track('drum', -19.5, 0.16); S.track('brass', -19.5, 0.28, -0.1); S.track('viol', -21.5, 0.38, 0.1); S.track('choir', -24.5, 0.45)
    S.track('glock', -24, 0.45, 0.3); S.track('bell', -26, 0.45); S.track('fx', -26, 0.35); S.track('boom', -25, 0.25); S.track('rumble', -31, 0.1)
    Ac = chords("C#m:4 | C#m:4 | A:4 | B:4 | C#m:4 | C#m:4 | D:4 | G#7sus4:2 G#7:2"); Bc = chords("A:4 | E:4 | B:4 | C#m:4 | A:4 | E:4 | D:4 | G#7:4")
    Ic = chords("C#m:4 | C#m:4 | C#m:4 | G#7sus4:4")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Ac), (144, Bc), (176, Ic)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    S.add_loop('rumble', lambda n: np.stack([K.rumble(n / SR, 1.0, hi=100), K.rumble(n / SR, 1.0, hi=100)]))
    vol = lambda b: 0.55 + 0.45 * b / 16 if b < 16 else 1.0 if b < 176 else 0.9 - 0.3 * (b - 176) / 16
    for b, d, c in allc:
        r = root(c, 37); riff = [0, 12, 0, 7, 0, 12, 10, 7]
        for i in range(int(d * 2)): S.add('ost', b + i * 0.5, K.spicc(r + riff[i % 8], (1.0 if i % 2 == 0 else 0.65) * vol(b), 0.12), human=0.003)
    tab = {'lo': lambda v: K.taiko(v, 64, 0.3), 'hi': lambda v: K.taiko(v, 110, 0.14), 's': lambda v: K.snare(v * 0.6)}
    base = [(0, 1.0, 'lo'), (1, 0.5, 'hi'), (1.5, 0.6, 'lo'), (2, 0.9, 'lo'), (3, 0.6, 's'), (3.5, 0.5, 'hi')]
    fill = [(0, 1.0, 'lo'), (1, 0.5, 'hi'), (1.5, 0.6, 'lo'), (2, 0.9, 'lo'), (2.5, 0.6, 'hi'), (3, 0.7, 's'), (3.25, 0.6, 'hi'), (3.5, 0.75, 'hi'), (3.75, 0.9, 'lo')]
    for bar in range(4, 44): b = bar * 4; drums(S, 'drum', b, 1, fill if bar % 4 == 3 else base, tab, vel=vol(b))
    for b in (16, 48, 80, 112, 144, 176): S.add('boom', b, K.boom(1.0)); S.add('fx', b, K.crash(0.6))
    Am = "C#4:3 D#4:1 | E4:2 C#4:2 | A3:3 B3:1 | B3:4 | C#4:3 D#4:1 | E4:2 G#4:2 | F#4:2 A4:2 | G#4:4"
    Bm = "E5:2 C#5:2 | B4:3 G#4:1 | F#4:2 A4:2 | G#4:4 | E5:2 C#5:2 | B4:3 E5:1 | D5:2 F#5:2 | G#5:4"
    sus(S, 'brass', at(mel(Am, 4), 16), K.brass, 0.85, bright=0.9); sus(S, 'brass', at(mel(Am, 4), 48), K.brass, 0.9, bright=1.0); sus(S, 'viol', at(tr(mel(Am, 4), 12), 48), K.strings, 0.65, attack=0.08, release=0.3)
    sus(S, 'brass', at(mel(Am, 4), 112), K.brass, 0.95, bright=1.05); sus(S, 'viol', at(tr(mel(Am, 4), 12), 112), K.strings, 0.7, attack=0.08, release=0.3)
    for s in (80, 144):
        sus(S, 'viol', at(mel(Bm, 4), s), K.strings, 0.85, attack=0.1, release=0.35)
        pad(S, 'choir', [(b + s, d, c) for b, d, c in Bc], K.choir, 57, 3, 0.75, vowel='ah')
        sus(S, 'brass', roots([(b + s, d, c) for b, d, c in Bc], 37, [(0, 4, 0)]), K.brass, 0.6, bright=0.7)
    # eisige Läufe der Glocken über allem
    for s in range(16, 176, 8):
        c = chord_at(allc, s); lad = c.ladder(76)
        hit(S, 'glock', [(s + 4 + i * 0.25, 0.25, lad[i]) for i in range(6)], K.glock, 0.5, dyn=vol)
    for i in range(6): S.add('bell', 16 + i * 32, K.tubular(49, 0.7))
    return S

# ================================================================ Ebene 4: Sandmeer – Oud-Zupfen, Rohrblatt, Rahmentrommel über einem Bordun (E, Hidschas-Färbung)
def wueste_1():
    S = Song('wueste_1', 92, 4, 40, seed=211, t60=2.6, damp=6500, target=-17.0); K = S.kit
    S.track('oud', -22, 0.35, -0.2); S.track('reed', -19.5, 0.42, 0.15); S.track('drone', -27, 0.5); S.track('pad', -25, 0.55); S.track('drum', -22.5, 0.22); S.track('shk', -29, 0.2, 0.3)
    S.track('viol', -22, 0.45, -0.1); S.track('fx', -29, 0.5)
    Ac = chords("E:4 | F:4 | E:4 | Dm:4 | E:4 | F:4 | G:2 F:2 | E:4"); Bc = chords("Am:4 | G:4 | F:4 | E:4 | Am:4 | Dm:4 | F:2 G:2 | E:4")
    Ic = chords("E:4 | E:4 | F:4 | E:4")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Ac), (144, Ic)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    vol = lambda b: 0.7 if b < 16 else 1.0 if b < 144 else 0.85 - 0.35 * (b - 144) / 16
    S.add_loop('drone', lambda n: np.stack([K.rumble(n / SR, 0.25, hi=220), K.rumble(n / SR, 0.25, hi=220)]))
    sus(S, 'drone', [(b, 16, 40) for b in range(0, 160, 16)], K.drone, 0.55)
    hit(S, 'oud', arp(allc, [0, 1, 2, 1, 0, 2, 1, 2], 0.5, 52), K.pluck, 0.5, damp=True, decay=0.7, dyn=vol)
    pad(S, 'pad', allc, K.strings, 57, 3, 0.45, attack=1.0, release=1.4, bright=0.5)
    A = "E5:1 F5:1 G#5:2 | A5:2 G#5:1 F5:1 | E5:3 r:1 | D5:1 E5:1 F5:2 | G#5:2 A5:1 B5:1 | C6:2 B5:1 A5:1 | G#5:1 A5:1 F5:2 | E5:4"
    B = "A5:2 C6:2 | B5:1 A5:1 G5:2 | F5:2 A5:2 | G#5:3 r:1 | A5:1 B5:1 C6:2 | D6:2 C6:1 A5:1 | F5:2 G5:2 | G#5:4"
    sus(S, 'reed', at(mel(A, 4), 16), K.reed, 0.75); sus(S, 'reed', at(mel(A, 4), 48), K.reed, 0.7); sus(S, 'viol', at(tr(mel(A, 4), -12), 48), K.strings, 0.55, attack=0.15, release=0.5)
    sus(S, 'viol', at(mel(B, 4), 80), K.strings, 0.75, attack=0.12, release=0.5); sus(S, 'reed', at(mel(B, 4), 80), K.reed, 0.5)
    sus(S, 'reed', at(mel(A, 4), 112), K.reed, 0.8)
    tab = {'d': lambda v: K.frame(v), 't': lambda v: K.frame(v, tip=True)}
    drums(S, 'drum', 16, 32, [(0, 1.0, 'd'), (1.5, 0.55, 't'), (2, 0.8, 'd'), (3, 0.6, 't'), (3.5, 0.45, 't')], tab, vel=0.8)
    for b in range(16, 144, 1): S.add('shk', b + 0.5, K.shaker(0.35), human=0.004)
    for b in (16, 80, 144): S.add('fx', b - 4, K.swell(S.sec(4), 0.55, lo=3000))
    return S

# ================================================================ Ebene 4: Grabkammer – Stille unter dem Sand, Chor, tiefe Streicher, Tropfen, Gong (a-Moll)
def wueste_2():
    S = Song('wueste_2', 64, 4, 32, seed=223, t60=4.2, damp=5200, target=-18.5); K = S.kit
    S.track('pad', -23.5, 0.6); S.track('choir', -25.5, 0.65); S.track('cello', -21, 0.45, 0.15); S.track('drip', -27, 0.7, -0.3); S.track('gong', -26, 0.6); S.track('oud', -24, 0.4, -0.2); S.track('fx', -29, 0.5)
    ch = chords("Am:8 Bb:8 Am:8 E7:8 Dm:8 Bb:8 Am:8 E7:8")
    allc = ch + [(b + 64, d, c) for b, d, c in ch]
    pad(S, 'pad', allc, K.strings, 57, 4, 0.55, attack=2.0, release=2.6, bright=0.45)
    sus(S, 'pad', roots(allc, 33, [(0, 8, 0)]), K.strings, 0.5, attack=1.4, release=2.0, bright=0.3)
    pad(S, 'choir', allc, K.choir, 55, 3, 0.5, vowel='oo', attack=2.0, release=2.6)
    sus(S, 'cello', at(mel("A3:4 | C4:2 B3:2 | Bb3:4 | A3:4 | E4:4 | D4:2 C4:2 | B3:4 | G#3:4 | A3:4 | F4:2 E4:2 | D4:4 | Bb3:4 | A3:4 | C4:2 B3:2 | G#3:4 | E3:4", 4), 64), K.solo, 0.6, bright=0.55, attack=0.25)
    hit(S, 'oud', [(b + i * 2, 2, c.ladder(45)[k]) for b, d, c in allc for i, k in enumerate((0, 2, 1, 2))], K.pluck, 0.35, decay=1.4)
    for i in range(40): S.add('drip', i * 3.2 + (i % 3) * 0.7, K.drip(0.5, f=1200 + (i * 173) % 900))
    for i in range(4): S.add('gong', i * 32, K.gong(0.6))
    S.add('fx', 60, K.swell(S.sec(4), 0.6, lo=2500))
    return S

# ================================================================ Boss Ebene 4: Kheret, der Skarabäuskönig – treibendes Ostinato, Taiko, Blech, Tamburin (e, Hidschas)
def wuestenboss():
    S = Song('wuestenboss', 140, 4, 48, seed=239, t60=1.8, target=-15.0); K = S.kit
    S.track('ost', -21, 0.18); S.track('drum', -19.5, 0.16); S.track('brass', -19.5, 0.28, -0.1); S.track('reed', -21, 0.3, 0.15); S.track('choir', -24.5, 0.45)
    S.track('tamb', -26, 0.2, 0.3); S.track('fx', -26, 0.35); S.track('boom', -25, 0.25); S.track('rumble', -31, 0.1)
    Ac = chords("E:4 | E:4 | F:4 | E:4 | E:4 | E:4 | Dm:4 | F:2 E:2"); Bc = chords("Am:4 | G:4 | F:4 | E:4 | Am:4 | G:4 | F:4 | E:4")
    Ic = chords("E:4 | E:4 | E:4 | F:2 E:2")
    sect = [(0, Ic), (16, Ac), (48, Ac), (80, Bc), (112, Ac), (144, Bc), (176, Ic)]
    allc = [(b + s, d, c) for s, ch in sect for b, d, c in ch]
    S.add_loop('rumble', lambda n: np.stack([K.rumble(n / SR, 1.0, hi=100), K.rumble(n / SR, 1.0, hi=100)]))
    vol = lambda b: 0.55 + 0.45 * b / 16 if b < 16 else 1.0 if b < 176 else 0.9 - 0.3 * (b - 176) / 16
    for b, d, c in allc:
        rr = root(c, 40); riff = [0, 1, 4, 1, 0, 7, 5, 4]
        for i in range(int(d * 2)): S.add('ost', b + i * 0.5, K.spicc(rr + riff[i % 8], (1.0 if i % 2 == 0 else 0.65) * vol(b), 0.12), human=0.003)
    tab = {'lo': lambda v: K.taiko(v, 64, 0.3), 'hi': lambda v: K.taiko(v, 110, 0.14), 's': lambda v: K.snare(v * 0.6)}
    base = [(0, 1.0, 'lo'), (1, 0.5, 'hi'), (1.5, 0.6, 'lo'), (2, 0.9, 'lo'), (3, 0.6, 's'), (3.5, 0.5, 'hi')]
    fill = [(0, 1.0, 'lo'), (1, 0.5, 'hi'), (1.5, 0.6, 'lo'), (2, 0.9, 'lo'), (2.5, 0.6, 'hi'), (3, 0.7, 's'), (3.25, 0.6, 'hi'), (3.5, 0.75, 'hi'), (3.75, 0.9, 'lo')]
    for bar in range(4, 44): b = bar * 4; drums(S, 'drum', b, 1, fill if bar % 4 == 3 else base, tab, vel=vol(b))
    for b in range(16, 176, 1): S.add('tamb', b + 0.5, K.tamb(0.4), human=0.004)
    for b in (16, 48, 80, 112, 144, 176): S.add('boom', b, K.boom(1.0)); S.add('fx', b, K.crash(0.6))
    Am = "E4:3 F4:1 | G#4:2 E4:2 | F4:3 E4:1 | D4:4 | E4:3 F4:1 | G#4:2 B4:2 | A4:2 F4:2 | G#4:4"
    Bm = "A4:2 C5:2 | B4:3 G4:1 | A4:2 F4:2 | G#4:4 | A4:2 C5:2 | D5:3 B4:1 | C5:2 A4:2 | G#4:4"
    sus(S, 'brass', at(mel(Am, 4), 16), K.brass, 0.85, bright=0.9); sus(S, 'brass', at(mel(Am, 4), 48), K.brass, 0.9, bright=1.0); sus(S, 'reed', at(tr(mel(Am, 4), 12), 48), K.reed, 0.6)
    sus(S, 'brass', at(mel(Am, 4), 112), K.brass, 0.95, bright=1.05); sus(S, 'reed', at(tr(mel(Am, 4), 12), 112), K.reed, 0.65)
    for s in (80, 144):
        sus(S, 'reed', at(tr(mel(Bm, 4), 12), s), K.reed, 0.7)
        pad(S, 'choir', [(b + s, d, c) for b, d, c in Bc], K.choir, 57, 3, 0.75, vowel='ah')
        sus(S, 'brass', roots([(b + s, d, c) for b, d, c in Bc], 40, [(0, 4, 0)]), K.brass, 0.6, bright=0.7)
    return S

SONGS = {f.__name__: f for f in (menu, hub, stage1, stage2, stage3, boss1, boss2, boss3, pause, ende, frost_1, frost_2, frostboss, wueste_1, wueste_2, wuestenboss)}

if __name__ == '__main__':
    args = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, '..', '..', 'v2', 'assets', 'music'); wav = None
    if '--out' in args: i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    if '--wav' in args: i = args.index('--wav'); wav = args[i + 1]; del args[i:i + 2]
    os.makedirs(out, exist_ok=True); wav = wav or out
    for name in (args or list(SONGS)):
        x = SONGS[name]().render()
        w = os.path.join(wav, f'mu_{name}.wav'); write_wav(w, x)
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', w, '-c:a', 'libvorbis', '-q:a', '3.2', os.path.join(out, name + '.ogg')], check=True)
        if wav == out: os.remove(w)
