import { and, asc, desc, eq, inArray, like, or } from 'drizzle-orm';
import { db } from '@/db';
import {
  users,
  workshopApplications,
  workshopAttendance,
  workshopCohorts,
  workshopEnrollments,
  workshopResources,
  workshopSessions,
  workshopSubmissions,
} from '@/db/schema';
import type {
  CloneCohortInput,
  CreateCohortInput,
  MarkAttendanceInput,
  ReviewSubmissionInput,
  UpdateCohortInput,
  UpdateEnrollmentInput,
  UpsertEnrollmentInput,
  UpsertResourceInput,
  UpsertSessionInput,
  WorkshopCohortStatus,
} from '@/lib/workshop-classroom';

export interface AdminCohortListItem {
  id: string;
  slug: string;
  courseKey: string;
  title: string;
  subtitle: string | null;
  status: WorkshopCohortStatus;
  startDateLabel: string | null;
  capacity: number;
  activeCount: number;
  enrolledCount: number;
  publishedSessions: number;
  totalSessions: number;
  pendingReviews: number;
  createdAt: number;
}

export async function listAdminCohorts(): Promise<AdminCohortListItem[]> {
  const cohorts = await db
    .select()
    .from(workshopCohorts)
    .orderBy(desc(workshopCohorts.createdAt));

  if (cohorts.length === 0) return [];
  const cohortIds = cohorts.map((c) => c.id);

  const [enrollments, sessions, submissions] = await Promise.all([
    db
      .select({
        cohortId: workshopEnrollments.cohortId,
        status: workshopEnrollments.status,
      })
      .from(workshopEnrollments)
      .where(inArray(workshopEnrollments.cohortId, cohortIds)),
    db
      .select({
        cohortId: workshopSessions.cohortId,
        status: workshopSessions.status,
      })
      .from(workshopSessions)
      .where(inArray(workshopSessions.cohortId, cohortIds)),
    db
      .select({
        cohortId: workshopSubmissions.cohortId,
        status: workshopSubmissions.status,
      })
      .from(workshopSubmissions)
      .where(inArray(workshopSubmissions.cohortId, cohortIds)),
  ]);

  const activeMap = new Map<string, number>();
  const enrolledMap = new Map<string, number>();
  for (const row of enrollments) {
    if (row.status === 'REVOKED') continue;
    enrolledMap.set(row.cohortId, (enrolledMap.get(row.cohortId) ?? 0) + 1);
    if (row.status === 'ACTIVE' || row.status === 'GRADUATED') {
      activeMap.set(row.cohortId, (activeMap.get(row.cohortId) ?? 0) + 1);
    }
  }

  const totalSessionsMap = new Map<string, number>();
  const pubSessionsMap = new Map<string, number>();
  for (const row of sessions) {
    totalSessionsMap.set(
      row.cohortId,
      (totalSessionsMap.get(row.cohortId) ?? 0) + 1,
    );
    if (row.status === 'PUBLISHED') {
      pubSessionsMap.set(
        row.cohortId,
        (pubSessionsMap.get(row.cohortId) ?? 0) + 1,
      );
    }
  }

  const pendingMap = new Map<string, number>();
  for (const row of submissions) {
    if (row.status === 'SUBMITTED') {
      pendingMap.set(row.cohortId, (pendingMap.get(row.cohortId) ?? 0) + 1);
    }
  }

  return cohorts.map((cohort) => ({
    id: cohort.id,
    slug: cohort.slug,
    courseKey: cohort.courseKey,
    title: cohort.title,
    subtitle: cohort.subtitle,
    status: cohort.status,
    startDateLabel: cohort.startDateLabel,
    capacity: cohort.capacity,
    activeCount: activeMap.get(cohort.id) ?? 0,
    enrolledCount: enrolledMap.get(cohort.id) ?? 0,
    publishedSessions: pubSessionsMap.get(cohort.id) ?? 0,
    totalSessions: totalSessionsMap.get(cohort.id) ?? 0,
    pendingReviews: pendingMap.get(cohort.id) ?? 0,
    createdAt: cohort.createdAt.getTime(),
  }));
}

export async function getAdminCohortDetailData(cohortSlug: string) {
  const cohort = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, cohortSlug),
  });
  if (!cohort) return null;

  const [enrollments, sessions, resources, submissions, attendance, apps] =
    await Promise.all([
      db
        .select()
        .from(workshopEnrollments)
        .where(eq(workshopEnrollments.cohortId, cohort.id))
        .orderBy(asc(workshopEnrollments.enrolledAt)),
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
      db
        .select()
        .from(workshopSubmissions)
        .where(eq(workshopSubmissions.cohortId, cohort.id))
        .orderBy(desc(workshopSubmissions.updatedAt)),
      db
        .select()
        .from(workshopAttendance)
        .where(eq(workshopAttendance.cohortId, cohort.id)),
      db
        .select()
        .from(workshopApplications)
        .where(eq(workshopApplications.cohortSlug, cohort.slug))
        .orderBy(desc(workshopApplications.createdAt)),
    ]);

  const userIds = enrollments
    .map((e) => e.userId)
    .filter((id): id is string => Boolean(id));
  const linkedUsers =
    userIds.length > 0
      ? await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            image: users.image,
          })
          .from(users)
          .where(inArray(users.id, userIds))
      : [];

  const userMap = new Map(linkedUsers.map((u) => [u.id, u]));

  return {
    cohort: {
      ...cohort,
      createdAt: cohort.createdAt.getTime(),
      updatedAt: cohort.updatedAt.getTime(),
    },
    enrollments: enrollments.map((e) => {
      const linked = e.userId ? (userMap.get(e.userId) ?? null) : null;
      return {
        ...e,
        enrolledAt: e.enrolledAt.getTime(),
        updatedAt: e.updatedAt.getTime(),
        linkedUser: linked,
      };
    }),
    sessions: sessions.map((s) => ({
      ...s,
      scheduledAt: s.scheduledAt ? s.scheduledAt.getTime() : null,
      createdAt: s.createdAt.getTime(),
      updatedAt: s.updatedAt.getTime(),
      practiceSlugs: s.practiceSlugs ?? [],
    })),
    resources: resources.map((r) => ({
      ...r,
      createdAt: r.createdAt.getTime(),
      updatedAt: r.updatedAt.getTime(),
    })),
    submissions: submissions.map((s) => ({
      ...s,
      selfCheckJson: s.selfCheckJson ?? null,
      reviewedAt: s.reviewedAt ? s.reviewedAt.getTime() : null,
      createdAt: s.createdAt.getTime(),
      updatedAt: s.updatedAt.getTime(),
    })),
    attendance: attendance.map((a) => ({
      ...a,
      markedAt: a.markedAt.getTime(),
    })),
    applications: apps.map((a) => ({
      ...a,
      createdAt: a.createdAt.getTime(),
      updatedAt: a.updatedAt.getTime(),
    })),
  };
}

export async function createCohortRecord(input: CreateCohortInput) {
  const existing = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, input.slug),
  });
  if (existing) {
    return { ok: false as const, error: 'Slug cohort sudah digunakan.' };
  }

  const [created] = await db
    .insert(workshopCohorts)
    .values({
      slug: input.slug,
      courseKey: input.courseKey,
      title: input.title,
      subtitle: input.subtitle ?? null,
      description: input.description ?? null,
      status: input.status,
      scheduleSummary: input.scheduleSummary ?? null,
      startDateLabel: input.startDateLabel ?? null,
      capacity: input.capacity,
      liveMeetingUrl: input.liveMeetingUrl ?? null,
      communityUrl: input.communityUrl ?? null,
      referenceRepoUrl: input.referenceRepoUrl ?? null,
      sutUrl: input.sutUrl ?? null,
      sutDocsUrl: input.sutDocsUrl ?? null,
      announcementMarkdown: input.announcementMarkdown ?? null,
    })
    .returning();

  if (!created) {
    return { ok: false as const, error: 'Gagal membuat cohort.' };
  }

  return { ok: true as const, data: created };
}

export async function updateCohortRecord(input: UpdateCohortInput) {
  const current = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.id, input.id),
  });
  if (!current) {
    return { ok: false as const, error: 'Cohort tidak ditemukan.' };
  }

  if (current.slug !== input.slug) {
    const conflict = await db.query.workshopCohorts.findFirst({
      where: eq(workshopCohorts.slug, input.slug),
    });
    if (conflict) {
      return { ok: false as const, error: 'Slug cohort sudah digunakan.' };
    }
  }

  const [updated] = await db
    .update(workshopCohorts)
    .set({
      slug: input.slug,
      courseKey: input.courseKey,
      title: input.title,
      subtitle: input.subtitle ?? null,
      description: input.description ?? null,
      status: input.status,
      scheduleSummary: input.scheduleSummary ?? null,
      startDateLabel: input.startDateLabel ?? null,
      capacity: input.capacity,
      liveMeetingUrl: input.liveMeetingUrl ?? null,
      communityUrl: input.communityUrl ?? null,
      referenceRepoUrl: input.referenceRepoUrl ?? null,
      sutUrl: input.sutUrl ?? null,
      sutDocsUrl: input.sutDocsUrl ?? null,
      announcementMarkdown: input.announcementMarkdown ?? null,
      updatedAt: new Date(),
    })
    .where(eq(workshopCohorts.id, input.id))
    .returning();

  return { ok: true as const, data: updated };
}

export async function cloneCohortRecord(input: CloneCohortInput) {
  const source = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.id, input.sourceCohortId),
  });
  if (!source) {
    return { ok: false as const, error: 'Cohort sumber tidak ditemukan.' };
  }

  const conflict = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.slug, input.slug),
  });
  if (conflict) {
    return { ok: false as const, error: 'Slug cohort baru sudah digunakan.' };
  }

  const [newCohort] = await db
    .insert(workshopCohorts)
    .values({
      slug: input.slug,
      courseKey: source.courseKey,
      title: input.title,
      subtitle: source.subtitle,
      description: source.description,
      status: 'DRAFT',
      scheduleSummary: source.scheduleSummary,
      startDateLabel: input.startDateLabel ?? source.startDateLabel,
      capacity: source.capacity,
      liveMeetingUrl: null,
      communityUrl: null,
      referenceRepoUrl: source.referenceRepoUrl,
      sutUrl: source.sutUrl,
      sutDocsUrl: source.sutDocsUrl,
      announcementMarkdown: source.announcementMarkdown,
    })
    .returning();

  if (!newCohort) {
    return { ok: false as const, error: 'Gagal menduplikasi cohort.' };
  }

  const [sourceSessions, sourceResources] = await Promise.all([
    db
      .select()
      .from(workshopSessions)
      .where(eq(workshopSessions.cohortId, source.id))
      .orderBy(asc(workshopSessions.sessionNumber)),
    db
      .select()
      .from(workshopResources)
      .where(eq(workshopResources.cohortId, source.id))
      .orderBy(asc(workshopResources.sortOrder)),
  ]);

  const sessionIdMap = new Map<string, string>();
  for (const session of sourceSessions) {
    const [clonedSession] = await db
      .insert(workshopSessions)
      .values({
        cohortId: newCohort.id,
        slug: session.slug,
        sessionNumber: session.sessionNumber,
        title: session.title,
        summary: session.summary,
        coreComponents: session.coreComponents,
        durationLabel: session.durationLabel,
        scheduleLabel: session.scheduleLabel,
        status: 'LOCKED',
        meetingUrl: null,
        checkpointBranch: session.checkpointBranch,
        contentMarkdown: session.contentMarkdown,
        assignmentTitle: session.assignmentTitle,
        assignmentMarkdown: session.assignmentMarkdown,
        assignmentEnabled: session.assignmentEnabled,
        requiresCiUrl: session.requiresCiUrl,
        requiresSelfCheck: session.requiresSelfCheck,
        practiceSlugs: session.practiceSlugs ?? [],
      })
      .returning();

    if (clonedSession) {
      sessionIdMap.set(session.id, clonedSession.id);
    }
  }

  let copiedResources = 0;
  for (const resource of sourceResources) {
    if (!input.includeRecordings && resource.kind === 'RECORDING') continue;
    const mappedSessionId = resource.sessionId
      ? (sessionIdMap.get(resource.sessionId) ?? null)
      : null;
    if (resource.sessionId && !mappedSessionId) continue;

    await db.insert(workshopResources).values({
      cohortId: newCohort.id,
      sessionId: mappedSessionId,
      kind: resource.kind,
      title: resource.title,
      description: resource.description,
      url: resource.url,
      durationLabel: resource.durationLabel,
      sortOrder: resource.sortOrder,
      isVisible: resource.isVisible,
    });
    copiedResources += 1;
  }

  return {
    ok: true as const,
    cohort: newCohort,
    copiedSessions: sessionIdMap.size,
    copiedResources,
  };
}

export async function searchRegisteredUsers(query: string) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        image: users.image,
        role: users.role,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(20);
  }

  const pattern = `%${trimmed}%`;
  return db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      image: users.image,
      role: users.role,
    })
    .from(users)
    .where(or(like(users.email, pattern), like(users.name, pattern)))
    .limit(20);
}

export async function upsertEnrollmentRecord(input: UpsertEnrollmentInput) {
  const cohort = await db.query.workshopCohorts.findFirst({
    where: eq(workshopCohorts.id, input.cohortId),
  });
  if (!cohort) {
    return { ok: false as const, error: 'Cohort tidak ditemukan.' };
  }

  const lowerEmail = input.email.toLowerCase().trim();
  const matchedUser = await db.query.users.findFirst({
    where: eq(users.email, lowerEmail),
    columns: { id: true, name: true },
  });

  const existing = await db.query.workshopEnrollments.findFirst({
    where: and(
      eq(workshopEnrollments.cohortId, cohort.id),
      eq(workshopEnrollments.email, lowerEmail),
    ),
  });

  const now = new Date();
  let enrollment;
  if (existing) {
    const [updated] = await db
      .update(workshopEnrollments)
      .set({
        userId: existing.userId ?? matchedUser?.id ?? null,
        applicationId: input.applicationId ?? existing.applicationId ?? null,
        displayName:
          input.displayName ?? existing.displayName ?? matchedUser?.name ?? null,
        status: input.status,
        sandboxId: input.sandboxId ?? existing.sandboxId ?? null,
        githubRepoUrl: input.githubRepoUrl ?? existing.githubRepoUrl ?? null,
        mentorNotes: input.mentorNotes ?? existing.mentorNotes ?? null,
        updatedAt: now,
      })
      .where(eq(workshopEnrollments.id, existing.id))
      .returning();
    enrollment = updated;
  } else {
    const [created] = await db
      .insert(workshopEnrollments)
      .values({
        cohortId: cohort.id,
        userId: matchedUser?.id ?? null,
        applicationId: input.applicationId ?? null,
        email: lowerEmail,
        displayName: input.displayName ?? matchedUser?.name ?? null,
        status: input.status,
        sandboxId: input.sandboxId ?? null,
        githubRepoUrl: input.githubRepoUrl ?? null,
        mentorNotes: input.mentorNotes ?? null,
        enrolledAt: now,
        updatedAt: now,
      })
      .returning();
    enrollment = created;
  }

  if (input.applicationId) {
    await db
      .update(workshopApplications)
      .set({ status: 'CONFIRMED', updatedAt: now })
      .where(eq(workshopApplications.id, input.applicationId));
  }

  return { ok: true as const, data: enrollment };
}

export async function updateEnrollmentRecord(input: UpdateEnrollmentInput) {
  const [updated] = await db
    .update(workshopEnrollments)
    .set({
      status: input.status,
      displayName: input.displayName ?? null,
      sandboxId: input.sandboxId ?? null,
      githubRepoUrl: input.githubRepoUrl ?? null,
      mentorNotes: input.mentorNotes ?? null,
      updatedAt: new Date(),
    })
    .where(eq(workshopEnrollments.id, input.id))
    .returning();

  if (!updated) {
    return { ok: false as const, error: 'Peserta tidak ditemukan.' };
  }
  return { ok: true as const, data: updated };
}

export async function deleteEnrollmentRecord(id: string) {
  await db.delete(workshopEnrollments).where(eq(workshopEnrollments.id, id));
  return { ok: true as const };
}

export async function upsertSessionRecord(input: UpsertSessionInput) {
  const now = new Date();
  if (input.id) {
    const current = await db.query.workshopSessions.findFirst({
      where: eq(workshopSessions.id, input.id),
    });
    if (!current) {
      return { ok: false as const, error: 'Sesi tidak ditemukan.' };
    }
    if (current.slug !== input.slug) {
      const conflict = await db.query.workshopSessions.findFirst({
        where: and(
          eq(workshopSessions.cohortId, input.cohortId),
          eq(workshopSessions.slug, input.slug),
        ),
      });
      if (conflict) {
        return {
          ok: false as const,
          error: 'Slug sesi sudah digunakan di cohort ini.',
        };
      }
    }

    const [updated] = await db
      .update(workshopSessions)
      .set({
        slug: input.slug,
        sessionNumber: input.sessionNumber,
        title: input.title,
        summary: input.summary ?? null,
        coreComponents: input.coreComponents ?? null,
        durationLabel: input.durationLabel ?? null,
        scheduleLabel: input.scheduleLabel ?? null,
        status: input.status,
        meetingUrl: input.meetingUrl ?? null,
        checkpointBranch: input.checkpointBranch ?? null,
        contentMarkdown: input.contentMarkdown,
        assignmentTitle: input.assignmentTitle ?? null,
        assignmentMarkdown: input.assignmentMarkdown ?? null,
        assignmentEnabled: input.assignmentEnabled,
        requiresCiUrl: input.requiresCiUrl,
        requiresSelfCheck: input.requiresSelfCheck,
        practiceSlugs: input.practiceSlugs,
        updatedAt: now,
      })
      .where(eq(workshopSessions.id, input.id))
      .returning();

    return { ok: true as const, data: updated };
  }

  const conflict = await db.query.workshopSessions.findFirst({
    where: and(
      eq(workshopSessions.cohortId, input.cohortId),
      eq(workshopSessions.slug, input.slug),
    ),
  });
  if (conflict) {
    return {
      ok: false as const,
      error: 'Slug sesi sudah digunakan di cohort ini.',
    };
  }

  const [created] = await db
    .insert(workshopSessions)
    .values({
      cohortId: input.cohortId,
      slug: input.slug,
      sessionNumber: input.sessionNumber,
      title: input.title,
      summary: input.summary ?? null,
      coreComponents: input.coreComponents ?? null,
      durationLabel: input.durationLabel ?? null,
      scheduleLabel: input.scheduleLabel ?? null,
      status: input.status,
      meetingUrl: input.meetingUrl ?? null,
      checkpointBranch: input.checkpointBranch ?? null,
      contentMarkdown: input.contentMarkdown,
      assignmentTitle: input.assignmentTitle ?? null,
      assignmentMarkdown: input.assignmentMarkdown ?? null,
      assignmentEnabled: input.assignmentEnabled,
      requiresCiUrl: input.requiresCiUrl,
      requiresSelfCheck: input.requiresSelfCheck,
      practiceSlugs: input.practiceSlugs,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return { ok: true as const, data: created };
}

export async function deleteSessionRecord(id: string) {
  await db.delete(workshopSessions).where(eq(workshopSessions.id, id));
  return { ok: true as const };
}

export async function upsertResourceRecord(input: UpsertResourceInput) {
  const now = new Date();
  if (input.id) {
    const [updated] = await db
      .update(workshopResources)
      .set({
        sessionId: input.sessionId ?? null,
        kind: input.kind,
        title: input.title,
        description: input.description ?? null,
        url: input.url,
        durationLabel: input.durationLabel ?? null,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
        updatedAt: now,
      })
      .where(eq(workshopResources.id, input.id))
      .returning();

    if (!updated) {
      return { ok: false as const, error: 'Resource tidak ditemukan.' };
    }
    return { ok: true as const, data: updated };
  }

  const [created] = await db
    .insert(workshopResources)
    .values({
      cohortId: input.cohortId,
      sessionId: input.sessionId ?? null,
      kind: input.kind,
      title: input.title,
      description: input.description ?? null,
      url: input.url,
      durationLabel: input.durationLabel ?? null,
      sortOrder: input.sortOrder,
      isVisible: input.isVisible,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return { ok: true as const, data: created };
}

export async function deleteResourceRecord(id: string) {
  await db.delete(workshopResources).where(eq(workshopResources.id, id));
  return { ok: true as const };
}

export async function reviewSubmissionRecord(input: ReviewSubmissionInput) {
  const now = new Date();
  const [updated] = await db
    .update(workshopSubmissions)
    .set({
      status: input.status,
      mentorFeedback: input.mentorFeedback ?? null,
      reviewedAt: input.status === 'SUBMITTED' ? null : now,
      updatedAt: now,
    })
    .where(eq(workshopSubmissions.id, input.id))
    .returning();

  if (!updated) {
    return { ok: false as const, error: 'Submission tidak ditemukan.' };
  }
  return { ok: true as const, data: updated };
}

export async function markAttendanceRecord(input: MarkAttendanceInput) {
  if (input.status === null) {
    await db
      .delete(workshopAttendance)
      .where(
        and(
          eq(workshopAttendance.enrollmentId, input.enrollmentId),
          eq(workshopAttendance.sessionId, input.sessionId),
        ),
      );
    return { ok: true as const, status: null };
  }

  const now = new Date();
  const existing = await db.query.workshopAttendance.findFirst({
    where: and(
      eq(workshopAttendance.enrollmentId, input.enrollmentId),
      eq(workshopAttendance.sessionId, input.sessionId),
    ),
  });

  if (existing) {
    await db
      .update(workshopAttendance)
      .set({
        status: input.status,
        notes: input.notes ?? existing.notes ?? null,
        markedAt: now,
      })
      .where(eq(workshopAttendance.id, existing.id));
  } else {
    await db.insert(workshopAttendance).values({
      cohortId: input.cohortId,
      sessionId: input.sessionId,
      enrollmentId: input.enrollmentId,
      status: input.status,
      notes: input.notes ?? null,
      markedAt: now,
    });
  }

  return { ok: true as const, status: input.status };
}
