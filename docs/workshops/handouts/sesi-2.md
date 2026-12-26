## Tujuan Sesi 2

Setelah sesi ini selesai, kamu mampu:
1. Membedakan **DOM visual** vs **Accessibility Tree** dan memilih locator semantik yang tahan perubahan CSS/layout.
2. Menjadikan **Strict Mode** sebagai pelindung QA (bukan musuh yang diakali dengan `.first()`).
3. Mengandalkan **Auto-Waiting & Actionability** Playwright serta **Web-First Auto-Retrying Assertions** tanpa `waitForTimeout()`.
4. Mengotomatiskan alur penuh **Booking Ruang via Slide-Over Drawer** (positive + negative) dengan state bersih lewat `POST /testing/reset`.

---

## Hierarki Prioritas Semantic Locator

Selalu mulai dari perspektif **bagaimana user & screen reader melihat halaman**, bukan dari class CSS atau struktur tag DOM:

| Prioritas | Locator Playwright | Kapan Dipakai | Contoh di TWE Space |
| :-: | :--- | :--- | :--- |
| **1** | `getByRole(role, { name })` | Tombol, link, heading, tab, dialog, table row, alert, status. | `page.getByRole('button', { name: 'Pesan Ruang' })` |
| **2** | `getByLabel(text, { exact })` | Input form (`<input>`, `<select>`, `<textarea>`) yang punya `<label>`. | `drawer.getByLabel('Jumlah Peserta')` |
| **3** | `getByText(text)` | Teks status, pesan konfirmasi, atau label non-interaktif yang unik. | `drawer.getByText('Voucher HEMAT20 diterapkan')` |
| **4** | Container Scoping | Mempersempit elemen berulang pada kartu, dialog, atau baris tabel. | `page.getByRole('article').filter({ hasText: 'Ruang Merdeka' })` |
| **Hindari** | XPath / CSS class rapuh | `.btn-primary-2 > div:nth-child(3)` mudah pecah saat redesign. | **Jangan dipakai di kelas ini!** |

### Cara Mencari Semantic Locator Sendiri (Bukan Menebak!)

- **DOM** adalah kerangka kode HTML di balik layar (`<div>`, `<span>`, class CSS).
- **Accessibility Tree** adalah peta peran elemen yang benar-benar dibaca user & *screen reader* (misalnya *"ini tombol Pesan Ruang"*, *"ini dialog"*, *"ini pesan status"*).

Untuk mencari locator terbaik tanpa menebak-nebak:
1. Jalankan **`npx playwright test --ui`**.
2. Klik ikon **Pick Locator** (ikon kursor kotak di pojok kiri atas jendela preview).
3. Arahkan mouse ke tombol/input di aplikasi latihan → Playwright otomatis menampilkan rekomendasi locator `getByRole(...)` atau `getByLabel(...)` yang bisa langsung kamu salin!

---

## Strict Mode: Pelindung QA & 2 Contoh Nyata di SUT v2.0

Playwright mengaktifkan **Strict Mode** secara default: jika 1 locator cocok dengan lebih dari 1 elemen di halaman, Playwright **sengaja gagal** daripada mengklik elemen pertama secara diam-diam.

### Violation #1 — Ambiguitas Substring pada Label

```ts
// GAGAL (Strict Mode Violation — cocok ke input Password & tombol "Tampilkan password")
await page.getByLabel('Password').fill('Password123!');

// BENAR — persempit kecocokan teks secara presisi
await page.getByLabel('Password', { exact: true }).fill('Password123!');
```

### Violation #2 — 6 Tombol `Pesan Ruang` Identik di `/spaces`

```ts
// GAGAL (Strict Mode Violation — ada 6 tombol "Pesan Ruang" di halaman 1)
await page.getByRole('button', { name: 'Pesan Ruang' }).click();

// ANTI-PATTERN (JANGAN!) — menyembunyikan bug kalau urutan kartu berubah
await page.getByRole('button', { name: 'Pesan Ruang' }).first().click();

// BENAR — scoping ke kartu ruang yang spesifik lewat .filter({ hasText })
const ruangMerdekaCard = page
  .getByRole('article')
  .filter({ hasText: 'Ruang Merdeka' });
await ruangMerdekaCard.getByRole('button', { name: 'Pesan Ruang' }).click();

// Lalu scoping seluruh form ke dalam Slide-Over Booking Drawer (role="dialog")
const drawer = page.getByRole('dialog');
```

---

## Auto-Waiting & Web-First vs Passive Assertions

Sebelum mengklik atau mengisi input, Driver Playwright otomatis melakukan **6 cek Actionability** (*elemen sudah terpasang di halaman, terlihat, tidak sedang bergerak/animasi, tidak tertutup popup lain, aktif/tidak disabled, dan bisa diketik* — istilah teknisnya: *attached, visible, stable, receives events, enabled, editable*). Karena itu kamu **tidak butuh `page.waitForTimeout(3000)`**.

Demikian pula pada **#3 Assertions**, selalu gunakan **Web-First Auto-Retrying Assertions** (dengan `await expect(locator)...`), bukan **Passive Assertions** yang cuma mengecek satu kali di milidetik tersebut:

```ts
// BENAR — Web-First Auto-Retrying (Playwright otomatis retry sampai kondisi terpenuhi/timeout)
await expect(drawer.getByRole('status')).toContainText('BK-');
await expect(drawer.getByRole('status')).toContainText('CONFIRMED');

// SALAH — Passive Assertion (cek sekali saja; rawan flaky saat UI masih rendering!)
expect(await drawer.getByRole('status').isVisible()).toBe(true);
```

---

## Reset Ruang Latihan Sebelum Tiap Test

Supaya test booking tidak terkena `409 Conflict` (double-booking slot yang sama) atau kehabisan saldo Rp 1.000.000 saat kamu menekan *Run* berulang kali di UI Mode, pasang 3 baris `beforeEach` berikut:

```ts
// Hook beforeEach otomatis dijalankan sebelum SETIAP blok test(...) dimulai
test.beforeEach(async ({ request }) => {
  const res = await request.post('/testing/reset');
  expect(res.ok()).toBeTruthy(); // toBeTruthy() memastikan nilainya true (HTTP 2xx)
});
```

*(Header `X-Sandbox-Id` dari `playwright.config.ts` otomatis ikut terkirim ke `request`, sehingga reset ini hanya membersihkan sandbox milikmu sendiri! Mekanisme API-nya dibedah di Sesi 4 dan di-upgrade ke custom fixture di Sesi 5.)*

---

## Contoh Kode `We Do`: `tests/booking.spec.ts`

```ts
import { test, expect } from '@playwright/test';

// Helper kecil: menghasilkan tanggal 'YYYY-MM-DD' sebanyak `days` hari dari hari ini
function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10);
}

test.describe('Alur Web Booking Ruang — Member', () => {
  test.beforeEach(async ({ request }) => {
    const res = await request.post('/testing/reset');
    expect(res.ok()).toBeTruthy();
  });

  test('member membuat booking Ruang Merdeka dan melihatnya di Booking Saya', async ({ page }) => {
    // 1. Login Member
    await page.goto('/login');
    await page.getByLabel('Email').fill('member1@twe.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page).toHaveURL(/\/spaces$/);

    // 2. Pilih kartu Ruang Merdeka & buka Booking Drawer
    const card = page.getByRole('article').filter({ hasText: 'Ruang Merdeka' });
    await card.getByRole('button', { name: 'Pesan Ruang' }).click();

    // 3. Isi form di dalam Slide-Over Drawer (role="dialog")
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await drawer.getByLabel('Tanggal').fill(daysFromNow(7));
    await drawer.getByLabel('Jam Mulai').fill('09:00');
    await drawer.getByLabel('Jam Selesai').fill('11:00');
    await drawer.getByLabel('Jumlah Peserta').fill('4');
    await drawer.getByLabel('Keperluan Meeting').fill('Sprint Planning Tim QA');
    await drawer.getByRole('button', { name: 'Buat Booking' }).click();

    // 4. Verifikasi receipt konfirmasi (Aturan bisnis: 2 jam × Rp 150.000 = Rp 300.000 < Rp 500.000 → CONFIRMED)
    const receipt = drawer.getByRole('status');
    await expect(receipt).toContainText('CONFIRMED');
    await expect(drawer).toContainText(/BK-[A-Z0-9]+/);
    await expect(drawer).toContainText('Sprint Planning Tim QA');

    // 5. Buka halaman Booking Saya & verifikasi kartu booking tampil
    await drawer.getByRole('button', { name: 'Lihat Booking Saya' }).click();
    await expect(page).toHaveURL(/\/bookings$/);

    const bookingCard = page
      .getByRole('region', { name: 'Daftar Booking' })
      .getByRole('article')
      .filter({ hasText: 'Ruang Merdeka' });
    await expect(bookingCard).toContainText('CONFIRMED');
    await expect(bookingCard).toContainText('Sprint Planning Tim QA');
  });

  // Latihan You Do (15 mnt) — lengkapi sendiri tanpa melihat kunci!
  test('voucher EXPIRED10 ditolak di Booking Drawer dengan pesan error', async ({ page }) => {
    // TODO 1: login sebagai member1@twe.test dan pastikan masuk /spaces
    // TODO 2: klik 'Pesan Ruang' khusus di kartu 'Ruang Merdeka' (pakai .filter({ hasText }))
    // TODO 3: scope ke drawer = page.getByRole('dialog')
    // TODO 4: isi 'Kode Voucher' dengan 'EXPIRED10', lalu klik tombol 'Terapkan'
    // TODO 5: assert drawer.getByRole('alert') mengandung kata /kedaluwarsa/i
  });
});
```

> [!TIP]
> **Rescue Protocol 60 Detik (Kalau Stuck >2 Menit Saat Live):**
> Buka [`checkpoint/sesi-2/tests/booking.spec.ts`](https://github.com/ekkisyam/ngulik-playwright-reference/blob/checkpoint/sesi-2/tests/booking.spec.ts) → klik **Copy raw file** → tempel ke file lokalmu di repo pribadi → lanjut ikut kelas! *(Kunci jawaban `You Do` ada di branch `checkpoint/sesi-2` — buka hanya setelah mencoba sendiri dulu ya.)*

---

## Jebakan Umum Sesi 2 (*Common Pitfalls*)

1. **Mengganti Strict Mode error dengan `.first()`:** Jangan pernah memalsukan **Step 6 (Fix Failing Tests)** dengan `.first()` jika elemennya memang harus dipilih berdasarkan konteks teks/kontainer.
2. **Hardcode tanggal masa lalu (misal `'2026-01-10'`):** Test akan lulus minggu ini, lalu gagal `422` bulan depan (*Data Bug*). Selalu gunakan helper dinamis seperti `daysFromNow(7)`.
3. **Menaruh `waitForTimeout(2000)` karena toast belum muncul:** Gunakan `await expect(page.getByRole('status')).toContainText(...)` — lebih cepat dan tidak pernah flaky.

---

## Panduan Tugas Ringan Sesi 2 (45–60 menit · Deadline H-2 Malam)

Tambahkan minimal **1 flow Web UI baru** di dalam **`tests/booking.spec.ts`** (atau buat file baru **`tests/space-detail.spec.ts`**) tanpa `waitForTimeout()` dan tanpa `.first()` membabi buta:

- **Core Track — Pilihan A (Halaman Detail Ruang `/spaces/:id` + Slot Checker):**
  - Klik **`getByRole('link', { name: 'Lihat Detail' })`** pada kartu `Ruang Merdeka` *(perhatikan role-nya `link`, bukan `button`!)* → pastikan breadcrumb (`getByRole('navigation', { name: 'Breadcrumb' })`) menampilkan `Ruang Merdeka` → klik tombol `Cek Besok` dan pastikan informasi ketersediaan slot tampil.
- **Stretch Challenge — Pilihan B (Pembatalan Booking di `/bookings`):**
  - Buat 1 booking baru (atau langsung lanjut setelah buat booking), buka `/bookings`, klik tombol `Batalkan` pada kartu `Ruang Merdeka` → konfirmasi di modal (`getByRole('dialog', { name: 'Batalkan booking ini?' })`) dengan klik `Ya, Batalkan` → pastikan status berubah menjadi `CANCELLED` dan toast refund tampil di `role="status"`.

Jalankan `npx playwright test` sampai hijau di lokal → commit, `git push`, lalu kumpulkan link commit/repo GitHub-mu di bawah!
