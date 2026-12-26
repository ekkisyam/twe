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
   - **Parking Lot 2 Menit:** Kalau stuck masalah lokal >2 menit, tempel screenshot error di chat Zoom/Meet/WA agar 9 peserta lain tidak terhambat; dibahas saat Break 5 menit atau lanjut dulu pakai `checkpoint/sesi-X`.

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

## 2. Cue-Sheet Sesi 1 — Build from Scratch & 5 Core Components (90 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Peta Terpadu** | Tampilkan **Slide 2 (7-Step × 5 Core Components)**. Jelaskan 5 peran pakai analogi singkat (Manajer, Tangan/Mata, Hakim, Penyiap Panggung, Black Box). |
| `05–25` | **Teori Just-in-Time + `I Do`** | Tampilkan **Slide 3 (Anatomi `npm init`)**. Jalankan `npm init playwright@latest` di folder kosong (TypeScript, `tests`, GitHub Actions: No, Install browsers: No — atau `npx playwright install chromium` yang langsung hit cache!). Bedah peran tiap file (`package.json`, `playwright.config.ts`, `.gitignore`). Hapus `example.spec.ts`. |
| `25–55` | **`We Do` (Init + Config + Test Pertama)** | Pandu peserta menyalin `playwright.config.ts` (`baseURL`, `workers: 1`, `X-Sandbox-Id: 'batch1-<nama>'`). Tulis test login valid (`member1@twe.test` → `/spaces` → filter `Jakarta` → `Ruang Merdeka`) lalu buka **`npx playwright test --ui`**. |
| `55–60` | **Break + Parking Lot** | Istirahat 5 menit; bantu peserta yang masih error instalasi / `X-Sandbox-Id`. |
| `60–65` | **Teaching Moment (Error Demo)** | **Resep Error Demo #1:** Sengaja hapus `await` di depan `page.getByRole('button', { name: 'Masuk' }).click()` atau typo heading `'Cari Ruang Rapat'`. Jalankan `--ui`, tunjukkan Timeline & Errors tab. Tutup dengan narasi: *"Barusan kita melewati 1 putaran utuh **`4 Execute → 5 Debug → 6 Fix → 4 → 7 Passed`**."* |
| `65–80` | **Mini Challenge (`You Do`)** | Peserta menulis test login gagal `401` dan assert `role="alert"`. Pilih 1–2 peserta share screen hasil `--ui`. |
| `80–90` | **Debrief & PR Sesi 1** | Jelaskan PR (Register pakai `Date.now()` **atau** Logout lewat Account Menu), deadline **H-2 malam**, dan cara tempel link commit di Portal Sesi 1. |

---

## 3. Cue-Sheet Sesi 2 — Reliable Locators, Strict Mode & Web Assertions (90 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Tampilkan 1 PR Sesi 1 paling bersih + 1 temuan umum (misal lupa `await` atau hardcode email register kena `409`). |
| `05–30` | **Teori + 2 Error Demo Strict Mode (`I Do`)** | Tampilkan **Slide 4 (Semantic Locator & Strict Mode)**. Buka DevTools → Accessibility Tree. Jalankan **2 Error Demo Nyata**: (1) `page.getByLabel('Password')` bentrok dengan `Tampilkan password` → fix `{ exact: true }`; (2) `page.getByRole('button', { name: 'Pesan Ruang' })` bentrok 6 kartu → tolak keras `.first()`, fix dengan `.filter({ hasText: 'Ruang Merdeka' })` + `getByRole('dialog')`. Jelaskan Web-First vs Passive Assertion. |
| `30–55` | **`We Do` (Reset + Booking Drawer)** | Tambahkan `beforeEach` `request.post('/testing/reset')` (jelaskan sebagai tombol reset ruang latihan pribadi). Tulis flow penuh: login → buka drawer `Ruang Merdeka` → isi tanggal dinamis `daysFromNow(7)`, `09:00`–`11:00`, 4 orang, keperluan → submit → assert receipt `CONFIRMED` & `BK-` → cek di `/bookings`. |
| `55–60` | **Break + Parking Lot** | Unblock peserta yang kena Strict Mode atau typo label. |
| `60–78` | **Mini Challenge (`You Do`)** | 1 menit cek aturan voucher `EXPIRED10` (Step 1–2), lalu tulis negative test: masukkan `EXPIRED10` → klik `Terapkan` → assert error di `drawer.getByRole('alert')` tanpa `waitForTimeout()`. 1–2 peserta share screen. |
| `78–90` | **Debrief & PR Sesi 2** | Jelaskan PR (halaman `/spaces/:id` + `Cek Besok` **atau** batal booking `Ya, Batalkan` → `CANCELLED`). Ingatkan deadline H-2 malam. |

---

## 4. Cue-Sheet Sesi 3 — Helper vs POM Minimalis, Trace Viewer & Git PR (90 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Bedah 1 PR Sesi 2 terbaik + 1 contoh jebakan (misal pemakaian `.first()` atau tanggal hardcode). |
| `05–32` | **Teori (`I Do`)** | Tampilkan **Slide 5 (Helper vs POM Minimalis & Decision Card Step 6)**. Tulis dulu `helpers/date.helper.ts` (`daysFromNow`) & `helpers/auth.helper.ts` (`loginAs`) selama ~10 mnt agar `import`/`export` terasa natural sebelum memperkenalkan `class`. Lalu jelaskan kapan `class` (`LoginPage`, `BookingDrawer`) layak dipakai dan **Aturan Emas: assertion tetap di `.spec.ts`**. |
| `32–55` | **`We Do` (Refactor + Trace Demo + PR)** | Pindahkan test ke `tests/web/`, ekstrak `LoginPage` & `BookingDrawer`. **Resep Error Demo #3 (Trace Viewer):** Sengaja ubah nama ruang jadi `'Ruang Merdeka 99'` atau pakai tanggal `'2020-01-01'` (simulasi Data Bug) → jalankan `npx playwright test --trace on` → buka Trace Viewer, bedah 4 panel (Action, DOM Snapshot, Network `422`, Console). Diskusikan 2 menit *"What if App Bug?"* (jangan ubah `expect()`!). Buat branch `feat/pom-refactor`, commit, push, dan buka PR pertama. |
| `55–60` | **Break + Parking Lot** | Bantu peserta yang tersangkut Git branch / remote auth. |
| `60–78` | **Mini Challenge (`You Do`)** | Buat 1 method baru di `BookingDrawer` atau class `BookingsPage` kecil, commit ke branch PR yang sama. |
| `78–90` | **Debrief & PR Sesi 3** | Jelaskan PR Checklist 3 Baris dan syarat refactor seluruh Web test Sesi 1–2 ke branch PR. |

---

## 5. Cue-Sheet Sesi 4 — API Testing, Multi-Project, Auth Chaining & Security (90 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & PR Spotlight** | Bedah 1 PR POM Sesi 3 paling bersih + pola umum (misal assertion nyasar ke dalam Page Object). |
| `05–30` | **Teori (`I Do`)** | Tampilkan **Slide 6 (Test Pyramid, JWT Chaining & Status Code Matrix)**. Jelaskan beda `401` (AuthN) vs `403` (RBAC vs IDOR) vs `404` vs `409` vs `422`, dan kenapa `expect(res.status()).toBe(200)` saja adalah **hijau palsu**. Tunjukkan jebakan `extraHTTPHeaders` di project `api` yang menimpa top-level `X-Sandbox-Id`! |
| `30–55` | **`We Do` (`.env` + Multi-Project + 3 API Tests)** | Install `dotenv`, buat `.env` + `.env.example`, cek `.gitignore`. Update `playwright.config.ts` dengan project `api` & `chromium`. Buka Swagger `/docs` 2 menit. Tulis bersama: (1) `GET /spaces?city=Jakarta&minCapacity=6`, (2) `POST /auth/login` → Bearer token → `POST /bookings` (assert `201`, `subtotal`, `discount`, `totalAmount`, `status`), (3) `409` double-booking. Jalankan `npx playwright test --project=api` dan bandingkan kecepatannya (~1 detik!) vs Web UI. **Error Demo #4:** Kirim token rusak → bedah `{ message, errors }`. |
| `55–60` | **Break + Parking Lot** | Unblock masalah `dotenv` / `SANDBOX_ID`. |
| `60–78` | **Mini Challenge (`You Do`)** | Peserta menulis 2 test mandiri: **`422`** (tanggal masa lalu / voucher expired) dan **`403`** (RBAC `APPROVER` buat booking **atau** IDOR `member2` intip booking `member1`). |
| `78–90` | **Debrief & Briefing PR CI (3 Secrets)** | Tunjukkan template `.github/workflows/playwright.yml` di Handout Sesi 4 + tunjukkan **Video Panduan CI 3 Menit** di portal. Tegaskan: cukup **3 GitHub Secrets** (`BASE_URL`, `SANDBOX_ID`, `MEMBER1_PASSWORD`). |

---

## 6. Cue-Sheet Sesi 5 — Fixtures, Hybrid E2E, CI Trace & Praktek AI Audit (90–105 mnt)

| Menit | Segmen | Aksi Mentor & Poin Kunci |
| :--- | :--- | :--- |
| `00–05` | **Recap & Poll Status CI** | Poll cepat di chat: siapa yang GitHub Actions-nya sudah **Hijau**? Catat 1–2 yang masih merah untuk dicek sekilas saat segmen CI. |
| `05–20` | **Teori `#4 Fixtures & Isolasi` (`I Do`)** | Tampilkan **Slide 7 (Isolasi `BrowserContext` vs Backend `X-Sandbox-Id` + Fixture Lifecycle)**. Tekankan: `BrowserContext` hanya membersihkan browser, BUKAN database! Jelaskan `setup → await use(ctx) → await ctx.dispose()` dan peringatan wajib bahwa `playwright.request.newContext()` **tidak mewarisi** `use.extraHTTPHeaders`. |
| `20–45` | **`We Do` 2 Tahap (Hybrid E2E → `memberApi`)** | **Tahap 1 (10 mnt):** Tulis Hybrid E2E pakai `{ page, request }` bawaan: reset → login Member → seed `Auditorium Sudirman` (`Rp 700.000` → `PENDING_APPROVAL`) → login `APPROVER` di UI `/approvals` → klik `Approve` → verifikasi toast + API status + notifikasi `BOOKING_APPROVED`.<br>**Tahap 2 (15 mnt):** Ekstrak duplikasi login+reset ke `fixtures/auth.fixture.ts` (`memberApi` dengan `'X-Sandbox-Id'` eksplisit + `ctx.dispose()`). **Error Demo #5 (opsional jika waktu cukup):** Hapus 1 baris `'X-Sandbox-Id'` di `newContext()` → tunjukkan tabel `/approvals` jadi kosong! Kembalikan barisnya → langsung hijau! |
| `45–50` | **Break + Quick Unblock** | Bantu peserta yang salah ketik generic `base.extend<WorkshopFixtures>`. |
| `50–60` | **Demo Trace CI Ringkas (10 mnt)** | Buka tab Actions di `ngulik-playwright-reference` (siapkan 1 run gagal yang sudah dipicu sebelum kelas agar tidak perlu menunggu 2 menit runner Ubuntu!). Unduh artifact `test-results-traces` → jalankan `npx playwright show-trace trace.zip` → lakukan triage cepat bersama. |
| `60–85` | **Live Demo AI + Mini-Latihan AI Web *Free Tier* (25 mnt)** | Tampilkan **Slide 8 (6-Point AI Code Audit Checklist)** + callback 1 menit ke 7-Step Workflow.<br>**Live Demo Mentor (12 mnt):** Gunakan AI web (ChatGPT/Gemini/Claude) dengan template prompt dari Handout Sesi 5 untuk skenario *Reject Booking + Cek Refund Wallet*. Lalu tampilkan **Diff Audit Skenario Cacat** di bawah ini supaya peserta berburu 6 pelanggaran secara interaktif.<br>**Mini-Latihan Peserta (10 mnt):** Minta peserta membuka AI web *free tier* masing-masing, jalankan template prompt untuk 1 skenario kecil (misal voucher `MIN1JT` atau `HABIS50`), lalu tulis di chat: *"Temuan audit #1 dari output AI saya: ..."* |
| `85–100` | **Q&A Karier QA & Briefing Final Submission** | Bahas realistis: QA yang dicari bukan yang cuma bisa klik *generate*, tapi yang bisa merancang skenario (Step 1–2), debug Trace (Step 5), dan mengaudit kode AI (Step 6–7). Ingatkan **Final Submission 1 Pintu di Portal Sesi 5** paling lambat **H-1 Demo Day** (repo + CI hijau + catatan audit AI + Self-Check). |

### Resep Backup: Kode "Hasil AI Mentah" dengan 5 Cacat Disengaja (Untuk Audit Interaktif Sesi 5)

Jika saat live demo output AI terlalu rapi (atau jaringan AI sedang lambat), tempel potongan ini di VS Code sebagai *fallback* audit interaktif bersama 10 peserta:

```ts
// CONTOH OUTPUT AI MENTAH (MENGANDUNG 5 PELANGGARAN AUDIT!)
test('member booking gagal voucher expired', async ({ page }) => {
  await page.goto('https://labs.testingwithekki.com/login');
  await page.locator('#email').fill('member1@twe.test');           // [Cacat #2 & #6] CSS selector + hardcode kredensial
  await page.locator('#password').fill('Password123!');
  await page.locator('.btn-primary').first().click();              // [Cacat #2 & #3] CSS class rapuh + blind .first()
  await page.waitForTimeout(3000);                                 // [Cacat #1] Hard-coded wait!

  await page.getByRole('button', { name: 'Pesan Ruang' }).first().click(); // [Cacat #3] Blind .first() bukan .filter()
  await page.getByLabel('Tanggal').fill('2025-05-01');             // [Cacat #6] Tanggal hardcode basi (masa lalu!)
  await page.getByLabel('Kode Voucher').fill('EXPIRED10');
  await page.getByRole('button', { name: 'Terapkan' }).click();
  await page.waitForTimeout(1500);                                 // [Cacat #1] Hard-coded wait lagi!

  expect(await page.getByRole('alert').isVisible()).toBe(true);    // [Cacat #4] Passive assertion + tidak cek isi pesan bisnis!
});
```

---

## 7. Cue-Sheet Sesi 6 — Demo Day & Lightning Code Review (90–105 mnt)

### Persiapan H-1 (Wajib Agar 0 Menit *Dead Air*)
- Buka seluruh link Final Submission dari portal Sesi 5 di satu jendela browser berurutan (10 tab GitHub Repo + 10 tab GitHub Actions Run hijau).
- Siapkan timer 7 menit di layar kedua (HP/stopwatch): `3:00` tanda masuk *comprehension check*, `6:00` tanda masuk feedback 1 menit.

### Alur 90–105 Menit
- **`00–05` — Pembukaan:** Jelaskan aturan main (**Mentor yang share screen**, peserta langsung unmute, jaga tempo 7 menit).
- **`05–75` — 10 × 7 Menit Lightning Demo:**
  - `0:00–3:00` Peserta memandu mentor membuka folder `tests/web`, `tests/api`, `fixtures/`, 1 test hasil audit AI, dan tab CI hijau.
  - `3:00–6:00` Mentor melontarkan **2 pertanyaan dari Bank Pertanyaan di bawah** (pilih 2 Core Component yang berbeda untuk setiap peserta agar peserta berikutnya tidak sekadar mengulang jawaban).
  - `6:00–7:00` 1 pujian spesifik + 1 saran peningkatan.
- **`75–95` — Closing:** Slide refleksi 7-Step Workflow, tunjukkan branch `bonus/multi-worker-ddt` untuk eksplorasi mandiri, foto bersama, dan teaser **Ngulik Maestro**.

### Bank Pertanyaan *Comprehension Check* (Pilih 2 per Peserta)

**#1 Test Runner (`playwright.config.ts` & CI)**
1. Di `playwright.config.ts` kamu, kenapa kita menaruh `extraHTTPHeaders: { 'X-Sandbox-Id': ... }` di top-level `use` dan **tidak** menaruh `extraHTTPHeaders` baru di dalam project `api`?
2. Kenapa kita menyetel `workers: 1` di konfigurasi Batch 1 ini, dan kapan kita boleh menaikkannya jadi `workers: 2+`?
3. Di workflow GitHub Actions kamu, apa fungsi `if: always()` pada upload `playwright-report` dibanding `if: failure()` pada `test-results-traces`?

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
