# Ngulik Playwright — Standalone Cohort Blueprint (Batch 1 · Final Locked Spec)

> **Status:** **LOCKED** (Final Batch 1 Specification)  
> **Program:** **Ngulik Playwright** — _Dari QA Manual ke Web & API Automation (Fundamental-First, Built from Scratch)_  
> **Sifat Program:** **Kelas Standalone (Mandiri)** — seluruh teori, praktek, handout, dan proyek dibangun utuh di dalam kelas tanpa prasyarat platform belajar lain  
> **Bahasa & URL:** **Khusus Bahasa Indonesia** (`/id/kelas/playwright`)  
> **Series:** `Ngulik Playwright (Web + API + Hybrid)` (6 Sesi) → `Ngulik Maestro (Mobile)` _(Coming Soon · Pendaftaran terpisah)_  
> **Format:** Full Online Live Cohort · **Weekend pagi/siang (Sabtu/Minggu)** · **6 Sesi (1× seminggu / 6 minggu · Sesi 1–4 @90 mnt, Sesi 5–6 @90–105 mnt)** + **Sesi 0 (30–45 mnt Onboarding & Drop-in Clinic)** · **Target Mulai: Pertengahan Januari**  
> **Live & Komunikasi:** Google Meet / Zoom (seluruh sesi direkam → **YouTube Unlisted** di portal kelas) + WhatsApp Group · Deadline PR **H-2 malam** sebelum sesi berikutnya  
> **Batch 1 Capacity:** **10 Peserta Aktif** (Solo Mentor · Small-Group Mentoring · Async Lightweight PR Review + Live PR Spotlight)  
> **Reference Repo:** [`ekkisyam/ngulik-playwright-reference`](https://github.com/ekkisyam/ngulik-playwright-reference) (`checkpoint/sesi-1` s.d. `sesi-5`, `main`, `bonus/multi-worker-ddt`)  
> **Biaya:** **Rp 0 (100% Gratis · Tanpa Deposit · Tanpa Wajib Langganan AI Berbayar)** — Sesi 1–4 *pure coding*, Sesi 5 live demo mentor + peserta wajib praktek AI sendiri memakai **AI web *free tier*** (ChatGPT / Gemini / Claude gratis).

---

## 1. Kebijakan Program, Seleksi 10 Kursi & Komitmen (100% Standalone · Tanpa Deposit)

1. **Rp 0 Murni (Zero Tuition, Zero Deposit, Zero Biaya AI Berbayar):**
   - Tidak ada biaya kelas, tidak ada deposit komitmen uang, dan tidak ada kewajiban membeli langganan AI berbayar.
   - Penyelenggara tidak mengambil keuntungan atau komisi apa pun dari peserta.
2. **Alur Kurasi 10 Kursi & Standalone Readiness Gate 48 Jam (Pengganti Deposit):**
   - Kurasi di `/admin/workshops` mengikuti alur **`APPLIED` → `SHORTLISTED`** (~13–15 kandidat dengan level pengalaman campuran seimbang) **→ Readiness Gate 48 Jam → `CONFIRMED` (10 peserta tercepat & lolos kualitas) / `WAITLISTED` (prioritas Batch 2)**.
   - **Isi Readiness Gate 48 Jam (100% Standalone — dilengkapi Video Setup ~5 mnt & Handout Sesi 0):**
     1. **Konfirmasi Jadwal:** Nyatakan siap mengikuti rangkaian kelas 6 minggu (slot weekend pagi/siang, minimal hadir **5 dari 6 sesi live**).
     2. **Setup Dasar + Pre-Cache Chromium:** Install **Node.js 22+**, **VS Code**, dan **Git**, verifikasi terminal/PowerShell (`ExecutionPolicy` di Windows), serta jalankan **pre-cache browser Chromium** (`npx playwright@latest install chromium`) di luar repo agar inisialisasi di Sesi 1 instan (<1 menit).
     3. **Bukti `git push` Pertama:** Buat 1 repository GitHub publik kosong (`ngulik-playwright-<nama>`), tambahkan file `README.md` (perkenalan singkat & 1 target pribadi mengikuti kelas), lakukan **1 commit + `git push`**, lalu kirim link repository-nya di portal Sesi 0.
   - _Tujuan gate:_ Menyaring komitmen nyata sekaligus memastikan hambatan instalasi, autentikasi Git/GitHub, dan download Chromium sudah beres sebelum Sesi 1 dimulai.
3. **Aturan Kehadiran & Prinsip Dewasa (Tanpa Policing Otomatis):**
   - **Hitungan Kehadiran Live:** Sesi 0 berada **di luar hitungan kehadiran wajib** (bersifat onboarding & drop-in clinic, tetap sangat dianjurkan untuk tur SUT). Syarat kelulusan & slot Demo Day adalah minimal hadir **5 dari 6 sesi live** (Sesi 1–6) + submit PR & CI hijau.
   - **Pendekatan Ringan & Dewasa:** Tidak ada drama *policing* degradasi otomatis ke *Observer*. Setiap peserta bertanggung jawab atas progresnya sendiri — ketidakaktifan berkonsekuensi natural (tertinggal materi, tidak mendapat slot review/Demo Day, tidak lulus rubrik). Status `OBSERVER` di Admin UI hanya dipakai manual jika peserta menyatakan mundur atau meminta pindah status.
   - **Ritme PR Mingguan:** Deadline submit PR di portal maksimal **H-2 malam** sebelum sesi berikutnya (mentor melakukan review ringan 5–8 mnt/PR di H-1), diikuti check-in singkat di WhatsApp Group sebelum sesi dimulai.
4. **Kebijakan AI (Fundamental-First · Wajib Praktek AI *Free Tier* di Sesi 5):**
   - **Sesi 1–4 (Pure Coding · Built from Scratch):** Peserta membangun framework sendiri dari nol dan menulis kode secara mandiri agar mental model **5 Core Components** benar-benar tertanam. AI hanya boleh dipakai sebagai kamus penjelas konsep/pesan error — **bukan** untuk men-generate script mentah.
   - **Sesi 5 (Live Demo Mentor + Praktek AI Web *Free Tier*):** Mentor mendemokan secara live cara memberi konteks PRD/tiket + rules ke AI, lalu seluruh peserta melakukan **mini-latihan prompt & audit diff bersama** menggunakan **AI web *free tier*** (ChatGPT, Gemini, atau Claude gratis — tanpa ribet install extension/paywall) memakai **6-Point AI Code Audit Checklist**. Pada PR Sesi 5, peserta wajib mempraktekkan sendiri generate & audit minimal **1 test baru** beserta catatan temuan audit di deskripsi PR.

---

## 2. Pedagogi Standalone: Built from Scratch, 5 Core Components & Skala 10 Peserta

Banyak QA manual maupun junior QA automation terjebak di dua masalah yang sama: **tidak tahu cara membangun struktur framework dari nol**, dan **tergantung pada hasil copy-paste (baik tutorial maupun AI) sehingga bingung ketika test gagal atau UI berubah**. Karena itu, kelas ini dirancang **100% mandiri (standalone)** — seluruh konsep, diagram, dan handout diajarkan langsung di dalam kelas dengan pendekatan _Fundamental-First_.

### Mengapa Mulai dari Raw `npm init playwright@latest` (Bukan Clone Starter Repo)

- Memulai dari folder kosong membuat peserta paham **peran dan alasan keberadaan setiap file**: `package.json`, `package-lock.json`, `playwright.config.ts`, folder `tests/`, hingga `.gitignore`.
- Peserta mengerti _kenapa_ kita hanya mengaktifkan `chromium` di awal dan tidak langsung mengunduh semua browser.
- Repository milik mentor hanya berfungsi sebagai **Reference Repo** berisi branch checkpoint (`checkpoint/sesi-1` s.d. `checkpoint/sesi-5`) sebagai _safety net_ dan pembanding — **bukan** template jadi yang langsung di-clone di hari pertama.

### 5 Core Components (Benang Merah Teori di Seluruh 6 Sesi)

Setiap tool automation modern dibangun dari 5 komponen inti yang sama. Dengan memahami "Apa & Kenapa" dari kelima komponen ini, peserta tidak sekadar menghafal sintaks Playwright, tetapi memahami **anatomi sebuah automation framework**:

| # | Core Component | Analogi Peran | Konsep & API Utama di Playwright | Fokus Sesi |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Test Runner** | Manajer orkestrasi & kebijakan eksekusi | `@playwright/test`, `playwright.config.ts`, `test()`, `test.describe()`, `projects`, `workers`, `retries`, reporters, `.env` | Sesi 1, 4, 5 |
| **2** | **Driver / Automation Engine** | Tangan & mata yang berkomunikasi dengan browser dan HTTP | `Browser`, `BrowserContext`, `Page`, `Locator`, `APIRequestContext`, direct browser protocol vs WebDriver, Auto-Waiting & Actionability | Sesi 1, 2, 4 |
| **3** | **Assertions** | Hakim yang membuktikan aturan bisnis | Web-first auto-retrying `await expect(locator)` vs passive `expect(value)`, business-meaningful API & UI evidence | Sesi 2, 4 |
| **4** | **Fixtures & Test Lifecycle** | Penyiap panggung & pembersih state | Built-in `{ page, context, request }`, `beforeEach` vs `test.extend()` (`setup → use() → dispose()`), isolasi Browser State vs Backend State | Sesi 5 |
| **5** | **Debugger & Observability** | Kotak hitam (_black box_) investigasi failure | UI Mode (`--ui`), Trace Viewer (DOM Snapshot, Network, Console, Action Log), HTML Report, GitHub Actions Artifacts | Sesi 1, 3, 5 |

### 7-Step Testing Workflow (Jembatan Manual QA × 5 Core Components)

Agar peserta Manual QA tidak merasa memulai dari nol — dan tidak bingung membedakan dua kerangka teori — posisikan keduanya secara ortogonal:

> **7 Langkah = alur kerja harian QA (proses dari hulu ke hilir); 5 Core Components = 5 mesin di dalam Playwright yang menjalankan Langkah 3 sampai 7.**

```text
┌─ ZONA 1: Modal Utamamu dari Manual QA ──┐   ┌───────── ZONA 2: Translasi ke Playwright (6 Minggu Ini) ──────────┐
│                                         │   │                                                                   │
│  1. Requirement    →  2. Writing        │ → │  3. Create         →  4. Execute   →  5. Debug failing            │
│     analysis             tests          │   │     automation        tests           tests                       │
│     (PRD, aturan         (skenario +/-, │   │     test                              (Triage: Test · Data/Env ·  │
│      bisnis, /docs)       edge cases)   │   │                                        App Bug?)                  │
│                                         │   │                                              │                    │
└─────────────────────────────────────────┘   │                                              ▼                    │
                                              │  7. Passed tests   ◄───  (re-run)  ◄──  6. Fix failing tests      │
                                              │     (Trustworthy Green:   ↺ ke 4           (Fix akar masalah —    │
                                              │      Business Assertion                     atau Log App Bug!)    │
                                              │      + Repeatable + CI)                                           │
                                              └───────────────────────────────────────────────────────────────────┘
```

| # | Testing Workflow | Zona QA | Mesin Playwright (5 Core Components) | Penerapan di Kelas (Space Booking SUT v2.0) |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Requirement analysis** | Modal Manual QA | _(Pra-Playwright — Domain & Spec)_ | Baca PRD, aturan bisnis (`>= Rp 500.000`, voucher, RBAC/IDOR), Swagger `/docs` _(Sesi 0, 2, 4, 5)_ |
| **2** | **Writing tests** | Modal Manual QA | _(Pra-Playwright — Test Design → `test()` di `#1 Runner`)_ | Rumuskan skenario positive, negative, boundary & security sebelum ngoding _(Sesi 0, 1, 2, 4)_ |
| **3** | **Create automation test** | Translasi ke Kode | **`#2 Driver`** + **`#3 Assertions`** + **`#4 Fixtures`** _(+ `helpers/`, `pages/`)_ | Locator semantik & assertion _(Sesi 1–2)_, helper/POM _(Sesi 3)_, API _(Sesi 4)_, fixture `memberApi` _(Sesi 5)_ |
| **4** | **Execute tests** | Eksekusi Otomatis | **`#1 Test Runner`** (`playwright.config.ts`, `projects`, `--ui`, CI) | UI Mode Chromium _(Sesi 1)_, `--project=api` _(Sesi 4)_, GitHub Actions CI _(Sesi 4–5)_ |
| **5** | **Debug failing tests** | Investigasi Bukti | **`#5 Debugger & Observability`** (UI Mode, Trace Viewer, CI Artifacts) | UI Mode _(Sesi 1)_, Strict Mode _(Sesi 2)_, Trace Viewer _(Sesi 3)_, error `{ message, errors }` _(Sesi 4)_, Trace CI _(Sesi 5)_ |
| **6** | **Fix failing tests** | **Keputusan Triage** | **Loop-back:** `#2/#3` _(Test Bug)_ · `#4` _(Data/State Bug)_ · `#1` _(Env/Config Bug)_ · atau **Log App Bug**! | Fix typo/lupa `await` _(Sesi 1)_, Strict Mode _(Sesi 2)_, Decision Card & `daysFromNow` _(Sesi 3)_, isolasi & CI _(Sesi 5)_ |
| **7** | **Passed tests** | Validasi Rilis | **`#1 Runner`** (Report/CI hijau) + **`#3 Assertions`** (anti hijau palsu) | _Trustworthy Green_: assertion bisnis valid, repeatable, & lolos CI _(Sesi 1–6)_ |

### Anatomi Sesi Live 90 Menit (Skala 10 Peserta · ~30–35% Teori & "Kenapa" : ~65–70% Praktek)

| Menit | Aktivitas | Detail Eksekusi |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Bedah **1 PR terbaik** + **1 pola error paling sering muncul** minggu lalu (bukan mengecek 10 peserta satu per satu). |
| `05–32` | **Teori Inti & "Kenapa" + Live Demo (`I Do`)** | Penjelasan utuh 1–2 Core Component (diagram/analogi + poin slide kunci, berdiri sendiri tanpa asumsi baca materi di tempat lain), diikuti live coding font min. 16–18pt + sengaja memunculkan 1 error realistis. |
| `32–55` | **Guided Coding (`We Do`)** | Praktik bersama dengan **Aturan 2 Menit (Parking Lot)**: peserta yang stuck >2 menit di masalah lokal mengirim screenshot ke chat agar 9 peserta lain tidak terhambat; dibantu saat _Break_ atau memakai branch reference checkpoint. |
| `55–60` | **Short Break + Quick Unblock** | Istirahat mata 5 menit & unblock cepat peserta di Parking Lot. |
| `60–78` | **Mini Challenge (`You Do`)** | 1 skenario mandiri di VS Code; 1–2 peserta share screen bergiliran tiap minggu. |
| `78–90` | **Debrief, Q&A & Briefing PR** | Rangkum mental model inti + jelaskan PR ringan (20–30 menit) & PR Checklist. |

### Skala Async Lightweight PR Review (Anti-Burnout Mentor)

Sebelum meminta review PR di GitHub, peserta wajib menyertakan **PR Checklist 3 Baris** di deskripsi PR:

1. Semua test yang ditambahkan/diubah sudah **hijau di lokal** (lampirkan ringkasan output terminal).
2. **Tidak ada `waitForTimeout`** maupun selector XPath/CSS rapuh tanpa alasan yang jelas.
3. **Tidak ada secret/kredensial** (`.env`, password asli, atau token JWT) ikut ter-commit.

Mentor melakukan review ringan **5–8 menit per PR**, fokus pada **3 hal inti**: **Locator**, **Assertion**, dan **Struktur**. Temuan yang berulang diangkat ke segmen _Recap & PR Spotlight_ pada sesi berikutnya.

---

## 3. Peta Cakupan 5 Core Components & Handout Ringkas per Sesi

Seluruh materi bersifat **self-contained** — tidak ada tugas pra-baca wajib dari platform lain. Handout 1 halaman dibagikan mentor per sesi sebagai rujukan praktis (dokumentasi resmi `playwright.dev` hanya opsional untuk pendalaman mandiri):

| Sesi | Core Component yang Dikuasai | Handout SSoT (`docs/workshops/handouts/`) & Video | Target Output Repo Peserta |
| :--- | :--- | :--- | :--- |
| **Sesi 0** | Onboarding & Tooling | **[Handout Sesi 0](./handouts/sesi-0.md)** (Setup 1 Halaman + Pre-Cache Chromium + Peta SUT + Strip 7-Step) · **[JS/TS Basics](./handout-js-ts-basics.md)** · **Video Setup ~5 mnt** (YouTube Unlisted) | Repo publik kosong + commit `README.md` pertama (`git push` lolos) + Chromium ter-cache |
| **Sesi 1** | `#1 Runner` · `#2 Driver (Intro)` · `#5 UI Mode` | **[Handout Sesi 1](./handouts/sesi-1.md)** (Peta Terpadu 7-Step × 5 Core Components & Anatomi `npm init playwright@latest`) | Project Playwright dari nol (`chromium` saja) + test login valid/gagal |
| **Sesi 2** | `#2 Driver (Locators & Auto-Wait)` · `#3 Assertions` | **[Handout Sesi 2](./handouts/sesi-2.md)** (Semantic Locator Priority, Strict Mode & Web-First Assertions) | Flow Web Booking Drawer (positive + negative voucher/form) |
| **Sesi 3** | Struktur Framework · `#5 Trace Viewer` | **[Handout Sesi 3](./handouts/sesi-3.md)** (Helper vs POM Minimalis, Trace Viewer & Decision Card Step 6) | Refactor `helpers/` + `pages/` + PR GitHub pertama |
| **Sesi 4** | `#2 Driver (API)` · `#1 Multi-Project` · `#3 API Assertions` | **[Handout Sesi 4](./handouts/sesi-4.md)** (HTTP/REST, Status Matrix, Template YAML CI 3 Secrets) · **Video Pasang CI ~3 mnt** (YouTube Unlisted) | Project `api` + `.env` + 5 skenario API + workflow CI (3 Secrets) terpasang |
| **Sesi 5** | `#4 Fixtures & Isolasi` · `#1 & #5 CI Artifacts` · **AI Audit** | **[Handout Sesi 5](./handouts/sesi-5.md)** (Isolasi Browser vs Backend, Fixture `memberApi`, Prompt + 6-Point AI Audit Checklist) | Final Submission (1 pintu): Hybrid E2E + `memberApi` (`dispose()`) + 1 test AI *free tier* teraudit + CI hijau + Self-Check |
| **Sesi 6** | Sintesis 5 Core Components (Demo Day) | **[Handout Sesi 6](./handouts/sesi-6.md)** (Panduan Lightning Demo 7 mnt, Rubrik Kelulusan & Roadmap Mandiri) | Repo portofolio lengkap + CI hijau + Lightning Demo selesai |

> **Paket Pendukung Mentor:** [Mentor Runbook & Cue-Sheet](./mentor-runbook.md) · [Deck Mini 8 Diagram Inti](./core-diagrams/index.html) · [Skrip & Shot-List 2 Video Wajib](./video-scripts.md)

---

## 4. Kurikulum Detail 6 Sesi + Sesi 0 (Self-Contained · Built from Scratch)

### Sesi 0 — Onboarding QA & Drop-in Setup Clinic _(30–45 menit · H-3 sebelum Sesi 1)_

- **Core Components:** Tooling, Git Workflow & Orientasi SUT (belum init Playwright).
- **Goal:** Memastikan seluruh peserta siap secara lingkungan teknis, memahami konteks aplikasi latihan, dan melihat jembatan antara kerjaan manual harian ke Playwright sebelum Sesi 1 dimulai.
- **Teori Singkat (~10–15 mnt):**
  - **Framing 2-Zona Testing Workflow (3–4 menit — nol ceramah STLC):** Tampilkan strip visual **7-Step Workflow** sebelum masuk ke PRD. Validasi bahwa **Zona 1 (Langkah 1–2: Requirement analysis & Writing tests)** sudah menjadi keahlian harian Manual QA; 6 minggu ke depan kelas ini menerjemahkan hasil tersebut ke **Zona 2 (Langkah 3–7)** menggunakan Playwright.
  - Lingkungan kerja QA automation modern: editor, runtime, version control, dan _system under test_.
  - Cara membaca dokumentasi engineering: PRD, aturan bisnis, _API Contract_, dan _Acceptance Criteria_.
- **Praktek (~20–30 mnt):**
  - Drop-in troubleshooting bagi peserta yang masih menemui kendala Readiness Gate (Node.js 22+, VS Code, Git, `git push` ke GitHub).
  - **Verifikasi Terminal & Pre-Cache Browser Chromium (5 mnt):** Pastikan pengguna Windows tidak terblokir PowerShell `ExecutionPolicy` (`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` atau pakai Git Bash), lalu jalankan **`npx playwright@latest install chromium`** di luar folder project. Binary Chromium (~150–250 MB) akan tersimpan di cache OS sehingga saat `npm init playwright@latest` di Sesi 1 tidak perlu menunggu download massal.
  - Tur 15 menit mengenal **Space Booking SUT v2.0** (`https://labs.testingwithekki.com`): 5 halaman Web UI, Swagger `/docs`, 2 role (`MEMBER` dan `APPROVER`), serta konsep isolasi data `X-Sandbox-Id`.
  - **Micro-exercise Step 1 → Step 2 (3–5 menit, di akhir tur SUT):** Pilih 1 aturan bisnis nyata dari PRD (misal login valid vs `401`, atau threshold approval `>= Rp 500.000`), lalu rumuskan bersama 2 baris skenario uji singkat di chat sebagai jembatan langsung ke Sesi 1.
  - Cek konektivitas `GET /health` dan akses halaman `/login` serta `/spaces`.
- **Bekal Opsional di Akhir Sesi 0:** Bagikan **[Handout JS/TS Basics Survival Guide](./handout-js-ts-basics.md)** sebagai contekan ringan (plus **Video Setup ~5 mnt** di YouTube Unlisted). Bagi peserta yang baru mulai ngoding, **dianjurkan (bersifat opsional, bukan syarat wajib)** mencoba beberapa latihan interaktif JS/TS di [`testingwithekki.com/id/practice`](https://testingwithekki.com/id/practice) sebelum Sesi 1 dan Sesi 3.
- **Catatan Penting:** Peserta **belum** menjalankan `npm init playwright@latest` di Sesi 0 — hanya pre-cache binary Chromium saja. Semua mulai inisialisasi file project bersama dari folder kosong di Sesi 1 agar mendengar langsung penjelasan setiap file.

---

### Sesi 1 — Build from Scratch & Peta 5 Core Components _(90 menit · Checkpoint: `sesi-1`)_

- **Core Components:** `#1 Test Runner`, `#2 Driver (Intro)`, `#5 Debugger (UI Mode)`.
- **Goal:** Peserta mampu menginisialisasi project Playwright TypeScript dari nol, menjelaskan fungsi tiap file utama, menjalankan test Web pertama di Chromium dengan sandbox pribadi, dan membacanya via UI Mode.
- **Pembuka Terpadu (`00–05` · 5 mnt):** Memanfaatkan slot _Recap & PR Spotlight_ yang masih kosong di Sesi 1 (belum ada PR sebelumnya), tampilkan **1 Diagram Terpadu: 7-Step Workflow × 5 Core Components** (Bagian 2) agar peserta melihat hubungan proses kerja QA dan mesin Playwright dalam satu pandangan sebelum mulai ngoding.
- **Teori & "Kenapa" — _Just-in-Time_ (~18–22 mnt · `I Do`):**
  1. **Bedah Struktur `npm init playwright@latest`:** Peran `package.json`, `package-lock.json`, `playwright.config.ts`, `tests/`, dan `.gitignore`; alasan menghapus Firefox/WebKit dulu dan cukup menginstal `chromium` (`npx playwright install chromium`) agar ringan & cepat.
  2. **Alur Test Pertama (Ringkas):** `Spec → Test Runner → Browser → Page` _(detail `BrowserContext` ditunda ke Sesi 5 saat membahas isolasi; perbandingan Playwright vs Selenium cukup 1 kalimat atau dipindah ke Q&A)_.
  3. **Sintaks JS/TS Minimum yang Langsung Muncul:** Rujuk cepat ke **[Handout JS/TS Basics](./handout-js-ts-basics.md)** untuk `const`, `{ page }`, arrow function `() => {}`, dan `async` / `await`.
- **Praktek (`We Do` · ~25 mnt):**
  - Semua peserta menjalankan `npm init playwright@latest` (pilih TypeScript, folder `tests`, **jangan** download ulang browser atau cukup jalankan `npx playwright install chromium` yang langsung memakai cache Sesi 0 — selesai <1 menit!) di repo pribadi masing-masing.
  - Bersihkan test contoh bawaan, set `baseURL: 'https://labs.testingwithekki.com'`, **`workers: 1`**, **dan langsung tambahkan 1 baris `extraHTTPHeaders: { 'X-Sandbox-Id': 'batch1-<nama>' }`** di `playwright.config.ts` _(jelaskan 1 kalimat: "`X-Sandbox-Id` adalah ruang latihan pribadi di server supaya 10 peserta tidak saling tabrakan, dan `workers: 1` mencegah beberapa test file milik sendiri saling menimpa di 1 static sandbox — pola paralel multi-worker dengan dynamic `sandboxId` dibuka di Sesi 5")_.
  - Tulis test Web pertama: login sebagai `MEMBER` (`member1@twe.test`) → verifikasi redirect ke `/spaces` & filter kota pada katalog 12 ruang.
  - Jalankan via **UI Mode** (`npx playwright test --ui`) untuk mengamati timeline aksi, DOM snapshot, dan status eksekusi live.
- **Teaching Moment (Error Demo):** Mentor sengaja membuat salah `baseURL`, typo heading, atau lupa `await`, lalu menunjukkan cara membaca pesan error dan timeline di UI Mode. Tutup dengan narasi singkat **30 detik**: _"Barusan kita menjalankan 1 putaran utuh **`4 (Execute) → 5 (Debug) → 6 (Fix) → 4 → 7 (Passed)`**."_
- **Mini Challenge (`You Do` · ~18 mnt):** Tulis test login gagal (`401` kredensial salah) dan verifikasi pesan error muncul pada `role="alert"`.
- **Output Live:** Project Playwright dari scratch berjalan di Chromium + 2 test Web (login valid & login gagal) terlihat jelas di UI Mode.
- **PR Ringan (20–25 mnt):** Tambahkan 1 test Web baru — Register akun Member baru _(gunakan email dinamis seperti `` `member+${Date.now()}@twe.test` `` agar tidak kena `409` duplikat email saat di-run ulang)_ **atau** Logout melalui Account Menu dropdown — lalu commit & `git push` ke GitHub.

---

### Sesi 2 — Driver Mastery: Reliable Locators, Strict Mode & Web Assertions _(90 menit · Checkpoint: `sesi-2`)_

- **Core Components:** `#2 Driver (Locators & Auto-Waiting)`, `#3 Assertions`.
- **Goal:** Peserta mampu memilih locator berbasis semantik yang tahan perubahan UI, memahami Strict Mode sebagai pelindung QA, dan menulis web-first assertions yang membuktikan aturan bisnis tanpa `waitForTimeout`.
- **Breadcrumb Workflow (30 detik):** Fokus hari ini adalah **`3. Create`** (`#2 Driver` & `#3 Assertions`) dan merasakan loop **`4 → 5 → 6`** saat menabrak 2 Strict Mode Violation nyata — tanpa _band-aid fix_ (jangan memalsukan Step 6–7 dengan `.first()` atau `waitForTimeout`).
- **Teori & "Kenapa" (~25–27 mnt · `I Do`):**
  1. **DOM vs Accessibility Tree:** Cara inspeksi elemen di Browser DevTools (elemen visual vs role & accessible name yang dilihat user dan screen reader).
  2. **Hierarki Semantic Locator:** Kenapa `getByRole`, `getByLabel`, dan `getByText` jauh lebih stabil dibanding selector CSS/XPath yang terikat class/layout.
  3. **Strict Mode sebagai Pelindung QA:** Kenapa Playwright sengaja gagal jika 1 locator cocok ke lebih dari 1 elemen — mencegah test mengklik target yang salah diam-diam.
  4. **Auto-Waiting & Actionability (6 Cek Otomatis):** Bagaimana Playwright memastikan elemen _attached, visible, stable, receives events, enabled_ sebelum bertindak — alasan kita tidak butuh `waitForTimeout`.
  5. **Web-First Auto-Retrying vs Passive Assertions:** Perbedaan `await expect(locator).toBeVisible()` (auto-retry) vs `expect(await locator.isVisible()).toBe(true)` (sekali cek, rawan flaky), ditambah prinsip _meaningful business assertions_.
- **Teaching Moment (Error Demo — 2 Strict Mode Violation Nyata di SUT v2.0):**
  1. `page.getByLabel('Password')` bentrok dengan tombol `Tampilkan password` → perbaiki dengan `{ exact: true }`.
  2. 6 tombol `Pesan Ruang` identik pada kartu katalog `/spaces` → perbaiki dengan container scoping `.filter({ hasText: 'Ruang Merdeka' })` lalu scope form ke `getByRole('dialog')` untuk **Slide-Over Booking Drawer**.
- **Praktek (`We Do` · ~23 mnt):**
  - Di awal `booking.spec.ts`, pasang 3 baris `test.beforeEach(async ({ request }) => { await request.post('/testing/reset'); })` sebagai "tombol reset ruang latihan" sebelum tiap test agar peserta tidak kena `409` double-booking atau saldo habis saat menjalankan test berulang kali di `--ui` _(mekanisme API-nya dibedah di Sesi 4 dan di-upgrade ke custom fixture di Sesi 5)_.
  - Otomatiskan alur lengkap **Member membuat booking ruang** lewat Booking Drawer (`Ruang Merdeka`, tanggal, jam, jumlah peserta, keperluan meeting).
  - Verifikasi konfirmasi receipt di `role="status"` (`BK-...`, status `CONFIRMED`), lalu buka `/bookings` dan pastikan kartu booking tampil.
- **Mini Challenge (`You Do` · ~18 mnt):** Luangkan **1 menit cek aturan bisnis** (Step 1–2 singkat: aturan voucher `EXPIRED10` / kapasitas ruang), lalu tulis 1 negative UI test di Booking Drawer — masukkan voucher `EXPIRED10` klik `Terapkan` (atau isi jumlah peserta melebihi kapasitas ruang) dan verifikasi error tampil di `role="alert"` tanpa `waitForTimeout`.
- **Output Live:** Flow E2E booking ruang (positive + negative) stabil tanpa sleep manual dan bebas locator rapuh.
- **PR Ringan (25 mnt):** Tambahkan 1 flow Web UI tambahan: halaman detail **`/spaces/:id`** (breadcrumb + slot checker) **atau** pembatalan booking lewat modal konfirmasi (`Ya, Batalkan`) + verifikasi status berubah menjadi `CANCELLED`.

---

### Sesi 3 — Struktur Framework Rapi (Just-Enough JS/TS, POM Minimalis), Trace Viewer & Git PR _(90 menit · Checkpoint: `sesi-3`)_

- **Core Components:** `Framework Structure & Maintainability`, `#5 Debugger (Trace Viewer)`.
- **Goal:** Peserta memahami cara menata struktur project automation dari nol, memisahkan Page Object minimalis dari assertion bisnis, mendiagnosis kegagalan berbasis bukti dengan Trace Viewer, dan membuka Pull Request Git pertama.
- **Teori & "Kenapa" (~27–30 mnt · `I Do`):**
  1. **Just-Enough JS/TS untuk QA:** Variabel (`const` vs `let`), tipe/interface sederhana untuk data booking, fungsi helper reusable, serta bahaya klasik lupa `await` (false positive / race condition).
  2. **Arsitektur & Maintainability (Helper Function Dulu → Baru POM Minimalis):**
     - **Kenapa tidak langsung `class`?** Mulai dari **Helper Function biasa** (`export async function loginAs(page, email, password)`) selama ~10 menit agar peserta paham `import`/`export` dan cara melempar `page` antar file tanpa langsung kaget oleh `class`, `constructor`, `private readonly`, `this.`, dan `new`.
     - **Tekankan bahwa helper function juga sah** — tidak semua hal harus dipaksa menjadi `class`. `class` dipakai ketika locator & aksi pada satu halaman/komponen sudah cukup banyak (misal `LoginPage`, `BookingDrawer`).
     - **Aturan emas POM minimalis:** _Page Object memegang locator & aksi; file `.spec.ts` memegang test intent & assertion bisnis._
     - Struktur folder standar yang rapi: `tests/web/`, `helpers/`, `pages/`.
  3. **Debugging Berbasis Bukti dengan Trace Viewer & Decision Card Step 6:** Anatomi rekaman Trace (Action log, Before/After DOM Snapshot, Network tab, Console) dan **keputusan triage 2–3 menit di Step 5 → Step 6**:
     - **Test Bug** (locator salah, lupa `await`, ekspektasi keliru) → perbaiki kode test.
     - **Data / Env Bug** (bentrok `409`, tanggal hardcode basi, `.env` salah) → perbaiki isolasi/data (contoh: helper `daysFromNow(7)`).
     - **App Bug** (produk melanggar aturan PRD) → **JANGAN ubah test biar hijau!** Lapor bug ke Dev lengkap dengan file Trace.
     - _Diskusi singkat "What if App Bug?":_ Karena SUT v2.0 sengaja bebas _seeded bugs_ agar latihan lancar, ajak peserta membahas contoh verbal — _"Kalau di tab Network Trace request sudah benar tetapi `totalAmount` diskon salah hitung dibanding rumus PRD, apakah kita ubah `expect()`-nya? Tidak — laporkan sebagai App Bug!"_
- **Praktek (`We Do` · ~23 mnt):**
  - Buat helper function `daysFromNow(7)` dan `loginAs(page, email, password)` di `helpers/` agar alur `import`/`export` terasa natural (mencegah **Data Bug** akibat tanggal hardcode basi).
  - Setelah pola helper dipahami, ekstrak `LoginPage` dan `BookingDrawer` minimalis (`class`) dari test Sesi 1–2 sebagai perbandingan langsung.
  - **Sengaja rusak 1 test**, jalankan dengan `--trace on`, lalu bedah bareng Action log & DOM Snapshot di Trace Viewer.
  - Buat Git branch baru (`feat/pom-refactor`), commit perubahan, push, dan buka **Pull Request pertama** di GitHub.
- **Mini Challenge (`You Do` · ~18 mnt):** Tambahkan 1 reusable method atau Page Object kecil baru (misal `BookingsPage` atau helper payload booking) dan commit rapi ke branch PR yang sama.
- **Output Live:** Struktur `pages/` + `helpers/` rapi, bukti inspeksi Trace Viewer, dan 1 Pull Request aktif di GitHub.
- **PR Ringan (25–30 mnt):** Refactor seluruh Web test Sesi 1–2 ke struktur POM minimalis (assertion tetap eksplisit di `.spec.ts`), isi **PR Checklist 3 Baris**, dan minta async review mentor.

---

### Sesi 4 — Playwright API Testing, Runner Multi-Project, Auth Chaining & Security Cases _(90 menit · Checkpoint: `sesi-4`)_

- **Core Components:** `#2 Driver (APIRequestContext)`, `#1 Test Runner (projects & .env)`, `#3 API Assertions`.
- **Goal:** Peserta mampu memisahkan project `api` dan `chromium` di Test Runner, mengelola kredensial aman dengan `.env`, merangkai JWT auth token, dan menulis positive + negative/security API tests dengan assertion bermakna.
- **Framing Workflow (30–60 detik):** _"Putaran kedua **Step 1–2** di layer API — sumber requirement-nya sekarang adalah **API Contract & Swagger `/docs`**, dan merancang kasus `401/403 RBAC-IDOR/409/422` adalah kekuatan insting Manual QA."_
- **Teori & "Kenapa" (~25–27 mnt · `I Do`):**
  1. **Test Pyramid & Layer Judgment:** Kapan sebuah skenario cukup diverifikasi di layer API (<100ms, stabil) dan kapan wajib diuji di Web UI.
  2. **Anatomi HTTP & JWT Auth Chaining:** Method (`GET`, `POST`, `PATCH`, `DELETE`), Path/Query params, Headers, JSON body, Status Code, serta cara mengambil token dari `POST /auth/login` untuk dikirim via `Authorization: Bearer <token>`.
  3. **Kenapa `expect(res.status()).toBe(200)` Tidak Cukup (Step 7 — Anti-Hijau Palsu):** Pentingnya memvalidasi aturan bisnis di body respon (`totalAmount`, `status`, pesan error, perubahan state) agar status _Passed_ benar-benar jujur.
  4. **Runner Multi-Project & Manajemen Secret:** Mengonfigurasi `projects: ['api', 'chromium']` di `playwright.config.ts` agar API test tidak ikut membuka browser, plus pola aman `.env` + `.env.example` + `.gitignore`.
  5. **Teori Negative & Security Testing:** Perbedaan jelas **`401`** (AuthN — belum/gagal login), **`403`** (AuthZ — RBAC beda role vs IDOR beda pemilik data), **`404`** (resource tidak ada), **`409`** (state conflict / double-booking), dan **`422`** (validasi input/aturan bisnis).
- **Praktek (`We Do` · ~23 mnt):**
  - Install `dotenv`, buat `.env` dan `.env.example` (pastikan `.env` ada di `.gitignore`), lalu pindahkan **`SANDBOX_ID=batch1-<nama>`** ke `.env` sebagai satu sumber kebenaran untuk `playwright.config.ts` maupun custom fixture di Sesi 5.
  - Tambahkan project `api` di `playwright.config.ts` dan pisahkan folder `tests/api/` vs `tests/web/`. **Peringatan Playwright penting:** jangan buat blok `extraHTTPHeaders` terpisah di level project `api` — di Playwright, `extraHTTPHeaders` pada project **menimpa (_overwrite_)** top-level `use.extraHTTPHeaders` (bukan _merge_), sehingga `X-Sandbox-Id` bisa diam-diam hilang dan membuat 10 peserta tabrakan di sandbox `"default"`. _(SUT v2.0 sudah otomatis mengembalikan JSON untuk `APIRequestContext` tanpa perlu override header `Accept`.)_
  - Eksplorasi cepat Swagger `/docs` → fokus `We Do` ringkas: `GET /spaces` (filter kota & kapasitas), `POST /auth/login` → chain JWT ke `POST /bookings` (assert `201`, `totalAmount`, `status`), dan **1 negative case** (`401` atau `409` double-booking), sementara `422` & `403` RBAC/IDOR dikerjakan di `You Do` dan PR.
- **Teaching Moment (Error Demo):** Kirim token rusak / payload invalid → bedah respon seragam `{ message, errors }` dan bandingkan langsung kecepatan eksekusi API vs Web UI.
- **Mini Challenge (`You Do` · ~18 mnt):** Tulis 2 negative/security cases nyata: **`422`** (tanggal masa lalu atau voucher invalid) dan **`403`** (RBAC: `APPROVER` mencoba `POST /bookings` **atau** IDOR: `member2` mencoba `GET /bookings/:id` milik `member1`).
- **Output Live:** Suite `--project=api` berjalan cepat & hijau lengkap dengan `.env` dan Auth Chaining.
- **PR Sesi 4 (Trik A Disempurnakan · 30–35 mnt · Deadline H-2 Malam):**
  1. Lengkapi minimal **5 skenario API** (positive + negative/RBAC/IDOR) di `tests/api/`.
  2. **Pasang GitHub Actions CI dari template YAML siap pakai** (`.github/workflows/playwright.yml`) dengan **cukup 3 GitHub Secrets** (`BASE_URL`, `SANDBOX_ID`, `MEMBER1_PASSWORD`; kredensial akun seed publik lainnya sudah memiliki fallback default aman di YAML) — **dilengkapi Video Panduan ~3 menit (YouTube Unlisted)** agar tingkat keberhasilan setup CI mandiri sebelum Sesi 5 tinggi.

---

### Sesi 5 — Fixtures & Test Isolation, Hybrid E2E, CI Trace & Praktek AI Audit _(90–105 menit · Checkpoint: `sesi-5` · Trik A Re-balanced)_

- **Core Components:** `#4 Fixtures & Test Lifecycle`, `#1 & #5 (CI & Trace Artifacts)`, + **AI-Assisted Workflow & Code Audit**.
- **Goal:** Peserta menguasai custom fixtures & isolasi state agar test tidak flaky, membangun 1 alur Hybrid E2E lintas role, membaca Trace artifact dari CI, dan mempraktekkan prompt + audit kode hasil AI memakai **AI web *free tier***.
- **Breakdown Waktu (Re-balanced · 90–105 menit):**
  - **`00–05` — Recap & Cek Cepat Status CI (5 mnt):** Quick poll status hijau/merah GitHub Actions dari PR Sesi 4 + spotlight 1 temuan PR.
  - **`05–20` — Teori Component #4: Fixtures, Lifecycle & Isolasi Anti-Flaky (15 mnt · `I Do`):**
    1. Beda `beforeEach` hook _(yang sudah dipakai sejak Sesi 2 untuk `POST /testing/reset`)_ vs `test.extend()` — alur eksplisit **`setup → await use(value) → teardown (ctx.dispose())`**.
    2. **Diagram Isolasi (Solusi Permanen Data/State Bug di Step 6):** `BrowserContext` hanya mengisolasi **browser state** (cookies, localStorage, session) — **BUKAN** backend database! Penjelasan bagaimana header `X-Sandbox-Id` + `POST /testing/reset` + `<meta name="twe-sandbox-id">` menyinkronkan data antara `APIRequestContext` dan browser Chromium, serta alasan **`workers: 1`** dipakai sejak Sesi 1 pada static sandbox vs dynamic `sandboxId` per worker agar banyak worker paralel tidak saling menimpa.
    3. **Teori Hybrid E2E:** Mengapa _API seeding (<100ms) + Web UI verification_ menghasilkan test suite yang jauh lebih cepat, fokus, dan stabil.
  - **`20–45` — Praktek 2 Tahap (`We Do` · 25 mnt — Ramah Pemula):**
    1. **Tahap 1 (~10–12 mnt) — Hybrid E2E Pakai `{ page, request }` Bawaan:** Tanpa sintaks custom fixture dulu, langsung bangun 1 alur Hybrid E2E: `request.post('/testing/reset')` → login & seed booking bernilai tinggi (`>= Rp 500.000` → status `PENDING_APPROVAL`) lewat `request.post('/bookings')` → login `APPROVER` di Web UI `/approvals` → klik **Approve** → verifikasi toast `CONFIRMED`, status via API, dan notifikasi `BOOKING_APPROVED`.
    2. **Tahap 2 (~13–15 mnt) — Refactor ke 1 Custom Fixture Sederhana (`memberApi`):** Tunjukkan masalah duplikasi login/reset di tiap file test → ekstrak **1 fixture `memberApi`** di `fixtures/auth.fixture.ts` dengan alur `POST /testing/reset` → login Bearer → `await use(ctx)` → cleanup wajib **`await ctx.dispose()`**. **Peringatan Playwright penting:** **`playwright.request.newContext()` TIDAK mewarisi `use.extraHTTPHeaders` dari `playwright.config.ts`** — `memberApi` **wajib** meneruskan `'X-Sandbox-Id': process.env.SANDBOX_ID` secara eksplisit di dalam `newContext()` (kalau lupa, API akan seed ke sandbox `"default"` sementara browser `{ page }` membaca `'batch1-<nama>'`, sehingga tabel `/approvals` tampak kosong!). _(Pola lanjutan multi-worker `sandboxId` dinamis tersedia di branch `bonus/multi-worker-ddt` pada Reference Repo.)_
  - **`45–50` — Short Break + Quick Unblock (5 mnt).**
  - **`50–60` — Demo Ringkas GitHub Actions CI & Trace Artifact (10 mnt):**
    - Review singkat `.github/workflows/playwright.yml` (3 Secrets, `api` + `chromium`, upload HTML Report & Trace on failure).
    - **Demo 1 CI failure yang disengaja (loop `4 CI → 5 Trace → 6 Fix`):** download artifact Trace dari GitHub Actions, lalu buka di lokal dengan `npx playwright show-trace`.
  - **`60–85` — Live Demo Mentor + Mini-Latihan AI Web *Free Tier* & 6-Point Audit (25 mnt):**
    - **Callback 1 menit ke diagram 7-Step Workflow:** AI hanya mempercepat **Step 3 (ngetik kode)**; QA tetap memegang kendali penuh atas **Step 1–2** (konteks PRD & skenario) serta **Step 5–7** (debug Trace, triage bug, & audit _Trustworthy Green_).
    - Mentor share screen mendemokan prompt terstruktur (konteks PRD/API contract + rules automation) → mengaudit output AI bersama memakai **6-Point AI Code Audit Checklist** (Bagian 5).
    - **Mini-Latihan Bersama (10 mnt):** Peserta membuka **AI web *free tier*** pilihan masing-masing (ChatGPT, Gemini, atau Claude gratis — tanpa install extension/paywall), mencoba template prompt dari Handout Sesi 5 untuk 1 skenario singkat, dan menyebutkan minimal 1 temuan audit di chat/mic.
  - **`85–100` — Q&A Karier QA & Briefing Final Submission (10–15 mnt):** Diskusi realistis karier QA di era AI + konfirmasi 1 pintu Final Submission H-1 Demo Day di portal Sesi 5.
- **Output Live:** 1 alur Hybrid E2E multi-role dengan custom fixture & isolasi sandbox berjalan hijau, bedah Trace CI langsung, dan pengalaman prompt + audit kode AI *free tier* bersama.
- **PR Sesi 5 = Final Submission (1 Pintu · Submit H-1 Sesi 6 di Portal Sesi 5):**
  1. Finalisasi repo portofolio (**Web + POM Minimalis + 5 Skenario API + 1 Hybrid E2E `memberApi` (`dispose()`) + GitHub Actions CI hijau**).
  2. **Praktek AI *Free Tier* Wajib:** Generate minimal **1 test baru** (misal negative voucher/cancel/reject/wallet) memakai AI web *free tier*, audit & perbaiki kodenya dengan **6-Point AI Code Audit Checklist**, lalu tulis **catatan temuan audit singkat** (apa yang salah dari output awal AI & apa yang kamu perbaiki) di deskripsi PR / catatan submission.
  3. Lengkapi **Link CI Hijau** dan **Self-Check 5 Core Components** pada form Sesi 5.

---

### Sesi 6 — Final Project Demo Day & Lightning Code Review _(90–105 menit · 10 Peserta · Tanpa Form Submit Terpisah)_

- **Prasyarat H-1:** Peserta wajib sudah mengirim **Final Submission di halaman portal Sesi 5** (link repo GitHub, link run GitHub Actions **hijau**, dan Self-Check 5 Core Components).
- **Format Terkunci — 1 Sesi Anti-Molor (Mentor-Hosted Screen-Share):**
  - **Trik Anti-Molor:** **Mentor yang melakukan *share screen*** membuka link repo GitHub & GitHub Actions CI milik tiap peserta (yang sudah dikumpulkan H-1) — menghilangkan ~15–20 menit *dead air* perpindahan *share screen*. Peserta tinggal *unmute* dan memandu penjelasan.
  - **10 Peserta × 7 menit (70 menit bersih):**
    - `3 menit:` Walkthrough cepat struktur repo (dibangun dari nol), alur Web + API + Hybrid E2E, 1 temuan audit AI *free tier*, dan bukti GitHub Actions CI + HTML Report hijau.
    - `3 menit:` _Comprehension check_ — 2 pertanyaan langsung dari mentor seputar **5 Core Components** pada kode peserta sendiri (misal peran `dispose()`, beda web-first vs passive assertion, atau isolasi `X-Sandbox-Id`).
    - `1 menit:` Feedback spesifik & apresiasi dari mentor.
  - **15–20 menit Closing:** Refleksi perjalanan tuntas **7-Step Workflow** (dari Zona 1 manual ke penguasaan end-to-end Langkah 1 → 7), roadmap eksplorasi mandiri (`page.route()` network mocking, JSON DDT voucher, Wallet Ledger `/wallet/transactions` — contoh tersedia di branch `bonus/multi-worker-ddt`), serta preview seri berikutnya **Ngulik Maestro (Mobile Automation)** _(Coming Soon — pendaftaran terpisah)_ menggunakan backend SUT yang sama.

---

## 5. 6-Point AI Code Audit Checklist

Digunakan pada segmen **Live Demo AI Audit di Sesi 5** dan sebagai pegangan harian peserta ketika meninjau kode buatan AI atau rekan tim:

1. **Zero Hard-Coded Waits:** Tidak ada `waitForTimeout()` atau sleep manual; sinkronisasi memakai auto-waiting, web-first assertions, atau event/response nyata.
2. **Semantic Locators First:** Memprioritaskan `getByRole`, `getByLabel`, dan `getByText` — bukan XPath panjang atau CSS class rapuh yang mudah pecah saat redesign.
3. **No Blind `.first()` / `.nth()`:** Setiap target yang seharusnya unik dipersempit lewat scoping container (`.filter({ hasText })`, `getByRole('dialog')`, `getByRole('row')`), bukan menyembunyikan ambiguitas Strict Mode.
4. **Meaningful Business Assertions:** Bukan test "hijau palsu" (cuma cek HTTP `200` atau halaman terbuka), melainkan memvalidasi aturan bisnis nyata (`totalAmount`, `status`, pesan error spesifik, perubahan state).
5. **State Isolation & Cleanup:** Test tidak bergantung pada urutan eksekusi; data backend terisolasi (`X-Sandbox-Id` + reset per test) dan resource custom fixture dibersihkan (`await ctx.dispose()`).
6. **Zero Secrets & No Stale Hardcoded Dates:** Tidak ada password/token/URL privat di-hardcode ke repo, dan tanggal booking dibuat dinamis (misal helper `daysFromNow(7)`) agar test tidak rusak di masa depan.

---

## 6. Rubrik Kelulusan & Portfolio Checklist (Sesi 6 Demo Day)

Peserta dinyatakan lulus Batch 1 dan memiliki portofolio QA automation yang kredibel apabila memenuhi 4 kriteria objektif berikut:

1. **Struktur Repo dari Scratch & Kebersihan Git:** Project Playwright TypeScript dibangun dari nol (`tests/web/`, `tests/api/`, `pages/`, `helpers/`, `fixtures/`, `playwright.config.ts`), menggunakan `.env` + `.env.example`, dan **nol secret/token bocor ke Git**.
2. **Cakupan Test Suite Fundamental (Web + API + Hybrid + AI Audit):**
   - **Web UI + POM Minimalis:** Minimal 2 alur Web UI Member (positive + negative) dengan semantic locators, Strict Mode bersih, tanpa `waitForTimeout`, dan assertion eksplisit di `.spec.ts`.
   - **API Suite:** Minimal 5 skenario API (auth chaining + positive + negative/security: `401`, `403` RBAC/IDOR, `409`, `422`).
   - **Hybrid E2E Multi-Role:** Minimal 1 alur Hybrid E2E memakai custom fixture `memberApi` dengan cleanup `ctx.dispose()`, isolasi `X-Sandbox-Id`, dan `POST /testing/reset` untuk seed booking `>= Rp 500.000` via API → Approve di Web UI → verifikasi state & notifikasi.
   - **AI *Free Tier* Audit Evidence:** Minimal 1 test baru yang di-generate memakai AI web *free tier*, diaudit & diperbaiki sesuai **6-Point AI Code Audit Checklist**, lengkap dengan catatan singkat temuan audit di deskripsi PR / submission Sesi 5.
3. **CI, HTML Report & Trace Hijau:** Workflow GitHub Actions aktif menjalankan project `api` dan `chromium`, berstatus **hijau**, serta mengunggah artifact Playwright HTML Report (dan Trace saat gagal).
4. **Pemahaman Nyata 5 Core Components:** Saat _comprehension check_ di Sesi 6, peserta mampu menjelaskan sendiri cara kerja Runner, Driver, Assertions, Fixtures, dan Debugger di dalam repository miliknya.

---

## 7. Target Practice App: Space Booking SUT v2.0

Seluruh praktek live dan proyek akhir memakai aplikasi latihan full-stack mandiri **TWE Labs — Space Booking SUT v2.0** (`https://labs.testingwithekki.com`, *same-origin* API + Web UI + OpenAPI Docs):

### 2 Role Pengguna & 3 Akun Seed Default (`Password123!`)

- **`MEMBER` (`member1@twe.test` — Budi Santoso, `member2@twe.test` — Siti Rahma, saldo awal `Rp 1.000.000`):** Register/login, jelajah katalog 12 ruang, simulasi voucher, buat booking + keperluan opsional (`purpose`), pantau status "Booking Saya" + notifikasi + riwayat saldo, dan batalkan booking milik sendiri. (`member2` dipakai untuk uji IDOR `403`.)
- **`APPROVER` (`approver@twe.test` — Andi Wijaya):** Melihat dan mencari antrean booking bernilai tinggi (`PENDING_APPROVAL`), lakukan `Approve` atau `Reject` (wajib isi alasan).

### Testing Hooks & Isolasi Sandbox

- **`GET /health`**, **`GET /openapi.json`** (OpenAPI 3.0.3, v2.0.0), dan **`GET /docs`** (Swagger UI interaktif).
- **Isolasi Per Peserta / Worker:** Header `X-Sandbox-Id: <sandbox-id>` + **`POST /testing/reset`** (<100ms, khusus sandbox pemanggil) + sinkronisasi otomatis ke browser via `<meta name="twe-sandbox-id">` (mendukung juga `?sandbox=<id>` di URL untuk `sessionStorage`).

### 4 Modul Inti Backend & Bisnis (v2.0)

1. **Auth & RBAC:** Register (`201`, saldo awal `Rp 1.000.000`, email duplikat `409`), Login JWT (`200` / `401`), `GET /auth/me`, proteksi lintas sandbox (`401`) & pembatasan role (`403`).
2. **Katalog 12 Ruang (4 Kota) & Booking Engine:** 12 ruang (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`), 5 kategori, filter multi-`facility`, `sort`, paginasi server-side (`limit: 6`), validasi kapasitas/tanggal lampau/`purpose > 200` char (`422`), `bookingCode` (`BK-XXXXXX`), **anti double-booking (`409`)**, slot _back-to-back_ diizinkan, serta proteksi kepemilikan / IDOR (`403`).
3. **Voucher, Wallet Ledger & Approval State Machine:** Validasi voucher 5 skenario (`HEMAT20`, `EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`), pratinjau read-only **`POST /vouchers/preview`**, ledger mutasi saldo **`GET /wallet/transactions`**, dan **threshold approval `>= Rp 500.000`** (`totalAmount` bersih setelah diskon masuk `PENDING_APPROVAL` → `CONFIRMED` / `REJECTED`; wajib alasan `422`; rollback atomik saldo, kuota voucher & slot; invalid transition `409`).
4. **In-App Notifications:** Notifikasi otomatis untuk 5 event (`BOOKING_CONFIRMED`, `BOOKING_PENDING_APPROVAL`, `BOOKING_APPROVED`, `BOOKING_REJECTED` dengan alasan, `BOOKING_CANCELLED`), baca & tandai terbaca (`PATCH /notifications/:id/read`, IDOR `403`).

### 5 Rute Halaman Web UI Realistis (Semantic HTML Tanpa `aria-label` Sintetis)

1. **`/login` & `/register`:** Form ber-`<label>` jelas, toggle `Tampilkan password` (mengajarkan `{ exact: true }`), dan `<details>` akun demo.
2. **`/spaces`:** Katalog 12 ruang (paginasi server-side, quick city chips, filter kategori/fasilitas, sorting), grid tombol `Pesan Ruang` identik (mengajarkan `.filter({ hasText })`), serta **Slide-Over Booking Drawer (`role="dialog"`)** dengan duration quick chips, input `Keperluan Meeting`, tombol `Terapkan`/`Hapus` voucher (`POST /vouchers/preview`), dan receipt `role="status"`.
3. **`/spaces/:id`:** Detail ruang dengan `<nav aria-label="Breadcrumb">`, hero foto WebP, metadata & kebijakan pembatalan, **Slot Availability Checker** (`Cek Ketersediaan Slot` + `Cek Besok`), sticky `Pesan Ruang`, dan state `404`.
4. **`/bookings`:** KPI strip, 5 status filter tabs (`role="tablist"`), modal `Detail Booking`, modal konfirmasi pembatalan (`Ya, Batalkan`), panel `Notifikasi`, dan panel **`Riwayat Saldo`** (`GET /wallet/transactions`).
5. **`/approvals`:** Dashboard khusus `APPROVER` dengan search bar `Cari Pengajuan` (`GET /bookings?q=...`), tab `Perlu Persetujuan` / `Riwayat`, data table (`<table>`), modal `Detail Pengajuan Booking`, tombol `Approve`, serta modal `Reject` dengan validasi alasan wajib (`role="alert"`).

### Materi Bonus Eksplorasi Mandiri (Di Luar Scope Wajib 6 Sesi)

- Network Interception & Resilience Mocking (`page.route()` untuk simulasi `500` & empty state di `/spaces`, serta `page.waitForResponse()`) — catatan: biarkan `resourceType() === 'document'` lewat karena `/spaces` bersifat _same-origin_.
- Data-Driven Testing (DDT) matriks 5 voucher dari file JSON (`POST /vouchers/preview` & `POST /bookings`).
- Alur Hybrid Reject + verifikasi rollback penuh di **`Riwayat Saldo`** (`BOOKING_REFUND_REJECT`).
- Multi-worker parallel stress testing (`workers: 2+`) di slot jadwal identik lintas `X-Sandbox-Id`.

### Explicitly Out of Scope (Batch 1)

- Role `ADMIN` & panel CRUD ruang/voucher.
- Mode Bug Hunt / `X-Bug-Mode` & seeded bugs.
- Webhook delivery & verifikasi HMAC `X-TWE-Signature`.
- Upload avatar multipart (`413` / `415`).
- Refresh token rotation & `Idempotency-Key`.
