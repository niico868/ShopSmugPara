import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
TEES = '/home/user/shopsmugpara/src/assets/tees'
SIZE, BOX = 1200, 1020

def landmarks(a):
    """a: alpha (H,W) float 0..1. Returns centre x, collar-top y, torso width, shirt height."""
    m = a > 0.5
    ys, xs = np.where(m)
    top, bot = ys.min(), ys.max()
    row = top + int((bot - top) * 0.72)
    cols = np.where(m[row])[0]
    cx = (cols.min() + cols.max()) / 2
    return dict(cx=cx, top=top, torso=cols.max() - cols.min(), h=bot - top)

def blank(fit, colour, side):
    """Site blank upscaled to output size (shirt fits the same box as every product photo)."""
    im = Image.open(f'{TEES}/{fit}-{colour}-{side}.webp').convert('RGBA')
    a = np.asarray(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    s = min(BOX / im.width, BOX / im.height)
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)

def extract(src_rgba, tee_rgb, rect, lo=16, hi=48, invert=False):
    """Print layer from a mockup: pixels that differ from the tee colour, inside rect (x0,y0,x1,y1 in px)."""
    a = np.asarray(src_rgba).astype(np.float32)
    rgb, sa = a[:, :, :3], a[:, :, 3] / 255
    diff = np.abs(rgb - np.array(tee_rgb, np.float32)).max(axis=2)
    al = np.clip((diff - lo) / (hi - lo), 0, 1) * (sa > 0.99)
    mask = np.zeros_like(al); x0, y0, x1, y1 = rect; mask[y0:y1, x0:x1] = 1
    al *= mask
    out = np.dstack([rgb, al * 255]).astype(np.uint8)
    return Image.fromarray(out)

def put(blank_im, layer, src_lm, scale_extra=1.0, dx=0, dy=0, shade=True):
    """Place a print layer cut from a source shirt onto a blank, matching torso width and collar."""
    ba = np.asarray(blank_im)[:, :, 3] / 255
    blm = landmarks(ba)
    s = min(blm['torso'] / src_lm['torso'], blm['h'] / src_lm['h']) * scale_extra
    L = layer.resize((round(layer.width * s), round(layer.height * s)), Image.LANCZOS)
    ox = blm['cx'] - src_lm['cx'] * s + dx
    oy = blm['top'] - src_lm['top'] * s + dy
    canvas = Image.new('RGBA', blank_im.size, (0, 0, 0, 0))
    canvas.alpha_composite(L, (int(round(ox)), int(round(oy)))) if ox >= 0 and oy >= 0 else canvas.paste(L, (int(round(ox)), int(round(oy))), L)
    pa = np.asarray(canvas).astype(np.float32)
    b = np.asarray(blank_im).astype(np.float32)
    lum = b[:, :, :3].mean(axis=2)
    if shade:
        med = np.median(lum[ba > 0.9])
        sh = np.clip((lum + 20) / (med + 20), 0.8, 1.12)[:, :, None]
    else:
        sh = 1
    pal = pa[:, :, 3:] / 255 * ba[:, :, None]  # clip to the shirt
    rgb = b[:, :, :3] * (1 - pal) + np.clip(pa[:, :, :3] * sh, 0, 255) * pal
    return Image.fromarray(np.dstack([rgb, b[:, :, 3]]).clip(0, 255).astype(np.uint8))

def on_white(im, out, q=92):
    a = np.asarray(im).astype(np.float32)
    al = np.clip((a[:, :, 3] / 255 - 0.4) / 0.35, 0, 1)
    core = ndi.binary_fill_holes(al > 0.5)
    lab, n = ndi.label(core)
    if n > 1:  # keep the shirt, drop loose specks left from the blank's cut-out
        sizes = ndi.sum(core, lab, range(1, n + 1)); core = lab == (np.argmax(sizes) + 1)
    al = ndi.gaussian_filter(al * ndi.binary_dilation(core, iterations=1), 0.6)
    im = Image.fromarray(np.dstack([a[:, :, :3], al * 255]).astype(np.uint8))
    bg = Image.new('RGB', (SIZE, SIZE), (255, 255, 255))
    bg.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2), im)
    bg.save(out, quality=q, optimize=True, progressive=True)
    return bg

def shirt_layer(src_rgba, tee_rgb, lo=16, hi=48, erode=10, exclude=(), speck=40):
    """Print layer from the whole shirt (minus a thin edge band and any excluded boxes)."""
    a = np.asarray(src_rgba).astype(np.float32)
    rgb, sa = a[:, :, :3], a[:, :, 3] / 255
    m = ndi.binary_erosion(sa > 0.99, iterations=erode)
    diff = np.abs(rgb - np.array(tee_rgb, np.float32)).max(axis=2)
    al = np.clip((diff - lo) / (hi - lo), 0, 1) * m
    for x0, y0, x1, y1 in exclude: al[y0:y1, x0:x1] = 0
    # drop specks (fabric texture)
    lab, n = ndi.label(al > 0.3)
    if n:
        sizes = ndi.sum(np.ones_like(al), lab, range(1, n + 1))
        small = np.isin(lab, np.where(sizes < speck)[0] + 1)
        al[small] = 0
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8))

def regions(a):
    """Split the shirt into left sleeve, torso and right sleeve by the torso edges at 72% height."""
    m = a > 0.5
    ys, xs = np.where(m)
    top, bot = ys.min(), ys.max()
    row = top + int((bot - top) * 0.72)
    cols = np.where(m[row])[0]
    l, r = cols.min(), cols.max()
    def bbox(sel):
        yy, xx = np.where(sel)
        return xx.min(), yy.min(), xx.max(), yy.max()
    L = m.copy(); L[:, l:] = False
    R = m.copy(); R[:, :r + 1] = False
    return dict(l=l, r=r, left=bbox(L), right=bbox(R))

def put_full(blank_im, src_rgba, tee_rgb, lo, hi, speck=6, exclude=(), sleeves=True, scale_extra=1.0, dy=0):
    sa = np.asarray(src_rgba)[:, :, 3] / 255
    lm = landmarks(sa); rg = regions(sa)
    lay = np.asarray(shirt_layer(src_rgba, tee_rgb, lo, hi, exclude=exclude, speck=speck)).copy()
    torso = lay.copy(); torso[:, :rg['l'] + 4, 3] = 0; torso[:, rg['r'] - 4:, 3] = 0
    out = put(blank_im, Image.fromarray(torso), lm, scale_extra=scale_extra, dy=dy)
    if not sleeves: return out
    ba = np.asarray(blank_im)[:, :, 3] / 255
    brg = regions(ba); blm = landmarks(ba)
    s = min(blm['torso'] / lm['torso'], blm['h'] / lm['h'])
    for side in ['left', 'right']:
        sl = lay.copy()
        if side == 'left': sl[:, rg['l'] + 4:, 3] = 0
        else: sl[:, :rg['r'] - 4, 3] = 0
        al = sl[:, :, 3]
        if (al > 80).sum() < 30: continue
        yy, xx = np.where(al > 80)
        px, py = (xx.min() + xx.max()) / 2, (yy.min() + yy.max()) / 2
        x0, y0, x1, y1 = rg[side]; bx0, by0, bx1, by1 = brg[side]
        tx = bx0 + (px - x0) / max(x1 - x0, 1) * (bx1 - bx0)
        ty = by0 + (py - y0) / max(y1 - y0, 1) * (by1 - by0)
        crop = Image.fromarray(sl).crop((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1))
        crop = crop.resize((max(1, round(crop.width * s)), max(1, round(crop.height * s))), Image.LANCZOS)
        c = Image.new('RGBA', blank_im.size, (0, 0, 0, 0))
        c.paste(crop, (int(tx - crop.width / 2), int(ty - crop.height / 2)), crop)
        fake = dict(cx=blm['cx'], top=blm['top'], torso=blm['torso'], h=blm['h'])
        out = put(out, c, fake)  # scale 1, no offset
    return out
