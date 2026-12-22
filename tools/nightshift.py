"""Render Night Shift from the game's own recorded instruments and effects.

    python3 tools/nightshift.py path/to/new/render

Requires FFmpeg, NumPy and SciPy. No network, sound banks or random sources.
The 120 BPM chart starts at 20 ms. Bar zero counts in. Bars 1, 9, 17
and 25 cue the four waves. The release past bar 33 keeps the media clock
running until the game has drawn the final frame.
"""
from pathlib import Path
import argparse
import subprocess

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[1] / "media/audio"
RATE = 44100
BEAT = RATE // 2
OFFSET = round(.020 * RATE)
STEPS = 33 * 16
mix = np.zeros((OFFSET + BEAT * 134, 2))


def samples(name, seconds):
    raw = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(ROOT / (name + ".ogg")),
        "-t", str(seconds), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"
    ])
    return np.frombuffer(raw, dtype="<f4").astype("d")


def eq(x, freq, kind="lowpass"):
    sos = signal.butter(3, freq, kind, fs=RATE, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def norm(x):
    return x / max(1e-6, np.max(np.abs(x)))


def take(source, a, b):
    return source[round(a * RATE):round(b * RATE)]


def fade(x, attack, release):
    x = x.copy()
    u = min(len(x), round(attack * RATE))
    v = min(len(x), round(release * RATE))
    x[:u] *= np.linspace(0, 1, u)
    if v:
        x[-v:] *= np.linspace(1, 0, v)
    return x


def at(step):
    return OFFSET + round(step * BEAT / 4)


def play(step, sample, level, pitch=0, pan=0, limit=None, release=.019):
    """Trigger a cut on the sixteenth-note grid. Pitch uses semitones."""
    ratio = 2 ** (pitch / 12)
    idx = np.arange(0, len(sample) - 1, ratio)
    if limit:
        idx = idx[:round(limit * BEAT / 4)]
    part = np.interp(idx, np.arange(len(sample)), sample)
    i = at(step)
    part = fade(part[:len(mix)-i], .0008, release)
    mix[i:i+len(part)] += part[:, None] * level * np.sqrt([1-pan, 1+pan])


def instrument(x, freq, periods):
    # Extract a whole number of waveform cycles. Blend adjacent periods
    # near the join to avoid clicks even on long, low sustained notes.
    n = round(periods * RATE / freq)
    u = round(n / periods)
    wave = x[u: u+n].copy()
    blend = np.linspace(1, 0, u)
    wave[:u] += (x[n+u:n+2*u] - wave[:u]) * blend
    # Suppress cymbal bleed from the source without erasing the voice.
    spec = np.fft.rfft(wave)
    spec[::periods] *= 7
    spec[0] = 0
    return norm(np.fft.irfft(spec, n)), RATE * periods / n


def note(step, voice, midi, length, level, pan=0, slide=0, attack=.003, decay=1.15):
    wave, base = voice
    n = round(length * BEAT / 4)
    u = np.arange(n) / n
    semitone = midi + slide * np.maximum(0, 1-u*3) ** 2
    phase = np.cumsum(440 * 2 ** ((semitone - 69) / 12) / base)
    cut = np.interp(phase % len(wave), np.arange(len(wave)+1), np.r_[wave, wave[0]])
    cut *= np.exp(-u * decay)
    cut = fade(cut, attack, min(.045, .24*n/RATE))
    i = at(step)
    mix[i:i+n] += cut[:, None] * level * np.sqrt([1-pan, 1+pan])


# The kit is assembled from short individual attacks, not a drum loop.
fly = samples("8bitFly", 41)
title = samples("splash", 5)
laser = samples("laserZone", 4)
shadow = samples("shadowArena", 3)
kick = norm(eq(take(title, .026, .189), 2300))
thump = norm(eq(take(shadow, .944, 1.12), 180))
snare = norm(eq(take(fly, 39.027, 39.176), 160, "highpass"))
rim = norm(eq(take(laser, 1.987, 2.104), 360, "highpass"))
hat = norm(eq(take(fly, .928, 1.006), 5600, "highpass"))
cymbal = norm(eq(take(fly, .026, .558), 5100, "highpass"))
fifth = norm(eq(take(laser, .992, 1.289), 550, "highpass"))
lift = norm(eq(samples("teleporterActivated", .91), 1100, "highpass"))
switch = norm(samples("menuSelect", .4)[2800:])
air = norm(eq(samples("elevatorB", 1.5), 2700))
bell = norm(samples("doorClose", .45))

# The bass, keys, lead and brass are tiny looped cuts of sustained notes.
bass = instrument(eq(take(laser, .077, .291), 1300), 65.406, 8)
keys = instrument(eq(take(fly, .08, .29), 520, "highpass"), 659.255, 24)
reed = instrument(eq(take(fly, 1.883, 2.060), 425, "highpass"), 523.25, 28)
brass = instrument(eq(take(shadow, .352, .480), 300, "highpass"), 391.995, 20)

# D minor. Four bars, with the last note leading into the next bass change.
roots = [38, 34, 41, 36]
chords = [(53, 57, 60, 64), (53, 57, 62, 65),
          (53, 57, 60, 67), (52, 55, 60, 62)]
hook = [
    [(0, 69, 2), (3, 72, 1), (6, 74, 3), (10, 76, 1), (12, 77, 2), (15, 76, 1)],
    [(0, 74, 4), (6, 69, 2), (9, 65, 2), (12, 67, 1), (14, 69, 2)],
    [(0, 72, 2), (3, 69, 1), (6, 72, 2), (8, 77, 3), (12, 76, 2), (14, 72, 1)],
    [(0, 67, 3), (4, 64, 1), (6, 67, 2), (10, 72, 2), (13, 69, 1), (15, 72, 1)]
]
answer = [
    [(0, 74, 1.5), (2, 74, 1), (4, 77, 1), (7, 76, 3), (11, 72, 1), (14, 69, 2)],
    [(0, 65, 2), (3, 69, 2), (6, 72, 2), (9, 74, 3), (14, 77, 2)],
    [(0, 81, 3), (4, 79, 1), (6, 77, 3), (10, 72, 2), (13, 69, 1), (15, 72, 1)],
    [(0, 76, 2), (3, 79, 1), (6, 76, 2), (8, 72, 2), (12, 67, 1), (14, 69, 2)]
]


def drum(step, velocity=1):
    play(step, kick, .61 * velocity)
    play(step, thump, .19 * velocity, -2)


def clap(step, velocity=1):
    play(step, snare, .49 * velocity, -1)
    play(step + .066, rim, .17 * velocity, -4, .25)


def phrase(bar):
    # Two eight-bar statements, a half-time breakdown, and a final chorus.
    section, local = divmod(bar, 8)
    start = 16 + bar * 16
    ch = bar % 4
    root = roots[ch]
    quiet = section == 2 and local < 4
    turn = local == 7
    if local == 0:
        play(start, cymbal, .27, -4, -.15)
    if quiet:
        kicks = [0, 6, 11]
    elif section == 3:
        kicks = [0, 3, 4, 8, 12, 14]
    else:
        kicks = [[0, 3, 7, 8, 10], [0, 6, 8, 11, 14],
                 [0, 3, 6, 10, 12], [0, 6, 8, 11, 15]][ch]
    for s in kicks:
        if turn and s >= 12:
            continue
        drum(start+s, 1 if s % 4 == 0 else .72)
    for s in ([8] if quiet else [4, 12]):
        clap(start+s)
    if ch in (1, 3):
        clap(start + 10.05, .31)
    if turn:
        for j in range(4 if section != 3 else 2):
            play(start+12+j, snare, .20+j*.06, j*2, .2*(j-1))
        play(start+10, lift[::-1], .105, 4, -.2, limit=6)
    for s in range(0, 16, 4 if quiet else 2):
        play(start+s, hat, .135 if s % 4 else .082, s%3, .25 if s%4 else -.25, .6)
        if not quiet and s % 8 == 6:
            play(start+s+1.09, hat, .061, 2, -.43, .35)
    if local in (1, 3, 5, 7):
        play(start+14, cymbal, .105, 2, .33, 1.85)

    # Duck low notes on the attack of each drum, then bounce up an octave.
    for s, interval, length in [(0, 0, 2.83), (3, 12, 1.7), (6, 0, 1.8),
                                (8, 0, 2.6), (11, 7, 1.1), (14, 12, 1.6)]:
        if turn and s >= 11:
            continue
        if quiet and s not in (0, 6, 11):
            continue
        note(start+s, bass, root+interval, length, .275 if not interval else .196,
             slide=2 if s == 0 else 0, attack=.012, decay=.49)

    for s in ([0, 8] if quiet else [2, 7, 10, 14]):
        if s == 14 and turn:
            continue
        for k, key in enumerate(chords[ch]):
            note(start+s+.027*k, keys, key, 5.5 if quiet else 1.83,
                 .047 if quiet else .037, (-.45, .36, -.26, .46)[k],
                 attack=.013, decay=1.04)
    if section == 1 or (section == 3 and local >= 4):
        for s in (0, 6, 12):
            if turn and s > 9:
                continue
            play(start+s, fifth, .115, root-36-12, .14 if s else -.18, 1.36)

    line = answer if section == 1 or (section == 3 and local >= 4) else hook
    for s, key, length in line[ch]:
        if quiet and s not in (0, 6, 12):
            continue
        if turn and s >= 12:
            continue
        where = start+s
        voice = keys if quiet else brass if section == 1 else reed
        note(where, voice, key-12*int(quiet), length, .135, -.06,
             slide=-2 if length >= 3 else 0, decay=.71)
        if section == 3 or (section != 2 and local >= 4):
            note(where, brass, key-12, length, .073, .22, decay=1.4)
        for i in (1, 2, 3):
            note(where+3*i, keys, key, length, .034*(.56**(i-1)), .66*(-1)**i)
    if section == 2 and local >= 4:
        for k in range(16):
            note(start+k, keys, chords[ch][k % 4]+12, .67, .037, .44*(-1)**k)
    if turn:
        for k, key in enumerate((72, 74, 76, 77) if section < 3 else (69, 65, 64, 62)):
            note(start+12+k, reed, key, .98 if k < 3 or section < 3 else 3.8,
                 .119, .17*(-1)**k)


def render(output):
    output.mkdir(parents=True, exist_ok=True)
    for ext in ("mp3", "ogg"):
        if (output / ("nightshift." + ext)).exists():
            raise FileExistsError("Use a new output directory to preserve the last render")
    for beat in range(4):
        play(beat*4, switch, .14, beat*2-4)
        note(beat*4, brass, [50, 53, 57, 60][beat], 2.8, .14)
        play(beat*4, hat, .17)
    play(4, cymbal[::-1], .135, -16, .2, 12)
    for bar in range(32):
        phrase(bar)
    # The two-note station chime always precedes the red express by
    # two beats. Pan the air brakes from the direction on the chart.
    for i, beat in enumerate([16, 32, 44, 56, 72, 84, 96, 108, 116, 126]):
        side = .48 if i % 2 == 0 else -.48
        play((beat-2)*4, bell, .081, -4, side)
        play((beat-1.5)*4, bell, .073, 1, side)
        play(beat*4, air, .080, -1, side)
        play(beat*4+2, air[::-1], .043, 2, -side)
    # The last chord resolves just before the score card appears.
    note(STEPS-2, bass, 38, 4, .28)
    drum(STEPS-2, .88)
    # Master lightly to leave headroom for the game's own effects.
    audio = .90 * np.tanh(1.65 * eq(mix, 32, "highpass"))
    audio[at(STEPS)-2400:] *= np.linspace(1, 0, BEAT*2+2400)[:, None]
    assert np.isfinite(audio).all()
    for ext, codec in (("mp3", ["-c:a", "libmp3lame"]),
                       ("ogg", ["-c:a", "vorbis", "-strict", "experimental"])):
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-n", "-f", "f32le",
            "-ar", str(RATE), "-ac", "2", "-i", "-", *codec, "-b:a", "192k",
            "-metadata", "title=Night Shift", "-metadata", "album=Language Arts • Encore",
            str(output / ("nightshift." + ext))
        ], input=audio.astype("<f4").tobytes(), check=True)
    print("seconds", len(audio)/RATE, "peak", np.max(np.abs(audio)),
          "rms", np.sqrt(np.mean(audio**2)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    render(parser.parse_args().destination)
