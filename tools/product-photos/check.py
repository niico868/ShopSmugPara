import sys, glob, numpy as np
from PIL import Image
from scipy import ndimage as ndi
bad = 0
for f in sorted(glob.glob(sys.argv[1] + '/*.jpg')):
    a = np.asarray(Image.open(f).convert('RGB')).astype(int)
    d = 255 - a.min(axis=2)
    fg = d > 6
    lab, n = ndi.label(fg)
    sizes = ndi.sum(fg, lab, range(1, n + 1))
    shirt = lab == (np.argmax(sizes) + 1)
    shirt = ndi.binary_fill_holes(shirt)
    ys, xs = np.where(shirt)
    w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    margin = min(xs.min(), ys.min(), 1199 - xs.max(), 1199 - ys.max())
    stray = int(((d > 20) & ~ndi.binary_dilation(shirt, iterations=3)).sum())  # visible marks outside the shirt
    ring = ndi.binary_dilation(shirt, iterations=4) & ~ndi.binary_dilation(shirt, iterations=1)
    halo = int((d[ring] > 25).sum())
    issues = []
    if max(w, h) < 1000 or max(w, h) > 1030: issues.append(f'size {w}x{h}')
    if margin < 60: issues.append(f'margin {margin}')
    if stray > 30: issues.append(f'stray {stray}px')
    if halo > 30: issues.append(f'halo {halo}px')
    bad += bool(issues)
    print(('FIX ' if issues else 'ok  ') + f.split('/')[-1], f'{w}x{h}', 'margin', margin, ' '.join(issues))
print('needs fixing:', bad)
