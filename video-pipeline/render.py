#!/usr/bin/env python3
"""Auto video pipeline: one talking-head video (your face + voice) + an episode script -> finished 9:16 video.

Usage:
  python3 render.py episodes/ep01.json path/to/face.mp4 -o out/ep01
  (optional) --clips DIR   per-shot override clips named <shot number>.mp4, e.g. 03.mp4

The face video must contain every spoken line of the episode, in order,
with a pause of about 1 second between lines. The pipeline cuts it by silence.
"""
import argparse, json, os, re, subprocess, sys, shutil, math
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "lib"))
import synth  # noqa: E402

W, H, FPS = 1080, 1920, 30
FONT_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_REG = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_NAME = "Noto Sans CJK SC"
CARD_COLORS = {"yellow": ("#FFD400", "#111111"), "black": ("#111111", "#FFFFFF"),
               "pink": ("#FF5C8A", "#FFFFFF"), "blue": ("#2F6BFF", "#FFFFFF"), "white": ("#F5F5F0", "#111111")}
VOICE_FX = {
    # light, natural-sounding role colours (no pitch shifting: keeps the voice clear on phone speakers)
    None: "",
    "robot": "aecho=0.8:0.4:12:0.18,",
    "deep": "equalizer=f=180:t=q:w=1:g=3,",
    "chipmunk": "equalizer=f=3500:t=q:w=1:g=3,",
    "phone": "highpass=f=250,lowpass=f=4200,",
    "echo": "aecho=0.8:0.5:90:0.2,",
}
VOICE_FX_STRONG = {
    None: "",
    "robot": "asetrate=48000*1.12,aresample=48000,atempo=0.8929,aecho=0.8:0.6:14:0.45,",
    "deep": "asetrate=48000*0.84,aresample=48000,atempo=1.1905,",
    "chipmunk": "asetrate=48000*1.35,aresample=48000,atempo=0.7407,",
    "phone": "highpass=f=400,lowpass=f=3200,",
    "echo": "aecho=0.8:0.7:120|240:0.4|0.25,",
}
VOICE_PITCH = 1.0   # set per episode via "voice_pitch" (e.g. 0.91 undoes a +10% pitch set in the avatar tool)
STRONG_FX = False
V2 = False  # episode "style": "v2" -> bilingual subs, coloured name tags, title bar, notes, CTA
ROLE_STYLE = {"我": "RoleG", "me": "RoleG", "店员": "RoleO", "AI 外教": "RoleB", "教授": "RoleO", "同学": "RoleO", "全班": "RoleO", "考官": "RoleO"}


def run(cmd, quiet=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(" ".join(cmd), file=sys.stderr); print(r.stderr[-3000:], file=sys.stderr)
        raise SystemExit("ffmpeg failed")
    return r


def duration(path):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path])
    return float(r.stdout.strip())


# ---------------------------------------------------------------- splitting
def detect_speech(path, noise_db=-32, min_sil=0.35):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af",
                        f"silencedetect=noise={noise_db}dB:d={min_sil}", "-f", "null", "-"],
                       capture_output=True, text=True)
    total = duration(path)
    sil, start = [], None
    for line in r.stderr.splitlines():
        m = re.search(r"silence_start: ([\d.]+)", line)
        if m: start = float(m.group(1))
        m = re.search(r"silence_end: ([\d.]+)", line)
        if m and start is not None: sil.append((start, float(m.group(1)))); start = None
    if start is not None: sil.append((start, total))
    return sil, total


def syllables(text):
    """Rough spoken-length weight: 1 per CJK char, vowel groups per English word."""
    n = 0.0
    for tok in re.findall(r"[A-Za-z']+|[\u4e00-\u9fff]|\d", text):
        if re.match(r"[A-Za-z]", tok):
            n += max(1, len(re.findall(r"[aeiouy]+", tok.lower())) - (1 if tok.lower().endswith("e") and len(tok) > 3 else 0))
        else:
            n += 1
    return max(n, 1.0)


def split_lines(path, lines, noise_db=-35):
    """Return [(start, end)] per spoken line: pick the pauses that best fit each line's expected length."""
    import functools
    n = len(lines)
    sil, total = detect_speech(path, noise_db, 0.25)
    head = sil[0][1] if sil and sil[0][0] <= 0.05 else 0.0
    tail = sil[-1][0] if sil and sil[-1][1] >= total - 0.05 else total
    gaps = [g for g in sil if g[0] > head + 0.05 and g[1] < tail - 0.05]
    w = [syllables(l) for l in lines]
    G = len(gaps)
    if G >= n - 1:
        speech = tail - head - sum(g[1] - g[0] for g in gaps)
        rate = speech / sum(w)

        @functools.lru_cache(None)
        def best(i, g):
            st = head if g < 0 else gaps[g][1]
            e = w[i] * rate
            if i == n - 1:
                return ((tail - st - e) ** 2 / e, ())
            res = (float("inf"), ())
            for k in range(g + 1, G - (n - 2 - i)):
                c, cs = best(i + 1, k)
                c += (gaps[k][0] - st - e) ** 2 / e
                if c < res[0]: res = (c, (k,) + cs)
            return res
        _, cuts = best(0, -1)
        bounds, prev = [], head
        for k in cuts:
            bounds.append((prev, gaps[k][0])); prev = gaps[k][1]
        bounds.append((prev, tail))
        how = "pauses fitted to line lengths"
    else:
        print(f"! only found {G} pauses for {n} lines; splitting by text length instead", file=sys.stderr)
        span, acc, bounds = tail - head, head, []
        for x in w:
            d = span * x / sum(w); bounds.append((acc, acc + d)); acc += d
        how = "text length"
    pad = 0.1
    out = []
    for i, (a, b) in enumerate(bounds):
        lo = 0 if i == 0 else (bounds[i - 1][1] + a) / 2
        hi = total if i == n - 1 else (b + bounds[i + 1][0]) / 2
        out.append((max(lo, a - pad), min(hi, b + pad + 0.06)))
    for (a, b), l in zip(out, lines):
        print(f"    {a:6.2f}-{b:6.2f}  {l[:28]}")
    return out, how


# ---------------------------------------------------------------- segments
def vchain(fx):
    f = [f"scale={W}:{H}:force_original_aspect_ratio=increase", f"crop={W}:{H}", "setsar=1", f"fps={FPS}"]
    zoom = fx.get("zoom")
    if zoom == "punch":
        f += [f"scale={int(W*1.2)}:-2", f"crop={W}:{H}"]
    elif zoom == "push":
        f += [f"zoompan=z='min(1+0.004*on,1.15)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={W}x{H}:fps={FPS}"]
    if fx.get("shake"):
        f += [f"scale={int(W*1.1)}:-2",
              f"crop={W}:{H}:x='(iw-{W})/2+if(lt(t,0.5),22*sin(t*97),0)':y='(ih-{H})/2+if(lt(t,0.5),16*cos(t*83),0)'"]
    tint = fx.get("tint")
    if tint == "ai": f += ["colorbalance=bs=0.18:bm=0.12:rs=-0.08:rm=-0.05", "eq=saturation=0.85:contrast=1.05"]
    elif tint == "bw": f += ["hue=s=0", "eq=contrast=1.15"]
    elif tint == "warm": f += ["colorbalance=rs=0.1:rm=0.08:bs=-0.08"]
    elif tint == "red": f += ["colorbalance=rs=0.35:rm=0.2:bs=-0.15", "eq=saturation=1.3"]
    if fx.get("grid"):  # 2x2 "whole class" collage of the same clip, mirrored/recolored
        w2, h2 = W // 2, H // 2
        f += [f"split=4[g1][g2][g3][g4];[g1]scale={w2}:{h2}[q1];[g2]scale={w2}:{h2},hflip,hue=h=50:s=1.2[q2];"
              f"[g3]scale={int(w2*1.25)}:-2,crop={w2}:{h2},hue=h=-70[q3];[g4]scale={w2}:{h2},hflip,hue=s=0.3,eq=contrast=1.2[q4];"
              f"[q1][q2]hstack[r1];[q3][q4]hstack[r2];[r1][r2]vstack"]
    if fx.get("flash"): f += ["fade=t=in:st=0:d=0.18:color=white"]
    return f


ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
       "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]


def render_face(src, a, b, shot, out):
    fx = shot.get("fx", {})
    speed = float(fx.get("speed", 1.0)); freeze = float(fx.get("freeze", 0))
    v = vchain(fx)
    if speed != 1.0: v.append(f"setpts=PTS/{speed}")
    if freeze: v.append(f"tpad=stop_mode=clone:stop_duration={freeze}")
    af = "aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,"
    if shot.get("mute"): af += "volume=0,"  # keep the face, drop the voice (e.g. replace a read-out sneeze with an sfx)
    if VOICE_PITCH != 1.0: af += f"rubberband=pitch={VOICE_PITCH}:formant=preserved,"
    af += (VOICE_FX_STRONG if STRONG_FX else VOICE_FX)[shot.get("voice")]
    if speed != 1.0: af += f"atempo={speed},"
    if fx.get("echo"): af += "aecho=0.8:0.7:90|170|260:0.5|0.4|0.3,"
    if freeze: af += f"apad=pad_dur={freeze},"
    af += "afade=t=in:d=0.03,apad"
    vlen = (b - a) / speed + freeze
    run(["ffmpeg", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", src, "-vf", ",".join(v), "-af", af,
         "-t", f"{vlen:.3f}", *ENC, out])


def render_card(shot, out):
    bg, _ = CARD_COLORS.get(shot.get("color", "yellow"))
    d = float(shot.get("dur", 1.2))
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"color=c={bg}:s={W}x{H}:d={d}:r={FPS}",
         "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo", "-t", f"{d}", *ENC, out])


def wrap(draw, text, font, maxw):
    lines, cur = [], ""
    for tok in re.findall(r"[A-Za-z0-9'’_.,!?…()\-]+\s*|\s+|.", text):
        if draw.textlength((cur + tok).rstrip(), font=font) > maxw and cur.strip():
            lines.append(cur.rstrip()); cur = tok.lstrip()
        else: cur += tok
    if cur.strip(): lines.append(cur.rstrip())
    return lines


def chat_frame(title, msgs, path):
    img = Image.new("RGB", (W, H), "#EDEDED"); d = ImageDraw.Draw(img)
    hf = ImageFont.truetype(FONT_BOLD, 46); bf = ImageFont.truetype(FONT_REG, 44); nf = ImageFont.truetype(FONT_BOLD, 30)
    d.rectangle([0, 0, W, 300], fill="#F7F7F7"); d.line([0, 300, W, 300], fill="#D0D0D0", width=2)
    d.text((W / 2, 230), title, font=hf, fill="#111", anchor="mm")
    y = 360
    blocks = []
    for m in msgs:
        me = m.get("from") == "me"
        lines = [l for para in m["text"].split("\n") for l in (wrap(d, para, bf, 700) or [""])]
        bw = max(d.textlength(l, font=bf) for l in lines) + 60; bh = len(lines) * 62 + 40
        blocks.append((me, lines, bw, bh))
    total = sum(b[3] + 90 for b in blocks)
    if y + total > H - 420: y -= (y + total) - (H - 420)  # scroll up
    for me, lines, bw, bh in blocks:
        x = W - 150 - bw if me else 150
        av = (W - 120, y + 40) if me else (70, y + 40)
        d.ellipse([av[0] - 40, y, av[0] + 40, y + 80], fill="#95EC69" if me else "#2F6BFF")
        d.text(av, "我" if me else "AI", font=nf, fill="#111" if me else "#FFF", anchor="mm")
        d.rounded_rectangle([x, y, x + bw, y + bh], radius=22, fill="#95EC69" if me else "#FFFFFF")
        for i, l in enumerate(lines):
            d.text((x + 30, y + 22 + i * 62), l, font=bf, fill="#111")
        y += bh + 90
    img.save(path)


def render_chat(shot, audio_src, a, b, out, tmp):
    msgs = shot["messages"]; title = shot.get("title", "AI 外教")
    per = float(shot.get("per_msg", 1.4))
    adur = (b - a) if audio_src else 0
    tot = max(adur + 0.3, per * len(msgs) + 0.6)
    step = (tot - 0.6) / len(msgs)
    lst = os.path.join(tmp, f"{os.path.basename(out)}.txt")
    with open(lst, "w") as f:
        for i in range(len(msgs)):
            p = os.path.join(tmp, f"{os.path.basename(out)}_{i}.png"); chat_frame(title, msgs[:i + 1], p)
            f.write(f"file '{p}'\nduration {step + (0.6 if i == len(msgs) - 1 else 0):.3f}\n")
        f.write(f"file '{p}'\n")
    vf = f"fps={FPS},format=yuv420p"
    if audio_src:
        af = "aresample=48000,aformat=channel_layouts=stereo,highpass=f=80,"
        if VOICE_PITCH != 1.0: af += f"rubberband=pitch={VOICE_PITCH}:formant=preserved,"
        af += (VOICE_FX_STRONG if STRONG_FX else VOICE_FX)[shot.get("voice")] + f"apad=whole_dur={tot}"
        run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", audio_src,
             "-map", "0:v", "-map", "1:a", "-vf", vf, "-af", af, "-t", f"{tot:.3f}", *ENC, out])
    else:
        run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
             "-map", "0:v", "-map", "1:a", "-vf", vf, "-t", f"{tot:.3f}", *ENC, out])
    # message-arrival times for sfx
    return [round(i * step, 2) for i in range(len(msgs))]


# ---------------------------------------------------------------- subtitles
def ass_time(s):
    s = max(0, s); h = int(s // 3600); m = int(s % 3600 // 60); sec = s % 60
    return f"{h}:{m:02d}:{sec:05.2f}"


def chunks(text, maxlen=13):
    """Split a line into subtitle chunks; English words are never broken."""
    toks = re.findall(r"[A-Za-z0-9'’.\-]+[,.!?…]*\s*|\s+|.", text)
    width = lambda tk: sum(0.55 if ord(c) < 128 else 1 for c in tk.strip())
    out, cur, cw = [], "", 0.0
    for tk in toks:
        w = width(tk)
        brk = cur.strip() and (cw + w > maxlen)
        if brk and re.fullmatch(r"[，。！？、；：,.!?…]+", tk.strip()):
            cur += tk.strip(); out.append(cur); cur, cw = "", 0.0; continue
        if brk:
            out.append(cur); cur, cw = "", 0.0
        if not cur and not tk.strip():
            continue
        cur += tk; cw += w
        end = tk.strip()[-1:] if tk.strip() else ""
        if end and ((end in "。！？!?" and cw >= 2) or (end in "，、；：," and cw >= maxlen * 0.45)):
            out.append(cur); cur, cw = "", 0.0
    if cur.strip(): out.append(cur)
    if len(out) > 1 and width(out[-1]) < 4 and width(out[-2]) + width(out[-1]) <= maxlen * 1.2:
        out[-2] = out[-2].rstrip() + " " + out[-1].strip(); out.pop()
    return [re.sub(r"[，。、；,]$", "", c.strip()) for c in out if c.strip()]


ASS_HEAD = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,{FONT_NAME},66,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,1,0,1,6,2,2,60,60,420,1
Style: Pop,{FONT_NAME},100,&H0000D4FF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,2,0,1,8,0,8,40,40,330,1
Style: PopRed,{FONT_NAME},100,&H004040FF,&H00FFFFFF,&H00FFFFFF,&H00000000,1,0,0,0,100,100,2,0,1,8,0,8,40,40,330,1
Style: PopWhite,{FONT_NAME},100,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,2,0,1,8,0,8,40,40,330,1
Style: Card,{FONT_NAME},130,&H00111111,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,4,0,1,0,0,5,60,60,0,1
Style: CardLight,{FONT_NAME},130,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,4,0,1,0,0,5,60,60,0,1
Style: Role,{FONT_NAME},46,&H00FFFFFF,&H00FFFFFF,&H00FF6B2F,&H00FF6B2F,1,0,0,0,100,100,1,0,3,14,0,7,60,60,250,1
Style: RoleMe,{FONT_NAME},46,&H00111111,&H00FFFFFF,&H0069EC95,&H0069EC95,1,0,0,0,100,100,1,0,3,14,0,7,60,60,250,1
Style: AiNote,{FONT_NAME},30,&H60FFFFFF,&H00FFFFFF,&H90000000,&H00000000,0,0,0,0,100,100,0,0,1,2,0,9,40,40,150,1
Style: Tag,{FONT_NAME},40,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,1,0,1,4,0,8,40,40,150,1
Style: Sub2,{FONT_NAME},74,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,1,0,1,7,0,2,50,50,470,1
Style: SubCn,{FONT_NAME},58,&H0000E1FF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,1,0,1,6,0,2,50,50,390,1
Style: Title,{FONT_NAME},64,&H00111111,&H00FFFFFF,&H00FFFFFF,&H00000000,1,0,0,0,100,100,1,0,3,18,0,8,60,60,210,1
Style: Title2,{FONT_NAME},64,&H00111111,&H00FFFFFF,&H0000D4FF,&H00000000,1,0,0,0,100,100,1,0,3,18,0,8,60,60,322,1
Style: Note,{FONT_NAME},60,&H00111111,&H00FFFFFF,&H00FFFFFF,&H00000000,1,0,0,0,100,100,1,0,3,22,0,5,70,70,0,1
Style: Cta,{FONT_NAME},62,&H00FFFFFF,&H00FFFFFF,&H004A3BFF,&H00000000,1,0,0,0,100,100,1,0,3,24,0,2,60,60,240,1
Style: RoleB,{FONT_NAME},44,&H00FFFFFF,&H00FFFFFF,&H00FF8A2F,&H00FF8A2F,1,0,0,0,100,100,1,0,3,14,0,7,60,60,470,1
Style: RoleO,{FONT_NAME},44,&H00FFFFFF,&H00FFFFFF,&H00267BFF,&H00267BFF,1,0,0,0,100,100,1,0,3,14,0,7,60,60,470,1
Style: RoleG,{FONT_NAME},44,&H00111111,&H00FFFFFF,&H0069EC95,&H0069EC95,1,0,0,0,100,100,1,0,3,14,0,7,60,60,470,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

POP_ANIM = r"{\fscx30\fscy30\t(0,120,\fscx115\fscy115)\t(120,200,\fscx100\fscy100)}"


def build_ass(ep, timeline, total, path):
    ev = []
    add = lambda layer, a, b, style, text: ev.append(f"Dialogue: {layer},{ass_time(a)},{ass_time(b)},{style},,0,0,0,,{text}")
    for shot, st, dur in timeline:
        en = st + dur
        if shot["type"] == "card":
            _, fg = CARD_COLORS.get(shot.get("color", "yellow"))
            style = "Card" if fg == "#111111" else "CardLight"
            add(5, st, en, style, POP_ANIM + shot["text"].replace("\n", r"\N"))
        if V2 and shot["type"] == "face" and shot.get("line") and not shot.get("no_sub"):
            speech = dur - float(shot.get("fx", {}).get("freeze", 0))
            if shot.get("cn"):
                add(2, st, en, "Sub2", shot.get("sub", shot["line"]))
                add(2, st, en, "SubCn", shot["cn"])
            else:
                cs = shot.get("subs") or chunks(shot.get("sub", shot["line"]), 12); weights = [len(c) for c in cs]; acc = st
                for c, w in zip(cs, weights):
                    d = speech * w / sum(weights); add(2, acc, acc + d, "Sub2", c); acc += d
        elif shot["type"] in ("face", "chat") and shot.get("line") and not shot.get("no_sub"):
            cs = chunks(shot.get("sub", shot["line"]))
            speech = dur - float(shot.get("fx", {}).get("freeze", 0))
            weights = [len(c) for c in cs]; acc = st
            for c, w in zip(cs, weights):
                d = speech * w / sum(weights); add(2, acc, acc + d, "Sub", c); acc += d
        if shot.get("role") and V2:
            add(3, st, en, ROLE_STYLE.get(shot["role"], "RoleB"), shot["role"])
        elif shot.get("role"):
            style = "RoleMe" if shot["role"] in ("我", "me") else "Role"
            add(3, st, en, style, shot["role"])
        for n in shot.get("notes", []):
            a = st + float(n.get("at", 0)); b = min(en, a + float(n.get("dur", dur)))
            y = int(n.get("y", 760))
            add(4, a, b, "Note", r"{\an5\pos(540,%d)}" % y + POP_ANIM + n["text"].replace("\n", r"\N"))
        if shot.get("cta"):
            a = st + float(shot.get("cta_at", 0.3))
            add(6, a, en + 0.01, "Cta", r"{\t(0,300,\fscx108\fscy108)\t(300,600,\fscx100\fscy100)\t(600,900,\fscx108\fscy108)\t(900,1200,\fscx100\fscy100)}" + shot["cta"])
        for p in shot.get("pops", []):
            a = st + float(p.get("at", 0)); b = min(en, a + float(p.get("dur", dur)))
            style = {"red": "PopRed", "white": "PopWhite"}.get(p.get("color"), "Pop")
            pos = r"{\an5\pos(540,900)}" if p.get("pos") == "mid" else (r"{\an5\pos(540,%d)}" % int(p.get("y", 720)) if V2 else "")
            add(4, a, b, style, pos + POP_ANIM + p["text"].replace("\n", r"\N"))
    if ep.get("ai_generated"):
        add(1, 0, total, "AiNote", "内容含AI合成")
    if ep.get("title_bar"):
        tb = ep["title_bar"]
        add(1, 0, total, "Title", tb[0])
        if len(tb) > 1: add(1, 0, total, "Title2", tb[1])
    elif ep.get("series"):
        add(1, 0, total, "Tag", ep["series"])
    with open(path, "w", encoding="utf-8") as f:
        f.write(ASS_HEAD + "\n".join(ev) + "\n")


# ---------------------------------------------------------------- cover
def make_cover(frame_src, at, lines, path, tmp):
    fp = os.path.join(tmp, "cover_src.png")
    run(["ffmpeg", "-y", "-ss", f"{at:.2f}", "-i", frame_src, "-frames:v", "1", fp])
    img = Image.open(fp).convert("RGB")
    sw, sh = img.size; th = int(sw * 4 / 3)
    if th <= sh: img = img.crop((0, (sh - th) // 3, sw, (sh - th) // 3 + th))
    img = img.resize((1080, 1440))
    d = ImageDraw.Draw(img)
    y = 120
    for i, line in enumerate(lines):
        size = 128 if len(line) <= 7 else int(128 * 7 / len(line)) + 10
        f = ImageFont.truetype(FONT_BOLD, size)
        fill = "#FFD400" if i == len(lines) - 1 else "#FFFFFF"
        d.text((540, y), line, font=f, fill=fill, anchor="ma", stroke_width=10, stroke_fill="#000000")
        y += size + 40
    img.save(path, quality=92)


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode"); ap.add_argument("face", nargs="?")
    ap.add_argument("-o", "--out", default="out"); ap.add_argument("--clips")
    ap.add_argument("--keep", action="store_true")
    ap.add_argument("--src", action="append", default=[], help="extra source video NAME=PATH (shots pick it with \"src\")")
    ap.add_argument("--noise", type=float, default=-35, help="silence threshold in dB (raise to -28 in noisy rooms)")
    args = ap.parse_args()
    ep = json.load(open(args.episode, encoding="utf-8"))
    global VOICE_PITCH, STRONG_FX, V2
    VOICE_PITCH = float(ep.get("voice_pitch", 1.0)); STRONG_FX = bool(ep.get("strong_voice_fx", False))
    V2 = ep.get("style") == "v2"
    os.makedirs(args.out, exist_ok=True)
    tmp = os.path.join(args.out, "_tmp"); os.makedirs(tmp, exist_ok=True)
    sfxdir = os.path.join(HERE, "assets", "sfx")
    if not os.path.exists(os.path.join(sfxdir, "ding.wav")): synth.make_sfx(sfxdir)
    if not os.path.exists(os.path.join(sfxdir, "sneeze.wav")):
        import sneeze; sneeze.make(os.path.join(sfxdir, "sneeze.wav"))

    shots = ep["shots"]
    if ep.get("sources"):
        return main_multi(args, ep, shots, tmp, sfxdir)
    spoken = [i for i, s in enumerate(shots) if s.get("line") and s["type"] in ("face", "chat")
              and not (args.clips and os.path.exists(os.path.join(args.clips, f"{i+1:02d}.mp4")))]
    bounds = {}
    if spoken:
        if not args.face: raise SystemExit("this episode has spoken lines: pass the face video")
        if ep.get("cuts") and len(ep["cuts"]) == len(spoken):  # manual [start, end] per spoken line
            segs, how = [(max(0, a - 0.08), b + 0.12) for a, b in ep["cuts"]], "manual cuts"
        else:
            segs, how = split_lines(args.face, [shots[i]["line"] for i in spoken], args.noise)
        print(f"split {len(spoken)} lines by {how}")
        for i, ab in zip(spoken, segs): bounds[i] = ab

    assemble(args, ep, shots, tmp, sfxdir, {i: (args.face, ab) for i, ab in bounds.items()})


def main_multi(args, ep, shots, tmp, sfxdir):
    """Several source videos (one per character). ep["sources"] = {name: [lines spoken in that video, in order]}."""
    paths = dict(kv.split("=", 1) for kv in args.src)
    if args.face: paths.setdefault("me", args.face)
    where = {}
    for name, lines in ep["sources"].items():
        cuts = ep.get("cuts", {}).get(name)
        if cuts and len(cuts) == len(lines):
            segs = [(max(0, a - 0.08), b + 0.12) for a, b in cuts]; how = "manual cuts"
        else:
            segs, how = split_lines(paths[name], lines, args.noise)
        print(f"split {name}: {len(lines)} lines by {how}")
        k = 0
        for i, sh in enumerate(shots):
            if sh["type"] == "face" and sh.get("src", "me") == name:
                while k < len(lines) and lines[k] != sh["line"]: k += 1
                if k == len(lines): raise SystemExit(f"line not found in source {name}: {sh['line']}")
                where[i] = (paths[name], segs[k]); k += 1
    assemble(args, ep, shots, tmp, sfxdir, where)


def assemble(args, ep, shots, tmp, sfxdir, where):
    seg_files, timeline, sfx_events, t0 = [], [], [], 0.0
    face_frame = None
    for i, shot in enumerate(shots):
        out = os.path.join(tmp, f"seg{i:02d}.mp4")
        override = args.clips and os.path.join(args.clips, f"{i+1:02d}.mp4")
        if shot["type"] == "face":
            if override and os.path.exists(override):
                render_face(override, 0, duration(override), shot, out)
                if face_frame is None: face_frame = (override, duration(override) / 2)
            else:
                src, (a, b) = where[i]; render_face(src, a, b, shot, out)
                if face_frame is None: face_frame = (src, (a + b) / 2)
        elif shot["type"] == "card":
            render_card(shot, out)
        elif shot["type"] == "chat":
            if override and os.path.exists(override):
                arr = render_chat(shot, override, 0, duration(override), out, tmp)
            elif i in where:
                arr = render_chat(shot, where[i][0], *where[i][1], out, tmp)
            else:
                arr = render_chat(shot, None, 0, 0, out, tmp)
            for k, at in enumerate(arr):
                sfx_events.append((t0 + at, "pop" if k % 2 else "typing", 0.7))
        d = duration(out)
        seg_files.append(out); timeline.append((shot, t0, d))
        for s in shot.get("sfx", []):
            s = {"name": s} if isinstance(s, str) else s
            sfx_events.append((t0 + float(s.get("at", 0)), s["name"], float(s.get("vol", 1.0))))
        for p in shot.get("pops", []):
            if p.get("sfx", "pop"): sfx_events.append((t0 + float(p.get("at", 0)), p.get("sfx", "pop"), 0.6))
        t0 += d
        print(f"  shot {i+1:02d} {shot['type']:<4} {d:5.2f}s  {shot.get('line', shot.get('text', ''))[:24]}")
    total = t0

    concat = os.path.join(tmp, "concat.txt")
    with open(concat, "w") as f:
        for s in seg_files: f.write(f"file '{os.path.abspath(s)}'\n")
    joined = os.path.join(tmp, "joined.mp4")
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat, "-c", "copy", joined])
    total = duration(joined)

    ass = os.path.join(tmp, "subs.ass"); build_ass(ep, timeline, total, ass)
    bgm = os.path.join(tmp, "bgm.wav"); synth.make_bgm(bgm, ep.get("bgm", "lofi"), total + 0.5)

    inputs = ["-i", joined, "-i", bgm]
    fc = [f"[0:v]ass={ass}:fontsdir=/usr/share/fonts/opentype/noto,"
          f"drawbox=x=0:y=0:w='iw*t/{total:.3f}':h=10:color=0xFFD400@0.95:t=fill[v]",
          # voice: presence boost + gentle compression + loudness to -16 LUFS so it sits clearly above music
          "[0:a]equalizer=f=3000:t=q:w=1.2:g=3,acompressor=threshold=0.12:ratio=3:attack=5:release=120:makeup=2,"
          "loudnorm=I=-15:TP=-2:LRA=7,apad,asplit=2[voice][sc]",
          f"[1:a]volume={ep.get('bgm_volume', 0.22)}[bg]",
          "[bg][sc]sidechaincompress=threshold=0.015:ratio=14:attack=10:release=400[duck]"]
    mix = ["[voice]", "[duck]"]
    for k, (at, name, vol) in enumerate(sfx_events):
        inputs += ["-i", os.path.join(sfxdir, f"{name}.wav")]
        ms = int(at * 1000)
        fc.append(f"[{k+2}:a]volume={0.3*vol},adelay={ms}|{ms}[s{k}]"); mix.append(f"[s{k}]")
    fc.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest,atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=7[a]")
    final = os.path.join(args.out, f"{ep.get('id', 'video')}.mp4")
    run(["ffmpeg", "-y", *inputs, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]",
         "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{total:.3f}", final])
    if face_frame and ep.get("cover"):
        make_cover(face_frame[0], face_frame[1], ep["cover"], os.path.join(args.out, f"{ep.get('id','video')}_cover.jpg"), tmp)
    if not args.keep: shutil.rmtree(tmp, ignore_errors=True)
    print(f"done: {final}  ({total:.1f}s)")


if __name__ == "__main__":
    main()
