"""Synthesize sound effects and background music (royalty-free, generated from code)."""
import numpy as np, wave, os

SR = 48000

def _write(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def t(d): return np.arange(int(SR * d)) / SR

def env(n, a=0.005, r=None, d=None):
    e = np.ones(n)
    na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na)
    if d is not None:
        e *= np.exp(-np.arange(n) / (SR * d))
    if r:
        nr = min(n, int(SR * r)); e[-nr:] *= np.linspace(1, 0, nr)
    return e

def lowpass(x, cutoff):
    from scipy.signal import lfilter
    a = np.exp(-2 * np.pi * cutoff / SR)
    return lfilter([1 - a], [1, -a], x)

def sweep(f0, f1, d, wave_="sine"):
    tt = t(d); f = np.linspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    if wave_ == "saw": return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if wave_ == "square": return np.sign(np.sin(ph))
    return np.sin(ph)

def noise(d, seed=0): return np.random.default_rng(seed).uniform(-1, 1, int(SR * d))

def make_sfx(out):
    os.makedirs(out, exist_ok=True)
    tt = t(0.9)
    _write(f"{out}/ding.wav", (np.sin(2*np.pi*1760*tt) + .5*np.sin(2*np.pi*2640*tt) + .25*np.sin(2*np.pi*3520*tt)) * env(len(tt), d=0.25))
    p = sweep(900, 250, 0.09); _write(f"{out}/pop.wav", p * env(len(p), a=0.002, d=0.03))
    n = noise(0.55, 1); e = np.sin(np.linspace(0, np.pi, len(n))) ** 2
    _write(f"{out}/whoosh.wav", lowpass(n * e, 2500) + .4 * lowpass(n * e, 600))
    tt = t(0.7); f = 180 + 120 * np.exp(-tt * 5) * np.sin(2*np.pi*14*tt)
    _write(f"{out}/boing.wav", np.sin(2*np.pi*np.cumsum(f)/SR) * env(len(tt), d=0.3))
    b = sweep(110, 105, 0.6, "square"); _write(f"{out}/buzzer.wav", lowpass(b, 1800) * env(len(b), r=0.05))
    s1 = sweep(300, 1400, 0.12, "saw"); s2 = sweep(1400, 200, 0.18, "saw")
    s = np.concatenate([s1, s2]); s = lowpass(s + .5 * noise(0.30, 2), 3000) * env(len(s), r=0.05)
    _write(f"{out}/scratch.wav", s)
    # ba-dum-tss
    def tom(f0, d=0.25):
        x = sweep(f0, f0 * .6, d); return x * env(len(x), a=.001, d=.08)
    total = np.zeros(int(SR * 1.3))
    for st, x in [(0, tom(190)), (0.16, tom(140))]:
        i = int(SR * st); total[i:i+len(x)] += x
    cy = noise(0.9, 3); cy = (cy - lowpass(cy, 6000)) * env(len(cy), a=.001, d=.25)
    i = int(SR * .36); total[i:i+len(cy)] += 1.2 * cy
    _write(f"{out}/badumtss.wav", total)
    # sad trombone
    notes = [(233, .35), (220, .35), (208, .35), (196, 1.1)]; parts = []
    for k, (f, d) in enumerate(notes):
        tt = t(d); vib = 1 + (0.012 * np.sin(2*np.pi*6*tt) if k == 3 else np.zeros(len(tt)))
        x = np.sin(2*np.pi*np.cumsum(f*vib)/SR); x = np.tanh(3 * x) * .6 + .4 * np.sin(4*np.pi*np.cumsum(f*vib)/SR)
        parts.append(lowpass(x, 1500) * env(len(x), a=.03, r=.06))
    _write(f"{out}/fail.wav", np.concatenate(parts))
    # clock tick x3
    total = np.zeros(int(SR * 3))
    for k in range(3):
        c = noise(0.015, 10 + k) * env(int(SR * .015), a=.0005, d=.003) + .6 * sweep(2500, 2400, .015) * env(int(SR * .015), d=.004)
        i = int(SR * k); total[i:i+len(c)] += c
    _write(f"{out}/tick.wav", total)
    # typing
    total = np.zeros(int(SR * 1.2)); rng = np.random.default_rng(4); pos = 0.0
    while pos < 1.1:
        c = noise(0.01, int(pos * 1000)) * env(int(SR * .01), a=.0005, d=.002)
        i = int(SR * pos); total[i:i+len(c)] += c * rng.uniform(.5, 1); pos += rng.uniform(.06, .14)
    _write(f"{out}/typing.wav", lowpass(total, 5000))
    # dramatic dun dun dun
    total = np.zeros(int(SR * 2.4))
    for st, f, d in [(0, 98, .35), (.45, 92.5, .35), (.9, 73.4, 1.4)]:
        tt = t(d); x = sum(np.sin(2*np.pi*f*h*tt) / h for h in (1, 2, 3, 4)) * env(len(tt), a=.01, d=d * .7)
        i = int(SR * st); total[i:i+len(x)] += x
    _write(f"{out}/dun.wav", total)
    # sparkle (positive)
    total = np.zeros(int(SR * 1.0))
    for k, f in enumerate([1319, 1568, 1976, 2637]):
        tt = t(.5); x = np.sin(2*np.pi*f*tt) * env(len(tt), a=.002, d=.12); i = int(SR * k * .07); total[i:i+len(x)] += x
    _write(f"{out}/sparkle.wav", total)

def _ep(f, d):
    tt = t(d); x = sum(np.sin(2*np.pi*f*h*tt) * a for h, a in ((1, 1), (2, .35), (3, .12)))
    return x * env(len(tt), a=.01, d=d * .45)

def make_bgm(path, style, seconds):
    rng = np.random.default_rng(7)
    n = int(SR * seconds); out = np.zeros(n + SR * 4)
    if style == "lofi":
        bpm, prog = 82, [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]
    elif style == "bouncy":
        bpm, prog = 118, [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    elif style == "pop":
        bpm, prog = 104, [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]]
    elif style == "hype":
        bpm, prog = 124, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    else:  # tense
        bpm, prog = 96, [[45, 48, 52], [45, 48, 53], [44, 48, 51], [43, 47, 50]]
    beat = 60 / bpm; bar = 4 * beat; mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
    nbars = int(seconds / bar) + 2
    for b in range(nbars):
        ch = prog[b % 4]; s0 = b * bar
        def add(x, st):
            i = int(SR * st)
            if i < len(out): out[i:i+len(x)] += x[:len(out)-i]
        if style == "lofi":
            for m in ch: add(_ep(mtof(m), bar * .95) * .18, s0)
            add(np.sin(2*np.pi*mtof(ch[0]-12)*t(bar*.9)) * env(int(SR*bar*.9), a=.02, d=.8) * .35, s0)
            for k in range(4):
                st = s0 + k * beat
                if k in (0, 2): add(sweep(120, 45, .18) * env(int(SR*.18), a=.001, d=.06) * .9, st)
                if k in (1, 3): add(lowpass(noise(.15, b*4+k), 3500) * env(int(SR*.15), a=.001, d=.04) * .45, st)
                for hh in (0, .5):
                    hn = noise(.04, b*16+k*2+int(hh*2)); add((hn - lowpass(hn, 7000)) * env(len(hn), a=.001, d=.01) * .25, st + hh * beat + rng.uniform(0, .015))
        elif style == "bouncy":
            pattern = [0, 2, 1, 2, 0, 2, 1, 2]
            for k in range(8):
                st = s0 + k * beat / 2; m = ch[pattern[k] % len(ch)] + (12 if k % 2 else 0)
                x = sweep(mtof(m), mtof(m), .12, "square"); add(lowpass(x, 2500) * env(len(x), a=.002, d=.04) * .16, st)
                if k % 2 == 0:
                    bm = ch[0] - 12 - (0 if k % 4 == 0 else -7)
                    x = np.sin(2*np.pi*mtof(bm)*t(.2)) * env(int(SR*.2), a=.003, d=.07); add(x * .5, st)
            for k in range(4):
                st = s0 + k * beat
                if k in (0, 2): add(sweep(150, 50, .15) * env(int(SR*.15), a=.001, d=.05) * .8, st)
                else:
                    cl = noise(.05, b*8+k); add((cl - lowpass(cl, 1500)) * env(len(cl), a=.001, d=.012) * .6, st)
        elif style == "pop":
            # TikTok-style pop: punchy kick, snappy clap on 2/4, 808-ish glide bass, plucky hook melody, 16th hats
            hook = [0, None, 2, 1, None, 3, 2, None, 1, None, 0, 2, None, 1, 3, None]
            for k in range(4):
                st = s0 + k * beat
                if k in (0, 2) or (k == 3 and b % 2): add(sweep(170, 40, .26) * env(int(SR*.26), a=.001, d=.09) * 1.2, st if k != 3 else st + beat*.5)
                if k in (1, 3):
                    cl = noise(.16, b*8+k+300); add(lowpass(cl - lowpass(cl, 1400), 7000) * env(len(cl), a=.001, d=.045) * .8, st)
                for q in range(4):
                    cn = noise(.025, b*64+k*4+q); add((cn - lowpass(cn, 8500)) * env(len(cn), a=.001, d=.007) * (.2 if q % 2 else .12), st + q*beat/4)
            bx = np.sin(2*np.pi*np.cumsum(np.full(int(SR*bar*.95), mtof(ch[0]-24)))/SR)
            add(np.tanh(bx * 2.5) * env(len(bx), a=.005, d=.6) * .38, s0)
            for k, idx in enumerate(hook):
                if idx is None: continue
                m = ch[idx % len(ch)] + 12; x = sweep(mtof(m), mtof(m), .14, "square")
                add(lowpass(x, 3200) * env(len(x), a=.002, d=.035) * .13, s0 + k * beat / 4)
            if b % 4 == 3:
                rn = noise(bar, b+700); add(lowpass(rn, 6000) * np.linspace(0, 1, len(rn))**2 * .14, s0)
        elif style == "hype":
            for k in range(4):
                st = s0 + k * beat
                # four-on-the-floor kick
                add(sweep(160, 42, .22) * env(int(SR*.22), a=.001, d=.07) * 1.1, st)
                # pumping saw bass on the off-beat
                bx = sweep(mtof(ch[0]-24), mtof(ch[0]-24), beat*.45, "saw")
                add(lowpass(bx, 700) * env(len(bx), a=.01, d=.12) * .45, st + beat/2)
                # open hat off-beat
                hn = noise(.12, b*32+k); add((hn - lowpass(hn, 7500)) * env(len(hn), a=.002, d=.04) * .35, st + beat/2)
                # closed hats 16ths
                for q in (0, .25, .75):
                    cn = noise(.03, b*64+k*4+int(q*4)); add((cn - lowpass(cn, 8000)) * env(len(cn), a=.001, d=.008) * .18, st + q*beat)
                if k in (1, 3):  # clap
                    cl = noise(.18, b*8+k+500); add(lowpass(cl - lowpass(cl, 1200), 6000) * env(len(cl), a=.001, d=.05) * .7, st)
                # chord stabs on & of 2 and 4
                if k in (1, 3):
                    for m in ch:
                        x = sweep(mtof(m+12), mtof(m+12), .16, "saw"); add(lowpass(x, 3500) * env(len(x), a=.003, d=.06) * .09, st + beat*.5)
            # riser every 4 bars
            if b % 4 == 3:
                rn = noise(bar, b+900); add(lowpass(rn, 5000) * np.linspace(0, 1, len(rn))**2 * .18, s0)
        else:
            for m in ch: add(np.sin(2*np.pi*mtof(m)*t(bar)) * env(int(SR*bar), a=.4, r=.3) * .12, s0)
            for k in range(8):
                hn = noise(.03, b*8+k); add((hn - lowpass(hn, 6000)) * env(len(hn), a=.001, d=.008) * .3, s0 + k * beat / 2)
            add(sweep(90, 40, .3) * env(int(SR*.3), a=.002, d=.1) * .8, s0)
    out = out[:n]
    if style == "lofi": out += lowpass(noise(seconds, 99), 4000)[:n] * .015
    fade = int(SR * 1.5); out[-fade:] *= np.linspace(1, 0, fade); out[:int(SR*.3)] *= np.linspace(0, 1, int(SR*.3))
    _write(path, out)

if __name__ == "__main__":
    import sys
    make_sfx(sys.argv[1] if len(sys.argv) > 1 else "assets/sfx")
    for s in ("lofi", "bouncy", "tense", "hype"):
        make_bgm(f"assets/bgm_{s}_demo.wav", s, 20)
