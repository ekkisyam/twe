import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { adminMiddleware } from '../auth.mw';
import { db } from '@/db';
import {
  users,
  submissions,
  progress,
  sessions,
  tutorials,
  challenges,
} from '@/db/schema';
import { desc, eq, sql } from 'drizzle-orm';

function toDateOrNull(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  const date = new Date(num);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getLatestDate(...dates: Array<Date | null | undefined>): Date | null {
  let latest: Date | null = null;
  for (const date of dates) {
    if (!date) continue;
    if (!latest || date.getTime() > latest.getTime()) {
      latest = date;
    }
  }
  return latest;
}

export const getAdminUsersHandler = async () => {
  try {
    const [usersList, submissionStats, progressStats, sessionStats] =
      await Promise.all([
        db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            emailVerified: users.emailVerified,
            image: users.image,
            role: users.role,
            xp: users.xp,
            level: users.level,
            createdAt: users.createdAt,
            showOnLeaderboard: users.showOnLeaderboard,
          })
          .from(users)
          .orderBy(desc(users.createdAt)),
        db
          .select({
            userId: submissions.userId,
            submissionCount: sql<number>`COUNT(*)`,
            passedSubmissionCount: sql<number>`COALESCE(SUM(CASE WHEN ${submissions.isPassed} = 1 THEN 1 ELSE 0 END), 0)`,
            failedSubmissionCount: sql<number>`COALESCE(SUM(CASE WHEN ${submissions.isPassed} = 0 THEN 1 ELSE 0 END), 0)`,
            lastSubmissionAt: sql<number | null>`MAX(${submissions.createdAt})`,
          })
          .from(submissions)
          .groupBy(submissions.userId),
        db
          .select({
            userId: progress.userId,
            tutorialStartedCount: sql<number>`COALESCE(SUM(CASE WHEN ${progress.tutorialId} IS NOT NULL THEN 1 ELSE 0 END), 0)`,
            tutorialCompletedCount: sql<number>`COALESCE(SUM(CASE WHEN ${progress.tutorialId} IS NOT NULL AND ${progress.isCompleted} = 1 THEN 1 ELSE 0 END), 0)`,
            challengeAttemptedCount: sql<number>`COALESCE(SUM(CASE WHEN ${progress.challengeId} IS NOT NULL THEN 1 ELSE 0 END), 0)`,
            challengeCompletedCount: sql<number>`COALESCE(SUM(CASE WHEN ${progress.challengeId} IS NOT NULL AND ${progress.isCompleted} = 1 THEN 1 ELSE 0 END), 0)`,
            lastProgressAt: sql<number | null>`MAX(${progress.lastAccessedAt})`,
          })
          .from(progress)
          .groupBy(progress.userId),
        db
          .select({
            userId: sessions.userId,
            lastSessionAt: sql<number | null>`MAX(${sessions.updatedAt})`,
          })
          .from(sessions)
          .groupBy(sessions.userId),
      ]);

    const submissionByUser = new Map(
      submissionStats.map((row) => [row.userId, row]),
    );
    const progressByUser = new Map(
      progressStats.map((row) => [row.userId, row]),
    );
    const sessionByUser = new Map(
      sessionStats.map((row) => [row.userId, row]),
    );

    const enrichedUsers = usersList.map((user) => {
      const subStat = submissionByUser.get(user.id);
      const progStat = progressByUser.get(user.id);
      const sessStat = sessionByUser.get(user.id);
      const lastActiveAt = getLatestDate(
        toDateOrNull(progStat?.lastProgressAt),
        toDateOrNull(subStat?.lastSubmissionAt),
        toDateOrNull(sessStat?.lastSessionAt),
      );

      return {
        ...user,
        submissionCount: Number(subStat?.submissionCount ?? 0),
        passedSubmissionCount: Number(subStat?.passedSubmissionCount ?? 0),
        failedSubmissionCount: Number(subStat?.failedSubmissionCount ?? 0),
        tutorialStartedCount: Number(progStat?.tutorialStartedCount ?? 0),
        tutorialCompletedCount: Number(progStat?.tutorialCompletedCount ?? 0),
        challengeAttemptedCount: Number(progStat?.challengeAttemptedCount ?? 0),
        challengeCompletedCount: Number(progStat?.challengeCompletedCount ?? 0),
        lastActiveAt,
      };
    });

    return { success: true, data: enrichedUsers };
  } catch {
    console.error('Failed to fetch users:');
    return { success: false, error: 'Internal Server Error' };
  }
};

export const getAdminUsers = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(getAdminUsersHandler);

export const deleteUser = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) =>
    z.object({ userId: z.string() }).parse(data),
  )
  .handler(async ({ data: { userId } }) => {
    try {
      await db.delete(users).where(eq(users.id, userId));
      return { success: true, message: 'User deleted successfully' };
    } catch {
      console.error('Failed to delete user:');
      return { success: false, error: 'Internal Server Error' };
    }
  });

const UpdateUserStatusSchema = z.object({
  id: z.string(),
  showOnLeaderboard: z.boolean(),
});

export const updateUserStatus = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpdateUserStatusSchema.parse(data))
  .handler(async ({ data: input }) => {
    try {
      await db
        .update(users)
        .set({
          showOnLeaderboard: input.showOnLeaderboard,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.id));

      return { success: true, message: 'User updated' };
    } catch {
      console.error('Failed to update user:');
      return { success: false, error: 'Internal Server Error' };
    }
  });

export const getAdminUserDetailHandler = async ({
  data: input,
}: {
  data: { userId: string };
}) => {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, input.userId),
      with: {
        submissions: {
          orderBy: desc(submissions.createdAt),
          limit: 25,
          with: {
            challenge: {
              columns: {
                title: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    if (!user) return { success: false, error: 'User not found' };

    const [progressRows, sessionRows] = await Promise.all([
      db
        .select({
          id: progress.id,
          tutorialId: progress.tutorialId,
          challengeId: progress.challengeId,
          isCompleted: progress.isCompleted,
          lastAccessedAt: progress.lastAccessedAt,
          completedAt: progress.completedAt,
          tutorialSlug: tutorials.slug,
          tutorialTitle: tutorials.title,
          challengeSlug: challenges.slug,
          challengeTitle: challenges.title,
        })
        .from(progress)
        .leftJoin(tutorials, eq(progress.tutorialId, tutorials.id))
        .leftJoin(challenges, eq(progress.challengeId, challenges.id))
        .where(eq(progress.userId, input.userId))
        .orderBy(desc(progress.lastAccessedAt)),
      db
        .select({
          lastSessionAt: sql<number | null>`MAX(${sessions.updatedAt})`,
        })
        .from(sessions)
        .where(eq(sessions.userId, input.userId)),
    ]);

    const tutorialRows = progressRows.filter((row) => row.tutorialId !== null);
    const challengeRows = progressRows.filter((row) => row.challengeId !== null);

    const startedTutorialCount = tutorialRows.length;
    const completedTutorialCount = tutorialRows.filter(
      (row) => row.isCompleted,
    ).length;
    const attemptedChallengeCount = challengeRows.length;
    const completedChallengeCount = challengeRows.filter(
      (row) => row.isCompleted,
    ).length;

    const latestProgressAt = getLatestDate(
      ...progressRows.map((row) => toDateOrNull(row.lastAccessedAt)),
    );
    const latestSubmissionAt = getLatestDate(
      ...user.submissions.map((sub) => toDateOrNull(sub.createdAt)),
    );
    const latestSessionAt = toDateOrNull(sessionRows[0]?.lastSessionAt);
    const lastActiveAt = getLatestDate(
      latestProgressAt,
      latestSubmissionAt,
      latestSessionAt,
    );

    const tutorialProgress = tutorialRows.slice(0, 20).map((row) => ({
      id: row.id,
      slug: row.tutorialSlug ?? row.tutorialId ?? row.id,
      title: row.tutorialTitle,
      isCompleted: row.isCompleted,
      lastAccessedAt: toDateOrNull(row.lastAccessedAt),
      completedAt: toDateOrNull(row.completedAt),
    }));

    return {
      success: true,
      data: {
        ...user,
        progressCount: attemptedChallengeCount,
        completedChallengeCount,
        attemptedChallengeCount,
        startedTutorialCount,
        completedTutorialCount,
        tutorialProgress,
        lastActiveAt,
      },
    };
  } catch {
    console.error('Failed to fetch user detail:');
    return { success: false, error: 'Internal Server Error' };
  }
};

export const getAdminUserDetail = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) =>
    z.object({ userId: z.string() }).parse(data),
  )
  .handler(getAdminUserDetailHandler);
