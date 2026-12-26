## Tujuan Sesi 3

Setelah sesi ini selesai, kamu mampu:
1. Menata struktur folder framework Playwright yang rapi (`tests/web/`, `helpers/`, `pages/`).
2. Memisahkan **Helper Function biasa** vs **Page Object Model (POM) Minimalis** secara tepat guna.
3. Mendiagnosis kegagalan test berbasis bukti di **Trace Viewer** menggunakan **Decision Card Step 6**.
4. Membuat Git branch baru dan membuka **Pull Request (PR) pertama** di GitHub lengkap dengan PR Checklist 3 Baris.

---

## Helper Function Dulu → Baru POM Minimalis

Tidak semua kode reusable harus dipaksa menjadi `class`! Mulailah dari yang paling sederhana:

| Kapan Pakai **Helper Function** (`helpers/`) | Kapan Pakai **Class Page Object** (`pages/`) |
| :--- | :--- |
| Fungsi utilitas murni tanpa state halaman (`daysFromNow(7)`). | Satu halaman/komponen punya banyak locator & beberapa aksi berulang (`LoginPage`, `BookingDrawer`, `BookingsPage`). |
| Aksi lintas-halaman singkat yang cuma 1 langkah (`loginAs(page, email, password)`). | Kamu ingin mengelompokkan locator satu layar agar perubahan UI cukup diedit di 1 file. |

### Aturan Emas POM Minimalis

> [!IMPORTANT]
> **Page Object memegang locator & aksi (`goto`, `fill`, `click`). File `.spec.ts` memegang *test intent* & assertion bisnis (`expect(...)`).**

Kenapa assertion tidak disembunyikan di dalam Page Object? Karena ketika test gagal, pembaca file `.spec.ts` harus langsung melihat **aturan bisnis apa yang sebenarnya sedang dibuktikan** tanpa perlu melompat-lompat membuka banyak file!

---

## Struktur Folder Target Sesi 3

```text
space-booking-playwright-e2e/
├── helpers/
│   ├── auth.helper.ts       # helper function loginAs()
│   └── date.helper.ts       # helper function daysFromNow()
├── pages/
│   ├── LoginPage.ts         # POM minimalis halaman /login
│   └── BookingDrawer.ts     # POM minimalis Slide-Over Booking Drawer
├── tests/
│   └── web/
│       ├── login.spec.ts
│       └── booking.spec.ts
├── playwright.config.ts
└── package.json
```

---

## Contoh Kode Utuh Sesi 3

### 1. Helper Function — `helpers/date.helper.ts` & `helpers/auth.helper.ts`

```ts
// helpers/date.helper.ts
export function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10);
}
```

```ts
// helpers/auth.helper.ts
import type { Page } from '@playwright/test';

export async function loginAs(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}
```

### 2. Page Object Minimalis — `pages/LoginPage.ts` (`We Do`) & `pages/BookingDrawer.ts` (`You Do` / PR)

> [!TIP]
> **Kamus Mini Sintaks `class` POM (Cukup Pahami 5 Kata Ini):**
> - **`class LoginPage`** = cetakan yang mengelompokkan semua locator & aksi untuk 1 halaman.
> - **`constructor(private readonly page: Page)`** = pintu masuk untuk menitipkan tab browser (`page`) saat cetakan dipakai.
> - **`this.page` / `this.emailInput`** = kata tunjuk *"milik halaman ini sendiri"*.
> - **`new LoginPage(page)`** = membuat 1 salinan siap pakai dari cetakan tersebut di dalam test.
> - **`: Promise<void>`** = penanda fungsi `async` ini cuma melakukan aksi (tidak mengembalikan data).
>
> **Cara Memindahkan Folder di VS Code:** Buat folder `helpers`, `pages`, dan sub-folder `tests/web`, lalu *drag* file `.spec.ts` ke dalam `tests/web/`. Tanda **`../../`** di `import` artinya **"naik 2 tingkat folder"** (dari `tests/web/` → `tests/` → root repo) sebelum masuk ke `helpers/` atau `pages/`.

```ts
// pages/LoginPage.ts (Dibangun bareng saat We Do live)
import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly alertBanner: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password', { exact: true });
    this.submitButton = page.getByRole('button', { name: 'Masuk' });
    this.alertBanner = page.getByRole('alert');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
```

```ts
// pages/BookingDrawer.ts (Lanjutkan saat You Do / PR Sesi 3)
import type { Locator, Page } from '@playwright/test';

export interface BookingFormInput {
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose?: string;
  voucherCode?: string;
}

export class BookingDrawer {
  readonly dialog: Locator;
  readonly statusReceipt: Locator;
  readonly alertBanner: Locator;

  constructor(private readonly page: Page) {
    this.dialog = page.getByRole('dialog');
    this.statusReceipt = this.dialog.getByRole('status');
    this.alertBanner = this.dialog.getByRole('alert');
  }

  async openForSpace(spaceName: string): Promise<void> {
    await this.page
      .getByRole('article')
      .filter({ hasText: spaceName })
      .getByRole('button', { name: 'Pesan Ruang' })
      .click();
  }

  async fillAndSubmit(input: BookingFormInput): Promise<void> {
    await this.dialog.getByLabel('Tanggal').fill(input.date);
    await this.dialog.getByLabel('Jam Mulai').fill(input.startTime);
    await this.dialog.getByLabel('Jam Selesai').fill(input.endTime);
    await this.dialog.getByLabel('Jumlah Peserta').fill(String(input.attendees));
    if (input.purpose) {
      await this.dialog.getByLabel('Keperluan Meeting').fill(input.purpose);
    }
    if (input.voucherCode) {
      await this.applyVoucher(input.voucherCode);
    }
    await this.dialog.getByRole('button', { name: 'Buat Booking' }).click();
  }

  async applyVoucher(code: string): Promise<void> {
    await this.dialog.getByLabel('Kode Voucher').fill(code);
    await this.dialog.getByRole('button', { name: 'Terapkan' }).click();
  }

  async goToMyBookings(): Promise<void> {
    await this.dialog.getByRole('button', { name: 'Lihat Booking Saya' }).click();
  }
}
```

### 3. File Test yang Bersih — `tests/web/booking.spec.ts`

```ts
import { test, expect } from '@playwright/test';
import { daysFromNow } from '../../helpers/date.helper';
import { LoginPage } from '../../pages/LoginPage';
import { BookingDrawer } from '../../pages/BookingDrawer';

test.describe('Web Booking (POM Minimalis)', () => {
  test.beforeEach(async ({ request }) => {
    const res = await request.post('/testing/reset');
    expect(res.ok()).toBeTruthy();
  });

  test('member bisa booking Ruang Merdeka dengan POM minimalis', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const drawer = new BookingDrawer(page);

    await loginPage.goto();
    await loginPage.login('member1@twe.test', 'Password123!');
    await expect(page).toHaveURL(/\/spaces$/);

    await drawer.openForSpace('Ruang Merdeka');
    await drawer.fillAndSubmit({
      date: daysFromNow(7),
      startTime: '09:00',
      endTime: '11:00',
      attendees: 4,
      purpose: 'Retrospective Sprint 12',
    });

    // Assertion bisnis tetap eksplisit di .spec.ts!
    await expect(drawer.statusReceipt).toContainText('CONFIRMED');
    await expect(drawer.dialog).toContainText(/BK-[A-Z0-9]+/);
  });
});
```

---

## Trace Viewer & Decision Card Step 6 (Triage Failure)

Rekam Trace lengkap saat menyelidiki error:

```bash
npx playwright test --trace on
npx playwright show-report
```

> [!TIP]
> **Cara Membuka Trace Viewer:** Di halaman HTML Report yang terbuka di browser, **klik nama skenario test** → gulir ke bawah ke bagian **Traces** → **klik thumbnail/ikon trace**. Tekan **`Ctrl + C`** di terminal kalau sudah selesai!

Buka 4 panel bukti di dalam **Trace Viewer**: **Action Log**, **Before/After DOM Snapshot**, **Network Tab** (status HTTP & JSON payload/response), dan **Console**. Lalu tentukan keputusan di **Step 6 (Fix Failing Tests)**:

| Jenis Akar Masalah | Tanda Bukti di Trace Viewer | Tindakan QA yang Benar |
| :--- | :--- | :--- |
| **1. Test Bug** | Locator tidak ketemu karena typo, lupa `await`, atau assertion salah ketik. | Perbaiki kode test / locator di `pages/` atau `.spec.ts`. |
| **2. Data / Env Bug** | Request mengembalikan `409` bentrok jadwal, `422` tanggal hardcode sudah lewat, atau `X-Sandbox-Id` salah. | Perbaiki isolasi data (`POST /testing/reset`), pakai `daysFromNow(7)`, atau cek `.env`. |
| **3. App Bug** | Payload request di tab Network **sudah benar**, tapi respons server / tampilan UI melanggar aturan PRD (misal diskon salah hitung). | **JANGAN ubah `expect()` supaya hijau!** Laporkan sebagai bug ke Dev lengkap dengan file `trace.zip` sebagai bukti tak terbantahkan. |

---

## Alur Git Branch & Pull Request Pertama

> [!NOTE]
> **Analogi Singkat Git Branch & PR:**
> - **`main`** = cabang utama yang selalu bersih & hijau.
> - **`branch`** = ruang kerja terpisah supaya aman bereksperimen tanpa merusak `main`.
> - **`Pull Request (PR)`** = formulir pengajuan untuk menggabungkan *branch* ke `main` sambil direview mentor.

```bash
# 1. Buat branch fitur baru dari main
git checkout -b feat/pom-refactor

# 2. Cek file yang berubah
git status

# 3. Stage, commit rapi, dan push branch ke GitHub
git add .
git commit -m "refactor(web): extract helpers and minimal page objects"
git push -u origin feat/pom-refactor
```

Buka repo GitHub-mu → klik tombol **Compare & pull request** → sertakan **PR Checklist 3 Baris** di deskripsi PR:
1. Semua test yang ditambahkan/diubah sudah **hijau di lokal** (sertakan ringkasan output terminal).
2. **Tidak ada `waitForTimeout`** maupun selector XPath/CSS rapuh tanpa alasan jelas.
3. **Tidak ada secret/kredensial** (`.env`, password asli, atau token JWT) ikut ter-commit.

> [!TIP]
> **Rescue Protocol 60 Detik (Kalau Stuck >2 Menit Saat Live):**
> Buka file contoh di [`checkpoint/sesi-3`](https://github.com/ekkisyam/ngulik-playwright-reference/tree/checkpoint/sesi-3) (misal `pages/LoginPage.ts` atau `helpers/date.helper.ts`) → klik **Copy raw file** → tempel ke repo pribadimu → lanjut ikut kelas!

---

## Panduan PR Sesi 3 (90–150 menit · Deadline H-2 Malam)

1. Pindahkan seluruh test Web Sesi 1–2 ke folder `tests/web/` dan refactor memakai `helpers/` + `pages/` (ekstrak `BookingDrawer.ts` jika belum selesai saat live; assertion tetap eksplisit di `.spec.ts`).
2. Tambahkan minimal 1 method/Page Object kecil tambahan (misal `BookingsPage` untuk cek kartu booking & cancel).
3. Buka Pull Request di GitHub dari branch `feat/pom-refactor` ke `main`, isi PR Checklist 3 Baris, lalu kirim link PR-nya di bawah!

> [!IMPORTANT]
> **Siklus Pasca-PR (WAJIB Dilakukan Sebelum Sesi 4 Dimulai!):**
> Setelah PR Sesi 3 direview/selesai, klik tombol **Merge pull request** di GitHub, lalu jalankan 3 perintah ini di laptopmu agar Sesi 4 dimulai dari `main` yang sudah bersih:
> ```bash
> git checkout main
> git pull origin main
> git checkout -b feat/api-and-ci
> ```
