# Prestationsbilderna för Game Center (1024×1024 PNG utan alfa) i Santa Surfers vinterstil: natthimmel med norrsken,
# stjärnor och snödrivor, guldring, och en symbol per prestation (EXPANSION.md E5). Ritas i 2048×2048 och skalas ned
# (mjuka kanter). Ingen text utom siffror, så samma bild passar båda språken. Game Center visar bilden som en cirkel –
# allt viktigt ligger inom ringen.
#   python app/tools/gamecenter-bilder.py      → app/store/gamecenter/<id>.png (id = sista delen av vendorIdentifier)
#   python app/tools/gamecenter-bilder.py --ark <fil.png>   även ett ark med alla bilder (för granskning)
import math
import os
import random
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'store', 'gamecenter')
W = 2048
GULD, GULD2, GULDM = (255, 205, 70), (255, 236, 150), (190, 130, 30)
ROD, RODM, VIT, IS, ISM, ISD = (225, 40, 50), (150, 20, 35), (250, 252, 255), (200, 235, 255), (140, 195, 235), (70, 120, 180)
GRON, LILA, NATT = (70, 255, 170), (160, 100, 255), (10, 16, 44)
PEPP, PEPPM, PEPPL, ROSA = (190, 110, 55), (140, 75, 35), (215, 140, 80), (255, 130, 180)
FONT = next((f for f in ['C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if os.path.exists(f)), None)


def P(x):
    return int(round(x * W))


def bakgrund(seed):
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, W))
    px = ImageDraw.Draw(im)
    for y in range(W):   # himmel: djupblå → petrol
        t = y / W
        px.line([(0, y), (W, y)], fill=(int(10 + 14 * t), int(16 + 50 * t), int(48 + 46 * t)))
    for _ in range(90):  # stjärnor
        x, y, r = rnd.random() * W, rnd.random() * W * 0.62, rnd.choice([3, 4, 5, 7])
        px.ellipse([x - r, y - r, x + r, y + r], fill=(220, 235, 255))
    # norrsken: vågiga band i grönt och lila, suddade
    lag = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lag)
    for i, (f, y0, amp, fas, tj) in enumerate([(GRON, 0.30, 0.06, 0.3, 0.09), (LILA, 0.20, 0.05, 1.7, 0.07), (GRON, 0.42, 0.04, 2.9, 0.05)]):
        top, bot = [], []
        for k in range(0, 101):
            x = k / 100
            y = y0 + amp * math.sin(x * 6.0 + fas + seed * 0.37) + 0.02 * math.sin(x * 15 + fas)
            top.append((P(x), P(y - tj / 2)))
            bot.append((P(x), P(y + tj / 2)))
        ld.polygon(top + bot[::-1], fill=f + (120 if i != 1 else 95,))
    lag = lag.filter(ImageFilter.GaussianBlur(P(0.025)))
    im.paste(lag, (0, 0), lag)
    # snödrivor
    d = ImageDraw.Draw(im)
    d.ellipse([P(-0.3), P(0.78), P(0.75), P(1.35)], fill=(215, 235, 250))
    d.ellipse([P(0.35), P(0.74), P(1.35), P(1.35)], fill=(235, 246, 255))
    return im


def ring(im):
    d = ImageDraw.Draw(im)
    c, r = W / 2, P(0.485)
    for i, f in enumerate([GULDM, GULD, GULD2, GULD]):
        w = P(0.022) - i * P(0.005)
        d.ellipse([c - r + i * 6, c - r + i * 6, c + r - i * 6, c + r - i * 6], outline=f, width=max(6, w))
    # små stjärnor i ringen
    for a in range(0, 360, 45):
        x, y = c + (r - P(0.012)) * math.cos(math.radians(a - 90)), c + (r - P(0.012)) * math.sin(math.radians(a - 90))
        stjarna(d, x, y, P(0.014), VIT)


def glod(im, cx, cy, r, f=(255, 255, 255), a=110):
    lag = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(lag).ellipse([cx - r, cy - r, cx + r, cy + r], fill=f + (a,))
    lag = lag.filter(ImageFilter.GaussianBlur(r * 0.35))
    im.paste(lag, (0, 0), lag)


def stjarna(d, cx, cy, r, f, kant=None, kw=0, inre=0.45, rot=-90):
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * inre
        a = math.radians(rot + i * 36)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=f)
    if kant:
        d.line(pts + [pts[0]], fill=kant, width=kw, joint='curve')


def siffra(im, text, cx, cy, h, f=VIT, kant=NATT):
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, int(h)) if FONT else ImageFont.load_default()
    d.text((cx, cy), text, font=font, fill=f, anchor='mm', stroke_width=max(4, int(h * 0.09)), stroke_fill=kant)


def band(im, text, cy=0.80):
    # rött band med siffran (samma plats på alla bilder som har en siffra)
    d = ImageDraw.Draw(im)
    w, h = P(0.34), P(0.13)
    x0, y0 = W / 2 - w / 2, P(cy) - h / 2
    for s in (-1, 1):   # bandets ändar
        x = x0 if s < 0 else x0 + w
        d.polygon([(x, y0 + P(0.02)), (x + s * P(0.07), y0 + P(0.02)), (x + s * P(0.045), y0 + h / 2 + P(0.01)),
                   (x + s * P(0.07), y0 + h + P(0.02)), (x, y0 + h + P(0.02))], fill=RODM)
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=P(0.025), fill=ROD, outline=GULD, width=P(0.008))
    siffra(im, text, W / 2, P(cy) + P(0.004), h * 0.82)


def glaciar(d, cx, bas, b, h, topp=True):
    # isberg/glaciär: ljus framsida, mörkare skuggsida, snötopp
    l, r, t = (cx - b / 2, bas), (cx + b / 2, bas), (cx, bas - h)
    d.polygon([l, t, r], fill=ISM)
    d.polygon([t, (cx + b * 0.08, bas), r], fill=ISD)
    if topp:
        d.polygon([t, (cx - b * 0.16, bas - h * 0.66), (cx - b * 0.06, bas - h * 0.72), (cx + b * 0.02, bas - h * 0.62),
                   (cx + b * 0.12, bas - h * 0.7)], fill=VIT)
    for k in range(3):   # issprickor
        y = bas - h * (0.15 + 0.17 * k)
        d.line([(cx - b * 0.2 + k * 20, y), (cx - b * 0.08 + k * 20, y - h * 0.06)], fill=IS, width=P(0.006))


def kula(im, cx, cy, r):
    # en norrskenskula: julgranskula som glöder grönt/lila, med guldkapsyl
    glod(im, cx, cy, r * 1.7, GRON, 120)
    lag = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lag)
    for i in range(40, 0, -1):
        t = i / 40
        f = tuple(int(GRON[k] * (1 - t) * 0.9 + LILA[k] * t * 0.9) for k in range(3))
        rr = r * t
        ox, oy = -r * 0.25 * (1 - t), -r * 0.25 * (1 - t)
        ld.ellipse([cx + ox - rr, cy + oy - rr, cx + ox + rr, cy + oy + rr], fill=f + (255,))
    ld.ellipse([cx - r * 0.55, cy - r * 0.6, cx - r * 0.15, cy - r * 0.25], fill=(255, 255, 255, 170))
    ld.arc([cx - r * 0.95, cy - r * 0.35, cx + r * 0.95, cy + r * 0.35], 0, 180, fill=(255, 255, 255, 120), width=max(4, int(r * 0.06)))
    im.paste(lag, (0, 0), lag)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([cx - r * 0.28, cy - r * 1.16, cx + r * 0.28, cy - r * 0.9], radius=r * 0.06, fill=GULD, outline=GULDM, width=max(3, int(r * 0.04)))
    d.ellipse([cx - r * 0.12, cy - r * 1.36, cx + r * 0.12, cy - r * 1.12], outline=GULD, width=max(4, int(r * 0.06)))


def slade(d, cx, cy, s, f=ROD, rot=0):
    # röd släde med guldmedar (rot i grader för volten)
    def rp(x, y):
        a = math.radians(rot)
        return (cx + (x * math.cos(a) - y * math.sin(a)) * s, cy + (x * math.sin(a) + y * math.cos(a)) * s)
    d.polygon([rp(-1.0, -0.35), rp(0.75, -0.35), rp(0.95, -0.6), rp(1.05, -0.5), rp(0.85, 0.12), rp(-1.0, 0.12)], fill=f)
    d.polygon([rp(-1.0, -0.35), rp(0.75, -0.35), rp(0.72, -0.22), rp(-1.0, -0.22)], fill=RODM)
    for x in (-0.6, 0.45):
        d.line([rp(x, 0.12), rp(x, 0.38)], fill=GULDM, width=max(6, int(s * 0.09)))
    d.line([rp(-1.15, 0.38), rp(0.9, 0.38)], fill=GULD, width=max(8, int(s * 0.12)))
    d.line([rp(0.9, 0.38), rp(1.15, 0.1), rp(1.1, -0.05)], fill=GULD, width=max(8, int(s * 0.12)), joint='curve')
    d.line([rp(-1.15, 0.38), rp(-1.25, 0.28)], fill=GULD, width=max(8, int(s * 0.12)))


def pokal(d, cx, cy, s):
    for k in (-1, 1):   # handtagen (bakom bägaren)
        d.ellipse([cx + k * s * 0.85 - s * 0.38, cy - s * 0.9, cx + k * s * 0.85 + s * 0.38, cy - s * 0.1], outline=GULD, width=int(s * 0.14))
    d.polygon([(cx - s, cy - s), (cx + s, cy - s), (cx + s * 0.75, cy - s * 0.1), (cx + s * 0.25, cy + s * 0.35),
               (cx - s * 0.25, cy + s * 0.35), (cx - s * 0.75, cy - s * 0.1)], fill=GULD)
    d.polygon([(cx + s * 0.25, cy - s), (cx + s, cy - s), (cx + s * 0.75, cy - s * 0.1), (cx + s * 0.25, cy + s * 0.35)], fill=(235, 170, 45))
    d.rectangle([cx - s * 0.12, cy + s * 0.35, cx + s * 0.12, cy + s * 0.75], fill=GULDM)
    d.rounded_rectangle([cx - s * 0.55, cy + s * 0.72, cx + s * 0.55, cy + s * 0.98], radius=s * 0.06, fill=GULD)
    d.ellipse([cx - s * 1.0, cy - s * 1.12, cx + s * 1.0, cy - s * 0.88], fill=GULD2)
    stjarna(d, cx, cy - s * 0.4, s * 0.32, VIT)


def flamma(d, cx, cy, s):
    for f, k in [((255, 90, 30), 1.0), ((255, 160, 40), 0.72), ((255, 230, 120), 0.44)]:
        pts = []
        for i in range(0, 361, 6):
            a = math.radians(i)
            r = s * k * (1 - 0.5 * math.sin(a / 2) ** 8)
            x = cx + r * 0.72 * math.sin(a)
            y = cy + s * k * 0.35 - r * 1.25 * (0.5 - 0.5 * math.cos(a)) + r * 0.3
            pts.append((x, y))
        top = (cx, cy - s * k * 1.35)
        pts = [p if p[1] > cy - s * k * 0.5 else p for p in pts]
        d.polygon(pts, fill=f)
        d.polygon([(cx - s * k * 0.55, cy - s * k * 0.2), top, (cx + s * k * 0.55, cy - s * k * 0.2)], fill=f)


def gran(d, cx, bas, s):
    d.rectangle([cx - s * 0.12, bas - s * 0.25, cx + s * 0.12, bas], fill=(120, 70, 35))
    for i, (b, y) in enumerate([(1.0, 0.25), (0.8, 0.75), (0.58, 1.2)]):
        f = (30, 150, 80) if i % 2 == 0 else (40, 170, 90)
        d.polygon([(cx - s * b, bas - s * y), (cx + s * b, bas - s * y), (cx, bas - s * (y + 0.85))], fill=f)
        d.line([(cx - s * b * 0.7, bas - s * (y + 0.12)), (cx + s * b * 0.6, bas - s * (y + 0.3))], fill=GULD, width=int(s * 0.05))
    for x, y, f in [(-0.4, 0.45, ROD), (0.35, 0.6, (80, 160, 255)), (-0.15, 1.0, GULD), (0.25, 1.35, ROD), (0.05, 0.4, (255, 120, 200))]:
        d.ellipse([cx + s * x - s * 0.08, bas - s * y - s * 0.08, cx + s * x + s * 0.08, bas - s * y + s * 0.08], fill=f)
    stjarna(d, cx, bas - s * 2.08, s * 0.28, GULD, GULDM, int(s * 0.03))


def pil_bage(d, cx, cy, r, a0, a1, f, w):
    d.arc([cx - r, cy - r, cx + r, cy + r], a0, a1, fill=f, width=w)
    a = math.radians(a1)
    x, y = cx + r * math.cos(a), cy + r * math.sin(a)
    t = a + math.pi / 2   # tangent
    n = w * 1.6
    d.polygon([(x + n * math.cos(t), y + n * math.sin(t)), (x + n * 0.9 * math.cos(a), y + n * 0.9 * math.sin(a)),
               (x - n * 0.9 * math.cos(a), y - n * 0.9 * math.sin(a))], fill=f)


def jatte(d, cx, cy, s):
    # Frostjätten: blått ansikte, isskägg, iskrona
    d.ellipse([cx - s, cy - s * 1.05, cx + s, cy + s * 0.9], fill=(140, 195, 240))
    d.ellipse([cx - s * 0.98, cy - s * 0.3, cx - s * 0.6, cy + s * 0.1], fill=(120, 175, 225))
    for k in (-1, 1):   # ögon och bryn
        d.ellipse([cx + k * s * 0.38 - s * 0.14, cy - s * 0.32, cx + k * s * 0.38 + s * 0.14, cy - s * 0.06], fill=VIT)
        d.ellipse([cx + k * s * 0.38 - s * 0.06, cy - s * 0.24, cx + k * s * 0.38 + s * 0.06, cy - s * 0.1], fill=(20, 60, 120))
        d.polygon([(cx + k * s * 0.15, cy - s * 0.36), (cx + k * s * 0.62, cy - s * 0.5), (cx + k * s * 0.6, cy - s * 0.4), (cx + k * s * 0.15, cy - s * 0.3)], fill=VIT)
    d.polygon([(cx - s * 0.1, cy - s * 0.05), (cx + s * 0.1, cy - s * 0.05), (cx, cy + s * 0.18)], fill=(110, 165, 220))
    pts = [(cx - s * 0.95, cy + s * 0.05)]
    for i in range(9):   # skägg av istappar
        x = cx - s * 0.95 + i * s * 0.2375
        pts += [(x + s * 0.11, cy + s * (1.15 if i % 2 else 0.95))]
    pts += [(cx + s * 0.95, cy + s * 0.05), (cx + s * 0.5, cy + s * 0.3), (cx - s * 0.5, cy + s * 0.3)]
    d.polygon(pts, fill=(235, 248, 255))
    d.line([(cx - s * 0.3, cy + s * 0.38), (cx + s * 0.3, cy + s * 0.38)], fill=(30, 70, 130), width=int(s * 0.07))
    for i in range(5):   # krona
        x = cx - s * 0.7 + i * s * 0.35
        h = s * (0.75 if i == 2 else 0.5)
        d.polygon([(x - s * 0.16, cy - s * 0.82), (x, cy - s * 0.82 - h), (x + s * 0.16, cy - s * 0.82)], fill=IS)
        d.polygon([(x, cy - s * 0.82 - h), (x + s * 0.16, cy - s * 0.82), (x + s * 0.03, cy - s * 0.82)], fill=ISM)


def medalj(d, cx, cy, s):
    d.polygon([(cx - s * 0.75, cy - s * 1.9), (cx - s * 0.25, cy - s * 1.9), (cx + s * 0.25, cy - s * 0.6), (cx - s * 0.1, cy - s * 0.5)], fill=ROD)
    d.polygon([(cx + s * 0.75, cy - s * 1.9), (cx + s * 0.25, cy - s * 1.9), (cx - s * 0.25, cy - s * 0.6), (cx + s * 0.1, cy - s * 0.5)], fill=VIT)
    d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=GULDM)
    d.ellipse([cx - s * 0.9, cy - s * 0.9, cx + s * 0.9, cy + s * 0.9], fill=GULD)
    d.ellipse([cx - s * 0.72, cy - s * 0.72, cx + s * 0.72, cy + s * 0.72], outline=GULD2, width=int(s * 0.05))
    stjarna(d, cx, cy + s * 0.04, s * 0.55, GULD2, GULDM, int(s * 0.04))


def portar(d, cx, bas, s):
    for k, f in [(-1, ROD), (1, (40, 110, 230))]:
        x = cx + k * s
        d.line([(x, bas), (x, bas - s * 0.9)], fill=f, width=int(s * 0.08))
        d.polygon([(x, bas - s * 0.9), (x + (-k) * s * 0.35, bas - s * 0.78), (x, bas - s * 0.62)], fill=f)


# ---------- prestationerna ----------
def bakgrund_sol(seed):
    # Pepparkaksbergen (1.2): solnedgång i rosa/orange, sockerglitter och pepparkaksbruna kullar med glasyr
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, W))
    px = ImageDraw.Draw(im)
    for y in range(W):
        t = y / W
        px.line([(0, y), (W, y)], fill=(int(120 + 135 * t), int(60 + 110 * t), int(150 - 60 * t)))
    glod(im, W / 2, P(0.62), P(0.3), (255, 210, 120), 150)
    d = ImageDraw.Draw(im)
    for _ in range(70):
        x, y, r = rnd.random() * W, rnd.random() * W * 0.55, rnd.choice([3, 4, 6])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 240, 250))
    for (x0, x1, y0, f) in [(-0.3, 0.75, 0.76, PEPP), (0.35, 1.35, 0.72, PEPPL)]:
        d.ellipse([P(x0), P(y0), P(x1), P(1.4)], fill=f)
        d.arc([P(x0), P(y0), P(x1), P(1.4)], 200, 340, fill=VIT, width=P(0.02))
    return im


def hus(d, cx, bas, s):
    # pepparkakshus med glasyr, godisknappar och dörr
    d.rectangle([cx - s, bas - s * 1.1, cx + s, bas], fill=PEPP)
    d.polygon([(cx - s * 1.25, bas - s * 1.05), (cx, bas - s * 2.0), (cx + s * 1.25, bas - s * 1.05)], fill=PEPPM)
    d.line([(cx - s * 1.25, bas - s * 1.05), (cx, bas - s * 2.0), (cx + s * 1.25, bas - s * 1.05)], fill=VIT, width=int(s * 0.14), joint='curve')
    d.rounded_rectangle([cx - s * 0.28, bas - s * 0.7, cx + s * 0.28, bas], radius=s * 0.12, fill=PEPPM, outline=VIT, width=int(s * 0.06))
    for k in (-1, 1):
        x = cx + k * s * 0.62
        d.rectangle([x - s * 0.2, bas - s * 0.85, x + s * 0.2, bas - s * 0.45], fill=(255, 220, 120), outline=VIT, width=int(s * 0.05))
    for i, f in enumerate([ROD, (90, 200, 120), (80, 160, 255), ROSA]):
        x = cx - s * 0.75 + i * s * 0.5
        d.ellipse([x - s * 0.09, bas - s * 1.25, x + s * 0.09, bas - s * 1.07], fill=f)


def klubba(d, cx, cy, r, f1, f2, pinne=True):
    if pinne:
        d.line([(cx, cy), (cx, cy + r * 2.4)], fill=VIT, width=int(r * 0.22))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=f1)
    for i in range(6):   # spiral
        pil = [(cx + r * (0.15 + k / 40) * math.cos(math.radians(i * 60 + k * 9)), cy + r * (0.15 + k / 40) * math.sin(math.radians(i * 60 + k * 9))) for k in range(0, 34)]
        d.line(pil, fill=f2, width=max(4, int(r * 0.12)))


def hjarta(d, cx, cy, s, f=GULD, kant=GULDM):
    pts = []
    for i in range(0, 361, 4):
        t = math.radians(i)
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s / 16, cy - y * s / 16))
    d.polygon(pts, fill=f)
    d.line(pts + [pts[0]], fill=kant, width=max(6, int(s * 0.06)), joint='curve')
    d.ellipse([cx - s * 0.55, cy - s * 0.6, cx - s * 0.2, cy - s * 0.3], fill=GULD2)


def kung(d, cx, cy, s):
    # Pepparkakskungen: pepparkaksansikte med glasyr, guldkrona och röd kind
    d.ellipse([cx - s, cy - s, cx + s, cy + s * 0.95], fill=PEPP)
    d.arc([cx - s * 0.92, cy - s * 0.92, cx + s * 0.92, cy + s * 0.87], 0, 360, fill=VIT, width=int(s * 0.06))
    for k in (-1, 1):
        d.ellipse([cx + k * s * 0.36 - s * 0.12, cy - s * 0.3, cx + k * s * 0.36 + s * 0.12, cy - s * 0.06], fill=VIT)
        d.ellipse([cx + k * s * 0.36 - s * 0.06, cy - s * 0.23, cx + k * s * 0.36 + s * 0.06, cy - s * 0.11], fill=(60, 30, 20))
        d.ellipse([cx + k * s * 0.6 - s * 0.13, cy + s * 0.08, cx + k * s * 0.6 + s * 0.13, cy + s * 0.3], fill=ROSA)
    d.arc([cx - s * 0.4, cy - s * 0.1, cx + s * 0.4, cy + s * 0.5], 20, 160, fill=VIT, width=int(s * 0.08))
    for i, f in enumerate([ROD, (90, 200, 120), (80, 160, 255)]):
        d.ellipse([cx - s * 0.1, cy + s * 0.55 + i * s * 0.0, cx + s * 0.1, cy + s * 0.75], fill=f) if i == 0 else None
    k0 = cy - s * 0.82
    d.polygon([(cx - s * 0.75, k0), (cx - s * 0.75, k0 - s * 0.55), (cx - s * 0.38, k0 - s * 0.25), (cx, k0 - s * 0.7),
               (cx + s * 0.38, k0 - s * 0.25), (cx + s * 0.75, k0 - s * 0.55), (cx + s * 0.75, k0)], fill=GULD, outline=GULDM)
    for x in (-0.38, 0, 0.38):
        d.ellipse([cx + s * x - s * 0.07, k0 - s * 0.16, cx + s * x + s * 0.07, k0 - s * 0.02], fill=ROD)


def bild(namn, seed, rita, bg=None):
    im = (bg or bakgrund)(seed)
    rita(im, ImageDraw.Draw(im))
    ring(im)
    os.makedirs(UT, exist_ok=True)
    im.resize((1024, 1024), Image.LANCZOS).save(os.path.join(UT, namn + '.png'), optimize=True)


def w2_glaciar(n, flagga=True):
    def rita(im, d):
        glod(im, W / 2, P(0.5), P(0.3), (150, 220, 255), 70)
        glaciar(d, P(0.33), P(0.8), P(0.42), P(0.36))
        glaciar(d, P(0.62), P(0.8), P(0.6), P(0.52))
        if flagga:
            x, y = P(0.62), P(0.28)
            d.line([(x, y), (x, y - P(0.13))], fill=VIT, width=P(0.01))
            d.polygon([(x, y - P(0.13)), (x + P(0.1), y - P(0.1)), (x, y - P(0.07))], fill=GRON)
        band(im, str(n))
    return rita


def w2_all(im, d):
    glod(im, W / 2, P(0.45), P(0.34), (150, 220, 255), 80)
    glaciar(d, P(0.27), P(0.8), P(0.4), P(0.34))
    glaciar(d, P(0.73), P(0.8), P(0.4), P(0.34))
    glaciar(d, P(0.5), P(0.8), P(0.62), P(0.56))
    # krona över toppen
    cx, cy, s = P(0.5), P(0.17), P(0.09)
    d.polygon([(cx - s, cy + s * 0.5), (cx - s, cy - s * 0.3), (cx - s * 0.5, cy + s * 0.05), (cx, cy - s * 0.6),
               (cx + s * 0.5, cy + s * 0.05), (cx + s, cy - s * 0.3), (cx + s, cy + s * 0.5)], fill=GULD, outline=GULDM)
    band(im, '15')


def w2_stars(im, d):
    glaciar(d, P(0.5), P(0.84), P(0.7), P(0.42))
    glod(im, W / 2, P(0.36), P(0.3), GULD, 90)
    d = ImageDraw.Draw(im)
    for x, y, r in [(0.28, 0.42, 0.11), (0.72, 0.42, 0.11), (0.5, 0.33, 0.15)]:
        stjarna(d, P(x), P(y), P(r), GULD, GULDM, P(0.008))
        stjarna(d, P(x), P(y), P(r) * 0.45, GULD2)
    band(im, '15', 0.82)


def orbs(n):
    def rita(im, d):
        if n == 5:
            kula(im, P(0.5), P(0.47), P(0.17))
        else:
            for x, y, r in [(0.3, 0.52, 0.1), (0.7, 0.52, 0.1), (0.5, 0.45, 0.15)]:
                kula(im, P(x), P(y), P(r))
        band(im, str(n))
    return rita


def ride_giant(im, d):
    glod(im, W / 2, P(0.45), P(0.32), (160, 220, 255), 90)
    jatte(ImageDraw.Draw(im), P(0.5), P(0.47), P(0.25))


def rivals_all(im, d):
    farger = [(225, 40, 50), (255, 150, 40), (255, 215, 60), (80, 200, 90), (60, 170, 255), (150, 100, 255), (255, 120, 200),
              (250, 250, 250), (150, 90, 50), (40, 200, 200), (110, 120, 140), (200, 235, 255)]
    cx, cy, r = P(0.5), P(0.44), P(0.26)
    for i, f in enumerate(farger):   # tolv rivaler (hjälmar) i en ring
        a = math.radians(-90 + i * 30)
        x, y, rr = cx + r * math.cos(a), cy + r * math.sin(a), P(0.052)
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=f, outline=NATT, width=P(0.006))
        d.rectangle([x - rr * 0.6, y - rr * 0.1, x + rr * 0.6, y + rr * 0.25], fill=(30, 40, 70))
    pokal(d, cx, cy + P(0.02), P(0.1))
    band(im, '12', 0.82)


def gp_win(im, d):
    glod(im, W / 2, P(0.42), P(0.3), GULD, 100)
    d = ImageDraw.Draw(im)
    # rutig flagga bakom pokalen
    x0, y0, k = P(0.56), P(0.16), P(0.04)
    d.line([(x0, y0), (x0, y0 + P(0.36))], fill=VIT, width=P(0.012))
    for i in range(5):
        for j in range(3):
            d.rectangle([x0 + i * k, y0 + j * k, x0 + (i + 1) * k, y0 + (j + 1) * k], fill=VIT if (i + j) % 2 else NATT)
    pokal(d, P(0.45), P(0.44), P(0.17))


def dh_gold(im, d):
    portar(d, P(0.5), P(0.84), P(0.3))
    glod(im, W / 2, P(0.5), P(0.24), GULD, 100)
    medalj(ImageDraw.Draw(im), P(0.5), P(0.56), P(0.18))


def streak_7(im, d):
    glod(im, W / 2, P(0.45), P(0.28), (255, 150, 40), 110)
    flamma(ImageDraw.Draw(im), P(0.5), P(0.5), P(0.2))
    band(im, '7')


def flip3(im, d):
    cx, cy = P(0.5), P(0.46)
    for i, (a0, a1) in enumerate([(200, 320), (320, 80), (80, 190)]):
        pil_bage(d, cx, cy, P(0.27), a0 + 8, a1 - 8, [GRON, (120, 210, 255), LILA][i], P(0.028))
    slade(d, cx + P(0.02), cy, P(0.13), rot=-25)
    band(im, '3')


def level_25(im, d):
    glod(im, W / 2, P(0.4), P(0.28), GULD, 70)
    gran(ImageDraw.Draw(im), P(0.5), P(0.72), P(0.17))
    band(im, '25')


BILDER = [
    ('w2_enter', w2_glaciar(1)), ('w2_5', w2_glaciar(5)), ('w2_all', w2_all), ('w2_stars', w2_stars),
    ('orbs_5', orbs(5)), ('orbs_all', orbs(15)), ('ride_giant', ride_giant), ('rivals_all', rivals_all),
    ('gp_win', gp_win), ('dh_gold', dh_gold), ('streak_7', streak_7), ('flip3', flip3), ('level_25', level_25),
]


# ---------- Pepparkaksbergen (1.2) ----------
def w3_enter(im, d):
    glod(im, W / 2, P(0.5), P(0.3), (255, 220, 150), 80)
    hus(ImageDraw.Draw(im), P(0.5), P(0.66), P(0.17))
    band(im, '1')


def w3_all(im, d):
    d = ImageDraw.Draw(im)
    klubba(d, P(0.24), P(0.4), P(0.08), ROSA, VIT)
    klubba(d, P(0.76), P(0.4), P(0.08), (120, 210, 255), VIT)
    hus(d, P(0.5), P(0.68), P(0.16))
    band(im, '15')


def w3_stars(im, d):
    glod(im, W / 2, P(0.38), P(0.3), GULD, 100)
    d = ImageDraw.Draw(im)
    hus(d, P(0.5), P(0.74), P(0.1))
    for x, y, r in [(0.28, 0.4, 0.11), (0.72, 0.4, 0.11), (0.5, 0.3, 0.15)]:
        stjarna(d, P(x), P(y), P(r), GULD, GULDM, P(0.008))
        stjarna(d, P(x), P(y), P(r) * 0.45, (255, 200, 230))
    band(im, '15', 0.84)


def hearts_all(im, d):
    glod(im, W / 2, P(0.46), P(0.3), GULD, 110)
    d = ImageDraw.Draw(im)
    hjarta(d, P(0.3), P(0.5), P(0.09))
    hjarta(d, P(0.7), P(0.5), P(0.09))
    hjarta(d, P(0.5), P(0.43), P(0.15))
    band(im, '15')


def ride_king(im, d):
    glod(im, W / 2, P(0.46), P(0.32), (255, 210, 140), 100)
    kung(ImageDraw.Draw(im), P(0.5), P(0.5), P(0.24))


BILDER_W3 = [('w3_enter', w3_enter), ('w3_all', w3_all), ('w3_stars', w3_stars), ('hearts_all', hearts_all), ('ride_king', ride_king)]

if __name__ == '__main__':
    for i, (namn, rita) in enumerate(BILDER):
        bild(namn, i + 1, rita)
    for i, (namn, rita) in enumerate(BILDER_W3):
        bild(namn, 40 + i, rita, bakgrund_sol)
    if '--ark' in sys.argv:   # --ark <fil.png>: alla bilder på ett ark (för granskning, läggs utanför repot)
        ark = Image.new('RGB', (5 * 260, 4 * 260), (30, 30, 30))
        for i, (namn, _) in enumerate(BILDER + BILDER_W3):
            ark.paste(Image.open(os.path.join(UT, namn + '.png')).resize((256, 256), Image.LANCZOS), ((i % 5) * 260 + 2, (i // 5) * 260 + 2))
        ark.save(sys.argv[sys.argv.index('--ark') + 1])
    print('klart:', sorted(os.listdir(UT)))
