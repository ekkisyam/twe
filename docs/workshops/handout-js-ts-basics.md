# Handout Sesi 0/1 — JS/TS Basics Survival Guide untuk QA (Ngulik Playwright)

> **Untuk siapa:** QA Manual yang baru mulai ngoding dan ingin langsung paham saat membaca atau menulis kode Playwright TypeScript.  
> **Cara pakai:** Dibagikan sejak Sesi 0 sebagai contekan praktis. Kamu **tidak perlu menghafal seluruh JavaScript/TypeScript** — cukup kenali **7 pola inti** yang benar-benar muncul setiap hari di test Playwright.

---

## 7 Pola JS/TS yang Paling Sering Muncul di Playwright

Seluruh contoh di bawah memakai konteks aplikasi latihan **Space Booking SUT v2.0** (`https://labs.testingwithekki.com`).

### 1. `const` vs `let` & Tipe Data Dasar

```ts
const spaceName = 'Ruang Merdeka'; // string (teks)
const attendees = 4;               // number (angka)
const needsApproval = false;       // boolean (true / false)

let retryCount = 0;
retryCount = 1; // boleh diubah nilainya
```

- **Aturan praktis:** Pakai `const` sebagai pilihan utama (nilainya tidak diganti). Pakai `let` hanya kalau nilainya memang akan berubah di baris berikutnya.
- **Kenapa muncul di Playwright?** Untuk menyimpan URL, nama ruang, status, atau hasil response API supaya kode rapi dan tidak mengulang teks yang sama berkali-kali.

---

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

// Array = daftar banyak item
const cities = ['Jakarta', 'Bandung', 'Yogyakarta', 'Surabaya'];
const firstCity = cities[0]; // 'Jakarta' (hitungan mulai dari 0)
```

- **Kenapa muncul di Playwright?** Hampir semua request dan response REST API berbentuk JSON — yaitu gabungan Object `{}` dan Array `[]` (contoh: `POST /bookings` mengirim object payload, `GET /spaces` mengembalikan `body.items` berupa array).

---

### 3. Destructuring (`{ page }`, `{ token }`)

```ts
// Destructuring dari parameter fixture Playwright
test('login berhasil', async ({ page }) => {
  await page.goto('/login');
});

// Destructuring dari response JSON API (contoh object statis agar fokus ke sintaksnya)
const body = { token: 'eyJ...', role: 'MEMBER' };
const { token } = body;             // sama artinya dengan: const token = body.token;
```

- **Kenapa muncul di Playwright?** Tanda `{ page }` berarti: *"dari paket fixture milik Playwright, ambil properti `page` saja."* Begitu juga `const { token } = body` langsung mengambil field `token` tanpa harus mengetik `body.token` berulang kali.

---

### 4. Function & Arrow Function (`() => {}`)

```ts
// Function biasa: cocok untuk helper yang dipakai ulang
// Tidak perlu hafal rumus tanggal ini — cukup tahu fungsinya menghasilkan teks 'YYYY-MM-DD' sebanyak `days` hari ke depan
function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target.toISOString().slice(0, 10); // format 'YYYY-MM-DD'
}

// Arrow function: paling sering dipakai sebagai callback di test()
test('katalog ruang tampil', async ({ page }) => {
  const bookingDate = daysFromNow(7);
  await page.goto(`/spaces?date=${bookingDate}`);
});
```

> **Bonus Mini #1 — Template String (Backtick `` `...` ``) & `Date.now()`:**
> Beda petik tunggal `'...'` vs **backtick** `` `...` `` (tombol di sebelah kiri angka `1`): backtick bisa menyisipkan variabel lewat `${namaVariabel}`:
> - `` `Bearer ${token}` `` → menyisipkan token JWT (kalau pakai `'Bearer ${token}'`, server akan menolak `401`!).
> - `` `member+${Date.now()}@twe.test` `` → `Date.now()` menghasilkan angka unik dari waktu saat ini dalam milidetik agar email register tidak bentrok.

> **Bonus Mini #2 — Pola Teks / RegEx Secukupnya (`/.../`):**
> Tanda garis miring `/.../` dipakai untuk mencocokkan **pola teks** secara fleksibel:
> - `/\/spaces$/` → URL diakhiri dengan `/spaces` (`\/` artinya karakter garis miring literal, `$` artinya akhir teks).
> - `/kedaluwarsa/i` → memuat kata `"kedaluwarsa"`, dan huruf `i` di belakang artinya tidak peduli huruf besar/kecil.
> - `/BK-[A-Z0-9]+/` → teks berawalan `BK-` diikuti kombinasi huruf kapital/angka.
```

- **Kenapa muncul di Playwright?** Fungsi `test('nama skenario', async ({ page }) => { ... })` menerima **arrow function** berisi langkah-langkah pengujian yang akan dijalankan oleh Test Runner.

---

### 5. `async` / `await` (Paling Penting di Playwright!)

```ts
// ✅ BENAR: tunggu sampai halaman selesai dibuka & tombol selesai diklik
await page.goto('/login');
await page.getByRole('button', { name: 'Masuk' }).click();
await expect(page).toHaveURL(/\/spaces$/);

// ❌ SALAH: lupa await! Test langsung melompat ke baris berikutnya
page.getByRole('button', { name: 'Masuk' }).click(); // bisa bikin race condition / false positive
```

- **Kenapa muncul di Playwright?** Aksi browser dan request HTTP butuh waktu (tidak instan). Kata kunci `await` menyuruh kode *"tunggu proses ini selesai dulu baru lanjut ke baris berikutnya"*, dan fungsi yang memuat `await` wajib ditandai `async`.
- **Gejala lupa `await`:** Test lewat terlalu cepat, muncul error aneh seperti `Target closed`, atau assertion tidak benar-benar sempat dieksekusi.

---

### 6. `import` / `export` & Helper Function vs `class` Minimalis (Bekal Sesi 3)

Sebelum langsung masuk ke `class`, pahami dulu versi **Helper Function** biasa — ini jauh lebih ringan dan **sama-sama sah dipakai di project nyata**:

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

```ts
// tests/web/login.spec.ts
import { test, expect } from '@playwright/test';
import { loginAs } from '../../helpers/auth.helper';

test('member bisa login', async ({ page }) => {
  await loginAs(page, 'member1@twe.test', 'Password123!');
  await expect(page).toHaveURL(/\/spaces$/);
});
```

Saat alur di satu halaman makin banyak (locator + beberapa aksi), baru rapikan menjadi **Page Object Model (`class`) minimalis**:

```ts
// pages/LoginPage.ts
import type { Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/login');
  }

  async login(email: string, password: string) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Password', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: 'Masuk' }).click();
  }
}

// Cara pakai di spec:
// const loginPage = new LoginPage(page);
// await loginPage.goto();
// await loginPage.login('member1@twe.test', 'Password123!');
```

- **Kenapa tidak harus selalu `class`?** `class` berguna untuk mengelompokkan locator dan aksi milik satu halaman/komponen (contoh: `LoginPage`, `BookingDrawer`). Untuk aksi kecil lintas halaman (contoh: `daysFromNow`), **helper function biasa sudah cukup**.
- **Aturan emas Sesi 3:** `LoginPage` hanya menyimpan locator & aksi — **assertion (`expect(...)`) tetap ditulis jelas di file `.spec.ts`**.

---

### 7. TypeScript Secukupnya (`: string`, `: Page`, `interface`)

```ts
// interface = cetak biru bentuk data JSON (mencegah typo nama field)
interface BookingPayload {
  spaceId: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees: number;
  purpose?: string; // tanda '?' berarti opsional
}

const payload: BookingPayload = {
  spaceId: 'space-jkt-merdeka',
  date: '2027-06-15',
  startTime: '09:00',
  endTime: '11:00',
  attendees: 4,
};
```

- **Kenapa muncul di Playwright?** TypeScript bukan untuk bikin kode jadi rumit — fungsinya seperti **pemeriksa ejaan otomatis** di VS Code. Kalau kamu salah ketik `spaceid` (huruf kecil) atau lupa isi `attendees`, VS Code langsung memberi garis merah **sebelum** test dijalankan.
- **Belum perlu dipusingkan di Batch 1:** generics kompleks, conditional types, atau utility types lanjutan. Cukup pahami anotasi dasar (`string`, `number`, `boolean`, `Page`) dan `interface`.

---

## Ringkasan Cepat "Membaca 1 Blok Test Playwright"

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

- `import ...` → ambil alat `test` dan `expect` dari library Playwright.
- `test('...', ...)` → mendaftarkan 1 skenario test ke Test Runner.
- `async ({ page }) => { ... }` → arrow function yang menerima tab browser (`page`) dan mendukung `await`.
- `await page...` → perintah ke Driver Playwright (tunggu sampai selesai).
- `await expect(...)` → assertion otomatis untuk membuktikan hasil yang diharapkan.

---

## Latihan Interaktif Opsional di TestingWithEkki (`/id/practice`)

> **Catatan:** Latihan ini **100% opsional (dianjurkan sebagai pemanasan mandiri, bukan syarat wajib kelas)**. Bisa langsung dicoba di browser tanpa install apa pun — cocok bagi yang belum pernah ngoding atau ingin melancarkan logika JS/TS sebelum Sesi 1 dan Sesi 3.

| Topik | Challenge & Link Langsung | Paling Membantu Untuk |
| :--- | :--- | :--- |
| **Variabel & Tipe Data** | [`js-variables-types`](https://testingwithekki.com/id/practice/js-variables-types) | Sesi 1 (`const` vs `let`, `string`/`number`/`boolean`) |
| **Object (Test Data JSON)** | [`js-objects-for-tests`](https://testingwithekki.com/id/practice/js-objects-for-tests) | Sesi 1 & 4 (payload `POST /bookings`, response JSON) |
| **Array (Daftar Data)** | [`js-arrays-test-data`](https://testingwithekki.com/id/practice/js-arrays-test-data) | Sesi 4 (validasi list `body.items`) |
| **Function & Arrow Function** | [`js-functions-basics`](https://testingwithekki.com/id/practice/js-functions-basics) · [`js-arrow-functions`](https://testingwithekki.com/id/practice/js-arrow-functions) | Sesi 1 & 3 (callback `test()`, helper function) |
| **Destructuring** | [`js-destructuring`](https://testingwithekki.com/id/practice/js-destructuring) | Sesi 1 & 4 (`{ page }`, `const { token } = body`) |
| **`async` / `await`** | [`async-await-basics`](https://testingwithekki.com/id/practice/async-await-basics) | Sesi 1–5 (anti lupa `await` & race condition) |
| **Dasar TypeScript & `interface`** | [`ts-type-annotations`](https://testingwithekki.com/id/practice/ts-type-annotations) · [`ts-interfaces-basics`](https://testingwithekki.com/id/practice/ts-interfaces-basics) | Sesi 3 & 4 (autocomplete & kontrak payload API) |
