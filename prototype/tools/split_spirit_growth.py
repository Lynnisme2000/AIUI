"""Split spirit growth sheet into 5 transparent stage PNGs."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "assets"
SHEET = ROOT / "spirit-growth-sheet.png"
OUT = [
    ROOT / "spirit-sprout-0.png",
    ROOT / "spirit-sprout-1.png",
    ROOT / "spirit-sprout-2.png",
    ROOT / "spirit-sprout-3.png",
    ROOT / "spirit-sprout-4.png",
]


def chroma_cut(im: Image.Image) -> Image.Image:
    """Remove near-white / soft purple panel background."""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # bright paper / soft lilac panel
            bright = r > 235 and g > 230 and b > 235
            soft = r > 220 and g > 215 and b > 225 and max(r, g, b) - min(r, g, b) < 28
            # very pale lavender corners
            pale = r > 210 and g > 205 and b > 215 and abs(r - b) < 18 and abs(r - g) < 18
            if bright or soft or pale:
                px[x, y] = (r, g, b, 0)
    # flood from edges for leftover bg
    from collections import deque

    px = im.load()
    q = deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    seen = set()
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h):
            continue
        seen.add((x, y))
        r, g, b, a = px[x, y]
        if a == 0:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                q.append((nx, ny))
            continue
        if r > 205 and g > 200 and b > 210 and max(r, g, b) - min(r, g, b) < 35:
            px[x, y] = (r, g, b, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                q.append((nx, ny))

    bbox = im.getbbox()
    if bbox:
        pad = 8
        l, t, r2, b2 = bbox
        im = im.crop(
            (max(0, l - pad), max(0, t - pad), min(w, r2 + pad), min(h, b2 + pad))
        )
    return im


def try_rembg(im: Image.Image) -> Image.Image | None:
    try:
        from rembg import remove

        return remove(im.convert("RGBA"))
    except Exception as e:
        print("rembg skip:", e)
        return None


def main():
    sheet = Image.open(SHEET).convert("RGBA")
    w, h = sheet.size
    n = 5
    cell = w / n
    print("sheet", w, h, "cell", cell)

    # Prefer rembg on full sheet then crop, or crop then rembg
    for i, out in enumerate(OUT):
        left = int(round(i * cell))
        right = int(round((i + 1) * cell))
        # trim a few px of divider
        left_i = left + (6 if i else 2)
        right_i = right - (6 if i < n - 1 else 2)
        crop = sheet.crop((left_i, 8, right_i, h - 8))
        cut = try_rembg(crop)
        if cut is None:
            cut = chroma_cut(crop)
        else:
            # also trim empty
            bbox = cut.getbbox()
            if bbox:
                pad = 6
                l, t, r2, b2 = bbox
                cut = cut.crop(
                    (
                        max(0, l - pad),
                        max(0, t - pad),
                        min(cut.width, r2 + pad),
                        min(cut.height, b2 + pad),
                    )
                )
        cut.save(out, "PNG")
        print("wrote", out.name, cut.size)


if __name__ == "__main__":
    main()
