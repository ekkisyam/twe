# Skrip & Shot-List 2 Video Wajib — Ngulik Playwright Batch 1

> **Platform Hosting:** **YouTube Unlisted** (otomatis ter-embed bersih lewat `youtube-nocookie` di Portal Kelas Saya).  
> **Standar Rekaman:** Resolusi 1080p (16:9), zoom terminal & browser **150% / font 18pt**, mic jelas tanpa *background music*, durasi ketat sesuai target (sekali take).

---

## Video 1 — Setup Lingkungan, Pre-Cache Chromium & Repo GitHub Pertama

- **Target Durasi:** **~5 menit**
- **Penempatan di Portal:** Sesi 0 (`PRE_CLASS_VIDEO` — bisa langsung ditonton kandidat shortlist saat mengerjakan Readiness Gate 48 jam)
- **Judul YouTube Unlisted:** `[Ngulik Playwright Batch 1] Persiapan Sesi 0: Setup Node 22, Pre-Cache Chromium & Git Push Pertama`

### Shot-List & Skrip Bicara

| Detik / Menit | Layar yang Ditampilkan | Skrip / Poin Bicara Mentor |
| :--- | :--- | :--- |
| `00:00 – 00:30` | Portal Kelas Saya → Halaman Sesi 0 | *"Halo teman-teman Batch 1! Video 5 menit ini memandu seluruh persiapan sebelum Sesi 0 & Sesi 1. Ingat satu aturan penting: kita **belum** menjalankan `npm init playwright@latest` hari ini — itu kita lakukan bareng di Sesi 1 supaya semua paham fungsi tiap file."* |
| `00:30 – 01:30` | Browser (nodejs.org, VS Code, git-scm) → Terminal VS Code | Tunjukkan versi wajib di terminal: `node -v` (22+), `npm -v`, `git --version`. **Callout Windows:** tutup total & buka ulang VS Code jika muncul `'node' is not recognized`, serta `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (ketik `Y`) atau pilih terminal **Git Bash**. |
| `01:30 – 02:45` | Terminal VS Code | Jalankan **`npx playwright@latest install chromium`** (ingatkan ketik **`y`** bila ditanya `Ok to proceed?`). Jelaskan: *"Ini langkah rahasia supaya Sesi 1 lancar tanpa macet download 200 MB bareng-bareng."* |
| `02:45 – 04:30` | GitHub New Repo → VS Code → Terminal | Buat repo publik baru `space-booking-playwright-e2e` (jangan centang *Add README*). Di terminal: `mkdir`, `git init -b main`. **Wajib tunjukkan:** *File → Open Folder* di VS Code sebelum membuat `README.md` (isi nama, peran QA, 1 target, hasil `node -v`, dan `Chromium pre-cache: DONE`). Jalankan `git add README.md`, `git commit -m "chore: init repo"`, `git remote add origin ...`, dan `git push -u origin main`. **Callout Login GitHub Pertama:** Windows pilih *Sign in with your browser* di popup GCM (cek taskbar); macOS gunakan *Sign in with GitHub* di pojok kiri bawah VS Code / tombol *Publish Branch*. Refresh GitHub → tunjukkan `README.md` tampil. |
| `04:30 – 05:00` | Portal Kelas Saya → Form Readiness Gate Sesi 0 | Tempel link repo GitHub ke form Sesi 0 dan klik kirim. *"Kalau ada error saat setup, screenshot saja dan bawa ke Sesi 0 Drop-in Clinic atau kirim ke grup WA. Sampai ketemu di Sesi 0!"* |

---

## Video 2 — Pasang GitHub Actions CI + 3 GitHub Secrets & Cek Hijau

- **Target Durasi:** **~3 menit**
- **Penempatan di Portal:** Sesi 4 (**`BONUS_VIDEO`** — agar tidak muncul terlalu dini di dashboard Sesi 0 selama Sesi 4 masih `LOCKED`; otomatis tampil begitu Sesi 4 di-`PUBLISHED`)
- **Judul YouTube Unlisted:** `[Ngulik Playwright Batch 1] Panduan PR Sesi 4: Pasang GitHub Actions CI & 3 Secrets (3 Menit)`

### Shot-List & Skrip Bicara

| Detik / Menit | Layar yang Ditampilkan | Skrip / Poin Bicara Mentor |
| :--- | :--- | :--- |
| `00:00 – 00:25` | VS Code → Struktur repo Sesi 4 | *"Setelah 5 skenario API kamu hijau di lokal, langkah terakhir PR Sesi 4 adalah menyalakan GitHub Actions CI supaya seluruh test `api` + `chromium` jalan otomatis tiap kali kamu push atau buka PR."* |
| `00:25 – 01:15` | Handout Sesi 4 → VS Code buka `.gitignore` & buat `.github/workflows/playwright.yml` | Tunjukkan dulu membuka `.gitignore` dan memastikan baris **`.env`** sudah ditambahkan + **`package-lock.json`** ikut ter-commit. Salin template YAML persis dari Handout Sesi 4 ke `.github/workflows/playwright.yml` (tekan titik di depan `.github`). Tunjukkan `npm ci`, `npx playwright install --with-deps chromium`, dan blok `env:`. Cek `git status` → pastikan `.env` **tidak** muncul. **Callout Ubuntu CI:** hati-hati huruf besar/kecil nama file (`LoginPage.ts` ≠ `loginPage.ts`)! |
| `01:15 – 02:10` | GitHub Repo → Settings → Secrets and variables → Actions | Klik **New repository secret** 3 kali dan tunjukkan pengisian persis: (1) `BASE_URL` = `https://labs.testingwithekki.com`, (2) `SANDBOX_ID` = `batch1-<nama>` *(salin dari kartu Setup Pribadi!)*, (3) `MEMBER1_PASSWORD` = `Password123!`. Jelaskan kenapa akun seed publik lain sudah punya default aman di YAML supaya cukup 3 Secrets dulu dari total **8 env vars** (bukan 8 secrets sekaligus!). |
| `02:10 – 03:00` | Terminal `git push` → GitHub Tab **Actions** → Run Hijau → Artifacts | Commit & push workflow YAML → buka tab **Actions** → tunggu/skip ke status centang **hijau** → gulir ke bawah tunjukkan artifact **`playwright-report`** → salin URL run Actions tersebut dan tempel ke kolom **Link Run GitHub Actions CI** pada form PR Sesi 4! |

---

## Checklist Pasca-Rekam (Untuk Admin UI)

1. Upload kedua video ke YouTube dengan visibilitas **Unlisted** (aktifkan *captions* otomatis Bahasa Indonesia bila tersedia).
2. Buka `/admin/workshops/ngulik-playwright-batch-1` → Tab **Sesi, Materi & Video**:
   - **Sesi 0:** Tambah resource `PRE_CLASS_VIDEO` → tempel URL YouTube Video 1, durasi `~5 mnt`.
   - **Sesi 4:** Tambah resource **`BONUS_VIDEO`** → tempel URL YouTube Video 2, durasi `~3 mnt`.
3. Klik **Preview Ruang Kelas** dan pastikan kedua embed `youtube-nocookie` berputar mulus tanpa error.
