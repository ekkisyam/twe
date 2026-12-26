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

Pastikan di barisan teks terminal VS Code kamu sudah berada di dalam folder `space-booking-playwright-e2e` yang dibuat di Sesi 0 (`File → Open Folder`), lalu jalankan:

```bash
npm init playwright@latest
```

> [!CAUTION]
> **STOP — JANGAN LANGSUNG TEKAN ENTER!**
> Saat muncul pertanyaan **`Install Playwright browsers?`** (default-nya `true`), **pilih `false` (No)**! Kalau kamu tekan Enter terus, laptop akan langsung mengunduh Chromium + Firefox + WebKit (~600 MB) saat kelas live.

Pilihan yang direkomendasikan saat wizard muncul:
- Bahasa: **TypeScript**
- Folder test: **`tests`**
- Tambahkan GitHub Actions workflow? **No** *(kita pasang secara sadar di Sesi 4 supaya paham isinya)*
- Install Playwright browsers? **`false` (No)** *(karena Chromium sudah kita pre-cache di Sesi 0! Jika ternyata belum ter-cache, jalankan `npx playwright install chromium`)*

### Fungsi Setiap File Utama

| File / Folder | Peran Utama | Masuk Git? |
| :--- | :--- | :-: |
| `package.json` | Daftar dependensi (`@playwright/test`) & npm scripts project. | Ya |
| `package-lock.json` | Mengunci versi persis semua paket agar hasil di laptop & CI sama. | Ya |
| `playwright.config.ts` | Pusat kendali **#1 Test Runner**: `baseURL`, `workers`, browser, reporter, headers. | Ya |
| `tests/` | Tempat seluruh file skenario (`*.spec.ts`). | Ya |
| `.gitignore` | Mencegah `node_modules/`, `playwright-report/`, dan `test-results/` ter-commit *(nanti di Sesi 4 kita tambahkan `.env` secara manual ke sini)*. | Ya |

> [!NOTE]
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
      use: { ...devices['Desktop Chrome'] }, // template bawaan Playwright, tidak perlu diubah
    },
  ],
});
```

> [!NOTE]
> **Kenapa `workers: 1` dan `X-Sandbox-Id` sejak Sesi 1?**
> - `X-Sandbox-Id` memisahkan ruang data latihanmu dari 9 peserta lain di server yang sama. Saat membuka aplikasi manual di Chrome biasa, datamu masuk ke ruang demo bersama (`default`); tetapi saat test dijalankan lewat **Playwright** (`--ui` atau CLI), `extraHTTPHeaders` otomatis meng-inject header ini ke **browser Chromium (Web UI) maupun API**.
> - `workers: 1` mencegah beberapa file test milikmu sendiri berjalan bersamaan dan saling menimpa di 1 static sandbox. Pola paralel multi-worker akan kita bedah di Sesi 5!

---

## Contoh Kode `We Do`: `tests/login.spec.ts`

```ts
import { test, expect } from '@playwright/test';

// test.describe() mengelompokkan skenario yang satu tema
test.describe('Autentikasi Member — TWE Space', () => {
  test('member bisa login valid dan melihat katalog ruang Jakarta', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();

    // Verifikasi redirect & halaman katalog terbuka
    await expect(page).toHaveURL(/\/spaces$/);
    await expect(page.getByRole('heading', { name: 'Cari Ruang Meeting' })).toBeVisible();

    // Chaining: cari tombol 'Jakarta' HANYA di dalam grup 'Filter cepat kota'
    await page.getByRole('group', { name: 'Filter cepat kota' })
      .getByRole('button', { name: 'Jakarta' })
      .click();

    await expect(page.getByRole('heading', { name: 'Ruang Merdeka' })).toBeVisible();
  });

  // Latihan You Do (15 mnt) — lengkapi sendiri tanpa melihat kunci!
  test('login gagal 401 menampilkan pesan error di role alert', async ({ page }) => {
    // TODO 1: buka halaman /login
    // TODO 2: isi Email 'member1@twe.test' dan Password salah (ingat { exact: true }!)
    // TODO 3: klik tombol 'Masuk'
    // TODO 4: assert URL tetap di /login dan elemen role='alert' terlihat
  });
});
```

### Cara Menjalankan & Membaca UI Mode

```bash
# Mode interaktif visual (wajib dicoba di Sesi 1!)
npx playwright test --ui

# Mode terminal cepat (headless = berjalan di belakang layar tanpa membuka jendela Chrome)
npx playwright test

# Buka laporan HTML terakhir (tekan Ctrl + C di terminal kalau sudah selesai melihat)
npx playwright show-report
```

Saat ada error (misal salah `baseURL`, typo teks heading, atau lupa `await`), amati **Timeline**, **Before/After DOM Snapshot**, dan **Errors tab** di UI Mode. Setiap kali kamu melihat merah → inspeksi → perbaiki → hijau, kamu baru saja menyelesaikan 1 putaran utuh **`4 (Execute) → 5 (Debug) → 6 (Fix) → 4 → 7 (Passed)`**!

> [!TIP]
> **Rescue Protocol 60 Detik (Kalau Stuck >2 Menit Saat Live):**
> Jangan `git clone` repo mentor! Buka file contoh di [`checkpoint/sesi-1/tests/login.spec.ts`](https://github.com/ekkisyam/ngulik-playwright-reference/blob/checkpoint/sesi-1/tests/login.spec.ts) → klik ikon **Copy raw file** → tempel ke file lokalmu di repo pribadi → lanjut ikut kelas! *(Kunci jawaban `You Do` ada di branch `checkpoint/sesi-1` — buka hanya setelah mencoba sendiri dulu ya.)*

---

## Jebakan Umum Sesi 1 (*Common Pitfalls*)

1. **Lupa `await` di depan `page.goto()` atau `expect()`:** Test langsung lewat dan terlihat "hijau" padahal aksinya belum selesai!
2. **Menulis `page.getByLabel('Password')` tanpa `{ exact: true }`:** Playwright akan menolak karena cocok dengan 2 elemen sekaligus (input `Password` dan tombol `Tampilkan password`). Pembahasan detail Strict Mode ada di Sesi 2.
3. **Salah meletakkan `X-Sandbox-Id` atau lupa mengganti `<nama>`:** Pastikan memakai `sandboxId` milikmu sendiri dari kartu Setup Pribadi.

---

## Panduan Tugas Ringan Sesi 1 (30–45 menit · Deadline H-2 Malam)

Tambahkan minimal **1 test Web baru** di `tests/login.spec.ts` (atau file baru `tests/auth.spec.ts`):

- **Core Track — Pilihan A (Logout lewat Account Menu Dropdown):**
  - Login sebagai `member1@twe.test`, klik tombol nama akun di header (`page.getByRole('button', { name: /Budi Santoso/i })`), klik `Keluar`, lalu pastikan kembali ke `/login`.
- **Stretch Challenge — Pilihan B (Register Akun Member Baru `/register`):**
  - Gunakan **backtick** + `Date.now()` supaya email selalu unik setiap kali test diulang: `` `member+${Date.now()}@twe.test` `` (mencegah error `409 Conflict` / email duplikat).
  - Isi `Nama Lengkap`, `Email`, `Password` (`{ exact: true }`), klik tombol `Daftar`, lalu pastikan redirect ke `/spaces` dan nama akun baru tampil di header.

**Urutan Simpan ke GitHub (Wajib!):**
1. Jalankan `npx playwright test` dulu sampai **hijau di lokal**.
2. Baru simpan ke GitHub:
   ```bash
   git add .
   git commit -m "feat: add session 1 auth test"
   git push
   ```
3. Tempel link commit/repo GitHub-mu di panel pengumpulan bawah halaman ini!
