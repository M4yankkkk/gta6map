#!/usr/bin/env python3
"""
Generate original 1x and 2x MapLibre sprite sheets (atlas.png / atlas.json)
for Vice City CTF mission category markers, solved states, selection halo, and clusters.
"""

import json
import math
import os
from PIL import Image, ImageDraw

OUT_DIR = "public/maps/atlas-v1/sprites"

CATEGORIES = {
    "web": (45, 212, 191),        # Cyan
    "crypto": (245, 185, 66),     # Amber Gold
    "forensics": (96, 165, 250),  # Sky Blue
    "rev": (192, 132, 252),       # Violet
    "pwn": (255, 79, 139),        # Coral Neon
    "osint": (52, 211, 153),      # Emerald
    "misc": (251, 146, 60),       # Tangerine
}


def draw_category_glyph(draw: ImageDraw.ImageDraw, cat: str, cx: float, cy: float, r: float, color: tuple):
    w = max(2, int(round(r * 0.17)))
    if cat == "web":
        # Globe + meridian
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=w)
        draw.ellipse([cx - r * 0.48, cy - r, cx + r * 0.48, cy + r], outline=color, width=max(1, w - 1))
        draw.line([cx - r, cy, cx + r, cy], fill=color, width=max(1, w - 1))
    elif cat == "crypto":
        # Key / lock ring + bit
        kr = r * 0.44
        draw.ellipse([cx - r * 0.85, cy - kr, cx - r * 0.85 + kr * 2, cy + kr], outline=color, width=w)
        draw.line([cx - r * 0.85 + kr * 2, cy, cx + r * 0.9, cy], fill=color, width=w)
        draw.line([cx + r * 0.5, cy, cx + r * 0.5, cy + r * 0.45], fill=color, width=w)
        draw.line([cx + r * 0.85, cy, cx + r * 0.85, cy + r * 0.35], fill=color, width=w)
    elif cat == "forensics":
        # Magnifying glass
        mr = r * 0.58
        draw.ellipse([cx - r * 0.8, cy - r * 0.8, cx - r * 0.8 + mr * 2, cy - r * 0.8 + mr * 2], outline=color, width=w)
        draw.line([cx + r * 0.18, cy + r * 0.18, cx + r * 0.85, cy + r * 0.85], fill=color, width=w + 1)
    elif cat == "rev":
        # Code brackets < / >
        draw.line([cx - r * 0.35, cy - r * 0.55, cx - r * 0.85, cy, cx - r * 0.35, cy + r * 0.55], fill=color, width=w)
        draw.line([cx + r * 0.35, cy - r * 0.55, cx + r * 0.85, cy, cx + r * 0.35, cy + r * 0.55], fill=color, width=w)
        draw.line([cx + r * 0.15, cy - r * 0.65, cx - r * 0.15, cy + r * 0.65], fill=color, width=max(1, w - 1))
    elif cat == "pwn":
        # Terminal prompt >_
        draw.line([cx - r * 0.7, cy - r * 0.48, cx - r * 0.1, cy, cx - r * 0.7, cy + r * 0.48], fill=color, width=w)
        draw.line([cx + r * 0.05, cy + r * 0.48, cx + r * 0.75, cy + r * 0.48], fill=color, width=w)
    elif cat == "osint":
        # Eye / radar target
        draw.arc([cx - r, cy - r * 0.65, cx + r, cy + r * 0.65], 190, 350, fill=color, width=w)
        draw.arc([cx - r, cy - r * 0.65, cx + r, cy + r * 0.65], 10, 170, fill=color, width=w)
        pr = r * 0.34
        draw.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=color)
    else:
        # Misc: diamond puzzle star
        pts = [
            (cx, cy - r * 0.9),
            (cx + r * 0.32, cy - r * 0.32),
            (cx + r * 0.9, cy),
            (cx + r * 0.32, cy + r * 0.32),
            (cx, cy + r * 0.9),
            (cx - r * 0.32, cy + r * 0.32),
            (cx - r * 0.9, cy),
            (cx - r * 0.32, cy - r * 0.32),
        ]
        draw.polygon(pts, outline=color, width=w)


def make_marker_icon(cat: str, color: tuple, solved: bool, size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx = size / 2
    cy = size / 2
    pad = size * 0.14
    r_outer = size / 2 - pad

    # Octagonal tactical shield badge
    pts = []
    for i in range(8):
        ang = math.radians(22.5 + i * 45)
        pts.append((cx + r_outer * math.cos(ang), cy + r_outer * math.sin(ang)))

    if solved:
        fill = (15, 23, 42, 215)
        border = (71, 85, 105, 220)
        glyph_color = (148, 163, 184, 210)
    else:
        fill = (8, 13, 25, 242)
        border = (*color, 255)
        glyph_color = (248, 250, 252, 255)

    draw.polygon(pts, fill=fill, outline=border, width=max(2, int(round(size * 0.065))))
    draw_category_glyph(draw, cat, cx, cy, r_outer * 0.48, glyph_color)

    if solved:
        # Emerald check badge in bottom-right corner
        bx = size * 0.76
        by = size * 0.76
        br = size * 0.19
        draw.ellipse([bx - br, by - br, bx + br, by + br], fill=(16, 185, 129, 255), outline=(6, 9, 17, 255), width=max(1, int(round(size * 0.04))))
        draw.line(
            [bx - br * 0.45, by, bx - br * 0.1, by + br * 0.35, bx + br * 0.48, by - br * 0.35],
            fill=(6, 9, 17, 255),
            width=max(2, int(round(size * 0.055))),
        )
    return img


def make_selected_halo(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx = cy = size / 2
    r1 = size * 0.45
    r2 = size * 0.37
    w = max(2, int(round(size * 0.045)))
    draw.ellipse([cx - r1, cy - r1, cx + r1, cy + r1], outline=(255, 79, 139, 230), width=w)
    draw.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=(45, 212, 191, 180), width=max(1, w - 1))
    return img


def make_cluster_badge(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx = cy = size / 2
    r = size * 0.42
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(9, 14, 28, 240), outline=(255, 79, 139, 245), width=max(2, int(round(size * 0.07))))
    return img


def build_sheet(pixel_ratio: int):
    icon_base = 36 * pixel_ratio
    halo_base = 52 * pixel_ratio
    cluster_base = 38 * pixel_ratio

    icons: list[tuple[str, Image.Image]] = []
    for cat, color in CATEGORIES.items():
        icons.append((f"marker-{cat}-avail", make_marker_icon(cat, color, False, icon_base)))
        icons.append((f"marker-{cat}-solved", make_marker_icon(cat, color, True, icon_base)))
    icons.append(("marker-selected-halo", make_selected_halo(halo_base)))
    icons.append(("cluster-badge", make_cluster_badge(cluster_base)))

    cols = 6
    cell = halo_base + 4 * pixel_ratio
    rows = math.ceil(len(icons) / cols)
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    meta = {}

    for idx, (name, im) in enumerate(icons):
        col = idx % cols
        row = idx // cols
        x = col * cell
        y = row * cell
        sheet.paste(im, (x, y))
        meta[name] = {
            "x": x,
            "y": y,
            "width": im.width,
            "height": im.height,
            "pixelRatio": pixel_ratio,
        }

    suffix = "@2x" if pixel_ratio == 2 else ""
    sheet.save(os.path.join(OUT_DIR, f"atlas{suffix}.png"))
    with open(os.path.join(OUT_DIR, f"atlas{suffix}.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_sheet(1)
    build_sheet(2)
    print("Generated 1x and 2x sprite sheets.")


if __name__ == "__main__":
    main()

