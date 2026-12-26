# Mentor Runbook & Cue-Sheet — Ngulik Playwright Batch 1

> **Panduan Eksekusi Live untuk Solo Mentor**  
> Selaras 100% dengan [Blueprint Kurikulum](./ngulik-playwright-curriculum.md), Handout `docs/workshops/handouts/sesi-0..6.md`, dan Reference Repo `ekkisyam/ngulik-playwright-reference`.

---

## 0. Checklist Pra-Sesi (15 Menit Sebelum Go Live)

1. **Tampilan Layar:** Zoom editor VS Code ke font **18pt** (`Cmd + =`), matikan notifikasi OS (*Do Not Disturb*), tutup tab pribadi.
2. **Tab Siap Buka:**
   - Deck Mini Diagram Inti (`docs/workshops/core-diagrams/index.html`) — arahkan ke slide sesi hari ini.
   - SUT Labs (`https://labs.testingwithekki.com`) & Swagger (`/docs`).
   - Portal Admin (`/admin/workshops/ngulik-playwright-batch-1`) — pastikan sesi hari ini sudah diubah statusnya ke **`PUBLISHED`**.
   - **PR Spotlight (Sesi 2–5):** 1 PR terbaik + 1 contoh error berulang sudah terbuka di tab browser.
3. **Verifikasi Cepat Server:** Jalankan `curl -s https://labs.testingwithekki.com/health` → pastikan `{"status":"ok"}`.
4. **Rekaman Aktif:** Pastikan tombol **Record** di Google Meet / Zoom menyala sejak menit `00:00` (untuk upload ke YouTube Unlisted).
5. **Aturan Kelas yang Diulang Ringkas:**
   - **Parking Lot 2 Menit:** Kalau stuck masalah lokal >2 menit, tempel screenshot error di chat Zoom/Meet/WA agar 9 peserta lain tidak terhambat; dibahas saat Break 5 menit atau pakai **Rescue Protocol raw-file `checkpoint/sesi-X`** (jangan `git clone` repo mentor).
6. **SOP Akses Portal Sesi 0 (`SHORTLISTED` Readiness Gate 48 Jam):**
   - Portal hanya menerima enrollment berstatus `ACTIVE` / `GRADUATED` (tidak ada status `SHORTLISTED`). **Prosedur standar:** enroll sementara 13–15 kandidat shortlist sebagai `ACTIVE` selama 48 jam agar mereka bisa menonton Video 1 & mengirim bukti repo di Sesi 0; setelah 48 jam, pertahankan 10 peserta lolos sebagai `ACTIVE` dan ubah non-qualifier menjadi `REVOKED` / waitlist Batch 2. *(Alternatif ringan: kumpulkan bukti Readiness Gate lewat WA sebelum meng-enroll tepat 10 peserta `ACTIVE`.)*

---

## 1. Cue-Sheet Sesi 0 — Onboarding & Drop-in Setup Clinic (30–45 mnt · H-3)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Pembukaan & Framing 2-Zona** | Tampilkan **Slide 1 (7-Step Workflow)**. Tekankan: *"Zona 1 (baca PRD & rancang skenario) sudah jadi keahlian kalian tiap hari. 6 minggu ini kita menerjemahkan itu ke Zona 2."* |
| `05–15` | **Drop-in Readiness Gate + Pre-Cache Chromium** | Cek siapa yang masih error `node -v`, PowerShell `ExecutionPolicy` Windows (`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` / Git Bash), atau `git push`. Minta semua peserta menjalankan **`npx playwright@latest install chromium`** di terminal luar project sekarang juga (tunjukkan bahwa **belum** `npm init playwright@latest`). |
| `15–30` | **Tur Live Space Booking SUT v2.0** | Buka `https://labs.testingwithekki.com` → login `member1@twe.test` → tunjukkan katalog 12 ruang, Booking Drawer, `/bookings` + Riwayat Saldo → buka `approver@twe.test` di jendela Incognito → tunjukkan `/approvals` → buka `/docs` Swagger → tunjukkan footer `Sandbox:` dan jelaskan `X-Sandbox-Id`. |
| `30–35` | **Micro-Exercise Step 1 → Step 2** | Tanyakan ke chat: *"Kalau booking >= Rp 500.000 butuh approval, sebutkan 1 skenario positive & 1 negative yang wajib kita uji!"* Validasi 2–3 jawaban peserta. |
| `35–40` | **Penutup & Handout JS/TS** | Tunjukkan halaman Portal Kelas Saya (`/id/kelas-saya`), lokasi `X-Sandbox-Id` masing-masing, link **Video Setup ~5 mnt**, dan Handout JS/TS Basics (opsional latihan `/id/practice`). |

---

## 2. Cue-Sheet Sesi 1 — Build from Scratch & 5 Core Components (90–105 mnt · incl. 15 mnt buffer)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Peta Terpadu** | Tampilkan **Slide 1 & Slide 2 (7-Step × 5 Core Components)**. Jelaskan 5 peran pakai analogi singkat (Manajer, Tangan/Mata, Hakim, Penyiap Panggung, Black Box). |
| `05–25` | **Teori Just-in-Time + `I Do`** | Tampilkan **Slide 3 (Anatomi `npm init`)**. Ingatkan peserta: **STOP & pilih `false` (No)** saat ditanya `Install Playwright browsers?`! Jalankan `npm init playwright@latest` di folder kosong (TypeScript, `tests`, GitHub Actions: No, Install browsers: `false`). Bedah peran tiap file (`package.json`, `playwright.config.ts`, `.gitignore` — catat `.env` baru ditambah di Sesi 4). Hapus `example.spec.ts`. |
| `25–55` | **`We Do` (Init + Config + Test Pertama)** | Pandu peserta menyalin `playwright.config.ts` (`baseURL`, `workers: 1`, `X-Sandbox-Id: 'batch1-<nama>'`). Tulis test login valid (`member1@twe.test` → `/spaces` → filter `Jakarta` → `Ruang Merdeka`) lalu buka **`npx playwright test --ui`**. |
| `55–60` | **Break + Parking Lot** | Istirahat 5 menit; bantu peserta yang masih error instalasi / `X-Sandbox-Id`. |
| `60–65` | **Teaching Moment (Error Demo)** | **Resep Error Demo #1:** Sengaja hapus `await` di depan `page.getByRole('button', { name: 'Masuk' }).click()` atau typo heading `'Cari Ruang Rapat'`. Jalankan `--ui`, tunjukkan Timeline & Errors tab. Tutup dengan narasi: *"Barusan kita melewati 1 putaran utuh **`4 Execute → 5 Debug → 6 Fix → 4 → 7 Passed`**."* |
| `65–80` | **Mini Challenge (`You Do`)** | Peserta menulis test login gagal `401` dan assert `role="alert"`. Pilih 1–2 peserta share screen hasil `--ui`. |
| `80–90` | **Debrief & PR Sesi 1** | Jelaskan PR (Register pakai `Date.now()` **atau** Logout lewat Account Menu), deadline **H-2 malam**, dan cara tempel link commit di Portal Sesi 1. |

---

## 3. Cue-Sheet Sesi 2 — Reliable Locators, Strict Mode & Web Assertions (90–105 mnt · incl. 15 mnt buffer)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Tampilkan 1 Tugas Ringan Sesi 1 paling bersih + 1 temuan umum (misal lupa `await` atau hardcode email register kena `409`). |
| `05–30` | **Teori + Pick Locator + 2 Error Demo Strict Mode (`I Do`)** | Tampilkan **Slide 4 (Semantic Locator, 6 Actionability Checks & Strict Mode)**. Demo **Pick Locator** di `--ui` (20 detik!). Jalankan **2 Error Demo Nyata**: (1) `page.getByLabel('Password')` bentrok dengan `Tampilkan password` → fix `{ exact: true }`; (2) `page.getByRole('button', { name: 'Pesan Ruang' })` bentrok 6 kartu → tolak keras `.first()`, fix dengan `.filter({ hasText: 'Ruang Merdeka' })` + `getByRole('dialog')`. Jelaskan Web-First vs Passive Assertion. |
| `30–55` | **`We Do` (Reset + Booking Drawer)** | Tambahkan `beforeEach` `request.post('/testing/reset')` (jelaskan sebagai tombol reset ruang latihan pribadi). Tulis flow penuh: login → buka drawer `Ruang Merdeka` → isi tanggal dinamis `daysFromNow(7)`, `09:00`–`11:00`, 4 orang, keperluan → submit → assert receipt `CONFIRMED` & `BK-` → cek di `/bookings`. |
| `55–60` | **Break + Parking Lot** | Unblock peserta yang kena Strict Mode atau typo label. |
| `60–78` | **Mini Challenge (`You Do`)** | 1 menit cek aturan voucher `EXPIRED10` (Step 1–2), lalu tulis negative test: masukkan `EXPIRED10` → klik `Terapkan` → assert error di `drawer.getByRole('alert')` tanpa `waitForTimeout()`. 1–2 peserta share screen. |
| `78–90` | **Debrief & PR Sesi 2** | Jelaskan PR (halaman `/spaces/:id` + `Cek Besok` **atau** batal booking `Ya, Batalkan` → `CANCELLED`). Ingatkan deadline H-2 malam. |

---

## 4. Cue-Sheet Sesi 3 — Helper vs POM Minimalis, Trace Viewer & Git PR (90–105 mnt · incl. 15 mnt buffer)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Bedah 1 Tugas Ringan Sesi 2 terbaik + 1 contoh jebakan (misal pemakaian `.first()` atau tanggal hardcode). |
| `05–32` | **Teori (`I Do`)** | Tampilkan **Slide 5 (Helper vs POM Minimalis & Decision Card Step 6)**. Tunjukkan `helpers/date.helper.ts` (`daysFromNow`) & `helpers/auth.helper.ts` (`loginAs`) selama ~10 mnt agar `import`/`export` terasa natural sebelum memperkenalkan `class`. Lalu jelaskan **Aturan Emas: assertion tetap di `.spec.ts`**. |
| `32–55` | **`We Do` (Refactor Ringkas + Trace Demo + PR)** | Pindahkan test ke `tests/web/`, ekstrak **`daysFromNow` + `LoginPage.ts` saja** saat live *(biarkan `BookingDrawer.ts` untuk `You Do`/PR agar tidak overrun!)*. **Resep Error Demo #3 (Trace Viewer):** Sengaja pakai tanggal `'2020-01-01'` → `npx playwright test --trace on` → `show-report` → klik nama test → gulir ke **Traces**. Diskusikan 2 menit *"What if App Bug?"*. Buat branch `feat/pom-refactor`, commit, push, dan buka PR pertama. |
| `55–60` | **Break + Parking Lot** | Bantu peserta yang tersangkut Git branch / relative import `../../`. |
| `60–78` | **Mini Challenge (`You Do`)** | Ekstrak `pages/BookingDrawer.ts` (atau tambah 1 method baru) dan commit ke branch PR yang sama. |
| `78–90` | **Debrief & PR Sesi 3** | Jelaskan PR Checklist 3 Baris + **ingatkan wajib Merge PR Sesi 3 → `git checkout main && git pull` sebelum Sesi 4!** |

---

## 5. Cue-Sheet Sesi 4 — API Testing, Multi-Project, Auth Chaining & Security (90–105 mnt · incl. 15 mnt buffer)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & Cek Pra-Sesi** | Bedah 1 PR POM Sesi 3 terbaik + cek cepat: **sudah merge PR Sesi 3 & `dotenv` + `.env` + `.gitignore` beres?** |
| `05–30` | **Teori (`I Do`)** | Tampilkan **Slide 6 (Test Pyramid, JWT Chaining & Status Code Matrix)**. Jelaskan beda `401` vs `403` (RBAC vs IDOR) vs `404` vs `409` vs `422`, dan kenapa `expect(res.status()).toBe(200)` saja adalah **hijau palsu**. Tunjukkan jebakan `extraHTTPHeaders` di project `api`! |
| `30–55` | **`We Do` (Multi-Project + 2 API Tests Inti)** | Update `playwright.config.ts` (`api` & `chromium`, pakai `\|\|`). Buka Swagger `/docs` 2 menit. Tulis bersama **2 API test inti saja**: (1) `GET /spaces?city=Jakarta&minCapacity=6`, (2) `POST /auth/login` → Bearer token → `POST /bookings` (`201`, `subtotal`, `discount`, `totalAmount`, `status`). Jalankan `npx playwright test --project=api` (~1 detik!). **Error Demo #4:** Kirim token rusak → bedah `{ message, errors }`. |
| `55–60` | **Break + Parking Lot** | Unblock masalah `dotenv` / `.gitignore` / `SANDBOX_ID`. |
| `60–78` | **Mini Challenge (`You Do`)** | Peserta menulis **1 negative test** inti: **`422`** (tanggal masa lalu `2020-01-10`). *(401, 409, & 403 RBAC/IDOR dilanjutkan di PR memakai tabel spesifikasi di Handout Sesi 4!)* |
| `78–90` | **Debrief & Briefing PR CI (3 Secrets)** | Tunjukkan template `.github/workflows/playwright.yml` + **Video Panduan CI 3 Menit (`BONUS_VIDEO`)** di portal. Ingatkan urutan: **3 Secrets DULU → commit `package-lock.json` → baru `git push`**, plus jebakan case-sensitive Ubuntu CI. |

---

## 6. Cue-Sheet Sesi 5 — Fixtures, Hybrid E2E, CI Trace & Praktek AI Audit (90–105 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & Poll Status CI** | Poll cepat di chat: siapa yang GitHub Actions-nya sudah **Hijau**? Catat 1–2 yang masih merah untuk dicek sekilas saat segmen CI. |
| `05–20` | **Teori `#4 Fixtures & Isolasi` (`I Do`)** | Tampilkan **Slide 7 (Isolasi `BrowserContext` vs Backend `X-Sandbox-Id` + Fixture Lifecycle)**. Tekankan: `BrowserContext` hanya membersihkan browser, BUKAN database! Jelaskan `setup → await use(ctx) → await ctx.dispose()` dan peringatan wajib bahwa `playwright.request.newContext()` **tidak mewarisi** `use.extraHTTPHeaders`. |
| `20–45` | **`We Do` (`memberApi` + Hybrid E2E — Dirampingkan)** | Tunjukkan perbandingan diff **3 menit** antara `{ page, request }` (banyak boilerplate) vs `{ page, memberApi }`. Sediakan `ApprovalsPage.ts` sebagai snippet siap pakai, lalu fokus menulis `fixtures/auth.fixture.ts` (`'X-Sandbox-Id'` eksplisit + `ctx.dispose()`) dan `hybrid-approval.spec.ts` (`Auditorium Sudirman` `Rp 700.000` → `Approve` di UI → API status + notifikasi). **Error Demo #5 (opsional):** Hapus 1 baris `'X-Sandbox-Id'` di `newContext()` → tabel `/approvals` kosong! |
| `45–50` | **Break + Quick Unblock** | Bantu peserta yang salah ketik generic `base.extend<WorkshopFixtures>` atau salah auto-import dari `'@playwright/test'`. |
| `50–60` | **Demo Trace CI Ringkas (10 mnt)** | Buka tab Actions di `ngulik-playwright-reference` (siapkan 1 run gagal pra-kelas). Unduh artifact `test-results-traces` → buka via `https://trace.playwright.dev` (drag & drop) atau `npx playwright show-trace` → triage cepat bersama. |
| `60–85` | **Live Demo AI + Interactive Audit Challenge (25 mnt)** | Tampilkan **Slide 8 (6-Point AI Code Audit Checklist)** + **Guardrail Privasi #0** (jangan paste `.env`/token/PRD kantor ke AI web gratis!).<br>**Live Demo Mentor (12 mnt):** Demo prompt ber-konteks memakai **Mini Context Pack 15 baris** dari Handout Sesi 5.<br>**Interactive Audit Challenge (10 mnt):** Tampilkan kode AI mentah di bawah ini (**6 cacat disengaja** termasuk absennya reset state) agar 10 peserta berburu & menuliskan **2 temuan + perbaikannya** di chat! *(Generate mandiri di AI web free tier + wajib `npx playwright test` dikerjakan saat PR Sesi 5.)* |
| `85–100` | **Q&A Karier QA & Briefing Final Submission** | Bahas realistis peran QA di era AI. Ingatkan **Final Submission 1 Pintu di Portal Sesi 5** cutoff **H-1 pukul 18:00 WIB** (repo + 3 path file andalan + CI hijau + catatan audit AI + 5 Self-Check wajib). |

### Resep Backup: Kode "Hasil AI Mentah" dengan 6 Cacat Disengaja (Untuk Audit Interaktif Sesi 5)

Gunakan potongan ini di VS Code untuk **Interactive Audit Challenge 10 menit** (mencakup seluruh **6 poin** Audit Checklist + 1 halusinasi label Inggris khas AI free tier!):

```ts
// CONTOH OUTPUT AI MENTAH (MENGANDUNG 6 PELANGGARAN AUDIT!)
test('member booking gagal voucher expired', async ({ page }) => {
  // [Cacat #5] Tidak ada POST /testing/reset atau isolasi state sebelum test dimulai!
  await page.goto('https://labs.testingwithekki.com/login');
  await page.locator('#email').fill('member1@twe.test');           // [Cacat #2 & #6] CSS selector + hardcode kredensial
  await page.locator('#password').fill('Password123!');
  await page.locator('.btn-primary').first().click();              // [Cacat #2 & #3] CSS class rapuh + blind .first()
  await page.waitForTimeout(3000);                                 // [Cacat #1] Hard-coded wait!

  await page.getByRole('button', { name: 'Pesan Ruang' }).first().click(); // [Cacat #3] Blind .first() bukan .filter()
  await page.getByLabel('Tanggal').fill('2025-05-01');             // [Cacat #6] Tanggal hardcode basi (masa lalu!)
  await page.getByLabel('Kode Voucher').fill('EXPIRED10');
  await page.getByRole('button', { name: 'Apply Voucher' }).click(); // [Halusinasi AI] Label asli di SUT adalah 'Terapkan'!
  await page.waitForTimeout(1500);                                 // [Cacat #1] Hard-coded wait lagi!

  expect(await page.getByRole('alert').isVisible()).toBe(true);    // [Cacat #4] Passive assertion + tidak cek isi pesan bisnis!
});
```

---

## 7. Cue-Sheet Sesi 6 — Demo Day & Lightning Code Review (90–105 mnt)

### Persiapan H-1 (Cutoff Tegas Pukul 18:00 WIB)
- Verifikasi semua link Final Submission dari portal Sesi 5 **H-1 pukul 18:00 WIB**. Kirim pengingat ke peserta yang CI-nya masih merah.
- Buka **3 file andalan** masing-masing peserta + tab **GitHub Actions Job Summary log** (`X passed` + badge artifact `playwright-report`). *(Catatan: artifact `.zip` tidak bisa dibuka langsung sebagai halaman HTML di tab browser — jangan klik download saat live!)*
- Siapkan timer visual on-screen: `3:00` tanda masuk *comprehension check*, `6:00` tanda masuk feedback 1 menit.

### Contingency Matrix (Scaling & Fallback)
| Kondisi | Aturan Eksekusi |
| :--- | :--- |
| **8–10 presenter hadir** | `7 menit/orang` (56–70 mnt) + Closing `15 mnt` (total ~90–105 mnt termasuk transisi ~1 mnt/orang). |
| **≤ 7 presenter hadir** | `10 menit/orang` + tambah 1 pertanyaan *peer Q&A* antar peserta + Closing `20 mnt`. |
| **Mic/koneksi peserta bermasalah** | Geser ke slot terakhir; jika masih gagal, lakukan *comprehension check* lewat chat teks. |
| **CI masih merah / gagal 1 pertanyaan** | Beri status **Pending Revisi (7 Hari)** untuk perbaiki CI & kirim *voice note* penjelasan 2 mnt di WA/portal. |

### Alur 90–105 Menit
- **`00–05` — Pembukaan:** Jelaskan aturan main (**Mentor yang share screen**, peserta langsung unmute, jaga tempo).
- **`05–80` — Lightning Demo (10 × 7 mnt + ~5–10 mnt transisi):**
  - `0:00–3:00` Peserta memandu mentor membuka 3 file andalan + tab CI Job Summary hijau.
  - `3:00–6:00` Mentor melontarkan **2 pertanyaan dari Bank Pertanyaan di bawah** (pilih Core Component berbeda antar peserta).
  - `6:00–7:00` 1 pujian spesifik + 1 saran peningkatan.
- **`80–95` — Closing:** Slide refleksi 7-Step Workflow, tunjukkan branch `bonus/multi-worker-ddt` + tips badge CI README, foto bersama, dan teaser **Ngulik Maestro**.

### Bank Pertanyaan *Comprehension Check* (Pilih 2 per Peserta)

**#1 Test Runner (`playwright.config.ts` & CI)**
1. Di `playwright.config.ts` kamu, kenapa kita menaruh `extraHTTPHeaders: { 'X-Sandbox-Id': ... }` di top-level `use` dan **tidak** menaruh `extraHTTPHeaders` baru di dalam project `api`?
2. Kenapa kita menyetel `workers: 1` di konfigurasi Batch 1 ini, dan kapan kita boleh menaikkannya jadi `workers: 2+`?
3. Di workflow GitHub Actions kamu, **kenapa** kita selalu mengunggah HTML Report (`playwright-report`) di setiap run, sedangkan Trace hanya diunggah saat test gagal?

**#2 Driver (Locators, Auto-Wait & `APIRequestContext`)**
4. Di file test Web kamu, kenapa kamu menulis `getByLabel('Password', { exact: true })` atau `.filter({ hasText: 'Ruang Merdeka' })` alih-alih `.first()`?
5. Tanpa `waitForTimeout()`, bagaimana Playwright tahu sebuah tombol sudah benar-benar siap diklik saat halaman sedang loading?
6. Kenapa skenario `403` RBAC/IDOR dan `409` double-booking kita uji di layer API (`--project=api`) dan bukan lewat klik browser?

**#3 Assertions (Web-First & Anti-Hijau Palsu)**
7. Apa bahayanya menulis `expect(await locator.isVisible()).toBe(true)` dibanding `await expect(locator).toBeVisible()`?
8. Tunjukkan 1 test API di repomu — selain cek `res.status()`, aturan bisnis apa yang dibuktikan supaya tidak jadi *hijau palsu*?

**#4 Fixtures & Test Isolation**
9. Jelaskan urutan eksekusi `setup → await use(memberCtx) → await memberCtx.dispose()` di `fixtures/auth.fixture.ts` kamu — apa risikonya kalau lupa `dispose()`?
10. Kenapa di dalam `memberApi` kita tetap harus menuliskan `'X-Sandbox-Id'` secara eksplisit di `playwright.request.newContext()`, padahal sudah tertulis di `playwright.config.ts`?
11. Kalau Playwright sudah membuat `BrowserContext` baru di setiap test, kenapa kita masih butuh `POST /testing/reset` dan `X-Sandbox-Id`?

**#5 Debugger, Triage & AI Audit**
12. Misal besok test CI kamu tiba-tiba gagal merah — sebutkan langkah membuka Trace-nya dan bagaimana cara membedakan apakah itu **Test Bug**, **Data/Env Bug**, atau **App Bug**?
13. Dari test yang kamu generate memakai AI *free tier* di PR Sesi 5, bagian apa yang awalnya salah/lemah dari AI dan bagaimana kamu memperbaikinya?
