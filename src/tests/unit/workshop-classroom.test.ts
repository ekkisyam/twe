import { describe, expect, it } from 'bun:test';
import {
  buildCheckpointUrl,
  CreateCohortSchema,
  extractGithubRepoRoot,
  hasConsecutiveAbsences,
  OptionalHttpsUrlSchema,
  parseVideoEmbed,
  SafeHttpsUrlSchema,
  suggestSandboxId,
  UpsertResourceSchema,
  UpsertWorkshopSubmissionSchema,
} from '@/lib/workshop-classroom';

describe('workshop-classroom pure contracts and helpers', () => {
  describe('parseVideoEmbed', () => {
    it('parses YouTube watch, short, live, and embed URLs into youtube-nocookie embeds', () => {
      expect(
        parseVideoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
      ).toEqual({
        provider: 'youtube',
        embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
        originalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      });
      expect(parseVideoEmbed('https://youtu.be/dQw4w9WgXcQ?t=12')?.embedUrl).toBe(
        'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      );
      expect(
        parseVideoEmbed('https://www.youtube.com/live/AbCdEf12345')?.embedUrl,
      ).toBe('https://www.youtube-nocookie.com/embed/AbCdEf12345');
      expect(
        parseVideoEmbed('https://www.youtube.com/embed/AbCdEf12345')?.embedUrl,
      ).toBe('https://www.youtube-nocookie.com/embed/AbCdEf12345');
    });

    it('parses Google Drive, Loom, and Vimeo HTTPS URLs', () => {
      expect(
        parseVideoEmbed(
          'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing',
        ),
      ).toEqual({
        provider: 'gdrive',
        embedUrl:
          'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/preview',
        originalUrl:
          'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing',
      });
      expect(
        parseVideoEmbed(
          'https://www.loom.com/share/1234567890abcdef1234567890abcdef',
        )?.embedUrl,
      ).toBe('https://www.loom.com/embed/1234567890abcdef1234567890abcdef');
      expect(parseVideoEmbed('https://vimeo.com/123456789')?.embedUrl).toBe(
        'https://player.vimeo.com/video/123456789',
      );
    });

    it('returns null for generic HTTPS links or unsafe/non-HTTPS URLs', () => {
      expect(parseVideoEmbed('https://example.com/slides.pdf')).toBeNull();
      expect(
        parseVideoEmbed('http://www.youtube.com/watch?v=dQw4w9WgXcQ'),
      ).toBeNull();
      expect(parseVideoEmbed('javascript:alert(1)')).toBeNull();
      expect(parseVideoEmbed('not-a-url')).toBeNull();
    });
  });

  describe('URL and payload Zod schemas', () => {
    it('enforces HTTPS URLs and normalizes optional empty strings to null', () => {
      expect(SafeHttpsUrlSchema.safeParse('https://github.com/a/b').success).toBe(
        true,
      );
      expect(SafeHttpsUrlSchema.safeParse('http://github.com/a/b').success).toBe(
        false,
      );
      expect(SafeHttpsUrlSchema.safeParse('javascript:alert(1)').success).toBe(
        false,
      );

      expect(OptionalHttpsUrlSchema.parse('')).toBeNull();
      expect(OptionalHttpsUrlSchema.parse('   ')).toBeNull();
      expect(OptionalHttpsUrlSchema.parse(null)).toBeNull();
      expect(OptionalHttpsUrlSchema.parse('https://zoom.us/j/123')).toBe(
        'https://zoom.us/j/123',
      );
    });

    it('validates cohort, resource, and submission schemas', () => {
      expect(
        CreateCohortSchema.safeParse({
          slug: 'ngulik-playwright-batch-2',
          title: 'Ngulik Playwright Batch 2',
          capacity: 12,
        }).success,
      ).toBe(true);

      expect(
        CreateCohortSchema.safeParse({
          slug: 'Bad Slug!',
          title: 'Invalid',
        }).success,
      ).toBe(false);

      expect(
        UpsertResourceSchema.safeParse({
          cohortId: 'cohort-1',
          sessionId: null,
          kind: 'PRE_CLASS_VIDEO',
          title: 'Setup Git & Node 22',
          url: 'https://youtu.be/dQw4w9WgXcQ',
        }).success,
      ).toBe(true);

      expect(
        UpsertWorkshopSubmissionSchema.safeParse({
          cohortSlug: 'ngulik-playwright-batch-1',
          sessionSlug: 'sesi-1',
          submissionUrl: 'https://github.com/budi/ngulik-playwright/pull/1',
          checklistLocalGreen: true,
          checklistNoBadWaits: true,
          checklistNoSecrets: true,
        }).success,
      ).toBe(true);
    });
  });

  describe('domain helpers', () => {
    it('suggests clean sandbox IDs from cohort slug and name/email', () => {
      expect(
        suggestSandboxId('ngulik-playwright-batch-1', 'Budi Santoso'),
      ).toBe('batch1-budi');
      expect(
        suggestSandboxId('ngulik-playwright-batch-2', 'siti.rahma@example.com'),
      ).toBe('batch2-sitirahma');
      expect(suggestSandboxId('ngulik-maestro', 'Andi!')).toBe(
        'ngulik-maest-andi',
      );
    });

    it('builds checkpoint branch URLs and extracts GitHub repo roots', () => {
      expect(
        buildCheckpointUrl(
          'https://github.com/ekkisyam/pw-ref/',
          'checkpoint/sesi-2',
        ),
      ).toBe('https://github.com/ekkisyam/pw-ref/tree/checkpoint/sesi-2');
      expect(buildCheckpointUrl(null, 'checkpoint/sesi-2')).toBeNull();
      expect(
        extractGithubRepoRoot(
          'https://github.com/budi/ngulik-playwright-budi/pull/4',
        ),
      ).toBe('https://github.com/budi/ngulik-playwright-budi');
      expect(extractGithubRepoRoot('https://gitlab.com/a/b')).toBeNull();
    });

    it('detects 2 or more consecutive absences', () => {
      expect(hasConsecutiveAbsences(['PRESENT', 'ABSENT', 'PRESENT'])).toBe(
        false,
      );
      expect(hasConsecutiveAbsences(['PRESENT', 'ABSENT', 'EXCUSED', 'ABSENT'])).toBe(
        false,
      );
      expect(hasConsecutiveAbsences(['PRESENT', 'ABSENT', 'ABSENT'])).toBe(true);
      expect(hasConsecutiveAbsences(['ABSENT', null, 'ABSENT'])).toBe(true);
    });
  });
});
