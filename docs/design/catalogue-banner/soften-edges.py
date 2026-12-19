"""Make the Challenges banner's light and dark images from the source artwork.

Run from the repo root (needs Pillow and NumPy):
    python3 docs/design/catalogue-banner/soften-edges.py apps/web/src/charcoal-journey.webp apps/web/src

Light: the paper is lifted to cream (--banner-band), and the picture is extended a
little, blurred more and more towards its edges and faded to transparent, so it
melts into the page with no visible edge.
Dark: the paper becomes the dark band colour, so only the inked parts show on the dark page.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src_path, out_dir = sys.argv[1], sys.argv[2]
src = Image.open(src_path).convert('RGB')
W, H = src.size
A = np.asarray(src).astype(float)
PAPER = np.array([0xF5, 0xD3, 0xB0], float)  # the artwork's own paper colour
CREAM = np.array([0xF7, 0xEF, 0xE3], float)  # must match --banner-band in styles.css
NIGHT = np.array([0x17, 0x1B, 0x20], float)  # the dark --banner-band
LUM = np.array([0.299, 0.587, 0.114])


def smooth(v):
    c = np.clip(v, 0, 1)
    return c * c * (3 - 2 * c)


def soft_edges(a):
    pl = pr = int(W * 0.05)
    pt, pb = int(H * 0.08), int(H * 0.08)
    NW, NH = W + pl + pr, H + pt + pb
    pad = np.pad(a, ((pt, pb), (pl, pr), (0, 0)), mode='reflect')
    big = Image.fromarray(np.clip(pad, 0, 255).astype('uint8'))
    stack = np.stack([pad] + [np.asarray(big.filter(ImageFilter.GaussianBlur(r))).astype(float) for r in (2, 5, 10, 18, 30)])
    yy, xx = np.mgrid[0:NH, 0:NW]
    s = smooth(np.minimum(xx, NW - 1 - xx) / (pl + W * 0.12)) * smooth(yy / (pt + H * 0.10)) * smooth((NH - 1 - yy) / (pb + H * 0.18))
    level = (1 - s) * 5
    lo = np.floor(level).astype(int)
    hi = np.minimum(lo + 1, 5)
    f = (level - lo)[..., None]
    img = stack[lo, yy, xx] * (1 - f) + stack[hi, yy, xx] * f
    a_out = np.clip(s * 1.2, 0, 1)
    return Image.fromarray(np.dstack([np.clip(img, 0, 255), a_out * 255]).astype('uint8'), 'RGBA')


# Light: move light tones from the paper colour to cream, leaving the ink alone.
weight = np.clip((A @ LUM - 70) / (PAPER @ LUM - 70), 0, 1)[..., None]
soft_edges(A + (CREAM - PAPER) * weight).save(f'{out_dir}/catalogue-banner-light.webp', quality=80, alpha_quality=100, method=6)

# Dark: swap the paper for the dark band colour, keeping the ink, and lift black line work so it shows.
# (Baking the band in, rather than cutting the paper out with alpha, keeps the file small.)
distance = np.sqrt(((A - PAPER) ** 2).sum(-1))
ink = np.clip((distance - 45) / 70, 0, 1)  # below 45 is paper grain
ink = np.asarray(Image.fromarray((ink * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
lifted = A * 0.92 + (1 - np.clip(A @ LUM / 90, 0, 1))[..., None] * 45
soft_edges(lifted * ink[..., None] + NIGHT * (1 - ink[..., None])).save(f'{out_dir}/catalogue-banner-dark.webp', quality=80, alpha_quality=100, method=6)
