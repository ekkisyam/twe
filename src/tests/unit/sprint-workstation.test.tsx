import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { ChallengePlayground } from '@/components/challenges/challenge-playground';
import { PlaygroundHeader } from '@/components/challenges/playground/playground-header';
import { SprintWorkstationHeader } from '@/components/challenges/sprint/sprint-workstation-header';
import { SprintWorkstationLayout } from '@/components/challenges/sprint/sprint-workstation-layout';
import type { Challenge } from '@/components/challenges/playground/types';
import type { ChallengeExecution } from '@/components/challenges/playground/use-challenge-execution';
import {
  createChallenge,
  createPlaygroundState,
} from '@/tests/fixtures/playground';

function createSprintChallenge(overrides: Partial<Challenge> = {}): Challenge {
  return createChallenge({
    id: 'sprint-tme-101',
    slug: 'sprint1-tme-101-cart-triage',
    title: 'Triage nightly strict-mode failure on multi-product catalog',
    description: 'PR #39 expanded the catalog to two products.',
    type: 'PLAYWRIGHT',
    difficulty: 'Easy',
    xp: 50,
    starterCode: 'test("cart", async ({ page }) => {});',
    hints: [
      'Filter the Mechanical Keyboard listitem.',
      'Assert /app/cart.html is rendered.',
    ],
    files: {
      '/tests/catalog.spec.ts': 'test("cart", async ({ page }) => {});',
      '/PR-39.diff': '+ added USB-C Hub',
      '/ci-output.log': 'Error: strict mode violation',
      '/app/products.html': '<main><h1>Catalog</h1></main>',
      '/app/cart.html': '<main><h1>Your Cart</h1></main>',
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
        ticketType: 'ci_triage',
      },
      {
        slug: 'sprint1-tme-102-promo-regression',
        ticketKey: 'TME-102',
        ticketOrder: 2,
        title: 'Promo regression',
        isCompleted: false,
        ticketType: 'bug_hunt',
      },
    ],
    sprint: {
      sprintId: 'tokomeerkat-sprint-1',
      sprintTitle: 'TokoMeerkat Storefront',
      sprintSubtitle: 'Pre-release regression stabilization',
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
      contextNote: 'Nightly run #482 failed right after PR #39 merged.',
      failureLog: 'Error: strict mode violation\nresolved to 2 elements',
      reproSteps: ['Check PR-39.diff and ci-output.log.'],
      acceptanceCriteria: ['Scope Add to Cart to Mechanical Keyboard'],
      passNote: 'Catalog triage verified.',
    },
    ...overrides,
  });
}

function createMockExecution(
  overrides: Partial<ChallengeExecution> = {},
): ChallengeExecution {
  return {
    handleRunCode: mock(() => Promise.resolve()),
    handleValidateSelector: mock(),
    handleReset: mock(),
    handleSubmit: mock(),
    confirmReset: mock(() => Promise.resolve()),
    handleSelectorChange: mock(),
    handleFileChange: mock(),
    handleSelectFile: mock(),
    handleCloseFile: mock(),
    handlePreviewValidation: mock(),
    handleInspectElementClick: mock(),
    handleRevealNextHint: mock(),
    handleApplySolution: mock(),
    hintMutation: { isPending: false, mutate: mock() },
    solutionMutation: { isPending: false, mutate: mock() },
    ...overrides,
  };
}

describe('Sprint Workstation M4 Integration', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders SprintWorkstationHeader with Brief toggle, always-visible switcher, and state-driven CTA hierarchy', () => {
    const onToggleBrief = mock();
    const onRunCode = mock();
    const onSubmit = mock();
    const challenge = createSprintChallenge();

    const { rerender } = render(
      <SprintWorkstationHeader
        challenge={challenge}
        locale="en"
        isRunning={false}
        hasPassed={false}
        hasFailedRun={false}
        briefOpen={true}
        onToggleBrief={onToggleBrief}
        onRunCode={onRunCode}
        onSubmit={onSubmit}
      />,
    );

    const header = screen.getByTestId('sprint-workstation-header');
    expect(header.querySelectorAll('h1').length).toBe(1);
    expect(screen.getByTestId('sprint-ticket-switcher')).toBeTruthy();

    const briefToggle = screen.getByTestId('toggle-brief-btn');
    expect(briefToggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(briefToggle);
    expect(onToggleBrief).toHaveBeenCalledTimes(1);

    // Before pass: Run button is primary orange, Approve is disabled
    const runBtnBefore = header.querySelector('button[aria-busy="false"]');
    expect(runBtnBefore?.className).toContain('bg-brand-orange');
    expect(runBtnBefore?.textContent).toContain(
      'challenges:sprint.workstation.runPlaywright',
    );
    const approveBtnBefore = screen
      .getByText('challenges:sprint.workstation.approveGate')
      .closest('button');
    expect(approveBtnBefore?.hasAttribute('disabled')).toBe(true);

    // After pass: Run demotes to secondary outline with rerunPlaywright, Approve becomes focal emerald CTA
    rerender(
      <SprintWorkstationHeader
        challenge={challenge}
        locale="en"
        isRunning={false}
        hasPassed={true}
        hasFailedRun={false}
        briefOpen={false}
        onToggleBrief={onToggleBrief}
        onRunCode={onRunCode}
        onSubmit={onSubmit}
      />,
    );

    expect(briefToggle.getAttribute('aria-pressed')).toBe('false');
    const runBtnAfter = header.querySelector('button[aria-busy="false"]');
    expect(runBtnAfter?.className).not.toContain('bg-brand-orange');
    expect(runBtnAfter?.textContent).toContain(
      'challenges:sprint.workstation.rerunPlaywright',
    );

    const approveBtnAfter = screen
      .getByText('challenges:sprint.workstation.approveGate')
      .closest('button');
    expect(approveBtnAfter?.hasAttribute('disabled')).toBe(false);
    expect(approveBtnAfter?.className).toContain('bg-brand-success');
    fireEvent.click(approveBtnAfter!);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('removes 44px aside activity bar, wires sticky post-pass footer, brief-tips-btn, snapshot URL, unified picked-locator-bar, and CI Checks approve CTA', () => {
    const challenge = createSprintChallenge();
    const setPickedLocator = mock();
    const setExecutionHtmlSnapshot = mock();
    const setExecutionSnapshotUrl = mock();
    const setExecutionSnapshotStageId = mock();
    const setCurrentVfsPath = mock();
    const execution = createMockExecution();

    const state = createPlaygroundState({
      hasPassed: true,
      selectedFile: '/tests/catalog.spec.ts',
      openFiles: ['/tests/catalog.spec.ts', '/PR-39.diff', '/ci-output.log'],
      fileContents: challenge.files ?? {},
      currentVfsPath: '/app/products.html',
      executionHtmlSnapshot: '<main><h1>Your Cart</h1></main>',
      executionSnapshotUrl: '/app/cart.html',
      executionSnapshotStageId: null,
      pickedLocator: "page.getByRole('button', { name: 'Add to Cart' })",
      testResults: [{ id: '1', name: 'cart spec', passed: true }],
      lastTestNames: ['adds mechanical keyboard to cart'],
      setPickedLocator,
      setExecutionHtmlSnapshot,
      setExecutionSnapshotUrl,
      setExecutionSnapshotStageId,
      setCurrentVfsPath,
      locale: 'en',
    });

    render(
      <SprintWorkstationLayout
        challenge={challenge}
        state={state}
        execution={execution}
        previewIframeRef={createRef<HTMLIFrameElement>()}
        briefOpen={true}
        onToggleBrief={() => {}}
        userId="qa-user-1"
      />,
    );

    const layout = screen.getByTestId('sprint-workstation-layout');
    // Zero <aside> activity bar
    expect(layout.querySelector('aside')).toBeNull();

    // Sticky pass footer renders outside scrollable SprintTicketPanel with a single sprint-pass-note
    const stickyFooter = screen.getByTestId('sprint-sticky-pass-footer');
    expect(stickyFooter).toBeTruthy();
    expect(screen.getAllByTestId('sprint-pass-note').length).toBe(1);
    expect(stickyFooter.textContent).toContain(
      'challenges:sprint.workspace.postPassTitle',
    );

    // Brief header Tips button reveals hint and immediately expands tips accordion inside SprintTicketPanel
    const briefTipsBtn = screen.getByTestId('brief-tips-btn');
    fireEvent.click(briefTipsBtn);
    expect(execution.handleRevealNextHint).toHaveBeenCalledTimes(1);
    const tipsToggle = screen
      .getByTestId('sprint-ticket-panel')
      .querySelector('button[aria-expanded]');
    expect(tipsToggle?.getAttribute('aria-expanded')).toBe('true');

    // Snapshot-aware preview URL bar reflects /app/cart.html -> staging.tokomeerkat.id/cart
    expect(screen.getByTestId('preview-url-bar').textContent).toBe(
      'staging.tokomeerkat.id/cart',
    );

    // Dismissing snapshot pill clears all 3 snapshot state fields
    fireEvent.click(screen.getByTestId('preview-snapshot-badge'));
    expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith(null);
    expect(setExecutionSnapshotUrl).toHaveBeenCalledWith(null);
    expect(setExecutionSnapshotStageId).toHaveBeenCalledWith(null);

    // Unified picked-locator-bar inside PreviewFooter (single instance, dismissable)
    const locatorBars = screen.getAllByTestId('picked-locator-bar');
    expect(locatorBars.length).toBe(1);
    const dismissBtn = screen.getByRole('button', {
      name: 'challenges:sprint.dock.dismiss',
    });
    fireEvent.click(dismissBtn);
    expect(setPickedLocator).toHaveBeenCalledWith(null);

    // Wired SprintTraceRunner Approve QA Gate button triggers execution.handleSubmit
    fireEvent.click(screen.getByTestId('sprint-ci-approve-btn'));
    expect(execution.handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders localized Release back-link (no hardcoded Sprint 1) and compact SprintTicketSwitcher in mobile PlaygroundHeader for Sprint 2', () => {
    const sprint2Challenge = createSprintChallenge({
      slug: 'sprint2-kk-201-invoice-table',
      title: 'Automate invoice filter table',
      sprint: {
        ...createSprintChallenge().sprint!,
        sprintId: 'kasirkilat-sprint-2',
        sprintTitle: 'KasirKilat Billing & Ops',
        releaseVersion: 'v2.1.0',
        ticketKey: 'KK-201',
        ticketOrder: 1,
        ticketType: 'manual_to_auto',
      },
      sprintTickets: [
        {
          slug: 'sprint2-kk-201-invoice-table',
          ticketKey: 'KK-201',
          ticketOrder: 1,
          title: 'Automate invoice filter table',
          isCompleted: false,
          ticketType: 'manual_to_auto',
        },
      ],
    });

    render(
      <PlaygroundHeader
        challenge={sprint2Challenge}
        locale="en"
        isMobile={true}
        isCodeChallenge={true}
        isRunning={false}
        hasPassed={false}
        hintUsed={false}
        isHintPending={false}
        onRunCode={() => {}}
        onOpenHintDialog={() => {}}
        onSubmit={() => {}}
        revealedHintsCount={0}
        setRevealedHintsCount={() => {}}
      />,
    );

    const backLink = screen.getByRole('link', {
      name: 'challenges:sprint.workstation.backToRelease',
    });
    expect(backLink.getAttribute('href')).toBe('/$locale/practice');
    expect(screen.queryByRole('link', { name: /Sprint 1/i })).toBeNull();

    const switcher = screen.getByTestId('sprint-ticket-switcher');
    expect(switcher).toBeTruthy();
    expect(screen.getByTestId('sprint-ticket-trigger').textContent).toContain(
      'KK-201',
    );
  });

  it('toggles Incident Brief via Cmd/Ctrl+B and auto-collapses on compact desktop (1024-1279px) in ChallengePlayground', () => {
    const originalMatchMedia = window.matchMedia;
    const challenge = createSprintChallenge();

    const mockMatchMedia = (isCompact: boolean) => {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: (query: string) => ({
          matches:
            query === '(min-width: 1024px) and (max-width: 1279px)'
              ? isCompact
              : false,
          media: query,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }),
      });
    };

    try {
      // Standard desktop (>=1280px): Brief starts open, Ctrl+B collapses, Meta+B re-opens
      mockMatchMedia(false);
      const { unmount } = render(<ChallengePlayground challenge={challenge} />);
      expect(screen.getByTestId('sprint-ticket-panel')).toBeTruthy();
      expect(
        screen.getByTestId('toggle-brief-btn').getAttribute('aria-pressed'),
      ).toBe('true');

      fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
      expect(screen.queryByTestId('sprint-ticket-panel')).toBeNull();
      expect(
        screen.getByTestId('toggle-brief-btn').getAttribute('aria-pressed'),
      ).toBe('false');

      fireEvent.keyDown(window, { key: 'B', metaKey: true });
      expect(screen.getByTestId('sprint-ticket-panel')).toBeTruthy();
      expect(
        screen.getByTestId('toggle-brief-btn').getAttribute('aria-pressed'),
      ).toBe('true');
      unmount();

      // Compact desktop (1024-1279px): Brief auto-collapses on load and toggles open on click
      mockMatchMedia(true);
      render(<ChallengePlayground challenge={challenge} />);
      expect(screen.queryByTestId('sprint-ticket-panel')).toBeNull();
      const toggleBtn = screen.getByTestId('toggle-brief-btn');
      expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');

      fireEvent.click(toggleBtn);
      expect(screen.getByTestId('sprint-ticket-panel')).toBeTruthy();
      expect(toggleBtn.getAttribute('aria-pressed')).toBe('true');
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: originalMatchMedia,
      });
    }
  });

  it('shows sticky Approve QA Gate button for authenticated unsaved Sprint pass while keeping Next Ticket link', () => {
    const challenge = createSprintChallenge({ isCompleted: false });
    const onSubmit = mock();
    const execution = createMockExecution({ handleSubmit: onSubmit });
    const state = createPlaygroundState({
      hasPassed: true,
      selectedFile: '/tests/catalog.spec.ts',
      openFiles: ['/tests/catalog.spec.ts'],
      fileContents: challenge.files ?? {},
      currentVfsPath: '/app/products.html',
    });

    render(
      <SprintWorkstationLayout
        challenge={challenge}
        state={state}
        execution={execution}
        previewIframeRef={createRef<HTMLIFrameElement>()}
        userId="user-1"
      />,
    );

    const footer = screen.getByTestId('sprint-sticky-pass-footer');
    const approveBtn = screen.getByTestId('sprint-sticky-approve-btn');
    expect(approveBtn).toBeTruthy();
    expect(footer.querySelector('a')).toBeTruthy();
    fireEvent.click(approveBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('ignores guest localStorage completion slugs in SprintReleaseHub when authenticated', async () => {
    const { SprintReleaseHub } = await import(
      '@/components/challenges/sprint/sprint-release-hub'
    );
    const { clearGuestSprintProgress, markGuestSprintTicketCompleted } =
      await import('@/lib/sprint-progress');

    clearGuestSprintProgress();
    markGuestSprintTicketCompleted('sprint1-tme-101-cart-triage');

    const tickets = [
      {
        id: 't1',
        slug: 'sprint1-tme-101-cart-triage',
        title: 'Cart triage',
        description: 'desc',
        difficulty: 'EASY' as const,
        type: 'PLAYWRIGHT' as const,
        category: 'e2e-sprint',
        xpReward: 50,
        order: 1,
        tags: [],
        isPublished: true,
        completionCount: 0,
        isCompleted: false,
        sprint: createSprintChallenge().sprint!,
      },
    ];

    const { rerender } = render(
      <SprintReleaseHub
        tickets={tickets}
        drillCount={0}
        locale="en"
        isAuthenticated={true}
        onSwitchToDrills={() => {}}
      />,
    );

    expect(screen.getByTestId('sprint-ticket-row-tme-101').textContent).not.toContain(
      'challenges:sprint.hub.statusVerified',
    );
    expect(screen.getByText('challenges:sprint.hub.statusBlocked')).toBeTruthy();

    rerender(
      <SprintReleaseHub
        tickets={tickets}
        drillCount={0}
        locale="en"
        isAuthenticated={false}
        onSwitchToDrills={() => {}}
      />,
    );

    expect(screen.getByText('challenges:sprint.hub.statusReady')).toBeTruthy();
    clearGuestSprintProgress();
  });
});
