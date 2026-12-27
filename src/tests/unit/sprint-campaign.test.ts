import { beforeEach, describe, expect, it } from 'bun:test';
import {
  executePlaywrightCode,
  runVerificationGate,
  validateChallengeExecution,
} from '@/core/executor';
import { getChallengeCatalogDetail } from '@/server/content-catalog.server';
import {
  clearGuestSprintProgress,
  getGuestCompletedSprintSlugs,
  isSprintTicketCompleted,
  markGuestSprintTicketCompleted,
} from '@/lib/sprint-progress';

const SPRINT_1_SLUGS = [
  'sprint1-tme-101-cart-triage',
  'sprint1-tme-102-promo-regression',
  'sprint1-tme-103-resilient-login',
  'sprint1-tme-104-order-network',
  'sprint1-tme-105-checkout-e2e',
] as const;

async function runTicket(slug: string, code: string) {
  const challenge = await getChallengeCatalogDetail(slug, 'en');
  if (!challenge) {
    throw new Error(`Missing sprint challenge: ${slug}`);
  }
  const baseHtml = challenge.files
    ? challenge.files['/index.html'] || '<div></div>'
    : challenge.htmlContent || '<div></div>';

  if (challenge.verificationGate) {
    const output = await runVerificationGate({
      code,
      gate: challenge.verificationGate,
      baseHtml,
      ...(challenge.files ? { baseFiles: challenge.files } : {}),
      executeOptions: {
        timeout: 5000,
        actionTimeout: 1000,
        assertionTimeout: 1000,
        strictMode: true,
        isTypeScript: false,
        ...(challenge.validation ? { validation: challenge.validation } : {}),
      },
    });
    return {
      passed: output.summary.passed,
      detail: JSON.stringify(output.summary.stages),
      gateSummary: output.summary,
      result: output.primaryResult,
    };
  }

  const result = await executePlaywrightCode(code, baseHtml, {
    timeout: 5000,
    actionTimeout: 1000,
    assertionTimeout: 1000,
    strictMode: true,
    isTypeScript: false,
    ...(challenge.files ? { files: challenge.files } : {}),
    ...(challenge.validation ? { validation: challenge.validation } : {}),
  });
  const grading = validateChallengeExecution(result, challenge.validation);
  const assertionCount = result.assertionCount ?? 0;
  const passed =
    result.status === 'PASSED' && grading.passed && assertionCount > 0;
  return {
    passed,
    detail: JSON.stringify({
      status: result.status,
      error: result.error,
      output: result.output,
      assertionCount,
      failure: grading.failure,
    }),
    result,
  };
}

describe('Sprint 1 campaign catalog and execution', () => {
  beforeEach(() => {
    clearGuestSprintProgress();
  });

  it('publishes all 5 Sprint 1 tickets with QA ownership, artifacts, and EN/ID parity', async () => {
    for (const [index, slug] of SPRINT_1_SLUGS.entries()) {
      const [en, id] = await Promise.all([
        getChallengeCatalogDetail(slug, 'en'),
        getChallengeCatalogDetail(slug, 'id'),
      ]);

      expect(en).not.toBeNull();
      expect(id).not.toBeNull();
      expect(en?.category).toBe('e2e-sprint');
      expect(en?.sprint?.sprintId).toBe('tokomeerkat-sprint-1');
      expect(en?.sprint?.ticketOrder).toBe(index + 1);
      expect(en?.sprint?.reproSteps.length).toBeGreaterThanOrEqual(2);
      expect(en?.sprint?.acceptanceCriteria.length).toBeGreaterThanOrEqual(3);
      expect(id?.sprint?.ticketKey).toBe(en?.sprint?.ticketKey);
      expect(id?.sprint?.reproSteps.length).toBe(en?.sprint?.reproSteps.length);
      expect(id?.title).not.toBe(en?.title);

      // Authentic QA/CI ownership only (no PM or BE engineers filing CI/QA tickets)
      const role = en?.sprint?.reporter.role ?? '';
      expect(role).not.toContain('Product Manager');
      expect(role).not.toContain('Backend Engineer');

      // Every ticket ships at least one engineering artifact (.diff or .log)
      const fileKeys = Object.keys(en?.files ?? {});
      expect(
        fileKeys.some((key) => key.endsWith('.diff') || key.endsWith('.log')),
      ).toBe(true);

      if (
        slug === 'sprint1-tme-102-promo-regression' ||
        slug === 'sprint1-tme-103-resilient-login'
      ) {
        expect(en?.verificationGate).toBeDefined();
        expect(en?.verificationGate?.stages).toHaveLength(2);
      }
    }
  });

  it('passes reference solutions, rejects starter code, detects false positive on TME-102, and captures network logs on TME-104', async () => {
    for (const slug of SPRINT_1_SLUGS) {
      const challenge = await getChallengeCatalogDetail(slug, 'en');
      if (!challenge) {
        throw new Error(`Missing sprint challenge: ${slug}`);
      }

      const solutionOutcome = await runTicket(slug, challenge.solution);
      expect(
        solutionOutcome.passed,
        `${slug} solution should pass: ${solutionOutcome.detail}`,
      ).toBe(true);

      if (slug === 'sprint1-tme-104-order-network') {
        const logs = solutionOutcome.result.networkLogs ?? [];
        expect(logs.length).toBe(2);
        expect(logs[0]?.status).toBe(503);
        expect(logs[0]?.mocked).toBe(true);
        expect(logs[0]?.url).toBe('/api/orders/TME-8821');
        expect(logs[1]?.status).toBe(200);
        expect(logs[1]?.mocked).toBe(true);
      }

      const starterOutcome = await runTicket(slug, challenge.starterCode ?? '');
      expect(
        starterOutcome.passed,
        `${slug} starterCode should fail: ${starterOutcome.detail}`,
      ).toBe(false);

      if (slug === 'sprint1-tme-102-promo-regression') {
        expect(starterOutcome.gateSummary?.stages[0]?.statusBadge).toBe(
          'false_positive',
        );
      }
    }
  }, 45000);

  it('persists and clears guest sprint progress cleanly in localStorage', () => {
    expect(getGuestCompletedSprintSlugs()).toEqual([]);

    markGuestSprintTicketCompleted('sprint1-tme-101-cart-triage');
    markGuestSprintTicketCompleted('sprint1-tme-101-cart-triage');
    markGuestSprintTicketCompleted('sprint1-tme-102-promo-regression');

    const slugs = getGuestCompletedSprintSlugs();
    expect(slugs).toEqual([
      'sprint1-tme-101-cart-triage',
      'sprint1-tme-102-promo-regression',
    ]);
    expect(
      isSprintTicketCompleted('sprint1-tme-101-cart-triage', false, slugs),
    ).toBe(true);
    expect(
      isSprintTicketCompleted('sprint1-tme-103-resilient-login', true, slugs),
    ).toBe(true);
    expect(
      isSprintTicketCompleted('sprint1-tme-103-resilient-login', false, slugs),
    ).toBe(false);

    clearGuestSprintProgress();
    expect(getGuestCompletedSprintSlugs()).toEqual([]);
  });
});
