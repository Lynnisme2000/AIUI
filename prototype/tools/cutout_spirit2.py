"""Cleaner spirit cutout: keep orange/cream/scarf/hat; kill lavender bg + flecks."""
from pathlib import Path
from collections import deque
from PIL import Image, ImageFilter, ImageChops

SRC = Path(__file__).resolve().parents[1] / "assets"


def is_character(r, g, b):
    sat = max(r, g, b) - min(r, g, b)
    # orange / ginger fur
    if r > 130 and r >= g + 18 and r >= b + 20:
        return True
    # cream / white muzzle, paws, belly
    if r > 200 and g > 185 and b > 160 and sat < 70:
        return True
    # pink blush / lollipop
    if r > 200 and g > 120 and b > 140 and r > b and sat > 35:
        return True
    # purple scarf / hat / book (more saturated than bg)
    if b > 90 and b >= g + 12 and (b >= r - 5) and sat >= 38 and r < 180:
        return True
    # yellow stars
    if r > 210 and g > 170 and b < 120 and sat > 60:
        return True
    # dark line / eye / nose on character neighborhood handled later
    if r < 55 and g < 55 and b < 55:
        return "dark"
    return False


def cutout(path_in: Path, path_out: Path):
    im = Image.open(path_in).convert("RGBA")
    w, h = im.size
    px = im.load()
    mask = Image.new("L", (w, h), 0)
    mp = mask.load()

    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            kind = is_character(r, g, b)
            if kind is True:
                mp[x, y] = 255
            elif kind == "dark":
                # provisional; keep only if near character later
                mp[x, y] = 128

    # grow character core
    mask = mask.filter(ImageFilter.MaxFilter(5))
    mp = mask.load()

    # keep dark pixels only if adjacent to strong character
    for y in range(h):
        for x in range(w):
            if mp[x, y] != 128:
                continue
            near = False
            for ny in range(max(0, y - 2), min(h, y + 3)):
                for nx in range(max(0, x - 2), min(w, x + 3)):
                    if mp[nx, ny] == 255:
                        near = True
                        break
                if near:
                    break
            mp[x, y] = 255 if near else 0

    # another small dilate for outline
    mask = mask.filter(ImageFilter.MaxFilter(3))
    # smooth edge
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    mp = mask.load()

    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for y in range(h):
        for x in range(w):
            a = mp[x, y]
            if a < 8:
                continue
            r, g, b, _ = px[x, y]
            op[x, y] = (r, g, b, a)

    # remove leftover islands not connected to center mass
    cx, cy = w // 2, h // 2
    # find nearest opaque to center
    seed = None
    for rad in range(0, max(w, h)):
        for dy in range(-rad, rad + 1):
            for dx in range(-rad, rad + 1):
                x, y = cx + dx, cy + dy
                if 0 <= x < w and 0 <= y < h and op[x, y][3] > 200:
                    seed = (x, y)
                    break
            if seed:
                break
        if seed:
            break
    if seed:
        keep = Image.new("L", (w, h), 0)
        kp = keep.load()
        q = deque([seed])
        while q:
            x, y = q.popleft()
            if not (0 <= x < w and 0 <= y < h) or kp[x, y]:
                continue
            if op[x, y][3] < 20:
                continue
            kp[x, y] = 255
            q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
        # dilate keep a bit
        keep = keep.filter(ImageFilter.MaxFilter(3))
        kp = keep.load()
        for y in range(h):
            for x in range(w):
                if not kp[x, y]:
                    op[x, y] = (0, 0, 0, 0)

    bbox = out.getbbox()
    if bbox:
        pad = 12
        l, t, r2, b2 = bbox
        out = out.crop((max(0, l - pad), max(0, t - pad), min(w, r2 + pad), min(h, b2 + pad)))
    out.save(path_out, "PNG")
    print(path_in.name, "->", path_out.name, out.size)


def main():
    pairs = [
        ("spirit-xiaoya-0.jpg", "spirit-xiaoya-0-cut.png"),
        ("spirit-ref-corgi.png", "spirit-xiaoya-1-cut.png"),
        ("spirit-xiaoya-2.jpg", "spirit-xiaoya-2-cut.png"),
        ("spirit-xiaoya-3.jpg", "spirit-xiaoya-3-cut.png"),
    ]
    for src, dst in pairs:
        p = SRC / src
        if not p.exists():
            # fallback
            alt = SRC / src.replace("spirit-ref-corgi.png", "spirit-xiaoya-1.png")
            p = alt if alt.exists() else p
        if not p.exists():
            print("missing", src)
            continue
        cutout(p, SRC / dst)
    print("done")


if __name__ == "__main__":
    main()
