"""Synthesised SFX layer (no samples, no licences needed): taps, air whooshes, stamp thuds, a distant ship's horn.
Usage: python3 sfx/make_sfx.py <cut> <out.wav>   cut = master | alt | cutdown"""
import sys, wave, numpy as np
SR = 48000; FPS = 30
rng = np.random.default_rng(7)

def env(n, a, d):  # attack/decay envelope in samples
    e = np.ones(n); a = max(1, a); e[:a] = np.linspace(0, 1, a); e[a:] = np.exp(-np.linspace(0, d, n - a)); return e

def tap():
    n = int(.06 * SR); t = np.arange(n) / SR
    click = np.sin(2 * np.pi * 2200 * t) * env(n, 20, 60) * .5 + rng.normal(0, 1, n) * env(n, 5, 120) * .25
    body = np.sin(2 * np.pi * 420 * t) * env(n, 30, 30) * .4
    return (click + body) * .55

def tick():
    return tap()[: int(.035 * SR)] * .45

def whoosh(dur=.42):
    n = int(dur * SR); x = rng.normal(0, 1, n)
    # sweep a one-pole low-pass from dark to bright and back: "air"
    cut = np.concatenate([np.linspace(.02, .35, n // 2), np.linspace(.35, .04, n - n // 2)])
    y = np.zeros(n); s = 0.0
    for i in range(n): s += cut[i] * (x[i] - s); y[i] = s
    y *= np.sin(np.linspace(0, np.pi, n)) ** 1.6
    return y / np.abs(y).max() * .5

def thud():
    n = int(.35 * SR); t = np.arange(n) / SR
    f = 95 * np.exp(-t * 9) + 48
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 40, 9)
    y += rng.normal(0, 1, n) * env(n, 10, 90) * .18  # paper slap on top
    return y * .9

def horn(dur=2.6):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * (1 + .002 * np.sin(2 * np.pi * .7 * t)) * t) / (k + 1) for k, f in enumerate([87, 174, 261, 348, 435]))
    e = np.minimum(1, t / .35) * np.minimum(1, (dur - t) / .9)
    y = y * e
    # distance: low-pass and a simple multi-tap echo
    s = 0.0; out = np.zeros(n)
    for i in range(n): s += .06 * (y[i] - s); out[i] = s
    wet = out.copy()
    for d, g in [(.11, .45), (.23, .3), (.41, .2)]:
        k = int(d * SR); wet[k:] += out[:-k] * g
    return wet / np.abs(wet).max() * .55

def events(cut):
    # scene starts in the master; alt cuts push the body 12 frames later
    sh = 12 if cut == 'alt' else 0
    hook = [('whoosh', 0)]
    if cut == 'cutdown':
        return hook + [('thud', 94), ('tap', 160), ('tap', 190), ('tap', 212), ('whoosh', 250), ('thud', 310 + 14), ('whoosh', 336)]
    body = [('thud', 94), ('tap', 160), ('tap', 190), ('tap', 212), ('whoosh', 250), ('whoosh', 310), ('tap', 346),
            ('tick', 376), ('tick', 390), ('tick', 404), ('tick', 418), ('thud', 426), ('whoosh', 478), ('horn', 486),
            ('tap', 502), ('thud', 520), ('tap', 562), ('tap', 574), ('thud', 604), ('whoosh', 656), ('thud', 686), ('whoosh', 748)]
    return hook + [(k, f + sh) for k, f in body]

def main(cut, out):
    frames = {'master': 772, 'alt': 784, 'cutdown': 360}[cut]
    n = int(frames / FPS * SR); mix = np.zeros(n)
    gen = {'tap': tap, 'tick': tick, 'whoosh': whoosh, 'thud': thud, 'horn': horn}
    gain = {'tap': .8, 'tick': .7, 'whoosh': .7, 'thud': 1.0, 'horn': .8}
    for k, f in events(cut):
        s = gen[k]() * gain[k]; i = int(f / FPS * SR) - (int(.2 * SR) if k == 'whoosh' else 0); i = max(0, i)
        e = min(n, i + len(s)); mix[i:e] += s[: e - i]
    mix = np.clip(mix, -1, 1)
    st = np.stack([mix, mix], 1)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())

main(sys.argv[1], sys.argv[2])
