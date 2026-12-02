import sys; sys.path.insert(0,'/tmp/claude-0/sc/tools')
from xfer import *
from cut import load, bg_mask, components, soft_alpha, rgba
from PIL import ImageFilter
import cairosvg, io

def trim(im):
    a = np.asarray(im)[:, :, 3]; ys, xs = np.where(a > 10)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

def place_rel(b, layer, width_frac, top_frac, cx_frac=0.0):
    """Put a print on a blank: width as a share of torso width, top as a share of shirt height below the collar."""
    ba = np.asarray(b)[:, :, 3] / 255; lm = landmarks(ba)
    w = lm['torso'] * width_frac; s = w / layer.width
    L = layer.resize((round(layer.width * s), round(layer.height * s)), Image.LANCZOS)
    c = Image.new('RGBA', b.size, (0, 0, 0, 0))
    c.paste(L, (int(lm['cx'] + cx_frac * lm['torso'] - L.width / 2), int(lm['top'] + top_frac * lm['h'])), L)
    return put(b, c, dict(cx=lm['cx'], top=lm['top'], torso=lm['torso'], h=lm['h']))

def mono(alpha, rgb):
    """A one-colour print layer from an alpha mask."""
    h, w = alpha.shape
    return Image.fromarray(np.dstack([np.full((h, w, 3), rgb, np.uint8), (alpha * 255).astype(np.uint8)]))

NAVY = (31, 42, 68)
def blank_c(fit, colour, side):
    if colour != 'navy': return blank(fit, colour, side)
    w = np.asarray(blank(fit, 'charcoal', side)).astype(np.float32)
    lum = w[:, :, :3].mean(axis=2, keepdims=True)
    med = np.median(lum[w[:, :, 3] > 250])
    rgb = np.clip((lum / med) ** 1.2 * np.array(NAVY, np.float32), 0, 255)
    return Image.fromarray(np.dstack([rgb, w[:, :, 3:]]).astype(np.uint8))

# ---------- SP Essential prints ----------
def sp_front(colour_hex):
    svg = open('/home/user/shopsmugpara/public/brand/sp-monogram.svg').read().replace('#111111', colour_hex)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=900)
    return trim(Image.open(io.BytesIO(png)).convert('RGBA'))

def sp_back(dark_tee):
    im = Image.open('/tmp/claude-0/sc/in/6.jpg').convert('RGB').crop((570, 700, 940, 930))
    im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS).rotate(9, Image.BICUBIC, expand=True, fillcolor=(22, 22, 24))
    im = im.filter(ImageFilter.UnsharpMask(radius=3, percent=80, threshold=2))
    a = np.asarray(im).astype(np.float32); L = a.mean(axis=2)
    al = np.clip((L - 55) / (135 - 55), 0, 1)
    # keep only the print block (drop shirt-edge specks)
    lab, n = ndi.label(al > 0.3); sizes = ndi.sum(np.ones_like(al), lab, range(1, n + 1))
    keep = np.isin(lab, np.where(sizes > 400)[0] + 1)
    keep = ndi.binary_dilation(keep, iterations=6)
    al *= keep
    # crop away the rotated frame edges
    al[:40] = 0; al[-40:] = 0; al[:, :60] = 0; al[:, -60:] = 0
    lay = Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8))
    if not dark_tee:
        inv = 255 - a
        lay = Image.fromarray(np.dstack([inv * 0.55, al * 255]).astype(np.uint8)) if False else Image.fromarray(np.dstack([np.clip(inv - 40, 0, 255), al * 255]).astype(np.uint8))
    return trim(lay)

# ---------- Smugglers Essential prints ----------
def arc_mask():
    rgb = load('/tmp/claude-0/sc/in/ess-black.jpg')
    y = (rgb[:, :, 0] + rgb[:, :, 1]) / 2 - rgb[:, :, 2]  # yellowness
    al = np.clip((y - 25) / (90 - 25), 0, 1)
    al[:200] = 0; al[560:] = 0  # print band only (drops the neck tag and hem skull)
    ys, xs = np.where(al > 0.2)
    return al[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def rifles_mask():
    rgb = load('/tmp/claude-0/sc/in/plata.jpg')[1380:1650, 400:720]
    L = rgb.mean(axis=2)
    al = np.clip((L - 50) / (170 - 50), 0, 1)
    ys, xs = np.where(al > 0.2)
    return al[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
