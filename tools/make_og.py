import math, pathlib, sys
from PIL import Image, ImageDraw, ImageFont

# ---- ツールごとに変えるところ ----
OUT = "og.png"
NAME = ["色差計算機"]
SUBTITLE = ["色を引き継いだときの色差の累積と、", "2色の中間色を図で確かめる"]
CHIPS = [["CIE76 / CIE94", "CMC", "CIEDE2000"], ["5角度", "フロップインデックス", "中間色"]]
FIG_W = 430
EN = "--en" in sys.argv
if EN:
    sys.argv.remove("--en")
    OUT = "og-en.png"
    NAME = ["Color", "Difference", "(ΔE) Calculator"]
    SUBTITLE = ["See how color differences build up", "and find the midpoint of two colors"]
    CHIPS = [["CIE76 / CIE94", "CMC", "CIEDE2000"], ["5 angles", "Flop index", "Midpoint"]]


def arrow(d, p0, p1, color, w, head):
    """p0 から p1 への矢印（先端は p1）"""
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    base = (p1[0] - head * math.cos(ang), p1[1] - head * math.sin(ang))
    d.line([p0, base], fill=color, width=w)
    left = (base[0] + head * 0.55 * math.sin(ang), base[1] - head * 0.55 * math.cos(ang))
    right = (base[0] - head * 0.55 * math.sin(ang), base[1] + head * 0.55 * math.cos(ang))
    d.polygon([p1, left, right], fill=color)


def figure(d, font):
    """a*b* 平面：許容範囲の楕円と、A → B → C と引き継いだ色のずれ"""
    s, lw = FIG_W * K, 7 * K
    c, p, x = [(s * u, s * v) for u, v in ((0.42, 0.60), (0.60, 0.44), (0.74, 0.24))]
    r = s * 0.055
    d.line([(s * 0.08, c[1]), (s * 0.92, c[1])], fill=(255, 255, 255, 90), width=lw // 2)
    d.line([(c[0], s * 0.08), (c[0], s * 0.92)], fill=(255, 255, 255, 90), width=lw // 2)
    cx, cy, rx, ry = c[0], c[1] - s * 0.08, s * 0.40, s * 0.38
    for i in range(40):
        a0, a1 = 2 * math.pi * i / 40, 2 * math.pi * (i + 0.55) / 40
        d.line([(cx + rx * math.cos(a0 + (a1 - a0) * k / 6), cy + ry * math.sin(a0 + (a1 - a0) * k / 6)) for k in range(7)], fill=(255, 255, 255, 170), width=lw // 2)

    def seg(a, b, col, w, head):
        L = math.dist(a, b)
        ux, uy, gap = (b[0] - a[0]) / L, (b[1] - a[1]) / L, r + w * 0.6
        arrow(d, (a[0] + ux * gap, a[1] + uy * gap), (b[0] - ux * gap, b[1] - uy * gap), col, w, head)
    seg(c, x, (255, 255, 255, 130), lw // 2, lw * 2.1)
    seg(c, p, (255, 255, 255), lw, lw * 2.6)
    seg(p, x, (255, 255, 255), lw, lw * 2.6)
    for q in (c, p, x):
        d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=(255, 255, 255))
    lab = font("Bold", 24)
    d.text((c[0] + 22 * K, c[1] + 8 * K), "A", font=lab, fill=(255, 255, 255))
    d.text((p[0] + 24 * K, p[1] + 2 * K), "B", font=lab, fill=(255, 255, 255))
    d.text((x[0] + 24 * K, x[1] - 14 * K), "C", font=lab, fill=(255, 255, 255))
    d.text((s * 0.92 - 40 * K, c[1] + 8 * K), "a*", font=lab, fill=SOFT)
    d.text((c[0] - 34 * K, s * 0.06), "b*", font=lab, fill=SOFT)


# ---- ここから下は QC Workbench の og 画像で共通（qc-workbench-new-tool の references/images.md） ----
REPO = pathlib.Path(__file__).resolve().parent.parent
FONT_DIRS = [pathlib.Path(sys.argv[1])] if len(sys.argv) > 1 else [pathlib.Path("C:/Windows/Fonts"), pathlib.Path.home() / ".fonts"]
FONT_FILES = {"Regular": ["BIZUDPGothic-Regular.ttf", "BIZ-UDGothicR.ttc"], "Bold": ["BIZUDPGothic-Bold.ttf", "BIZ-UDGothicB.ttc"]}
TOP, BOTTOM = (29, 92, 150), (26, 83, 136)
SOFT = (222, 232, 244)
K = 2
MARGIN, GAP = 72, 48


def font(weight, size):
    for d in FONT_DIRS:
        for name in FONT_FILES[weight]:
            path = d / name
            if not path.exists():
                continue
            for index in range(4):
                try:
                    f = ImageFont.truetype(str(path), size * K, index=index)
                except OSError:
                    break
                if f.getname()[0] == "BIZ UDPGothic":
                    return f
    sys.exit(f"BIZ UDPGothic（{weight}）が見つからない。フォントのフォルダを引数で指定する")


def main():
    W, H = 1200 * K, 630 * K
    im = Image.new("RGB", (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        g.line([(0, y), (W, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))

    left = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(left)
    d.text((0, 0), "QC Workbench", font=font("Regular", 28), fill=SOFT)
    y = 44
    for line in NAME:
        d.text((-2 * K, y * K), line, font=font("Bold", 66), fill=(255, 255, 255))
        y += 80
    y += 16
    for line in SUBTITLE:
        d.text((0, y * K), line, font=font("Regular", 27), fill=SOFT)
        y += 42
    y += 26
    pf = font("Regular", 22)
    for row in CHIPS:
        x = 0
        for name in row:
            w = d.textlength(name, font=pf) + 40 * K
            d.rounded_rectangle([x, y * K, x + w, (y + 46) * K], radius=23 * K, fill=(255, 255, 255, 28), outline=(255, 255, 255, 110), width=2 * K)
            d.text((x + 20 * K, (y + 9) * K), name, font=pf, fill=(255, 255, 255))
            x += w + 12 * K
        y += 56

    right = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    figure(ImageDraw.Draw(right), font)

    lb, rb = left.getbbox(), right.getbbox()
    M = MARGIN * K
    lx, ly = M - lb[0], (H - (lb[3] - lb[1])) // 2 - lb[1]
    rx, ry = W - M - rb[2], (H - (rb[3] - rb[1])) // 2 - rb[1]
    assert lb[2] + lx + GAP * K <= rb[0] + rx, "左の文字と右の図が近すぎる"
    assert ly + lb[1] >= M // 2, "上下の余白が狭すぎる"
    im.paste(left, (lx, ly), left)
    im.paste(right, (rx, ry), right)
    im.resize((1200, 630), Image.LANCZOS).save(REPO / OUT, optimize=True)
    print(f"{OUT} を書き出した")


if __name__ == "__main__":
    main()
