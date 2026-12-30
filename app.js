/* Road to Band 8.0 — single-page IELTS study app. All progress is stored in localStorage. */
(() => {
"use strict";
const B = window.BANK, C = window.CONTENT;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dkey = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const today = () => dkey(Date.now());
const DAY = 864e5;

/* ---------------- state ---------------- */
const KEY = "ielts-band8-v1";
const S = Object.assign({ checks: {}, cards: {}, own: {}, ideas: {}, mocks: [], essays: [], speak: [], examDate: "", target: 8 }, JSON.parse(localStorage.getItem(KEY) || "{}"));
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 1800); }

/* ---------------- vocabulary model ---------------- */
const VOCAB = [];
B.speaking.forEach((t, ti) => t.items.forEach((it, ii) => VOCAB.push({ id: `s${ti}.${ii}`, src: "Speaking", group: t.name, en: it.phrase, idn: it.meaning, ex: it.example })));
B.writing.forEach((w, wi) => VOCAB.push({ id: `w${wi}`, src: "Writing " + w.task, group: w.sub, en: w.en, idn: w.id, types: w.types }));
const VMAP = Object.fromEntries(VOCAB.map(v => [v.id, v]));
const INTERVALS = [0, 1, 3, 7, 14, 30]; // Leitner boxes 0..5 (days)
const card = id => S.cards[id] || { box: 0, due: 0, seen: 0 };
function grade(id, g) { // g: 0 forgot, 1 unsure, 2 knew
  const c = card(id);
  c.box = g === 0 ? 1 : g === 1 ? Math.max(1, c.box) : Math.min(5, c.box + 1);
  c.due = Date.now() + INTERVALS[c.box] * DAY - (g === 0 ? DAY - 6e5 : 0);
  c.seen = (c.seen || 0) + 1; S.cards[id] = c; save();
}
const mastered = () => Object.values(S.cards).filter(c => c.box >= 3).length;

// expand "a / b / c" expressions into matchable phrases for text analysis
function variants(en) {
  const clean = en.replace(/\(.*?\)/g, "").replace(/\.\.\./g, "").trim();
  const parts = clean.split(/\s*\/\s*/).map(s => s.trim()).filter(Boolean);
  if (parts.length < 2) return [clean.toLowerCase()];
  const first = parts[0].split(" ");
  return parts.map((p, i) => {
    if (i === 0) return p;
    const w = p.split(" ");
    if (w.length < first.length && first.length > 1) return [...first.slice(0, first.length - w.length), ...w].join(" ");
    return p;
  }).map(s => s.toLowerCase());
}
const PHRASES = (() => {
  const out = [];
  VOCAB.forEach(v => variants(v.en).forEach(p => { if (p.length >= 5 && p.split(" ").length >= 1) out.push({ p, id: v.id }); }));
  return out.sort((a, b) => b.p.length - a.p.length);
})();
const LINKERS = [...new Set([...Object.values(C.speaking.linking).flat(), "Overall", "In conclusion", "To sum up", "Firstly", "Secondly", "Finally", "In contrast", "Similarly", "While", "Although", "Even though", "Not only", "Meanwhile", "Additionally", "Hence", "As a consequence"].map(s => s.toLowerCase()))].sort((a, b) => b.length - a.length);
const FILLERS = ["um", "uh", "erm", "er", "like", "you know", "i mean", "kind of", "sort of", "basically", "actually"];
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function analyse(text, { fillers = false } = {}) {
  const lower = " " + text.toLowerCase().replace(/[’']/g, "'") + " ";
  const words = (text.match(/[A-Za-z’'-]+/g) || []);
  const bank = new Map(), link = new Map(), fill = new Map();
  PHRASES.forEach(({ p, id }) => { if (p.split(" ").length < 2 && p.length < 8) return; const re = new RegExp(`\\b${reEsc(p)}\\b`, "i"); if (re.test(lower)) bank.set(p, id); });
  LINKERS.forEach(l => { const m = lower.match(new RegExp(`\\b${reEsc(l)}\\b`, "gi")); if (m) link.set(l, m.length); });
  if (fillers) FILLERS.forEach(f => { const m = lower.match(new RegExp(`\\b${reEsc(f)}\\b`, "gi")); if (m) fill.set(f, m.length); });
  // repeated content words
  const stop = new Set("the a an and or but of to in on for with is are was were be been being this that these those it its as at by from has have had will would can could should may might not no do does did i you he she we they their our my your his her them us which who what when where why how there than then so very more most also such into about over some many much other only just".split(" "));
  const freq = {}; words.forEach(w => { const k = w.toLowerCase(); if (k.length > 3 && !stop.has(k)) freq[k] = (freq[k] || 0) + 1; });
  const repeats = Object.entries(freq).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const sentences = text.split(/[.!?]+\s/).filter(s => s.trim().split(/\s+/).length > 2);
  const avgLen = sentences.length ? Math.round(words.length / sentences.length) : 0;
  const complex = (text.match(/\b(which|who|whereas|although|even though|while|if|unless|because|since|given that|not only|having|by \w+ing)\b/gi) || []).length;
  return { words: words.length, bank, link, fill, repeats, sentences: sentences.length, avgLen, complex, paragraphs: text.split(/\n\s*\n/).filter(p => p.trim()).length };
}
function highlight(text, a) {
  const marks = [...[...a.bank.keys()].map(p => [p, "mark-bank"]), ...[...a.link.keys()].map(p => [p, "mark-link"]), ...[...a.fill.keys()].map(p => [p, "mark-fill"])];
  if (!marks.length) return esc(text);
  const cls = new Map(marks.map(([p, c]) => [p.toLowerCase(), c]));
  const re = new RegExp(`\\b(${marks.sort((x, y) => y[0].length - x[0].length).map(m => reEsc(m[0]).replace(/'/g, "['’]")).join("|")})\\b`, "gi");
  let out = "", last = 0;
  text.replace(re, (m, _g, off) => { out += esc(text.slice(last, off)) + `<span class="${cls.get(m.toLowerCase().replace(/’/g, "'")) || "mark-bank"}">${esc(m)}</span>`; last = off + m.length; return m; });
  return out + esc(text.slice(last));
}

/* ---------------- band helpers ---------------- */
const LIS = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]];
const REA = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 0]];
const toBand = (raw, t) => (t.find(([m]) => raw >= m) || [0, 0])[1];
const overall = (l, r, w, s) => Math.round(((l + r + w + s) / 4) * 2) / 2;
const fmt = b => (b == null || isNaN(b)) ? "–" : Number(b).toFixed(1);
const bandPill = (b, t = S.target) => `<span class="pill ${b >= t ? "g" : b >= t - 1 ? "w" : "b"}">${fmt(b)}</span>`;

/* ---------------- timer ---------------- */
let activeTimer = null, activeRec = null;
function stopTimer() { if (activeTimer) { clearInterval(activeTimer.h); activeTimer = null; } }
function startTimer(el, secs, { onTick, onEnd } = {}) {
  stopTimer();
  const end = Date.now() + secs * 1000;
  const tick = () => {
    const left = Math.max(0, Math.round((end - Date.now()) / 1000));
    if (el && el.isConnected) { el.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`; el.classList.toggle("low", left <= 10); }
    onTick && onTick(left, secs - left);
    if (left <= 0) { stopTimer(); onEnd && onEnd(); }
  };
  activeTimer = { h: setInterval(tick, 250), end }; tick();
}
const beep = () => { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); setTimeout(() => { o.stop(); a.close(); }, 250); } catch (e) {} };
const say = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.rate = .95; speechSynthesis.speak(u); } catch (e) {} };

/* ---------------- recorder (audio + live transcript) ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function Recorder() {
  let media = null, chunks = [], rec = null, finalText = "", interim = "", stream = null, running = false;
  return {
    async start(onText) {
      finalText = ""; interim = ""; chunks = []; running = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        media = new MediaRecorder(stream); media.ondataavailable = e => chunks.push(e.data); media.start();
      } catch (e) { toast("Mikrofon tidak tersedia — timer tetap jalan"); }
      if (SR) {
        rec = new SR(); rec.lang = "en-GB"; rec.continuous = true; rec.interimResults = true;
        rec.onresult = e => { interim = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finalText += r[0].transcript.trim() + ". "; else interim += r[0].transcript; } onText && onText(finalText + interim); };
        rec.onend = () => { if (running) try { rec.start(); } catch (e) {} };
        try { rec.start(); } catch (e) {}
      }
    },
    stop() {
      running = false;
      return new Promise(res => {
        try { rec && rec.stop(); } catch (e) {}
        const done = () => { stream && stream.getTracks().forEach(t => t.stop()); res({ text: (finalText + interim).trim(), url: chunks.length ? URL.createObjectURL(new Blob(chunks, { type: chunks[0].type })) : null }); };
        if (media && media.state !== "inactive") { media.onstop = done; media.stop(); } else done();
      });
    }
  };
}

/* ---------------- views ---------------- */
const app = $("#app");
const views = {};
let route = "home", sub = {};
function go() {
  stopTimer(); try { speechSynthesis.cancel(); } catch (e) {}
  if (activeRec) { activeRec.stop(); activeRec = null; }
  document.onkeydown = null;
  const [r, s] = (location.hash.slice(2) || "home").split("/");
  route = views[r] ? r : "home";
  $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.r === route));
  app.innerHTML = ""; views[route](s); window.scrollTo(0, 0);
}
function tabs(names, current, onPick) {
  return `<div class="tabs">${names.map(([k, l]) => `<button data-tab="${k}" class="${k === current ? "on" : ""}">${l}</button>`).join("")}</div>`;
}
function bindTabs(root, onPick) { $$("[data-tab]", root).forEach(b => b.onclick = () => onPick(b.dataset.tab)); }

/* ===== HOME ===== */
views.home = () => {
  const d = new Date().getDay(), plan = C.schedule[d], key = today();
  const done = S.checks[key] || [];
  const latest = S.mocks.length ? [...S.mocks].sort((a, b) => a.date.localeCompare(b.date)).at(-1) : null;
  const streak = (() => { let n = 0; for (let t = Date.now(); ; t -= DAY) { const k = dkey(t); if ((S.checks[k] || []).some(Boolean)) n++; else if (k !== key) break; if (n > 999) break; } return n; })();
  const dueCount = VOCAB.filter(v => card(v.id).due <= Date.now()).length;
  const daysLeft = S.examDate ? Math.ceil((new Date(S.examDate) - new Date(key)) / DAY) : null;
  const names = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  app.innerHTML = `
  <div class="spread"><div><h1>Hari ini · ${names[d]}</h1><p class="sub">Fokus: <b>${plan.focus}</b>. Ikuti sistem belajar mingguan — konsistensi mengalahkan intensitas.</p></div>
  <div class="row small muted">Tanggal tes <input type="date" id="exam" value="${S.examDate}"></div></div>
  <div class="grid g4">
    <div class="card stat"><b>${daysLeft == null ? "–" : daysLeft}</b><span>hari menuju tes</span></div>
    <div class="card stat"><b>${latest ? fmt(latest.O) : "–"} <span class="small">/ ${fmt(S.target)}</span></b><span>overall mock terakhir</span></div>
    <div class="card stat"><b>${streak}</b><span>hari streak belajar</span></div>
    <div class="card stat"><b>${mastered()}<span class="small"> / ${VOCAB.length}</span></b><span>vocab dikuasai · ${dueCount} perlu review</span></div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><h3>Checklist ${plan.focus}</h3>
      <div id="checks">${plan.tasks.map((t, i) => `<label class="check ${done[i] ? "done" : ""}"><input type="checkbox" data-i="${i}" ${done[i] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
      <div class="row" style="margin-top:10px">${quickLinks(plan.focus)}</div>
    </div>
    <div class="card"><h3>Gap ke band ${fmt(S.target)}</h3>${latest ? ["L", "R", "W", "S"].map(k => {
      const nm = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" }[k], v = latest[k];
      return `<div style="margin:8px 0"><div class="spread small"><span>${nm}</span><span>${bandPill(v)} ${v >= S.target ? "✓" : `<span class="muted">kurang ${fmt(S.target - v)}</span>`}</span></div><div class="bar"><div style="width:${v / 9 * 100}%;background:${v >= S.target ? "var(--good)" : "var(--accent)"}"></div></div></div>`;
    }).join("") + `<p class="small muted">Prioritaskan skill dengan gap terbesar.</p>` : `<p class="muted">Belum ada skor. Kerjakan mock test lalu catat di <a href="#/progress">Progress</a> — “take mock tests early”.</p>`}</div>
  </div>
  <a class="card" href="game/" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;text-decoration:none;color:inherit"><div><b>🎮 Road to Band 8: versi game</b><div class="small muted">Jalani 12 minggu persiapan sebagai karakter, sampai Exam Day. Bisa pakai AI Gemini dengan API key sendiri.</div></div><span class="btn">Main →</span></a>
  <h2>Sistem belajar mingguan</h2>
  <div class="week">${[1, 2, 3, 4, 5, 6, 0].map(i => `<div class="day ${i === d ? "today" : ""}"><b>${names[i]}</b><div class="f">${C.schedule[i].focus}</div><div class="muted">${C.schedule[i].tasks[0]}</div></div>`).join("")}</div>
  <h2>Perjalanan 6.0 → 8.0</h2>
  <div class="timeline">${C.journey.map(j => `<div class="tl ${j.scores && j.scores.O >= 8 ? "hi" : ""}"><span class="small muted">${j.month}</span><b>${j.title}</b><div class="small">${j.note}</div>${j.scores ? `<div class="scores">${["L", "R", "W", "S"].map(k => `<span class="pill">${k} ${fmt(j.scores[k])}</span>`).join("")}<span class="pill a">Overall ${fmt(j.scores.O)}</span></div>` : ""}</div>`).join("")}</div>
  <h2>Yang seharusnya dilakukan lebih awal</h2>
  <div class="grid g3">${C.lessons.map(l => `<div class="card flat"><h3>${l.t}</h3><div class="small muted">${l.d}</div></div>`).join("")}</div>
  <h2>Resources</h2>
  <div class="card"><table><tr><th>Resource</th><th></th><th>+</th><th>−</th></tr>${C.resources.map(r => `<tr><td><b>${esc(r.name)}</b></td><td><span class="pill ${r.kind === "Gratis" ? "g" : ""}">${r.kind}</span></td><td class="small">${esc(r.plus)}</td><td class="small muted">${esc(r.minus)}</td></tr>`).join("")}</table></div>`;
  $("#exam").onchange = e => { S.examDate = e.target.value; save(); go(); };
  $$("#checks input").forEach(c => c.onchange = () => { const a = S.checks[key] || []; a[+c.dataset.i] = c.checked; S.checks[key] = a; save(); c.closest(".check").classList.toggle("done", c.checked); });
};
function quickLinks(focus) {
  const m = { "Writing Task 1": [["#/writing/practice1", "Mulai Task 1"], ["#/vocab", "Vocab Task 1"]], "Writing Task 2": [["#/writing/practice2", "Mulai Task 2"], ["#/vocab", "Vocab Task 2"]], "Speaking": [["#/speaking/practice", "Mock speaking"], ["#/vocab", "Review collocation"]], "Listening": [["#/listening", "Strategi & konversi skor"]], "Reading": [["#/reading", "Strategi & timer"]], "Evaluation Day": [["#/progress", "Catat skor mock"], ["#/speaking/practice", "Mock speaking"]] };
  return (m[focus] || []).map(([h, l], i) => `<a class="btn ${i ? "ghost" : ""} sm" href="${h}">${l}</a>`).join("");
}

/* ===== SPEAKING ===== */
views.speaking = (s) => {
  const t = s || sub.speaking || "guide"; sub.speaking = t;
  app.innerHTML = `<h1>Speaking</h1><p class="sub">3 part · 11–15 menit · dinilai: ${C.speaking.criteria.join(", ")}.</p>
  ${tabs([["guide", "Strategi"], ["practice", "Mock practice"], ["bank", "Vocab & idea bank"], ["phrases", "Expressions & linkers"], ["history", "Riwayat"]], t)}<div id="sp"></div>`;
  bindTabs(app, k => { location.hash = "#/speaking/" + k; });
  const el = $("#sp");
  ({ guide: spGuide, practice: spPractice, bank: spBank, phrases: spPhrases, history: spHistory })[t](el);
};
function spGuide(el) {
  const P = C.speaking;
  el.innerHTML = `
  <div class="grid g4">${P.challenges.map(([c, f]) => `<div class="card flat"><span class="small muted">Tantangan</span><h3>${c}</h3><span class="pill a">${f}</span></div>`).join("")}</div>
  <h2>Strategi umum</h2><div class="card"><ul class="dots">${P.general.map(g => `<li>${g}</li>`).join("")}</ul></div>
  <h2>Part 1 — Introduction & familiar topics</h2>
  <div class="grid g2"><div class="card"><p class="small muted">${P.part1.meta}</p><ul class="dots">${P.part1.tips.map(x => `<li>${x}</li>`).join("")}</ul><p><span class="pill a">${P.part1.method}</span></p></div>
  <div class="card">${P.part1.examples.map(e => `<h3>“${e.q}”</h3><div class="step"><b>Answer</b><span>${e.a}</span></div><div class="step"><b>Reason</b><span>${e.r}</span></div><div class="step"><b>Example</b><span>${e.e}</span></div>`).join("<br>")}</div></div>
  <h2>Part 2 — Cue card (storytelling)</h2>
  <div class="grid g2"><div class="card"><p class="small muted">${P.part2.meta}</p><ul class="dots">${P.part2.tips.map(x => `<li>${x}</li>`).join("")}</ul></div>
  <div class="card"><h3>${P.part2.example.card}</h3><p class="small muted">Contoh catatan 1 menit (keyword, bukan kalimat):</p>${P.part2.example.notes.map(([a, b]) => `<div class="step"><b>${a}</b><span class="small">${b}</span></div>`).join("")}</div></div>
  <h2>Part 3 — Discussion</h2>
  <div class="card"><p class="small muted">${P.part3.meta}</p><ul class="dots">${P.part3.tips.map(x => `<li>${x}</li>`).join("")}</ul></div>
  <div class="grid g2" style="margin-top:14px">${[P.part3.area, P.part3.two].map(m => `<div class="card"><h3>${m.name}</h3><div class="tag-row" style="margin-bottom:10px">${m.best.map(b => `<span class="pill">${b}</span>`).join("")}</div><p><b>“${m.ex.q}”</b></p>${m.ex.steps.map(([a, b]) => `<div class="step"><b>${a}</b><span>${b}</span></div>`).join("")}</div>`).join("")}</div>`;
}
function spPhrases(el) {
  const P = C.speaking;
  const block = o => Object.entries(o).map(([k, v]) => `<div class="card flat"><h3>${k}</h3><div class="tag-row">${v.map(x => `<span class="pill a" style="cursor:pointer" data-say="${esc(x)}">${esc(x)}</span>`).join("")}</div></div>`).join("");
  el.innerHTML = `<p class="muted small">Klik frasa untuk mendengar pengucapannya.</p><h2>Useful expressions</h2><div class="grid g2">${block(P.expressions)}</div><h2>Linking words</h2><div class="grid g2">${block(P.linking)}</div>`;
  $$("[data-say]", el).forEach(x => x.onclick = () => say(x.dataset.say));
}
function spBank(el) {
  const ti = sub.spTopic ?? 0; const T = B.speaking[ti];
  el.innerHTML = `<div class="row" style="margin-bottom:14px">${B.speaking.map((t, i) => `<button class="btn sm ${i === ti ? "" : "ghost"}" data-t="${i}">${t.name}</button>`).join("")}</div>
  <div class="grid g2" style="align-items:start">
    <div class="card"><div class="spread"><h3>${T.name} · ${T.items.length} collocation</h3><a class="btn sm ghost" href="#/vocab" id="drill">Latih flashcard</a></div>
    ${T.items.map((it, ii) => { const id = `s${ti}.${ii}`, c = card(id); return `<div class="vitem"><div class="spread"><span class="p">${esc(it.phrase)}</span><span class="pill ${c.box >= 3 ? "g" : c.seen ? "w" : ""}">${c.box >= 3 ? "dikuasai" : c.seen ? "belajar" : "baru"}</span></div><div class="small">${esc(it.meaning)}</div><div class="ex">“${esc(it.example)}”</div><textarea rows="2" data-own="${id}" placeholder="Tulis contoh kalimatmu sendiri...">${esc(S.own[id] || "")}</textarea></div>`; }).join("")}</div>
    <div class="card"><h3>Idea bank</h3><p class="small muted">Ide contoh dari buddy — tulis versimu sendiri. Jangan hafalkan jawaban, gunakan untuk memanggil ide saat tes.</p>
    ${T.ideas.map((idea, k) => `<div class="vitem"><div class="small"><b>${k + 1}.</b> ${esc(idea)}</div><textarea rows="2" data-idea="${ti}.${k}" placeholder="Ide kamu sendiri...">${esc(S.ideas[`${ti}.${k}`] || "")}</textarea></div>`).join("")}
    <h3 style="margin-top:16px">Soal Part 1 topik ini</h3><ul class="dots small">${(C.speaking.p1[T.name] || []).map(q => `<li>${q}</li>`).join("")}</ul></div>
  </div>`;
  $$("[data-t]", el).forEach(b => b.onclick = () => { sub.spTopic = +b.dataset.t; spBank(el); });
  $$("[data-own]", el).forEach(t => t.oninput = () => { S.own[t.dataset.own] = t.value; save(); });
  $$("[data-idea]", el).forEach(t => t.oninput = () => { S.ideas[t.dataset.idea] = t.value; save(); });
  $("#drill").onclick = () => { sub.vocabSrc = "Speaking"; sub.vocabGroup = T.name; };
}
function spHistory(el) {
  if (!S.speak.length) { el.innerHTML = `<div class="empty">Belum ada sesi. Coba <a href="#/speaking/practice">mock practice</a>.</div>`; return; }
  el.innerHTML = `<div class="card"><table><tr><th>Tanggal</th><th>Part</th><th>Soal</th><th class="num">Kata</th><th class="num">WPM</th><th class="num">Linker</th><th class="num">Vocab bank</th><th>Self-score</th></tr>${[...S.speak].reverse().map(r => `<tr><td class="small">${r.date}</td><td>${r.part}</td><td class="small">${esc(r.q)}</td><td class="num">${r.words}</td><td class="num">${r.wpm || "–"}</td><td class="num">${r.link}</td><td class="num">${r.bank}</td><td>${r.self ? bandPill(r.self) : "–"}</td></tr>`).join("")}</table></div>`;
}
function spPractice(el) {
  const P = C.speaking;
  el.innerHTML = `<div class="grid g3">
   <div class="card"><h3>Part 1</h3><p class="small muted">4 soal acak dari 1 topik · 30 detik/soal · pakai ARE</p><select id="p1t" style="max-width:220px"><optgroup label="Topik vocab bank">${B.speaking.map(t => `<option>${t.name}</option>`).join("")}</optgroup><optgroup label="Bank soal (${Object.keys(SB.p1).length} topik)">${Object.keys(SB.p1).sort().map(t => `<option>${esc(t)}</option>`).join("")}</optgroup></select> <button class="btn sm" data-go="1">Mulai</button></div>
   <div class="card"><h3>Part 2</h3><p class="small muted">${P.p2.length + SB.p2.length} cue card · 1 menit persiapan + 2 menit bicara</p><button class="btn sm" data-go="2">Ambil cue card</button></div>
   <div class="card"><h3>Part 3</h3><p class="small muted">4 soal diskusi · 60 detik/soal · AREA / Two-sided</p><button class="btn sm" data-go="3">Mulai</button></div>
  </div>
  <p class="small muted" style="margin-top:10px">${SR ? "🎙 Transkrip otomatis aktif (Chrome/Edge). Rekaman audio bisa diputar ulang untuk cek pronunciation." : "Browser ini tidak mendukung transkrip otomatis — pakai Chrome/Edge, atau ketik poin jawabanmu setelah bicara."} Soal dibacakan dengan suara.</p>
  <div id="stage"></div>`;
  $$("[data-go]", el).forEach(b => b.onclick = () => {
    const part = +b.dataset.go;
    let qs;
    if (part === 1) { const name = $("#p1t").value; qs = shuffle(P.p1[name] || SB.p1[name] || []).slice(0, 4).map(q => ({ q, secs: 30, hint: "ARE: Answer → Reason → Explanation/Example (2–3 kalimat)" })); }
    else if (part === 2) { const c = pick([...P.p2, ...SB.p2]); qs = [{ q: c.card, points: c.points, secs: 120, prep: 60, topic: c.topic, hint: "Storytelling. Ikuti 4 poin. Target nonstop 2 menit." }]; }
    else qs = shuffle([...P.p3, ...Object.entries(SB.p3).flatMap(([tp, l]) => l.map(q => ({ q, m: /differ|compar|chang|past|advantage|better|than| or /i.test(q) ? "TWO" : "AREA", type: tp })))]).slice(0, 4).map(x => ({ q: x.q, secs: 60, hint: x.m === "AREA" ? `${x.type} → AREA: Answer, Reason (Why/How/Result), Example` : `${x.type} → TWO-SIDED: Answer, Group A, Group B, Conclusion` }));
    runSpeaking($("#stage"), part, qs, 0);
  });
}
function runSpeaking(stage, part, qs, i) {
  const Q = qs[i];
  const P2prep = part === 2 && Q.prep;
  stage.innerHTML = `<div class="card" style="margin-top:14px">
    <div class="spread"><span class="pill a">Part ${part} · soal ${i + 1}/${qs.length}</span><span class="small muted">${esc(Q.hint)}</span></div>
    ${part === 2 ? `<div class="cue" style="margin-top:12px"><h3>${esc(Q.q)}</h3><div class="small muted">You should say:</div><ul class="dots">${Q.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>` : `<h2 style="margin-top:12px">${esc(Q.q)}</h2>`}
    <div class="spread" style="margin-top:14px"><div><div class="small muted" id="phase">${P2prep ? "Persiapan" : "Siap?"}</div><div class="timer" id="clock">00:00</div></div>
    <div class="row"><button class="btn ghost sm" id="rep">🔊 Dengar soal</button>${P2prep ? `<button class="btn" id="prep">Mulai persiapan 1 menit</button>` : ""}<button class="btn ${P2prep ? "ghost" : ""}" id="spk">● Mulai bicara</button><button class="btn bad" id="stop" disabled>■ Selesai</button></div></div>
    ${part === 2 ? `<textarea id="notes" rows="3" placeholder="Catatan keyword (bukan kalimat lengkap)..." style="margin-top:10px"></textarea>${B.speaking.find(t => t.name === Q.topic) ? `<div class="small muted" style="margin-top:6px">Ide dari vocab bank topik ${esc(Q.topic)}: ${B.speaking.find(t => t.name === Q.topic).items.slice(0, 6).map(x => `<span class="pill">${esc(x.phrase)}</span>`).join(" ")}</div>` : ""}` : ""}
    <div id="live" class="transcript small muted" style="margin-top:12px"></div><div id="result"></div></div>`;
  say(Q.q);
  const clock = $("#clock"), rec = Recorder(); let started = 0; activeRec = rec;
  $("#rep").onclick = () => say(Q.q);
  if (P2prep) $("#prep").onclick = () => { $("#phase").textContent = "Persiapan — tulis keyword"; startTimer(clock, Q.prep, { onEnd: () => { beep(); $("#spk").click(); } }); };
  $("#spk").onclick = async () => {
    stopTimer(); try { speechSynthesis.cancel(); } catch (e) {}
    $("#spk").disabled = true; P2prep && ($("#prep").disabled = true); $("#stop").disabled = false;
    $("#phase").textContent = "Bicara..."; started = Date.now();
    await rec.start(txt => { $("#live").textContent = txt; });
    startTimer(clock, Q.secs, { onEnd: () => { beep(); $("#stop").click(); } });
  };
  $("#stop").onclick = async () => {
    stopTimer(); $("#stop").disabled = true; $("#phase").textContent = "Selesai";
    const { text, url } = await rec.stop(); activeRec = null;
    const secs = Math.max(1, (Date.now() - started) / 1000);
    showSpeakResult(stage, part, qs, i, Q, text, url, secs);
  };
}
function showSpeakResult(stage, part, qs, i, Q, text, url, secs) {
  const box = $("#result");
  const draw = (t) => {
    const a = analyse(t, { fillers: true }); const wpm = Math.round(a.words / (secs / 60));
    box.innerHTML = `<h3 style="margin-top:16px">Hasil</h3>
    ${url ? `<audio controls src="${url}" style="width:100%"></audio>` : ""}
    <div class="grid g4" style="margin:10px 0">
      <div class="card flat stat"><b>${a.words}</b><span>kata · ${Math.round(secs)} dtk</span></div>
      <div class="card flat stat"><b>${t ? wpm : "–"}</b><span>WPM (natural: 110–160)</span></div>
      <div class="card flat stat"><b>${[...a.link.values()].reduce((x, y) => x + y, 0)}</b><span>linking words</span></div>
      <div class="card flat stat"><b>${a.bank.size}</b><span>frasa vocab bank</span></div>
    </div>
    <textarea id="tx" rows="4" placeholder="Transkrip (bisa diedit / diketik manual)...">${esc(t)}</textarea>
    <div class="transcript card flat" style="margin-top:8px">${t ? highlight(t, a) : '<span class="muted">Tidak ada transkrip.</span>'}</div>
    <div class="legend" style="margin-top:6px"><span><i style="background:var(--good-soft)"></i>vocab bank</span><span><i style="background:var(--accent-soft)"></i>linking word</span><span><i style="background:var(--bad-soft)"></i>filler</span></div>
    <ul class="dots small" style="margin-top:10px">${speakTips(part, a, wpm, secs).map(x => `<li>${x}</li>`).join("")}</ul>
    <div class="spread" style="margin-top:12px"><div class="row small">Self-score: <select id="self"><option value="">–</option>${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map(b => `<option>${b}</option>`).join("")}</select>
    <button class="btn ghost sm" id="ai">Salin prompt feedback AI</button></div>
    <div class="row"><button class="btn ghost sm" id="again">Ulangi soal</button>${i + 1 < qs.length ? `<button class="btn" id="next">Soal berikutnya →</button>` : `<button class="btn good" id="next">Selesai</button>`}</div></div>`;
    $("#tx").onchange = e => draw(e.target.value);
    $("#ai").onclick = () => copy(aiSpeakPrompt(part, Q, $("#tx").value));
    const log = () => { S.speak.push({ date: today(), part, q: Q.q, words: a.words, wpm: t ? wpm : 0, link: [...a.link.values()].reduce((x, y) => x + y, 0), bank: a.bank.size, self: +$("#self").value || null }); save(); };
    $("#again").onclick = () => runSpeaking(stage, part, qs, i);
    $("#next").onclick = () => { log(); if (i + 1 < qs.length) runSpeaking(stage, part, qs, i + 1); else { stage.innerHTML = `<div class="card" style="margin-top:14px"><h3>Sesi tersimpan ✓</h3><p class="muted">Lihat tab Riwayat. Dengarkan rekamanmu: cek pengucapan, jeda, dan apakah idemu berkembang.</p></div>`; toast("Sesi speaking tersimpan"); } };
  };
  draw(text);
}
function speakTips(part, a, wpm, secs) {
  const t = [];
  if (part === 1 && a.words < 25) t.push("Jawaban terlalu pendek untuk Part 1 — tambahkan Reason + Example (ARE).");
  if (part === 1 && a.words > 90) t.push("Part 1 cukup 2–3 kalimat; simpan elaborasi panjang untuk Part 3.");
  if (part === 2 && secs < 100) t.push("Part 2 harus nonstop ~2 menit. Latih storytelling: tambahkan detail perasaan, waktu, orang.");
  if (part === 3 && a.words < 50) t.push("Part 3: kembangkan SATU ide lebih dalam (Why → How → Result → Example).");
  if (a.words && wpm < 100) t.push("Tempo masih lambat — target band 8 bicara lancar dengan jarang ragu. Shadowing membantu.");
  if (a.link.size < 2) t.push("Tambah linking words (However, As a result, For instance...) untuk coherence.");
  if (a.bank.size === 0) t.push("Belum ada collocation dari vocab bank — coba sisipkan 1–2 frasa topik ini.");
  const f = [...a.fill.values()].reduce((x, y) => x + y, 0); if (f > 3) t.push(`${f} filler terdeteksi — ganti dengan frasa “buying time” (That's an interesting question...).`);
  if (a.complex < 2 && a.words > 30) t.push("Tunjukkan grammar range: pakai relative clause (which/who), conditional (if), atau present perfect.");
  if (!t.length) t.push("Bagus! Panjang, tempo, dan linking sudah baik. Fokus berikutnya: akurasi grammar & pengucapan (dengar rekaman).");
  return t;
}
const aiSpeakPrompt = (part, Q, t) => `Act as a certified IELTS Speaking examiner. Assess my answer to this IELTS Speaking Part ${part} question.\n\nQuestion: ${Q.q}${Q.points ? "\nCue card points: " + Q.points.join("; ") : ""}\n\nMy answer (speech-to-text transcript, so ignore punctuation):\n"""${t}"""\n\nGive: (1) an estimated band for Fluency & Coherence, Lexical Resource, and Grammatical Range & Accuracy (pronunciation can't be judged from text), (2) specific errors with corrections, (3) 3 band-8 collocations or idioms I could have used naturally, and (4) an improved band-8 version of my answer that keeps my own ideas. My target is band 8.0.`;
async function copy(t) { try { await navigator.clipboard.writeText(t); toast("Prompt disalin — tempel ke ChatGPT / Claude"); } catch (e) { prompt("Salin prompt ini:", t); } }

/* ===== WRITING ===== */
views.writing = (s) => {
  const t = s || sub.writing || "task1"; sub.writing = t;
  app.innerHTML = `<h1>Writing</h1><p class="sub">Dinilai: ${C.writing.criteria.join(" · ")}. Task 2 bernilai 2× Task 1.</p>
  ${tabs([["task1", "Task 1 guide"], ["task2", "Task 2 guide"], ["practice1", "Latihan Task 1"], ["practice2", "Latihan Task 2"], ["history", "Essay saya"]], t)}<div id="wr"></div>`;
  bindTabs(app, k => { location.hash = "#/writing/" + k; });
  const el = $("#wr");
  if (t === "task1") wrGuide1(el); else if (t === "task2") wrGuide2(el); else if (t === "practice1") wrPractice(el, 1); else if (t === "practice2") wrPractice(el, 2); else wrHistory(el);
};
function wrGuide1(el) {
  const W = C.writing.task1;
  const sel = sub.t1type || "Line";
  const vocab = B.writing.map((w, i) => ({ ...w, i })).filter(w => w.task === "Task 1" && (sel === "Map" ? (w.sub === "Maps" || /Map/.test(w.types)) : sel === "Process" ? (w.group.startsWith("Visual") && w.sub !== "Maps") : w.types.includes(sel)));
  const ty = W.types.find(x => x.key === sel);
  el.innerHTML = `<div class="grid g2"><div class="card"><p class="small muted">${W.meta}</p><ul class="dots">${W.general.map(g => `<li>${g}</li>`).join("")}</ul></div>
  <div class="card"><h3>Struktur 4 paragraf</h3><div class="step"><b>Intro</b><span>Paraphrase soal (ganti kata & struktur)</span></div><div class="step"><b>Overview</b><span>2 tren / fitur utama, tanpa angka detail — <i>wajib untuk band 7+</i></span></div><div class="step"><b>Body 1</b><span>Kelompok data pertama + perbandingan</span></div><div class="step"><b>Body 2</b><span>Kelompok data kedua + perbandingan</span></div></div></div>
  <div class="row" style="margin:20px 0 10px">${W.types.map(x => `<button class="btn sm ${x.key === sel ? "" : "ghost"}" data-k="${x.key}">${x.name}</button>`).join("")}</div>
  <div class="grid g2" style="align-items:start"><div class="card"><h3>${ty.name}</h3><p class="small muted">Contoh soal</p><p>${ty.q}</p>
   <div class="step"><b>Overview</b><span>${ty.overview}</span></div><div class="step"><b>Body 1</b><span>${ty.b1}</span></div>${ty.b2 ? `<div class="step"><b>Body 2</b><span>${ty.b2}</span></div>` : ""}
   <a class="btn sm" style="margin-top:12px" href="#/writing/practice1" id="p1">Latihan ${ty.name} →</a></div>
  <div class="card"><div class="spread"><h3>Vocabulary untuk ${ty.name}</h3><span class="pill">${vocab.length}</span></div>${groupTable(vocab)}</div></div>`;
  $$("[data-k]", el).forEach(b => b.onclick = () => { sub.t1type = b.dataset.k; wrGuide1(el); });
  $("#p1").onclick = () => { sub.t1prompt = sel; };
}
function groupTable(list) {
  const g = {}; list.forEach(w => (g[w.sub] = g[w.sub] || []).push(w));
  return Object.entries(g).map(([k, v]) => `<details ${Object.keys(g).length < 4 ? "open" : ""}><summary>${k} <span class="pill">${v.length}</span></summary><table>${v.map(w => `<tr><td><b>${esc(w.en)}</b></td><td class="small muted">${esc(w.id)}</td></tr>`).join("")}</table></details>`).join("");
}
function wrGuide2(el) {
  const W = C.writing.task2;
  const topics = [...new Set(B.writing.filter(w => w.task === "Task 2").map(w => w.sub))];
  el.innerHTML = `<div class="grid g2"><div class="card"><p class="small muted">${W.meta}</p><ul class="dots">${W.general.map(g => `<li>${g}</li>`).join("")}</ul></div>
  <div class="card"><h3>PEEL — Point, Explanation, Example, Link</h3><div class="step"><b>Point</b><span>${W.peel.point}</span></div>${W.peel.explanation.map(([a, b]) => `<div class="step"><b>${a}</b><span>${b}</span></div>`).join("")}<div class="step"><b>Example</b><span>${W.peel.example}</span></div><div class="step"><b>Link</b><span>${W.peel.link}</span></div></div></div>
  <h2>6 tipe soal & struktur</h2>
  <div class="grid g3">${W.types.map(t => `<div class="card flat"><h3>${t.name}</h3><div class="step"><b>Intro</b><span class="small">${t.intro}</span></div><div class="step"><b>Body 1</b><span class="small">${t.b1}</span></div><div class="step"><b>Body 2</b><span class="small">${t.b2}</span></div><div class="step"><b>Conclusion</b><span class="small">Ringkas & tegaskan stance</span></div></div>`).join("")}</div>
  <h2>Struktur grammar untuk band 8</h2>
  <div class="card">${W.grammar.map(([a, b]) => `<div class="step"><b>${a}</b><span>${b}</span></div>`).join("")}</div>
  <h2>Vocabulary Task 2</h2>
  <div class="row" style="margin-bottom:10px">${topics.map(t => `<button class="btn sm ${t === (sub.t2topic || topics[0]) ? "" : "ghost"}" data-tp="${esc(t)}">${esc(t.length > 30 ? "Collocations & verb patterns" : t)}</button>`).join("")}</div>
  <div class="card" id="t2v"></div>`;
  const draw = () => { const tp = sub.t2topic || topics[0]; $("#t2v").innerHTML = `<table>${B.writing.filter(w => w.task === "Task 2" && w.sub === tp).map(w => `<tr><td><b>${esc(w.en)}</b></td><td class="small muted">${esc(w.id)}</td></tr>`).join("")}</table>`; $$("[data-tp]", el).forEach(b => b.classList.toggle("ghost", b.dataset.tp !== tp)); };
  $$("[data-tp]", el).forEach(b => b.onclick = () => { sub.t2topic = b.dataset.tp; draw(); });
  draw();
}
function wrPractice(el, task) {
  const W = task === 1 ? C.writing.task1 : C.writing.task2;
  const bankP = task === 1 ? (window.TASK1_BANK || []).map(b => ({ type: b.type, text: b.prompt, img: b.img, bank: b }))
    : (window.TASK2_INDEX || []).map(x => ({ type: x.type, text: x.q, topic: x.topic, t2: x }));
  const allP = bankP.length ? bankP : (task === 1 ? C.writing.prompts1 : C.writing.prompts2);
  const ptypes = [...new Set(allP.map(p => p.type))].sort();
  const pf = sub["pf" + task] || "";
  const prompts = allP.filter(p => !pf || p.type === pf || p.topic === pf);
  const draftKey = "draft" + task;
  let pr = (task === 1 && sub.t1prompt ? pick(allP.filter(p => p.type.includes(sub.t1prompt))) : null) || sub["pr" + task] || pick(prompts);
  sub["pr" + task] = pr; sub.t1prompt = null;
  const minWords = task === 1 ? 150 : 250, total = W.timing.reduce((a, [, m]) => a + m, 0);
  const draft = S[draftKey] && S[draftKey].prompt === pr.text ? S[draftKey].text : "";
  el.innerHTML = `<div class="grid wgrid">
  <div><div class="card"><div class="spread"><span class="pill a">Task ${task} · ${pr.type}</span><div class="row"><select id="pf"><option value="">Semua tipe (${allP.length})</option>${ptypes.map(t => `<option ${t === pf ? "selected" : ""}>${esc(t)}</option>`).join("")}${task === 2 ? `<optgroup label="Topik">${[...new Set(allP.map(p => p.topic).filter(Boolean))].sort().map(t => `<option ${t === pf ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>` : ""}</select><button class="btn ghost sm" id="newp">🎲 Soal lain</button><button class="btn ghost sm" id="custom">Soal sendiri</button></div></div>
    <p id="ptext" style="margin:10px 0 0">${esc(pr.text)}</p>${pr.img ? `<a href="${pr.img}" target="_blank"><img src="${pr.img}" class="t1img" alt="Grafik soal"></a>` : task === 1 ? `<p class="small muted">Soal tanpa gambar — bayangkan datanya sendiri.</p>` : ""}${pr.topic ? `<span class="pill">${esc(pr.topic)}</span>` : ""}</div>
    <div class="card" style="margin-top:12px"><textarea id="essay" rows="18" placeholder="Mulai menulis... (paragraf dipisah baris kosong)">${esc(draft)}</textarea>
    <div class="spread small" style="margin-top:6px"><span id="wc">0 kata</span><span class="muted">Draf tersimpan otomatis</span></div></div>
    <div class="card" style="margin-top:12px" id="feedback"><h3>Analisis</h3><p class="muted small">Klik “Analisis” saat selesai.</p></div>
    <div id="modelbox"></div>
  </div>
  <div class="grid wside">
    <div class="card"><div class="small muted">Timer ${total} menit</div><div class="timer" id="clock">${String(total).padStart(2, "0")}:00</div>
      <div class="phase">${W.timing.map(([n, m]) => `<div data-ph="${n}">${n} ${m}'</div>`).join("")}</div>
      <div class="row"><button class="btn sm" id="tstart">Mulai</button><button class="btn ghost sm" id="tstop">Stop</button></div></div>
    <div class="card"><button class="btn good" style="width:100%" id="check">Analisis essay</button><button class="btn ghost sm" style="width:100%;margin-top:8px" id="ai">Salin prompt feedback AI</button><button class="btn ghost sm" style="width:100%;margin-top:8px" id="model">Lihat model answer</button><button class="btn ghost sm" style="width:100%;margin-top:8px" id="savee">Simpan ke “Essay saya”</button></div>
    <div class="card"><h3>Planner</h3>${task === 1 ? `<div class="small"><b>Intro:</b> paraphrase<br><b>Overview:</b> 2 fitur utama<br><b>Body 1 / 2:</b> kelompokkan tren serupa</div>` : `<div class="small"><b>Intro:</b> paraphrase + stance<br><b>Body 1:</b> PEEL<br><b>Body 2:</b> PEEL<br><b>Conclusion:</b> ringkas</div>`}
    <textarea id="plan" rows="5" style="margin-top:8px" placeholder="Ide / outline...">${esc((S[draftKey] || {}).plan || "")}</textarea></div>
  </div></div>`;
  const ta = $("#essay");
  const persist = () => { S[draftKey] = { prompt: pr.text, text: ta.value, plan: $("#plan").value }; save(); };
  const wc = () => { const n = (ta.value.match(/[A-Za-z’'-]+/g) || []).length; $("#wc").innerHTML = `<b>${n}</b> / ${minWords} kata ${n >= minWords ? "✓" : ""}`; };
  ta.oninput = () => { wc(); persist(); }; $("#plan").oninput = persist; wc();
  $("#newp").onclick = () => { sub["pr" + task] = pick(prompts.filter(p => p !== pr)) || pr; wrPractice(el, task); };
  $("#pf").onchange = e => { sub["pf" + task] = e.target.value; sub["pr" + task] = null; wrPractice(el, task); };
  $("#model").onclick = () => showModel($("#modelbox"), pr, task);
  $("#custom").onclick = () => { const t = prompt("Tempel soal kamu:"); if (t) { sub["pr" + task] = { type: "Custom", text: t }; wrPractice(el, task); } };
  $("#tstart").onclick = () => {
    const bounds = []; let acc = 0; W.timing.forEach(([n, m]) => { acc += m * 60; bounds.push([n, acc]); });
    startTimer($("#clock"), total * 60, { onTick: (l, el2) => { const cur = bounds.find(([, b]) => el2 < b) || bounds.at(-1); $$("[data-ph]").forEach(d => d.classList.toggle("on", d.dataset.ph === cur[0])); }, onEnd: () => { beep(); toast("Waktu habis!"); } });
  };
  $("#tstop").onclick = stopTimer;
  $("#check").onclick = () => essayFeedback($("#feedback"), ta.value, task, minWords);
  $("#ai").onclick = () => copy(`Act as a certified IELTS Writing examiner. Assess my IELTS Academic Writing Task ${task} response strictly using the official band descriptors.\n\nTask: ${pr.text}\n\nMy response:\n"""${ta.value}"""\n\nGive: (1) a band for each criterion (${task === 1 ? "Task Achievement" : "Task Response"}, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy) and overall, with reasons; (2) every grammar/vocabulary error with corrections; (3) what exactly I need to change to reach band 8.0; (4) a band-8 model answer on the same task.`);
  $("#savee").onclick = () => { if (!ta.value.trim()) return toast("Essay masih kosong"); const a = analyse(ta.value); S.essays.push({ date: today(), task, prompt: pr.text, text: ta.value, words: a.words, self: null }); S[draftKey] = null; save(); toast("Essay tersimpan"); location.hash = "#/writing/history"; };
}
async function showModel(box, pr, task) {
  const ess = [];
  if (pr.bank) { ess.push({ band: pr.bank.model.band, text: pr.bank.model.text, eval: pr.bank.model.eval, label: "Model answer" }); if (pr.bank.compare) ess.push({ ...pr.bank.compare, label: "Pembanding (band lebih rendah)" }); }
  else if (pr.t2) { const ch = await loadChunk(pr.t2.c); const it = ch.find(x => x.q === pr.text); (it ? it.essays : []).forEach((e, i) => ess.push({ ...e, label: i ? "Pembanding (band lebih rendah)" : "Essay band tertinggi untuk soal ini" })); }
  if (!ess.length) { box.innerHTML = `<div class="card" style="margin-top:12px"><p class="muted">Soal ini tidak punya model answer di bank.</p></div>`; return; }
  box.innerHTML = ess.map(e => `<div class="card" style="margin-top:12px"><div class="spread"><h3>${e.label}</h3><div class="row">${bandPill(e.band)}${e.TR != null ? ["TR", "CC", "LR", "GRA"].map(k => `<span class="pill">${k} ${fmt(e[k])}</span>`).join("") : ""}</div></div>
    <div class="transcript">${highlight(e.text, analyse(e.text))}</div>
    ${e.eval ? `<details style="margin-top:8px"><summary>Evaluasi</summary><div class="small transcript">${esc(e.eval)}</div></details>` : ""}
    ${e.advice && e.advice.length ? `<details style="margin-top:8px"><summary>Saran perbaikan</summary><ul class="dots small">${e.advice.map(a => `<li>${esc(a)}</li>`).join("")}</ul>${e.good && e.good.length ? `<p class="small"><b>Kelebihan:</b></p><ul class="dots small">${e.good.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}</details>` : ""}</div>`).join("") +
    `<p class="small muted">Band & evaluasi berasal dari dataset open source (sebagian dinilai oleh AI, bukan examiner resmi) — gunakan sebagai referensi struktur & vocabulary.</p>`;
  box.scrollIntoView({ behavior: "smooth" });
}
function essayFeedback(box, text, task, min) {
  const a = analyse(text);
  const lower = text.toLowerCase();
  const checks = [];
  checks.push([a.words >= min, `Panjang: ${a.words} kata (min ${min}${a.words < min ? " — kena penalti Task Achievement" : ""}).`]);
  checks.push([task === 1 ? a.paragraphs >= 3 && a.paragraphs <= 5 : a.paragraphs >= 4 && a.paragraphs <= 5, `${a.paragraphs} paragraf (ideal ${task === 1 ? "4: intro, overview, 2 body" : "4–5: intro, 2–3 body, conclusion"}).`]);
  if (task === 1) checks.push([/\b(overall|in general|it is clear that|it is evident that)\b/i.test(text), "Ada overview (Overall, ...) — syarat utama band 7+."]);
  if (task === 1) checks.push([!/\b(i think|in my opinion|i believe)\b/i.test(text), "Tidak ada opini pribadi (Task 1 harus objektif)."]);
  if (task === 2) checks.push([/\b(i (strongly |firmly |partially )?(agree|disagree|believe)|in my (view|opinion)|this essay (argues|will argue))\b/i.test(text), "Stance/posisi dinyatakan jelas."]);
  if (task === 2) checks.push([/\b(in conclusion|to conclude|to sum up|overall)\b/i.test(text), "Ada conclusion yang jelas."]);
  if (task === 2) checks.push([/\b(for example|for instance|such as|to illustrate)\b/i.test(text), "Ada contoh konkret (Example dari PEEL)."]);
  checks.push([a.link.size >= 5, `${a.link.size} jenis linking word berbeda (target ≥5, tapi jangan mekanis).`]);
  checks.push([a.bank.size >= (task === 1 ? 4 : 5), `${a.bank.size} frasa dari vocab bank terpakai.`]);
  checks.push([a.complex >= 4, `${a.complex} penanda kalimat kompleks (which/although/whereas/if/given that...).`]);
  checks.push([a.avgLen >= 14 && a.avgLen <= 28, `Rata-rata ${a.avgLen} kata per kalimat.`]);
  checks.push([!/\b(don't|can't|won't|isn't|aren't|doesn't|didn't|it's|i'm|they're)\b/i.test(lower), "Tidak memakai kontraksi (gaya akademik)."]);
  checks.push([a.repeats.length === 0, a.repeats.length ? `Kata berulang: ${a.repeats.map(([w, n]) => `<b>${w}</b>×${n}`).join(", ")} — cari sinonim/paraphrase.` : "Tidak ada pengulangan kata berlebihan."]);
  const ok = checks.filter(c => c[0]).length;
  box.innerHTML = `<div class="spread"><h3>Analisis otomatis</h3><span class="pill ${ok / checks.length > .8 ? "g" : ok / checks.length > .5 ? "w" : "b"}">${ok}/${checks.length} cek lolos</span></div>
  <ul class="clean">${checks.map(([p, m]) => `<li class="check" style="cursor:default"><span>${p ? "✅" : "⚠️"}</span><span>${m}</span></li>`).join("")}</ul>
  <h3 style="margin-top:12px">Essay dengan highlight</h3><div class="transcript card flat">${highlight(text, a)}</div>
  <div class="legend" style="margin-top:6px"><span><i style="background:var(--good-soft)"></i>vocab bank</span><span><i style="background:var(--accent-soft)"></i>linking word</span></div>
  <p class="small muted">Analisis ini heuristik (struktur, panjang, vocabulary) — bukan penilaian examiner. Untuk koreksi grammar & band per kriteria, pakai “Salin prompt feedback AI” atau tutor.</p>`;
}
function wrHistory(el) {
  if (!S.essays.length) { el.innerHTML = `<div class="empty">Belum ada essay tersimpan.</div>`; return; }
  el.innerHTML = [...S.essays].map((e, i) => ({ e, i })).reverse().map(({ e, i }) => `<details class="card"><summary>${e.date} · Task ${e.task} · ${e.words} kata ${e.self ? "· " + fmt(e.self) : ""}</summary><p class="small muted">${esc(e.prompt)}</p><div class="transcript">${esc(e.text)}</div>
  <div class="row" style="margin-top:10px"><span class="small">Band (dari tutor/AI/self):</span><select data-band="${i}"><option value="">–</option>${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map(b => `<option ${e.self == b ? "selected" : ""}>${b}</option>`).join("")}</select><button class="btn ghost sm" data-del="${i}">Hapus</button></div></details>`).join("");
  $$("[data-band]", el).forEach(s => s.onchange = () => { S.essays[+s.dataset.band].self = +s.value || null; save(); toast("Tersimpan"); });
  $$("[data-del]", el).forEach(b => b.onclick = () => { if (confirm("Hapus essay ini?")) { S.essays.splice(+b.dataset.del, 1); save(); wrHistory(el); } });
}

/* ===== VOCAB ===== */
views.vocab = (s) => {
  const t = s || sub.vocab || "review"; sub.vocab = t;
  const srcs = ["Semua", "Speaking", "Writing Task 1", "Writing Task 2"];
  const src = sub.vocabSrc || "Semua";
  const groups = [...new Set(VOCAB.filter(v => src === "Semua" || v.src === src).map(v => v.group))];
  const grp = groups.includes(sub.vocabGroup) ? sub.vocabGroup : "Semua";
  const pool = VOCAB.filter(v => (src === "Semua" || v.src === src) && (grp === "Semua" || v.group === grp));
  app.innerHTML = `<h1>Vocabulary & Collocation</h1><p class="sub">${VOCAB.length} ekspresi dari vocab bank · spaced repetition (Leitner): yang sering lupa muncul lebih sering.</p>
  ${tabs([["review", "Flashcard"], ["quiz", "Quiz"], ["browse", "Cari & jelajahi"]], t)}
  <div class="row" style="margin-bottom:14px"><select id="src">${srcs.map(x => `<option ${x === src ? "selected" : ""}>${x}</option>`).join("")}</select>
  <select id="grp"><option>Semua</option>${groups.map(g => `<option ${g === grp ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
  <span class="small muted">${pool.length} item · ${pool.filter(v => card(v.id).box >= 3).length} dikuasai</span></div><div id="vv"></div>`;
  bindTabs(app, k => { location.hash = "#/vocab/" + k; });
  $("#src").onchange = e => { sub.vocabSrc = e.target.value; sub.vocabGroup = "Semua"; go(); };
  $("#grp").onchange = e => { sub.vocabGroup = e.target.value; go(); };
  const el = $("#vv");
  if (t === "review") vReview(el, pool); else if (t === "quiz") vQuiz(el, pool); else vBrowse(el, pool);
};
function vReview(el, pool) {
  const now = Date.now();
  const due = pool.filter(v => card(v.id).due <= now).sort((a, b) => card(a.id).box - card(b.id).box || card(a.id).due - card(b.id).due);
  if (!due.length) { const next = Math.min(...pool.map(v => card(v.id).due)); el.innerHTML = `<div class="card empty">🎉 Semua kartu di set ini sudah direview.<br>Berikutnya: ${new Date(next).toLocaleString("id-ID")}. Coba set lain atau mode Quiz.</div>`; return; }
  const v = due[0], c = card(v.id); let flipped = false;
  const fresh = due.filter(x => !card(x.id).seen).length;
  el.innerHTML = `<div class="spread small muted" style="margin-bottom:8px"><span>${due.length} perlu review (${fresh} baru)</span><span>Kotak ${c.box}/5 · <span class="kbd">Space</span> balik · <span class="kbd">1</span><span class="kbd">2</span><span class="kbd">3</span> nilai</span></div>
  <div class="card flash" id="fc"><span class="pill">${esc(v.src)} · ${esc(v.group)}</span><div class="front" style="margin-top:12px">${esc(v.en)}</div><div class="back" id="bk" hidden><div class="mean">${esc(v.idn)}</div>${v.ex ? `<div class="small" style="font-style:italic">“${esc(v.ex)}”</div>` : ""}${v.types ? `<div style="margin-top:6px"><span class="pill">${esc(v.types)}</span></div>` : ""}${S.own[v.id] ? `<div class="small" style="margin-top:8px">Kalimatmu: ${esc(S.own[v.id])}</div>` : ""}</div><div class="small muted" id="hint" style="margin-top:16px">Ingat artinya & buat kalimat di kepala, lalu klik untuk membalik</div></div>
  <div class="row" style="justify-content:center;margin-top:12px" id="gr" hidden><button class="btn bad" data-g="0">1 · Lupa</button><button class="btn warn" data-g="1">2 · Ragu</button><button class="btn good" data-g="2">3 · Ingat</button><button class="btn ghost" id="spk">🔊</button></div>`;
  const flip = () => { flipped = true; $("#bk").hidden = false; $("#gr").hidden = false; $("#hint").hidden = true; };
  $("#fc").onclick = flip;
  const doGrade = g => { grade(v.id, g); vReview(el, pool); };
  $$("[data-g]", el).forEach(b => b.onclick = () => doGrade(+b.dataset.g));
  $("#spk").onclick = () => say(v.en);
  document.onkeydown = e => { if (route !== "vocab" || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return; if (e.code === "Space") { e.preventDefault(); flip(); } else if (flipped && ["1", "2", "3"].includes(e.key)) doGrade(+e.key - 1); };
}
function vQuiz(el, pool) {
  if (pool.length < 4) { el.innerHTML = `<div class="empty">Set terlalu kecil untuk quiz.</div>`; return; }
  const st = sub.quiz && sub.quiz.poolSig === pool.length + (sub.vocabGroup || "") ? sub.quiz : (sub.quiz = { poolSig: pool.length + (sub.vocabGroup || ""), n: 0, right: 0 });
  el.dataset.answered = "";
  const dir = sub.qdir || "en";
  const v = pick(pool);
  const others = shuffle(pool.filter(x => x.id !== v.id && x.idn !== v.idn)).slice(0, 3);
  const opts = shuffle([v, ...others]);
  el.innerHTML = `<div class="spread" style="margin-bottom:10px"><div class="row"><button class="btn sm ${dir === "en" ? "" : "ghost"}" data-d="en">English → Arti</button><button class="btn sm ${dir === "id" ? "" : "ghost"}" data-d="id">Arti → English</button></div><span class="pill a" id="qscore">Skor ${st.right}/${st.n}</span></div>
  <div class="card"><p class="small muted">${esc(v.group)}</p><h2 style="margin-top:0">${esc(dir === "en" ? v.en : v.idn)}</h2>
  ${opts.map(o => `<button class="opt" data-id="${o.id}">${esc(dir === "en" ? o.idn : o.en)}</button>`).join("")}<div id="qr"></div></div>`;
  $$("[data-d]", el).forEach(b => b.onclick = () => { sub.qdir = b.dataset.d; vQuiz(el, pool); });
  $$(".opt", el).forEach(b => b.onclick = () => {
    if (el.dataset.answered === "1") return; el.dataset.answered = "1";
    const ok = b.dataset.id === v.id; st.n++; if (ok) st.right++; $("#qscore").textContent = `Skor ${st.right}/${st.n}`;
    grade(v.id, ok ? 2 : 0);
    $$(".opt", el).forEach(x => x.classList.add(x.dataset.id === v.id ? "right" : x === b ? "wrong" : "x"));
    $("#qr").innerHTML = `${v.ex ? `<p class="small muted" style="font-style:italic">“${esc(v.ex)}”</p>` : ""}<button class="btn" id="nx">Lanjut →</button>`;
    $("#nx").onclick = () => { el.dataset.answered = ""; vQuiz(el, pool); };
  });
}
function vBrowse(el, pool) {
  el.innerHTML = `<input id="q" placeholder="Cari English atau Bahasa Indonesia..." style="width:100%;margin-bottom:12px" value="${esc(sub.vq || "")}"><div class="card" id="res"></div>`;
  const draw = () => {
    const q = $("#q").value.toLowerCase(); sub.vq = q;
    const list = pool.filter(v => !q || v.en.toLowerCase().includes(q) || v.idn.toLowerCase().includes(q)).slice(0, 300);
    $("#res").innerHTML = list.length ? `<table><tr><th>Expression</th><th>Arti</th><th>Grup</th><th>Status</th></tr>${list.map(v => { const c = card(v.id); return `<tr><td><b>${esc(v.en)}</b>${v.ex ? `<div class="small muted" style="font-style:italic">${esc(v.ex.slice(0, 140))}${v.ex.length > 140 ? "…" : ""}</div>` : ""}</td><td class="small">${esc(v.idn)}</td><td class="small muted">${esc(v.group)}${v.types ? `<br>${esc(v.types)}` : ""}</td><td><span class="pill ${c.box >= 3 ? "g" : c.seen ? "w" : ""}">${c.box >= 3 ? "dikuasai" : c.seen ? `kotak ${c.box}` : "baru"}</span></td></tr>`; }).join("")}</table>` : `<div class="empty">Tidak ditemukan.</div>`;
  };
  $("#q").oninput = draw; draw();
}

/* ---------------- data loaders (work on file:// via <script>) ---------------- */
const CHUNKS = {}, chunkWait = {};
window.__chunk = (name, data) => { CHUNKS[name] = data; (chunkWait[name] || []).forEach(f => f(data)); delete chunkWait[name]; };
function loadChunk(name) {
  if (CHUNKS[name]) return Promise.resolve(CHUNKS[name]);
  return new Promise((res, rej) => {
    const first = !chunkWait[name]; (chunkWait[name] = chunkWait[name] || []).push(res);
    if (!first) return;
    const s = document.createElement("script"); s.src = `data/${name}.js`; s.onerror = () => rej(new Error("Gagal memuat " + name)); document.head.appendChild(s);
  });
}
const LMAN = {};
window.LISTENING_ADD = m => { LMAN[m.id] = m; };
function loadManifest(id) {
  if (LMAN[id]) return Promise.resolve(LMAN[id]);
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = `data/listening/${id}/manifest.js`; s.onload = () => LMAN[id] ? res(LMAN[id]) : rej(new Error("manifest kosong")); s.onerror = () => rej(new Error("Tidak ditemukan: " + id)); document.head.appendChild(s); });
}
const norm = s => String(s ?? "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function isCorrect(user, key) {
  const u = norm(user); if (!u || !String(key || "").trim()) return false;
  const alts = String(key).split(/\s*(?:\/|\bor\b|;|,(?=\s*[A-Za-z]))\s*/i).concat([key]);
  return alts.some(k => { const a = norm(k), b = norm(String(k).replace(/\(.*?\)/g, "")); return u === a || u === b || u === norm(String(k).replace(/[()]/g, "")); });
}
const scaleTo40 = (score, n) => Math.round(score / Math.max(1, n) * 40);
const SB = window.SPEAKING_BANK || { p1: {}, p2: [], p3: {} };

/* ===== READING PRACTICE ===== */
const RTYPES = { true_false_not_given: "T / F / NG", yes_no_not_given: "Y / N / NG", multiple_choice: "Multiple choice", matching_features: "Matching features", matching_sentence_endings: "Sentence endings", summary_completion: "Summary completion", sentence_completion: "Sentence completion" };
function rdPractice(el) {
  const IDX = window.READING_INDEX || [];
  if (!IDX.length) { el.innerHTML = `<div class="card empty">Bank soal reading belum ada. Jalankan:<br><code>tools/.venv/bin/python tools/build_banks.py</code></div>`; return; }
  S.reading = S.reading || {};
  const f = sub.rf || (sub.rf = { type: "", diff: "", q: "", status: "" });
  const list = IDX.filter(t => (!f.type || t.types.includes(f.type)) && (!f.diff || t.diff === f.diff) && (!f.status || (f.status === "done") === !!S.reading[t.id]) && (!f.q || (t.title + " " + t.area).toLowerCase().includes(f.q.toLowerCase())));
  const done = Object.values(S.reading); const avg = done.length ? done.reduce((a, r) => a + r.score / r.n, 0) / done.length : 0;
  el.innerHTML = `<div class="grid g4"><div class="card stat"><b>${IDX.length}</b><span>tes Passage 3 (${IDX.reduce((a, t) => a + t.n, 0).toLocaleString("id-ID")} soal)</span></div><div class="card stat"><b>${done.length}</b><span>tes dikerjakan</span></div><div class="card stat"><b>${done.length ? Math.round(avg * 100) + "%" : "–"}</b><span>rata-rata benar</span></div><div class="card stat"><b>${done.length ? fmt(toBand(Math.round(avg * 40), REA)) : "–"}</b><span>perkiraan band</span></div></div>
  <div class="row" style="margin:16px 0 10px"><select id="ft"><option value="">Semua tipe soal</option>${Object.entries(RTYPES).map(([k, v]) => `<option value="${k}" ${f.type === k ? "selected" : ""}>${v}</option>`).join("")}</select>
  <select id="fd"><option value="">Semua level</option>${["easy", "medium", "hard"].map(d => `<option ${f.diff === d ? "selected" : ""}>${d}</option>`).join("")}</select>
  <select id="fs"><option value="">Semua</option><option value="todo" ${f.status === "todo" ? "selected" : ""}>Belum dikerjakan</option><option value="done" ${f.status === "done" ? "selected" : ""}>Sudah dikerjakan</option></select>
  <input id="fq" placeholder="Cari judul / topik..." value="${esc(f.q)}" style="flex:1;min-width:160px"><button class="btn" id="rand">🎲 Tes acak</button></div>
  <div class="card"><div class="small muted" style="margin-bottom:6px">${list.length} tes · menampilkan ${Math.min(80, list.length)}</div><table><tr><th>Judul</th><th class="hm">Topik</th><th>Level</th><th class="hm">Tipe soal</th><th class="num">Skor</th></tr>
  ${list.slice(0, 80).map(t => { const r = S.reading[t.id]; return `<tr style="cursor:pointer" data-open="${t.id}"><td><b>${esc(t.title)}</b></td><td class="small muted hm">${esc(t.area)}</td><td><span class="pill ${t.diff === "hard" ? "b" : t.diff === "medium" ? "w" : "g"}">${t.diff}</span></td><td class="small hm">${t.types.map(x => RTYPES[x] || x).join(", ")}</td><td class="num">${r ? `${r.score}/${r.n}` : "–"}</td></tr>`; }).join("")}</table></div>
  <p class="small muted">Sumber: dataset sintetis “IELTS-style Reading Passage 3” (MIT) — gaya soal setara Passage 3 (paling sulit). Bukan soal resmi.</p>`;
  const upd = () => { f.type = $("#ft").value; f.diff = $("#fd").value; f.status = $("#fs").value; f.q = $("#fq").value; rdPractice(el); };
  ["#ft", "#fd", "#fs"].forEach(s => $(s).onchange = upd); $("#fq").onchange = upd;
  $("#rand").onclick = () => { const pool = list.filter(t => !S.reading[t.id]); const t = pick(pool.length ? pool : list); if (t) location.hash = "#/reading/test-" + t.id; };
  $$("[data-open]", el).forEach(r => r.onclick = () => location.hash = "#/reading/test-" + r.dataset.open);
}
async function rdTest(el, id) {
  const meta = (window.READING_INDEX || []).find(t => t.id === id);
  if (!meta) { el.innerHTML = `<div class="empty">Tes tidak ditemukan.</div>`; return; }
  el.innerHTML = `<div class="empty">Memuat tes…</div>`;
  const T = (await loadChunk(meta.c)).find(t => t.id === id);
  const ans = {};
  const sel = (n, opts, cls = "") => `<select data-q="${n}" class="${cls}"><option value="">${n}</option>${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
  const groupHtml = g => {
    const labels = (g.options || []).map(o => o.label);
    let h = `<div class="rgroup"><p class="small"><b>${esc(g.instructions)}</b></p>`;
    if (g.options && g.options.length && g.type !== "summary_completion") h += `<div class="card flat small" style="margin-bottom:8px">${g.options.map(o => `<div><b>${o.label}</b> ${esc(o.text)}</div>`).join("")}</div>`;
    if (g.type === "summary_completion") {
      const sum = esc(g.summary_text).replace(/\[(\d+)\]/g, (_, n) => labels.length ? sel(n, labels, "inl") : `<input data-q="${n}" class="inl" placeholder="${n}" size="10">`);
      h += `<div class="card flat" style="line-height:2">${sum.replace(/\n/g, "<br>")}</div>`;
      if (labels.length) h += `<div class="card flat small" style="margin-top:8px;columns:2">${g.options.map(o => `<div><b>${o.label}</b> ${esc(o.text)}</div>`).join("")}</div>`;
      h += g.questions.map(q => `<div class="qres" data-r="${q.number}"></div>`).join("");
    } else {
      h += g.questions.map(q => {
        let inp;
        if (g.type === "true_false_not_given") inp = sel(q.number, ["TRUE", "FALSE", "NOT GIVEN"]);
        else if (g.type === "yes_no_not_given") inp = sel(q.number, ["YES", "NO", "NOT GIVEN"]);
        else if (g.type === "multiple_choice") inp = q.options.map(o => `<label class="mc"><input type="radio" name="q${q.number}" value="${o.label}" data-q="${q.number}"> <b>${o.label}</b> ${esc(o.text)}</label>`).join("");
        else if (labels.length) inp = sel(q.number, labels);
        else inp = "";
        const text = g.type === "sentence_completion" ? esc(q.question).replace(/\[(\d+)\]/, (_, n) => `<input data-q="${n}" class="inl" placeholder="${n}" size="14">`) : esc(q.question);
        return `<div class="rq"><div><b>${q.number}.</b> ${text}</div><div style="margin-top:4px">${g.type === "sentence_completion" ? "" : inp}</div><div class="qres" data-r="${q.number}"></div></div>`;
      }).join("");
    }
    return h + `</div>`;
  };
  const allQ = T.question_groups.flatMap(g => g.questions);
  el.innerHTML = `<div class="spread" style="margin-bottom:10px"><a href="#/reading/practice" class="btn ghost sm">← Daftar tes</a><div class="row"><span class="pill">${esc(T.subject_area)}</span><span class="pill ${T.difficulty === "hard" ? "b" : "w"}">${T.difficulty}</span><b class="timer" id="clock" style="font-size:26px">20:00</b></div></div>
  <div class="rgrid"><div class="card passage" id="passage"><h2 style="margin-top:0">${esc(T.title)}</h2><p class="muted"><i>${esc(T.subtitle || "")}</i></p>${T.paragraphs.map(p => `<p id="para-${p.label}"><b class="plabel">${p.label}</b> ${esc(p.text)}</p>`).join("")}</div>
  <div class="card qpane">${T.question_groups.map(groupHtml).join("")}<div class="row" style="margin-top:14px"><button class="btn good" id="submit">Selesai & cek jawaban</button><span class="small muted">${allQ.length} soal · target 20 menit untuk Passage 3</span></div><div id="rscore"></div></div></div><button class="btn mflip" id="mflip">⇅ Soal</button>`;
  { const fb = $("#mflip"); fb.onclick = () => { const q = $(".qpane"), toQ = q.getBoundingClientRect().top > innerHeight / 2; (toQ ? q : $("#passage")).scrollIntoView({ behavior: "smooth" }); }; const upd = () => { const q = $(".qpane"); if (!q || !document.body.contains(fb)) return removeEventListener("scroll", upd); fb.textContent = q.getBoundingClientRect().top > innerHeight / 2 ? "⇣ Soal" : "⇡ Teks"; }; addEventListener("scroll", upd, { passive: true }); upd(); }
  startTimer($("#clock"), 20 * 60, { onEnd: () => { beep(); toast("20 menit habis — selesaikan & cek jawaban"); } });
  $$("[data-q]", el).forEach(i => i.onchange = i.oninput = () => { if (i.type === "radio" && !i.checked) return; ans[i.dataset.q] = i.value; });
  $("#submit").onclick = () => {
    stopTimer();
    let score = 0;
    allQ.forEach(q => {
      const ok = isCorrect(ans[q.number], q.answer); if (ok) score++;
      const box = $(`[data-r="${q.number}"]`, el);
      box.innerHTML = `<div class="small ${ok ? "ok" : "no"}">${ok ? "✅" : "❌"} <b>${q.number}</b>: ${esc(ans[q.number] || "—")} ${ok ? "" : `→ <b>${esc(q.answer)}</b>`} <a href="#" data-ev="${q.number}">lihat bukti (para ${esc(q.paragraph || "?")})</a></div>
      <details class="small"><summary>Penjelasan</summary>${q.evidence && q.evidence !== "none" ? `<p><i>“${esc(q.evidence)}”</i></p>` : ""}<p>${esc(q.explanation)}</p>${q.distractor_notes ? `<p class="muted">${esc(q.distractor_notes)}</p>` : ""}</details>`;
    });
    $$("[data-ev]", el).forEach(a => a.onclick = e => {
      e.preventDefault(); const q = allQ.find(x => String(x.number) === a.dataset.ev);
      $$("mark.ev", el).forEach(m => m.replaceWith(...m.childNodes));
      const p = $("#para-" + q.paragraph, el); if (!p) return;
      if (q.evidence && q.evidence !== "none") { const i = p.innerHTML.indexOf(esc(q.evidence)); if (i >= 0) p.innerHTML = p.innerHTML.slice(0, i) + `<mark class="ev">${esc(q.evidence)}</mark>` + p.innerHTML.slice(i + esc(q.evidence).length); }
      p.scrollIntoView({ behavior: "smooth", block: "center" }); p.classList.add("flashp"); setTimeout(() => p.classList.remove("flashp"), 1500);
    });
    S.reading = S.reading || {}; S.reading[id] = { score, n: allQ.length, date: today() }; save();
    const est = toBand(scaleTo40(score, allQ.length), REA);
    $("#rscore").innerHTML = `<div class="card flat" style="margin-top:12px"><h3>Skor: ${score}/${allQ.length} (${Math.round(score / allQ.length * 100)}%)</h3><p class="small">Setara ±${scaleTo40(score, allQ.length)}/40 → perkiraan band <b>${fmt(est)}</b>. Band 8 butuh ±88% benar.</p>
    ${T.paraphrase_pairs && T.paraphrase_pairs.length ? `<details><summary>Paraphrase yang dipakai di soal (${T.paraphrase_pairs.length})</summary><table>${T.paraphrase_pairs.map(p => `<tr><td class="small">${esc(p.passage)}</td><td class="small muted">= ${esc(p.question)}</td></tr>`).join("")}</table></details>` : ""}
    <div class="row" style="margin-top:8px"><a class="btn sm" href="#/reading/practice">Tes lain</a></div></div>`;
    $("#rscore").scrollIntoView({ behavior: "smooth" });
  };
}

/* ===== LISTENING PRACTICE (YouTube) ===== */
function lsPractice(el) {
  const IDX = window.LISTENING_INDEX || [];
  S.listen = S.listen || {};
  el.innerHTML = `<div class="card"><h3>Tambah tes dari YouTube</h3><p class="small">Jalankan di Terminal (folder <code>ielts-app</code>) — audio dipotong per part, lembar soal diambil sebagai gambar, kunci jawaban dibaca otomatis (OCR):</p>
  <pre class="code">tools/.venv/bin/python tools/listening.py "https://www.youtube.com/watch?v=..."</pre>
  <p class="small muted">Bisa beberapa URL sekaligus. Kalau video tidak punya chapter, tentukan manual: <code>--parts "0:45-6:06,6:06-10:50,10:50-14:48,14:48-17:17" --answers "17:17-"</code>. Setelah selesai, refresh halaman ini. Untuk belajar pribadi saja — jangan sebarkan ulang file hasil unduhan.</p></div>
  <h2>Tes tersedia (${IDX.length})</h2>
  ${IDX.length ? `<div class="grid g2">${IDX.map(t => { const r = S.listen[t.id]; return `<a class="card lcard" href="#/listening/test-${t.id}"><div class="spread"><span class="pill a">${t.parts} part · ${t.questions || 40} soal</span>${r ? `<span class="pill g">${r.score}/${r.n} · band ${fmt(r.band)}</span>` : `<span class="pill">belum</span>`}</div><h3 style="margin-top:8px">${esc(t.title)}</h3><div class="small muted">${esc(t.channel || "")}</div></a>`; }).join("")}</div>` : `<div class="empty">Belum ada tes. Jalankan perintah di atas.</div>`}`;
}
async function lsTest(el, id) {
  el.innerHTML = `<div class="empty">Memuat…</div>`;
  let m; try { m = await loadManifest(id); } catch (e) { el.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  S.lans = S.lans || {}; S.lkey = S.lkey || {}; S.listen = S.listen || {};
  const A = S.lans[id] = S.lans[id] || {}, K = S.lkey[id] = S.lkey[id] || {};
  const N = m.questions || 40, base = `data/listening/${id}/`;
  const keyOf = n => K[n] ?? m.key?.[n] ?? "";
  let pi = sub.lpart?.[id] ?? 0, exam = sub.lexam ?? true;
  // Online (GitHub Pages) the downloaded media is not published: fall back to the YouTube embed.
  const probe = src => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = src; });
  const f0 = m.parts[0]?.frames?.[0];
  const embed = !f0 || !(await probe(base + f0[1]));
  const ansAt = P => { const f = P.frames.find(x => x[2] === "ans"); return f ? P.start + f[0] : null; };
  const ansStart = m.answers?.start ?? m.parts.map(ansAt).find(x => x != null) ?? null;
  const yt = (s, e, ctl, auto) => `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.id)}?start=${Math.floor(s)}${e ? `&end=${Math.ceil(e)}` : ""}&rel=0&playsinline=1&controls=${ctl ? 1 : 0}${auto ? "&autoplay=1" : ""}" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  const draw = () => {
    const P = m.parts[pi], [q0, q1] = P.q || [1, N];
    el.innerHTML = `<div class="spread" style="margin-bottom:10px"><a href="#/listening/practice" class="btn ghost sm">← Daftar tes</a><div class="row small"><label><input type="checkbox" id="exam" ${exam ? "checked" : ""}> Mode ujian (tanpa seek, slide jawaban disembunyikan)</label><a class="small" href="${esc(m.url)}" target="_blank" rel="noopener">YouTube ↗</a></div></div>
    <h2 style="margin-top:0">${esc(m.title)}</h2>
    <div class="row" style="margin-bottom:12px">${m.parts.map((p, i) => `<button class="btn sm ${i === pi ? "" : "ghost"}" data-p="${i}">Part ${i + 1}<span class="small" style="opacity:.7"> · ${p.q ? p.q[0] + "–" + p.q[1] : ""}</span></button>`).join("")}<button class="btn sm warn" id="review">Cek jawaban</button></div>
    <div class="lgrid"><div class="card"><div class="small muted">${esc(P.name)}</div>${embed ? `${yt(P.start, exam ? (ansAt(P) ?? P.end) : P.end, !exam)}
      <p class="small muted">Mode online: video YouTube diputar langsung, hanya bagian Part ${pi + 1}${exam ? " (tanpa kontrol seek)" : ""}. Lembar soal tampil di videonya. Dalam tes asli audio hanya diputar sekali.</p>` : `<img id="frame" class="lframe" alt="Lembar soal"><audio id="au" src="${base + P.audio}" preload="auto" ${exam ? "" : "controls"} style="width:100%;margin-top:8px"></audio>
      <div class="row" style="margin-top:8px">${exam ? `<button class="btn" id="play">▶ Putar</button>` : ""}<span id="tm" class="small muted"></span></div>
      <p class="small muted">Gambar soal berganti otomatis mengikuti audio. Dalam tes asli audio hanya diputar sekali.</p>`}</div>
    <div class="card"><h3>Lembar jawaban · soal ${q0}–${q1}</h3><div class="ans">${Array.from({ length: q1 - q0 + 1 }, (_, k) => q0 + k).map(n => `<label><b>${n}</b><input data-a="${n}" value="${esc(A[n] || "")}" autocomplete="off" spellcheck="false"></label>`).join("")}</div>
    ${pi + 1 < m.parts.length ? `<button class="btn ghost sm" id="next" style="margin-top:10px">Lanjut Part ${pi + 2} →</button>` : `<button class="btn good sm" id="next" style="margin-top:10px">Selesai → cek jawaban</button>`}</div></div>`;
    $("#exam").onchange = e => { sub.lexam = exam = e.target.checked; draw(); };
    $$("[data-p]").forEach(b => b.onclick = () => { pi = +b.dataset.p; (sub.lpart = sub.lpart || {})[id] = pi; draw(); });
    $$("[data-a]").forEach(i => i.oninput = () => { A[i.dataset.a] = i.value; save(); });
    $("#review").onclick = review;
    if (embed) { $("#next").onclick = () => { if (pi + 1 < m.parts.length) { pi++; (sub.lpart = sub.lpart || {})[id] = pi; draw(); scrollTo(0, 0); } else review(); }; return; }
    const au = $("#au"), img = $("#frame");
    const frames = (P.frames.filter(f => f[2] !== "blank" && !(exam && f[2] === "ans")).length ? P.frames.filter(f => f[2] !== "blank" && !(exam && f[2] === "ans")) : P.frames);
    const show = t => { let f = frames[0]; for (const x of frames) if (x[0] <= t + 0.3) f = x; if (f && !img.src.endsWith(f[1])) img.src = base + f[1]; };
    show(0);
    au.ontimeupdate = () => { show(au.currentTime); $("#tm").textContent = `${Math.floor(au.currentTime / 60)}:${String(Math.floor(au.currentTime % 60)).padStart(2, "0")} / ${Math.floor((au.duration || 0) / 60)}:${String(Math.floor((au.duration || 0) % 60)).padStart(2, "0")}`; };
    au.onended = () => { beep(); toast("Part selesai"); };
    if (exam) { let last = 0; au.addEventListener("timeupdate", () => { if (au.currentTime > last) last = au.currentTime; }); au.onseeking = () => { if (Math.abs(au.currentTime - last) > 1) au.currentTime = last; };
      $("#play").onclick = () => { if (au.paused) { au.play(); $("#play").textContent = "❚❚ Jeda"; } else { au.pause(); $("#play").textContent = "▶ Lanjut"; } }; }
    $("#next").onclick = () => { if (pi + 1 < m.parts.length) { pi++; (sub.lpart = sub.lpart || {})[id] = pi; draw(); setTimeout(() => $("#play") ? $("#play").click() : $("#au").play(), 300); } else review(); };
  };
  const review = () => {
    try { $("#au") && $("#au").pause(); } catch (e) {}
    const grade = () => { let s = 0, keyed = 0; for (let n = 1; n <= N; n++) { const k = keyOf(n); if (String(k).trim()) keyed++; if (isCorrect(A[n], k)) s++; } return { s, keyed }; };
    const ansFrames = [...(m.answers?.frames || []).map(f => f[1]), ...m.parts.flatMap(p => p.frames.filter(f => f[2] === "ans").map(f => f[1]))];
    const row = n => { const k = keyOf(n), ok = isCorrect(A[n], k); return `<tr><td class="num"><b>${n}</b></td><td>${esc(A[n] || "—")}</td><td><input data-k="${n}" value="${esc(k)}" placeholder="isi kunci" style="width:100%"></td><td data-ok="${n}">${!String(k).trim() ? "<span class='muted'>?</span>" : ok ? "✅" : "❌"}</td></tr>`; };
    el.innerHTML = `<div class="spread" style="margin-bottom:10px"><button class="btn ghost sm" id="back">← Kembali ke audio</button><a href="#/listening/practice" class="btn ghost sm">Daftar tes</a></div>
    <h2 style="margin-top:0">Hasil · ${esc(m.title)}</h2><div class="card" id="sum"></div>
    <div class="lgrid" style="margin-top:14px"><div class="card"><h3>Jawaban kamu vs kunci</h3><p class="small muted">Kunci diisi otomatis dari OCR video — <b>cocokkan dengan slide jawaban di kanan</b> dan perbaiki bila salah (tersimpan).</p>
      <table><tr><th>#</th><th>Jawabanmu</th><th>Kunci</th><th></th></tr>${Array.from({ length: N }, (_, i) => row(i + 1)).join("")}</table></div>
    <div class="card"><h3>Slide jawaban dari video</h3>${embed ? (ansStart != null ? yt(ansStart, null, true) + `<p class="small muted">Video dimulai di bagian kunci jawaban — pause untuk mencocokkan.</p>` : `<p class="muted">Lihat akhir video di <a href="${esc(m.url)}" target="_blank" rel="noopener">YouTube</a>.</p>`) : ansFrames.length ? ansFrames.map(f => `<a href="${base + f}" target="_blank"><img src="${base + f}" class="lframe" style="margin-bottom:8px" loading="lazy"></a>`).join("") : `<p class="muted">Tidak ada slide jawaban terdeteksi — lihat akhir video di YouTube.</p>`}</div></div>
    <h2>Transkrip (auto-caption)</h2>${m.parts.map((p, i) => `<details class="card"><summary>Part ${i + 1} · ${esc(p.name)}</summary>${embed ? `<div data-tx="${i}">${yt(p.start, p.end, true)}</div>` : `<audio controls src="${base + p.audio}" style="width:100%" data-tx="${i}"></audio>`}<div class="small" style="margin-top:8px;max-height:360px;overflow:auto">${p.transcript.map(([t, x]) => `<div class="txl" data-seek="${i}:${t}"><span class="muted">${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}</span> ${esc(x)}</div>`).join("") || "<span class='muted'>Tidak ada caption.</span>"}</div></details>`).join("")}`;
    const upd = () => { const { s, keyed } = grade(); const band = toBand(scaleTo40(s, N), LIS); S.listen[id] = { score: s, n: N, band, date: today() }; save();
      $("#sum").innerHTML = `<div class="spread"><div><h3 style="margin:0">Skor ${s}/${N}${N !== 40 ? ` (≈${scaleTo40(s, N)}/40)` : ""} → band ${fmt(band)}</h3><div class="small muted">${keyed}/${N} kunci terisi${keyed < N ? " — lengkapi kunci yang kosong untuk skor akurat" : ""}</div></div><button class="btn sm" id="logl">Catat ke Progress</button></div>`;
      $("#logl").onclick = () => { sub.prefill = { L: band }; location.hash = "#/progress"; }; };
    $$("[data-k]").forEach(i => i.oninput = () => { K[i.dataset.k] = i.value; save(); const n = i.dataset.k, k = keyOf(n); $(`[data-ok="${n}"]`).innerHTML = !String(k).trim() ? "<span class='muted'>?</span>" : isCorrect(A[n], k) ? "✅" : "❌"; upd(); });
    $$("[data-seek]").forEach(d => d.onclick = () => { const [i, t] = d.dataset.seek.split(":"); const a = $(`[data-tx="${i}"]`); if (embed) { const p = m.parts[i]; a.innerHTML = yt(p.start + +t, p.end, true, true); return; } a.currentTime = +t; a.play(); });
    $("#back").onclick = draw;
    upd();
  };
  draw();
}

/* ===== LISTENING ===== */
views.listening = (s) => {
  const t = s || sub.listening || "guide"; if (!t.startsWith("test-")) sub.listening = t;
  app.innerHTML = `<div id="lv"></div>`; const el = $("#lv");
  const tb = tabs([["guide", "Strategi & skor"], ["practice", `Latihan dari YouTube (${(window.LISTENING_INDEX || []).length})`]], t.startsWith("test-") ? "practice" : t);
  if (t === "guide") { lsGuideInto(el); el.querySelector(".sub").insertAdjacentHTML("afterend", tb); }
  else { el.innerHTML = `<h1>Listening</h1><p class="sub">4 part · 40 soal · 30 menit. ${C.band8.Listening}</p>${tb}<div id="lx"></div>`; t.startsWith("test-") ? lsTest($("#lx"), t.slice(5)) : lsPractice($("#lx")); }
  bindTabs(el, k => { location.hash = "#/listening/" + k; });
};
views.reading = (s) => {
  const t = s || sub.reading || "guide"; if (!t.startsWith("test-")) sub.reading = t;
  app.innerHTML = `<div id="rv"></div>`; const el = $("#rv");
  const tb = tabs([["guide", "Strategi & timer"], ["practice", `Latihan (${(window.READING_INDEX || []).length.toLocaleString("id-ID")} tes)`]], t.startsWith("test-") ? "practice" : t);
  if (t === "guide") { rdGuideInto(el); el.querySelector(".sub").insertAdjacentHTML("afterend", tb); }
  else { el.innerHTML = `<h1>Reading</h1><p class="sub">${C.reading.format}. ${C.band8.Reading}</p>${tb}<div id="rx"></div>`; t.startsWith("test-") ? rdTest($("#rx"), t.slice(5)) : rdPractice($("#rx")); }
  bindTabs(el, k => { location.hash = "#/reading/" + k; });
};
function lsGuideInto(app) {
  const L = C.listening;
  app.innerHTML = `<h1>Listening</h1><p class="sub">${L.format} (+ waktu transfer jawaban di paper-based). ${C.band8.Listening}</p>
  <div class="grid g4">${L.parts.map(([p, d, c]) => `<div class="card flat"><span class="pill a">${p}</span><h3 style="margin-top:8px">${d}</h3><div class="small muted">${c}</div></div>`).join("")}</div>
  <h2>Strategi umum</h2><div class="card"><ul class="dots">${L.general.map(g => `<li>${g}</li>`).join("")}</ul></div>
  <h2>Strategi per tipe soal</h2>${L.types.map(t => `<details><summary>${t.name}</summary><ul class="dots">${t.tips.map(x => `<li>${x}</li>`).join("")}</ul>${t.problems ? `<p class="small"><b>Masalah umum:</b> ${t.problems.join(", ")}</p>` : ""}</details>`).join("")}
  <h2>Vocabulary arah untuk map / plan</h2><div class="card"><div class="tag-row">${L.mapVocab.map(x => `<span class="pill a" style="cursor:pointer" data-say="${esc(x)}">${esc(x)}</span>`).join("")}</div><p class="small muted" style="margin-top:8px">Klik untuk mendengar — latih telinga mengenali frasa ini secara cepat.</p></div>
  <h2>Konversi skor & catat mock</h2>${converter("L")}`;
  $$("[data-say]").forEach(x => x.onclick = () => say(x.dataset.say));
  bindConverter("L");
};
/* ===== READING ===== */
function rdGuideInto(app) {
  const R = C.reading;
  app.innerHTML = `<h1>Reading</h1><p class="sub">${R.format}. ${C.band8.Reading}</p>
  <div class="grid g2"><div class="card"><h3>Strategi umum</h3><ul class="dots">${R.general.map(g => `<li>${g}</li>`).join("")}</ul></div>
  <div class="card"><h3>Timer per passage (alokasi waktu disarankan)</h3><div class="timer" id="clock">60:00</div>
  <div class="phase">${R.timing.map(([p, n, m]) => `<div data-ph="${p}">${p}<br>${n} · ${m}'</div>`).join("")}</div>
  <div class="row"><button class="btn sm" id="rs">Mulai 60 menit</button><button class="btn ghost sm" id="rx">Stop</button></div></div></div>
  <h2>Strategi per tipe soal</h2><div class="grid g3">${R.types.map(t => `<div class="card flat"><h3>${t.name}</h3><ul class="dots small">${t.tips.map(x => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>
  <h2>T/F/NG vs Y/N/NG — cheat sheet</h2>
  <div class="card"><table><tr><th></th><th>TRUE / YES</th><th>FALSE / NO</th><th>NOT GIVEN</th></tr><tr><td><b>Arti</b></td><td>Teks menyatakan hal yang sama (sering diparaphrase)</td><td>Teks menyatakan KEBALIKANNYA</td><td>Teks tidak menyebut / tidak bisa dipastikan</td></tr><tr><td><b>Jebakan</b></td><td>Sinonim, bukan kata yang sama persis</td><td>Kata kualifikasi: <i>all / some / always / only</i></td><td>Jangan pakai pengetahuan umum di luar teks</td></tr></table></div>
  <h2>Konversi skor & catat mock</h2>${converter("R")}`;
  $("#rs").onclick = () => { const beeped = new Set(); const b = [["Passage 1", 15 * 60], ["Passage 2", 35 * 60], ["Passage 3", 60 * 60]]; startTimer($("#clock"), 3600, { onTick: (l, e) => { const c = b.find(([, x]) => e < x) || b[2]; $$("[data-ph]").forEach(d => d.classList.toggle("on", d.dataset.ph === c[0])); if ((e === 900 || e === 2100) && !beeped.has(e)) { beeped.add(e); beep(); } }, onEnd: beep }); };
  $("#rx").onclick = stopTimer;
  bindConverter("R");
};
function converter(k) {
  return `<div class="card"><div class="row"><span>Jawaban benar</span><input type="number" min="0" max="40" id="raw" style="width:80px" placeholder="0–40"> <span>/ 40 →</span> <b id="band" style="font-size:22px">–</b><button class="btn sm" id="logm" disabled>Catat ke Progress</button></div>
  <p class="small muted" style="margin-top:8px">Band 8.0 = ${k === "L" ? "35–36" : "35–36"} benar · 8.5 = 37–38 · 7.0 = ${k === "L" ? "30–31" : "30–32"} (perkiraan tabel ${k === "L" ? "Listening" : "Academic Reading"}).</p></div>`;
}
function bindConverter(k) {
  const t = k === "L" ? LIS : REA;
  $("#raw").oninput = e => { const v = +e.target.value; const ok = e.target.value !== "" && v >= 0 && v <= 40; $("#band").textContent = ok ? fmt(toBand(v, t)) : "–"; $("#logm").disabled = !ok; };
  $("#logm").onclick = () => { sub.prefill = { [k]: toBand(+$("#raw").value, t) }; location.hash = "#/progress"; };
}

/* ===== GRAMMAR ===== */
views.grammar = () => {
  const qi = sub.tq ?? Math.floor(Math.random() * C.tenseQuiz.length);
  app.innerHTML = `<h1>Grammar</h1><p class="sub">Grammatical Range & Accuracy = 25% nilai Writing dan Speaking. Kuasai 6 tense inti lalu variasikan struktur kalimat.</p>
  <div class="grid g2">${C.tenses.map(t => `<div class="card"><h3>${t.name}</h3><p class="small muted">${t.use}</p>
  <div class="step"><b>(+)</b><span><code>${t.pos}</code><br><span class="small">${t.ex[0]}</span></span></div><div class="step"><b>(−)</b><span><code>${t.neg}</code><br><span class="small">${t.ex[1]}</span></span></div><div class="step"><b>(?)</b><span><code>${t.q}</code><br><span class="small">${t.ex[2]}</span></span></div>
  <div class="tag-row" style="margin-top:8px">${t.time.map(x => `<span class="pill">${x}</span>`).join("")}</div></div>`).join("")}</div>
  <p class="small muted">Time expressions bukan aturan mutlak — misalnya <i>for / since</i> bisa untuk Present Perfect maupun Present Perfect Continuous.</p>
  <h2>Quiz: tense mana yang tepat?</h2><div class="card" id="tq"></div>
  <h2>Struktur kalimat kompleks (Writing & Speaking)</h2>
  <div class="card">${C.writing.task2.grammar.map(([a, b], i) => `<div class="vitem"><div class="spread"><b>${a}</b></div><div class="small muted">${b}</div><input data-gs="${i}" style="width:100%;margin-top:6px" placeholder="Tulis kalimatmu dengan struktur ini..." value="${esc(S.own["g" + i] || "")}"></div>`).join("")}</div>`;
  $$("[data-gs]").forEach(x => x.oninput = () => { S.own["g" + x.dataset.gs] = x.value; save(); });
  const [sent, ans, tense] = C.tenseQuiz[qi];
  const opts = shuffle(C.tenses.map(t => t.name)).slice(0, 6);
  $("#tq").innerHTML = `<h3>${esc(sent)}</h3>${opts.map(o => `<button class="opt" data-o="${o}">${o}</button>`).join("")}<div id="tqr"></div>`;
  $$("#tq .opt").forEach(b => b.onclick = () => {
    $$("#tq .opt").forEach(x => { x.classList.add(x.dataset.o === tense ? "right" : x === b ? "wrong" : "x"); x.disabled = true; });
    $("#tqr").innerHTML = `<p>Jawaban: <b>${esc(ans)}</b> <span class="pill a">${tense}</span></p><button class="btn sm" id="tqn">Soal berikutnya</button>`;
    $("#tqn").onclick = () => { sub.tq = (qi + 1 + Math.floor(Math.random() * (C.tenseQuiz.length - 1))) % C.tenseQuiz.length; views.grammar(); $("#tq").scrollIntoView({ block: "center" }); };
  });
};

/* ===== PROGRESS ===== */
views.progress = () => {
  const pre = sub.prefill || {}; sub.prefill = null;
  const mocks = [...S.mocks].sort((a, b) => a.date.localeCompare(b.date));
  const bands = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
  const sel = (k) => `<select id="m${k}"><option value="">${k}</option>${bands.map(b => `<option ${pre[k] === b ? "selected" : ""}>${b.toFixed(1)}</option>`).join("")}</select>`;
  app.innerHTML = `<h1>Progress</h1><p class="sub">Catat setiap mock test. Target overall: <select id="tgt">${[6.5, 7, 7.5, 8, 8.5].map(b => `<option ${S.target === b ? "selected" : ""}>${b.toFixed(1)}</option>`).join("")}</select></p>
  <div class="card"><h3>Tambah hasil mock test</h3><div class="row"><input type="date" id="md" value="${today()}">${["L", "R", "W", "S"].map(sel).join("")}<input id="mn" placeholder="Catatan (sumber tes, kelemahan...)" style="flex:1;min-width:180px"><button class="btn" id="madd">Simpan</button></div>
  <p class="small muted" id="mprev" style="margin-top:6px">Overall dihitung otomatis (rata-rata 4 skill, dibulatkan ke 0.5 terdekat; .25 → naik ke .5, .75 → naik ke angka bulat).</p></div>
  <h2>Grafik band</h2><div class="card chart">${mocks.length ? chart(mocks) : `<div class="empty">Belum ada data. Sebagai patokan: perjalanan referensi dimulai dari 6.0 (Maret) → 8.0 (Agustus).</div>`}</div>
  <h2>Riwayat</h2><div class="card">${mocks.length ? `<table><tr><th>Tanggal</th><th class="num">L</th><th class="num">R</th><th class="num">W</th><th class="num">S</th><th class="num">Overall</th><th>Catatan</th><th></th></tr>${mocks.map(m => `<tr><td>${m.date}</td>${["L", "R", "W", "S", "O"].map(k => `<td class="num">${bandPill(m[k])}</td>`).join("")}<td class="small">${esc(m.note || "")}</td><td><button class="btn ghost sm" data-del="${m.id}">×</button></td></tr>`).join("")}</table>` : `<div class="empty">–</div>`}</div>
  <h2>Statistik latihan</h2><div class="grid g4">
   <div class="card stat"><b>${S.essays.filter(e => e.task === 1).length}</b><span>essay Task 1</span></div>
   <div class="card stat"><b>${S.essays.filter(e => e.task === 2).length}</b><span>essay Task 2</span></div>
   <div class="card stat"><b>${S.speak.length}</b><span>jawaban speaking direkam</span></div>
   <div class="card stat"><b>${Object.keys(S.cards).length}</b><span>vocab pernah dilatih</span></div></div>
  <h2>Seperti apa band 8?</h2><div class="grid g2">${Object.entries(C.band8).map(([k, v]) => `<div class="card flat"><h3>${k}</h3><div class="small">${v}</div></div>`).join("")}</div>
  <h2>Backup data</h2><div class="card row"><button class="btn ghost sm" id="exp">Export JSON</button><label class="btn ghost sm">Import JSON<input type="file" id="imp" accept=".json" hidden></label><span class="small muted">Data tersimpan di browser ini. Export untuk pindah perangkat.</span></div>`;
  const upd = () => { const v = ["L", "R", "W", "S"].map(k => parseFloat($("#m" + k).value)); if (v.every(x => !isNaN(x))) $("#mprev").innerHTML = `Overall: <b>${fmt(overall(...v))}</b> (rata-rata ${(v.reduce((a, b) => a + b) / 4).toFixed(3)})`; };
  ["L", "R", "W", "S"].forEach(k => $("#m" + k).onchange = upd);
  $("#tgt").onchange = e => { S.target = +e.target.value; save(); go(); };
  $("#madd").onclick = () => {
    const v = Object.fromEntries(["L", "R", "W", "S"].map(k => [k, parseFloat($("#m" + k).value)]));
    if (Object.values(v).some(isNaN)) return toast("Isi keempat skor");
    S.mocks.push({ id: Date.now(), date: $("#md").value || today(), ...v, O: overall(v.L, v.R, v.W, v.S), note: $("#mn").value }); save(); toast("Mock test tersimpan"); go();
  };
  $$("[data-del]").forEach(b => b.onclick = () => { if (confirm("Hapus?")) { S.mocks = S.mocks.filter(m => m.id != b.dataset.del); save(); go(); } });
  $("#exp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" })); a.download = `ielts-progress-${today()}.json`; a.click(); };
  $("#imp").onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { Object.assign(S, JSON.parse(t)); save(); toast("Data diimport"); go(); } catch (x) { toast("File tidak valid"); } }); };
};
function chart(m) {
  const W = 760, H = 260, p = { l: 34, r: 16, t: 14, b: 28 };
  const ys = b => p.t + (9 - b) / 5 * (H - p.t - p.b); // range 4..9
  const xs = i => p.l + (m.length === 1 ? (W - p.l - p.r) / 2 : i * (W - p.l - p.r) / (m.length - 1));
  const series = [["L", "#2f9e8f"], ["R", "#d08a2c"], ["W", "#b85ca8"], ["S", "#5b7fd1"], ["O", "var(--ink)"]];
  let g = "";
  for (let b = 4; b <= 9; b++) g += `<line x1="${p.l}" x2="${W - p.r}" y1="${ys(b)}" y2="${ys(b)}" stroke="var(--line)"/><text x="${p.l - 8}" y="${ys(b) + 4}" text-anchor="end">${b}</text>`;
  g += `<line x1="${p.l}" x2="${W - p.r}" y1="${ys(S.target)}" y2="${ys(S.target)}" stroke="var(--good)" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W - p.r}" y="${ys(S.target) - 6}" text-anchor="end" style="fill:var(--good)">target ${fmt(S.target)}</text>`;
  m.forEach((x, i) => { if (m.length < 12 || i % Math.ceil(m.length / 10) === 0) g += `<text x="${xs(i)}" y="${H - 8}" text-anchor="middle">${x.date.slice(5)}</text>`; });
  series.forEach(([k, c]) => {
    const pts = m.map((x, i) => `${xs(i)},${ys(Math.max(4, x[k]))}`).join(" ");
    g += `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${k === "O" ? 3 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    m.forEach((x, i) => g += `<circle cx="${xs(i)}" cy="${ys(Math.max(4, x[k]))}" r="${k === "O" ? 4 : 3}" fill="${c}"><title>${k} ${fmt(x[k])} · ${x.date}</title></circle>`);
  });
  const leg = series.map(([k, c]) => `<span><i style="background:${c}"></i>${{ L: "Listening", R: "Reading", W: "Writing", S: "Speaking", O: "Overall" }[k]}</span>`).join("");
  return `<div class="legend" style="margin-bottom:6px">${leg}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Band history">${g}</svg>`;
}

window.addEventListener("hashchange", go);
go();
})();
