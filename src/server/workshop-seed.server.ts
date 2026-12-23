import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
  workshopCohorts,
  workshopResources,
  workshopSessions,
} from '@/db/schema';
import type { WorkshopSessionStatus } from '@/lib/workshop-classroom';

interface SeedSessionDef {
  slug: string;
  sessionNumber: number;
  title: string;
  summary: string;
  coreComponents: string;
  durationLabel: string;
  scheduleLabel: string;
  status: WorkshopSessionStatus;
  checkpointBranch: string | null;
  contentMarkdown: string;
  assignmentTitle: string;
  assignmentMarkdown: string;
  assignmentEnabled: boolean;
  requiresCiUrl: boolean;
  requiresSelfCheck: boolean;
  practiceSlugs: string[];
}

const SESI_0_CONTENT = `## Onboarding QA & Setup Clinic

Selamat datang di **Ngulik Playwright — Batch 1 (Fundamental-First, Built from Scratch)**! Di Sesi 0 ini kita memastikan lingkungan kerja teknis siap dan memahami peta besar **Space Booking SUT v2.0** sebelum mulai ngoding bersama di Sesi 1.

> **Penting:** Belum perlu menjalankan \`npm init playwright@latest\` sebelum Sesi 1. Kita mulai bareng dari folder kosong di Sesi 1 agar setiap file dan konfigurasi dipahami dari awal.

### Peta 2-Zona: 7-Step Testing Workflow

7 Langkah adalah alur kerja harian QA dari hulu ke hilir; **5 Core Components** adalah mesin di dalam Playwright yang menjalankan Langkah 3 sampai 7:

- **Zona 1 — Modal Utamamu dari Manual QA:**
  1. **Requirement analysis** (baca PRD, aturan bisnis \`>= Rp 500.000\`, voucher, RBAC/IDOR, Swagger \`/docs\`)
  2. **Writing tests** (rumuskan skenario positive, negative, boundary & security sebelum ngoding)
- **Zona 2 — Translasi ke Playwright (6 Minggu Ini):**
  3. **Create automation test** (\`#2 Driver\`, \`#3 Assertions\`, \`#4 Fixtures\`)
  4. **Execute tests** (\`#1 Test Runner\`, UI Mode, multi-project, CI)
  5. **Debug failing tests** (\`#5 Debugger & Observability\`, Trace Viewer)
  6. **Fix failing tests** (Triage: *Test Bug* · *Data/Env Bug* · *App Bug*)
  7. **Passed tests** (*Trustworthy Green*: assertion bisnis valid + repeatable + CI hijau)

### Setup Dasar & Space Booking SUT v2.0

Pastikan laptopmu sudah siap dengan:
- **Node.js 22+** (\`node -v\`)
- **VS Code**
- **Git** & akun **GitHub** (\`git --version\`)

Target aplikasi latihan kita selama 6 minggu:
- **URL:** \`https://labs.testingwithekki.com\`
- **Swagger API Contract:** \`https://labs.testingwithekki.com/docs\`
- **2 Role & 3 Akun Demo (Password: \`Password123!\`):**
  - \`MEMBER\`: \`member1@twe.test\` (Budi Santoso), \`member2@twe.test\` (Siti Rahma) — saldo awal Rp 1.000.000
  - \`APPROVER\`: \`approver@twe.test\` (Andi Wijaya)

---

## Handout: JS/TS Basics Survival Guide untuk QA

Kamu **tidak perlu menghafal seluruh JavaScript/TypeScript** — cukup kenali **7 pola inti** yang benar-benar muncul setiap hari di test Playwright.

### 1. \`const\` vs \`let\` & Tipe Data Dasar

\`\`\`ts
const spaceName = 'Ruang Merdeka'; // string (teks)
const attendees = 4;               // number (angka)
const needsApproval = false;       // boolean (true / false)

let retryCount = 0;
retryCount = 1; // boleh diubah nilainya
\`\`\`

- Pakai \`const\` sebagai pilihan utama. Pakai \`let\` hanya kalau nilainya memang akan berubah.

### 2. Object \`{}\` & Array \`[]\`

\`\`\`ts
// Object = satu paket data (key: value)
const bookingPayload = {
  spaceId: 'space-jkt-merdeka',
  date: '2027-06-15',
  startTime: '09:00',
  endTime: '11:00',
  attendees: 4,
};

// Array = daftar banyak item
const cities = ['Jakarta', 'Bandung', 'Yogyakarta', 'Surabaya'];
const firstCity = cities[0]; // 'Jakarta' (hitungan mulai dari 0)
\`\`\`

### 3. Destructuring (\`{ page }\`, \`{ token }\`)

\`\`\`ts
test('login berhasil', async ({ page }) => {
  await page.goto('/login');
});

const body = await loginRes.json();
const { token } = body; // sama artinya dengan: const token = body.token;
\`\`\`

### 4. Function & Arrow Function (\`() => {}\`)

\`\`\`ts
function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10); // format 'YYYY-MM-DD'
}

test('katalog ruang tampil', async ({ page }) => {
  const bookingDate = daysFromNow(7);
  await page.goto(\`/spaces?date=\${bookingDate}\`);
});
\`\`\`

### 5. \`async\` / \`await\` (Paling Penting di Playwright!)

\`\`\`ts
// BENAR: tunggu sampai halaman selesai dibuka & tombol selesai diklik
await page.goto('/login');
await page.getByRole('button', { name: 'Masuk' }).click();
await expect(page).toHaveURL(/\\/spaces$/);

// SALAH: lupa await! Test bisa melompat & menimbulkan race condition / false positive
page.getByRole('button', { name: 'Masuk' }).click();
\`\`\`

### 6. \`import\` / \`export\` & Helper Function vs \`class\` Minimalis

\`\`\`ts
// helpers/auth.helper.ts
import type { Page } from '@playwright/test';

export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}
\`\`\`

### 7. TypeScript Secukupnya (\`: string\`, \`: Page\`, \`interface\`)

\`\`\`ts
interface BookingPayload {
  spaceId: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose?: string; // opsional
}
\`\`\`

TypeScript berfungsi seperti **pemeriksa ejaan otomatis** di VS Code agar typo nama field ketahuan sebelum test dijalankan.

### Ringkasan Cepat "Baca 1 Baris Test Playwright"

\`\`\`ts
import { test, expect } from '@playwright/test';

test('member bisa login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('member1@twe.test');
  await expect(page).toHaveURL(/\\/spaces$/);
});
\`\`\`

- \`import ...\` → ambil \`test\` dan \`expect\` dari Playwright.
- \`test('...', ...)\` → daftarkan skenario test ke Test Runner.
- \`async ({ page }) => { ... }\` → arrow function yang menerima tab browser (\`page\`).
- \`await page...\` → perintah ke Driver Playwright.
- \`await expect(...)\` → web-first auto-retrying assertion.`;

const BATCH_1_SESSIONS: readonly SeedSessionDef[] = [
  {
    slug: 'sesi-0',
    sessionNumber: 0,
    title: 'Onboarding QA & Drop-in Setup Clinic',
    summary:
      'Pastikan Node.js 22+, VS Code, Git, dan GitHub siap, kenalan dengan Space Booking SUT v2.0, serta pelajari JS/TS Basics Survival Guide.',
    coreComponents: 'Tooling · Git Workflow · Orientasi SUT',
    durationLabel: '30–45 mnt',
    scheduleLabel: 'H-3 sebelum Sesi 1',
    status: 'PUBLISHED',
    checkpointBranch: null,
    contentMarkdown: SESI_0_CONTENT,
    assignmentTitle: 'Readiness Gate 48 Jam (Repo GitHub Pertama)',
    assignmentMarkdown:
      'Buat 1 repository GitHub publik kosong bernama `ngulik-playwright-<nama>`, tambahkan file `README.md` (perkenalan singkat & 1 target mengikuti kelas), lakukan **1 commit + `git push`**, lalu kirim link repository di bawah ini.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: ['js-fundamentals-boss', 'async-await-basics'],
  },
  {
    slug: 'sesi-1',
    sessionNumber: 1,
    title: 'Build from Scratch & Peta 5 Core Components',
    summary:
      'Inisialisasi project Playwright TypeScript dari folder kosong, pahami fungsi tiap file config, pasang X-Sandbox-Id pribadi, dan jalankan test Web pertama di UI Mode.',
    coreComponents: '#1 Test Runner · #2 Driver (Intro) · #5 UI Mode',
    durationLabel: '90 mnt',
    scheduleLabel: 'Minggu 1',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-1',
    contentMarkdown: `## Tujuan Sesi 1

Setelah sesi ini, kamu mampu menginisialisasi project Playwright TypeScript dari nol, menjelaskan fungsi setiap file utama, menjalankan test Web pertama di Chromium dengan sandbox pribadi, dan membacanya melalui **UI Mode**.

## 5 Core Components (Benang Merah 6 Sesi)

| # | Komponen | Analogi Peran | API Utama |
| :-: | :--- | :--- | :--- |
| **1** | **Test Runner** | Manajer orkestrasi & kebijakan | \`@playwright/test\`, \`playwright.config.ts\`, \`projects\`, \`workers\` |
| **2** | **Driver** | Tangan & mata browser/HTTP | \`Browser\`, \`Page\`, \`Locator\`, \`APIRequestContext\` |
| **3** | **Assertions** | Hakim aturan bisnis | \`await expect(locator)\` vs passive \`expect(value)\` |
| **4** | **Fixtures** | Penyiap panggung & pembersih state | Built-in \`{ page, request }\`, \`test.extend()\` |
| **5** | **Debugger** | Black box investigasi failure | UI Mode (\`--ui\`), Trace Viewer, HTML Report |

## Anatomi \`npm init playwright@latest\`

- \`package.json\` & \`package-lock.json\` — daftar dependensi dan pengunci versi.
- \`playwright.config.ts\` — pusat kebijakan Test Runner (\`baseURL\`, \`workers\`, \`extraHTTPHeaders\`).
- \`tests/\` — tempat menyimpan file \`*.spec.ts\`.
- \`.gitignore\` — menjaga \`node_modules/\`, \`test-results/\`, \`playwright-report/\`, dan \`.env\` tidak ikut ter-commit.

## Setup Sandbox Pribadi sejak Hari Pertama

\`\`\`ts
// playwright.config.ts
export default defineConfig({
  workers: 1,
  use: {
    baseURL: 'https://labs.testingwithekki.com',
    extraHTTPHeaders: {
      'X-Sandbox-Id': 'batch1-<nama>', // ganti dengan sandboxId dari halaman Kelas Saya
    },
  },
});
\`\`\`

> \`X-Sandbox-Id\` memisahkan ruang latihanmu agar 10 peserta tidak saling menimpa data. \`workers: 1\` menjaga test milikmu sendiri tidak balapan di 1 static sandbox.`,
    assignmentTitle: 'PR Ringan Sesi 1 — Test Register atau Logout',
    assignmentMarkdown:
      'Tambahkan 1 test Web baru: **Register akun Member baru** (gunakan email dinamis seperti `` `member+${Date.now()}@twe.test` `` agar tidak kena `409` saat di-run ulang) **atau** **Logout** melalui Account Menu dropdown. Commit, `git push`, lalu tempel link commit/PR di bawah.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: ['pw-first-test'],
  },
  {
    slug: 'sesi-2',
    sessionNumber: 2,
    title: 'Driver Mastery: Reliable Locators, Strict Mode & Web Assertions',
    summary:
      'Pilih locator semantik berbasis Accessibility Tree, jadikan Strict Mode pelindung QA, dan buktikan aturan bisnis tanpa waitForTimeout.',
    coreComponents: '#2 Driver (Locators & Auto-Wait) · #3 Assertions',
    durationLabel: '90 mnt',
    scheduleLabel: 'Minggu 2',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-2',
    contentMarkdown: `## Tujuan Sesi 2

Menguasai hierarki locator semantik, memahami kenapa **Strict Mode** menyelamatkan test dari salah klik, serta menulis **web-first auto-retrying assertions** tanpa \`waitForTimeout()\`.

## Prioritas Semantic Locator

1. \`page.getByRole(role, { name })\` — paling dekat dengan perspektif user & screen reader.
2. \`page.getByLabel('Label', { exact: true })\` — wajib untuk input form.
3. \`page.getByText(...)\` — cocok untuk pesan status, toast, atau teks statis yang unik.
4. Container scoping: \`.filter({ hasText: 'Ruang Merdeka' })\` atau \`page.getByRole('dialog')\`.

## 2 Strict Mode Violation Nyata di SUT v2.0

1. \`page.getByLabel('Password')\` bentrok dengan tombol \`Tampilkan password\` → perbaiki dengan \`{ exact: true }\`.
2. 6 tombol \`Pesan Ruang\` identik pada \`/spaces\` → persempit lewat card container \`.filter({ hasText: 'Ruang Merdeka' })\`, lalu scope form di dalam \`page.getByRole('dialog')\`.

## Reset State Sebelum Tiap Test

\`\`\`ts
test.beforeEach(async ({ request }) => {
  await request.post('/testing/reset');
});
\`\`\`

## Web-First vs Passive Assertion

\`\`\`ts
// BENAR (auto-retry sampai timeout)
await expect(page.getByRole('status')).toContainText('BK-');

// HINDARI (cek sekali saja, rawan flaky)
expect(await page.getByRole('status').isVisible()).toBe(true);
\`\`\``,
    assignmentTitle: 'PR Ringan Sesi 2 — Detail Ruang atau Batal Booking',
    assignmentMarkdown:
      'Tambahkan 1 flow Web UI tambahan: halaman detail **`/spaces/:id`** (breadcrumb + slot checker) **atau** pembatalan booking lewat modal konfirmasi (`Ya, Batalkan`) + verifikasi status berubah menjadi `CANCELLED`. Jangan pakai `waitForTimeout()` atau `.first()` membabi buta.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: ['pw-get-by-role', 'pw-locators-boss', 'pw-assertions-boss'],
  },
  {
    slug: 'sesi-3',
    sessionNumber: 3,
    title: 'Struktur Framework Rapi (Helper & POM), Trace Viewer & Git PR',
    summary:
      'Rapikan kode secara bertahap dari helper function ke Page Object minimalis, diagnosis error berbasis bukti dengan Trace Viewer, dan buka Pull Request pertama.',
    coreComponents: 'Framework Structure · #5 Debugger (Trace Viewer)',
    durationLabel: '90 mnt',
    scheduleLabel: 'Minggu 3',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-3',
    contentMarkdown: `## Tujuan Sesi 3

Menata struktur repo (\`tests/web/\`, \`helpers/\`, \`pages/\`), memisahkan Page Object dari assertion bisnis, mendiagnosis failure berbasis bukti lewat **Trace Viewer**, dan membuka **Pull Request** Git pertama.

## Helper Function Dulu → Baru POM Minimalis

- Tidak semua hal wajib jadi \`class\`. Helper function biasa seperti \`daysFromNow(7)\` dan \`loginAs(page, email, password)\` sangat sah dan mudah dibaca.
- Gunakan \`class\` (contoh: \`LoginPage\`, \`BookingDrawer\`) ketika sekumpulan locator dan aksi milik 1 halaman/komponen mulai sering dipakai ulang.
- **Aturan Emas POM Minimalis:** *Page Object memegang locator & aksi; file \`.spec.ts\` memegang test intent & assertion bisnis.*

## Decision Card Step 6 (Triage Trace Viewer)

Saat membuka \`npx playwright test --trace on\`, cek Action Log, Before/After DOM Snapshot, Network, dan Console:

1. **Test Bug** (locator salah, lupa \`await\`, ekspektasi keliru) → perbaiki kode test.
2. **Data / Env Bug** (bentrok \`409\`, tanggal hardcode basi, \`.env\` salah) → perbaiki isolasi/data (pakai helper \`daysFromNow(7)\`).
3. **App Bug** (produk melanggar aturan PRD) → **JANGAN ubah assertion biar hijau!** Lapor bug ke Dev lengkap dengan file Trace.`,
    assignmentTitle: 'PR Pertama — Refactor POM Minimalis + PR Checklist',
    assignmentMarkdown:
      'Refactor seluruh Web test Sesi 1–2 ke struktur `helpers/` + `pages/` (assertion tetap eksplisit di `.spec.ts`), buka branch & Pull Request di GitHub, dan centang **PR Checklist 3 Baris** di bawah ini.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: ['pom-login-basics', 'pw-debug-flaky-test'],
  },
  {
    slug: 'sesi-4',
    sessionNumber: 4,
    title: 'Playwright API Testing, Multi-Project, Auth Chaining & Security',
    summary:
      'Pisahkan project api dan chromium di Test Runner, amankan kredensial di .env, rangkai token JWT, dan uji kasus negatif/security 401/403/404/409/422.',
    coreComponents: '#2 Driver (APIRequestContext) · #1 Multi-Project · #3 API Assertions',
    durationLabel: '90 mnt',
    scheduleLabel: 'Minggu 4',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-4',
    contentMarkdown: `## Tujuan Sesi 4

Memisahkan project \`api\` dan \`chromium\` di \`playwright.config.ts\`, mengelola \`SANDBOX_ID\` & kredensial aman lewat \`.env\`, melakukan JWT Auth Chaining, dan menulis assertion bisnis + security API.

## Peringatan Penting \`extraHTTPHeaders\`

> **Jangan** menambahkan blok \`extraHTTPHeaders\` terpisah di level project \`api\`! Di Playwright, \`extraHTTPHeaders\` di level project **menimpa (_overwrite_)** top-level \`use.extraHTTPHeaders\` sehingga header \`X-Sandbox-Id\` bisa hilang diam-diam dan membuat peserta tabrakan di sandbox \`"default"\`.

## Peta Status Code Negatif & Security

- **\`401\` (AuthN):** belum login / token rusak / token lintas sandbox.
- **\`403\` (AuthZ):** RBAC beda role (\`APPROVER\` akses endpoint \`MEMBER\`) atau IDOR (akses booking/notifikasi milik user lain).
- **\`404\`:** resource tidak ditemukan.
- **\`409\`:** state conflict / double-booking slot yang sama.
- **\`422\`:** validasi input atau aturan bisnis gagal (tanggal lampau, voucher expired, alasan reject kosong).

## Anti-Hijau Palsu (Step 7)

Jangan berhenti di \`expect(res.status()).toBe(201)\` — validasi juga aturan bisnis di body JSON (\`totalAmount\`, \`status\`, \`bookingCode\`, pesan error spesifik).`,
    assignmentTitle: 'PR Sesi 4 — 5 Skenario API + GitHub Actions CI',
    assignmentMarkdown:
      'Lengkapi minimal **5 skenario API** (positive + negative/RBAC/IDOR) di `tests/api/`, lalu pasang `.github/workflows/playwright.yml` lengkap dengan GitHub Secrets. Tempel **link PR** dan **link run GitHub Actions CI** di bawah.',
    assignmentEnabled: true,
    requiresCiUrl: true,
    requiresSelfCheck: false,
    practiceSlugs: [],
  },
  {
    slug: 'sesi-5',
    sessionNumber: 5,
    title: 'Fixtures & Isolasi, Hybrid E2E, CI Trace & Live Demo AI Audit',
    summary:
      'Kuasai batas BrowserContext vs backend state, refactor Hybrid E2E ke custom fixture memberApi (dispose + X-Sandbox-Id eksplisit), bedah Trace CI, dan audit Git diff AI.',
    coreComponents: '#4 Fixtures & Lifecycle · #1/#5 CI Artifacts · AI Audit',
    durationLabel: '90 mnt',
    scheduleLabel: 'Minggu 5',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-5',
    contentMarkdown: `## Tujuan Sesi 5

Menguasai custom fixtures & lifecycle (\`setup → await use(value) → dispose()\`), membangun alur Hybrid E2E lintas role, membaca Trace artifact dari CI, dan mengaudit kode hasil AI.

## Isolasi Browser State vs Backend State

- \`BrowserContext\` hanya mengisolasi cookies/localStorage/session browser — **bukan** database backend!
- **Peringatan Playwright penting:** \`playwright.request.newContext()\` **tidak mewarisi** \`use.extraHTTPHeaders\` dari \`playwright.config.ts\`. Selalu kirim header \`'X-Sandbox-Id': process.env.SANDBOX_ID\` secara eksplisit di dalam custom fixture \`memberApi\`, dan pastikan cleanup \`await ctx.dispose()\` selalu dipanggil.

## 6-Point AI Code Audit Checklist

1. **Zero Hard-Coded Waits** — tidak ada \`waitForTimeout()\`.
2. **Semantic Locators First** — \`getByRole\`, \`getByLabel\`, \`getByText\`.
3. **No Blind \`.first()\` / \`.nth()\`** — persempit lewat container scoping.
4. **Meaningful Business Assertions** — bukan hijau palsu cek HTTP 200 saja.
5. **State Isolation & Cleanup** — \`X-Sandbox-Id\` + reset + \`await ctx.dispose()\`.
6. **Zero Secrets & No Stale Hardcoded Dates** — gunakan \`.env\` & helper \`daysFromNow(7)\`.`,
    assignmentTitle: 'PR Final (H-1 Demo Day) — Hybrid E2E + Repo Lengkap',
    assignmentMarkdown:
      'Pastikan repo portofoliomu mencakup: **Web + POM Minimalis + 5 Skenario API + 1 Hybrid E2E dengan custom fixture `memberApi` (`dispose()`) + GitHub Actions CI hijau**. Kirim link repo/PR dan link CI run hijau.',
    assignmentEnabled: true,
    requiresCiUrl: true,
    requiresSelfCheck: false,
    practiceSlugs: [],
  },
  {
    slug: 'sesi-6',
    sessionNumber: 6,
    title: 'Final Project Demo Day & Lightning Code Review',
    summary:
      'Presentasi portofolio repo Playwright dari nol, comprehension check 5 Core Components, dan roadmap lanjutan menuju Ngulik Maestro.',
    coreComponents: 'Sintesis 5 Core Components · Portfolio Review',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 6 (Demo Day)',
    status: 'LOCKED',
    checkpointBranch: null,
    contentMarkdown: `## Rubrik Kelulusan & Portfolio Checklist

1. **Struktur Repo dari Scratch & Kebersihan Git:** \`tests/web/\`, \`tests/api/\`, \`pages/\`, \`helpers/\`, \`fixtures/\`, \`playwright.config.ts\`, \`.env\` + \`.env.example\`, dan **nol secret bocor**.
2. **Cakupan Test Suite Fundamental:**
   - Minimal 2 alur Web UI Member (positive + negative) dengan POM minimalis & tanpa \`waitForTimeout\`.
   - Minimal 5 skenario API (auth chaining + \`401\`, \`403\` RBAC/IDOR, \`409\`, \`422\`).
   - Minimal 1 Hybrid E2E multi-role memakai custom fixture \`memberApi\` dengan \`ctx.dispose()\` & \`X-Sandbox-Id\`.
3. **CI, HTML Report & Trace Hijau:** Workflow GitHub Actions aktif untuk \`api\` & \`chromium\` berstatus **hijau** + artifact laporan.
4. **Pemahaman Nyata 5 Core Components:** Mampu menjelaskan peran Runner, Driver, Assertions, Fixtures, dan Debugger di dalam kode sendiri.`,
    assignmentTitle: 'Submit Final Demo Day + Self-Check 5 Core Components',
    assignmentMarkdown:
      'Kirim link **repository GitHub final**, **link run GitHub Actions CI berstatus hijau**, dan lengkapi **Self-Check 5 Core Components** paling lambat H-1 sebelum Sesi 6 dimulai.',
    assignmentEnabled: true,
    requiresCiUrl: true,
    requiresSelfCheck: true,
    practiceSlugs: [],
  },
];

export interface SeedWorkshopResult {
  cohortId: string;
  cohortSlug: string;
  createdCohort: boolean;
  createdSessions: number;
  createdResources: number;
}

export async function seedNgulikPlaywrightBatch1(): Promise<SeedWorkshopResult> {
  const cohortSlug = 'ngulik-playwright-batch-1';
  let createdCohort = false;
  let createdSessions = 0;
  let createdResources = 0;

  let cohort = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, cohortSlug),
  });

  if (!cohort) {
    const [inserted] = await db
      .insert(workshopCohorts)
      .values({
        slug: cohortSlug,
        courseKey: 'ngulik-playwright',
        title: 'Ngulik Playwright — Batch 1',
        subtitle: 'Dari QA Manual ke Web + API Automation (Fundamental-First)',
        description:
          'Ruang kelas privat cohort Batch 1 (6 sesi live + Sesi 0 onboarding). Berisi video persiapan, handout, rekaman sesi live, link checkpoint repo, dan pengumpulan PR mingguan.',
        status: 'ACTIVE',
        scheduleSummary: '6 Sesi (@90 menit · 1×/minggu) + Sesi 0 Onboarding',
        startDateLabel: 'Pertengahan Januari',
        capacity: 10,
        sutUrl: 'https://labs.testingwithekki.com',
        sutDocsUrl: 'https://labs.testingwithekki.com/docs',
        announcementMarkdown:
          'Selamat datang di ruang kelas **Ngulik Playwright Batch 1**! Mulai dari **Sesi 0** di bawah ini untuk cek panduan setup, JS/TS Basics Survival Guide, dan kirim bukti Readiness Gate (repo GitHub pertama). Video persiapan & rekaman sesi live akan muncul langsung di sini.',
      })
      .returning();

    if (!inserted) {
      throw new Error('Failed to create ngulik-playwright-batch-1 cohort');
    }
    cohort = inserted;
    createdCohort = true;
  }

  for (const sessionDef of BATCH_1_SESSIONS) {
    const existingSession = await db.query.workshopSessions.findFirst({
      where: and(
        eq(workshopSessions.cohortId, cohort.id),
        eq(workshopSessions.slug, sessionDef.slug),
      ),
    });

    if (!existingSession) {
      await db.insert(workshopSessions).values({
        cohortId: cohort.id,
        slug: sessionDef.slug,
        sessionNumber: sessionDef.sessionNumber,
        title: sessionDef.title,
        summary: sessionDef.summary,
        coreComponents: sessionDef.coreComponents,
        durationLabel: sessionDef.durationLabel,
        scheduleLabel: sessionDef.scheduleLabel,
        status: sessionDef.status,
        checkpointBranch: sessionDef.checkpointBranch,
        contentMarkdown: sessionDef.contentMarkdown,
        assignmentTitle: sessionDef.assignmentTitle,
        assignmentMarkdown: sessionDef.assignmentMarkdown,
        assignmentEnabled: sessionDef.assignmentEnabled,
        requiresCiUrl: sessionDef.requiresCiUrl,
        requiresSelfCheck: sessionDef.requiresSelfCheck,
        practiceSlugs: sessionDef.practiceSlugs,
      });
      createdSessions += 1;
    }
  }

  const existingResources = await db.query.workshopResources.findMany({
    where: eq(workshopResources.cohortId, cohort.id),
  });

  if (existingResources.length === 0) {
    await db.insert(workshopResources).values([
      {
        cohortId: cohort.id,
        sessionId: null,
        kind: 'LINK',
        title: 'Space Booking SUT v2.0 (Aplikasi Latihan)',
        description:
          'Aplikasi latihan full-stack dengan 12 ruang, 5 rute web, isolasi X-Sandbox-Id, dan POST /testing/reset.',
        url: 'https://labs.testingwithekki.com',
        sortOrder: 10,
        isVisible: true,
      },
      {
        cohortId: cohort.id,
        sessionId: null,
        kind: 'LINK',
        title: 'Swagger OpenAPI Docs (/docs)',
        description:
          'Dokumentasi interaktif seluruh REST API endpoint, payload, status code, dan error contract.',
        url: 'https://labs.testingwithekki.com/docs',
        sortOrder: 20,
        isVisible: true,
      },
    ]);
    createdResources = 2;
  }

  return {
    cohortId: cohort.id,
    cohortSlug: cohort.slug,
    createdCohort,
    createdSessions,
    createdResources,
  };
}
