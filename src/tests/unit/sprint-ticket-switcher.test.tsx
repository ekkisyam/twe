import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import { SprintTicketSwitcher } from '@/components/challenges/sprint/sprint-ticket-switcher';
import type {
  SprintTicketMetadata,
  SprintTicketNavItem,
} from '@/lib/content.types';

const SPRINT_1_META: SprintTicketMetadata = {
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
  reproSteps: ['Inspect PR-39.diff and ci-output.log.'],
  acceptanceCriteria: ['Target only Mechanical Keyboard card'],
  passNote: 'Catalog strict-mode triage verified.',
};

const SPRINT_1_TICKETS: SprintTicketNavItem[] = [
  {
    slug: 'sprint1-tme-101-cart-triage',
    ticketKey: 'TME-101',
    ticketOrder: 1,
    title: 'Triage nightly strict-mode failure on multi-product catalog',
    isCompleted: false,
    ticketType: 'ci_triage',
    severity: 'high',
  },
  {
    slug: 'sprint1-tme-102-promo-regression',
    ticketKey: 'TME-102',
    ticketOrder: 2,
    title: 'Catch promo code discount regression',
    isCompleted: true,
    ticketType: 'bug_hunt',
    severity: 'critical',
  },
  {
    slug: 'sprint1-tme-103-resilient-login',
    ticketKey: 'TME-103',
    ticketOrder: 3,
    title: 'Refactor brittle login selectors across Build A/B',
    isCompleted: false,
    ticketType: 'pr_refactor',
    severity: 'high',
  },
  {
    slug: 'sprint1-tme-104-order-network',
    ticketKey: 'TME-104',
    ticketOrder: 4,
    title: 'Deflake order status network assertion',
    isCompleted: false,
    ticketType: 'flaky_fix',
    severity: 'high',
  },
  {
    slug: 'sprint1-tme-105-checkout-e2e',
    ticketKey: 'TME-105',
    ticketOrder: 5,
    title: 'Release sign-off checkout journey',
    isCompleted: false,
    ticketType: 'e2e_release',
    severity: 'critical',
  },
];

describe('SprintTicketSwitcher', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders always-visible pill trigger, disabled prev on ticket 1/5, next link, all 5 ticket options, and Release Hub link', () => {
    render(
      <SprintTicketSwitcher
        sprint={SPRINT_1_META}
        currentSlug="sprint1-tme-101-cart-triage"
        tickets={SPRINT_1_TICKETS}
        nextChallenge={{
          slug: 'sprint1-tme-102-promo-regression',
          title: 'Catch promo code discount regression',
        }}
        locale="en"
        hasPassed={false}
        guestCompletedSlugs={['sprint1-tme-103-resilient-login']}
      />,
    );

    const root = screen.getByTestId('sprint-ticket-switcher');
    expect(root.className).not.toContain('hidden');

    const prevControl = screen.getByTestId('sprint-ticket-prev');
    expect(prevControl.tagName).toBe('BUTTON');
    expect(prevControl.hasAttribute('disabled')).toBe(true);

    const nextControl = screen.getByTestId('sprint-ticket-next');
    expect(nextControl.tagName).toBe('A');
    expect(nextControl.getAttribute('data-params')).toContain(
      'sprint1-tme-102-promo-regression',
    );

    const trigger = screen.getByTestId('sprint-ticket-trigger');
    expect(trigger.textContent).toContain('TME-101');
    expect(trigger.textContent).toContain('1/5');

    // All 5 ticket options with titles, ticketType badges, and aria-current on current ticket
    for (const item of SPRINT_1_TICKETS) {
      const option = screen.getByTestId(`sprint-ticket-option-${item.ticketKey}`);
      expect(option.textContent).toContain(item.ticketKey);
      expect(option.textContent).toContain(item.title);
      expect(option.getAttribute('data-params')).toContain(item.slug);
    }

    const activeOption = screen.getByTestId('sprint-ticket-option-TME-101');
    expect(activeOption.getAttribute('aria-current')).toBe('page');
    expect(activeOption.textContent).toContain(
      'challenges:sprint.workstation.currentTicket',
    );

    const inactiveOption = screen.getByTestId('sprint-ticket-option-TME-102');
    expect(inactiveOption.getAttribute('aria-current')).toBeNull();
    expect(inactiveOption.textContent).toContain('challenges:sprint.types.bug_hunt');

    // Release Hub link points to practice hub for this sprint
    const hubLink = screen.getByTestId('sprint-switcher-hub-link');
    expect(hubLink.getAttribute('href')).toBe('/$locale/practice');
    expect(hubLink.textContent).toContain(
      'challenges:sprint.workstation.openReleaseHub',
    );
  });

  it('disables next on ticket 5/5, enables prev link, and supports compact mobile variant', () => {
    const finalSprintMeta: SprintTicketMetadata = {
      ...SPRINT_1_META,
      sprintId: 'kasirkilat-sprint-2',
      sprintTitle: 'KasirKilat Billing & Ops',
      releaseVersion: 'v2.1.0',
      ticketKey: 'KK-205',
      ticketOrder: 5,
    };

    const sprint2Tickets: SprintTicketNavItem[] = [
      {
        slug: 'sprint2-kk-201-invoice-table',
        ticketKey: 'KK-201',
        ticketOrder: 1,
        title: 'Invoice table filter',
        isCompleted: true,
        ticketType: 'manual_to_auto',
      },
      {
        slug: 'sprint2-kk-202-member-confirm-modal',
        ticketKey: 'KK-202',
        ticketOrder: 2,
        title: 'Member confirm modal',
        isCompleted: true,
      },
      {
        slug: 'sprint2-kk-203-tax-upload',
        ticketKey: 'KK-203',
        ticketOrder: 3,
        title: 'Tax file upload',
        isCompleted: true,
      },
      {
        slug: 'sprint2-kk-204-rbac-tab-regression',
        ticketKey: 'KK-204',
        ticketOrder: 4,
        title: 'RBAC tab regression',
        isCompleted: true,
        ticketType: 'bug_hunt',
      },
      {
        slug: 'sprint2-kk-205-team-crud-pom',
        ticketKey: 'KK-205',
        ticketOrder: 5,
        title: 'Team lifecycle POM',
        isCompleted: false,
        ticketType: 'manual_to_auto',
      },
    ];

    render(
      <SprintTicketSwitcher
        sprint={finalSprintMeta}
        currentSlug="sprint2-kk-205-team-crud-pom"
        tickets={sprint2Tickets}
        prevChallenge={{
          slug: 'sprint2-kk-204-rbac-tab-regression',
          title: 'RBAC tab regression',
        }}
        locale="id"
        hasPassed={true}
        guestCompletedSlugs={[]}
        compact={true}
      />,
    );

    const prevControl = screen.getByTestId('sprint-ticket-prev');
    expect(prevControl.tagName).toBe('A');
    expect(prevControl.getAttribute('data-params')).toContain(
      'sprint2-kk-204-rbac-tab-regression',
    );

    const nextControl = screen.getByTestId('sprint-ticket-next');
    expect(nextControl.tagName).toBe('BUTTON');
    expect(nextControl.hasAttribute('disabled')).toBe(true);

    const trigger = screen.getByTestId('sprint-ticket-trigger');
    expect(trigger.textContent).toContain('KK-205');
    expect(trigger.textContent).toContain('5/5');

    const activeOption = screen.getByTestId('sprint-ticket-option-KK-205');
    expect(activeOption.getAttribute('aria-current')).toBe('page');
  });
});
