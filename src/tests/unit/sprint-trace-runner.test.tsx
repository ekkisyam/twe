import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ConsoleOutput } from '@/components/challenges/console-output';
import { SprintTraceRunner } from '@/components/challenges/sprint/sprint-trace-runner';
import type { VerificationGateSummary } from '@/core/executor/verification-gate';
import {
  createChallenge,
  createPlaygroundState,
} from '@/tests/fixtures/playground';

function createSprintChallenge(
  overrides: Parameters<typeof createChallenge>[0] = {},
  options: { includeNext?: boolean } = {},
) {
  const { includeNext = true } = options;
  return createChallenge({
    id: 'sprint1-tme-101',
    slug: 'sprint1-tme-101-cart-triage',
    title: 'Cart checkout smoke failure',
    type: 'PLAYWRIGHT',
    xp: 75,
    editableFiles: ['/tests/catalog.spec.ts'],
    files: {
      '/tests/catalog.spec.ts': 'test("cart", async () => {});',
      '/app/products.html': '<h1>Products</h1>',
    },
    hints: ['Scope to the product card row.', 'Assert the Your Cart heading.'],
    sprint: {
      sprintId: 'tokomeerkat-sprint-1',
      sprintTitle: 'TokoMeerkat Storefront',
      releaseVersion: 'v1.4.3',
      ticketKey: 'TME-101',
      ticketOrder: 1,
      ticketType: 'ci_triage',
      severity: 'critical',
      branchName: 'fix/ci-catalog-smoke',
      environmentLabel: 'staging.tokomeerkat.id/products',
      reporter: {
        name: 'GitHub Actions',
        role: 'CI · e2e-nightly',
      },
      contextNote: 'Nightly checkout smoke broke after PR #39.',
      reproSteps: ['Add Mechanical Keyboard to cart.'],
      acceptanceCriteria: ['Uses semantic role locator', 'Verifies cart subtotal'],
      passNote: 'Cart regression check verified and ready for QA release gate.',
    },
    sprintTickets: [
      {
        slug: 'sprint1-tme-101-cart-triage',
        ticketKey: 'TME-101',
        ticketOrder: 1,
        title: 'Cart checkout smoke failure',
        isCompleted: false,
      },
      {
        slug: 'sprint1-tme-102-promo-regression',
        ticketKey: 'TME-102',
        ticketOrder: 2,
        title: 'Promo code regression',
        isCompleted: false,
      },
    ],
    ...(includeNext
      ? {
          nextChallenge: {
            slug: 'sprint1-tme-102-promo-regression',
            title: 'Promo code regression',
          },
        }
      : {}),
    ...overrides,
  });
}

const SAMPLE_GATE_SUMMARY: VerificationGateSummary = {
  mode: 'red_green',
  passed: true,
  totalExecutionTime: 480,
  stages: [
    {
      stageId: 'staging-buggy',
      label: 'Staging v1.4.2',
      shortLabel: 'Staging v1.4.2',
      expectedOutcome: 'fail',
      actualStatus: 'FAILED',
      passed: true,
      statusBadge: 'bug_caught',
      executionTime: 220,
      message: 'Bug caught on unpatched staging.',
    },
    {
      stageId: 'pr-patch',
      label: 'PR #42 Patch',
      shortLabel: 'PR #42 Patch',
      expectedOutcome: 'pass',
      actualStatus: 'PASSED',
      passed: true,
      statusBadge: 'verified',
      executionTime: 260,
      message: 'Fix verified on patched build.',
    },
  ],
};

describe('SprintTraceRunner', () => {
  afterEach(() => {
    cleanup();
  });

  it('uses sprint.workstation.tabs.console (never playground.console / Konsol) and supports ARIA keyboard tab navigation', () => {
    const challenge = createSprintChallenge();
    const state = createPlaygroundState({
      traceSteps: [
        {
          id: 'step-1',
          kind: 'action',
          label: "page.goto('/app/products.html')",
          passed: true,
        },
      ],
      networkLogs: [
        {
          id: 'req-1',
          method: 'GET',
          url: '/api/products',
          status: 200,
          mocked: true,
          responsePreview: '{"ok":true}',
          timestamp: 1000,
        },
      ],
      consoleLogs: [{ id: 'log-1', type: 'log', message: 'Catalog loaded' }],
    });

    render(<SprintTraceRunner challenge={challenge} state={state} />);

    const checksTab = screen.getByTestId('sprint-trace-tab-checks');
    const traceTab = screen.getByTestId('sprint-trace-tab-trace');
    const networkTab = screen.getByTestId('sprint-trace-tab-network');
    const consoleTab = screen.getByTestId('sprint-trace-tab-console');

    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(checksTab.getAttribute('role')).toBe('tab');
    expect(checksTab.getAttribute('aria-selected')).toBe('true');
    expect(traceTab.getAttribute('aria-selected')).toBe('false');
    expect(networkTab.getAttribute('aria-selected')).toBe('false');
    expect(networkTab.textContent).toContain('1');

    // Regression guard: Console tab uses sprint.workstation.tabs.console, NOT playground.console
    expect(consoleTab.textContent).toContain('challenges:sprint.workstation.tabs.console');
    expect(consoleTab.textContent).not.toContain('challenges:playground.console');
    expect(consoleTab.textContent).not.toContain('Konsol');

    // Keyboard navigation
    fireEvent.keyDown(checksTab, { key: 'ArrowRight' });
    expect(traceTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(
      traceTab.id,
    );

    fireEvent.keyDown(traceTab, { key: 'End' });
    expect(consoleTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(consoleTab, { key: 'Home' });
    expect(checksTab.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(checksTab, { key: 'ArrowLeft' });
    expect(consoleTab.getAttribute('aria-selected')).toBe('true');
  });

  it('renders idle state with pending checks, spec path, shortcut hint, run button, and verification gate preview', () => {
    const onRunCode = mock();
    const gatedChallenge = createSprintChallenge({
      verificationGate: {
        mode: 'red_green',
        stages: [
          {
            id: 'staging-buggy',
            label: 'Staging v1.4.2',
            shortLabel: 'Staging v1.4.2',
            expectedOutcome: 'fail',
            files: { '/app/checkout.html': '<p>buggy</p>' },
            mismatchMessage: 'Should catch the promo bug on staging.',
          },
          {
            id: 'pr-patch',
            label: 'PR #42 Patch',
            shortLabel: 'PR #42 Patch',
            expectedOutcome: 'pass',
            files: { '/app/checkout.html': '<p>fixed</p>' },
            mismatchMessage: 'Should pass on the patched build.',
          },
        ],
      },
    });
    const state = createPlaygroundState();

    render(
      <SprintTraceRunner
        challenge={gatedChallenge}
        state={state}
        onRunCode={onRunCode}
      />,
    );

    expect(screen.getByText('challenges:sprint.dock.pendingChecks')).toBeTruthy();
    expect(screen.getByText('tests/catalog.spec.ts')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.dock.runShortcutHint')).toBeTruthy();
    expect(screen.getByText('Staging v1.4.2')).toBeTruthy();
    expect(screen.getByText('PR #42 Patch')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:sprint.workstation.runCiGate' }),
    );
    expect(onRunCode).toHaveBeenCalledTimes(1);
  });

  it('renders live running indicator with role="status"', () => {
    const challenge = createSprintChallenge();
    const state = createPlaygroundState({ isRunning: true });

    render(<SprintTraceRunner challenge={challenge} state={state} />);

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('challenges:sprint.workstation.runningSpec');
    expect(status.textContent).toContain('tests/catalog.spec.ts');
  });

  it('renders rich pass state with lastTestNames, telemetry pills, verified assertions, passNote, Approve CTA, and guest-friendly Next Ticket link', () => {
    const onSubmit = mock();
    const challenge = createSprintChallenge();
    const state = createPlaygroundState({
      locale: 'id',
      hasPassed: true,
      lastTestNames: ['adds mechanical keyboard to cart from catalog'],
      testResults: [
        {
          id: 't1',
          name: 'Playwright spec',
          passed: true,
          executionTime: 1343,
        },
      ],
      traceSteps: [
        {
          id: 's1',
          kind: 'action',
          label: "page.goto('/app/products.html')",
          passed: true,
        },
        {
          id: 's2',
          kind: 'assertion',
          label: "expect(page).toHaveURL('/app/cart.html')",
          passed: true,
        },
        {
          id: 's3',
          kind: 'assertion',
          label: "expect(heading).toBeVisible()",
          passed: true,
        },
      ],
      networkLogs: [
        {
          id: 'n1',
          method: 'GET',
          url: '/api/cart',
          status: 200,
          mocked: false,
          timestamp: 100,
        },
      ],
    });

    render(
      <SprintTraceRunner
        challenge={challenge}
        state={state}
        onSubmit={onSubmit}
        isAuthenticated={false}
      />,
    );

    const passSummary = screen.getByTestId('sprint-ci-pass-summary');
    expect(passSummary.textContent).toContain(
      'adds mechanical keyboard to cart from catalog',
    );
    expect(passSummary.textContent).toContain('1343ms');
    expect(passSummary.textContent).toContain(
      'challenges:sprint.dock.assertionsSummary',
    );
    expect(passSummary.textContent).toContain('challenges:sprint.dock.stepsSummary');
    expect(passSummary.textContent).toContain(
      'challenges:sprint.dock.requestsSummary',
    );
    expect(passSummary.textContent).toContain(
      "expect(page).toHaveURL('/app/cart.html')",
    );
    expect(passSummary.textContent).toContain('expect(heading).toBeVisible()');
    expect(passSummary.textContent).toContain(
      'Cart regression check verified and ready for QA release gate.',
    );

    // Approve QA Gate button enabled and calls onSubmit
    const approveBtn = screen.getByTestId('sprint-ci-approve-btn');
    expect(approveBtn.hasAttribute('disabled')).toBe(false);
    fireEvent.click(approveBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    // Guest users still see inline Next Ticket link
    const nextLink = screen.getByTestId('sprint-ci-next-ticket-link');
    expect(nextLink.getAttribute('href')).toBe('/$locale/practice/$slug');
    expect(nextLink.getAttribute('data-params')).toBe(
      JSON.stringify({
        locale: 'id',
        slug: 'sprint1-tme-102-promo-regression',
      }),
    );

    // Jump button switches to Step Trace tab
    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:sprint.dock.inspectAllSteps' }),
    );
    expect(
      screen.getByTestId('sprint-trace-tab-trace').getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('preserves verification gate results on pass and links to Release Sign-Off on final sprint ticket', () => {
    const finalTicket = createSprintChallenge(
      { slug: 'sprint1-tme-105-checkout-e2e' },
      { includeNext: false },
    );
    const state = createPlaygroundState({
      locale: 'en',
      hasPassed: true,
      verificationGateSummary: SAMPLE_GATE_SUMMARY,
      testResults: [
        { id: 't1', name: 'Gate', passed: true, executionTime: 480 },
      ],
    });

    render(
      <SprintTraceRunner
        challenge={finalTicket}
        state={state}
        isAuthenticated={true}
        isSubmitting={true}
      />,
    );

    expect(screen.getByTestId('sprint-ci-pass-summary')).toBeTruthy();
    expect(screen.getByTestId('verification-gate-results')).toBeTruthy();
    expect(screen.getByTestId('verification-stage-staging-buggy')).toBeTruthy();
    expect(screen.getByTestId('verification-stage-pr-patch')).toBeTruthy();

    // Disabled while submitting
    const approveBtn = screen.getByTestId('sprint-ci-approve-btn');
    expect(approveBtn.hasAttribute('disabled')).toBe(true);
    expect(approveBtn.textContent).toContain('+75 XP');

    // Final ticket links to Release Hub with sprint query param
    const signoffLink = screen.getByTestId('sprint-ci-next-ticket-link');
    expect(signoffLink.getAttribute('href')).toBe('/$locale/practice');
    expect(signoffLink.textContent).toContain(
      'challenges:sprint.workstation.signoffShort',
    );
  });

  it('renders fail state with failing step callout, formatted error, revealed hints, and revealed solution actions', () => {
    const onRevealNextHint = mock();
    const onRequestSolution = mock();
    const onApplySolution = mock();
    const challenge = createSprintChallenge();
    const state = createPlaygroundState({
      hasPassed: false,
      failedAttempts: 2,
      revealedHintsCount: 1,
      revealedSolution: "await page.getByRole('button', { name: 'Add to Cart' }).click();",
      testResults: [
        {
          id: 't1',
          name: 'Playwright spec',
          passed: false,
          executionTime: 612,
          error: 'Assertion failed\nExpected: "Your Cart"\nReceived: "Products"',
        },
      ],
      traceSteps: [
        {
          id: 's1',
          kind: 'action',
          label: "page.goto('/app/products.html')",
          passed: true,
        },
        {
          id: 's2',
          kind: 'assertion',
          label: "expect(heading).toHaveText('Your Cart')",
          passed: false,
          error: 'Timed out waiting for Your Cart',
        },
      ],
    });

    render(
      <SprintTraceRunner
        challenge={challenge}
        state={state}
        onRevealNextHint={onRevealNextHint}
        onRequestSolution={onRequestSolution}
        onApplySolution={onApplySolution}
      />,
    );

    expect(screen.queryByTestId('sprint-ci-pass-summary')).toBeNull();
    expect(screen.getByText('challenges:sprint.dock.failingStep')).toBeTruthy();
    expect(screen.getByText("expect(heading).toHaveText('Your Cart')")).toBeTruthy();
    expect(screen.getByText('Expected: "Your Cart"')).toBeTruthy();
    expect(screen.getByText('Received: "Products"')).toBeTruthy();
    // Inline revealed hint
    expect(screen.getByText('Scope to the product card row.')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:sprint.workspace.revealTip' }),
    );
    expect(onRevealNextHint).toHaveBeenCalledTimes(1);

    const revealedBox = screen.getByTestId('sprint-revealed-solution');
    expect(revealedBox.textContent).toContain('challenges:hints.solutionTitle');
    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:hints.applySolution' }),
    );
    expect(onApplySolution).toHaveBeenCalledWith(
      "await page.getByRole('button', { name: 'Add to Cart' }).click();",
    );

    // Jump to Step Trace from fail header
    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:sprint.dock.jumpToTrace' }),
    );
    expect(
      screen.getByTestId('sprint-trace-tab-trace').getAttribute('aria-selected'),
    ).toBe('true');

    // When failedAttempts >= 2 and no revealedSolution yet, hints.showSolution calls onRequestSolution
    cleanup();
    render(
      <SprintTraceRunner
        challenge={challenge}
        state={{ ...state, revealedSolution: null }}
        onRevealNextHint={onRevealNextHint}
        onRequestSolution={onRequestSolution}
        onApplySolution={onApplySolution}
      />,
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:hints.showSolution' }),
    );
    expect(onRequestSolution).toHaveBeenCalledTimes(1);
  });

  it('renders localized Network table headers and localized compact Console output', () => {
    const setConsoleLogs = mock();
    const challenge = createSprintChallenge();
    const state = createPlaygroundState({
      setConsoleLogs,
      networkLogs: [
        {
          id: 'req-1',
          method: 'POST',
          url: '/api/orders/TME-8821',
          status: 500,
          mocked: true,
          responsePreview: '{"error":"timeout"}',
          timestamp: 1234,
        },
      ],
      consoleLogs: [
        { id: 'c1', type: 'log', message: '[Test] cart triage' },
        { id: 'c2', type: 'error', message: 'Assertion mismatch' },
      ],
    });

    render(<SprintTraceRunner challenge={challenge} state={state} />);

    // Network tab headers localized with scope="col"
    fireEvent.click(screen.getByTestId('sprint-trace-tab-network'));
    expect(screen.getByText('challenges:sprint.dock.networkMethod')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.dock.networkStatus')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.dock.networkPath')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.dock.networkSource')).toBeTruthy();
    expect(screen.getByText('challenges:sprint.dock.networkPayload')).toBeTruthy();
    expect(screen.getByText('/api/orders/TME-8821')).toBeTruthy();

    // Console tab uses localized ConsoleOutput and clears logs
    fireEvent.click(screen.getByTestId('sprint-trace-tab-console'));
    expect(screen.getByText('challenges:console.entryCount')).toBeTruthy();
    expect(screen.getByText('[Test] cart triage')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'challenges:console.clear' }),
    );
    expect(setConsoleLogs).toHaveBeenCalledWith([]);
  });
});

describe('ConsoleOutput', () => {
  afterEach(() => {
    cleanup();
  });

  it('uses localized empty-state keys in both default and compact modes', () => {
    const { rerender } = render(<ConsoleOutput logs={[]} />);

    expect(screen.getByText('challenges:console.emptyTitle')).toBeTruthy();
    expect(screen.getByText('challenges:console.emptyHint')).toBeTruthy();

    rerender(<ConsoleOutput logs={[]} compact />);
    expect(screen.getByText('challenges:console.emptyTitle')).toBeTruthy();
    expect(screen.getByText('challenges:console.emptyHint')).toBeTruthy();
  });
});
