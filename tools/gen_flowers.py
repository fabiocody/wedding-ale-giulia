#!/usr/bin/env python3
"""Genera le decorazioni floreali ad acquerello (SVG) in assets/img/.
Uso: python3 tools/gen_flowers.py"""
import math, random, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / "assets/img"
PETAL = ["#f6c7a4", "#f4b48a", "#f2a679", "#f8d5b8", "#f1b793"]
INNER = ["#fbe3d0", "#fdeee2"]
LEAF = ["#a9b98f", "#c4cfa5", "#8da273", "#b6c49a"]
BUD = ["#e8794a", "#e98a57", "#d9633d"]
STEM = "#8a8f6a"

DEFS = """<defs>
<filter id="w" x="-20%" y="-20%" width="140%" height="140%">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="7"/>
<feGaussianBlur stdDeviation="0.6"/>
</filter>
</defs>"""

def f(x): return f"{x:.1f}"

def flower(rng, cx, cy, r, rot=None):
    rot = rng.uniform(0, 72) if rot is None else rot
    s = [f'<g transform="translate({f(cx)} {f(cy)}) rotate({f(rot)})">']
    for i in range(5):
        a = i * 72
        col = rng.choice(PETAL)
        s.append(f'<g transform="rotate({a})"><ellipse cx="0" cy="{f(-r*.55)}" rx="{f(r*.5)}" ry="{f(r*.62)}" fill="{col}" opacity=".88"/>'
                 f'<ellipse cx="0" cy="{f(-r*.75)}" rx="{f(r*.28)}" ry="{f(r*.3)}" fill="{rng.choice(INNER)}" opacity=".7"/></g>')
    s.append(f'<circle r="{f(r*.2)}" fill="#e9a23b" opacity=".95"/>')
    for i in range(9):
        a = rng.uniform(0, 2*math.pi); d = r*rng.uniform(.22, .38)
        s.append(f'<circle cx="{f(math.cos(a)*d)}" cy="{f(math.sin(a)*d)}" r="{f(r*.04)}" fill="#b5651d"/>')
    s.append('</g>')
    return "".join(s)

def leaf(rng, x, y, length, ang):
    w = length * rng.uniform(.28, .38)
    col = rng.choice(LEAF)
    return (f'<g transform="translate({f(x)} {f(y)}) rotate({f(ang)})">'
            f'<path d="M0 0 Q{f(length*.5)} {f(-w)} {f(length)} 0 Q{f(length*.5)} {f(w)} 0 0Z" fill="{col}" opacity=".85"/>'
            f'<path d="M2 0 L{f(length*.85)} 0" stroke="#e6ecd2" stroke-width="1.2" opacity=".7"/></g>')

def bezier(p0, p1, p2, t):
    u = 1 - t
    return (u*u*p0[0] + 2*u*t*p1[0] + t*t*p2[0], u*u*p0[1] + 2*u*t*p1[1] + t*t*p2[1])

def tangent(p0, p1, p2, t):
    u = 1 - t
    dx = 2*u*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0]); dy = 2*u*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1])
    return math.degrees(math.atan2(dy, dx))

def branch(rng, p0, p1, p2, flowers=3, fr=(20, 30), leaves=7, buds=3, lscale=1.0):
    parts = [f'<path d="M{f(p0[0])} {f(p0[1])} Q{f(p1[0])} {f(p1[1])} {f(p2[0])} {f(p2[1])}" fill="none" stroke="{STEM}" stroke-width="2.2" opacity=".8" stroke-linecap="round"/>']
    for i in range(leaves):
        t = (i + 1) / (leaves + 1) + rng.uniform(-.03, .03)
        x, y = bezier(p0, p1, p2, t); a = tangent(p0, p1, p2, t)
        side = 1 if i % 2 == 0 else -1
        parts.append(leaf(rng, x, y, rng.uniform(26, 44) * lscale, a + side * rng.uniform(35, 60)))
    for i in range(buds):
        t = rng.uniform(.25, .95)
        x, y = bezier(p0, p1, p2, t); a = tangent(p0, p1, p2, t) + rng.choice([-1, 1]) * rng.uniform(40, 70)
        L = rng.uniform(22, 40); ex = x + math.cos(math.radians(a))*L; ey = y + math.sin(math.radians(a))*L
        parts.append(f'<path d="M{f(x)} {f(y)} L{f(ex)} {f(ey)}" stroke="{STEM}" stroke-width="1.5" opacity=".8"/>'
                     f'<circle cx="{f(ex)}" cy="{f(ey)}" r="{f(rng.uniform(4, 6.5))}" fill="{rng.choice(BUD)}" opacity=".9"/>')
    for i in range(flowers):
        t = (i + .6) / (flowers + .2) * .9 + .1
        x, y = bezier(p0, p1, p2, t)
        parts.append(flower(rng, x + rng.uniform(-8, 8), y + rng.uniform(-8, 8), rng.uniform(*fr)))
    return "".join(parts)

def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{DEFS}<g filter="url(#w)">{body}</g></svg>\n'

def corner():
    rng = random.Random(11)
    b = []
    # rami che partono dall'angolo in alto a sinistra
    b.append(branch(rng, (-10, 20), (140, 60), (330, 170), flowers=3, fr=(26, 38), leaves=8, buds=3))
    b.append(branch(rng, (10, -10), (60, 140), (150, 320), flowers=3, fr=(24, 34), leaves=7, buds=3))
    b.append(branch(rng, (-10, -10), (110, 110), (250, 260), flowers=2, fr=(20, 28), leaves=6, buds=2))
    b.append(flower(rng, 60, 60, 44)); b.append(flower(rng, 118, 28, 30)); b.append(flower(rng, 26, 120, 32))
    return svg(380, 380, "".join(b))

def sprig():
    rng = random.Random(5)
    b = [branch(rng, (10, 45), (150, 10), (290, 45), flowers=3, fr=(14, 19), leaves=8, buds=3, lscale=.7)]
    return svg(300, 80, "".join(b))

def strip():
    rng = random.Random(21)
    b = [branch(rng, (30, -10), (110, 200), (40, 420), flowers=4, fr=(22, 30), leaves=10, buds=4),
         branch(rng, (10, 100), (90, 260), (60, 520), flowers=3, fr=(18, 26), leaves=8, buds=3)]
    return svg(200, 540, "".join(b))

(ROOT / "flowers-corner.svg").write_text(corner())
(ROOT / "flowers-sprig.svg").write_text(sprig())
(ROOT / "flowers-strip.svg").write_text(strip())
print("ok")
