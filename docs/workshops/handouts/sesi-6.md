## Selamat Sampai di Demo Day!

Selamat sudah menuntaskan perjalanan 6 minggu dari folder kosong sampai memiliki portofolio Playwright TypeScript lengkap (**Web + POM Minimalis + API + Hybrid E2E + CI Hijau + Audit Kode AI**)!

> [!NOTE]
> **Catatan Pengumpulan:** Tidak ada form pengumpulan baru di halaman Sesi 6 ini. Seluruh link repo GitHub, link run GitHub Actions CI hijau, 3 path file andalan Demo Day, bukti audit AI *free tier*, dan Self-Check 5 Core Components dikumpulkan lewat **1 pintu Final Submission di halaman Sesi 5** paling lambat **H-1 pukul 18:00 WIB** sebelum Demo Day.

---

## Format Lightning Demo Day (1 Sesi · 90–105 Menit · Anti-Molor)

Supaya ke-10 peserta mendapatkan panggung yang adil tanpa habis waktu di drama pindah *share screen*:

- **Mentor-Hosted Screen-Share:** **Mentor yang akan melakukan *share screen*** dan membuka link repo GitHub serta tab GitHub Actions CI milikmu dari Final Submission H-1. Kamu cukup *unmute* mikrofon dan langsung memandu penjelasan!
- **Alokasi 7 Menit per Peserta:**
  1. **`3 menit` — Walkthrough Cepat Portofolio:**
     - Tunjukkan struktur folder repo yang kamu bangun dari nol (`tests/web/`, `tests/api/`, `pages/`, `helpers/`, `fixtures/`).
     - Jelaskan ringkas alur Web, API, Hybrid E2E, dan **1 temuan menarik saat kamu mengaudit kode hasil AI *free tier***.
     - Tunjukkan **bukti run GitHub Actions CI hijau** lewat **Job Summary log (`X passed`)** + badge adanya artifact `playwright-report` & `test-results-traces` *(catatan: artifact CI diunduh sebagai `.zip` sehingga tidak dibuka langsung sebagai tab HTML di browser; boleh tempel screenshot HTML Report di `README.md`/PR).*
  2. **`3 menit` — *Comprehension Check* (2 Pertanyaan Langsung):**
     - Mentor akan menanyakan 2 pertanyaan singkat mengenai **5 Core Components** langsung pada baris kode di repomu sendiri.
  3. **`1 menit` — Feedback Spesifik & Apresiasi** dari mentor.
- **`15–20 menit` — Closing & Roadmap Lanjutan:** Refleksi tuntas **7-Step Workflow (Langkah 1 → 7)**, materi bonus eksplorasi mandiri, dan preview seri berikutnya **Ngulik Maestro**.

---

## Rubrik Kelulusan & Portfolio Checklist

Peserta dinyatakan **Lulus Batch 1** dan siap menjadikan repo ini sebagai portofolio QA Automation yang kredibel apabila memenuhi 4 kriteria objektif berikut:

1. **Struktur Repo dari Scratch & Kebersihan Git:**
   - Project Playwright TypeScript dibangun dari nol (`tests/web/`, `tests/api/`, `pages/`, `helpers/`, `fixtures/`, `playwright.config.ts`).
   - Memakai `.env` (di-ignore) + `.env.example` dan **nol secret/token bocor** di riwayat Git.
2. **Cakupan Test Suite Fundamental (Web + API + Hybrid + AI Audit):**
   - **Web UI + POM Minimalis:** Minimal 2 alur Web UI Member (positive + negative) memakai semantic locators, Strict Mode bersih, tanpa `waitForTimeout`, dan assertion bisnis eksplisit di `.spec.ts`.
   - **API Suite:** Minimal 5 skenario API (auth chaining + positive + negative/security: `401`, `403` RBAC/IDOR, `409`, `422`).
   - **Hybrid E2E Multi-Role:** Minimal 1 alur Hybrid E2E memakai custom fixture `memberApi` dengan cleanup `ctx.dispose()`, `X-Sandbox-Id` eksplisit, dan `POST /testing/reset`.
   - **Bukti Audit AI *Free Tier*:** Minimal 1 test baru hasil generate AI web *free tier* yang sudah diaudit memakai 6-Point Checklist lengkap dengan catatan temuan audit.
3. **CI, HTML Report & Trace Hijau:**
   - Workflow GitHub Actions aktif menjalankan project `api` & `chromium` dengan status **hijau** + upload artifact HTML Report & Trace on failure.
4. **Pemahaman Nyata 5 Core Components:**
   - Mampu menjelaskan sendiri (dengan bahasamu sendiri, bukan hafalan!) peran Runner, Driver, Assertions, Fixtures, dan Debugger di dalam kode milikmu.

> [!TIP]
> **Jika CI Masih Merah atau Perlu Pendalaman:** Tidak perlu panik — peserta yang belum memenuhi 1–2 kriteria di hari Demo Day mendapatkan status **Pending Revisi (7 Hari)** untuk melengkapi perbaikan & mengirim 1 *voice note* penjelasan 2 menit via WA/portal.

---

## Latihan Pemanasan Sebelum *Comprehension Check*

Sebelum Demo Day dimulai, pastikan kamu bisa menjawab 5 pertanyaan inti ini terhadap kode di repomu sendiri:

1. **#1 Test Runner:** Apa yang terjadi kalau kita menambahkan `extraHTTPHeaders` terpisah di project `api`? Dan kenapa kita pakai `workers: 1` pada static sandbox?
2. **#2 Driver:** Kenapa kita memilih `getByRole` + `.filter({ hasText })` daripada `.first()` atau XPath, dan kenapa kita tidak butuh `waitForTimeout()`?
3. **#3 Assertions:** Apa bedanya `await expect(locator).toBeVisible()` dengan `expect(await locator.isVisible()).toBe(true)`? Tunjukkan 1 assertion bisnismu yang bukan sekadar cek HTTP `200`.
4. **#4 Fixtures:** Jelaskan alur `setup → await use(ctx) → await ctx.dispose()` di `memberApi`, dan kenapa `'X-Sandbox-Id'` wajib dikirim eksplisit di dalam `playwright.request.newContext()`?
5. **#5 Debugger:** Jika sebuah test merah di CI, bagaimana cara mengambil Trace-nya dan membedakan apakah itu **Test Bug**, **Data/Env Bug**, atau **App Bug**?

---

## Opsional: Rapikan `README.md` Portofolio + Badge CI Hijau

Supaya repo kamu langsung menarik saat dibuka recruiter atau di LinkedIn, tempel 5 baris ini di bagian atas `README.md` repo GitHub-mu (ganti `<username>` dan `<nama>`):

```markdown
# Ngulik Playwright — Web + API + Hybrid E2E

![Playwright CI](https://github.com/<username>/space-booking-playwright-e2e/actions/workflows/playwright.yml/badge.svg)

Suite automation TypeScript dibangun dari nol: Web UI + POM minimalis, REST API (401/403 RBAC & IDOR/409/422), Hybrid E2E (`memberApi`), dan AI-audited test.
```

---

## Roadmap Eksplorasi Mandiri Setelah Lulus

> [!NOTE]
> **Catatan:** Seluruh poin di bawah murni **materi bonus setelah lulus** — **tidak** diujikan di Demo Day, jadi fokus saja pada 5 pertanyaan pemanasan di atas dulu ya!

Repo referensi menyediakan branch bonus **`bonus/multi-worker-ddt`** sebagai bahan belajar mandiri setelah Batch 1 selesai:

1. **Multi-Worker Parallel Sandbox (`workers: 2+`):** Upgrade fixture `sandboxId` menjadi dinamis per test/worker (`` `w${testInfo.parallelIndex}-${Date.now()}` ``) + override fixture **`extraHTTPHeaders`** agar banyak worker bisa menembak slot jadwal identik secara paralel tanpa pernah `409` (dan `devices['Desktop Chrome']` tetap utuh).
2. **Data-Driven Testing (DDT) Matriks 5 Voucher:** Uji seluruh matriks voucher (`HEMAT20`, `EXPIRED10`, `HABIS50`, `MIN1JT`, `TIDAKADA`) dari 1 file `data/vouchers.json` terhadap `POST /vouchers/preview` & `POST /bookings`.
3. **Hybrid Reject + Wallet Ledger Rollback:** Uji alur `APPROVER` menolak booking (`POST /bookings/:id/reject` + validasi alasan wajib `422`), lalu verifikasi refund atomik tercatat sebagai `BOOKING_REFUND_REJECT` di `GET /wallet/transactions` & panel **Riwayat Saldo**.
4. **Network Interception & Resilience Mocking (`page.route()`):** Simulasikan respons `500` atau empty list `[]` pada `/spaces` di browser untuk menguji tampilan error state (`Coba Lagi`) dan empty state — ingat untuk selalu melewatkan `route.request().resourceType() === 'document'` agar halaman SPA tetap termuat!

### Seri Berikutnya: **Ngulik Maestro (Mobile Automation)** *(Coming Soon)*

Karena kamu sudah menguasai fundamental **5 Core Components** dan **7-Step Workflow** di Web + API, langkah berikutnya menuju **Mobile Automation dengan Maestro** akan terasa jauh lebih ringan — bahkan tetap memakai backend **Space Booking SUT v2.0** yang sama! Pantau pengumuman pendaftaran terpisah di WhatsApp Group / Threads.
