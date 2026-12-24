"""Turns the renders into the page's images. python tools/console/pack.py <folder of renders> console/assets"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(exist_ok=True)
layouts = json.loads((Path(__file__).parent / "layout.json").read_text())
to_linear = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
to_srgb = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - 0.055)


def load(name):
    return np.asarray(Image.open(src / f"r_{name}.png").convert("RGBA")).astype(np.float32) / 255


def save(a, name, q=86):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    im.save(out / f"{name}.webp", quality=q, alpha_quality=80, method=6)
    print(name, im.size, (out / f"{name}.webp").stat().st_size // 1024, "KB")


def feather(a, unit, m):
    """The shadow has to be gone before the picture ends."""
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / (unit * m * 0.8)
    a[..., 3] = np.clip((a[..., 3] - 0.035) / 0.965, 0, 1)  # the faint haze the shadow catcher leaves everywhere
    a[..., 3] *= np.clip(edge, 0, 1) ** 0.8
    return a


def blast(a, L, unit, seed=7):
    """Bead-blasted metal: a fine even grain on everything grey and lit, none on the glass, ink or colour."""
    noise = np.random.default_rng(seed).normal(size=a.shape[:2]).astype(np.float32)
    soft = (noise + np.roll(noise, 1, 0) + np.roll(noise, 1, 1) + np.roll(noise, (1, 1), (0, 1))) / 2
    lit = np.clip((a[..., :3].min(-1) - 0.38) / 0.12, 0, 1) * (a[..., 3] > 0.98)
    for x, y, w, h in L["keys"]:  # the keys are moulded, so they stay smooth
        k = [round((v + L["margin"]) * unit) for v in (y, y + h, x, x + w)]
        lit[k[0]:k[1], k[2]:k[3]] = 0
    a[..., :3] *= (1 + 0.021 * soft * lit)[..., None]
    return a


for key, L in layouts.items():
    (w, h), m = L["size"], L["margin"]
    base = load(f"{key}_off"); unit = base.shape[1] / (w + 2 * m)
    save(feather(blast(base.copy(), L, unit), unit, m), key)
    if key == "wide":  # the lamp picture is a small render's change in light, applied to the sharp one
        small = load(f"{key}_lamp"); size = (small.shape[1], small.shape[0])
        before = np.asarray(Image.fromarray((base * 255).astype(np.uint8), "RGBA").resize(size, Image.BOX)).astype(np.float32) / 255
        ratio = (to_linear(small[..., :3]) + 0.004) / (to_linear(before[..., :3]) + 0.004)
        ratio = np.stack([np.asarray(Image.fromarray(ratio[..., i]).resize((base.shape[1], base.shape[0]), Image.BICUBIC)) for i in range(3)], -1)
        lamp = base.copy(); lamp[..., :3] = to_srgb(to_linear(base[..., :3]) * np.clip(ratio, 0.2, 4))
        lamp = feather(blast(lamp, L, unit), unit, m)
        lamp[..., 3] = np.where(lamp[..., 3] > 0.98, lamp[..., 3], 0)  # the bench keeps its own shadow
        half = Image.fromarray((np.clip(lamp, 0, 1) * 255).astype(np.uint8), "RGBA").resize((base.shape[1] * 2 // 3, base.shape[0] * 2 // 3), Image.LANCZOS)
        save(np.asarray(half).astype(np.float32) / 255, f"{key}-lamp", 80)
    on = blast(load(f"{key}_on"), L, unit)
    crop = lambda x, y, cw, ch: on[round((y + m) * unit):round((y + m + ch) * unit), round((x + m) * unit):round((x + m + cw) * unit)]
    for i, (x, y, kw, kh) in enumerate(L["keys"]):
        save(crop(x - 1, y - 1, kw + 2, kh + 2), f"{key}-k{i + 1}")
    for i, (x, y) in enumerate(L["toggles"]):
        save(crop(x - 7.5, y - 7, 15, 15), f"{key}-t{i + 1}")
cap = load("wide_cap"); save(feather(cap, cap.shape[1] / 22, 2), "cap", 90)
