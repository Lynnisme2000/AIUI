"""Split plant-buddy-sheet.png into 5 centered transparent stage PNGs."""
from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "assets"
SHEET = ROOT / "plant-buddy-sheet.png"
OUT = [ROOT / f"plant-buddy-{i}.png" for i in range(5)]
FG = 32
OUT_SIZE = 512


def is_fg_px(r: int, g: int, b: int) -> bool:
    return max(r, g, b) > FG


def keep_largest_cc(im: Image.Image) -> Image.Image:
    px = im.load()
    w, h = im.size
    seen = [[False] * w for _ in range(h)]
    best: list[tuple[int, int]] = []
    best_n = 0
    for y in range(h):
        for x in range(w):
            if seen[y][x] or px[x, y][3] < 20:
                seen[y][x] = True
                continue
            q = deque([(x, y)])
            seen[y][x] = True
            pts: list[tuple[int, int]] = []
            while q:
                cx, cy = q.popleft()
                pts.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx]:
                        seen[ny][nx] = True
                        if px[nx, ny][3] >= 20:
                            q.append((nx, ny))
            if len(pts) > best_n:
                best_n = len(pts)
                best = pts

    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opx = out.load()
    for x, y in best:
        opx[x, y] = px[x, y]
    if not best:
        return out

    xs = [p[0] for p in best]
    ys = [p[1] for p in best]
    l, t, r2, b2 = min(xs) - 14, min(ys) - 14, max(xs) + 14, max(ys) + 14
    for y in range(max(0, t), min(h, b2 + 1)):
        for x in range(max(0, l), min(w, r2 + 1)):
            if opx[x, y][3] == 0 and px[x, y][3] >= 20:
                close = False
                for dx in range(-6, 7):
                    for dy in range(-6, 7):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and opx[nx, ny][3] >= 20:
                            close = True
                            break
                    if close:
                        break
                if close:
                    opx[x, y] = px[x, y]
    return out


def center_square(subject: Image.Image, pad_ratio: float = 0.1) -> Image.Image:
    sw, sh = subject.size
    side = max(sw, sh)
    pad = max(28, int(round(side * pad_ratio)))
    cs = side + 2 * pad
    canvas = Image.new("RGBA", (cs, cs), (0, 0, 0, 0))
    canvas.paste(subject, ((cs - sw) // 2, (cs - sh) // 2), subject)
    return canvas


def main() -> None:
    sheet = Image.open(SHEET).convert("RGBA")
    w, h = sheet.size
    px = sheet.load()

    def is_fg(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        return is_fg_px(r, g, b)

    col = [sum(1 for y in range(h) if is_fg(x, y)) for x in range(w)]
    thresh = max(8, int(0.02 * h))
    runs: list[tuple[int, int]] = []
    on = False
    start = 0
    for x in range(w):
        if col[x] >= thresh and not on:
            start = x
            on = True
        elif col[x] < thresh and on:
            runs.append((start, x - 1))
            on = False
    if on:
        runs.append((start, w - 1))
    runs = [(a, b) for a, b in runs if sum(col[a : b + 1]) > 500]
    if len(runs) != 5:
        raise SystemExit(f"expected 5 runs, got {runs}")

    seeds = []
    for a, b in runs:
        m = sx = 0
        for x in range(a, b + 1):
            for y in range(h):
                if is_fg(x, y):
                    m += 1
                    sx += x
        seeds.append(sx / m)
    bounds = [0] + [int(round((seeds[i] + seeds[i + 1]) / 2)) for i in range(4)] + [w]

    for i, out_path in enumerate(OUT):
        x0, x1 = bounds[i], bounds[i + 1]
        xs: list[int] = []
        ys: list[int] = []
        for y in range(h):
            for x in range(x0, x1):
                if is_fg(x, y):
                    xs.append(x)
                    ys.append(y)
        l, t, r2, b2 = min(xs), min(ys), max(xs), max(ys)
        margin = 18
        L = max(0, l - margin)
        T = max(0, t - margin)
        R = min(w, r2 + 1 + margin)
        B = min(h, b2 + 1 + margin)
        crop = sheet.crop((L, T, R, B)).convert("RGBA")
        cpx = crop.load()
        cw, ch = crop.size
        for y in range(ch):
            for x in range(cw):
                r, g, b, a = cpx[x, y]
                gx = L + x
                if max(r, g, b) <= FG or (r < 28 and g < 28 and b < 28):
                    cpx[x, y] = (0, 0, 0, 0)
                    continue
                if gx < x0 - 2 or gx >= x1 + 2:
                    cpx[x, y] = (0, 0, 0, 0)
                    continue
                if r < 38 and g < 38 and b < 38 and max(r, g, b) - min(r, g, b) < 10:
                    cpx[x, y] = (0, 0, 0, 0)
        for y in range(ch):
            for x in range(cw):
                r, g, b, a = cpx[x, y]
                if a == 0:
                    continue
                if r <= 34 and g <= 34 and b <= 34:
                    n = 0
                    for dx, dy in (
                        (1, 0),
                        (-1, 0),
                        (0, 1),
                        (0, -1),
                        (1, 1),
                        (-1, -1),
                        (1, -1),
                        (-1, 1),
                    ):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < cw and 0 <= ny < ch and cpx[nx, ny][3] < 12:
                            n += 1
                    if n >= 2:
                        cpx[x, y] = (0, 0, 0, 0)

        crop = keep_largest_cc(crop)
        bb = crop.getbbox()
        if not bb:
            raise SystemExit(f"empty crop for stage {i}")
        subject = crop.crop(bb)
        canvas = center_square(subject, 0.12)
        canvas = canvas.resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
        bb = canvas.getbbox()
        canvas = center_square(canvas.crop(bb), 0.1)
        canvas = canvas.resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
        canvas.save(out_path, "PNG")
        bb = canvas.getbbox()
        cx = (bb[0] + bb[2]) / 2
        cy = (bb[1] + bb[3]) / 2
        print(
            f"wrote {out_path.name} bb={bb} center_off=({cx - OUT_SIZE / 2:.1f},{cy - OUT_SIZE / 2:.1f})"
        )


if __name__ == "__main__":
    main()
