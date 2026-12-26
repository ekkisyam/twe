## Selamat Datang di Ngulik Playwright — Batch 1

Selamat datang di **Ngulik Playwright** (*Fundamental-First, Built from Scratch*)! Di Sesi 0 ini kita menyiapkan lingkungan kerja teknis, melakukan *pre-cache* browser Chromium, mengenal **Space Booking SUT v2.0**, dan membangun jembatan dari keahlian QA Manual harianmu ke Playwright.

> **Penting:** **Belum perlu menjalankan `npm init playwright@latest` sebelum Sesi 1.** Kita hanya melakukan *pre-cache* binary Chromium di Sesi 0, lalu memulai inisialisasi project Playwright bersama-sama dari folder kosong di Sesi 1 supaya setiap file (`package.json`, `playwright.config.ts`, `.gitignore`) dipahami dari nol.

---

## Peta 2-Zona: 7-Step Testing Workflow

Kamu tidak mulai dari nol. **7 Langkah** adalah alur kerja harian QA dari hulu ke hilir; **5 Core Components** adalah 5 mesin di dalam Playwright yang menjalankan Langkah 3 sampai 7:

- **Zona 1 — Modal Utamamu dari Manual QA:**
  1. **Requirement analysis** — baca PRD, aturan bisnis (`>= Rp 500.000`, voucher, RBAC/IDOR), dan Swagger `/docs`.
  2. **Writing tests** — rumuskan skenario positive, negative, boundary, dan security sebelum menulis 1 baris kode pun.
- **Zona 2 — Translasi ke Playwright (6 Minggu Ini):**
  3. **Create automation test** — `#2 Driver`, `#3 Assertions`, `#4 Fixtures` (+ `helpers/`, `pages/`).
  4. **Execute tests** — `#1 Test Runner` (UI Mode, multi-project, GitHub Actions CI).
  5. **Debug failing tests** — `#5 Debugger & Observability` (UI Mode, Trace Viewer, CI Artifacts).
  6. **Fix failing tests** — Triage akar masalah: *Test Bug* · *Data/Env Bug* · atau *App Bug*.
  7. **Passed tests** — *Trustworthy Green* (assertion bisnis valid + repeatable + CI hijau).

---

## Panduan Setup 1 Halaman (Readiness Gate 48 Jam)

### Langkah 1 — Install Tooling Dasar

Pastikan 3 alat inti berikut terpasang di laptopmu:

1. **Node.js 22+ (LTS):** Unduh dari [nodejs.org](https://nodejs.org) (pilih versi LTS 22+).
2. **VS Code:** Unduh dari [code.visualstudio.com](https://code.visualstudio.com).
3. **Git + Akun GitHub:** Unduh Git dari [git-scm.com](https://git-scm.com) (pengguna Windows otomatis mendapat **Git Bash**), dan pastikan punya akun [github.com](https://github.com).

Verifikasi di terminal VS Code (`Ctrl + \`` / `Cmd + \``):

```bash
node -v        # wajib v22.x atau lebih baru
npm -v         # minimal 10.x
git --version  # git version 2.x
```

### Langkah 2 — Khusus Pengguna Windows (Cek PowerShell `ExecutionPolicy`)

Jika menjalankan `npm -v` atau `npx` di PowerShell Windows memunculkan error merah `running scripts is disabled on this system`, pilih salah satu solusi berikut:

- **Opsi A (Direkomendasikan di PowerShell):**
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```
- **Opsi B:** Ganti default terminal di VS Code ke **Git Bash** (klik panah di sebelah tombol `+` pada panel Terminal → pilih `Git Bash`).

### Langkah 3 — Pre-Cache Browser Chromium (Wajib Sebelum Sesi 1!)

Jalankan perintah berikut **di luar folder project** (bebas dari folder mana saja) agar binary Chromium (~150–250 MB) sudah tersimpan di cache OS laptopmu sebelum Sesi 1 dimulai:

```bash
npx playwright@latest install chromium
```

> **Kenapa dilakukan di Sesi 0?** Supaya saat 10 peserta menjalankan `npm init playwright@latest` secara bersamaan di Sesi 1, tidak ada yang habis waktu menunggu download browser. Cukup `chromium` dulu (tidak perlu download Firefox/WebKit).

### Langkah 4 — Buat Repo GitHub Pertama & `git push`

1. Login ke GitHub → klik **New Repository** → beri nama `ngulik-playwright-<nama>` (contoh: `ngulik-playwright-budi`), pilih **Public**, jangan centang *Initialize with README* dulu (biar belajar dari nol).
2. Di laptopmu, jalankan perintah berikut (ganti nama, email, dan `<username>`):

```bash
git config --global user.name "Nama Lengkapmu"
git config --global user.email "email-github@contoh.com"

mkdir ngulik-playwright-budi
cd ngulik-playwright-budi
git init -b main
```

3. Buat file `README.md` berisi perkenalan singkat (nama, peran QA saat ini, dan 1 target utamamu di Batch 1), lalu commit & push:

```bash
git add README.md
git commit -m "chore: init repo ngulik playwright batch 1"
git remote add origin https://github.com/<username>/ngulik-playwright-<nama>.git
git push -u origin main
```

4. Kirim link repository tersebut pada form **Readiness Gate** di bagian bawah halaman ini.

---

## Peta Ringkas: Space Booking SUT v2.0

Seluruh latihan live dan proyek akhir memakai aplikasi full-stack **TWE Space** (*same-origin* Web UI + REST API + Swagger Docs):

- **Web UI & Base URL:** `https://labs.testingwithekki.com`
- **Swagger API Contract:** `https://labs.testingwithekki.com/docs`
- **Health Check:** `https://labs.testingwithekki.com/health` (`{ "status": "ok" }`)

### 2 Role & 3 Akun Demo (Password semua akun: `Password123!`)

| Role | Email | Nama | Hak Akses & Peran Uji |
| :--- | :--- | :--- | :--- |
| **`MEMBER`** | `member1@twe.test` | Budi Santoso | Saldo awal Rp 1.000.000; pesan ruang, simulasi voucher, lihat/batal booking sendiri, lihat notifikasi & riwayat saldo. |
| **`MEMBER`** | `member2@twe.test` | Siti Rahma | Akun Member kedua untuk menguji celah keamanan **IDOR (`403`)** lintas pemilik data. |
| **`APPROVER`** | `approver@twe.test` | Andi Wijaya | Tinjau antrean booking bernilai tinggi (`>= Rp 500.000`), klik **Approve** atau **Reject** (wajib alasan). |

### 5 Halaman Web UI & Isolasi `X-Sandbox-Id`

1. `/login` & `/register` — form autentikasi + toggle `Tampilkan password`.
2. `/spaces` — katalog **12 ruang** di 4 kota (`Jakarta`, `Bandung`, `Yogyakarta`, `Surabaya`), paginasi 6 item/halaman, filter & Slide-Over Booking Drawer.
3. `/spaces/:id` — detail ruang, breadcrumb, dan **Slot Availability Checker**.
4. `/bookings` — daftar booking saya, 5 status filter tabs, modal detail/cancel, panel notifikasi, dan panel **Riwayat Saldo**.
5. `/approvals` — dashboard khusus `APPROVER` lengkap dengan pencarian pengajuan & modal Reject.

> **Isolasi Data Pribadi:** Cek `X-Sandbox-Id` pribadimu di kartu **Setup Pribadi** pada halaman utama Cohort (misal `batch1-budi`). Setiap request dengan header tersebut mendapatkan database ruang latihan terpisah yang bisa di-reset instan (<100ms) lewat `POST /testing/reset`.

---

## JS/TS Basics Survival Guide untuk QA

Kamu **tidak perlu menghafal seluruh JavaScript/TypeScript** sebelum Sesi 1 — cukup kenali **7 pola inti** yang muncul setiap hari di Playwright:

### 1. `const` vs `let` & Tipe Data Dasar

```ts
const spaceName = 'Ruang Merdeka'; // string (teks)
const attendees = 4;               // number (angka)
const needsApproval = false;       // boolean (true / false)

let retryCount = 0;
retryCount = 1; // boleh diubah nilainya
```

Pakai `const` sebagai default; pakai `let` hanya kalau nilainya memang akan berubah.

### 2. Object `{}` & Array `[]`

```ts
// Object = satu paket data (key: value)
const bookingPayload = {
  spaceId: 'space-jkt-merdeka',
  date: '2027-06-15',
  startTime: '09:00',
  endTime: '11:00',
  attendees: 4,
};

// Array = daftar banyak item (hitungan index mulai dari 0)
const cities = ['Jakarta', 'Bandung', 'Yogyakarta', 'Surabaya'];
const firstCity = cities[0]; // 'Jakarta'
```

### 3. Destructuring (`{ page }`, `{ token }`)

```ts
test('login berhasil', async ({ page }) => {
  await page.goto('/login');
});

const body = await loginRes.json();
const { token } = body; // sama dengan: const token = body.token;
```

### 4. Function & Arrow Function (`() => {}`)

```ts
function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10); // format 'YYYY-MM-DD'
}

test('katalog ruang tampil', async ({ page }) => {
  const bookingDate = daysFromNow(7);
  await page.goto(`/spaces?date=${bookingDate}`);
});
```

### 5. `async` / `await` (Paling Penting di Playwright!)

```ts
// BENAR: tunggu aksi selesai sebelum lanjut ke baris berikutnya
await page.goto('/login');
await page.getByRole('button', { name: 'Masuk' }).click();
await expect(page).toHaveURL(/\/spaces$/);

// SALAH: lupa await! Test melompat & menimbulkan race condition / false positive
page.getByRole('button', { name: 'Masuk' }).click();
```

### 6. `import` / `export` & Helper Function

```ts
// helpers/auth.helper.ts
import type { Page } from '@playwright/test';

export async function loginAs(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}
```

### 7. TypeScript Secukupnya (`: string`, `: Page`, `interface`)

```ts
interface BookingPayload {
  spaceId: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose?: string; // tanda ? artinya opsional
}
```

Anggap TypeScript sebagai **pemeriksa ejaan otomatis** di VS Code agar typo nama field atau argumen langsung ketahuan sebelum test dijalankan.

### Ringkasan Cepat "Baca 1 Baris Test Playwright"

```ts
import { test, expect } from '@playwright/test';

test('member bisa login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('member1@twe.test');
  await expect(page).toHaveURL(/\/spaces$/);
});
```

- `import ...` → ambil `test` dan `expect` dari Playwright.
- `test('...', ...)` → daftarkan skenario ke **#1 Test Runner**.
- `async ({ page }) => { ... }` → arrow function menerima tab browser (`page`).
- `await page...` → perintah ke **#2 Driver**.
- `await expect(...)` → web-first auto-retrying **#3 Assertions**.
