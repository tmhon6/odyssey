"""Make the placeholder chiptune sounds and music in assets/sfx.

Run from the repo root:  python tools/make_sounds.py
Needs ffmpeg on the PATH to turn the WAV files into OGG (what the web build
plays best). All melodies here are original placeholders.
"""
import math
import os
import random
import shutil
import struct
import subprocess
import wave

RATE = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")

NOTES = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3,
         "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}


def freq(note):
    name, octave = note[:-1], int(note[-1])
    return 440.0 * 2 ** ((NOTES[name] + (octave - 4) * 12) / 12)


def wave_sample(kind, phase):
    p = phase % 1.0
    if kind == "square":
        return 1.0 if p < 0.5 else -1.0
    if kind == "pulse":
        return 1.0 if p < 0.25 else -1.0
    if kind == "tri":
        return 4 * abs(p - 0.5) - 1
    if kind == "saw":
        return 2 * p - 1
    return 0.0


def tone(f0, dur, kind="square", vol=0.3, f1=None, attack=0.005, release=0.05):
    n = int(dur * RATE)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / RATE
        f = f0 if f1 is None else f0 + (f1 - f0) * (i / n)
        phase += f / RATE
        env = 1.0
        if t < attack:
            env = t / attack
        elif t > dur - release:
            env = max(0.0, (dur - t) / release)
        out.append(wave_sample(kind, phase) * vol * env)
    return out


def noise(dur, vol=0.3, decay=True):
    n = int(dur * RATE)
    out = []
    v = 0.0
    for i in range(n):
        if i % 3 == 0:
            v = random.uniform(-1, 1)
        env = (1 - i / n) if decay else 1
        out.append(v * vol * env)
    return out


def silence(dur):
    return [0.0] * int(dur * RATE)


def cat(*parts):
    out = []
    for p in parts:
        out += p
    return out


def mix(*tracks):
    n = max(len(t) for t in tracks)
    out = [0.0] * n
    for t in tracks:
        for i, v in enumerate(t):
            out[i] += v
    return out


def seq(pattern, step, kind="square", vol=0.2, gate=0.85):
    """pattern: space-separated notes like 'C5 E5 - G5', '-' is a rest,
    '=' holds the previous note one more step."""
    toks = pattern.split()
    out = []
    i = 0
    while i < len(toks):
        tok = toks[i]
        length = 1
        while i + length < len(toks) and toks[i + length] == "=":
            length += 1
        d = step * length
        if tok == "-":
            out += silence(d)
        else:
            out += tone(freq(tok), d * gate, kind, vol, release=0.03) + silence(d * (1 - gate))
        i += length
    return out


def save(name, samples):
    os.makedirs(OUT, exist_ok=True)
    wav_path = os.path.join(OUT, name + ".ogg")
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        frames = b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples)
        w.writeframes(frames)
    if shutil.which("ffmpeg"):
        ogg_path = os.path.join(OUT, name + ".ogg")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path,
                        "-c:a", "libvorbis", "-q:a", "3", ogg_path], check=True)
        os.remove(wav_path)


def sound_effects():
    save("blip", tone(880, 0.04, "pulse", 0.2))
    save("select", cat(tone(660, 0.05, "square", 0.25), tone(990, 0.08, "square", 0.25)))
    save("back", cat(tone(660, 0.05, "square", 0.2), tone(440, 0.08, "square", 0.2)))
    save("pick", tone(500, 0.1, "square", 0.25, f1=1000))
    save("drop", tone(600, 0.1, "square", 0.2, f1=300))
    save("pack", cat(tone(523, 0.06, "pulse", 0.25), tone(784, 0.1, "pulse", 0.25)))
    save("deliver", cat(tone(523, 0.07), tone(659, 0.07), tone(784, 0.07), tone(1047, 0.16)))
    save("wrong", cat(tone(220, 0.12, "saw", 0.25), tone(180, 0.18, "saw", 0.25)))
    save("pop", cat(noise(0.04, 0.3), tone(900, 0.08, "square", 0.25, f1=1400)))
    save("honk", cat(tone(233, 0.25, "saw", 0.3), silence(0.06), tone(233, 0.4, "saw", 0.3)))
    save("rhino", cat(noise(0.35, 0.35, decay=False), tone(120, 0.3, "saw", 0.3, f1=60)))
    save("punch", cat(noise(0.05, 0.45), tone(180, 0.06, "square", 0.3, f1=80)))
    save("block", tone(300, 0.06, "pulse", 0.25, f1=250))
    save("hit", cat(noise(0.08, 0.4), tone(200, 0.15, "saw", 0.3, f1=90)))
    save("star", cat(tone(1047, 0.05, "pulse", 0.2), tone(1319, 0.05, "pulse", 0.2),
                     tone(1568, 0.05, "pulse", 0.2), tone(2093, 0.12, "pulse", 0.2)))
    save("starpunch", cat(tone(300, 0.15, "square", 0.3, f1=1200), noise(0.15, 0.45)))
    save("bark", cat(tone(500, 0.06, "saw", 0.3, f1=300), silence(0.05), tone(520, 0.08, "saw", 0.3, f1=280)))
    save("wag", cat(tone(700, 0.05, "tri", 0.3), tone(900, 0.05, "tri", 0.3), tone(1100, 0.1, "tri", 0.3)))
    save("bell", cat(tone(1568, 0.5, "tri", 0.35, release=0.4)))
    save("count", tone(440, 0.12, "pulse", 0.25))
    save("whoosh", noise(0.25, 0.25))
    save("tag", cat(tone(784, 0.05, "square", 0.25), tone(1175, 0.1, "square", 0.25)))
    save("win", cat(seq("C5 E5 G5 C6 = - G5 C6 = =", 0.09, "square", 0.25)))
    save("lose", seq("G4 F#4 F4 E4 = =", 0.14, "tri", 0.3))
    save("type", tone(1200, 0.015, "pulse", 0.12))


def music():
    # Title: a bright little march.
    step = 0.15
    lead = seq("C5 - E5 G5 - E5 C5 - D5 - F5 A5 - F5 D5 - "
               "E5 - G5 C6 - G5 E5 - D5 = B4 G4 C5 = = -", step, "pulse", 0.13)
    bass = seq("C3 = G3 = C3 = G3 = D3 = A3 = D3 = A3 = "
               "E3 = B3 = C3 = G3 = G3 = G3 = C3 = = =", step, "tri", 0.22)
    save("m_title", mix(lead, bass))

    # Morning rush: quick and busy.
    step = 0.11
    lead = seq("E5 G5 A5 G5 E5 G5 A5 C6 B5 A5 G5 E5 D5 E5 G5 - "
               "E5 G5 A5 G5 E5 G5 A5 C6 D6 C6 B5 G5 A5 = = - ", step, "square", 0.11)
    bass = seq(("A2 - A3 - E3 - A3 - G2 - G3 - D3 - G3 - ") * 2, step, "tri", 0.22)
    save("m_morning", mix(lead, bass))

    # Bout: driving, punchy.
    step = 0.1
    lead = seq("A4 - A4 C5 - A4 D5 - C5 - A4 - G4 - A4 - "
               "A4 - A4 C5 - A4 E5 - D5 - C5 - D5 = = - ", step, "pulse", 0.12)
    bass = seq(("A2 A3 A2 A3 " * 4) + ("F2 F3 F2 F3 " * 2) + ("G2 G3 G2 G3 " * 2), step, "tri", 0.22)
    drums = []
    for _ in range(8):
        drums += noise(0.04, 0.12) + silence(0.16) + noise(0.02, 0.08) + silence(0.18)
    save("m_bout", mix(lead, bass, drums))

    # Night: soft and slow, for Appa's questions.
    step = 0.3
    lead = seq("E4 = G4 = A4 = G4 = E4 = D4 = C4 = = = "
               "E4 = G4 = A4 = C5 = B4 = A4 = G4 = = = ", step, "tri", 0.16, gate=0.95)
    bass = seq("C3 = = = A2 = = = F2 = = = G2 = = = "
               "C3 = = = A2 = = = F2 = = = C3 = = = ", step, "tri", 0.12, gate=0.98)
    save("m_night", mix(lead, bass))

    # Lullaby: very slow, music-box style.
    step = 0.42
    lead = seq("G4 E4 C4 E4 G4 = E4 = F4 D4 B3 D4 F4 = D4 = "
               "E4 C4 A3 C4 E4 = D4 = C4 = = = - = = = ", step, "tri", 0.15, gate=0.9)
    bass = seq("C3 = = = = = = = G2 = = = = = = = "
               "A2 = = = = = = = C3 = = = = = = = ", step, "tri", 0.08, gate=0.99)
    save("m_lullaby", mix(lead, bass))


if __name__ == "__main__":
    random.seed(7)
    sound_effects()
    music()
    print("sounds written to", os.path.abspath(OUT))
