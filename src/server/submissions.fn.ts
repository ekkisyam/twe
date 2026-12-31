import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { authMiddleware } from './auth.mw';
import { db } from '@/db';
import { submissions, challenges, progress, testCases } from '@/db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import { logger } from '@/lib/logger';
import { getRawChallengeContent } from './content.server';
import type { JsonValue, TestCaseDefinition } from '@/lib/content.types';
import { getRuntimeEnv } from '#platform';
import { ensureEntityInDb } from './ensure-entity-in-db';
import { runProgressRewardTransaction } from './progress-rewards';

// ----------------------------------------------------------------------------
// HELPERS
// ----------------------------------------------------------------------------

const getErrorMessage = (key: string, locale: string) => {
  const errorMap: Record<string, Record<string, string>> = {
    en: {
      unauthorized: 'You must be signed in to perform this action',
      challengeNotFound: 'Challenge not found',
      slugRequired: 'Challenge slug is required',
      codeRequired: 'Code is required',
    },
    id: {
      unauthorized: 'Anda harus masuk untuk melakukan tindakan ini',
      challengeNotFound: 'Tantangan tidak ditemukan',
      slugRequired: 'Slug tantangan wajib diisi',
      codeRequired: 'Kode wajib diisi',
    },
  };
  return errorMap[locale]?.[key] || errorMap['en']?.[key] || key;
};

// ----------------------------------------------------------------------------
// CREATE SUBMISSION
// ----------------------------------------------------------------------------

export const JsonValueSchema: z.ZodType<JsonValue> = z.json();

export const CreateSubmissionSchema = z.object({
  challengeSlug: z.string().min(1, 'Challenge slug is required'),
  code: z.string().min(1, 'Code is required'),
  isPractice: z.boolean().optional().default(false),
  revealedSolution: z.boolean().optional(),
  testResults: z.array(
    z.object({
      testCaseId: z.string().uuid().optional(),
      passed: z.boolean(),
      output: JsonValueSchema.optional(),
      error: z.string().optional(),
    }),
  ),
  executionTime: z.number().optional(),
  locale: z.string().default('en'),
});

async function ensurePublishedChallengeInDb(challengeSlug: string) {
  const challengeContent = await getRawChallengeContent(challengeSlug);
  if (!challengeContent) return null;

  const existingChallenge = await db.query.challenges.findFirst({
    where: eq(challenges.slug, challengeSlug),
  });
  if (existingChallenge && !existingChallenge.isPublished) {
    return null;
  }

  return (
    existingChallenge ??
    (await ensureEntityInDb({
      slug: challengeSlug,
      findExisting: (slug) =>
        db.query.challenges.findFirst({
          where: eq(challenges.slug, slug),
        }),
      fetchContent: (slug) => getRawChallengeContent(slug),
      insert: async (fsChallenge) => {
        const [newChallenge] = await db
          .insert(challenges)
          .values({
            slug: fsChallenge.slug,
            title: fsChallenge.title,
            type: fsChallenge.type,
            difficulty: fsChallenge.difficulty,
            xpReward: fsChallenge.xpReward,
            order: fsChallenge.order,
            category: fsChallenge.category,
            tags: fsChallenge.tags,
            isPublished: true,
          })
          .returning();
        if (!newChallenge) {
          throw new Error(`Failed to create challenge ${fsChallenge.slug}`);
        }

        if (fsChallenge.testCases && fsChallenge.testCases.length > 0) {
          await db.insert(testCases).values(
            fsChallenge.testCases.map(
              (tc: TestCaseDefinition, index: number) => ({
                challengeId: newChallenge.id,
                description: tc.description,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                isHidden: tc.isHidden || false,
                order: index,
              }),
            ),
          );
        }

        return newChallenge;
      },
      logger,
    }))
  );
}

// ----------------------------------------------------------------------------
// RECORD FAILED CHALLENGE ATTEMPT (AUTHENTICATED)
// ----------------------------------------------------------------------------

export const RecordChallengeAttemptSchema = z.object({
  challengeSlug: z.string().min(1),
  code: z.string().min(1).max(50_000),
  testResults: z.array(
    z.object({
      passed: z.boolean(),
      error: z.string().max(2_000).optional(),
    }),
  ),
  executionTime: z.number().int().nonnegative().optional(),
});

export const recordChallengeAttemptHandler = async ({
  data: input,
  context,
}: {
  data: z.infer<typeof RecordChallengeAttemptSchema>;
  context?: { user?: { id?: string } } | undefined;
}) => {
  try {
    const userId = context?.user?.id;
    if (!userId) {
      return { success: false, error: 'Unauthorized' };
    }

    const challenge = await ensurePublishedChallengeInDb(input.challengeSlug);
    if (!challenge) {
      return { success: false, error: 'Challenge not found' };
    }

    const existingProgress = await db.query.progress.findFirst({
      where: and(
        eq(progress.userId, userId),
        eq(progress.challengeId, challenge.id),
      ),
      columns: { isCompleted: true },
    });

    if (existingProgress?.isCompleted) {
      return { success: true, data: { skipped: true } };
    }

    const testsTotal = Math.max(input.testResults.length, 1);
    const testsPassed = input.testResults.filter((r) => r.passed).length;
    const errorMessage =
      input.testResults.find((r) => !r.passed && r.error)?.error ?? null;
    const now = Date.now();
    const binding = getRuntimeEnv().DB;

    await binding.batch([
      binding
        .prepare(
          'INSERT INTO progress (id, user_id, challenge_id, is_completed, attempts, used_hint, created_at, updated_at, last_accessed_at) VALUES (?, ?, ?, 0, 0, 0, ?, ?, ?) ON CONFLICT DO NOTHING',
        )
        .bind(crypto.randomUUID(), userId, challenge.id, now, now, now),
      binding
        .prepare(
          'UPDATE progress SET attempts = COALESCE(attempts, 0) + 1, last_accessed_at = ?, updated_at = ? WHERE user_id = ? AND challenge_id = ?',
        )
        .bind(now, now, userId, challenge.id),
      binding
        .prepare(
          'INSERT INTO submissions (id, user_id, challenge_id, code, is_passed, xp_earned, execution_time, tests_passed, tests_total, error_message, created_at) VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?)',
        )
        .bind(
          crypto.randomUUID(),
          userId,
          challenge.id,
          input.code,
          input.executionTime ?? null,
          testsPassed,
          testsTotal,
          errorMessage,
          now,
        ),
    ]);

    return { success: true, data: { skipped: false } };
  } catch {
    console.error('Error recording challenge attempt:');
    return { success: false, error: 'Failed to record challenge attempt' };
  }
};

export const recordChallengeAttempt = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) => RecordChallengeAttemptSchema.parse(data))
  .handler(recordChallengeAttemptHandler);

export const challengeSubmissionHandler = async ({
  data: input,
  context,
}: {
  data: z.infer<typeof CreateSubmissionSchema>;
  context?: { user?: { id?: string } } | undefined;
}) => {
  const { locale = 'en' } = input;
  try {
    const userId = context?.user?.id;
    if (!userId) {
      return {
        success: false,
        error: getErrorMessage('unauthorized', locale),
      };
    }
    const {
      challengeSlug,
      code,
      testResults,
      executionTime,
      isPractice,
      revealedSolution,
    } = input;

    // Practice mode: skip all DB writes and return lightweight response
    if (isPractice) {
      const testsTotal = testResults.length;
      const testsPassed = testResults.filter((r) => r.passed).length;
      const isPassed = testsPassed === testsTotal && testsTotal > 0;

      return {
        success: true,
        data: {
          submission: {
            id: 'practice',
            isPassed,
            testsPassed,
            testsTotal,
            xpEarned: 0,
            executionTime,
          },
          isFirstCompletion: false,
          isPracticeMode: true,
          levelUp: null,
          newAchievements: [],
        },
      };
    }

    // A rewardable challenge must resolve through the server catalog. The
    // request supplies only the stable slug; XP and test-case facts come from
    // the server/database records below.
    const challenge = await ensurePublishedChallengeInDb(challengeSlug);

    if (!challenge) {
      return {
        success: false,
        error: getErrorMessage('challengeNotFound', locale),
      };
    }

    // Get total test cases
    const allTestCases = await db
      .select({ id: testCases.id })
      .from(testCases)
      .where(eq(testCases.challengeId, challenge.id));

    let testsTotal = allTestCases.length;

    // If no test cases in DB, we fallback to submitted results count ONLY for Playwright/E2E challenges
    // which use assertion-based validation rather than input/output pairs.
    const isE2OrPlaywright =
      challenge.type === 'PLAYWRIGHT' || challenge.category?.includes('e2e');

    if (testsTotal === 0 && testResults.length > 0 && isE2OrPlaywright) {
      testsTotal = testResults.length;
    }

    const testsPassed = testResults.filter((r) => r.passed).length;
    const isPassed = testsPassed === testsTotal && testsTotal > 0;

    const completion = await runProgressRewardTransaction({
      userId,
      target: {
        kind: 'challenge',
        challengeId: challenge.id,
        xpReward: revealedSolution ? 0 : challenge.xpReward,
      },
      shouldComplete: isPassed,
      locale,
      submission: {
        code,
        isPassed,
        executionTime,
        testsPassed,
        testsTotal,
        errorMessage: testResults.find((result) => result.error)?.error,
      },
    });

    return {
      success: true,
      data: {
        submission: completion.persisted.submission,
        isFirstCompletion: completion.isFirstCompletion,
        isPracticeMode: false,
        levelUp: completion.levelUp,
        newAchievements: completion.persisted.newAchievements,
      },
    };
  } catch (error) {
    console.error('Error submitting solution:');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

export const createSubmission = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) => CreateSubmissionSchema.parse(data))
  .handler(challengeSubmissionHandler);

// ----------------------------------------------------------------------------
// GET SUBMISSIONS (LIST)
// ----------------------------------------------------------------------------

const GetSubmissionsSchema = z.object({
  challengeId: z.string().optional(),
  page: z.number().default(1),
  limit: z.number().max(50).default(10),
  locale: z.string().default('en'),
});

export const getSubmissions = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) => GetSubmissionsSchema.parse(data))
  .handler(async ({ data: input, context }) => {
    try {
      const userId = context.user.id;
      const { challengeId, page, limit, locale } = input;

      // Build conditions
      const conditions = [eq(submissions.userId, userId)];

      if (challengeId) {
        conditions.push(eq(submissions.challengeId, challengeId));
      }

      // Get total count
      const [countResult] = await db
        .select({ count: sql<number>`count(*)` })
        .from(submissions)
        .where(and(...conditions));

      const total = countResult?.count || 0;

      // Get submissions
      const offset = (page - 1) * limit;

      const userSubmissions = await db
        .select({
          id: submissions.id,
          challengeId: submissions.challengeId,
          challengeTitle: sql<string>`COALESCE(${challenges.title}->>${locale}, ${challenges.title}->>'en', '')`,
          challengeSlug: challenges.slug,
          isPassed: submissions.isPassed,
          xpEarned: submissions.xpEarned,
          testsPassed: submissions.testsPassed,
          testsTotal: submissions.testsTotal,
          executionTime: submissions.executionTime,
          createdAt: submissions.createdAt,
        })
        .from(submissions)
        .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
        .where(and(...conditions))
        .orderBy(desc(submissions.createdAt))
        .limit(limit)
        .offset(offset);

      return {
        success: true,
        data: userSubmissions,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('Error fetching submissions:');
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });
