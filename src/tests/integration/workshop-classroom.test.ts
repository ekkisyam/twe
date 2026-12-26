import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { db, users, workshopEnrollments, workshopSessions } from '../../db';
import {
  cloneCohortRecord,
  getAdminCohortDetailData,
  markAttendanceRecord,
  reviewSubmissionRecord,
  updateEnrollmentRecord,
  upsertEnrollmentRecord,
  upsertResourceRecord,
  upsertSessionRecord,
} from '../../server/admin/workshops-manage.server';
import type { AuthUser } from '../../server/auth-user';
import {
  getStudentCohortDashboard,
  getStudentSessionDetail,
  listMyWorkshopCohorts,
  upsertStudentSubmission,
} from '../../server/workshop-classroom.server';
import { seedNgulikPlaywrightBatch1 } from '../../server/workshop-seed.server';
import { truncateTables } from './setup';

async function insertUser(input: {
  email: string;
  name: string;
  role?: 'USER' | 'ADMIN';
}): Promise<AuthUser> {
  const [row] = await db
    .insert(users)
    .values({
      email: input.email.toLowerCase(),
      name: input.name,
      emailVerified: true,
      role: input.role ?? 'USER',
    })
    .returning();
  if (!row) throw new Error('Failed to insert test user');
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image,
    role: row.role,
  };
}

describe('Invite-only multi-cohort workshop classroom (local D1)', () => {
  beforeEach(truncateTables);

  test('seeds Batch 1 idempotently with Sesi 0 published, Sesi 5 final submission + self-check, and syncContent upsert preserving status', async () => {
    const first = await seedNgulikPlaywrightBatch1();
    expect(first.createdCohort).toBe(true);
    expect(first.createdSessions).toBe(7);
    expect(first.createdResources).toBe(2);

    const second = await seedNgulikPlaywrightBatch1();
    expect(second.createdCohort).toBe(false);
    expect(second.createdSessions).toBe(0);
    expect(second.updatedSessions).toBe(0);
    expect(second.createdResources).toBe(0);
    expect(second.cohortId).toBe(first.cohortId);

    const detail = await getAdminCohortDetailData('ngulik-playwright-batch-1');
    expect(detail).not.toBeNull();
    expect(detail?.cohort.referenceRepoUrl).toBe(
      'https://github.com/ekkisyam/ngulik-playwright-reference',
    );
    expect(detail?.sessions.length).toBe(7);
    expect(detail?.sessions[0]?.slug).toBe('sesi-0');
    expect(detail?.sessions[0]?.status).toBe('PUBLISHED');
    expect(detail?.sessions[1]?.status).toBe('LOCKED');
    expect(detail?.sessions[4]?.practiceSlugs).toEqual([
      'async-boss',
      'pw-api-request-recovery',
    ]);
    expect(detail?.sessions[5]?.slug).toBe('sesi-5');
    expect(detail?.sessions[5]?.requiresCiUrl).toBe(true);
    expect(detail?.sessions[5]?.requiresSelfCheck).toBe(true);
    expect(detail?.sessions[6]?.slug).toBe('sesi-6');
    expect(detail?.sessions[6]?.assignmentEnabled).toBe(false);

    // Publish Sesi 1 with a custom meeting URL, then run syncContent: true ->
    // handouts are synced without clobbering status or meetingUrl.
    const sesi1 = detail?.sessions[1];
    if (!sesi1) return;
    await db
      .update(workshopSessions)
      .set({
        status: 'PUBLISHED',
        meetingUrl: 'https://meet.google.com/abc-defg-hij',
        contentMarkdown: 'OLD STALE CONTENT',
      })
      .where(eq(workshopSessions.id, sesi1.id));

    const synced = await seedNgulikPlaywrightBatch1({ syncContent: true });
    expect(synced.updatedCohort).toBe(true);
    expect(synced.updatedSessions).toBe(7);

    const afterSync = await getAdminCohortDetailData(
      'ngulik-playwright-batch-1',
    );
    const syncedSesi1 = afterSync?.sessions.find((s) => s.slug === 'sesi-1');
    expect(syncedSesi1?.status).toBe('PUBLISHED');
    expect(syncedSesi1?.meetingUrl).toBe('https://meet.google.com/abc-defg-hij');
    expect(syncedSesi1?.contentMarkdown).not.toBe('OLD STALE CONTENT');
    expect(syncedSesi1?.contentMarkdown).toContain('5 Core Components');
  });

  test('enforces invite-only access, lazy email linking, revocation, and admin preview', async () => {
    const seed = await seedNgulikPlaywrightBatch1();
    const admin = await insertUser({
      email: 'admin@example.invalid',
      name: 'Admin Mentor',
      role: 'ADMIN',
    });
    const stranger = await insertUser({
      email: 'stranger@example.invalid',
      name: 'Not Enrolled',
    });

    // Non-enrolled user is blocked
    expect(await listMyWorkshopCohorts(stranger)).toHaveLength(0);
    const strangerDash = await getStudentCohortDashboard(
      stranger,
      seed.cohortSlug,
    );
    expect(strangerDash).toEqual({ ok: false, error: 'FORBIDDEN' });

    // Admin sees all cohorts in preview mode
    const adminCohorts = await listMyWorkshopCohorts(admin);
    expect(adminCohorts).toHaveLength(1);
    expect(adminCohorts[0]?.isAdminPreview).toBe(true);

    // Pre-enroll student BEFORE their account exists
    const enrolled = await upsertEnrollmentRecord({
      cohortId: seed.cohortId,
      email: 'budi@example.invalid',
      displayName: 'Budi Santoso',
      status: 'ACTIVE',
      sandboxId: 'batch1-budi',
      githubRepoUrl: null,
    });
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok || !enrolled.data) return;
    expect(enrolled.data.userId).toBeNull();

    // Student registers later with matching email -> lazy link happens
    const budi = await insertUser({
      email: 'budi@example.invalid',
      name: 'Budi',
    });
    const budiCohorts = await listMyWorkshopCohorts(budi);
    expect(budiCohorts).toHaveLength(1);
    expect(budiCohorts[0]?.sandboxId).toBe('batch1-budi');

    const linkedRow = await db.query.workshopEnrollments.findFirst({
      where: eq(workshopEnrollments.id, enrolled.data.id),
    });
    expect(linkedRow?.userId).toBe(budi.id);

    // Revoking immediately blocks access
    await updateEnrollmentRecord({
      id: enrolled.data.id,
      status: 'REVOKED',
      displayName: 'Budi Santoso',
      sandboxId: 'batch1-budi',
      githubRepoUrl: null,
    });
    expect(await listMyWorkshopCohorts(budi)).toHaveLength(0);
    expect(
      await getStudentCohortDashboard(budi, seed.cohortSlug),
    ).toEqual({ ok: false, error: 'FORBIDDEN' });
  });

  test('exposes PRE_CLASS_VIDEO on locked sessions while hiding handouts, recordings, and slides', async () => {
    const seed = await seedNgulikPlaywrightBatch1();
    const admin = await insertUser({
      email: 'mentor@example.invalid',
      name: 'Ekki',
      role: 'ADMIN',
    });
    const student = await insertUser({
      email: 'siti@example.invalid',
      name: 'Siti',
    });
    await upsertEnrollmentRecord({
      cohortId: seed.cohortId,
      email: student.email,
      displayName: 'Siti Rahma',
      status: 'ACTIVE',
      sandboxId: 'batch1-siti',
      githubRepoUrl: null,
    });

    const detailBefore = await getAdminCohortDetailData(seed.cohortSlug);
    const sesi1 = detailBefore?.sessions.find((s) => s.slug === 'sesi-1');
    expect(sesi1).toBeDefined();
    if (!sesi1) return;

    await upsertResourceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi1.id,
      kind: 'PRE_CLASS_VIDEO',
      title: 'Video Persiapan Sesi 1',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      durationLabel: '10 mnt',
      sortOrder: 1,
      isVisible: true,
    });
    await upsertResourceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi1.id,
      kind: 'RECORDING',
      title: 'Rekaman Live Sesi 1',
      url: 'https://youtu.be/AbCdEf12345',
      durationLabel: '90 mnt',
      sortOrder: 2,
      isVisible: true,
    });
    await upsertResourceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi1.id,
      kind: 'SLIDES',
      title: 'Slide Sesi 1',
      url: 'https://example.com/slides-sesi-1',
      sortOrder: 3,
      isVisible: true,
    });

    // Student sees locked session with ONLY pre-class video
    const studentDash = await getStudentCohortDashboard(
      student,
      seed.cohortSlug,
    );
    expect(studentDash.ok).toBe(true);
    if (!studentDash.ok) return;
    expect(studentDash.data.preClassVideos).toHaveLength(1);
    const sesi1Card = studentDash.data.sessions.find((s) => s.slug === 'sesi-1');
    expect(sesi1Card?.hasPreClassVideo).toBe(true);
    expect(sesi1Card?.hasRecording).toBe(false);
    expect(sesi1Card?.hasSlides).toBe(false);

    const lockedDetail = await getStudentSessionDetail(
      student,
      seed.cohortSlug,
      'sesi-1',
    );
    expect(lockedDetail.ok).toBe(true);
    if (!lockedDetail.ok) return;
    expect(lockedDetail.data.locked).toBe(true);
    if (lockedDetail.data.locked) {
      expect(lockedDetail.data.preClassVideos).toHaveLength(1);
      expect('contentMarkdown' in lockedDetail.data.session).toBe(false);
    }

    // Admin preview sees everything even while locked
    const adminDetail = await getStudentSessionDetail(
      admin,
      seed.cohortSlug,
      'sesi-1',
    );
    expect(adminDetail.ok).toBe(true);
    if (!adminDetail.ok || adminDetail.data.locked) return;
    expect(adminDetail.data.resources).toHaveLength(3);

    // Publish Sesi 1 -> student now sees handout, recording, and slides
    await upsertSessionRecord({
      id: sesi1.id,
      cohortId: seed.cohortId,
      slug: sesi1.slug,
      sessionNumber: sesi1.sessionNumber,
      title: sesi1.title,
      status: 'PUBLISHED',
      meetingUrl: null,
      contentMarkdown: sesi1.contentMarkdown,
      assignmentEnabled: true,
      requiresCiUrl: false,
      requiresSelfCheck: false,
      practiceSlugs: [],
    });

    const unlockedDetail = await getStudentSessionDetail(
      student,
      seed.cohortSlug,
      'sesi-1',
    );
    expect(unlockedDetail.ok).toBe(true);
    if (!unlockedDetail.ok || unlockedDetail.data.locked) return;
    expect(unlockedDetail.data.resources).toHaveLength(3);
    expect(unlockedDetail.data.session.contentMarkdown.length).toBeGreaterThan(0);
  });

  test('supports PR submission/review, observer restriction, attendance, and cohort cloning', async () => {
    const seed = await seedNgulikPlaywrightBatch1();
    const activeStudent = await insertUser({
      email: 'aktif@example.invalid',
      name: 'Aktif',
    });
    const observerStudent = await insertUser({
      email: 'observer@example.invalid',
      name: 'Observer',
    });

    const activeEnr = await upsertEnrollmentRecord({
      cohortId: seed.cohortId,
      email: activeStudent.email,
      displayName: 'Aktif',
      status: 'ACTIVE',
      sandboxId: 'batch1-aktif',
      githubRepoUrl: null,
    });
    await upsertEnrollmentRecord({
      cohortId: seed.cohortId,
      email: observerStudent.email,
      displayName: 'Observer',
      status: 'OBSERVER',
      sandboxId: 'batch1-obs',
      githubRepoUrl: null,
    });
    if (!activeEnr.ok || !activeEnr.data) return;

    // Observer cannot submit PR
    const obsAttempt = await upsertStudentSubmission(observerStudent, {
      cohortSlug: seed.cohortSlug,
      sessionSlug: 'sesi-0',
      submissionUrl: 'https://github.com/obs/ngulik-playwright-obs',
      ciRunUrl: null,
      notes: null,
      checklistLocalGreen: true,
      checklistNoBadWaits: true,
      checklistNoSecrets: true,
    });
    expect(obsAttempt.ok).toBe(false);

    // Active student submits Readiness Gate on Sesi 0 -> auto-populates githubRepoUrl
    const submitRes = await upsertStudentSubmission(activeStudent, {
      cohortSlug: seed.cohortSlug,
      sessionSlug: 'sesi-0',
      submissionUrl: 'https://github.com/aktif/ngulik-playwright-aktif/tree/main',
      ciRunUrl: null,
      notes: 'Siap ikut Batch 1',
      checklistLocalGreen: true,
      checklistNoBadWaits: true,
      checklistNoSecrets: true,
    });
    expect(submitRes.ok).toBe(true);
    if (!submitRes.ok) return;

    const refreshedEnr = await db.query.workshopEnrollments.findFirst({
      where: eq(workshopEnrollments.id, activeEnr.data.id),
    });
    expect(refreshedEnr?.githubRepoUrl).toBe(
      'https://github.com/aktif/ngulik-playwright-aktif',
    );

    // Mentor reviews PR
    const reviewRes = await reviewSubmissionRecord({
      id: submitRes.submissionId,
      status: 'REVIEWED',
      mentorFeedback: 'Mantap, repo sudah rapi!',
    });
    expect(reviewRes.ok).toBe(true);

    // Attendance mark & clear
    const sesi0 = await db.query.workshopSessions.findFirst({
      where: eq(workshopSessions.slug, 'sesi-0'),
    });
    expect(sesi0).toBeDefined();
    if (!sesi0) return;

    await markAttendanceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi0.id,
      enrollmentId: activeEnr.data.id,
      status: 'PRESENT',
    });
    const dashAfter = await getStudentCohortDashboard(
      activeStudent,
      seed.cohortSlug,
    );
    expect(dashAfter.ok).toBe(true);
    if (dashAfter.ok) {
      expect(dashAfter.data.stats.attendedCount).toBe(1);
      expect(dashAfter.data.stats.reviewedCount).toBe(1);
    }

    await markAttendanceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi0.id,
      enrollmentId: activeEnr.data.id,
      status: null,
    });

    // Clone Batch 1 -> Batch 2 (skipping recordings)
    await upsertResourceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi0.id,
      kind: 'RECORDING',
      title: 'Rekaman Batch 1',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      sortOrder: 1,
      isVisible: true,
    });
    await upsertResourceRecord({
      cohortId: seed.cohortId,
      sessionId: sesi0.id,
      kind: 'PRE_CLASS_VIDEO',
      title: 'Video Setup Reusable',
      url: 'https://youtu.be/AbCdEf12345',
      sortOrder: 2,
      isVisible: true,
    });

    const cloned = await cloneCohortRecord({
      sourceCohortId: seed.cohortId,
      slug: 'ngulik-playwright-batch-2',
      title: 'Ngulik Playwright — Batch 2',
      startDateLabel: 'Maret 2027',
      includeRecordings: false,
    });
    expect(cloned.ok).toBe(true);
    if (!cloned.ok) return;
    expect(cloned.copiedSessions).toBe(7);
    // 2 starter cohort links + 1 PRE_CLASS_VIDEO (RECORDING skipped!)
    expect(cloned.copiedResources).toBe(3);

    const b2Detail = await getAdminCohortDetailData('ngulik-playwright-batch-2');
    expect(b2Detail?.cohort.status).toBe('DRAFT');
    expect(b2Detail?.sessions.every((s) => s.status === 'LOCKED')).toBe(true);
    expect(b2Detail?.enrollments).toHaveLength(0);
  });

  test('validates all 5 Self-Check Core Components when submitting Sesi 5', async () => {
    const seed = await seedNgulikPlaywrightBatch1();
    const student = await insertUser({
      email: 'finalist@example.invalid',
      name: 'Finalist',
    });
    await upsertEnrollmentRecord({
      cohortId: seed.cohortId,
      email: student.email,
      displayName: 'Finalist',
      status: 'ACTIVE',
      sandboxId: 'batch1-finalist',
      githubRepoUrl: null,
    });

    const detail = await getAdminCohortDetailData(seed.cohortSlug);
    const sesi5 = detail?.sessions.find((s) => s.slug === 'sesi-5');
    expect(sesi5).toBeDefined();
    if (!sesi5) return;

    await upsertSessionRecord({
      id: sesi5.id,
      cohortId: seed.cohortId,
      slug: sesi5.slug,
      sessionNumber: sesi5.sessionNumber,
      title: sesi5.title,
      status: 'PUBLISHED',
      meetingUrl: null,
      contentMarkdown: sesi5.contentMarkdown,
      assignmentEnabled: true,
      requiresCiUrl: true,
      requiresSelfCheck: true,
      practiceSlugs: sesi5.practiceSlugs,
    });

    const missingSelfCheck = await upsertStudentSubmission(student, {
      cohortSlug: seed.cohortSlug,
      sessionSlug: 'sesi-5',
      submissionUrl: 'https://github.com/finalist/ngulik-playwright-finalist/pull/5',
      ciRunUrl: 'https://github.com/finalist/ngulik-playwright-finalist/actions/runs/999',
      notes: 'Siap Demo Day',
      checklistLocalGreen: true,
      checklistNoBadWaits: true,
      checklistNoSecrets: true,
      selfCheckJson: {
        runner: 'Mengatur projects api & chromium',
        driver: '   ',
      },
    });
    expect(missingSelfCheck.ok).toBe(false);

    const completeSelfCheck = await upsertStudentSubmission(student, {
      cohortSlug: seed.cohortSlug,
      sessionSlug: 'sesi-5',
      submissionUrl: 'https://github.com/finalist/ngulik-playwright-finalist/pull/5',
      ciRunUrl: 'https://github.com/finalist/ngulik-playwright-finalist/actions/runs/999',
      notes: '3 file: pages/LoginPage.ts, fixtures/auth.fixture.ts, tests/web/hybrid-approval.spec.ts',
      checklistLocalGreen: true,
      checklistNoBadWaits: true,
      checklistNoSecrets: true,
      selfCheckJson: {
        runner: 'Mengatur projects api & chromium, workers: 1, reporter HTML',
        driver: 'Web-first auto-wait memeriksa 6 actionability checks',
        assertions: 'Auto-retrying assertion vs passive assertion',
        fixtures: 'setup -> await use(ctx) -> dispose() dengan X-Sandbox-Id',
        debugger: 'UI Mode, Trace Viewer & CI artifact untuk triage bug',
      },
    });
    expect(completeSelfCheck.ok).toBe(true);
  });
});
