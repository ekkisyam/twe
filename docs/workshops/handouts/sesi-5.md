## Tujuan Sesi 5

Setelah sesi ini selesai, kamu mampu:
1. Memahami batas isolasi **`BrowserContext` (browser state)** vs **backend database state (`X-Sandbox-Id`)**.
2. Membangun **Hybrid E2E Multi-Role** (*API seeding <100ms + Web UI verification*) dan me-refactor-nya ke **custom fixture `memberApi`** lengkap dengan cleanup wajib `await ctx.dispose()`.
3. Mendiagnosis kegagalan CI berbasis bukti dengan mengunduh **Trace Artifact** GitHub Actions dan membukanya via `npx playwright show-trace`.
4. Mempraktekkan workflow **AI web *free tier*** dengan konteks PRD + rules, lalu mengaudit hasilnya memakai **6-Point AI Code Audit Checklist**.

---

## Component #4: Fixtures, Lifecycle & Isolasi Anti-Flaky

### Beda `beforeEach` Hook vs Custom Fixture (`test.extend()`)

- `beforeEach` cocok untuk setup sederhana yang tidak perlu mengembalikan object khusus.
- **`test.extend()`** adalah sistem *dependency injection* Playwright dengan siklus hidup yang eksplisit dan selalu bersih:

```text
1. SETUP   → buat APIRequestContext + POST /testing/reset + login Bearer JWT
2. USE     → await use(memberCtx)  ← test berjalan memakai { memberApi }
3. TEARDOWN → await memberCtx.dispose()  ← wajib bersihkan resource meski test gagal!
```

### Browser State vs Backend State

Banyak test flaky karena QA mengira `BrowserContext` baru otomatis membuat database ikut bersih:
- **`BrowserContext`** hanya mengisolasi **browser state** (*cookies, `localStorage`, `sessionStorage`*).
- **Database server tetap bersama** jika tidak diberi isolasi backend! Di Space Booking SUT v2.0, isolasi backend dijaga oleh header **`X-Sandbox-Id`** + **`POST /testing/reset`** + sinkronisasi otomatis `<meta name="twe-sandbox-id">` antara browser Chromium dan API.

> **PERINGATAN PLAYWRIGHT PENTING (`newContext()`):**
> **`playwright.request.newContext()` TIDAK mewarisi `use.extraHTTPHeaders` dari `playwright.config.ts`!**
> Di dalam custom fixture `memberApi`, kamu **WAJIB** meneruskan header `'X-Sandbox-Id': SANDBOX_ID` secara eksplisit di dalam `newContext()`. Jika lupa, API akan men-seed booking ke sandbox `"default"` sementara browser `{ page }` membaca `'batch1-<nama>'`, sehingga tabel `/approvals` tampak kosong!

---

## Praktek 2 Tahap: Hybrid E2E → Custom Fixture `memberApi`

**Aturan Bisnis yang Diuji:** Booking `Auditorium Sudirman` (`Rp 350.000/jam × 2 jam = Rp 700.000 >= Rp 500.000`) otomatis masuk status **`PENDING_APPROVAL`** → `APPROVER` (`approver@twe.test`) membuka `/approvals` di browser → klik **Approve** → toast `CONFIRMED` muncul, status via API berubah menjadi `CONFIRMED`, dan notifikasi `BOOKING_APPROVED` terkirim ke Member.

### 1. Custom Fixture — `fixtures/auth.fixture.ts`

```ts
import { test as base, expect, type APIRequestContext } from '@playwright/test';

interface WorkshopFixtures {
  memberApi: APIRequestContext;
}

const SANDBOX_ID = process.env.SANDBOX_ID ?? 'batch1-lokal';
const MEMBER1_EMAIL = process.env.MEMBER1_EMAIL ?? 'member1@twe.test';
const MEMBER1_PASSWORD = process.env.MEMBER1_PASSWORD ?? 'Password123!';

export const test = base.extend<WorkshopFixtures>({
  memberApi: async ({ playwright, baseURL }, use) => {
    // 1. Setup: buat context sementara untuk reset sandbox & login Member
    const setupCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': SANDBOX_ID, // WAJIB eksplisit! newContext() tidak mewarisi config
      },
    });

    const resetRes = await setupCtx.post('/testing/reset');
    expect(resetRes.status()).toBe(200);

    const loginRes = await setupCtx.post('/auth/login', {
      data: { email: MEMBER1_EMAIL, password: MEMBER1_PASSWORD },
    });
    expect(loginRes.status()).toBe(200);
    const { token } = (await loginRes.json()) as { token: string };
    await setupCtx.dispose();

    // 2. Buat context terautentikasi khusus Member untuk dipakai test
    const memberCtx = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Sandbox-Id': SANDBOX_ID,
        Authorization: `Bearer ${token}`,
      },
    });

    await use(memberCtx);

    // 3. Teardown: wajib tutup context agar tidak bocor memori/koneksi
    await memberCtx.dispose();
  },
});

export { expect };
```

### 2. Page Object Approver — `pages/ApprovalsPage.ts`

```ts
import type { Locator, Page } from '@playwright/test';

export class ApprovalsPage {
  readonly heading: Locator;
  readonly statusToast: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Dashboard Approver' });
    this.statusToast = page.getByRole('status');
  }

  rowFor(spaceName: string, requesterName: string): Locator {
    return this.page
      .getByRole('row')
      .filter({ hasText: spaceName })
      .filter({ hasText: requesterName });
  }

  async approve(spaceName: string, requesterName: string): Promise<void> {
    await this.rowFor(spaceName, requesterName)
      .getByRole('button', { name: 'Approve' })
      .click();
  }
}
```

### 3. Hybrid E2E Test — `tests/web/hybrid-approval.spec.ts`

```ts
import { test, expect } from '../../fixtures/auth.fixture';
import { daysFromNow } from '../../helpers/date.helper';
import { LoginPage } from '../../pages/LoginPage';
import { ApprovalsPage } from '../../pages/ApprovalsPage';

const APPROVER_EMAIL = process.env.APPROVER_EMAIL ?? 'approver@twe.test';
const APPROVER_PASSWORD = process.env.APPROVER_PASSWORD ?? 'Password123!';

test('Hybrid E2E: seed booking >= Rp 500rb via memberApi, approve di UI, verifikasi API & notifikasi', async ({
  page,
  memberApi,
}) => {
  // 1. Seed booking bernilai tinggi (<100ms via API, tanpa klik-klik UI sebagai Member!)
  const createRes = await memberApi.post('/bookings', {
    data: {
      spaceId: 'space-jkt-sudirman', // Rp 350.000/jam × 2 jam = Rp 700.000
      date: daysFromNow(10),
      startTime: '09:00',
      endTime: '11:00',
      attendees: 15,
      purpose: 'Townhall QA Engineering',
    },
  });
  expect(createRes.status()).toBe(201);
  const booking = (await createRes.json()) as { id: string; status: string; totalAmount: number };
  expect(booking.totalAmount).toBe(700000);
  expect(booking.status).toBe('PENDING_APPROVAL');

  // 2. Login sebagai APPROVER di browser Chromium
  const loginPage = new LoginPage(page);
  const approvalsPage = new ApprovalsPage(page);

  await loginPage.goto();
  await loginPage.login(APPROVER_EMAIL, APPROVER_PASSWORD);
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(approvalsPage.heading).toBeVisible();

  // 3. Approve antrean booking milik Budi Santoso di tabel
  const row = approvalsPage.rowFor('Auditorium Sudirman', 'Budi Santoso');
  await expect(row).toContainText('PENDING_APPROVAL');
  await approvalsPage.approve('Auditorium Sudirman', 'Budi Santoso');
  await expect(approvalsPage.statusToast).toContainText(/CONFIRMED/i);

  // 4. Cross-check kebenaran backend via API (state booking & notifikasi Member)
  const checkRes = await memberApi.get(`/bookings/${booking.id}`);
  expect(checkRes.status()).toBe(200);
  const updated = (await checkRes.json()) as { status: string };
  expect(updated.status).toBe('CONFIRMED');

  const notifRes = await memberApi.get('/notifications');
  expect(notifRes.status()).toBe(200);
  const notifBody = (await notifRes.json()) as { items: Array<{ type: string; bookingId: string }> };
  expect(
    notifBody.items.some((item) => item.bookingId === booking.id && item.type === 'BOOKING_APPROVED'),
  ).toBe(true);
});
```

---

## Bedah Trace Artifact dari GitHub Actions CI

Ketika test gagal di CI (workflow merah):
1. Buka tab **Actions** → klik run yang gagal → gulir ke bawah ke bagian **Artifacts**.
2. Unduh **`test-results-traces`** (berisi file `trace.zip`) atau **`playwright-report`**.
3. Ekstrak file zip lalu jalankan di terminal lokal:

```bash
npx playwright show-trace path/to/trace.zip
```

Kamu mendapatkan rekaman persis (DOM Snapshot, Network, Console, Action Log) dari runner Ubuntu CI seolah-olah kegagalan terjadi di laptopmu sendiri!

---

## Praktek AI Web *Free Tier* & 6-Point AI Code Audit Checklist

AI hanya mempercepat **Step 3 (menulis draf kode)**. Kamu sebagai QA tetap memegang kendali penuh atas **Step 1–2** (konteks PRD & skenario) dan **Step 5–7** (debug Trace, triage bug, dan mengaudit *Trustworthy Green*).

### Template Prompt Ber-Konteks (Siap Pakai di ChatGPT / Gemini / Claude Gratis)

Salin dan sesuaikan template berikut saat mempraktekkan AI web *free tier* di kelas maupun PR Sesi 5:

```text
Kamu adalah Senior QA Automation Engineer yang menulis test Playwright TypeScript.

Konteks Aplikasi (Space Booking SUT v2.0):
- Base URL dari playwright.config.ts (https://labs.testingwithekki.com)
- Isolasi data memakai fixture { memberApi } dari ../../fixtures/auth.fixture
- Helper tanggal dinamis memakai daysFromNow(n) dari ../../helpers/date.helper
- Aturan bisnis yang mau diuji: [TEMPEL 2-3 BARIS ATURAN PRD / ENDPOINT SWAGGER DI SINI]

Aturan Wajib Kode:
1. Nol waitForTimeout() atau sleep manual.
2. Wajib semantic locators (getByRole, getByLabel, getByText) dan scoping (.filter / getByRole('dialog') / getByRole('row')).
3. Jangan pakai .first() / .nth() untuk menghindari Strict Mode.
4. Assertion wajib memvalidasi aturan bisnis nyata (bukan cuma HTTP 200 atau toBeVisible halaman).
5. Jangan hardcode tanggal masa lalu atau secret/password sensitif.

Buatkan 1 file test Playwright TypeScript untuk skenario: [TULIS SKENARIO DI SINI].
```

### 6-Point AI Code Audit Checklist (Wajib Dipakai Sebelum Commit!)

1. **Zero Hard-Coded Waits:** Tidak ada `waitForTimeout()` atau sleep manual; sinkronisasi memakai auto-waiting & web-first assertions.
2. **Semantic Locators First:** Memprioritaskan `getByRole`, `getByLabel`, dan `getByText` — bukan XPath panjang atau CSS class rapuh.
3. **No Blind `.first()` / `.nth()`:** Target unik dipersempit lewat scoping container (`.filter({ hasText })`, `getByRole('dialog')`, `getByRole('row')`).
4. **Meaningful Business Assertions:** Memvalidasi aturan bisnis nyata (`totalAmount`, `status`, pesan error spesifik, perubahan state) — bukan hijau palsu.
5. **State Isolation & Cleanup:** Data terisolasi (`X-Sandbox-Id` + reset per test) dan custom fixture selalu memanggil `await ctx.dispose()`.
6. **Zero Secrets & No Stale Hardcoded Dates:** Kredensial via `process.env` (`.env` di `.gitignore`) dan tanggal memakai helper dinamis `daysFromNow(...)`.

---

## Panduan Final Submission — 1 Pintu (H-1 Demo Day)

Halaman **Sesi 5** adalah **satu-satunya pintu pengumpulan Final Project** (Sesi 6 tidak memiliki form terpisah agar tidak membingungkan). Sebelum H-1 Demo Day, pastikan seluruh syarat berikut tercentang:

1. **Repo Portofolio Lengkap (Built from Scratch):**
   - Web UI + POM Minimalis (`tests/web/`, `pages/`, `helpers/`), minimal 2 alur positive + negative.
   - API Suite (`tests/api/`), minimal 5 skenario (positive + `401`, `403` RBAC/IDOR, `409`, `422`).
   - Hybrid E2E Multi-Role memakai custom fixture `memberApi` (`X-Sandbox-Id` eksplisit + `ctx.dispose()`).
2. **Praktek AI Web *Free Tier* Wajib:**
   - Generate minimal **1 test baru** (misal: Hybrid Reject + validasi alasan wajib `422` & refund di `/wallet/transactions`, atau negative voucher `MIN1JT`/`HABIS50`) memakai AI web *free tier* (ChatGPT / Gemini / Claude gratis).
   - Audit & perbaiki kodenya memakai **6-Point AI Code Audit Checklist**, lalu tulis **catatan temuan audit singkat** (apa kekurangan output awal AI & apa yang kamu perbaiki) di kotak *Catatan Tambahan* di bawah atau deskripsi PR GitHub.
3. **GitHub Actions CI Hijau:** Tempel link run CI berstatus hijau pada kolom *Link Run GitHub Actions CI*.
4. **Lengkapi Form Self-Check 5 Core Components** di bawah ini sebagai persiapan *comprehension check* di Sesi 6!
