#!/usr/bin/env python3
"""Download open IELTS question banks and convert them into app data files under data/.

Usage: tools/.venv/bin/python tools/build_banks.py [--skip-download]

Sources (see data/SOURCES.md):
  Reading  irfanhossainsust/ielts-style-reading-passage3 (MIT)       -> data/reading/
  Task 2   chillies/ielts-writing-task2-essays (CC-BY-4.0)           -> data/task2/
  Task 1   TraTacXiMuoi/Ielts_writing_task1_academic                  -> data/task1.js + data/task1/*.jpg
  Speaking Binhminh1210/ieltsspeaking-testbank + github 401012/IELTS (GPL-3.0) -> data/speaking_bank.js
"""
import json, os, re, sys, glob, hashlib, urllib.request, collections, time, concurrent.futures as cf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "tools", "raw")
DATA = os.path.join(ROOT, "data")
HF = "https://huggingface.co"
CHUNK = 50


def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    print("  ↓", url)
    with urllib.request.urlopen(url, timeout=120) as r, open(path, "wb") as f:
        f.write(r.read())
    return path


def js_chunk(path, name, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(f"window.__chunk({json.dumps(name)},{json.dumps(data, ensure_ascii=False, separators=(',', ':'))});\n")


def js_var(path, var, data):
    with open(path, "w") as f:
        f.write(f"window.{var}={json.dumps(data, ensure_ascii=False, separators=(',', ':'))};\n")


def download():
    os.makedirs(RAW, exist_ok=True)
    for s in ["train", "validation", "test"]:
        get(f"{HF}/datasets/irfanhossainsust/ielts-style-reading-passage3/resolve/main/tests/{s}.jsonl", f"{RAW}/reading_{s}.jsonl")
    get(f"{HF}/api/datasets/chillies/ielts-writing-task2-essays/parquet/default/train/0.parquet", f"{RAW}/task2.parquet")
    get(f"{HF}/api/datasets/Binhminh1210/ieltsspeaking-testbank/parquet/default/train/0.parquet", f"{RAW}/speaking.parquet")
    for p in ["part_1", "part_2", "part_3"]:
        get(f"https://raw.githubusercontent.com/401012/IELTS/master/{p}.org", f"{RAW}/{p}.org")
    if not os.path.exists(f"{RAW}/task1_rows.json"):
        rows, D = [], "TraTacXiMuoi/Ielts_writing_task1_academic"
        for split in ["test", "validation"]:
            off = 0
            while True:
                u = f"https://datasets-server.huggingface.co/rows?dataset={D}&config=default&split={split}&offset={off}&length=100"
                for _ in range(3):
                    try:
                        d = json.load(urllib.request.urlopen(u, timeout=60)); break
                    except Exception:
                        time.sleep(3)
                for r in d.get("rows", []):
                    x = r["row"]
                    rows.append({"topic": x["topic"], "subject": x["subject"], "img": (x["image"] or {}).get("src"),
                                 "content": x["content"], "band": x["overall_band_score"], "evaluation": x["evaluation"]})
                off += 100
                if off >= d.get("num_rows_total", 0):
                    break
        json.dump(rows, open(f"{RAW}/task1_rows.json", "w"))


# ---------------- reading ----------------
def build_reading():
    tests = []
    for s in ["train", "validation", "test"]:
        tests += [json.loads(l) for l in open(f"{RAW}/reading_{s}.jsonl") if l.strip()]
    tests.sort(key=lambda t: t["id"])
    index = []
    for ci in range(0, len(tests), CHUNK):
        chunk = tests[ci:ci + CHUNK]
        name = f"reading/c{ci // CHUNK:03d}"
        js_chunk(f"{DATA}/{name}.js", name, [{k: t[k] for k in ["id", "title", "subtitle", "topic", "subject_area", "difficulty", "paragraphs", "question_groups", "paraphrase_pairs"]} for t in chunk])
        for t in chunk:
            index.append({"id": t["id"], "c": name, "title": t["title"], "area": t["subject_area"], "diff": t["difficulty"],
                          "types": sorted({g["type"] for g in t["question_groups"]}), "n": t["num_questions"], "words": t["word_count"]})
    js_var(f"{DATA}/reading/index.js", "READING_INDEX", index)
    print(f"✓ reading: {len(index)} tes, {sum(i['n'] for i in index)} soal")


# ---------------- writing task 2 ----------------
def build_task2():
    import pyarrow.parquet as pq
    rows = pq.read_table(f"{RAW}/task2.parquet").to_pylist()
    by = collections.defaultdict(list)
    for r in rows:
        if r["essay_text"] and len(r["essay_text"].split()) > 120:
            by[r["question"].strip()].append(r)
    qs = sorted(by.items(), key=lambda kv: (kv[1][0]["topic"], kv[0]))
    index = []
    for ci in range(0, len(qs), CHUNK):
        part, name = qs[ci:ci + CHUNK], f"task2/c{ci // CHUNK:03d}"
        out = []
        for q, es in part:
            es = sorted(es, key=lambda e: -(e["overall_band"] or 0))
            pick = [es[0]]
            mid = next((e for e in es[1:] if 5.5 <= (e["overall_band"] or 0) <= 6.5), None)
            if mid: pick.append(mid)
            out.append({"q": q, "essays": [{"band": e["overall_band"], "TR": e["task_achievement_band"], "CC": e["coherence_cohesion_band"],
                                             "LR": e["lexical_resource_band"], "GRA": e["grammatical_range_band"], "text": e["essay_text"].strip(),
                                             "advice": list(e["gpt_advices"] or [])[:5], "good": list(e["gpt_positive_highlights"] or [])[:4]} for e in pick]})
            index.append({"i": len(index), "c": name, "topic": es[0]["topic"], "q": q, "best": es[0]["overall_band"], "type": t2type(q)})
        js_chunk(f"{DATA}/{name}.js", name, out)
    js_var(f"{DATA}/task2/index.js", "TASK2_INDEX", index)
    print(f"✓ task 2: {len(index)} soal, contoh essay ber-band")


def t2type(q):
    l = q.lower()
    if "discuss both" in l: return "Discussion"
    if "advantages" in l and "disadvantages" in l or "outweigh" in l: return "Adv/Disadv"
    if "positive or negative" in l or "positive or a negative" in l: return "Positive/Negative"
    if re.search(r"agree or disagree|to what extent", l): return "Opinion"
    if re.search(r"(problem|cause|reason)s?.*(solution|solve|measures|done)", l): return "Problem/Solution"
    if l.count("?") >= 2: return "Multi-part"
    return "Other"


# ---------------- writing task 1 ----------------
def build_task1():
    rows = json.load(open(f"{RAW}/task1_rows.json"))
    os.makedirs(f"{DATA}/task1", exist_ok=True)
    def band(r):
        try: return float(r["band"])
        except Exception: return 0
    by = collections.defaultdict(list)
    for r in rows: by[r["subject"].strip()].append(r)
    items = []
    for subj, rs in by.items():
        rs = sorted(rs, key=band, reverse=True)
        best, mid = rs[0], next((r for r in rs[1:] if 5.5 <= band(r) <= 7), None)
        h = hashlib.md5(subj.encode()).hexdigest()[:10]
        items.append({"id": h, "type": best["topic"], "prompt": subj, "img": f"data/task1/{h}.jpg", "_src": best["img"],
                      "model": {"band": band(best), "text": best["content"], "eval": best["evaluation"]},
                      "compare": {"band": band(mid), "text": mid["content"], "eval": mid["evaluation"]} if mid else None})
    def dl(it):
        p = os.path.join(ROOT, it["img"])
        if os.path.exists(p) and os.path.getsize(p) > 1000: return True
        try:
            open(p, "wb").write(urllib.request.urlopen(it["_src"], timeout=60).read()); return True
        except Exception: return False
    with cf.ThreadPoolExecutor(8) as ex: ok = list(ex.map(dl, items))
    items = [{k: v for k, v in it.items() if k != "_src"} for it, o in zip(items, ok) if o]
    items.sort(key=lambda x: (x["type"], x["prompt"]))
    js_var(f"{DATA}/task1.js", "TASK1_BANK", items)
    print(f"✓ task 1: {len(items)} soal dengan gambar")


# ---------------- speaking ----------------
def parse_org(path):
    """returns [(heading_level, text, tags)]"""
    out = []
    for line in open(path, encoding="utf-8"):
        m = re.match(r"^(\*+)\s+(.*?)\s*(:[\w:]+:)?\s*$", line.rstrip("\n"))
        if m:
            out.append([len(m.group(1)), m.group(2).strip(), (m.group(3) or "").strip(":").split(":") if m.group(3) else [], []])
        elif out and line.strip() and not line.startswith(("#", "[[")):
            out[-1][3].append(line.strip())
    return out


def build_speaking():
    import pyarrow.parquet as pq
    rows = pq.read_table(f"{RAW}/speaking.parquet").to_pylist()
    p1, p2, p3 = collections.OrderedDict(), [], collections.OrderedDict()
    seen2 = set()
    for r in rows:
        try: q = json.loads(r["raw_question"])
        except Exception: continue
        part = (q.get("part") or r["part"] or "").lower()
        topic = (q.get("title") or q.get("topic") or r["topic"] or "").strip()
        if part == "part 2":
            card = (q.get("question") if isinstance(q.get("question"), str) else r["subtopic"]).strip()
            if card.lower() in seen2: continue
            seen2.add(card.lower())
            pts = [p.strip() for p in (q.get("cueCard") or []) if p.strip()]
            p2.append({"card": card, "points": pts, "topic": topic, "src": "testbank"})
        else:
            qs = q.get("question") or []
            if isinstance(qs, str): qs = [qs]
            tgt = p1 if part == "part 1" else p3
            tgt.setdefault(topic, [])
            tgt[topic] += [x.strip() for x in qs if x.strip() and x.strip() not in tgt[topic]]
    # github 401012/IELTS org files
    cur = None
    for lvl, text, tags, body in parse_org(f"{RAW}/part_1.org"):
        if lvl == 1: cur = text
        elif lvl == 2 and cur and cur.lower() != "administration" and text.endswith("?"):
            p1.setdefault(cur, [])
            if text not in p1[cur]: p1[cur].append(text)
    for lvl, text, tags, body in parse_org(f"{RAW}/part_2.org"):
        if lvl == 2 and text.lower().startswith("describe") and text.lower().rstrip(". ") not in seen2:
            pts = [b for b in body if not b.lower().startswith("you should say")]
            seen2.add(text.lower().rstrip(". "))
            p2.append({"card": text.rstrip(), "points": pts, "topic": "", "src": "401012"})
    cur = None
    for lvl, text, tags, body in parse_org(f"{RAW}/part_3.org"):
        if lvl == 1: cur = text
        elif lvl >= 2 and cur and text.endswith("?"):
            p3.setdefault(cur, [])
            if text not in p3[cur]: p3[cur].append(text)
    p1 = {k: v for k, v in p1.items() if v}
    p3 = {k: v for k, v in p3.items() if v}
    js_var(f"{DATA}/speaking_bank.js", "SPEAKING_BANK", {"p1": p1, "p2": p2, "p3": p3})
    print(f"✓ speaking: Part 1 {sum(map(len, p1.values()))} soal/{len(p1)} topik, Part 2 {len(p2)} cue card, Part 3 {sum(map(len, p3.values()))} soal/{len(p3)} topik")


if __name__ == "__main__":
    os.makedirs(DATA, exist_ok=True)
    if "--skip-download" not in sys.argv:
        download()
    build_reading(); build_task2(); build_task1(); build_speaking()
