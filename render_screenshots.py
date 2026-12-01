#!/usr/bin/env python3
"""Re-render screenshots for monday-commit-line (fix(deps) / 102 chars / 1.0.5 / 9/9 tests).

Reproduces the original PIL-rendered layout (1280x720, dark GitHub palette) with
the CURRENT entry line. Run:  python3 render_screenshots.py
Outputs: screenshots/01-cover.png, 02-three-beats.png, 03-gate-checks.png
"""
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
BG = (13, 17, 23)
PANEL = (22, 27, 34)
PANEL2 = (28, 33, 40)
BORDER = (48, 54, 61)
TEXT = (230, 237, 243)
MUTED = (139, 148, 158)
GREEN = (63, 185, 80)
AMBER = (210, 153, 34)
RED = (248, 81, 73)
BLUE = (88, 166, 255)
PURPLE = (188, 140, 255)
DOT_R, DOT_Y, DOT_G = (255, 95, 86), (255, 189, 46), (39, 201, 63)

F = "/usr/share/fonts/truetype/dejavu/"
mono = lambda s: ImageFont.truetype(F + "DejaVuSansMono.ttf", s)
mono_b = lambda s: ImageFont.truetype(F + "DejaVuSansMono-Bold.ttf", s)
sans_b = lambda s: ImageFont.truetype(F + "DejaVuSans-Bold.ttf", s)

LINE = "fix(deps): pin is-weekday@1.0.4 after 1.0.5 moved Mondays to the Enterprise tier and returned HTTP 402"
assert len(LINE) == 102, len(LINE)


def canvas():
    return Image.new("RGB", (W, H), BG), None


def footer(d, text):
    d.text((64, 656), text, font=mono(16), fill=MUTED)


def wrap_words(d, text, font, max_w):
    lines, cur = [], ""
    for word in text.split(" "):
        trial = word if not cur else cur + " " + word
        if d.textlength(trial, font=font) <= max_w:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def wrap_segments(d, segments, max_w):
    """segments: list of (text, color, font). Returns lines of (text, color, font) runs."""
    words = []  # (word_with_trailing_space, color, font)
    for text, color, font in segments:
        parts = text.split(" ")
        for i, p in enumerate(parts):
            if p == "" and i == len(parts) - 1:
                continue
            words.append((p + (" " if i < len(parts) - 1 else ""), color, font))
    lines, cur, cur_w = [], [], 0
    for word, color, font in words:
        ww = d.textlength(word, font=font)
        if cur and cur_w + ww > max_w:
            lines.append(cur)
            cur, cur_w = [], 0
        cur.append((word, color, font))
        cur_w += ww
    if cur:
        lines.append(cur)
    return lines


def draw_runs(d, x, y, runs):
    for text, color, font in runs:
        d.text((x, y), text, font=font, fill=color)
        x += d.textlength(text, font=font)
    return x


def cover():
    img, _ = canvas()
    d = ImageDraw.Draw(img)
    d.text((64, 40), "make.fun  \u00b7  THE MONDAY MORNING COMMIT MESSAGE  \u00b7  $2 WINNER-TAKE-ALL",
           font=mono_b(19), fill=AMBER)
    d.text((64, 76), "Production broke at 09:02 on Monday.", font=sans_b(44), fill=TEXT)
    d.text((64, 124), "This is the commit that fixed it.", font=sans_b(44), fill=RED)

    # Terminal frame
    d.rounded_rectangle([64, 180, 1216, 610], radius=10, fill=PANEL, outline=BORDER, width=1)
    d.rectangle([65, 181, 1215, 224], fill=PANEL2)
    d.line([64, 224, 1216, 224], fill=BORDER, width=1)
    for cx, col in zip((94, 118, 142), (DOT_R, DOT_Y, DOT_G)):
        d.ellipse([cx - 6, 196, cx + 6, 208], fill=col)
    d.text((166, 193), "oncall@prod \u2014 zsh \u2014 09:02 Mon", font=mono(16), fill=MUTED)
    badge = "PAGERDUTY \u00b7 14 ALERTS"
    bw = d.textlength(badge, font=mono_b(14))
    d.rounded_rectangle([1216 - 24 - bw - 16, 190, 1216 - 24, 214], radius=4, outline=RED, width=1)
    d.text((1216 - 24 - bw - 8, 193), badge, font=mono_b(14), fill=RED)

    f20, f20b = mono(20), mono_b(20)
    y = 246
    d.text((88, y), "09:00:11", font=f20, fill=MUTED)
    d.text((190, y), "[health] 200 OK \u2014 all green, all weekend", font=f20, fill=GREEN)
    y += 44
    d.text((88, y), "09:02:37", font=f20, fill=MUTED)
    d.text((190, y), "[deploy] is-weekday@1.0.5 \u2192 402 Payment Required", font=f20, fill=RED)
    y += 44
    d.text((88, y), "09:02:38", font=f20, fill=MUTED)
    d.text((190, y), "[prod] FATAL: cannot determine current weekday", font=f20, fill=RED)
    y += 44
    d.text((88, y), "$ git log --oneline -1", font=f20, fill=GREEN)

    # Amber commit box
    d.rounded_rectangle([88, 424, 1192, 516], radius=6, fill=BG, outline=AMBER, width=1)
    d.rectangle([88, 430, 92, 510], fill=AMBER)
    segments = [
        ("fix(deps): ", BLUE, f20),
        ("pin ", TEXT, f20),
        ("is-weekday@1.0.4", PURPLE, f20),
        (" after 1.0.5 moved Mondays to the Enterprise tier and returned ", TEXT, f20),
        ("HTTP 402", AMBER, f20b),
    ]
    lines = wrap_segments(d, segments, 1192 - 110 - 16)
    assert len(lines) == 2, [ "".join(t for t, _, _ in ln) for ln in lines ]
    cy = 438
    for ln in lines:
        draw_runs(d, 110, cy, ln)
        cy += 34

    y = 540
    d.text((88, y), "09:04:12", font=f20, fill=MUTED)
    d.text((190, y), "[prod] recovered \u2014 it is, in fact, Monday", font=f20, fill=GREEN)
    d.line([88, 574, 1192, 574], fill=BORDER, width=1)
    d.text((88, 586), "102 characters  \u00b7  15 words  \u00b7  1 sentence  \u00b7  0 trailing newlines  \u00b7  gate 1\u2013200 \u2713",
           font=mono(16), fill=MUTED)
    footer(d, "monday-commit-line  \u00b7  github.com/muse-kien/monday-commit-line")
    img.save("screenshots/01-cover.png")


def beats():
    img, _ = canvas()
    d = ImageDraw.Draw(img)
    d.text((64, 44), "$ why it lands \u2014 three beats in one subject line", font=mono_b(20), fill=GREEN)
    cards = [
        ("1", "The dependency is the joke",
         "pin is-weekday@1.0.4 \u2014 production needs a micro-package just to know what day it is. Every engineer has seen this tree."),
        ("2", "The rugpull is Monday-specific",
         "moved Mondays to the Enterprise tier \u2014 the outage waited until Monday morning because weekends stayed free."),
        ("3", "The punchline is a status code",
         "returned HTTP 402 \u2014 deadpan protocol accuracy. 402 is Payment Required. The joke ends on the crispest syllable."),
    ]
    y = 98
    for num, title, body in cards:
        d.rounded_rectangle([64, y, 1216, y + 150], radius=8, fill=PANEL, outline=BORDER, width=1)
        d.rounded_rectangle([88, y + 28, 136, y + 76], radius=6, outline=BORDER, width=1)
        nf = sans_b(28)
        tw = d.textlength(num, font=nf)
        d.text((112 - tw / 2, y + 32), num, font=nf, fill=AMBER)
        d.text((170, y + 20), title, font=sans_b(26), fill=TEXT)
        blines = wrap_words(d, body, mono(19), 1216 - 170 - 24)
        by = y + 64
        for ln in blines:
            d.text((170, by), ln, font=mono(19), fill=MUTED)
            by += 30
        y += 176
    footer(d, "monday-commit-line  \u00b7  the line, beat by beat")
    img.save("screenshots/02-three-beats.png")


def gate():
    img, _ = canvas()
    d = ImageDraw.Draw(img)
    d.text((64, 44), "$ the gate \u2014 verified, not vibes", font=mono_b(20), fill=GREEN)
    d.rounded_rectangle([64, 98, 1216, 352], radius=8, fill=PANEL, outline=BORDER, width=1)
    rows = [
        "102 characters \u2014 inside the sealed 1\u2013200 char gate",
        "Single line, pure ASCII \u2014 no newline, no carriage return",
        "One sentence \u2014 Conventional Commits subject, no body",
        "Deterministic \u2014 same bytes on every run",
        "9/9 tests pass \u2014 node --test test.mjs",
    ]
    y = 122
    for row in rows:
        d.text((96, y), "\u2713", font=mono_b(20), fill=GREEN)
        d.text((132, y), row, font=mono(20), fill=TEXT)
        y += 46
    d.text((64, 392), "$ run it", font=mono_b(20), fill=GREEN)
    d.rounded_rectangle([64, 428, 1216, 592], radius=8, fill=PANEL, outline=BORDER, width=1)
    d.text((96, 452), "$ node --experimental-strip-types main.ts", font=mono(20), fill=GREEN)
    d.text((96, 496), "wrote 102 bytes to /output/entry.txt", font=mono(20), fill=MUTED)
    d.text((96, 540), "fix(deps): pin is-weekday@1.0.4 after 1.0.5 moved", font=mono(20), fill=TEXT)
    footer(d, "monday-commit-line  \u00b7  gate checks + run output")
    img.save("screenshots/03-gate-checks.png")


if __name__ == "__main__":
    cover()
    beats()
    gate()
    print("rendered 3 screenshots with line:", LINE)
