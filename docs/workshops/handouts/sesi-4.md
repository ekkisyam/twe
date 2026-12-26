## Tujuan Sesi 4

Setelah sesi ini selesai, kamu mampu:
1. Memutuskan kapan skenario cukup diuji di layer **API** (<100ms, stabil) dan kapan wajib diuji di **Web UI** (*Test Pyramid*).
2. Mengelola `SANDBOX_ID`, `BASE_URL`, dan kredensial secara aman dengan `dotenv`, `.env`, `.env.example`, dan `.gitignore`.
3. Memisahkan project `api` dan `chromium` di `playwright.config.ts` tanpa terkena jebakan overwrite `extraHTTPHeaders`.
4. Melakukan **JWT Auth Chaining** (`Authorization: Bearer <token>`) dan menulis assertion bisnis + kasus negatif/keamanan (`401`, `403` RBAC & IDOR, `404`, `409`, `422`).
5. Memasang **GitHub Actions CI** dengan cukup **3 GitHub Secrets** sebagai persiapan Sesi 5.

---

## Test Pyramid & Anti-Hijau Palsu (Step 7)

Tidak semua aturan bisnis perlu diuji lewat klik browser yang lambat:

- **Uji di Layer API (`--project=api`):** Validasi input (`422`), aturan diskon/voucher, anti double-booking (`409`), batas role RBAC & IDOR (`403`), token invalid (`401`), dan filter/paginasi katalog. Eksekusi puluhan skenario selesai dalam **< 2 detik**!
- **Uji di Layer Web UI (`--project=chromium`):** Alur kritis user lintas halaman, interaksi form/drawer/modal, pesan feedback visual (`role="status"` / `role="alert"`), dan integrasi frontend ↔ backend.

> **Anti-Hijau Palsu:** Jangan pernah berhenti di `expect(res.status()).toBe(201)` saja! Selalu validasi aturan bisnis di body JSON (`totalAmount`, `status`, `bookingCode`, `discount`, atau pesan error spesifik) supaya status **Passed** benar-benar jujur membuktikan perilaku sistem.

---

## Setup `.env`, `dotenv` & Runner Multi-Project

Install `dotenv`:

```bash
npm install -D dotenv
```

Buat file **`.env`** di root repo (pastikan `.env` terdaftar di **`.gitignore`** agar **tidak pernah** ter-commit!) dan **`.env.example`** (aman di-commit sebagai template):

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

const BASE_URL = process.env.BASE_URL ?? 'https://labs.testingwithekki.com';
const SANDBOX_ID = process.env.SANDBOX_ID ?? 'batch1-lokal';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  retries: process.env.CI ? 1 : 0,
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
      testMatch: /tests\/api\/.*\.spec\.ts/,
    },
    {
      name: 'chromium',
      testMatch: /tests\/web\/.*\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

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

## Contoh Kode Utuh: `tests/api/bookings-api.spec.ts`

```ts
import { test, expect, type APIRequestContext } from '@playwright/test';
import { daysFromNow } from '../../helpers/date.helper';

const MEMBER1_EMAIL = process.env.MEMBER1_EMAIL ?? 'member1@twe.test';
const MEMBER1_PASSWORD = process.env.MEMBER1_PASSWORD ?? 'Password123!';
const MEMBER2_EMAIL = process.env.MEMBER2_EMAIL ?? 'member2@twe.test';
const MEMBER2_PASSWORD = process.env.MEMBER2_PASSWORD ?? 'Password123!';
const APPROVER_EMAIL = process.env.APPROVER_EMAIL ?? 'approver@twe.test';
const APPROVER_PASSWORD = process.env.APPROVER_PASSWORD ?? 'Password123!';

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
    for (const space of body.items) {
      expect(space.city).toBe('Jakarta');
      expect(space.capacity).toBeGreaterThanOrEqual(6);
    }
  });

  test('2. Positive — Auth chaining POST /bookings hitung diskon & status bisnis', async ({ request }) => {
    const token = await loginToken(request, MEMBER1_EMAIL, MEMBER1_PASSWORD);

    const createRes = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${token}` },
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

  test('3. Negative 401 — akses GET /bookings tanpa token ditolak', async ({ request }) => {
    const res = await request.get('/bookings');
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.message).toBeTruthy();
  });

  test('4. Negative 409 — double-booking slot bersinggungan ditolak', async ({ request }) => {
    const token = await loginToken(request, MEMBER1_EMAIL, MEMBER1_PASSWORD);
    const bookingDate = daysFromNow(8);

    const first = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        spaceId: 'space-jkt-merdeka',
        date: bookingDate,
        startTime: '10:00',
        endTime: '12:00',
        attendees: 3,
      },
    });
    expect(first.status()).toBe(201);

    const clash = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        spaceId: 'space-jkt-merdeka',
        date: bookingDate,
        startTime: '11:00',
        endTime: '13:00',
        attendees: 3,
      },
    });
    expect(clash.status()).toBe(409);
  });

  test('5. Negative 422 — booking tanggal masa lalu ditolak', async ({ request }) => {
    const token = await loginToken(request, MEMBER1_EMAIL, MEMBER1_PASSWORD);

    const res = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        spaceId: 'space-jkt-merdeka',
        date: '2020-01-10',
        startTime: '09:00',
        endTime: '11:00',
        attendees: 2,
      },
    });
    expect(res.status()).toBe(422);
    const body = await res.json();
    expect(body.errors?.date).toBeTruthy();
  });

  test('6. Security 403 — RBAC (APPROVER buat booking) & IDOR (member2 intip member1)', async ({ request }) => {
    const member1Token = await loginToken(request, MEMBER1_EMAIL, MEMBER1_PASSWORD);
    const member2Token = await loginToken(request, MEMBER2_EMAIL, MEMBER2_PASSWORD);
    const approverToken = await loginToken(request, APPROVER_EMAIL, APPROVER_PASSWORD);

    // RBAC: APPROVER tidak boleh POST /bookings
    const rbacRes = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${approverToken}` },
      data: {
        spaceId: 'space-jkt-merdeka',
        date: daysFromNow(9),
        startTime: '09:00',
        endTime: '10:00',
        attendees: 2,
      },
    });
    expect(rbacRes.status()).toBe(403);

    // IDOR: member1 buat booking → member2 tidak boleh akses detailnya
    const created = await request.post('/bookings', {
      headers: { Authorization: `Bearer ${member1Token}` },
      data: {
        spaceId: 'space-jkt-merdeka',
        date: daysFromNow(9),
        startTime: '13:00',
        endTime: '14:00',
        attendees: 2,
      },
    });
    expect(created.status()).toBe(201);
    const { id } = (await created.json()) as { id: string };

    const idorRes = await request.get(`/bookings/${id}`, {
      headers: { Authorization: `Bearer ${member2Token}` },
    });
    expect(idorRes.status()).toBe(403);
  });
});
```

---

## Template Siap Pakai: GitHub Actions CI (Cukup 3 Secrets!)

Simpan file ini persis di **`.github/workflows/playwright.yml`**:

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

### Cara Memasang 3 GitHub Secrets (Ikuti juga Video 3 Menit di Atas)

1. Buka repo GitHub-mu → tab **Settings** → menu kiri **Secrets and variables** → **Actions**.
2. Klik **New repository secret** dan tambahkan **3 secret saja**:
   - `BASE_URL` = `https://labs.testingwithekki.com`
   - `SANDBOX_ID` = `batch1-<nama>` *(gunakan `X-Sandbox-Id` milikmu!)*
   - `MEMBER1_PASSWORD` = `Password123!`
3. Commit & push `.github/workflows/playwright.yml` → buka tab **Actions** → pastikan workflow berjalan dan berstatus **hijau (centang)**!

---

## Panduan PR Sesi 4 (30–35 menit · Deadline H-2 Malam)

1. Lengkapi minimal **5 skenario API** di `tests/api/` (mencakup positive auth chaining + negative/security `401`, `403` RBAC/IDOR, `409`, dan `422`).
2. Pasang `.github/workflows/playwright.yml` + 3 GitHub Secrets di atas sampai tab **Actions** berstatus **hijau**.
3. Pastikan file `.env` tidak ikut ter-commit (hanya `.env.example`), lalu kumpulkan **link PR** dan **link run GitHub Actions CI hijau** di form bawah!
