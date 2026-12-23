import { z } from 'zod';

export const WORKSHOP_COHORT_STATUSES = [
  'DRAFT',
  'ACTIVE',
  'COMPLETED',
  'ARCHIVED',
] as const;
export type WorkshopCohortStatus = (typeof WORKSHOP_COHORT_STATUSES)[number];

export const WORKSHOP_ENROLLMENT_STATUSES = [
  'ACTIVE',
  'OBSERVER',
  'GRADUATED',
  'REVOKED',
] as const;
export type WorkshopEnrollmentStatus =
  (typeof WORKSHOP_ENROLLMENT_STATUSES)[number];

export const WORKSHOP_SESSION_STATUSES = [
  'DRAFT',
  'LOCKED',
  'PUBLISHED',
] as const;
export type WorkshopSessionStatus = (typeof WORKSHOP_SESSION_STATUSES)[number];

export const WORKSHOP_RESOURCE_KINDS = [
  'PRE_CLASS_VIDEO',
  'RECORDING',
  'BONUS_VIDEO',
  'SLIDES',
  'HANDOUT',
  'CHECKPOINT_REPO',
  'LINK',
] as const;
export type WorkshopResourceKind = (typeof WORKSHOP_RESOURCE_KINDS)[number];

export const WORKSHOP_SUBMISSION_STATUSES = [
  'SUBMITTED',
  'REVIEWED',
  'NEEDS_REVISION',
] as const;
export type WorkshopSubmissionStatus =
  (typeof WORKSHOP_SUBMISSION_STATUSES)[number];

export const WORKSHOP_ATTENDANCE_STATUSES = [
  'PRESENT',
  'EXCUSED',
  'ABSENT',
] as const;
export type WorkshopAttendanceStatus =
  (typeof WORKSHOP_ATTENDANCE_STATUSES)[number];

export const VIDEO_RESOURCE_KINDS = [
  'PRE_CLASS_VIDEO',
  'RECORDING',
  'BONUS_VIDEO',
] as const;

export function isVideoResourceKind(kind: WorkshopResourceKind): boolean {
  return (
    kind === 'PRE_CLASS_VIDEO' ||
    kind === 'RECORDING' ||
    kind === 'BONUS_VIDEO'
  );
}

export const SELF_CHECK_COMPONENTS = [
  {
    key: 'runner',
    label: '1. Test Runner',
    prompt:
      'Jelaskan peran playwright.config.ts, projects (api & chromium), workers, dan reporter di repo kamu.',
  },
  {
    key: 'driver',
    label: '2. Driver / Automation Engine',
    prompt:
      'Bagaimana Browser/Page/Locator dan APIRequestContext bekerja, serta kenapa tidak butuh waitForTimeout?',
  },
  {
    key: 'assertions',
    label: '3. Assertions',
    prompt:
      'Apa bedanya web-first auto-retrying assertion vs passive assertion, dan contoh assertion bisnis di test kamu?',
  },
  {
    key: 'fixtures',
    label: '4. Fixtures & Test Lifecycle',
    prompt:
      'Jelaskan alur setup → use() → dispose() di custom fixture memberApi dan bagaimana X-Sandbox-Id menjaga isolasi.',
  },
  {
    key: 'debugger',
    label: '5. Debugger & Observability',
    prompt:
      'Bagaimana kamu memanfaatkan UI Mode, Trace Viewer, dan CI artifact untuk triage Test vs Data/Env vs App Bug?',
  },
] as const;

function isSafeHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export const SafeHttpsUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL wajib diisi')
  .max(1000, 'URL maksimal 1000 karakter')
  .refine(isSafeHttpsUrl, 'URL harus menggunakan HTTPS yang valid');

export const OptionalHttpsUrlSchema = z
  .string()
  .trim()
  .max(1000, 'URL maksimal 1000 karakter')
  .optional()
  .nullable()
  .transform((value) => {
    if (value === undefined || value === null || value === '') return null;
    return value;
  })
  .refine(
    (value) => value === null || isSafeHttpsUrl(value),
    'URL harus menggunakan HTTPS yang valid',
  );

function isValidSlug(value: string): boolean {
  return (
    /^[a-z0-9-]+$/.test(value) &&
    !value.startsWith('-') &&
    !value.endsWith('-') &&
    !value.includes('--')
  );
}

export const SlugSchema = z
  .string()
  .trim()
  .min(2, 'Slug minimal 2 karakter')
  .max(80, 'Slug maksimal 80 karakter')
  .refine(
    isValidSlug,
    'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)',
  );

const SelfCheckRecordSchema = z
  .record(z.string().max(40), z.string().trim().max(1500))
  .optional()
  .nullable();

// ============================================================================
// STUDENT SCHEMAS
// ============================================================================

export const CohortSlugParamSchema = z.object({
  cohortSlug: SlugSchema,
});

export const SessionSlugParamSchema = z.object({
  cohortSlug: SlugSchema,
  sessionSlug: SlugSchema,
});

export const UpsertWorkshopSubmissionSchema = z.object({
  cohortSlug: SlugSchema,
  sessionSlug: SlugSchema,
  submissionUrl: SafeHttpsUrlSchema,
  ciRunUrl: OptionalHttpsUrlSchema,
  notes: z.string().trim().max(2000).optional().nullable(),
  checklistLocalGreen: z.boolean().default(false),
  checklistNoBadWaits: z.boolean().default(false),
  checklistNoSecrets: z.boolean().default(false),
  selfCheckJson: SelfCheckRecordSchema,
});
export type UpsertWorkshopSubmissionInput = z.infer<
  typeof UpsertWorkshopSubmissionSchema
>;

export const UpdateMyWorkshopRepoSchema = z.object({
  cohortSlug: SlugSchema,
  githubRepoUrl: OptionalHttpsUrlSchema,
});
export type UpdateMyWorkshopRepoInput = z.infer<
  typeof UpdateMyWorkshopRepoSchema
>;

// ============================================================================
// ADMIN SCHEMAS
// ============================================================================

export const CreateCohortSchema = z.object({
  slug: SlugSchema,
  courseKey: z.string().trim().min(2).max(80).default('ngulik-playwright'),
  title: z.string().trim().min(3).max(160),
  subtitle: z.string().trim().max(240).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  status: z.enum(WORKSHOP_COHORT_STATUSES).default('ACTIVE'),
  scheduleSummary: z.string().trim().max(200).optional().nullable(),
  startDateLabel: z.string().trim().max(120).optional().nullable(),
  capacity: z.number().int().min(1).max(500).default(10),
  liveMeetingUrl: OptionalHttpsUrlSchema,
  communityUrl: OptionalHttpsUrlSchema,
  referenceRepoUrl: OptionalHttpsUrlSchema,
  sutUrl: OptionalHttpsUrlSchema,
  sutDocsUrl: OptionalHttpsUrlSchema,
  announcementMarkdown: z.string().max(10000).optional().nullable(),
});
export type CreateCohortInput = z.infer<typeof CreateCohortSchema>;

export const UpdateCohortSchema = CreateCohortSchema.extend({
  id: z.string().min(1),
});
export type UpdateCohortInput = z.infer<typeof UpdateCohortSchema>;

export const CloneCohortSchema = z.object({
  sourceCohortId: z.string().min(1),
  slug: SlugSchema,
  title: z.string().trim().min(3).max(160),
  startDateLabel: z.string().trim().max(120).optional().nullable(),
  includeRecordings: z.boolean().default(false),
});
export type CloneCohortInput = z.infer<typeof CloneCohortSchema>;

export const UpsertEnrollmentSchema = z.object({
  cohortId: z.string().min(1),
  email: z.string().trim().toLowerCase().email('Email tidak valid').max(255),
  displayName: z.string().trim().max(120).optional().nullable(),
  applicationId: z.string().min(1).optional().nullable(),
  status: z.enum(WORKSHOP_ENROLLMENT_STATUSES).default('ACTIVE'),
  sandboxId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  githubRepoUrl: OptionalHttpsUrlSchema,
  mentorNotes: z.string().trim().max(2000).optional().nullable(),
});
export type UpsertEnrollmentInput = z.infer<typeof UpsertEnrollmentSchema>;

export const UpdateEnrollmentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(WORKSHOP_ENROLLMENT_STATUSES),
  displayName: z.string().trim().max(120).optional().nullable(),
  sandboxId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  githubRepoUrl: OptionalHttpsUrlSchema,
  mentorNotes: z.string().trim().max(2000).optional().nullable(),
});
export type UpdateEnrollmentInput = z.infer<typeof UpdateEnrollmentSchema>;

export const DeleteEnrollmentSchema = z.object({
  id: z.string().min(1),
});

export const UpsertSessionSchema = z.object({
  id: z.string().min(1).optional(),
  cohortId: z.string().min(1),
  slug: SlugSchema,
  sessionNumber: z.number().int().min(0).max(100),
  title: z.string().trim().min(2).max(200),
  summary: z.string().trim().max(1000).optional().nullable(),
  coreComponents: z.string().trim().max(300).optional().nullable(),
  durationLabel: z.string().trim().max(60).optional().nullable(),
  scheduleLabel: z.string().trim().max(160).optional().nullable(),
  status: z.enum(WORKSHOP_SESSION_STATUSES).default('LOCKED'),
  meetingUrl: OptionalHttpsUrlSchema,
  checkpointBranch: z.string().trim().max(120).optional().nullable(),
  contentMarkdown: z.string().max(100000).default(''),
  assignmentTitle: z.string().trim().max(200).optional().nullable(),
  assignmentMarkdown: z.string().max(20000).optional().nullable(),
  assignmentEnabled: z.boolean().default(true),
  requiresCiUrl: z.boolean().default(false),
  requiresSelfCheck: z.boolean().default(false),
  practiceSlugs: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
});
export type UpsertSessionInput = z.infer<typeof UpsertSessionSchema>;

export const DeleteSessionSchema = z.object({
  id: z.string().min(1),
});

export const UpsertResourceSchema = z.object({
  id: z.string().min(1).optional(),
  cohortId: z.string().min(1),
  sessionId: z.string().min(1).optional().nullable(),
  kind: z.enum(WORKSHOP_RESOURCE_KINDS),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  url: SafeHttpsUrlSchema,
  durationLabel: z.string().trim().max(60).optional().nullable(),
  sortOrder: z.number().int().min(0).max(10000).default(0),
  isVisible: z.boolean().default(true),
});
export type UpsertResourceInput = z.infer<typeof UpsertResourceSchema>;

export const DeleteResourceSchema = z.object({
  id: z.string().min(1),
});

export const ReviewSubmissionSchema = z.object({
  id: z.string().min(1),
  status: z.enum(WORKSHOP_SUBMISSION_STATUSES),
  mentorFeedback: z.string().trim().max(4000).optional().nullable(),
});
export type ReviewSubmissionInput = z.infer<typeof ReviewSubmissionSchema>;

export const MarkAttendanceSchema = z.object({
  cohortId: z.string().min(1),
  sessionId: z.string().min(1),
  enrollmentId: z.string().min(1),
  status: z.enum(WORKSHOP_ATTENDANCE_STATUSES).nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});
export type MarkAttendanceInput = z.infer<typeof MarkAttendanceSchema>;

export const SearchUsersSchema = z.object({
  query: z.string().trim().max(100).default(''),
});

// ============================================================================
// VIDEO EMBED PARSER (Strict HTTPS Allowlist)
// ============================================================================

export type VideoEmbedProvider = 'youtube' | 'gdrive' | 'loom' | 'vimeo';

export interface ParsedVideoEmbed {
  provider: VideoEmbedProvider;
  embedUrl: string;
  originalUrl: string;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{6,20}$/;
const GDRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,80}$/;
const LOOM_ID_RE = /^[a-fA-F0-9]{16,64}$/;
const VIMEO_ID_RE = /^\d{5,15}$/;

export function parseVideoEmbed(rawUrl: string): ParsedVideoEmbed | null {
  const trimmed = rawUrl.trim();
  if (!isSafeHttpsUrl(trimmed)) return null;

  const url = new URL(trimmed);
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter(Boolean);

  // YouTube
  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    let videoId: string | null = null;
    if (url.pathname === '/watch') {
      videoId = url.searchParams.get('v');
    } else if (
      segments.length >= 2 &&
      (segments[0] === 'embed' ||
        segments[0] === 'live' ||
        segments[0] === 'shorts')
    ) {
      videoId = segments[1] ?? null;
    }
    if (videoId && YOUTUBE_ID_RE.test(videoId)) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        originalUrl: trimmed,
      };
    }
  }

  if (host === 'youtu.be' && segments.length >= 1) {
    const videoId = segments[0] ?? '';
    if (YOUTUBE_ID_RE.test(videoId)) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        originalUrl: trimmed,
      };
    }
  }

  // Google Drive
  if (
    host === 'drive.google.com' &&
    segments.length >= 3 &&
    segments[0] === 'file' &&
    segments[1] === 'd'
  ) {
    const fileId = segments[2] ?? '';
    if (GDRIVE_ID_RE.test(fileId)) {
      return {
        provider: 'gdrive',
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        originalUrl: trimmed,
      };
    }
  }

  // Loom
  if (
    (host === 'loom.com' || host === 'www.loom.com') &&
    segments.length >= 2 &&
    (segments[0] === 'share' || segments[0] === 'embed')
  ) {
    const loomId = segments[1] ?? '';
    if (LOOM_ID_RE.test(loomId)) {
      return {
        provider: 'loom',
        embedUrl: `https://www.loom.com/embed/${loomId}`,
        originalUrl: trimmed,
      };
    }
  }

  // Vimeo
  if (
    (host === 'vimeo.com' || host === 'www.vimeo.com') &&
    segments.length >= 1
  ) {
    const vimeoId = segments[0] ?? '';
    if (VIMEO_ID_RE.test(vimeoId)) {
      return {
        provider: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
        originalUrl: trimmed,
      };
    }
  }

  if (
    host === 'player.vimeo.com' &&
    segments.length >= 2 &&
    segments[0] === 'video'
  ) {
    const vimeoId = segments[1] ?? '';
    if (VIMEO_ID_RE.test(vimeoId)) {
      return {
        provider: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
        originalUrl: trimmed,
      };
    }
  }

  return null;
}

// ============================================================================
// PURE DOMAIN HELPERS
// ============================================================================

export function suggestSandboxId(
  cohortSlug: string,
  nameOrEmail: string,
): string {
  const batchMatch = cohortSlug.match(/batch[-_]?(\d+)/i);
  const prefix = batchMatch ? `batch${batchMatch[1]}` : cohortSlug.slice(0, 12);

  const rawName = nameOrEmail.includes('@')
    ? (nameOrEmail.split('@')[0] ?? nameOrEmail)
    : nameOrEmail;
  const firstToken =
    rawName
      .trim()
      .toLowerCase()
      .split(/\s+/)[0]
      ?.replace(/[^a-z0-9]/g, '') ?? 'peserta';
  const safeToken = firstToken.length > 0 ? firstToken.slice(0, 20) : 'peserta';
  return `${prefix.toLowerCase()}-${safeToken}`;
}

export function buildCheckpointUrl(
  referenceRepoUrl: string | null | undefined,
  checkpointBranch: string | null | undefined,
): string | null {
  const repo = referenceRepoUrl?.trim().replace(/\/+$/, '');
  const branch = checkpointBranch?.trim().replace(/^\/+/, '');
  if (!repo || !branch) return null;
  if (!isSafeHttpsUrl(repo)) return null;
  if (repo.includes('github.com/')) {
    return `${repo}/tree/${branch}`;
  }
  return repo;
}

export function extractGithubRepoRoot(submissionUrl: string): string | null {
  try {
    const parsed = new URL(submissionUrl.trim());
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname.toLowerCase() !== 'github.com'
    ) {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1]?.replace(/\.git$/, '');
    if (!owner || !repo) return null;
    return `https://github.com/${owner}/${repo}`;
  } catch {
    return null;
  }
}

export function hasConsecutiveAbsences(
  statusesInSessionOrder: readonly (WorkshopAttendanceStatus | null | undefined)[],
): boolean {
  let streak = 0;
  for (const status of statusesInSessionOrder) {
    if (status === 'ABSENT') {
      streak += 1;
      if (streak >= 2) return true;
    } else if (status === 'PRESENT' || status === 'EXCUSED') {
      streak = 0;
    }
  }
  return false;
}

// ============================================================================
// DISPLAY LABEL HELPERS (switch-based to avoid dynamic object indexing)
// ============================================================================

export function formatCohortStatusLabel(status: WorkshopCohortStatus): string {
  switch (status) {
    case 'DRAFT':
      return 'Draft';
    case 'ACTIVE':
      return 'Aktif';
    case 'COMPLETED':
      return 'Selesai';
    case 'ARCHIVED':
      return 'Arsip';
  }
}

export function formatEnrollmentStatusLabel(
  status: WorkshopEnrollmentStatus,
): string {
  switch (status) {
    case 'ACTIVE':
      return 'Peserta Aktif';
    case 'OBSERVER':
      return 'Observer';
    case 'GRADUATED':
      return 'Lulus';
    case 'REVOKED':
      return 'Dicabut';
  }
}

export function formatSessionStatusLabel(
  status: WorkshopSessionStatus,
): string {
  switch (status) {
    case 'DRAFT':
      return 'Draft';
    case 'LOCKED':
      return 'Terkunci';
    case 'PUBLISHED':
      return 'Dibuka';
  }
}

export function formatResourceKindLabel(kind: WorkshopResourceKind): string {
  switch (kind) {
    case 'PRE_CLASS_VIDEO':
      return 'Video Sebelum Kelas';
    case 'RECORDING':
      return 'Rekaman Sesi Live';
    case 'BONUS_VIDEO':
      return 'Video Tambahan';
    case 'SLIDES':
      return 'Slide Deck';
    case 'HANDOUT':
      return 'Handout / Dokumen';
    case 'CHECKPOINT_REPO':
      return 'Reference Checkpoint';
    case 'LINK':
      return 'Link Referensi';
  }
}

export function formatSubmissionStatusLabel(
  status: WorkshopSubmissionStatus,
): string {
  switch (status) {
    case 'SUBMITTED':
      return 'Menunggu Review';
    case 'REVIEWED':
      return 'Sudah Direview';
    case 'NEEDS_REVISION':
      return 'Perlu Revisi';
  }
}

export function formatAttendanceStatusLabel(
  status: WorkshopAttendanceStatus,
): string {
  switch (status) {
    case 'PRESENT':
      return 'Hadir';
    case 'EXCUSED':
      return 'Izin';
    case 'ABSENT':
      return 'Absen';
  }
}

export function formatVideoProviderLabel(provider: VideoEmbedProvider): string {
  switch (provider) {
    case 'youtube':
      return 'YouTube';
    case 'gdrive':
      return 'Google Drive';
    case 'loom':
      return 'Loom';
    case 'vimeo':
      return 'Vimeo';
  }
}
