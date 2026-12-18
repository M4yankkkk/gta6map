#!/usr/bin/env python3
"""
Generate MapLibre-compatible SDF font glyphs (.pbf) from local SIL OFL Lato fonts.
Outputs 256-codepoint PBF ranges under public/maps/atlas-v1/glyphs/<fontstack>/.
"""

import os
import struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt

FONTS = {
    "Lato Bold": "/usr/share/fonts/truetype/lato/Lato-Bold.ttf",
    "Lato Semibold": "/usr/share/fonts/truetype/lato/Lato-Semibold.ttf",
    "Lato Regular": "/usr/share/fonts/truetype/lato/Lato-Regular.ttf",
    "Lato Italic": "/usr/share/fonts/truetype/lato/Lato-Italic.ttf",
}

OUT_DIR = "public/maps/atlas-v1/glyphs"
FONT_SIZE = 24
BUFFER = 3
RADIUS = 8.0
CUTOFF = 0.25

# Cover Basic Latin + Latin-1 Supplement + General Punctuation (dashes, ellipsis)
RANGES = [
    (0, 255),
    (256, 511),
    (8192, 8447),
]


def encode_varint(n: int) -> bytes:
    buf = bytearray()
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            buf.append(b | 0x80)
        else:
            buf.append(b)
            break
    return bytes(buf)


def encode_sint32(n: int) -> bytes:
    zigzag = (n << 1) ^ (n >> 31)
    return encode_varint(zigzag & 0xFFFFFFFF)


def field_varint(field_num: int, val: int) -> bytes:
    return encode_varint((field_num << 3) | 0) + encode_varint(val)


def field_sint32(field_num: int, val: int) -> bytes:
    return encode_varint((field_num << 3) | 0) + encode_sint32(val)


def field_bytes(field_num: int, data: bytes) -> bytes:
    return encode_varint((field_num << 3) | 2) + encode_varint(len(data)) + data


def render_sdf_glyph(font: ImageFont.FreeTypeFont, codepoint: int):
    ch = chr(codepoint)
    # Skip control characters
    if codepoint < 32 or (127 <= codepoint < 160):
        return None

    advance = int(round(font.getlength(ch)))
    bbox = font.getbbox(ch)
    if bbox is None:
        return {
            "id": codepoint,
            "bitmap": b"",
            "width": 0,
            "height": 0,
            "left": 0,
            "top": 0,
            "advance": max(advance, 0),
        }

    x0, y0, x1, y1 = bbox
    gw = x1 - x0
    gh = y1 - y0
    if gw <= 0 or gh <= 0:
        return {
            "id": codepoint,
            "bitmap": b"",
            "width": 0,
            "height": 0,
            "left": 0,
            "top": 0,
            "advance": max(advance, 0),
        }

    # Upsample 2x for clean antialiasing before EDT, then downsample
    scale = 2
    cw = (gw + BUFFER * 2) * scale
    ch_px = (gh + BUFFER * 2) * scale
    hi_font = ImageFont.truetype(font.path, FONT_SIZE * scale)
    img = Image.new("L", (cw, ch_px), 0)
    draw = ImageDraw.Draw(img)
    # Draw shifted so bbox sits at BUFFER
    hi_bbox = hi_font.getbbox(ch)
    hx0, hy0 = hi_bbox[0], hi_bbox[1]
    draw.text((BUFFER * scale - hx0, BUFFER * scale - hy0), ch, fill=255, font=hi_font)

    arr = np.array(img, dtype=np.float32) / 255.0
    inside = arr >= 0.5
    outside = ~inside
    dist_out = distance_transform_edt(outside) / scale
    dist_in = distance_transform_edt(inside) / scale
    signed_dist = dist_out - dist_in

    # Downsample to target SDF dimensions
    w = gw + BUFFER * 2
    h = gh + BUFFER * 2
    sd_small = signed_dist.reshape(h, scale, w, scale).mean(axis=(1, 3))

    sdf = (1.0 - CUTOFF - sd_small / RADIUS) * 255.0
    sdf_u8 = np.clip(np.round(sdf), 0, 255).astype(np.uint8)

    # MapLibre glyph metrics: top is relative to baseline (ascent ~ 20)
    ascent, _ = font.getmetrics()
    left = x0 - BUFFER
    top = y0 - ascent

    return {
        "id": codepoint,
        "bitmap": sdf_u8.tobytes(),
        "width": w,
        "height": h,
        "left": left,
        "top": top,
        "advance": max(advance, 1),
    }


def serialize_glyph_pbf(stack_name: str, range_str: str, glyphs: list[dict]) -> bytes:
    glyph_msgs = []
    for g in glyphs:
        msg = bytearray()
        msg += field_varint(1, g["id"])
        if g["bitmap"]:
            msg += field_bytes(2, g["bitmap"])
        msg += field_varint(3, g["width"])
        msg += field_varint(4, g["height"])
        msg += field_sint32(5, g["left"])
        msg += field_sint32(6, g["top"])
        msg += field_varint(7, g["advance"])
        glyph_msgs.append(bytes(msg))

    stack_msg = bytearray()
    stack_msg += field_bytes(1, stack_name.encode("utf-8"))
    stack_msg += field_bytes(2, range_str.encode("utf-8"))
    for gm in glyph_msgs:
        stack_msg += field_bytes(3, gm)

    return field_bytes(1, bytes(stack_msg))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for stack_name, font_path in FONTS.items():
        if not os.path.exists(font_path):
            raise FileNotFoundError(f"Missing font: {font_path}")
        font = ImageFont.truetype(font_path, FONT_SIZE)
        stack_dir = os.path.join(OUT_DIR, stack_name)
        os.makedirs(stack_dir, exist_ok=True)

        for start, end in RANGES:
            range_str = f"{start}-{end}"
            glyphs = []
            for cp in range(start, end + 1):
                g = render_sdf_glyph(font, cp)
                if g is not None:
                    glyphs.append(g)
            pbf_bytes = serialize_glyph_pbf(stack_name, range_str, glyphs)
            out_path = os.path.join(stack_dir, f"{range_str}.pbf")
            with open(out_path, "wb") as f:
                f.write(pbf_bytes)
        print(f"Generated glyphs for {stack_name}")


if __name__ == "__main__":
    main()

