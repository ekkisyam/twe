import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SprintTicketPanel } from '@/components/challenges/sprint/sprint-ticket-panel';
import { createChallenge } from '@/tests/fixtures/playground';
import type { Challenge } from '@/components/challenges/playground/types';

function createSprintTicketChallenge(
  overrides: Partial<Challenge> = {},
): Challenge {
  return createChallenge({
    id: 'sprint-tme-101',
    slug: 'sprint1-tme-101-cart-triage',
    title: 'Triage strict-mode failure on multi-product catalog',
    description: 'PR #39 expanded the catalog to two products.',
    type: 'PLAYWRIGHT',
    difficulty: 'Easy',
    xp: 50,
    hints: [
      'Filter the listitem containing Mechanical Keyboard first.',
      'Click the Add to Cart button scoped inside that card.',
    ],
    files: {
      '/tests/catalog.spec.ts': 'test("demo", async () => {});',
      '/PR-39.diff': '+ added USB-C Hub',
      '/ci-output.log': 'Error: strict mode violation\nresolved to 2 elements',
      '/app/products.html': '<div>Products</div>',
    },
    editableFiles: ['/tests/catalog.spec.ts'],
    nextChallenge: {
      slug: 'sprint1-tme-102-promo-regression',
      title: 'Promo regression',
    },
    sprintTickets: [
      {
        slug: 'sprint1-tme-101-cart-triage',
        ticketKey: 'TME-101',
        ticketOrder: 1,
        title: 'Cart triage',
        isCompleted: false,
      },
      {
        slug: 'sprint1-tme-102-promo-regression',
        ticketKey: 'TME-102',
        ticketOrder: 2,
        title: 'Promo regression',
        isCompleted: false,
      },
    ],
    sprint: {
      sprintId: 'tokomeerkat-sprint-1',
      sprintTitle: 'TokoMeerkat Storefront',
      sprintSubtitle: 'Pre-release regression',
      sprintLevel: 'foundation',
      releaseVersion: 'v1.4.3',
      ticketKey: 'TME-101',
      ticketOrder: 1,
      ticketType: 'ci_triage',
      severity: 'high',
      prNumber: 'PR #39',
      branchName: 'fix/ci-catalog-smoke',
      environmentLabel: 'staging.tokomeerkat.id/products',
      reporter: { name: 'GitHub Actions', role: 'CI · e2e-nightly' },
      contextNote: 'Nightly run #482 failed after PR #39 merged.',
      failureLog:
        'Error: strict mode violation:\ngetByRole("button") resolved to 2 elements:\n1) Mechanical Keyboard\n2) USB-C Hub',
      reproSteps: [
        'Inspect PR-39.diff and ci-output.log.',
        'Fix tests/catalog.spec.ts to scope to Mechanical Keyboard.',
      ],
      acceptanceCriteria: [
        'Scope Add to Cart to Mechanical Keyboard card',
        'Verify Cart page renders Rp 450.000',
      ],
      passNote: 'Catalog triage green and ready for QA gate approval.',
    },
    ...overrides,
  });
}

describe('SprintTicketPanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('uses @container non-truncated metadata, copies branch name, opens artifact chips, and de-duplicates CI failureLog when .log artifact exists', async () => {
    const onOpenArtifact = mock();
    const writeText = mock(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const challenge = createSprintTicketChallenge();

    render(
      <SprintTicketPanel
        challenge={challenge}
        locale="en"
        hasPassed={false}
        revealedHintsCount={0}
        onRevealNextHint={() => {}}
        onOpenBrowser={() => {}}
        compactHeader={true}
        activeFilePath="/PR-39.diff"
        onOpenArtifact={onOpenArtifact}
      />,
    );

    const panel = screen.getByTestId('sprint-ticket-panel');
    expect(panel.className).toContain('@container');

    // Non-truncated metadata values
    const branchText = screen.getByText('fix/ci-catalog-smoke');
    expect(branchText.className).not.toContain('truncate');
    expect(screen.getByText(/GitHub Actions/)).toBeTruthy();

    // Copy branch button works
    const copyBranchBtn = screen.getByRole('button', {
      name: 'challenges:sprint.workstation.copyBranch',
    });
    fireEvent.click(copyBranchBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('fix/ci-catalog-smoke');
    });

    // Clickable artifact chips
    const diffChip = screen.getByTestId('sprint-artifact-chip-PR-39.diff');
    const logChip = screen.getByTestId('sprint-artifact-chip-ci-output.log');
    fireEvent.click(diffChip);
    expect(onOpenArtifact).toHaveBeenCalledWith('/PR-39.diff');
    fireEvent.click(logChip);
    expect(onOpenArtifact).toHaveBeenCalledWith('/ci-output.log');

    // Smart failureLog de-duplication: renders summary card button instead of clipped <pre>
    const summaryCard = screen.getByTestId('sprint-failure-summary-card');
    expect(summaryCard.textContent).toContain('Error: strict mode violation:');
    expect(panel.querySelector('pre')).toBeNull();

    fireEvent.click(summaryCard);
    expect(onOpenArtifact).toHaveBeenCalledWith('/ci-output.log');
  });

  it('preserves full unwrapped standalone failureLog when NO .log artifact exists (TME-103 edge case)', () => {
    const tme103 = createSprintTicketChallenge({
      slug: 'sprint1-tme-103-resilient-login',
      files: {
        '/tests/auth.spec.ts': 'test("login", async () => {});',
        '/PR-44-review.diff': '+ regenerated random DOM ids',
        '/app/login.html': '<form></form>',
      },
      sprint: {
        ...createSprintTicketChallenge().sprint!,
        ticketKey: 'TME-103',
        ticketOrder: 3,
        ticketType: 'pr_refactor',
        failureLog:
          'PR Review [request-changes]: Build B regenerated #u-x8f3 -> #fld-91az.',
      },
    });

    render(
      <SprintTicketPanel
        challenge={tme103}
        locale="en"
        hasPassed={false}
        revealedHintsCount={0}
        onRevealNextHint={() => {}}
        onOpenBrowser={() => {}}
        onOpenArtifact={() => {}}
      />,
    );

    expect(screen.queryByTestId('sprint-failure-summary-card')).toBeNull();
    const pre = screen.getByText(
      'PR Review [request-changes]: Build B regenerated #u-x8f3 -> #fld-91az.',
    );
    expect(pre.tagName).toBe('PRE');
    expect(pre.className).not.toContain('max-h-36');
  });

  it('syncs tipsOpen when revealedHintsCount or tipsTriggerVersion increments and hides inline pass note when hideStickyPassFooter is true', () => {
    const challenge = createSprintTicketChallenge();
    const scrollIntoView = mock();
    Element.prototype.scrollIntoView = scrollIntoView;

    const { rerender } = render(
      <SprintTicketPanel
        challenge={challenge}
        locale="en"
        hasPassed={true}
        revealedHintsCount={0}
        onRevealNextHint={() => {}}
        onOpenBrowser={() => {}}
        hideStickyPassFooter={true}
        tipsTriggerVersion={0}
      />,
    );

    // Inline pass note suppressed when sticky footer handles it
    expect(screen.queryByTestId('sprint-pass-note')).toBeNull();

    const tipsToggle = screen
      .getByText(/challenges:sprint\.workspace\.engineeringTips/)
      .closest('button');
    expect(tipsToggle?.getAttribute('aria-expanded')).toBe('false');

    // Triggering tips from external Brief header opens tips and scrolls into view
    rerender(
      <SprintTicketPanel
        challenge={challenge}
        locale="en"
        hasPassed={true}
        revealedHintsCount={0}
        onRevealNextHint={() => {}}
        onOpenBrowser={() => {}}
        hideStickyPassFooter={true}
        tipsTriggerVersion={1}
      />,
    );

    expect(tipsToggle?.getAttribute('aria-expanded')).toBe('true');
    expect(scrollIntoView).toHaveBeenCalled();

    // Closing manually then incrementing revealedHintsCount re-opens tips and displays inline pass note when hideStickyPassFooter is false
    fireEvent.click(tipsToggle!);
    expect(tipsToggle?.getAttribute('aria-expanded')).toBe('false');

    rerender(
      <SprintTicketPanel
        challenge={challenge}
        locale="en"
        hasPassed={true}
        revealedHintsCount={1}
        onRevealNextHint={() => {}}
        onOpenBrowser={() => {}}
        hideStickyPassFooter={false}
        tipsTriggerVersion={1}
      />,
    );

    expect(tipsToggle?.getAttribute('aria-expanded')).toBe('true');
    expect(
      screen.getByText(
        'Filter the listitem containing Mechanical Keyboard first.',
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('sprint-pass-note')).toBeTruthy();
  });
});
