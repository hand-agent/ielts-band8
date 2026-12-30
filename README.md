# Road to Band 8.0 — IELTS study app (lokal)

Buka `index.html` di Chrome/Edge. Untuk mikrofon & transkrip speaking, jalankan lewat localhost:

```
cd ielts-app && python3 -m http.server 8000   # lalu buka http://localhost:8000
```

Progres tersimpan di localStorage browser (Export/Import di menu Progress).

## Versi online (GitHub Pages)

Repo ini di-deploy ke GitHub Pages. Versi online tidak berisi mp3/gambar Listening hasil unduhan (di-`.gitignore`); halaman Listening otomatis memutar video YouTube aslinya per part lewat embed. Progres di versi online terpisah dari versi lokal (beda origin) — pindahkan lewat Export/Import.

Update situs setelah menambah tes atau mengubah kode:

```
git add -A && git commit -m "update" && git push
```

## Game (`game/`)

`game/index.html` dibangun dari folder `../ielts-game` (`python3 build.py` di sana menyalinnya ke sini). Online: `/game/`. AI pakai API key Gemini milik sendiri lewat tombol ⚙ AI; key hanya disimpan di browser, tidak di repo.

## Menambah tes Listening dari YouTube

```
tools/.venv/bin/python tools/listening.py "https://www.youtube.com/watch?v=..." ["URL lain" ...]
```

- Memotong audio per part (dari chapter YouTube, atau "Part/Section N" di auto-caption).
- Mengambil gambar lembar soal setiap kali slide berganti; slide jawaban disembunyikan saat mode ujian.
- Membaca kunci jawaban dengan OCR macOS (`tools/ocr`, dikompilasi dari `tools/ocr.swift`). Hasilnya **draf**: cocokkan dengan slide jawaban di halaman "Cek jawaban" lalu perbaiki.
- Kalau video tidak punya chapter: `--parts "0:45-6:06,6:06-10:50,10:50-14:48,14:48-17:17" --answers "17:17-"`
- Jalankan ulang OCR tanpa mengunduh lagi: `--reocr VIDEO_ID`. Hapus satu tes: hapus folder `data/listening/VIDEO_ID`, lalu `--reindex`.

Hanya untuk belajar pribadi. Jangan sebarkan ulang file hasil unduhan.

## Membangun ulang bank soal

```
tools/.venv/bin/python tools/build_banks.py            # unduh + konversi
tools/.venv/bin/python tools/build_banks.py --skip-download
```

Sumber & lisensi: lihat `data/SOURCES.md`.
