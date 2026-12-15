"""Draw a stepped medallion carpet, with wool colour variation at yarn scale."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

w, h = 1472, 1072
red, madder, indigo, clay, straw, blue = (
    "#993c2b",
    "#652526",
    "#203344",
    "#bd653d",
    "#e2b575",
    "#447174",
)
cloth = Image.new("RGB", (w, h), indigo)
draw = ImageDraw.Draw(cloth)


def diamond(x, y, r, c):
    draw.polygon([(x - r, y), (x, y - r), (x + r, y), (x, y + r)], fill=c)


def star(x, y, r, c):
    diamond(x, y, r, c)
    k = int(r * 0.71)
    draw.rectangle((x - k, y - k, x + k, y + k), fill=c)


def medallion(x, y, c):
    star(x, y, 170, indigo)
    star(x, y, 159, straw)
    star(x, y, 151, c)
    hook = [(0, 100), (50, 50), (86, 50), (86, 84), (69, 84), (69, 70)]
    reflected = [(v, u) for u, v in hook]
    for a in (-1, 1):
        for b in (-1, 1):
            for path in (hook, reflected):
                points = [(x + a * u, y + b * v) for u, v in path]
                draw.line(points, fill=straw, width=9, joint="curve")
            diamond(x + a * 104, y + b * 104, 7, straw)
    for r, col in [
        (84, indigo),
        (76, clay),
        (69, madder),
        (50, straw),
        (43, indigo),
        (23, blue),
        (13, straw),
    ]:
        diamond(x, y, r, col)


for t, c in [
    (6, madder),
    (13, straw),
    (18, clay),
    (28, indigo),
    (34, straw),
    (39, madder),
    (99, straw),
    (105, indigo),
    (116, clay),
    (122, indigo),
    (127, red),
]:
    draw.rectangle((t, t, w - t, h - t), fill=c)
for edge, length in [(True, w), (False, h)]:
    steps = round((length - 138) / 51)
    for j in range(1, steps):
        for side in (-1, 1):
            p = round(69 + j * (length - 138) / steps)
            x, y = (
                (p, 69 if side < 0 else h - 69)
                if edge
                else (69 if side < 0 else w - 69, p)
            )
            for r, c in [
                (25, straw),
                (20, indigo if j % 2 else clay),
                (12, blue if j % 2 else madder),
                (5, straw),
            ]:
                diamond(x, y, r, c)
for x in [69, w - 69]:
    for y in [69, h - 69]:
        star(x, y, 27, straw)
        star(x, y, 18, indigo)
        diamond(x, y, 8, clay)
for x in range(136, w, 200):
    for y in range(136, h, 200):
        if x < 145 or x > w - 145 or y < 145 or y > h - 145:
            continue
        if (x + y - 272) % 400 == 0:
            for r, c in [
                (112, madder),
                (103, clay),
                (94, indigo),
                (52, blue),
                (42, straw),
                (35, madder),
                (16, clay),
            ]:
                diamond(x, y, r, c)
        else:
            star(x, y, 25, madder)
            star(x, y, 18, clay)
            diamond(x, y, 10, straw)
for i, x in enumerate([336, 736, 1136]):
    for j, y in enumerate([336, 736]):
        medallion(x, y, blue if (i + j) % 2 else madder)

rng = np.random.default_rng(718)
y, x = np.indices((h, w))
# A very slight waviness in the weft breaks the printed straight edges.
dx = np.rint(1.7 * np.sin(y * 0.068) + rng.normal(0, 0.74, (h, 1))).astype(int)
dy = np.rint(1.25 * np.sin(x * 0.031) + rng.normal(0, 0.5, (1, w))).astype(int)
rgb = np.asarray(cloth)[(y + dy).clip(0, h - 1), (x + dx).clip(0, w - 1)]
tone = (
    1
    + rng.normal(0, 0.098, (h, w))
    + rng.normal(0, 0.048, (h, 1))
    + rng.normal(0, 0.032, (1, w))
    + 0.044 * np.cos(y * 2.5)
    + 0.06 * np.cos(x * 2.71)
)
pile = Image.fromarray((rgb * tone[:, :, None]).clip(0, 255).astype("uint8"))
pile.resize((920, 670), Image.Resampling.LANCZOS).save(
    Path(__file__).resolve().parents[1] / "docs/assets/kilim.webp", quality=77, method=6
)
