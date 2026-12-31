import { beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import { and, eq } from 'drizzle-orm';
import {
  challenges,
  db,
  progress,
  sessions,
  submissions,
  testCases,
  tutorials,
  users,
} from '../../db';
import {
  completeTutorialHandler,
  recordTutorialAccessHandler,
} from '../../server/tutorials.fn';
import {
  challengeSubmissionHandler,
  recordChallengeAttemptHandler,
} from '../../server/submissions.fn';
import {
  getAdminUserDetailHandler,
  getAdminUsersHandler,
} from '../../server/admin/users.fn';
import { TUTORIAL_COMPLETION_XP } from '../../lib/gamification';
import { setupTestDb, truncateTables } from './setup';

const testUserId = '00000000-0000-0000-0000-000000000011';
const challengeId = '00000000-0000-0000-0000-000000000111';
const testCaseId = '00000000-0000-0000-0000-000000000211';

void mock.module('../../server/content.server', () => ({
  getRawChallengeContent: (slug: string) =>
    slug === 'attempt-test-challenge'
      ? {
          slug,
          title: { en: 'Attempt Test Challenge', id: 'Tantangan Coba' },
          type: 'JAVASCRIPT',
          difficulty: 'EASY',
          xpReward: 100,
          order: 1,
          category: 'javascript',
          description: 'Description',
          instructions: 'Instructions',
          starterCode: '',
          htmlContent: '',
          testCases: [],
          solution: '',
        }
      : null,
}));

void mock.module('@/lib/logger', () => ({
  logger: {
    info: () => {},
    error: () => {},
    warn: () => {},
  },
}));

describe('Tutorial reading progress, failed attempts, and admin activity', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await truncateTables();
    await db.insert(users).values({
      id: testUserId,
      name: 'Active Learner',
      email: 'learner@example.com',
      emailVerified: true,
      xp: 0,
      level: 1,
    });
    await db.insert(challenges).values({
      id: challengeId,
      title: { en: 'Attempt Test Challenge', id: 'Tantangan Coba' },
      slug: 'attempt-test-challenge',
      type: 'JAVASCRIPT',
      xpReward: 100,
      difficulty: 'EASY',
      order: 1,
      isPublished: true,
      completionCount: 0,
    });
    await db.insert(testCases).values({
      id: testCaseId,
      challengeId,
      description: 'Passes',
      expectedOutput: true,
      input: null,
      order: 1,
      isHidden: false,
    });
  });

  test('recordTutorialAccess records reading progress without touching viewCount or XP', async () => {
    const unauth = await recordTutorialAccessHandler({
      data: { slug: 'dom-tree-hierarchy' },
      context: undefined,
    });
    expect(unauth.success).toBe(false);

    const first = await recordTutorialAccessHandler({
      data: { slug: 'dom-tree-hierarchy' },
      context: { user: { id: testUserId } },
    });
    expect(first.success).toBe(true);

    const tutorialRow = await db.query.tutorials.findFirst({
      where: eq(tutorials.slug, 'dom-tree-hierarchy'),
    });
    expect(tutorialRow).toBeDefined();
    expect(tutorialRow?.viewCount).toBe(0);

    const progressAfterFirst = await db.query.progress.findFirst({
      where: and(
        eq(progress.userId, testUserId),
        eq(progress.tutorialId, tutorialRow!.id),
      ),
    });
    expect(progressAfterFirst?.isCompleted).toBe(false);
    expect(progressAfterFirst?.completedAt).toBeNull();
    const firstAccessMs = progressAfterFirst!.lastAccessedAt.getTime();

    const userBefore = await db.query.users.findFirst({
      where: eq(users.id, testUserId),
    });
    expect(userBefore?.xp).toBe(0);

    await new Promise((resolve) => setTimeout(resolve, 10));
    const second = await recordTutorialAccessHandler({
      data: { slug: 'dom-tree-hierarchy' },
      context: { user: { id: testUserId } },
    });
    expect(second.success).toBe(true);

    const progressAfterSecond = await db.query.progress.findFirst({
      where: and(
        eq(progress.userId, testUserId),
        eq(progress.tutorialId, tutorialRow!.id),
      ),
    });
    expect(progressAfterSecond?.isCompleted).toBe(false);
    expect(progressAfterSecond!.lastAccessedAt.getTime()).toBeGreaterThanOrEqual(
      firstAccessMs,
    );

    const completed = await completeTutorialHandler({
      data: { slug: 'dom-tree-hierarchy', locale: 'en' },
      context: { user: { id: testUserId } },
    });
    expect(completed.success).toBe(true);
    expect(completed.data?.xpAwarded).toBe(TUTORIAL_COMPLETION_XP);

    const tutorialAfterComplete = await db.query.tutorials.findFirst({
      where: eq(tutorials.id, tutorialRow!.id),
    });
    expect(tutorialAfterComplete?.viewCount).toBe(1);
  });

  test('recordChallengeAttempt persists failed runs, skips completed challenges, and reports accurately in admin', async () => {
    const unauth = await recordChallengeAttemptHandler({
      data: {
        challengeSlug: 'attempt-test-challenge',
        code: 'return false;',
        testResults: [{ passed: false, error: 'Mismatch' }],
      },
      context: undefined,
    });
    expect(unauth.success).toBe(false);

    const failedAttempt = await recordChallengeAttemptHandler({
      data: {
        challengeSlug: 'attempt-test-challenge',
        code: 'return false;',
        testResults: [{ passed: false, error: 'Expected true' }],
        executionTime: 18,
      },
      context: { user: { id: testUserId } },
    });
    expect(failedAttempt).toEqual({
      success: true,
      data: { skipped: false },
    });

    const progRow = await db.query.progress.findFirst({
      where: and(
        eq(progress.userId, testUserId),
        eq(progress.challengeId, challengeId),
      ),
    });
    expect(progRow?.isCompleted).toBe(false);
    expect(progRow?.attempts).toBe(1);

    const failedSubs = await db
      .select()
      .from(submissions)
      .where(eq(submissions.userId, testUserId));
    expect(failedSubs).toHaveLength(1);
    expect(failedSubs[0]?.isPassed).toBe(false);
    expect(failedSubs[0]?.xpEarned).toBe(0);
    expect(failedSubs[0]?.errorMessage).toBe('Expected true');

    // Also record one tutorial read (incomplete) and a session row later in time
    await recordTutorialAccessHandler({
      data: { slug: 'dom-tree-hierarchy' },
      context: { user: { id: testUserId } },
    });
    const sessionTimestamp = new Date(Date.now() + 60_000);
    await db.insert(sessions).values({
      id: '00000000-0000-0000-0000-000000000901',
      userId: testUserId,
      token: 'tok-admin-activity-test',
      expiresAt: new Date(Date.now() + 3_600_000),
      updatedAt: sessionTimestamp,
    });

    // Complete the challenge so subsequent attempts are skipped
    const passResult = await challengeSubmissionHandler({
      data: {
        challengeSlug: 'attempt-test-challenge',
        code: 'return true;',
        isPractice: false,
        testResults: [{ testCaseId, passed: true, output: true }],
        executionTime: 12,
        locale: 'en',
      },
      context: { user: { id: testUserId } },
    });
    expect(passResult.success).toBe(true);

    const skippedAttempt = await recordChallengeAttemptHandler({
      data: {
        challengeSlug: 'attempt-test-challenge',
        code: 'return false;',
        testResults: [{ passed: false, error: 'Should skip' }],
      },
      context: { user: { id: testUserId } },
    });
    expect(skippedAttempt).toEqual({
      success: true,
      data: { skipped: true },
    });

    // Verify admin list and detail separate tutorial vs challenge activity
    const adminList = await getAdminUsersHandler();
    expect(adminList.success).toBe(true);
    const adminRow = adminList.data?.find((u) => u.id === testUserId);
    expect(adminRow?.emailVerified).toBe(true);
    expect(adminRow?.tutorialStartedCount).toBe(1);
    expect(adminRow?.tutorialCompletedCount).toBe(0);
    expect(adminRow?.challengeAttemptedCount).toBe(1);
    expect(adminRow?.challengeCompletedCount).toBe(1);
    expect(adminRow?.submissionCount).toBe(2);
    expect(adminRow?.passedSubmissionCount).toBe(1);
    expect(adminRow?.failedSubmissionCount).toBe(1);
    expect(adminRow?.lastActiveAt?.getTime()).toBe(sessionTimestamp.getTime());

    const detail = await getAdminUserDetailHandler({
      data: { userId: testUserId },
    });
    expect(detail.success).toBe(true);
    expect(detail.data?.startedTutorialCount).toBe(1);
    expect(detail.data?.completedTutorialCount).toBe(0);
    expect(detail.data?.attemptedChallengeCount).toBe(1);
    expect(detail.data?.completedChallengeCount).toBe(1);
    expect(detail.data?.tutorialProgress).toHaveLength(1);
    expect(detail.data?.tutorialProgress[0]?.slug).toBe('dom-tree-hierarchy');
    expect(detail.data?.tutorialProgress[0]?.isCompleted).toBe(false);
    expect(detail.data?.lastActiveAt?.getTime()).toBe(
      sessionTimestamp.getTime(),
    );
  });
});
