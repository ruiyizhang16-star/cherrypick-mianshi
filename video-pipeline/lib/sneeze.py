"""Synthesised sneeze sound effect ("ah-ah-CHOO"), no voice clone needed."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000

def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)

def saw(f0):
    ph = np.cumsum(f0) / SR
    return 2 * (ph % 1) - 1

def vowel(dur, f_start, f_end, formants, breath=0.6, seed=0):
    n = int(SR * dur); t = np.linspace(0, 1, n)
    f0 = f_start + (f_end - f_start) * t + 6 * np.sin(2 * np.pi * 5 * t * dur)
    src = saw(f0) * (1 - breath) + np.random.default_rng(seed).normal(0, 0.5, n) * breath
    return sum(g * bp(src, f - bw, f + bw) for f, bw, g in formants)

def make(path, female=True):
    k = 1.25 if female else 1.0
    A = [(800 * k, 120, 1.0), (1250 * k, 150, 0.6), (2600 * k, 250, 0.25)]   # "ah"
    U = [(330 * k, 80, 1.0), (800 * k, 120, 0.45), (2300 * k, 250, 0.12)]    # "oo"
    parts = []
    for i, (d, a0, a1) in enumerate([(0.16, 240, 300), (0.30, 280, 380)]):   # ah... ah...
        v = vowel(d, a0 * k, a1 * k, A, breath=0.75, seed=i)
        e = np.linspace(0.15, 1, len(v)) ** 1.5; e[-int(SR * .03):] *= np.linspace(1, 0, int(SR * .03))
        parts += [v * e * (0.45 + 0.25 * i), np.zeros(int(SR * (0.07 if i == 0 else 0.12)))]
    ch = np.random.default_rng(9).normal(0, 1, int(SR * 0.06))
    ch = bp(ch, 2500, 9000) * np.exp(-np.linspace(0, 3, len(ch)))              # "ch" burst
    oo = vowel(0.32, 420 * k, 260 * k, U, breath=0.55, seed=5)
    oo = oo * np.exp(-np.linspace(0, 4.5, len(oo)))
    choo = np.concatenate([ch * 1.4, oo * 2.2])
    x = np.concatenate(parts + [choo, np.zeros(int(SR * 0.15))])
    x = x / (np.max(np.abs(x)) or 1) * 0.9
    wavfile.write(path, SR, (np.stack([x, x], 1) * 32767).astype(np.int16))
    return len(x) / SR

if __name__ == "__main__":
    import sys
    print(make(sys.argv[1] if len(sys.argv) > 1 else "sneeze.wav"))
