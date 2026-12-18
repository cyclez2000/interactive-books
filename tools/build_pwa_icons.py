#!/usr/bin/env python3
"""生成「交互式书房」PWA 图标（纯本地 Pillow，无外部资源）。"""

from __future__ import annotations

from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ICON_DIR = ROOT / "assets" / "icons"


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw_icon(size: int) -> Image.Image:
    s = 4
    w = size * s
    img = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    top = (22, 42, 70)
    bottom = (47, 91, 143)
    # 渐变底
    grad = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    px = grad.load()
    for y in range(w):
        c = lerp(top, bottom, y / max(1, w - 1))
        for x in range(w):
            # 轻微左上到右下光感
            t = min(1.0, (x * 0.35 + y) / (w * 1.35))
            cc = lerp(c, lerp(top, bottom, 0.25), t * 0.25)
            px[x, y] = (*cc, 255)
    mask = Image.new("L", (w, w), 0)
    md = ImageDraw.Draw(mask)
    radius = round(w * 0.22)
    md.rounded_rectangle((0, 0, w - 1, w - 1), radius=radius, fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img, "RGBA")

    # 细描边与内光
    bw = max(2, round(w * 0.008))
    d.rounded_rectangle((bw, bw, w - bw, w - bw), radius=radius - bw,
                        outline=(255, 248, 230, 45), width=bw)

    # 打开的书：左右书页带弧度
    def page(side: int) -> list[tuple[int, int]]:
        cx, ct, cb = w * 0.5, w * 0.32, w * 0.76
        ox, ot, ob = cx - side * w * 0.40, w * 0.245, w * 0.635
        pts: list[tuple[int, int]] = []
        for i in range(41):
            t = i / 40
            x = cx + (ox - cx) * t
            y = ct + (ot - ct) * t - w * 0.014 * math.sin(math.pi * t)
            pts.append((round(x), round(y)))
        for i in range(1, 21):
            t = i / 20
            x = ox + (cx - side * w * 0.385 - ox) * t
            y = ot + (ob - ot) * t + w * 0.010 * math.sin(math.pi * t)
            pts.append((round(x), round(y)))
        for i in range(1, 41):
            t = i / 40
            x = (cx - side * w * 0.385) + (cx - (cx - side * w * 0.385)) * t
            y = ob + (cb - ob) * t + w * 0.020 * math.sin(math.pi * t)
            pts.append((round(x), round(y)))
        return pts

    shadow = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    for side in (-1, 1):
        sd.polygon([(x, y + round(w * 0.026)) for x, y in page(side)], fill=(0, 0, 0, 95))
    shadow = shadow.filter(ImageFilter.GaussianBlur(w * 0.014))
    img.alpha_composite(shadow)
    d = ImageDraw.Draw(img, "RGBA")

    # 左侧书页
    left = page(-1)
    right = page(1)
    d.polygon(left, fill=(238, 224, 196, 255))
    d.polygon(right, fill=(255, 248, 233, 255))
    d.line([(w * 0.5, w * 0.32), (w * 0.5, w * 0.76)], fill=(181, 145, 80, 255), width=max(3, round(w * 0.012)))
    # 书页边线
    d.line(left + [left[0]], fill=(188, 153, 92, 220), width=max(2, round(w * 0.006)))
    d.line(right + [right[0]], fill=(188, 153, 92, 180), width=max(2, round(w * 0.006)))

    # 书页文字线：蓝墨色 + 金色首行
    lw = max(3, round(w * 0.012))
    for idx, offset in enumerate((0.355, 0.415, 0.475, 0.535, 0.595)):
        y = w * offset
        color = (191, 145, 68, 235) if idx == 0 else (70, 90, 118, 150)
        d.line([(w * 0.16, y + w * 0.014), (w * 0.44, y + w * 0.022)], fill=color, width=lw)
        d.line([(w * 0.56, y + w * 0.022), (w * 0.84, y + w * 0.014)], fill=color, width=lw)

    # 金色书签 / 光点
    d.polygon([(w * 0.68, w * 0.155), (w * 0.755, w * 0.155), (w * 0.755, w * 0.305),
               (w * 0.7175, w * 0.278), (w * 0.68, w * 0.305)], fill=(210, 119, 79, 255))
    # 顶部小星
    cx, cy, r = w * 0.5, w * 0.125, w * 0.024
    d.polygon([(cx, cy - r * 1.9), (cx + r * 0.55, cy - r * 0.55), (cx + r * 1.9, cy),
               (cx + r * 0.55, cy + r * 0.55), (cx, cy + r * 1.9), (cx - r * 0.55, cy + r * 0.55),
               (cx - r * 1.9, cy), (cx - r * 0.55, cy - r * 0.55)], fill=(246, 213, 145, 235))
    return img.resize((size, size), Image.LANCZOS)


SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="交互式书房 app 图标">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#162a46"/>
      <stop offset="1" stop-color="#2f5b8f"/>
    </linearGradient>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#07111f" flood-opacity=".45"/>
    </filter>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <rect x="5" y="5" width="502" height="502" rx="107" fill="none" stroke="#fff8e6" stroke-opacity=".18" stroke-width="4"/>
  <g filter="url(#sh)">
    <path d="M256 164Q172 134 51 125l8 200q112 18 197 64z" fill="#ecdec2"/>
    <path d="M256 164q84-30 205-39l-8 200q-112 18-197 64z" fill="#fff8e9"/>
  </g>
  <path d="M256 164v325" stroke="#b59150" stroke-width="7"/>
  <path d="M256 164Q172 134 51 125l8 200q112 18 197 64M256 164q84-30 205-39l-8 200q-112 18-197 64" fill="none" stroke="#bc995c" stroke-opacity=".8" stroke-width="3"/>
  <g stroke-linecap="round" stroke-width="6">
    <path d="M82 182l135 14M84 214l133 15M86 246l132 15M87 278l131 16M89 310l130 17" stroke="#465a76" stroke-opacity=".65"/>
    <path d="M430 182l-135 14M428 214l-133 15M426 246l-132 15M425 278l-131 16M423 310l-130 17" stroke="#465a76" stroke-opacity=".65"/>
    <path d="M82 171l135 14M430 173l-134 13" stroke="#bf9144" stroke-width="7"/>
  </g>
  <path d="M348 79h38v77l-19-14-19 14z" fill="#d2774f"/>
  <path d="M256 64l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z" fill="#f6d591" opacity=".92"/>
</svg>
"""


def main() -> None:
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    (ICON_DIR / "icon.svg").write_text(SVG, encoding="utf-8")
    img512 = draw_icon(512)
    img512.save(ICON_DIR / "icon-512.png", optimize=True)
    draw_icon(192).save(ICON_DIR / "icon-192.png", optimize=True)
    draw_icon(180).convert("RGB").save(ICON_DIR / "apple-touch-icon.png", optimize=True)
    print("generated PWA icons in assets/icons")


if __name__ == "__main__":
    main()
