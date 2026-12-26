## Tujuan Sesi 1

Setelah sesi ini selesai, kamu mampu:
1. Memahami peta terpadu **7-Step Testing Workflow × 5 Core Components** sebagai kerangka berpikir seluruh kelas.
2. Menginisialisasi project Playwright TypeScript **dari folder kosong** dan menjelaskan peran setiap file yang terbentuk.
3. Mengonfigurasi `baseURL`, `workers: 1`, dan `X-Sandbox-Id` pribadi sejak hari pertama.
4. Menulis dan menjalankan 2 test Web pertama (login valid & login gagal `401`) di **UI Mode (`--ui`)**.

---

## Peta Terpadu: 7-Step Workflow × 5 Core Components

7 Langkah adalah proses kerja harian QA dari hulu ke hilir; **5 Core Components** adalah 5 mesin di dalam Playwright yang menjalankan Langkah 3 sampai 7:

| # | Core Component | Analogi Peran | Konsep & API Utama di Playwright | Fokus Sesi |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Test Runner** | Manajer orkestrasi & kebijakan eksekusi | `@playwright/test`, `playwright.config.ts`, `test()`, `projects`, `workers`, reporters | Sesi 1, 4, 5 |
| **2** | **Driver / Engine** | Tangan & mata browser/HTTP | `Browser`, `Page`, `Locator`, `APIRequestContext`, Auto-Waiting | Sesi 1, 2, 4 |
| **3** | **Assertions** | Hakim aturan bisnis | Web-first auto-retrying `await expect(locator)` vs passive `expect(value)` | Sesi 2, 4 |
| **4** | **Fixtures & Lifecycle** | Penyiap panggung & pembersih state | Built-in `{ page, request }`, `test.extend()`, `setup → use() → dispose()` | Sesi 5 |
| **5** | **Debugger & Observability** | Kotak hitam (*black box*) investigasi | UI Mode (`--ui`), Trace Viewer, HTML Report, CI Artifacts | Sesi 1, 3, 5 |

**Alur Eksekusi Test Pertama:** `File .spec.ts` → `#1 Test Runner` → `#2 Driver (Browser → Page)` → `#3 Assertions` → `#5 UI Mode / Report`.

---

## Inisialisasi dari Nol & Anatomi File

Jalankan di dalam folder repo `ngulik-playwright-<nama>` yang sudah kamu buat di Sesi 0:

```bash
npm init playwright@latest
```

Pilihan yang direkomendasikan saat wizard muncul:
- Bahasa: **TypeScript**
- Folder test: **`tests`**
- Tambahkan GitHub Actions workflow? **No** *(kita pasang secara sadar di Sesi 4 supaya paham isinya)*
- Install Playwright browsers? **No** *(karena Chromium sudah kita pre-cache di Sesi 0! Jika ternyata belum ter-cache, jalankan `npx playwright install chromium`)*

### Fungsi Setiap File Utama

| File / Folder | Peran Utama | Masuk Git? |
| :--- | :--- | :-: |
| `package.json` | Daftar dependensi (`@playwright/test`) & npm scripts project. | Ya |
| `package-lock.json` | Mengunci versi persis semua paket agar hasil di laptop & CI sama. | Ya |
| `playwright.config.ts` | Pusat kendali **#1 Test Runner**: `baseURL`, `workers`, browser, reporter, headers. | Ya |
| `tests/` | Tempat seluruh file skenario (`*.spec.ts`). | Ya |
| `.gitignore` | Mencegah `node_modules/`, `playwright-report/`, `test-results/`, dan `.env` ter-commit. | Ya |

> **Kenapa hanya Chromium dulu?** Di tahap belajar fundamental, mengaktifkan 1 browser (`Desktop Chrome` / Chromium) membuat eksekusi 3× lebih cepat, output terminal lebih bersih, dan tidak menghabiskan kuota internet/storage laptop.

---

## Konfigurasi `playwright.config.ts` (Sesi 1)

Hapus file contoh bawaan (`tests/example.spec.ts` dan `tests-examples/` jika ada), lalu atur `playwright.config.ts` dengan `baseURL`, `workers: 1`, dan `X-Sandbox-Id` pribadimu:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://labs.testingwithekki.com',
    extraHTTPHeaders: {
      'X-Sandbox-Id': 'batch1-<nama>', // ganti dengan sandboxId pribadimu di halaman Kelas Saya
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

> **Kenapa `workers: 1` dan `X-Sandbox-Id` sejak Sesi 1?**
> - `X-Sandbox-Id` memisahkan ruang data latihanmu dari 9 peserta lain di server yang sama.
> - `workers: 1` mencegah beberapa file test milikmu sendiri berjalan bersamaan dan saling menimpa di 1 static sandbox. Pola paralel multi-worker akan kita bedah di Sesi 5!

---

## Contoh Kode Utuh: `tests/login.spec.ts`

```ts
import { test, expect } from '@playwright/test';

test.describe('Autentikasi Member — TWE Space', () => {
  test('member bisa login valid dan melihat katalog ruang Jakarta', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    // Verifikasi redirect & halaman katalog terbuka
    await expect(page).toHaveURL(/\/spaces$/);
    await expect(page.getByRole('heading', { name: 'Cari Ruang Meeting' })).toBeVisible();

    // Filter cepat kota Jakarta
    await page.getByRole('group', { name: 'Filter cepat kota' })
      .getByRole('button', { name: 'Jakarta' })
      .click();

    await expect(page.getByRole('heading', { name: 'Ruang Merdeka' })).toBeVisible();
  });

  test('login gagal 401 menampilkan pesan error di role alert', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('SalahBanget123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('alert')).toBeVisible();
  });
});
```

### Cara Menjalankan & Membaca UI Mode

```bash
# Mode interaktif visual (wajib dicoba di Sesi 1!)
npx playwright test --ui

# Mode terminal cepat (headless)
npx playwright test

# Buka laporan HTML terakhir
npx playwright show-report
```

Saat ada error (misal salah `baseURL`, typo teks heading, atau lupa `await`), amati **Timeline**, **Before/After DOM Snapshot**, dan **Errors tab** di UI Mode. Setiap kali kamu melihat merah → inspeksi → perbaiki → hijau, kamu baru saja menyelesaikan 1 putaran utuh **`4 (Execute) → 5 (Debug) → 6 (Fix) → 4 → 7 (Passed)`**!

---

## Jebakan Umum Sesi 1 (*Common Pitfalls*)

1. **Lupa `await` di depan `page.goto()` atau `expect()`:** Test langsung lewat dan terlihat "hijau" padahal aksinya belum selesai!
2. **Menulis `page.getByLabel('Password')` tanpa `{ exact: true }`:** Playwright akan menolak karena cocok dengan 2 elemen sekaligus (input `Password` dan tombol `Tampilkan password`). Pembahasan detail Strict Mode ada di Sesi 2.
3. **Salah meletakkan `X-Sandbox-Id` atau lupa mengganti `<nama>`:** Pastikan memakai `sandboxId` milikmu sendiri dari kartu Setup Pribadi.

---

## Panduan PR Ringan Sesi 1 (20–25 menit · Deadline H-2 Malam)

Tambahkan minimal **1 test Web baru** di `tests/login.spec.ts` (atau file baru `tests/auth.spec.ts`):

- **Pilihan A — Register Akun Member Baru (`/register`):**
  - Gunakan email dinamis seperti `` `member+${Date.now()}@twe.test` `` supaya tidak kena error `409 Conflict` (email duplikat) saat test dijalankan ulang berkali-kali.
  - Isi `Nama Lengkap`, `Email`, `Password` (`{ exact: true }`), klik tombol `Daftar`, lalu pastikan redirect ke `/spaces` dan nama akun baru tampil di header.
- **Pilihan B — Logout lewat Account Menu Dropdown:**
  - Login sebagai `member1@twe.test`, klik tombol nama akun di header (`page.getByRole('button', { name: /Budi Santoso/i })`), klik `Keluar`, lalu pastikan kembali ke `/login`.

Commit perubahanmu, `git push`, cek hijau di lokal, lalu tempel link commit/repo-nya di panel pengumpulan bawah halaman ini!
