import { createServerFn } from '@tanstack/react-start';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { workshopApplications } from '@/db/schema';
import { UpdateWorkshopApplicationSchema } from '@/lib/workshop-application';
import {
  CloneCohortSchema,
  CohortSlugParamSchema,
  CreateCohortSchema,
  DeleteEnrollmentSchema,
  DeleteResourceSchema,
  DeleteSessionSchema,
  MarkAttendanceSchema,
  ReviewSubmissionSchema,
  SearchUsersSchema,
  UpdateCohortSchema,
  UpdateEnrollmentSchema,
  UpsertEnrollmentSchema,
  UpsertResourceSchema,
  UpsertSessionSchema,
} from '@/lib/workshop-classroom';
import { adminMiddleware } from '../auth.mw';
import { seedNgulikPlaywrightBatch1 } from '../workshop-seed.server';
import {
  cloneCohortRecord,
  createCohortRecord,
  deleteEnrollmentRecord,
  deleteResourceRecord,
  deleteSessionRecord,
  getAdminCohortDetailData,
  listAdminCohorts,
  markAttendanceRecord,
  reviewSubmissionRecord,
  searchRegisteredUsers,
  updateCohortRecord,
  updateEnrollmentRecord,
  upsertEnrollmentRecord,
  upsertResourceRecord,
  upsertSessionRecord,
} from './workshops-manage.server';

export const getAdminWorkshopApplications = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const list = await db
        .select()
        .from(workshopApplications)
        .orderBy(desc(workshopApplications.createdAt));

      return { success: true as const, data: list };
    } catch {
      console.error('Failed to fetch workshop applications');
      return { success: false as const, error: 'Internal Server Error' };
    }
  });

export const updateWorkshopApplication = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) =>
    UpdateWorkshopApplicationSchema.parse(data),
  )
  .handler(async ({ data: input }) => {
    try {
      await db
        .update(workshopApplications)
        .set({
          status: input.status,
          updatedAt: new Date(),
          ...(input.adminNotes !== undefined
            ? { adminNotes: input.adminNotes }
            : {}),
        })
        .where(eq(workshopApplications.id, input.id));

      return { success: true as const, message: 'Application updated' };
    } catch {
      console.error('Failed to update workshop application');
      return { success: false as const, error: 'Internal Server Error' };
    }
  });

export const getAdminWorkshopCohorts = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const data = await listAdminCohorts();
      return { success: true as const, data };
    } catch {
      return { success: false as const, error: 'Failed to load cohorts' };
    }
  });

export const getAdminCohortDetail = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => CohortSlugParamSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const detail = await getAdminCohortDetailData(data.cohortSlug);
      if (!detail) {
        return { success: false as const, error: 'Cohort tidak ditemukan.' };
      }
      return { success: true as const, data: detail };
    } catch {
      return { success: false as const, error: 'Failed to load cohort detail' };
    }
  });

export const createAdminCohort = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => CreateCohortSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await createCohortRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal membuat cohort.' };
    }
  });

export const updateAdminCohort = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpdateCohortSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await updateCohortRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal memperbarui cohort.' };
    }
  });

export const cloneAdminCohort = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => CloneCohortSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await cloneCohortRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return {
        success: true as const,
        slug: res.cohort.slug,
        copiedSessions: res.copiedSessions,
        copiedResources: res.copiedResources,
      };
    } catch {
      return { success: false as const, error: 'Gagal menduplikasi cohort.' };
    }
  });

export const seedPlaywrightBatch1Cohort = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const result = await seedNgulikPlaywrightBatch1();
      return { success: true as const, data: result };
    } catch {
      return { success: false as const, error: 'Gagal seed Batch 1.' };
    }
  });

export const syncPlaywrightBatch1Handouts = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => {
    try {
      const result = await seedNgulikPlaywrightBatch1({ syncContent: true });
      return { success: true as const, data: result };
    } catch {
      return {
        success: false as const,
        error: 'Gagal menyinkronkan handout Batch 1.',
      };
    }
  });

export const searchUsersForWorkshop = createServerFn({ method: 'GET' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => SearchUsersSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const list = await searchRegisteredUsers(data.query);
      return { success: true as const, data: list };
    } catch {
      return { success: false as const, error: 'Gagal mencari user.' };
    }
  });

export const upsertAdminEnrollment = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpsertEnrollmentSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await upsertEnrollmentRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal menyimpan peserta.' };
    }
  });

export const updateAdminEnrollment = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpdateEnrollmentSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await updateEnrollmentRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal memperbarui peserta.' };
    }
  });

export const deleteAdminEnrollment = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => DeleteEnrollmentSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      await deleteEnrollmentRecord(data.id);
      return { success: true as const };
    } catch {
      return { success: false as const, error: 'Gagal menghapus peserta.' };
    }
  });

export const upsertAdminSession = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpsertSessionSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await upsertSessionRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal menyimpan sesi.' };
    }
  });

export const deleteAdminSession = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => DeleteSessionSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      await deleteSessionRecord(data.id);
      return { success: true as const };
    } catch {
      return { success: false as const, error: 'Gagal menghapus sesi.' };
    }
  });

export const upsertAdminResource = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => UpsertResourceSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await upsertResourceRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal menyimpan resource.' };
    }
  });

export const deleteAdminResource = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => DeleteResourceSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      await deleteResourceRecord(data.id);
      return { success: true as const };
    } catch {
      return { success: false as const, error: 'Gagal menghapus resource.' };
    }
  });

export const reviewAdminSubmission = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => ReviewSubmissionSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await reviewSubmissionRecord(data);
      if (!res.ok) return { success: false as const, error: res.error };
      return { success: true as const, data: res.data };
    } catch {
      return { success: false as const, error: 'Gagal mereview PR.' };
    }
  });

export const markAdminAttendance = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .inputValidator((data: unknown) => MarkAttendanceSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await markAttendanceRecord(data);
      return { success: true as const, status: res.status };
    } catch {
      return { success: false as const, error: 'Gagal memperbarui absensi.' };
    }
  });
