import { createServerFn } from '@tanstack/react-start';
import {
  CohortSlugParamSchema,
  SessionSlugParamSchema,
  UpdateMyWorkshopRepoSchema,
  UpsertWorkshopSubmissionSchema,
} from '@/lib/workshop-classroom';
import { authMiddleware } from './auth.mw';
import { createRateLimitMiddleware } from './rate-limit.mw';
import {
  getStudentCohortDashboard,
  getStudentSessionDetail,
  listMyWorkshopCohorts,
  updateStudentRepoUrl,
  upsertStudentSubmission,
} from './workshop-classroom.server';

export const getMyWorkshopCohorts = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const cohorts = await listMyWorkshopCohorts(context.user);
      return { success: true as const, data: cohorts };
    } catch {
      return {
        success: false as const,
        error: 'Gagal memuat daftar kelas.',
      };
    }
  });

export const getWorkshopClassroomDashboard = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) => CohortSlugParamSchema.parse(data))
  .handler(async ({ context, data }) => {
    try {
      const result = await getStudentCohortDashboard(
        context.user,
        data.cohortSlug,
      );
      if (!result.ok) {
        return { success: false as const, error: result.error };
      }
      return { success: true as const, data: result.data };
    } catch {
      return {
        success: false as const,
        error: 'INTERNAL_ERROR' as const,
      };
    }
  });

export const getWorkshopSessionDetail = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator((data: unknown) => SessionSlugParamSchema.parse(data))
  .handler(async ({ context, data }) => {
    try {
      const result = await getStudentSessionDetail(
        context.user,
        data.cohortSlug,
        data.sessionSlug,
      );
      if (!result.ok) {
        return { success: false as const, error: result.error };
      }
      return { success: true as const, data: result.data };
    } catch {
      return {
        success: false as const,
        error: 'INTERNAL_ERROR' as const,
      };
    }
  });

export const submitWorkshopCheckpoint = createServerFn({ method: 'POST' })
  .middleware([
    authMiddleware,
    createRateLimitMiddleware({
      key: 'workshop-submit',
      limit: 30,
      windowMinutes: 60,
    }),
  ])
  .inputValidator((data: unknown) => UpsertWorkshopSubmissionSchema.parse(data))
  .handler(async ({ context, data }) => {
    try {
      const result = await upsertStudentSubmission(context.user, data);
      if (!result.ok) {
        return { success: false as const, error: result.error };
      }
      return {
        success: true as const,
        submissionId: result.submissionId,
        status: result.status,
      };
    } catch {
      return {
        success: false as const,
        error: 'Gagal menyimpan pengumpulan PR.',
      };
    }
  });

export const updateMyWorkshopRepo = createServerFn({ method: 'POST' })
  .middleware([
    authMiddleware,
    createRateLimitMiddleware({
      key: 'workshop-repo',
      limit: 20,
      windowMinutes: 60,
    }),
  ])
  .inputValidator((data: unknown) => UpdateMyWorkshopRepoSchema.parse(data))
  .handler(async ({ context, data }) => {
    try {
      const result = await updateStudentRepoUrl(context.user, data);
      if (!result.ok) {
        return { success: false as const, error: result.error };
      }
      return {
        success: true as const,
        githubRepoUrl: result.githubRepoUrl,
      };
    } catch {
      return {
        success: false as const,
        error: 'Gagal memperbarui URL repository.',
      };
    }
  });
