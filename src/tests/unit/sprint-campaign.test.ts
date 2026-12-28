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

const SPRINT_2_SLUGS = [
  'sprint2-kk-201-invoice-table',
  'sprint2-kk-202-member-confirm-modal',
  'sprint2-kk-203-tax-upload',
  'sprint2-kk-204-rbac-tab-regression',
  'sprint2-kk-205-team-crud-pom',
] as const;

const SPRINT_3_SLUGS = [
  'sprint3-dn-301-3ds-iframe',
  'sprint3-dn-302-transfer-api-contract',
  'sprint3-dn-303-debounced-search-flake',
  'sprint3-dn-304-session-reload-bug',
  'sprint3-dn-305-dispute-kanban-drag',
] as const;

const ALL_SPRINT_GROUPS = [
  {
    sprintId: 'tokomeerkat-sprint-1',
    slugs: SPRINT_1_SLUGS,
    requireManualTc: false,
  },
  {
    sprintId: 'kasirkilat-sprint-2',
    slugs: SPRINT_2_SLUGS,
    requireManualTc: true,
  },
  {
    sprintId: 'dompetnusa-sprint-3',
    slugs: SPRINT_3_SLUGS,
    requireManualTc: false,
  },
] as const;

const MANUAL_TC_SLUGS = [
  ...SPRINT_2_SLUGS,
  'sprint3-dn-301-3ds-iframe',
  'sprint3-dn-302-transfer-api-contract',
  'sprint3-dn-304-session-reload-bug',
  'sprint3-dn-305-dispute-kanban-drag',
] as const;

const RED_GREEN_SLUGS = [
  'sprint1-tme-102-promo-regression',
  'sprint1-tme-103-resilient-login',
  'sprint2-kk-204-rbac-tab-regression',
  'sprint3-dn-304-session-reload-bug',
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

describe('Multi-Sprint QA campaign catalog and execution (Sprints 1–3)', () => {
  beforeEach(() => {
    clearGuestSprintProgress();
    window.localStorage.clear();
  });

  it('publishes all 15 tickets across 3 sprints with QA ownership, artifacts, manual TC specs, and EN/ID parity', async () => {
    for (const group of ALL_SPRINT_GROUPS) {
      for (const [index, slug] of group.slugs.entries()) {
        const [en, id] = await Promise.all([
          getChallengeCatalogDetail(slug, 'en'),
          getChallengeCatalogDetail(slug, 'id'),
        ]);

        expect(en, `${slug} EN missing`).not.toBeNull();
        expect(id, `${slug} ID missing`).not.toBeNull();
        expect(en?.category).toBe('e2e-sprint');
        expect(en?.sprint?.sprintId).toBe(group.sprintId);
        expect(en?.sprint?.ticketOrder).toBe(index + 1);
        expect(en?.sprint?.reproSteps.length).toBeGreaterThanOrEqual(1);
        expect(en?.sprint?.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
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

        if (RED_GREEN_SLUGS.includes(slug as (typeof RED_GREEN_SLUGS)[number])) {
          expect(en?.verificationGate).toBeDefined();
          expect(en?.verificationGate?.stages).toHaveLength(2);
        }

        if (
          group.requireManualTc ||
          MANUAL_TC_SLUGS.includes(slug as (typeof MANUAL_TC_SLUGS)[number])
        ) {
          expect(en?.sprint?.manualTestCase).toBeDefined();
          expect(id?.sprint?.manualTestCase?.caseId).toBe(
            en?.sprint?.manualTestCase?.caseId,
          );
          expect(id?.sprint?.manualTestCase?.steps.length).toBe(
            en?.sprint?.manualTestCase?.steps.length,
          );
          expect(en?.sprint?.manualTestCase?.steps.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('passes reference solutions and rejects starter code across Sprint 1 (TokoMeerkat)', async () => {
    for (const slug of SPRINT_1_SLUGS) {
      const challenge = await getChallengeCatalogDetail(slug, 'en');
      if (!challenge) throw new Error(`Missing sprint challenge: ${slug}`);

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

  it('passes reference solutions and rejects starter code across Sprint 2 (KasirKilat)', async () => {
    for (const slug of SPRINT_2_SLUGS) {
      const challenge = await getChallengeCatalogDetail(slug, 'en');
      if (!challenge) throw new Error(`Missing sprint challenge: ${slug}`);

      const solutionOutcome = await runTicket(slug, challenge.solution);
      expect(
        solutionOutcome.passed,
        `${slug} solution should pass: ${solutionOutcome.detail}`,
      ).toBe(true);

      if (slug === 'sprint2-kk-204-rbac-tab-regression') {
        expect(solutionOutcome.gateSummary?.stages[0]?.statusBadge).toBe(
          'bug_caught',
        );
        expect(solutionOutcome.gateSummary?.stages[1]?.statusBadge).toBe(
          'verified',
        );
      }

      const starterOutcome = await runTicket(slug, challenge.starterCode ?? '');
      expect(
        starterOutcome.passed,
        `${slug} starterCode should fail: ${starterOutcome.detail}`,
      ).toBe(false);
    }
  }, 45000);

  it('passes reference solutions and rejects starter code across Sprint 3 (DompetNusa)', async () => {
    for (const slug of SPRINT_3_SLUGS) {
      window.localStorage.clear();
      const challenge = await getChallengeCatalogDetail(slug, 'en');
      if (!challenge) throw new Error(`Missing sprint challenge: ${slug}`);

      const solutionOutcome = await runTicket(slug, challenge.solution);
      expect(
        solutionOutcome.passed,
        `${slug} solution should pass: ${solutionOutcome.detail}`,
      ).toBe(true);

      if (slug === 'sprint3-dn-302-transfer-api-contract') {
        const logs = solutionOutcome.result.networkLogs ?? [];
        expect(logs.length).toBe(2);
        expect(logs[0]?.method).toBe('POST');
        expect(logs[0]?.status).toBe(422);
        expect(logs[0]?.mocked).toBe(true);
        expect(logs[1]?.method).toBe('POST');
        expect(logs[1]?.status).toBe(201);
        expect(logs[1]?.mocked).toBe(true);
      }

      if (slug === 'sprint3-dn-304-session-reload-bug') {
        expect(solutionOutcome.gateSummary?.stages[0]?.statusBadge).toBe(
          'bug_caught',
        );
        expect(solutionOutcome.gateSummary?.stages[1]?.statusBadge).toBe(
          'verified',
        );
      }

      window.localStorage.clear();
      const starterOutcome = await runTicket(slug, challenge.starterCode ?? '');
      expect(
        starterOutcome.passed,
        `${slug} starterCode should fail: ${starterOutcome.detail}`,
      ).toBe(false);
    }
  }, 45000);

  it('persists and clears guest sprint progress cleanly in localStorage', () => {
    expect(getGuestCompletedSprintSlugs()).toEqual([]);

    markGuestSprintTicketCompleted('sprint1-tme-101-cart-triage');
    markGuestSprintTicketCompleted('sprint1-tme-101-cart-triage');
    markGuestSprintTicketCompleted('sprint2-kk-201-invoice-table');

    const slugs = getGuestCompletedSprintSlugs();
    expect(slugs).toEqual([
      'sprint1-tme-101-cart-triage',
      'sprint2-kk-201-invoice-table',
    ]);
    expect(
      isSprintTicketCompleted('sprint1-tme-101-cart-triage', false, slugs),
    ).toBe(true);
    expect(
      isSprintTicketCompleted('sprint1-tme-103-resilient-login', true, slugs),
    ).toBe(true);
    expect(
      isSprintTicketCompleted('sprint3-dn-301-3ds-iframe', false, slugs),
    ).toBe(false);

    clearGuestSprintProgress();
    expect(getGuestCompletedSprintSlugs()).toEqual([]);
  });
});
