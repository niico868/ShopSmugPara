import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def bg_mask(rgb, tol, seed_border=True):
    """Background = pixels close to white that connect to the image border."""
    d = 255 - rgb.min(axis=2)
    near = d < tol
    lab, n = ndi.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border))

def largest(mask):
    lab, n = ndi.label(mask)
    if n == 0: return mask
    sizes = ndi.sum(mask, lab, range(1, n + 1))
    return lab == (np.argmax(sizes) + 1)

def components(mask, min_px):
    lab, n = ndi.label(mask)
    out = []
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() >= min_px: out.append(m)
    return out

def soft_alpha(rgb, mask, tol):
    """Hard mask -> anti-aliased alpha: on a 2px band at the edge, use how far from white the pixel is."""
    m = ndi.binary_fill_holes(mask)
    m = ndi.binary_opening(m, iterations=1)
    inner = ndi.binary_erosion(m, iterations=1)
    outer = ndi.binary_dilation(m, iterations=1)
    d = 255 - rgb.min(axis=2)
    a = np.where(inner, 1.0, 0.0)
    band = outer & ~inner
    a[band] = np.clip(d[band] / max(tol * 3, 1), 0, 1)
    return a

def rgba(rgb, a):
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)

def place(cut, size=1200, box=1020, out=None, quality=92):
    """Crop to the shirt, scale it to fit a fixed box, centre it on pure white."""
    im = Image.fromarray(cut) if isinstance(cut, np.ndarray) else cut
    a = np.asarray(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    s = min(box / im.width, box / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    bg = Image.new('RGB', (size, size), (255, 255, 255))
    bg.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im)
    if out: bg.save(out, quality=quality, optimize=True, progressive=True)
    return bg
