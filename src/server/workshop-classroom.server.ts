import { and, asc, desc, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import { getRuntimeEnv } from '#platform';
import { db } from '@/db';
import {
  users,
  workshopAttendance,
  workshopCohorts,
  workshopEnrollments,
  workshopResources,
  workshopSessions,
  workshopSubmissions,
} from '@/db/schema';
import {
  buildCheckpointUrl,
  extractGithubRepoRoot,
  SELF_CHECK_COMPONENTS,
  type UpdateMyWorkshopRepoInput,
  type UpsertWorkshopSubmissionInput,
  type WorkshopAttendanceStatus,
  type WorkshopCohortStatus,
  type WorkshopEnrollmentStatus,
  type WorkshopResourceKind,
  type WorkshopSessionStatus,
  type WorkshopSubmissionStatus,
} from '@/lib/workshop-classroom';
import type { AuthUser } from './auth-user';

export type ClassroomAccessError =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'EMAIL_NOT_VERIFIED';

export type CohortRow = typeof workshopCohorts.$inferSelect;
export type EnrollmentRow = typeof workshopEnrollments.$inferSelect;
export type SessionRow = typeof workshopSessions.$inferSelect;
export type ResourceRow = typeof workshopResources.$inferSelect;
export type SubmissionRow = typeof workshopSubmissions.$inferSelect;
export type AttendanceRow = typeof workshopAttendance.$inferSelect;

export interface ClassroomResourceItem {
  id: string;
  sessionId: string | null;
  kind: WorkshopResourceKind;
  title: string;
  description: string | null;
  url: string;
  durationLabel: string | null;
  sortOrder: number;
  isVisible: boolean;
}

export interface PreClassVideoItem extends ClassroomResourceItem {
  sessionSlug: string | null;
  sessionNumber: number | null;
  sessionTitle: string | null;
}

export interface MyWorkshopCohortSummary {
  id: string;
  slug: string;
  courseKey: string;
  title: string;
  subtitle: string | null;
  status: WorkshopCohortStatus;
  scheduleSummary: string | null;
  startDateLabel: string | null;
  capacity: number;
  isAdminPreview: boolean;
  enrollmentStatus: WorkshopEnrollmentStatus | null;
  sandboxId: string | null;
  totalSessions: number;
  publishedSessions: number;
  attendedSessions: number;
  submittedCount: number;
  reviewedCount: number;
  nextSessionLabel: string | null;
  recordingCount: number;
  preClassVideoCount: number;
}

export interface StudentDashboardSessionItem {
  id: string;
  slug: string;
  sessionNumber: number;
  title: string;
  summary: string | null;
  coreComponents: string | null;
  durationLabel: string | null;
  scheduleLabel: string | null;
  status: WorkshopSessionStatus;
  assignmentEnabled: boolean;
  hasPreClassVideo: boolean;
  hasRecording: boolean;
  hasBonusVideo: boolean;
  hasSlides: boolean;
  resourceCount: number;
  attendanceStatus: WorkshopAttendanceStatus | null;
  submissionStatus: WorkshopSubmissionStatus | null;
  canOpen: boolean;
}

export interface StudentCohortDashboardData {
  cohort: {
    id: string;
    slug: string;
    courseKey: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    status: WorkshopCohortStatus;
    scheduleSummary: string | null;
    startDateLabel: string | null;
    liveMeetingUrl: string | null;
    communityUrl: string | null;
    referenceRepoUrl: string | null;
    sutUrl: string | null;
    sutDocsUrl: string | null;
    announcementMarkdown: string | null;
  };
  enrollment: {
    id: string;
    email: string;
    displayName: string | null;
    status: WorkshopEnrollmentStatus;
    sandboxId: string | null;
    githubRepoUrl: string | null;
  } | null;
  isAdminPreview: boolean;
  stats: {
    totalSessions: number;
    publishedSessions: number;
    attendedCount: number;
    submittedCount: number;
    reviewedCount: number;
    recordingCount: number;
  };
  cohortResources: ClassroomResourceItem[];
  preClassVideos: PreClassVideoItem[];
  sessions: StudentDashboardSessionItem[];
}

export interface SessionNavLink {
  slug: string;
  sessionNumber: number;
  title: string;
  status: WorkshopSessionStatus;
}

export type StudentSessionDetailData =
  | {
      locked: true;
      isAdminPreview: false;
      cohort: {
        id: string;
        slug: string;
        title: string;
      };
      session: {
        id: string;
        slug: string;
        sessionNumber: number;
        title: string;
        summary: string | null;
        coreComponents: string | null;
        durationLabel: string | null;
        scheduleLabel: string | null;
        status: WorkshopSessionStatus;
      };
      preClassVideos: ClassroomResourceItem[];
      prevSession: SessionNavLink | null;
      nextSession: SessionNavLink | null;
    }
  | {
      locked: false;
      isAdminPreview: boolean;
      cohort: {
        id: string;
        slug: string;
        title: string;
        liveMeetingUrl: string | null;
        referenceRepoUrl: string | null;
        sutUrl: string | null;
        sutDocsUrl: string | null;
      };
      enrollment: {
        id: string;
        email: string;
        displayName: string | null;
        status: WorkshopEnrollmentStatus;
        sandboxId: string | null;
        githubRepoUrl: string | null;
      } | null;
      session: {
        id: string;
        slug: string;
        sessionNumber: number;
        title: string;
        summary: string | null;
        coreComponents: string | null;
        durationLabel: string | null;
        scheduleLabel: string | null;
        status: WorkshopSessionStatus;
        effectiveMeetingUrl: string | null;
        checkpointBranch: string | null;
        checkpointUrl: string | null;
        contentMarkdown: string;
        assignmentTitle: string | null;
        assignmentMarkdown: string | null;
        assignmentEnabled: boolean;
        requiresCiUrl: boolean;
        requiresSelfCheck: boolean;
        practiceSlugs: string[];
      };
      resources: ClassroomResourceItem[];
      attendance: {
        status: WorkshopAttendanceStatus;
        notes: string | null;
      } | null;
      submission: {
        id: string;
        submissionUrl: string;
        ciRunUrl: string | null;
        notes: string | null;
        checklistLocalGreen: boolean;
        checklistNoBadWaits: boolean;
        checklistNoSecrets: boolean;
        selfCheckJson: Record<string, string> | null;
        status: WorkshopSubmissionStatus;
        mentorFeedback: string | null;
        reviewedAt: number | null;
        updatedAt: number;
      } | null;
      prevSession: SessionNavLink | null;
      nextSession: SessionNavLink | null;
    };

function mapResource(row: ResourceRow): ClassroomResourceItem {
  return {
    id: row.id,
    sessionId: row.sessionId,
    kind: row.kind,
    title: row.title,
    description: row.description,
    url: row.url,
    durationLabel: row.durationLabel,
    sortOrder: row.sortOrder,
    isVisible: row.isVisible,
  };
}

async function isEmailVerifiedForLinking(userId: string): Promise<boolean> {
  if (getRuntimeEnv().APP_ENV !== 'production') {
    return true;
  }
  const dbUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { emailVerified: true },
  });
  return Boolean(dbUser?.emailVerified);
}

export async function resolveWorkshopCohortAccess(
  user: AuthUser,
  cohortSlug: string,
): Promise<
  | {
      ok: true;
      cohort: CohortRow;
      enrollment: EnrollmentRow | null;
      isAdminPreview: boolean;
    }
  | { ok: false; error: ClassroomAccessError }
> {
  const cohort = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, cohortSlug),
  });
  if (!cohort) {
    return { ok: false, error: 'NOT_FOUND' };
  }

  const lowerEmail = user.email.toLowerCase().trim();
  const isAdmin = user.role === 'ADMIN';

  const enrollment = await db.query.workshopEnrollments.findFirst({
    where: and(
      eq(workshopEnrollments.cohortId, cohort.id),
      or(
        eq(workshopEnrollments.userId, user.id),
        eq(workshopEnrollments.email, lowerEmail),
      ),
    ),
  });

  if (isAdmin) {
    return {
      ok: true,
      cohort,
      enrollment: enrollment ?? null,
      isAdminPreview: true,
    };
  }

  if (cohort.status === 'DRAFT') {
    return { ok: false, error: 'FORBIDDEN' };
  }

  if (!enrollment || enrollment.status === 'REVOKED') {
    return { ok: false, error: 'FORBIDDEN' };
  }

  if (!enrollment.userId) {
    const verified = await isEmailVerifiedForLinking(user.id);
    if (!verified) {
      return { ok: false, error: 'EMAIL_NOT_VERIFIED' };
    }
    const [updated] = await db
      .update(workshopEnrollments)
      .set({
        userId: user.id,
        displayName: enrollment.displayName ?? user.name ?? null,
        updatedAt: new Date(),
      })
      .where(eq(workshopEnrollments.id, enrollment.id))
      .returning();

    return {
      ok: true,
      cohort,
      enrollment: updated ?? enrollment,
      isAdminPreview: false,
    };
  }

  return {
    ok: true,
    cohort,
    enrollment,
    isAdminPreview: false,
  };
}

export async function listMyWorkshopCohorts(
  user: AuthUser,
): Promise<MyWorkshopCohortSummary[]> {
  const isAdmin = user.role === 'ADMIN';
  const lowerEmail = user.email.toLowerCase().trim();

  if (!isAdmin) {
    // Lazily link any pre-enrolled rows matching this user's verified email.
    const unlinked = await db.query.workshopEnrollments.findMany({
      where: and(
        eq(workshopEnrollments.email, lowerEmail),
        isNull(workshopEnrollments.userId),
        ne(workshopEnrollments.status, 'REVOKED'),
      ),
    });

    if (unlinked.length > 0 && (await isEmailVerifiedForLinking(user.id))) {
      for (const row of unlinked) {
        await db
          .update(workshopEnrollments)
          .set({
            userId: user.id,
            displayName: row.displayName ?? user.name ?? null,
            updatedAt: new Date(),
          })
          .where(eq(workshopEnrollments.id, row.id));
      }
    }
  }

  const userEnrollments = await db.query.workshopEnrollments.findMany({
    where: and(
      or(
        eq(workshopEnrollments.userId, user.id),
        eq(workshopEnrollments.email, lowerEmail),
      ),
      ne(workshopEnrollments.status, 'REVOKED'),
    ),
  });

  const enrollmentByCohort = new Map<string, EnrollmentRow>();
  for (const row of userEnrollments) {
    enrollmentByCohort.set(row.cohortId, row);
  }

  let cohorts: CohortRow[];
  if (isAdmin) {
    cohorts = await db
      .select()
      .from(workshopCohorts)
      .orderBy(desc(workshopCohorts.createdAt));
  } else {
    const cohortIds = userEnrollments.map((item) => item.cohortId);
    if (cohortIds.length === 0) return [];
    cohorts = await db
      .select()
      .from(workshopCohorts)
      .where(
        and(
          inArray(workshopCohorts.id, cohortIds),
          ne(workshopCohorts.status, 'DRAFT'),
        ),
      )
      .orderBy(desc(workshopCohorts.createdAt));
  }

  if (cohorts.length === 0) return [];
  const cohortIds = cohorts.map((c) => c.id);

  const [sessions, resources] = await Promise.all([
    db
      .select()
      .from(workshopSessions)
      .where(inArray(workshopSessions.cohortId, cohortIds))
      .orderBy(asc(workshopSessions.sessionNumber)),
    db
      .select()
      .from(workshopResources)
      .where(inArray(workshopResources.cohortId, cohortIds)),
  ]);

  const enrollmentIds = userEnrollments.map((item) => item.id);
  const [submissions, attendanceRows] =
    enrollmentIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(workshopSubmissions)
            .where(inArray(workshopSubmissions.enrollmentId, enrollmentIds)),
          db
            .select()
            .from(workshopAttendance)
            .where(inArray(workshopAttendance.enrollmentId, enrollmentIds)),
        ])
      : [[], []];

  const sessionsByCohort = new Map<string, SessionRow[]>();
  for (const session of sessions) {
    if (!isAdmin && session.status === 'DRAFT') continue;
    const list = sessionsByCohort.get(session.cohortId) ?? [];
    list.push(session);
    sessionsByCohort.set(session.cohortId, list);
  }

  const publishedSessionIds = new Set<string>();
  for (const session of sessions) {
    if (session.status === 'PUBLISHED') publishedSessionIds.add(session.id);
  }

  const resourcesByCohort = new Map<string, ResourceRow[]>();
  for (const resource of resources) {
    if (!isAdmin && !resource.isVisible) continue;
    if (
      !isAdmin &&
      resource.sessionId &&
      resource.kind !== 'PRE_CLASS_VIDEO' &&
      !publishedSessionIds.has(resource.sessionId)
    ) {
      continue;
    }
    const list = resourcesByCohort.get(resource.cohortId) ?? [];
    list.push(resource);
    resourcesByCohort.set(resource.cohortId, list);
  }

  const submissionsByEnrollment = new Map<string, SubmissionRow[]>();
  for (const sub of submissions) {
    const list = submissionsByEnrollment.get(sub.enrollmentId) ?? [];
    list.push(sub);
    submissionsByEnrollment.set(sub.enrollmentId, list);
  }

  const attendanceByEnrollment = new Map<string, AttendanceRow[]>();
  for (const att of attendanceRows) {
    const list = attendanceByEnrollment.get(att.enrollmentId) ?? [];
    list.push(att);
    attendanceByEnrollment.set(att.enrollmentId, list);
  }

  return cohorts.map((cohort) => {
    const enrollment = enrollmentByCohort.get(cohort.id) ?? null;
    const cohortSessions = sessionsByCohort.get(cohort.id) ?? [];
    const cohortResources = resourcesByCohort.get(cohort.id) ?? [];
    const mySubs = enrollment
      ? (submissionsByEnrollment.get(enrollment.id) ?? [])
      : [];
    const myAtt = enrollment
      ? (attendanceByEnrollment.get(enrollment.id) ?? [])
      : [];

    const publishedSessions = cohortSessions.filter(
      (s) => s.status === 'PUBLISHED',
    ).length;
    const nextSession =
      cohortSessions.find((s) => s.status === 'LOCKED') ??
      cohortSessions[cohortSessions.length - 1] ??
      null;

    return {
      id: cohort.id,
      slug: cohort.slug,
      courseKey: cohort.courseKey,
      title: cohort.title,
      subtitle: cohort.subtitle,
      status: cohort.status,
      scheduleSummary: cohort.scheduleSummary,
      startDateLabel: cohort.startDateLabel,
      capacity: cohort.capacity,
      isAdminPreview: isAdmin && !enrollment,
      enrollmentStatus: enrollment?.status ?? null,
      sandboxId: enrollment?.sandboxId ?? null,
      totalSessions: cohortSessions.length,
      publishedSessions,
      attendedSessions: myAtt.filter((a) => a.status === 'PRESENT').length,
      submittedCount: mySubs.length,
      reviewedCount: mySubs.filter((s) => s.status === 'REVIEWED').length,
      nextSessionLabel: nextSession
        ? `Sesi ${nextSession.sessionNumber}: ${nextSession.title}`
        : cohort.startDateLabel,
      recordingCount: cohortResources.filter((r) => r.kind === 'RECORDING')
        .length,
      preClassVideoCount: cohortResources.filter(
        (r) => r.kind === 'PRE_CLASS_VIDEO',
      ).length,
    };
  });
}

export async function getStudentCohortDashboard(
  user: AuthUser,
  cohortSlug: string,
): Promise<
  | { ok: true; data: StudentCohortDashboardData }
  | { ok: false; error: ClassroomAccessError }
> {
  const access = await resolveWorkshopCohortAccess(user, cohortSlug);
  if (!access.ok) return access;

  const { cohort, enrollment, isAdminPreview } = access;

  const [allSessions, allResources, mySubmissions, myAttendance] =
    await Promise.all([
      db
        .select()
        .from(workshopSessions)
        .where(eq(workshopSessions.cohortId, cohort.id))
        .orderBy(asc(workshopSessions.sessionNumber)),
      db
        .select()
        .from(workshopResources)
        .where(eq(workshopResources.cohortId, cohort.id))
        .orderBy(asc(workshopResources.sortOrder), asc(workshopResources.createdAt)),
      enrollment
        ? db
            .select()
            .from(workshopSubmissions)
            .where(eq(workshopSubmissions.enrollmentId, enrollment.id))
        : Promise.resolve([] as SubmissionRow[]),
      enrollment
        ? db
            .select()
            .from(workshopAttendance)
            .where(eq(workshopAttendance.enrollmentId, enrollment.id))
        : Promise.resolve([] as AttendanceRow[]),
    ]);

  const visibleSessions = isAdminPreview
    ? allSessions
    : allSessions.filter((session) => session.status !== 'DRAFT');

  const sessionMap = new Map<string, SessionRow>();
  for (const session of visibleSessions) {
    sessionMap.set(session.id, session);
  }

  const visibleResources = isAdminPreview
    ? allResources
    : allResources.filter((resource) => resource.isVisible);

  const cohortResources = visibleResources
    .filter((resource) => resource.sessionId === null)
    .map(mapResource);

  const resourcesBySession = new Map<string, ResourceRow[]>();
  for (const resource of visibleResources) {
    if (!resource.sessionId) continue;
    const session = sessionMap.get(resource.sessionId);
    if (!session) continue;
    // Privacy: for non-admins on LOCKED sessions, only expose PRE_CLASS_VIDEO.
    if (
      !isAdminPreview &&
      session.status === 'LOCKED' &&
      resource.kind !== 'PRE_CLASS_VIDEO'
    ) {
      continue;
    }
    const list = resourcesBySession.get(resource.sessionId) ?? [];
    list.push(resource);
    resourcesBySession.set(resource.sessionId, list);
  }

  const preClassVideos: PreClassVideoItem[] = [];
  for (const resource of visibleResources) {
    if (resource.kind !== 'PRE_CLASS_VIDEO') continue;
    if (resource.sessionId === null) {
      preClassVideos.push({
        ...mapResource(resource),
        sessionSlug: null,
        sessionNumber: null,
        sessionTitle: null,
      });
      continue;
    }
    const session = sessionMap.get(resource.sessionId);
    if (!session) continue;
    preClassVideos.push({
      ...mapResource(resource),
      sessionSlug: session.slug,
      sessionNumber: session.sessionNumber,
      sessionTitle: session.title,
    });
  }

  const submissionBySession = new Map<string, SubmissionRow>();
  for (const sub of mySubmissions) {
    submissionBySession.set(sub.sessionId, sub);
  }

  const attendanceBySession = new Map<string, AttendanceRow>();
  for (const att of myAttendance) {
    attendanceBySession.set(att.sessionId, att);
  }

  let recordingCount = 0;
  const sessionItems: StudentDashboardSessionItem[] = visibleSessions.map(
    (session) => {
      const sessionRes = resourcesBySession.get(session.id) ?? [];
      const hasRecording = sessionRes.some((r) => r.kind === 'RECORDING');
      if (hasRecording) {
        recordingCount += sessionRes.filter((r) => r.kind === 'RECORDING').length;
      }
      const sub = submissionBySession.get(session.id);
      const att = attendanceBySession.get(session.id);

      return {
        id: session.id,
        slug: session.slug,
        sessionNumber: session.sessionNumber,
        title: session.title,
        summary: session.summary,
        coreComponents: session.coreComponents,
        durationLabel: session.durationLabel,
        scheduleLabel: session.scheduleLabel,
        status: session.status,
        assignmentEnabled: session.assignmentEnabled,
        hasPreClassVideo: sessionRes.some((r) => r.kind === 'PRE_CLASS_VIDEO'),
        hasRecording,
        hasBonusVideo: sessionRes.some((r) => r.kind === 'BONUS_VIDEO'),
        hasSlides: sessionRes.some((r) => r.kind === 'SLIDES'),
        resourceCount: sessionRes.length,
        attendanceStatus: att?.status ?? null,
        submissionStatus: sub?.status ?? null,
        canOpen: isAdminPreview || session.status === 'PUBLISHED',
      };
    },
  );

  return {
    ok: true,
    data: {
      cohort: {
        id: cohort.id,
        slug: cohort.slug,
        courseKey: cohort.courseKey,
        title: cohort.title,
        subtitle: cohort.subtitle,
        description: cohort.description,
        status: cohort.status,
        scheduleSummary: cohort.scheduleSummary,
        startDateLabel: cohort.startDateLabel,
        liveMeetingUrl: cohort.liveMeetingUrl,
        communityUrl: cohort.communityUrl,
        referenceRepoUrl: cohort.referenceRepoUrl,
        sutUrl: cohort.sutUrl,
        sutDocsUrl: cohort.sutDocsUrl,
        announcementMarkdown: cohort.announcementMarkdown,
      },
      enrollment: enrollment
        ? {
            id: enrollment.id,
            email: enrollment.email,
            displayName: enrollment.displayName,
            status: enrollment.status,
            sandboxId: enrollment.sandboxId,
            githubRepoUrl: enrollment.githubRepoUrl,
          }
        : null,
      isAdminPreview,
      stats: {
        totalSessions: visibleSessions.length,
        publishedSessions: visibleSessions.filter(
          (s) => s.status === 'PUBLISHED',
        ).length,
        attendedCount: myAttendance.filter((a) => a.status === 'PRESENT')
          .length,
        submittedCount: mySubmissions.length,
        reviewedCount: mySubmissions.filter((s) => s.status === 'REVIEWED')
          .length,
        recordingCount,
      },
      cohortResources,
      preClassVideos,
      sessions: sessionItems,
    },
  };
}

export async function getStudentSessionDetail(
  user: AuthUser,
  cohortSlug: string,
  sessionSlug: string,
): Promise<
  | { ok: true; data: StudentSessionDetailData }
  | { ok: false; error: ClassroomAccessError }
> {
  const access = await resolveWorkshopCohortAccess(user, cohortSlug);
  if (!access.ok) return access;

  const { cohort, enrollment, isAdminPreview } = access;

  const allSessions = await db
    .select()
    .from(workshopSessions)
    .where(eq(workshopSessions.cohortId, cohort.id))
    .orderBy(asc(workshopSessions.sessionNumber));

  const visibleSessions = isAdminPreview
    ? allSessions
    : allSessions.filter((s) => s.status !== 'DRAFT');

  const currentIndex = visibleSessions.findIndex((s) => s.slug === sessionSlug);
  if (currentIndex === -1) {
    return { ok: false, error: 'NOT_FOUND' };
  }

  const session = visibleSessions.at(currentIndex);
  if (!session) {
    return { ok: false, error: 'NOT_FOUND' };
  }

  const prevRow =
    currentIndex > 0 ? (visibleSessions.at(currentIndex - 1) ?? null) : null;
  const nextRow =
    currentIndex < visibleSessions.length - 1
      ? (visibleSessions.at(currentIndex + 1) ?? null)
      : null;

  const toNavLink = (row: SessionRow | null): SessionNavLink | null =>
    row
      ? {
          slug: row.slug,
          sessionNumber: row.sessionNumber,
          title: row.title,
          status: row.status,
        }
      : null;

  const sessionResources = await db
    .select()
    .from(workshopResources)
    .where(eq(workshopResources.sessionId, session.id))
    .orderBy(asc(workshopResources.sortOrder), asc(workshopResources.createdAt));

  const visibleResources = isAdminPreview
    ? sessionResources
    : sessionResources.filter((r) => r.isVisible);

  // Strict privacy: LOCKED sessions never expose handouts, assignments,
  // meeting links, recordings, or slides to non-admin learners.
  if (session.status === 'LOCKED' && !isAdminPreview) {
    return {
      ok: true,
      data: {
        locked: true,
        isAdminPreview: false,
        cohort: {
          id: cohort.id,
          slug: cohort.slug,
          title: cohort.title,
        },
        session: {
          id: session.id,
          slug: session.slug,
          sessionNumber: session.sessionNumber,
          title: session.title,
          summary: session.summary,
          coreComponents: session.coreComponents,
          durationLabel: session.durationLabel,
          scheduleLabel: session.scheduleLabel,
          status: session.status,
        },
        preClassVideos: visibleResources
          .filter((r) => r.kind === 'PRE_CLASS_VIDEO')
          .map(mapResource),
        prevSession: toNavLink(prevRow),
        nextSession: toNavLink(nextRow),
      },
    };
  }

  const [submission, attendance] = enrollment
    ? await Promise.all([
        db.query.workshopSubmissions.findFirst({
          where: and(
            eq(workshopSubmissions.enrollmentId, enrollment.id),
            eq(workshopSubmissions.sessionId, session.id),
          ),
        }),
        db.query.workshopAttendance.findFirst({
          where: and(
            eq(workshopAttendance.enrollmentId, enrollment.id),
            eq(workshopAttendance.sessionId, session.id),
          ),
        }),
      ])
    : [undefined, undefined];

  return {
    ok: true,
    data: {
      locked: false,
      isAdminPreview,
      cohort: {
        id: cohort.id,
        slug: cohort.slug,
        title: cohort.title,
        liveMeetingUrl: cohort.liveMeetingUrl,
        referenceRepoUrl: cohort.referenceRepoUrl,
        sutUrl: cohort.sutUrl,
        sutDocsUrl: cohort.sutDocsUrl,
      },
      enrollment: enrollment
        ? {
            id: enrollment.id,
            email: enrollment.email,
            displayName: enrollment.displayName,
            status: enrollment.status,
            sandboxId: enrollment.sandboxId,
            githubRepoUrl: enrollment.githubRepoUrl,
          }
        : null,
      session: {
        id: session.id,
        slug: session.slug,
        sessionNumber: session.sessionNumber,
        title: session.title,
        summary: session.summary,
        coreComponents: session.coreComponents,
        durationLabel: session.durationLabel,
        scheduleLabel: session.scheduleLabel,
        status: session.status,
        effectiveMeetingUrl: session.meetingUrl || cohort.liveMeetingUrl,
        checkpointBranch: session.checkpointBranch,
        checkpointUrl: buildCheckpointUrl(
          cohort.referenceRepoUrl,
          session.checkpointBranch,
        ),
        contentMarkdown: session.contentMarkdown,
        assignmentTitle: session.assignmentTitle,
        assignmentMarkdown: session.assignmentMarkdown,
        assignmentEnabled: session.assignmentEnabled,
        requiresCiUrl: session.requiresCiUrl,
        requiresSelfCheck: session.requiresSelfCheck,
        practiceSlugs: session.practiceSlugs ?? [],
      },
      resources: visibleResources.map(mapResource),
      attendance: attendance
        ? { status: attendance.status, notes: attendance.notes }
        : null,
      submission: submission
        ? {
            id: submission.id,
            submissionUrl: submission.submissionUrl,
            ciRunUrl: submission.ciRunUrl,
            notes: submission.notes,
            checklistLocalGreen: submission.checklistLocalGreen,
            checklistNoBadWaits: submission.checklistNoBadWaits,
            checklistNoSecrets: submission.checklistNoSecrets,
            selfCheckJson: submission.selfCheckJson ?? null,
            status: submission.status,
            mentorFeedback: submission.mentorFeedback,
            reviewedAt: submission.reviewedAt
              ? submission.reviewedAt.getTime()
              : null,
            updatedAt: submission.updatedAt.getTime(),
          }
        : null,
      prevSession: toNavLink(prevRow),
      nextSession: toNavLink(nextRow),
    },
  };
}

export async function upsertStudentSubmission(
  user: AuthUser,
  input: UpsertWorkshopSubmissionInput,
): Promise<
  | { ok: true; submissionId: string; status: WorkshopSubmissionStatus }
  | { ok: false; error: string }
> {
  const access = await resolveWorkshopCohortAccess(user, input.cohortSlug);
  if (!access.ok) {
    return { ok: false, error: 'Akses ke ruang kelas tidak diizinkan.' };
  }

  const { cohort, enrollment } = access;
  if (!enrollment) {
    return {
      ok: false,
      error:
        'Akun ini belum terdaftar sebagai peserta cohort (mode preview admin).',
    };
  }

  if (enrollment.status !== 'ACTIVE' && enrollment.status !== 'GRADUATED') {
    return {
      ok: false,
      error:
        'Status kamu saat ini Observer, sehingga pengiriman PR sementara dinonaktifkan.',
    };
  }

  const session = await db.query.workshopSessions.findFirst({
    where: and(
      eq(workshopSessions.cohortId, cohort.id),
      eq(workshopSessions.slug, input.sessionSlug),
    ),
  });

  if (!session || session.status !== 'PUBLISHED') {
    return { ok: false, error: 'Sesi ini belum dibuka untuk pengumpulan PR.' };
  }

  if (!session.assignmentEnabled) {
    return { ok: false, error: 'Sesi ini tidak memiliki tugas PR.' };
  }

  if (session.requiresCiUrl && !input.ciRunUrl) {
    return {
      ok: false,
      error: 'Sesi ini mewajibkan link run GitHub Actions CI yang valid.',
    };
  }

  if (session.requiresSelfCheck) {
    const missingSelfCheck = SELF_CHECK_COMPONENTS.some((component) => {
      const value = input.selfCheckJson?.[component.key];
      return typeof value !== 'string' || value.trim().length === 0;
    });
    if (missingSelfCheck) {
      return {
        ok: false,
        error:
          'Sesi ini mewajibkan pengisian lengkap seluruh 5 poin Self-Check Core Components.',
      };
    }
  }

  const now = new Date();
  const existing = await db.query.workshopSubmissions.findFirst({
    where: and(
      eq(workshopSubmissions.enrollmentId, enrollment.id),
      eq(workshopSubmissions.sessionId, session.id),
    ),
  });

  let submissionId: string;
  if (existing) {
    await db
      .update(workshopSubmissions)
      .set({
        submissionUrl: input.submissionUrl,
        ciRunUrl: input.ciRunUrl ?? null,
        notes: input.notes ?? null,
        checklistLocalGreen: input.checklistLocalGreen,
        checklistNoBadWaits: input.checklistNoBadWaits,
        checklistNoSecrets: input.checklistNoSecrets,
        selfCheckJson: input.selfCheckJson ?? null,
        status: 'SUBMITTED',
        reviewedAt: null,
        updatedAt: now,
      })
      .where(eq(workshopSubmissions.id, existing.id));
    submissionId = existing.id;
  } else {
    const [created] = await db
      .insert(workshopSubmissions)
      .values({
        cohortId: cohort.id,
        sessionId: session.id,
        enrollmentId: enrollment.id,
        userId: user.id,
        submissionUrl: input.submissionUrl,
        ciRunUrl: input.ciRunUrl ?? null,
        notes: input.notes ?? null,
        checklistLocalGreen: input.checklistLocalGreen,
        checklistNoBadWaits: input.checklistNoBadWaits,
        checklistNoSecrets: input.checklistNoSecrets,
        selfCheckJson: input.selfCheckJson ?? null,
        status: 'SUBMITTED',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!created) {
      return { ok: false, error: 'Gagal menyimpan submission PR.' };
    }
    submissionId = created.id;
  }

  if (!enrollment.githubRepoUrl) {
    const repoRoot = extractGithubRepoRoot(input.submissionUrl);
    if (repoRoot) {
      await db
        .update(workshopEnrollments)
        .set({ githubRepoUrl: repoRoot, updatedAt: now })
        .where(eq(workshopEnrollments.id, enrollment.id));
    }
  }

  return { ok: true, submissionId, status: 'SUBMITTED' };
}

export async function updateStudentRepoUrl(
  user: AuthUser,
  input: UpdateMyWorkshopRepoInput,
): Promise<{ ok: true; githubRepoUrl: string | null } | { ok: false; error: string }> {
  const access = await resolveWorkshopCohortAccess(user, input.cohortSlug);
  if (!access.ok) {
    return { ok: false, error: 'Akses ke ruang kelas tidak diizinkan.' };
  }

  const { enrollment } = access;
  if (!enrollment) {
    return {
      ok: false,
      error: 'Akun ini tidak memiliki data peserta di cohort ini.',
    };
  }

  await db
    .update(workshopEnrollments)
    .set({
      githubRepoUrl: input.githubRepoUrl ?? null,
      updatedAt: new Date(),
    })
    .where(eq(workshopEnrollments.id, enrollment.id));

  return { ok: true, githubRepoUrl: input.githubRepoUrl ?? null };
}
