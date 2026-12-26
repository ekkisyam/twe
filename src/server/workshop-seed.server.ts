import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
  workshopCohorts,
  workshopResources,
  workshopSessions,
} from '@/db/schema';
import type { WorkshopSessionStatus } from '@/lib/workshop-classroom';
import workshopHandouts from './generated/workshop-handouts.json';

interface SeedSessionDef {
  slug: keyof typeof workshopHandouts;
  sessionNumber: number;
  title: string;
  summary: string;
  coreComponents: string;
  durationLabel: string;
  scheduleLabel: string;
  status: WorkshopSessionStatus;
  checkpointBranch: string | null;
  contentMarkdown: string;
  assignmentTitle: string | null;
  assignmentMarkdown: string | null;
  assignmentEnabled: boolean;
  requiresCiUrl: boolean;
  requiresSelfCheck: boolean;
  practiceSlugs: string[];
}

export const NGULIK_PLAYWRIGHT_REFERENCE_REPO_URL =
  'https://github.com/ekkisyam/ngulik-playwright-reference';

const BATCH_1_COHORT_DEFAULTS = {
  slug: 'ngulik-playwright-batch-1',
  courseKey: 'ngulik-playwright',
  title: 'Ngulik Playwright — Batch 1',
  subtitle: 'Dari QA Manual ke Web + API Automation (Fundamental-First)',
  description:
    'Ruang kelas privat cohort Batch 1 (6 sesi live weekend + Sesi 0 onboarding). Berisi video persiapan, handout lengkap Sesi 0–6, rekaman sesi live, link checkpoint repo, dan pengumpulan PR mingguan.',
  status: 'ACTIVE' as const,
  scheduleSummary:
    '6 Sesi Weekend (@90–105 mnt · 1×/minggu) + Sesi 0 Onboarding',
  startDateLabel: 'Pertengahan Januari',
  capacity: 10,
  referenceRepoUrl: NGULIK_PLAYWRIGHT_REFERENCE_REPO_URL,
  sutUrl: 'https://labs.testingwithekki.com',
  sutDocsUrl: 'https://labs.testingwithekki.com/docs',
  announcementMarkdown:
    'Selamat datang di ruang kelas **Ngulik Playwright Batch 1**! Mulai dari **Sesi 0** di bawah ini untuk cek panduan setup 1 halaman (termasuk pre-cache Chromium), JS/TS Basics Survival Guide, Video Setup ~5 mnt, dan kirim bukti Readiness Gate (repo GitHub pertama). Seluruh rekaman sesi live & video panduan tersedia di sini.',
};

const BATCH_1_SESSIONS: readonly SeedSessionDef[] = [
  {
    slug: 'sesi-0',
    sessionNumber: 0,
    title: 'Onboarding QA & Drop-in Setup Clinic',
    summary:
      'Pastikan Node.js 22+, VS Code, Git, PowerShell/terminal, dan pre-cache browser Chromium siap, kenalan dengan Space Booking SUT v2.0, serta pelajari JS/TS Basics Survival Guide.',
    coreComponents: 'Tooling · Git Workflow · Pre-Cache Chromium · Orientasi SUT',
    durationLabel: '30–45 mnt',
    scheduleLabel: 'H-3 sebelum Sesi 1',
    status: 'PUBLISHED',
    checkpointBranch: null,
    contentMarkdown: workshopHandouts['sesi-0'],
    assignmentTitle: 'Readiness Gate 48 Jam (Repo GitHub Pertama)',
    assignmentMarkdown:
      'Buat 1 repository GitHub publik kosong bernama `space-booking-playwright-e2e` (nama portofolio ramah HR), tambahkan file `README.md` (perkenalan singkat, hasil `node -v`, dan konfirmasi `Chromium pre-cache: DONE`), lakukan **1 commit + `git push`**, pastikan sudah menjalankan `npx playwright@latest install chromium`, lalu kirim link repository di bawah ini.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: [
      'js-variables-types',
      'js-objects-for-tests',
      'async-await-basics',
    ],
  },
  {
    slug: 'sesi-1',
    sessionNumber: 1,
    title: 'Build from Scratch & Peta 5 Core Components',
    summary:
      'Inisialisasi project Playwright TypeScript dari folder kosong (instan dengan Chromium cache Sesi 0), pahami fungsi tiap file config, pasang X-Sandbox-Id pribadi, dan jalankan test Web pertama di UI Mode.',
    coreComponents: '#1 Test Runner · #2 Driver (Intro) · #5 UI Mode',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 1 (Weekend)',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-1',
    contentMarkdown: workshopHandouts['sesi-1'],
    assignmentTitle: 'Tugas Ringan Sesi 1 — Test Register atau Logout',
    assignmentMarkdown:
      'Tambahkan 1 test Web baru: **Register akun Member baru** (gunakan email dinamis seperti `` `member+${Date.now()}@twe.test` `` agar tidak kena `409` saat di-run ulang) **atau** **Logout** melalui Account Menu dropdown. Pastikan hijau di lokal, lalu commit & `git push`. Deadline H-2 malam sebelum Sesi 2 — tempel link commit/repo GitHub di bawah.',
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
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 2 (Weekend)',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-2',
    contentMarkdown: workshopHandouts['sesi-2'],
    assignmentTitle: 'Tugas Ringan Sesi 2 — Detail Ruang atau Batal Booking',
    assignmentMarkdown:
      'Pilih salah satu flow Web UI tambahan: **Core Track (Pilihan A)** halaman detail **`/spaces/:id`** (klik `getByRole(\'link\', { name: \'Lihat Detail\' })`, cek breadcrumb & `Cek Besok` slot checker) **atau** **Stretch Challenge (Pilihan B)** pembatalan booking lewat modal konfirmasi (`Ya, Batalkan`) + verifikasi status berubah menjadi `CANCELLED`. Jangan pakai `waitForTimeout()` atau `.first()` membabi buta. Deadline H-2 malam sebelum Sesi 3 — tempel link commit/repo GitHub di bawah.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: [
      'pw-get-by-role',
      'pw-locators-boss',
      'pw-assertions-boss',
      'pw-action-outcome-sync',
    ],
  },
  {
    slug: 'sesi-3',
    sessionNumber: 3,
    title: 'Struktur Framework Rapi (Helper & POM), Trace Viewer & Git PR',
    summary:
      'Rapikan kode secara bertahap dari helper function ke Page Object minimalis, diagnosis error berbasis bukti dengan Trace Viewer, dan buka Pull Request pertama.',
    coreComponents: 'Framework Structure · #5 Debugger (Trace Viewer)',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 3 (Weekend)',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-3',
    contentMarkdown: workshopHandouts['sesi-3'],
    assignmentTitle: 'PR Pertama — Refactor POM Minimalis + PR Checklist',
    assignmentMarkdown:
      'Refactor seluruh Web test Sesi 1–2 ke struktur `helpers/` + `pages/` + `tests/web/` (assertion tetap eksplisit di `.spec.ts`), buka branch & Pull Request di GitHub, dan centang **PR Checklist 3 Baris** di bawah ini. **Penting:** Setelah PR direview/selesai, **merge PR ke `main` dan jalankan `git checkout main && git pull`** sebelum masuk Sesi 4! Deadline H-2 malam sebelum Sesi 4.',
    assignmentEnabled: true,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: [
      'ts-interfaces-basics',
      'pom-login-basics',
      'pw-debug-flaky-test',
    ],
  },
  {
    slug: 'sesi-4',
    sessionNumber: 4,
    title: 'Playwright API Testing, Multi-Project, Auth Chaining & Security',
    summary:
      'Pisahkan project api dan chromium di Test Runner tanpa overwrite extraHTTPHeaders, amankan kredensial di .env, rangkai token JWT, uji 401/403/404/409/422, dan pasang CI 3 Secrets.',
    coreComponents: '#2 Driver (APIRequestContext) · #1 Multi-Project · #3 API Assertions',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 4 (Weekend)',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-4',
    contentMarkdown: workshopHandouts['sesi-4'],
    assignmentTitle: 'PR Sesi 4 — 5 Skenario API + GitHub Actions CI (3 Secrets)',
    assignmentMarkdown:
      'Lengkapi minimal **5 skenario API** (positive + negative/RBAC/IDOR) di `tests/api/`, migrasikan kredensial di `tests/web/` ke `process.env.MEMBER1_EMAIL || ...` (disarankan agar konsisten dengan Audit #6), lalu pasang `.github/workflows/playwright.yml` dengan **3 GitHub Secrets** (`BASE_URL`, `SANDBOX_ID`, `MEMBER1_PASSWORD`) mengikuti Video 3 Menit. Pastikan `.env` terdaftar di `.gitignore` dan `package-lock.json` ikut ter-commit. Deadline H-2 malam sebelum Sesi 5 — tempel **link PR** dan **link run GitHub Actions CI hijau** di bawah.',
    assignmentEnabled: true,
    requiresCiUrl: true,
    requiresSelfCheck: false,
    practiceSlugs: ['async-boss', 'pw-api-request-recovery'],
  },
  {
    slug: 'sesi-5',
    sessionNumber: 5,
    title: 'Fixtures & Isolasi, Hybrid E2E, CI Trace & Praktek AI Audit',
    summary:
      'Kuasai batas BrowserContext vs backend state, refactor Hybrid E2E ke custom fixture memberApi (dispose + X-Sandbox-Id eksplisit), bedah Trace CI, dan praktek audit kode AI web free tier.',
    coreComponents: '#4 Fixtures & Lifecycle · #1/#5 CI Artifacts · AI Web Free Tier Audit',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 5 (Weekend)',
    status: 'LOCKED',
    checkpointBranch: 'checkpoint/sesi-5',
    contentMarkdown: workshopHandouts['sesi-5'],
    assignmentTitle: 'Final Submission (1 Pintu · H-1 18:00 WIB) + Self-Check',
    assignmentMarkdown:
      'Kirim **Final Project Portofolio** (cutoff tegas **H-1 pukul 18:00 WIB** sebelum Demo Day Sesi 6): **Web + POM Minimalis + 5 Skenario API + 1 Hybrid E2E (`memberApi` + `dispose()`) + minimal 1 test baru hasil AI web *free tier* yang sudah dijalankan & diaudit 6-Point Checklist** + **Link CI Hijau** + **Self-Check 5 Core Components (wajib terisi semua)** di bawah. Di kolom **Catatan**, cantumkan **3 path file andalan untuk Demo Day** dan ringkasan temuan audit AI.',
    assignmentEnabled: true,
    requiresCiUrl: true,
    requiresSelfCheck: true,
    practiceSlugs: ['pw-capstone-checkout'],
  },
  {
    slug: 'sesi-6',
    sessionNumber: 6,
    title: 'Final Project Demo Day & Lightning Code Review',
    summary:
      'Presentasi portofolio repo Playwright dari nol (1 sesi Mentor-Hosted Screen-Share, 10 × 7 menit), comprehension check 5 Core Components, dan roadmap lanjutan menuju Ngulik Maestro.',
    coreComponents: 'Sintesis 5 Core Components · Portfolio Review',
    durationLabel: '90–105 mnt',
    scheduleLabel: 'Minggu 6 (Weekend · Demo Day)',
    status: 'LOCKED',
    checkpointBranch: null,
    contentMarkdown: workshopHandouts['sesi-6'],
    assignmentTitle: null,
    assignmentMarkdown: null,
    assignmentEnabled: false,
    requiresCiUrl: false,
    requiresSelfCheck: false,
    practiceSlugs: [],
  },
];

export interface SeedWorkshopOptions {
  /**
   * When true, safely updates existing cohort metadata (preserving meeting/community URLs & status)
   * and existing session handouts/assignments/practiceSlugs (preserving PUBLISHED/LOCKED status & meetingUrl).
   */
  syncContent?: boolean;
}

export interface SeedWorkshopResult {
  cohortId: string;
  cohortSlug: string;
  createdCohort: boolean;
  updatedCohort: boolean;
  createdSessions: number;
  updatedSessions: number;
  createdResources: number;
}

export async function seedNgulikPlaywrightBatch1(
  options: SeedWorkshopOptions = {},
): Promise<SeedWorkshopResult> {
  const { syncContent = false } = options;
  const cohortSlug = BATCH_1_COHORT_DEFAULTS.slug;
  let createdCohort = false;
  let updatedCohort = false;
  let createdSessions = 0;
  let updatedSessions = 0;
  let createdResources = 0;

  let cohort = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, cohortSlug),
  });

  if (!cohort) {
    const [inserted] = await db
      .insert(workshopCohorts)
      .values(BATCH_1_COHORT_DEFAULTS)
      .returning();

    if (!inserted) {
      throw new Error('Failed to create ngulik-playwright-batch-1 cohort');
    }
    cohort = inserted;
    createdCohort = true;
  } else if (syncContent) {
    const [updated] = await db
      .update(workshopCohorts)
      .set({
        subtitle: BATCH_1_COHORT_DEFAULTS.subtitle,
        description: BATCH_1_COHORT_DEFAULTS.description,
        scheduleSummary: BATCH_1_COHORT_DEFAULTS.scheduleSummary,
        referenceRepoUrl:
          cohort.referenceRepoUrl ?? BATCH_1_COHORT_DEFAULTS.referenceRepoUrl,
        sutUrl: cohort.sutUrl ?? BATCH_1_COHORT_DEFAULTS.sutUrl,
        sutDocsUrl: cohort.sutDocsUrl ?? BATCH_1_COHORT_DEFAULTS.sutDocsUrl,
        announcementMarkdown: BATCH_1_COHORT_DEFAULTS.announcementMarkdown,
        updatedAt: new Date(),
      })
      .where(eq(workshopCohorts.id, cohort.id))
      .returning();
    if (updated) {
      cohort = updated;
      updatedCohort = true;
    }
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
    } else if (syncContent) {
      await db
        .update(workshopSessions)
        .set({
          title: sessionDef.title,
          summary: sessionDef.summary,
          coreComponents: sessionDef.coreComponents,
          durationLabel: sessionDef.durationLabel,
          scheduleLabel: sessionDef.scheduleLabel,
          checkpointBranch: sessionDef.checkpointBranch,
          contentMarkdown: sessionDef.contentMarkdown,
          assignmentTitle: sessionDef.assignmentTitle,
          assignmentMarkdown: sessionDef.assignmentMarkdown,
          assignmentEnabled: sessionDef.assignmentEnabled,
          requiresCiUrl: sessionDef.requiresCiUrl,
          requiresSelfCheck: sessionDef.requiresSelfCheck,
          practiceSlugs: sessionDef.practiceSlugs,
          updatedAt: new Date(),
        })
        .where(eq(workshopSessions.id, existingSession.id));
      updatedSessions += 1;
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
    updatedCohort,
    createdSessions,
    updatedSessions,
    createdResources,
  };
}
