## Selamat Datang di Ngulik Playwright — Batch 1

Selamat datang di **Ngulik Playwright** (*Fundamental-First, Built from Scratch*)! Estimasi **Readiness Gate wajib: ~15 menit** (4 langkah setup di bawah). Bagian **Contekan JS/TS** ada di tab terpisah & bersifat **opsional** — boleh dibaca santai nanti sebelum Sesi 1.

> [!IMPORTANT]
> **Belum perlu menjalankan `npm init playwright@latest` sebelum Sesi 1.** Kita hanya melakukan *pre-cache* binary Chromium di Sesi 0, lalu memulai inisialisasi project Playwright bersama-sama dari folder kosong di Sesi 1 supaya setiap file (`package.json`, `playwright.config.ts`, `.gitignore`) dipahami dari nol.

---

## Peta 2-Zona: 7-Step Testing Workflow

Kamu tidak mulai dari nol. **7 Langkah** adalah alur kerja harian QA dari hulu ke hilir; **5 Core Components** adalah 5 mesin di dalam Playwright yang menjalankan Langkah 3 sampai 7:

> [!TIP]
> **Belum familiar dengan istilah teknis di Zona 2?** Santai saja — itu peta jalan 6 minggu ke depan dan semuanya akan kita bedah pelan-pelan dari nol!

- **Zona 1 — Modal Utamamu dari Manual QA:**
  1. **Requirement analysis** — baca **PRD** (dokumen aturan bisnis seperti `>= Rp 500.000`, voucher, hak akses antar role) dan **Swagger `/docs`** (halaman daftar endpoint API aplikasi latihan).
  2. **Writing tests** — rumuskan skenario positive, negative, boundary, dan security sebelum menulis 1 baris kode pun.
- **Zona 2 — Translasi ke Playwright (6 Minggu Ini):**
  3. **Create automation test** — `#2 Driver`, `#3 Assertions`, `#4 Fixtures` (+ `helpers/`, `pages/`).
  4. **Execute tests** — `#1 Test Runner` (UI Mode, multi-project, dan **CI** = *Continuous Integration*, komputer otomatis gratis di GitHub yang menjalankan test saat kode di-push).
  5. **Debug failing tests** — `#5 Debugger & Observability` (UI Mode, Trace Viewer, CI Artifacts).
  6. **Fix failing tests** — Triage akar masalah: *Test Bug* · *Data/Env Bug* · atau *App Bug*.
  7. **Passed tests** — *Trustworthy Green* (assertion bisnis valid + repeatable + CI hijau).

---

## Panduan Setup 1 Halaman (Readiness Gate 48 Jam)

### Langkah 1 — Install Tooling Dasar

Pastikan 3 alat inti berikut terpasang di laptopmu:

1. **Node.js 22+ (LTS):** Unduh dari [nodejs.org](https://nodejs.org) (pilih versi LTS 22+).
2. **VS Code:** Unduh dari [code.visualstudio.com](https://code.visualstudio.com).
3. **Git + Akun GitHub:** Unduh Git dari [git-scm.com](https://git-scm.com) (saat install di Windows cukup klik **Next** terus dengan pengaturan bawaan; pengguna Windows otomatis mendapat **Git Bash**), dan pastikan punya akun [github.com](https://github.com).

Buka terminal di VS Code lewat menu atas **Terminal → New Terminal** (atau tekan `Ctrl + \`` di Windows maupun macOS — tombol backtick `` ` `` ada di sebelah kiri angka `1`), lalu verifikasi:

```bash
node -v        # wajib v22.x atau lebih baru
npm -v         # minimal 10.x
git --version  # git version 2.x
```

> [!NOTE]
> **Catatan Windows & macOS:**
> - **Windows:** Jika muncul error `'node' is not recognized...` atau `'git' is not recognized...`, **tutup total VS Code lalu buka kembali** supaya VS Code membaca instalasi baru.
> - **macOS:** Jika `git --version` memunculkan popup *Install Command Line Developer Tools*, klik **Install** dan tunggu selesai (~5–15 menit).

### Langkah 2 — Khusus Pengguna Windows (Cek PowerShell `ExecutionPolicy`)

Jika menjalankan `npm -v` atau `npx` di PowerShell Windows memunculkan error merah `running scripts is disabled on this system`, pilih salah satu solusi berikut:

- **Opsi A (Direkomendasikan di PowerShell):**
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```
  *(Jika muncul konfirmasi `[Y] Yes / [N] No`, ketik **`Y`** lalu tekan Enter.)*
- **Opsi B:** Ganti default terminal di VS Code ke **Git Bash** (klik panah di sebelah tombol `+` pada panel Terminal → pilih `Git Bash`).

### Langkah 3 — Pre-Cache Browser Chromium (Wajib Sebelum Sesi 1!)

Jalankan perintah berikut langsung di terminal VS Code (bebas dari folder mana saja) agar binary Chromium (~150–250 MB) sudah tersimpan di cache OS laptopmu sebelum Sesi 1 dimulai:

```bash
npx playwright@latest install chromium
```

> [!TIP]
> **Tips:** Jika terminal bertanya `Ok to proceed? (y)`, ketik **`y`** lalu tekan Enter dan tunggu download selesai (~1–3 menit). Cukup `chromium` dulu (tidak perlu Firefox/WebKit).

### Langkah 4 — Buat Repo GitHub Pertama & `git push`

1. Login ke GitHub → klik **New Repository** → beri nama **`space-booking-playwright-e2e`** *(nama yang langsung jelas saat dibuka HR/Hiring Manager di GitHub portofoliomu!)*, pilih **Public**, dan **jangan centang *Add README*** (kita buat sendiri biar belajar dari nol).
2. Di terminal VS Code, jalankan perintah berikut:

```bash
git config --global user.name "Nama Lengkapmu"
git config --global user.email "email-github@contoh.com"

mkdir space-booking-playwright-e2e
cd space-booking-playwright-e2e
git init -b main
```

3. **Buka folder tersebut di VS Code:** klik menu **File → Open Folder...** → pilih folder `space-booking-playwright-e2e` yang baru dibuat.
4. Di panel kiri VS Code (Explorer), klik ikon **New File** → beri nama persis **`README.md`** *(pastikan tidak tersimpan sebagai `README.md.txt`!)* → isi perkenalan singkat (nama, peran QA saat ini, 1 target utamamu di Batch 1), **hasil `node -v`**, dan baris **`Chromium pre-cache: DONE`**. Simpan dengan `Ctrl + S` / `Cmd + S`.
5. Buka terminal lagi di VS Code (**Terminal → New Terminal**), lalu commit & push (hapus tanda `<` dan `>` saat mengganti `<username>`):

```bash
git add README.md
git commit -m "chore: init repo space-booking-playwright-e2e"
git remote add origin https://github.com/<username>/space-booking-playwright-e2e.git
git push -u origin main
```

> [!IMPORTANT]
> **Login GitHub saat `git push` Pertama (Wajib Tahu!):**
> - **Windows:** Saat popup **Git Credential Manager** muncul (cek taskbar jika tertutup di belakang VS Code), klik **Sign in with your browser** → klik **Authorize**.
> - **macOS (atau jika diminta Username/Password di terminal):** GitHub sudah **tidak menerima password akun biasa** di terminal. Cara termudah: klik ikon profil akun di pojok kiri bawah VS Code → pilih **Sign in with GitHub** → lalu jalankan `git push -u origin main` lagi (atau klik tombol **Publish Branch** di tab Source Control VS Code).

6. Refresh halaman repo di GitHub untuk memastikan `README.md` sudah tampil, lalu kirim **link repository tersebut** pada form **Readiness Gate** di bagian bawah halaman ini.

---

## Peta Ringkas: Space Booking SUT v2.0

Seluruh latihan live dan proyek akhir memakai aplikasi full-stack **TWE Space** (*same-origin* = Web UI, REST API, dan Swagger berada di 1 domain yang sama):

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
3. `/spaces/:id` — detail ruang (`:id` adalah penanda ID ruang, contoh `/spaces/space-jkt-merdeka`), breadcrumb, dan **Slot Availability Checker**.
4. `/bookings` — daftar booking saya, 5 status filter tabs, modal detail/cancel, panel notifikasi, dan panel **Riwayat Saldo**.
5. `/approvals` — dashboard khusus `APPROVER` lengkap dengan pencarian pengajuan & modal Reject.

> [!NOTE]
> **Isolasi Data Pribadi:** Cek `X-Sandbox-Id` pribadimu di kartu **Setup Pribadi** pada halaman utama Cohort (misal `batch1-budi`). Saat membuka `https://labs.testingwithekki.com` manual di Chrome biasa, kamu memakai ruang demo bersama (`default`). Begitu test dijalankan lewat **Playwright**, `extraHTTPHeaders` di `playwright.config.ts` otomatis menyisipkan `X-Sandbox-Id` ke **baik browser Chromium (Web UI) maupun API** — sehingga datamu 100% terpisah dan bisa di-reset instan (<100ms) lewat `POST /testing/reset`.

> [!TIP]
> **Absensi Kehadiran:** Absensi tidak perlu diisi manual oleh peserta — mentor mencatat kehadiranmu saat sesi live, dan statusnya otomatis tampil di kartu tiap sesi pada halaman **Ruang Kelas**.

---

<!-- OPTIONAL_TAB: Contekan JS/TS (Opsional) -->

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

const body = { token: 'eyJ...', role: 'MEMBER' };
const { token } = body; // sama dengan: const token = body.token;
```

### 4. Function & Arrow Function (`() => {}`)

```ts
// Tidak perlu hafal rumus tanggal ini — cukup tahu fungsinya menghasilkan 'YYYY-MM-DD'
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

> [!TIP]
> **Bonus Mini — Backtick (`` `...` ``), `Date.now()`, dan Pola Teks / RegEx (`/.../`):**
> - **Backtick `` `...` ``** (tombol di kiri angka `1`) bisa menyisipkan variabel lewat `${...}`, contoh: `` `Bearer ${token}` `` atau `` `member+${Date.now()}@twe.test` `` (`Date.now()` menghasilkan angka unik milidetik). Hati-hati: petik biasa `'...'` **tidak** bisa menyisipkan variabel!
> - **RegEx `/.../`** mencocokkan pola teks secara fleksibel: `/\/spaces$/` berarti URL berakhir dengan `/spaces`; huruf `i` di `/kedaluwarsa/i` berarti tidak peduli huruf besar/kecil.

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

### Ringkasan Cepat "Membaca 1 Blok Test Playwright"

```ts
import { test, expect } from '@playwright/test';

test('member bisa login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('member1@twe.test');
  await page.getByLabel('Password', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).toHaveURL(/\/spaces$/);
});
```

- `import ...` → ambil `test` dan `expect` dari Playwright.
- `test('...', ...)` → daftarkan skenario ke **#1 Test Runner**.
- `async ({ page }) => { ... }` → arrow function menerima tab browser (`page`).
- `await page...` → perintah ke **#2 Driver**.
- `await expect(...)` → web-first auto-retrying **#3 Assertions**.

---

## Latihan Interaktif Opsional di TestingWithEkki (`/id/practice`)

> [!NOTE]
> **100% opsional** (pemanasan mandiri di browser tanpa install apa pun, bukan syarat wajib kelas):

| Topik | Challenge & Link Langsung | Paling Membantu Untuk |
| :--- | :--- | :--- |
| **Variabel & Tipe Data** | [`js-variables-types`](https://testingwithekki.com/id/practice/js-variables-types) | Sesi 1 (`const` vs `let`, `string`/`number`/`boolean`) |
| **Object (Test Data JSON)** | [`js-objects-for-tests`](https://testingwithekki.com/id/practice/js-objects-for-tests) | Sesi 1 & 4 (payload `POST /bookings`, response JSON) |
| **Array (Daftar Data)** | [`js-arrays-test-data`](https://testingwithekki.com/id/practice/js-arrays-test-data) | Sesi 4 (validasi list `body.items`) |
| **Function & Arrow Function** | [`js-functions-basics`](https://testingwithekki.com/id/practice/js-functions-basics) · [`js-arrow-functions`](https://testingwithekki.com/id/practice/js-arrow-functions) | Sesi 1 & 3 (callback `test()`, helper function) |
| **Destructuring** | [`js-destructuring`](https://testingwithekki.com/id/practice/js-destructuring) | Sesi 1 & 4 (`{ page }`, `const { token } = body`) |
| **`async` / `await`** | [`async-await-basics`](https://testingwithekki.com/id/practice/async-await-basics) | Sesi 1–5 (anti lupa `await` & race condition) |
| **Dasar TypeScript & `interface`** | [`ts-type-annotations`](https://testingwithekki.com/id/practice/ts-type-annotations) · [`ts-interfaces-basics`](https://testingwithekki.com/id/practice/ts-interfaces-basics) | Sesi 3 & 4 (autocomplete & kontrak payload API) |
