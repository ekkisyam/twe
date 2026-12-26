## Tujuan Sesi 4

Setelah sesi ini selesai, kamu mampu:
1. Memutuskan kapan skenario cukup diuji di layer **API** (<100ms, stabil) dan kapan wajib diuji di **Web UI** (*Test Pyramid*).
2. Mengelola `SANDBOX_ID`, `BASE_URL`, dan kredensial secara aman dengan `dotenv`, `.env`, `.env.example`, dan `.gitignore`.
3. Memisahkan project `api` dan `chromium` di `playwright.config.ts` tanpa terkena jebakan overwrite `extraHTTPHeaders`.
4. Melakukan **JWT Auth Chaining** (`Authorization: Bearer <token>`) dan menulis assertion bisnis + kasus negatif/keamanan (`401`, `403` RBAC & IDOR, `404`, `409`, `422`).
5. Memasang **GitHub Actions CI** dengan cukup **3 GitHub Secrets** sebagai persiapan Sesi 5.

---

## Checklist Pra-Sesi 3 Menit (Wajib Sebelum Sesi 4 Dimulai!)

1. Pastikan PR Sesi 3 sudah di-merge ke `main`, lalu jalankan: `git checkout main && git pull origin main && git checkout -b feat/api-and-ci`.
2. Install paket `dotenv` (`-D` artinya dipasang sebagai alat bantu development/testing di `package.json`):
   ```bash
   npm install -D dotenv
   ```
3. **Buat `.env` dan `.env.example` langsung di VS Code** (klik kanan area kosong panel kiri Explorer → **New File** → ketik persis `.env`). Jangan lewat Windows Explorer/Notepad!
4. **WAJIB:** Buka file **`.gitignore`** di VS Code dan **tambahkan 1 baris baru di paling bawah**: `.env`, lalu simpan. Cek `git status` — pastikan hanya `.env.example` yang muncul, sedangkan `.env` **tidak** tampil!

---

## Kamus Cepat API & CI (Khusus yang Baru Pertama Sentuh API)

- **REST API:** Jalur komunikasi data langsung ke server tanpa membuka browser (<100ms per test).
- **`GET` vs `POST`:** `GET` untuk membaca/mengambil data; `POST` untuk mengirim/membuat data baru.
- **`headers` vs `data` (Payload JSON):** `headers` ibarat amplop/kartu identitas (`X-Sandbox-Id`, `Authorization`); `data` adalah isi surat berformat JSON `{ key: value }`.
- **JWT & `Authorization: Bearer <token>`:** Login ibarat menukar KTP di resepsionis untuk mendapat kartu akses (`token`), lalu kartu itu wajib ditunjukkan lewat header `Bearer <token>` di request berikutnya.
- **AuthN vs AuthZ (`401` vs `403`):** *Authentication* (`401`) = kamu siapa / sudah login belum? *Authorization* (`403`) = kamu boleh gak? (**RBAC** = beda peran Member vs Approver; **IDOR** = beda pemilik data).
- **GitHub Actions CI:** Laptop otomatis gratis milik GitHub yang menjalankan seluruh test kamu setiap kali `git push` atau buka PR.

---

## Test Pyramid & Anti-Hijau Palsu (Step 7)

Tidak semua aturan bisnis perlu diuji lewat klik browser yang lambat:

- **Uji di Layer API (`--project=api`):** Validasi input (`422`), aturan diskon/voucher, anti double-booking (`409`), batas role RBAC & IDOR (`403`), token invalid (`401`), dan filter/paginasi katalog. Eksekusi puluhan skenario selesai dalam **< 2 detik**!
- **Uji di Layer Web UI (`--project=chromium`):** Alur kritis user lintas halaman, interaksi form/drawer/modal, pesan feedback visual (`role="status"` / `role="alert"`), dan integrasi frontend ↔ backend.

> [!IMPORTANT]
> **Anti-Hijau Palsu:** Jangan pernah berhenti di `expect(res.status()).toBe(201)` saja! Selalu validasi aturan bisnis di body JSON (`totalAmount`, `status`, `bookingCode`, `discount`, atau pesan error spesifik) supaya status **Passed** benar-benar jujur membuktikan perilaku sistem.

---

## Setup `.env`, `dotenv` & Runner Multi-Project

*(Jika sudah menjalankan Checklist Pra-Sesi di atas, kamu bisa langsung salin isi `.env` & perbarui `playwright.config.ts`.)*

Isi file **`.env`** di root repo (**pastikan `.env` sudah ditambahkan ke `.gitignore` agar tidak pernah ter-commit!**) dan buat **`.env.example`** dengan isi template tanpa secret asli (aman di-commit):

```env
# .env (JANGAN di-commit ke Git!)
BASE_URL=https://labs.testingwithekki.com
SANDBOX_ID=batch1-<nama>
MEMBER1_EMAIL=member1@twe.test
MEMBER1_PASSWORD=Password123!
MEMBER2_EMAIL=member2@twe.test
MEMBER2_PASSWORD=Password123!
APPROVER_EMAIL=approver@twe.test
APPROVER_PASSWORD=Password123!
```

Perbarui **`playwright.config.ts`** menjadi 2 project terpisah (`api` & `chromium`):

```ts
import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

// Operator '||' = pakai nilai cadangan jika env kosong ("") atau belum diset
const BASE_URL = process.env.BASE_URL || 'https://labs.testingwithekki.com';
const SANDBOX_ID = process.env.SANDBOX_ID || 'batch1-lokal';

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI), // cegah test.only() lolos ke CI
  workers: 1,
  retries: process.env.CI ? 1 : 0, // jika di CI retry 1×, jika di lokal 0×
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      'X-Sandbox-Id': SANDBOX_ID,
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'api',
      testMatch: /tests\/api\/.*\.spec\.ts/, // cocokkan semua *.spec.ts di folder tests/api/
    },
    {
      name: 'chromium',
      testMatch: /tests\/web\/.*\.spec\.ts/, // cocokkan semua *.spec.ts di folder tests/web/
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

> [!WARNING]
> **PERINGATAN PLAYWRIGHT PENTING (`extraHTTPHeaders`):**
> **Jangan** menambahkan blok `use: { extraHTTPHeaders: { Accept: 'application/json' } }` di dalam project `api`! Di Playwright, `extraHTTPHeaders` di level project **menimpa (*overwrite*)** top-level `use.extraHTTPHeaders` (bukan *merge*), sehingga header `X-Sandbox-Id` hilang diam-diam dan 10 peserta akan saling tabrakan di sandbox `"default"`. Space Booking SUT v2.0 sudah otomatis mengembalikan JSON untuk `APIRequestContext` tanpa perlu override header `Accept`.

Jalankan hanya API suite dalam hitungan detik:

```bash
npx playwright test --project=api
```

---

## Peta Status Code Negative & Security Testing

| Status | Kategori | Contoh Skenario Nyata di Space Booking SUT v2.0 |
| :-: | :--- | :--- |
| **`401`** | **AuthN** (Belum/Gagal Login) | Tanpa header `Authorization`, token rusak/salah, atau email/password salah. |
| **`403`** | **AuthZ — RBAC** | `APPROVER` mencoba `POST /bookings`, atau `MEMBER` mencoba `POST /bookings/:id/approve`. |
| **`403`** | **AuthZ — IDOR** | `member2@twe.test` mencoba `GET /bookings/:id` atau `POST /bookings/:id/cancel` milik `member1`. |
| **`404`** | **Not Found** | `GET /spaces/tidak-ada` atau `GET /bookings/bkg-fiktif`. |
| **`409`** | **State Conflict** | **Double-booking** slot waktu bersinggungan pada ruang & tanggal yang sama, atau register email duplikat. |
| **`422`** | **Validation / Business Rule** | Tanggal masa lalu, `attendees > capacity`, voucher `EXPIRED10` / `MIN1JT`, atau `reject` tanpa `reason`. |

Seluruh respon error dari SUT v2.0 memakai struktur konsisten `{ message: string, errors?: Record<string, string[]> }`.

---

## Contoh Kode `We Do`: `tests/api/bookings-api.spec.ts`

```ts
import { test, expect, type APIRequestContext } from '@playwright/test';
import { daysFromNow } from '../../helpers/date.helper';

const MEMBER1_EMAIL = process.env.MEMBER1_EMAIL || 'member1@twe.test';
const MEMBER1_PASSWORD = process.env.MEMBER1_PASSWORD || 'Password123!';
const MEMBER2_EMAIL = process.env.MEMBER2_EMAIL || 'member2@twe.test';
const MEMBER2_PASSWORD = process.env.MEMBER2_PASSWORD || 'Password123!';
const APPROVER_EMAIL = process.env.APPROVER_EMAIL || 'approver@twe.test';
const APPROVER_PASSWORD = process.env.APPROVER_PASSWORD || 'Password123!';

async function loginToken(request: APIRequestContext, email: string, password: string): Promise<string> {
  const res = await request.post('/auth/login', { data: { email, password } });
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { token: string };
  return body.token;
}

test.describe('Space Booking REST API Suite', () => {
  test.beforeEach(async ({ request }) => {
    const resetRes = await request.post('/testing/reset');
    expect(resetRes.status()).toBe(200);
  });

  test('1. Positive — GET /spaces filter kota & kapasitas', async ({ request }) => {
    const res = await request.get('/spaces?city=Jakarta&minCapacity=6');
    expect(res.status()).toBe(200);

    const body = (await res.json()) as { items: Array<{ city: string; capacity: number }> };
    expect(body.items.length).toBeGreaterThan(0);
    // for...of = periksa setiap ruang di dalam array body.items satu per satu
    for (const space of body.items) {
      expect(space.city).toBe('Jakarta');
      expect(space.capacity).toBeGreaterThanOrEqual(6);
    }
  });

  test('2. Positive — Auth chaining POST /bookings hitung diskon & status bisnis', async ({ request }) => {
    const token = await loginToken(request, MEMBER1_EMAIL, MEMBER1_PASSWORD);

    const createRes = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${token}` }, // wajib pakai backtick!
      data: {
        spaceId: 'space-jkt-merdeka', // Rp 150.000/jam × 2 jam = Rp 300.000
        date: daysFromNow(7),
        startTime: '09:00',
        endTime: '11:00',
        attendees: 4,
        purpose: 'API Contract Review',
        voucherCode: 'HEMAT20',       // diskon 20% = Rp 60.000 → total Rp 240.000
      },
    });
    expect(createRes.status()).toBe(201);

    const booking = await createRes.json();
    expect(booking.bookingCode).toMatch(/^BK-/);
    expect(booking.subtotal).toBe(300000);
    expect(booking.discount).toBe(60000);
    expect(booking.totalAmount).toBe(240000);
    expect(booking.status).toBe('CONFIRMED'); // < Rp 500.000 langsung CONFIRMED
  });

  // Latihan You Do (15 mnt) — bangun sendiri tanpa copy-paste kunci!
  test('3. Negative 422 — booking tanggal masa lalu ditolak', async ({ request }) => {
    // TODO 1: login sebagai MEMBER1 untuk dapat token
    // TODO 2: POST /bookings dengan date: '2020-01-10'
    // TODO 3: assert status 422 dan body.errors?.date bernilai truthy ('?.' = akses aman jika errors kosong)
  });
});
```

### Tabel Spesifikasi Skenario PR Sesi 4 (Bangun Sendiri di `tests/api/bookings-api.spec.ts`)

| # | Track | Endpoint & Input | Expected Status | Business Assertion Wajib |
| :-: | :--- | :--- | :---: | :--- |
| **3** | Core (`You Do`) | `POST /bookings` dengan `date: '2020-01-10'` | **`422`** | `body.errors?.date` ada (truthy) |
| **4** | Core (PR) | `GET /bookings` **tanpa** header `Authorization` | **`401`** | `body.message` tidak kosong |
| **5** | Core (PR) | 2× `POST /bookings` di `space-jkt-merdeka`, tanggal sama, jam bersinggungan (`10:00–12:00` & `11:00–13:00`) | **`409`** | Request ke-1 = `201`, request ke-2 = `409` |
| **6** | Stretch (PR) | **RBAC:** `APPROVER` coba `POST /bookings` | **`403`** | `res.status()` = `403` |
| **7** | Stretch (PR) | **IDOR:** `member1` buat booking → `member2` coba `GET /bookings/:id` milik `member1` | **`403`** | `res.status()` = `403` |

> [!TIP]
> **Rescue Protocol 60 Detik (Kalau Stuck >2 Menit Saat Live):**
> Buka [`checkpoint/sesi-4/tests/api/bookings-api.spec.ts`](https://github.com/ekkisyam/ngulik-playwright-reference/blob/checkpoint/sesi-4/tests/api/bookings-api.spec.ts) → klik **Copy raw file** → tempel ke file lokalmu → lanjut ikut kelas! *(Buka kunci jawaban PR hanya setelah mencoba sendiri dulu ya.)*

---

## Template Siap Pakai: GitHub Actions CI (Cukup 3 Secrets!)

> [!IMPORTANT]
> **[Salin-Tempel Persis — Jangan Ubah Indentasi Spasi!]**
> Di VS Code, buat folder **`.github`** *(wajib pakai titik di depan!)* → sub-folder **`workflows`** → file **`playwright.yml`**.

```yaml
name: Ngulik Playwright CI (API + Chromium)

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

jobs:
  playwright:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install Chromium only (fast CI)
        run: npx playwright install --with-deps chromium

      - name: Run API & Chromium Playwright Suites
        env:
          BASE_URL: ${{ secrets.BASE_URL }}
          SANDBOX_ID: ${{ secrets.SANDBOX_ID }}
          MEMBER1_EMAIL: member1@twe.test
          MEMBER1_PASSWORD: ${{ secrets.MEMBER1_PASSWORD }}
          MEMBER2_EMAIL: member2@twe.test
          MEMBER2_PASSWORD: Password123!
          APPROVER_EMAIL: approver@twe.test
          APPROVER_PASSWORD: Password123!
        run: npx playwright test

      - name: Upload Playwright HTML Report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 14

      - name: Upload Failure Traces
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: test-results-traces
          path: test-results/
          retention-days: 7
```

> [!NOTE]
> **Kenapa `MEMBER2_PASSWORD` & `APPROVER_PASSWORD` ditulis di YAML?** Karena keduanya adalah akun demo publik SUT agar setup Batch 1 cukup **3 Secrets** saja dulu. **Di proyek kantor sungguhan, semua password & token wajib disimpan di GitHub Secrets!**

### Urutan Wajib Memasang 3 GitHub Secrets (Ikuti Juga Video 3 Menit)

1. **Pasang 3 Secrets DULU** (sebelum `git push`!): buka repo GitHub-mu → tab **Settings** → menu kiri **Secrets and variables** → **Actions** → klik **New repository secret** 3 kali:
   - `BASE_URL` = `https://labs.testingwithekki.com`
   - `SANDBOX_ID` = `batch1-<nama>` *(gunakan `X-Sandbox-Id` milikmu!)*
   - `MEMBER1_PASSWORD` = `Password123!`
2. **Pastikan `package-lock.json` ikut ter-commit** dan **`.env` tidak muncul** di `git status`.
3. **Baru `git push`** `.github/workflows/playwright.yml` → buka tab **Actions** → klik run yang bercentang **hijau** → salin URL dari address bar browser untuk dikumpulkan! *(Kalau terlanjur push sebelum pasang secrets: buka run gagal → klik **Re-run all jobs**.)*

> [!IMPORTANT]
> **3 Penyebab CI Merah Paling Sering (Meski di Laptop Hijau!):**
> 1. **Case-sensitive filename di Ubuntu Linux:** `import { LoginPage } from '../../pages/loginPage'` jalan di Windows/macOS, tapi **gagal** di Ubuntu CI karena nama filenya `LoginPage.ts` (huruf `L` besar).
> 2. **`package-lock.json` belum di-commit:** perintah `npm ci` langsung gagal.
> 3. **Typo nama 1 dari 3 GitHub Secrets:** cek ulang ejaan `BASE_URL`, `SANDBOX_ID`, `MEMBER1_PASSWORD` (huruf besar semua + underscore).

---

## Panduan PR Sesi 4 (120–180 menit · Deadline H-2 Malam)

1. Lengkapi minimal **5 skenario API** di `tests/api/` (mencakup positive auth chaining + negative/security `401`, `403` RBAC/IDOR, `409`, dan `422`).
2. *(Disarankan agar konsisten dengan Audit #6)* Ganti kredensial hardcode di `tests/web/` (`'member1@twe.test'` / `'Password123!'`) dengan `process.env.MEMBER1_EMAIL || 'member1@twe.test'` dan `process.env.MEMBER1_PASSWORD || 'Password123!'`.
3. Pasang `.github/workflows/playwright.yml` + 3 GitHub Secrets di atas sampai tab **Actions** berstatus **hijau**.
4. Pastikan file `.env` tidak ikut ter-commit (hanya `.env.example`), lalu kumpulkan **link PR** dan **link run GitHub Actions CI hijau** di form bawah!
