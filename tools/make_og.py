import math
from qcw_og import EN, K, SOFT, render

OUT = "og.png"
NAME = ["色差計算機"]
SUBTITLE = ["色を引き継いだときの色差の累積と、", "2色の中間色を図で確かめる"]
CHIPS = [["CIE76 / CIE94", "CMC", "CIEDE2000"], ["5角度", "フロップインデックス", "中間色"]]
FIG_W = 430
if EN:
    OUT = "og-en.png"
    NAME = ["Color", "Difference", "(ΔE) Calculator"]
    SUBTITLE = ["See how color differences build up", "and find the midpoint of two colors"]
    CHIPS = [["CIE76 / CIE94", "CMC", "CIEDE2000"], ["5 angles", "Flop index", "Midpoint"]]


def arrow(d, p0, p1, color, w, head):
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    base = (p1[0] - head * math.cos(ang), p1[1] - head * math.sin(ang))
    d.line([p0, base], fill=color, width=w)
    left = (base[0] + head * 0.55 * math.sin(ang), base[1] - head * 0.55 * math.cos(ang))
    right = (base[0] - head * 0.55 * math.sin(ang), base[1] + head * 0.55 * math.cos(ang))
    d.polygon([p1, left, right], fill=color)


def figure(d, font):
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


render(OUT, NAME, SUBTITLE, CHIPS, figure)
