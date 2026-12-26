# Ngulik Playwright (Batch 1) — Advanced Multi-Worker Reference Starter

Versi lanjutan (multi-worker dynamic `X-Sandbox-Id` + `approverApi` + JSON DDT 5 voucher) untuk aplikasi latihan **TWE Labs — Space Booking SUT v2.0** (`https://labs.testingwithekki.com`).

> **Catatan Peserta Batch 1:** Untuk progresi bertahap dari nol (`checkpoint/sesi-1` s.d. `sesi-5`), rujuk repo publik [`ekkisyam/ngulik-playwright-reference`](https://github.com/ekkisyam/ngulik-playwright-reference). Repo ini (dan branch `bonus/multi-worker-ddt`) adalah pola lanjutan pasca-kelulusan.

## Struktur Folder
- `playwright.config.ts` — Konfigurasi 2 project saja (`api` + `chromium`), tanpa Firefox/WebKit agar cepat.
- `fixtures/auth.fixture.ts` — Custom multi-role fixtures (`memberApi`, `approverApi`) dengan isolasi `X-Sandbox-Id` dan cleanup `ctx.dispose()`.
- `pages/` — Page Object Model (POM) minimalis tanpa menyembunyikan assertion bisnis.
- `data/vouchers.json` — Matriks 5 kombinasi Data-Driven Testing voucher.
- `tests/api/` — Contoh API test & JSON DDT.
- `tests/web/` — Contoh Hybrid E2E (API seeding + Web UI verification).
- `.github/workflows/playwright.yml` — Template CI GitHub Actions (HTML Report + Trace on failure).

## Setup Sesi 0 (Pre-Flight)
```bash
cp .env.example .env
npm install
npx playwright install chromium
```

## Menjalankan Test
```bash
npm run test:api   # Hanya project API
npm run test:web   # Hanya project Chromium
npm test           # Seluruh suite (API + Chromium)
```
