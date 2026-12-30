#!/usr/bin/env python3
"""Download an IELTS listening practice video from YouTube and cut it into parts for the app.

Usage:
  tools/.venv/bin/python tools/listening.py URL [URL ...]
  tools/.venv/bin/python tools/listening.py URL --parts "0:45-6:06,6:06-10:50,10:50-14:48,14:48-17:17" --answers "17:17-"

For each video it produces data/listening/<id>/:
  part1.mp3 ... part4.mp3   audio for each part
  f_*.jpg                   question-sheet frames (scene changes), synced to the audio
  a_*.jpg                   answer-sheet frames (if the video shows answers)
  manifest.js               metadata loaded by the app
and rebuilds data/listening/index.js.

Segments are found from (1) --parts, (2) YouTube chapters, (3) "Part/Section N" in auto-captions.
For personal offline study only — respect the uploader's rights; don't redistribute the files.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "listening")
YTDLP = os.path.join(os.path.dirname(sys.executable), "yt-dlp")
NUM = {"one": 1, "two": 2, "three": 3, "four": 4, "1": 1, "2": 2, "3": 3, "4": 4}


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, text=True, capture_output=True, **kw)


def ts(s):
    """'1:02:03' / '6:06' / '366' -> seconds"""
    s = s.strip()
    if not s:
        return None
    p = [float(x) for x in s.split(":")]
    v = 0
    for x in p:
        v = v * 60 + x
    return v


def parse_ranges(spec, dur):
    out = []
    for r in spec.split(","):
        a, _, b = r.partition("-")
        out.append((ts(a), ts(b) if b.strip() else dur))
    return out


def captions(path):
    """json3 auto-captions -> [(start_sec, end_sec, text)]"""
    if not path or not os.path.exists(path):
        return []
    d = json.load(open(path))
    out = []
    for e in d.get("events", []):
        t = "".join(s.get("utf8", "") for s in e.get("segs", []) or []).strip()
        if t and t != "\n":
            st = e.get("tStartMs", 0) / 1000
            out.append((st, st + e.get("dDurationMs", 0) / 1000, re.sub(r"\s+", " ", t)))
    return out


def segments(info, caps, dur):
    chs = info.get("chapters") or []
    parts, answers = [], None
    if chs:
        for c in chs:
            title = c["title"].lower()
            rng = (c["start_time"], c["end_time"])
            if re.search(r"answer", title):
                answers = rng
            elif re.search(r"intro|welcome|instruction|start", title) and not re.search(r"part|section", title):
                continue
            else:
                parts.append((rng, c["title"]))
        if 2 <= len(parts) <= 4:
            return [p[0] for p in parts], [p[1] for p in parts], answers
    # fallback: find "part one / section 2" announcements in the captions
    marks = {}
    for st, _, t in caps:
        m = re.search(r"\b(?:part|section)\s+(one|two|three|four|[1-4])\b", t.lower())
        if m:
            n = NUM[m.group(1)]
            marks.setdefault(n, st)
    if len(marks) >= 2:
        ns = sorted(marks)
        starts = [marks[n] for n in ns]
        ends = starts[1:] + [dur]
        ans = None
        for st, _, t in caps:
            if st > starts[-1] and re.search(r"\b(answers?|answer key)\b", t.lower()):
                ans = (st, dur)
                ends[-1] = st
                break
        return list(zip(starts, ends)), [f"Part {n}" for n in ns], ans
    return [(0, dur)], ["Full test"], None


def frames(video, a, b, prefix, workdir, outdir, thresh=0.06, maxn=60):
    """extract scene-change frames between a and b; returns [(t_rel, filename)]"""
    pat = os.path.join(workdir, prefix + "%04d.jpg")
    for f in glob.glob(os.path.join(workdir, prefix + "*.jpg")):
        os.remove(f)
    cmd = ["ffmpeg", "-hide_banner", "-ss", str(a), "-to", str(b), "-i", video,
           "-vf", f"select='eq(n\\,0)+gt(scene\\,{thresh})',showinfo,scale='min(1100,iw)':-2",
           "-fps_mode", "vfr", "-q:v", "4", pat]
    p = subprocess.run(cmd, text=True, capture_output=True)
    times = [float(m) for m in re.findall(r"pts_time:([\d.]+)", p.stderr)]
    files = sorted(glob.glob(os.path.join(workdir, prefix + "*.jpg")))
    pairs = list(zip(times, files))
    # drop frames shown for < 1.5 s (transitions), keep the first
    keep = []
    for i, (t, f) in enumerate(pairs):
        nxt = pairs[i + 1][0] if i + 1 < len(pairs) else (b - a)
        if i == 0 or nxt - t >= 1.5:
            keep.append((t, f))
    if len(keep) > maxn:  # thin out evenly
        step = len(keep) / maxn
        keep = [keep[int(i * step)] for i in range(maxn)]
    out = []
    for i, (t, f) in enumerate(keep):
        name = f"{prefix}{i + 1:03d}.jpg"
        shutil.move(f, os.path.join(outdir, name))
        out.append([round(t, 2), name])
    return out


OCR = os.path.join(ROOT, "tools", "ocr")


def ocr(files):
    """macOS Vision OCR (tools/ocr, compiled from tools/ocr.swift). {name: [[text,x,y,w,h]]}"""
    if not files:
        return {}
    if not os.path.exists(OCR):
        src = os.path.join(ROOT, "tools", "ocr.swift")
        try:
            run(["swiftc", "-O", src, "-o", OCR])
        except Exception:
            print("  (OCR dilewati: swiftc tidak tersedia)")
            return {}
    try:
        return json.loads(run([OCR, *files]).stdout or "{}")
    except Exception as e:
        print("  (OCR gagal)", e)
        return {}


def rows_of(obs, tol=0.025):
    rows = []
    for o in sorted(obs, key=lambda r: r[2] + r[4] / 2):
        yc = o[2] + o[4] / 2
        if rows and abs(rows[-1][0] - yc) < tol:
            rows[-1][1].append(o)
        else:
            rows.append([yc, [o]])
    return [sorted(r[1], key=lambda o: o[1]) for r in rows]


def analyse(outdir, m):
    """OCR frames: guess question numbers per part and draft an answer key."""
    allf = [os.path.join(outdir, f[1]) for p in m["parts"] for f in p["frames"]]
    ansf = [os.path.join(outdir, f[1]) for f in (m["answers"] or {}).get("frames", [])]
    res = ocr(allf + ansf)
    if not res:
        return
    qre = re.compile(r"questions?\s+(\d{1,2})\s*[-–—]\s*(\d{1,2})", re.I)
    for p in m["parts"]:
        p.pop("q", None)
        nums = []
        for f in p["frames"]:
            for o in res.get(f[1], []):
                for x, y in qre.findall(o[0]):
                    if 1 <= int(x) <= int(y) <= 40:
                        nums.append((int(x), int(y)))
        p["found"] = nums
    key = {}
    numre = re.compile(r"^\(?(\d{1,2})[.)]?\)?$")
    numtxt = re.compile(r"^\(?(\d{1,2})[.)]?\)?\s+(.+)$")
    def is_key_slide(obs):
        return any(re.search(r"\banswers?\b", o[0], re.I) and len(o[0]) < 45 and o[2] < 0.3 for o in obs) and \
            sum(1 for o in obs if numre.match(o[0].strip()) or numtxt.match(o[0].strip())) >= 4
    for p in m["parts"]:  # answer slides are hidden during the test; text-less frames (blank/photo) are skipped
        for f in p["frames"]:
            del f[2:]
            obs = res.get(f[1], [])
            if is_key_slide(obs):
                f.append("ans")
            elif sum(len(o[0]) for o in obs) < 25:
                f.append("blank")
    keyframes = [os.path.basename(f) for f in ansf] + [f[1] for p in m["parts"] for f in p["frames"] if f[2:] == ["ans"]]
    for name in keyframes:
        obs = res.get(name, [])
        if not is_key_slide(obs):
            continue
        for row in rows_of(obs):
            pending = None
            for o in row:
                t = o[0].strip()
                if not t or re.search(r"in any order|answers?$", t, re.I):
                    continue
                mn, mt = numre.match(t), numtxt.match(t)
                if mn and 1 <= int(mn.group(1)) <= 40:
                    pending = mn.group(1)
                elif mt and 1 <= int(mt.group(1)) <= 40:
                    n, ans = mt.group(1), mt.group(2)
                    if len(n) == 2 and ans.startswith("(") and not t.startswith("("):
                        n, ans = n[0], n[1] + " " + ans  # "35 (people)" = question 3, answer "5 (people)"
                    key.setdefault(str(int(n)), ans); pending = None
                elif pending:
                    key.setdefault(str(int(pending)), t); pending = None
    m["key"] = key
    found = [y for p in m["parts"] for _, y in p["found"]]
    qmax = max(found + [int(k) for k in key] + [0])
    m["questions"] = 40 if qmax > 30 or qmax == 0 else (30 if qmax > 20 else 20)
    n = len(m["parts"])
    per = m["questions"] // n if n else 10
    # walk the parts in order; ignore ranges that go backwards (e.g. a "Questions 1-3" ad slide)
    starts, prev_start, prev_max = [], 0, 0
    for i, p in enumerate(m["parts"]):
        rs = [(x, y) for x, y in p.pop("found", []) if x > prev_start and (i == 0 or x > prev_max - 1)]
        if i == 0:
            st = 1
        elif rs:
            st = min(x for x, _ in rs)
        elif prev_max >= prev_start and prev_max:
            st = prev_max + 1
        else:
            st = i * per + 1
        starts.append(st)
        prev_start, prev_max = st, max([y for _, y in rs] + [st + 0])
        if not rs and i > 0:
            prev_max = 0
    for i, p in enumerate(m["parts"]):
        hi = starts[i + 1] - 1 if i + 1 < n else m["questions"]
        p["q"] = [starts[i], max(starts[i], hi)]
    print(f"  OCR: {m['questions']} soal, kunci terbaca {len(key)}/{m['questions']}, rentang:", [p['q'] for p in m['parts']])


def write_manifest(outdir, m):
    with open(os.path.join(outdir, "manifest.js"), "w") as f:
        f.write("window.LISTENING_ADD(" + json.dumps(m, ensure_ascii=False) + ");\n")


def load_manifest(outdir):
    d = open(os.path.join(outdir, "manifest.js")).read()
    return json.loads(d[len("window.LISTENING_ADD("):].rstrip().rstrip(";")[:-1])


def process(url, parts_spec=None, answers_spec=None, keep_video=False):
    for attempt in range(4):  # YouTube sometimes omits chapters; retry a few times
        info = json.loads(run([YTDLP, "-J", "--skip-download", url]).stdout)
        if info.get("chapters") or parts_spec:
            break
    vid, dur = info["id"], float(info["duration"])
    outdir = os.path.join(OUT, vid)
    os.makedirs(outdir, exist_ok=True)
    work = tempfile.mkdtemp(prefix="ielts-")
    print(f"▶ {info['title']} ({int(dur // 60)}:{int(dur % 60):02d})")
    run([YTDLP, "-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720]/b", "--merge-output-format", "mp4",
         "--write-auto-subs", "--write-subs", "--sub-langs", "en.*,en", "--sub-format", "json3",
         "-o", os.path.join(work, "v.%(ext)s"), url])
    video = os.path.join(work, "v.mp4")
    subs = sorted(glob.glob(os.path.join(work, "v.en*.json3")))
    caps = captions(subs[0] if subs else None)

    if parts_spec:
        rngs = parse_ranges(parts_spec, dur)
        names = [f"Part {i + 1}" for i in range(len(rngs))]
        ans = parse_ranges(answers_spec, dur)[0] if answers_spec else None
    else:
        rngs, names, ans = segments(info, caps, dur)
    print("  segmen:", ", ".join(f"{n} {a:.0f}-{b:.0f}s" for n, (a, b) in zip(names, rngs)), "| jawaban:", ans)

    manifest = {"id": vid, "title": info["title"], "channel": info.get("channel"), "url": info.get("webpage_url", url),
                "duration": dur, "parts": [], "answers": None}
    for i, ((a, b), name) in enumerate(zip(rngs, names), 1):
        mp3 = f"part{i}.mp3"
        run(["ffmpeg", "-y", "-hide_banner", "-ss", str(a), "-to", str(b), "-i", video, "-vn", "-ac", "1", "-b:a", "80k", os.path.join(outdir, mp3)])
        fr = frames(video, a, b, f"p{i}_", work, outdir)
        tx = [[round(st - a, 1), t] for st, en, t in caps if a <= st < b]
        manifest["parts"].append({"name": name, "start": a, "end": b, "audio": mp3, "frames": fr, "transcript": tx})
        print(f"  {name}: {b - a:.0f}s audio, {len(fr)} frame, {len(tx)} baris transkrip")
    if ans:
        a, b = ans
        fr = frames(video, a, b, "a_", work, outdir, thresh=0.03, maxn=30)
        manifest["answers"] = {"start": a, "end": b, "frames": fr}
        print(f"  Answers: {len(fr)} frame")
    analyse(outdir, manifest)
    write_manifest(outdir, manifest)
    if keep_video:
        shutil.move(video, os.path.join(outdir, "video.mp4"))
    shutil.rmtree(work, ignore_errors=True)
    return vid


def rebuild_index():
    items = []
    for m in sorted(glob.glob(os.path.join(OUT, "*", "manifest.js")), key=os.path.getmtime):
        d = load_manifest(os.path.dirname(m))
        items.append({"id": d["id"], "title": d["title"], "channel": d.get("channel"), "parts": len(d["parts"]), "questions": d.get("questions", 40), "hasAnswers": bool(d["answers"])})
    with open(os.path.join(OUT, "index.js"), "w") as f:
        f.write("window.LISTENING_INDEX = " + json.dumps(items, ensure_ascii=False, indent=1) + ";\n")
    print(f"✓ index: {len(items)} tes listening")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("urls", nargs="*")
    ap.add_argument("--parts", help='manual ranges, e.g. "0:45-6:06,6:06-10:50"')
    ap.add_argument("--answers", help='answer range, e.g. "17:17-"')
    ap.add_argument("--keep-video", action="store_true")
    ap.add_argument("--reocr", metavar="ID", help="re-run OCR for an already downloaded test")
    ap.add_argument("--reindex", action="store_true", help="only rebuild data/listening/index.js")
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    if a.reocr:
        d = os.path.join(OUT, a.reocr); m = load_manifest(d); analyse(d, m); write_manifest(d, m)
    for u in a.urls:
        try:
            process(u, a.parts, a.answers, a.keep_video)
        except subprocess.CalledProcessError as e:
            print("✗ gagal:", u, "\n", (e.stderr or "")[-800:])
    rebuild_index()
