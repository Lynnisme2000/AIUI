from PIL import Image
from pathlib import Path

src_dir = Path(__file__).resolve().parents[1] / "assets"
files = [
    "spirit-xiaoya-0.jpg",
    "spirit-xiaoya-1.png",
    "spirit-xiaoya-2.jpg",
    "spirit-xiaoya-3.jpg",
]


def sample_bg(im: Image.Image):
    px = im.load()
    w, h = im.size
    pts = [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3), (w // 2, 2), (2, h // 2)]
    cols = [px[x, y][:3] for x, y in pts]
    r = sum(c[0] for c in cols) // len(cols)
    g = sum(c[1] for c in cols) // len(cols)
    b = sum(c[2] for c in cols) // len(cols)
    return (r, g, b)


def cutout(path_in: Path, path_out: Path):
    im = Image.open(path_in).convert("RGBA")
    bg = sample_bg(im)
    print(path_in.name, "bg~", bg, im.size)
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            dr, dg, db = r - bg[0], g - bg[1], b - bg[2]
            dist = (dr * dr + dg * dg + db * db) ** 0.5
            is_lav = (
                abs(r - g) < 28
                and abs(g - b) < 35
                and abs(r - b) < 40
                and 90 <= r <= 200
                and 80 <= g <= 185
                and 110 <= b <= 210
            )
            if dist < 48 or (is_lav and dist < 78):
                if dist < 32 or (is_lav and dist < 52):
                    px[x, y] = (r, g, b, 0)
                else:
                    t0, t1 = 32.0, 48.0
                    alpha = int(max(0, min(255, (dist - t0) / (t1 - t0) * 255)))
                    if is_lav:
                        alpha = int(alpha * 0.25)
                    px[x, y] = (r, g, b, alpha)

    # flood-fill from corners to kill leftover bg islands
    from collections import deque

    px = im.load()
    seen = set()
    q = deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    while q:
        x, y = q.popleft()
        if (x, y) in seen or x < 0 or y < 0 or x >= w or y >= h:
            continue
        seen.add((x, y))
        r, g, b, a = px[x, y]
        if a == 0:
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                q.append((nx, ny))
            continue
        dr, dg, db = r - bg[0], g - bg[1], b - bg[2]
        dist = (dr * dr + dg * dg + db * db) ** 0.5
        is_lav = (
            abs(r - g) < 32
            and abs(g - b) < 40
            and 85 <= r <= 205
            and 75 <= g <= 190
            and 100 <= b <= 215
        )
        if dist < 55 or is_lav:
            px[x, y] = (r, g, b, 0)
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                q.append((nx, ny))

    bbox = im.getbbox()
    if bbox:
        pad = 10
        l, t, r2, b2 = bbox
        l = max(0, l - pad)
        t = max(0, t - pad)
        r2 = min(w, r2 + pad)
        b2 = min(h, b2 + pad)
        im = im.crop((l, t, r2, b2))
    im.save(path_out, "PNG")
    print("  ->", path_out.name, im.size)


def main():
    for f in files:
        p = src_dir / f
        if not p.exists():
            print("missing", f)
            continue
        stem = f.rsplit(".", 1)[0]
        out = src_dir / f"{stem}-cut.png"
        cutout(p, out)
    print("done")


if __name__ == "__main__":
    main()
