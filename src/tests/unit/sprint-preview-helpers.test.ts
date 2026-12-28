import { describe, expect, it } from 'bun:test';
import e2eTier from '../../../content/challenges/e2e.json';
import sprint2Tier from '../../../content/challenges/sprints/sprint-2-kasirkilat.json';
import sprint3Tier from '../../../content/challenges/sprints/sprint-3-dompetnusa.json';
import {
  formatPreviewDisplayUrl,
  resolvePreviewConfig,
} from '@/components/challenges/sprint/sprint-preview-helpers';
import { getInitialVfsPath } from '@/components/challenges/playground/use-playground-state';
import type { Challenge } from '@/components/challenges/playground/types';
import type {
  ChallengeDefinition,
  SprintTicketMetadata,
  VerificationGate,
} from '@/lib/content.types';
import { omitUndefined } from '@/lib/omit-undefined';
import { createChallenge } from '@/tests/fixtures/playground';

function toRuntimeSprintChallenge(def: ChallengeDefinition): Challenge {
  const sprint: SprintTicketMetadata | undefined = def.sprint
    ? {
        sprintId: def.sprint.sprintId,
        sprintTitle: def.sprint.sprintTitle.en,
        releaseVersion: def.sprint.releaseVersion,
        ticketKey: def.sprint.ticketKey,
        ticketOrder: def.sprint.ticketOrder,
        ticketType: def.sprint.ticketType,
        severity: def.sprint.severity,
        environmentLabel: def.sprint.environmentLabel,
        branchName: def.sprint.branchName,
        reporter: def.sprint.reporter,
        contextNote: def.sprint.contextNote.en,
        reproSteps: def.sprint.reproSteps.en,
        acceptanceCriteria: def.sprint.acceptanceCriteria.en,
        passNote: def.sprint.passNote.en,
        ...omitUndefined({
          sprintSubtitle: def.sprint.sprintSubtitle?.en,
          sprintLevel: def.sprint.sprintLevel,
          prNumber: def.sprint.prNumber,
          failureLog: def.sprint.failureLog,
        }),
      }
    : undefined;

  const verificationGate: VerificationGate | undefined = def.verificationGate
    ? {
        mode: def.verificationGate.mode,
        ...omitUndefined({
          previewToggleEnabled: def.verificationGate.previewToggleEnabled,
        }),
        stages: def.verificationGate.stages.map((stage) => ({
          id: stage.id,
          label: stage.label.en,
          shortLabel: stage.shortLabel.en,
          expectedOutcome: stage.expectedOutcome,
          mismatchMessage: stage.mismatchMessage.en,
          ...omitUndefined({
            urlPath: stage.urlPath,
            htmlContent: stage.htmlContent,
            files: stage.files,
          }),
        })),
      }
    : undefined;

  return createChallenge({
    id: def.slug,
    slug: def.slug,
    title: def.title.en,
    description: def.description.en,
    type: def.type,
    category: def.category,
    starterCode: def.starterCode ?? '',
    ...omitUndefined({
      htmlContent: def.htmlContent,
      files: def.files,
      editableFiles: def.editableFiles,
      sprint,
      verificationGate,
    }),
  });
}

const rawDefinitions = [
  ...(e2eTier.challenges as ChallengeDefinition[]),
  ...(sprint2Tier.challenges as ChallengeDefinition[]),
  ...(sprint3Tier.challenges as ChallengeDefinition[]),
];

const sprintChallenges: Challenge[] = rawDefinitions
  .filter((def) => Boolean(def.sprint))
  .map(toRuntimeSprintChallenge);

function requireSprintTicket(ticketKey: string): Challenge {
  const found = sprintChallenges.find(
    (item) => item.sprint?.ticketKey === ticketKey,
  );
  if (!found) {
    throw new Error(`Expected sprint ticket ${ticketKey} to exist in catalog`);
  }
  return found;
}

describe('getInitialVfsPath', () => {
  it('prefers /app/index.html, then /index.html, then first .html file', () => {
    expect(
      getInitialVfsPath(
        createChallenge({
          files: {
            '/tests/spec.ts': '',
            '/index.html': '<h1>Root</h1>',
            '/app/index.html': '<h1>App Index</h1>',
            '/app/cart.html': '<h1>Cart</h1>',
          },
        }),
      ),
    ).toBe('/app/index.html');

    expect(
      getInitialVfsPath(
        createChallenge({
          files: {
            '/tests/spec.ts': '',
            '/app/products.html': '<h1>Products</h1>',
            '/index.html': '<h1>Root</h1>',
          },
        }),
      ),
    ).toBe('/index.html');

    expect(getInitialVfsPath(requireSprintTicket('TME-101'))).toBe(
      '/app/products.html',
    );
    expect(getInitialVfsPath(requireSprintTicket('TME-103'))).toBe(
      '/app/login.html',
    );
  });

  it('falls back to verificationGate stage 0 files and safely returns /index.html when no HTML exists', () => {
    expect(
      getInitialVfsPath(
        createChallenge({
          verificationGate: {
            mode: 'red_green',
            stages: [
              {
                id: 'stage-0',
                label: 'Stage 0',
                shortLabel: 'Stage 0',
                expectedOutcome: 'fail',
                mismatchMessage: 'mismatch',
                files: { '/app/settings.html': '<h1>Settings</h1>' },
              },
            ],
          },
        }),
      ),
    ).toBe('/app/settings.html');

    expect(
      getInitialVfsPath(
        createChallenge({
          files: { '/index.js': 'console.log(1);', '/PR-39.diff': 'diff' },
        }),
      ),
    ).toBe('/index.html');

    expect(getInitialVfsPath(createChallenge({ files: {} }))).toBe(
      '/index.html',
    );
    expect(getInitialVfsPath(createChallenge())).toBe('/index.html');
  });
});

describe('formatPreviewDisplayUrl', () => {
  it('maps TME-101 initial and navigated VFS routes cleanly', () => {
    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.tokomeerkat.id/products',
        effectivePath: '/app/products.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/products');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.tokomeerkat.id/products',
        effectivePath: '/app/cart.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/cart');
  });

  it('strips flow arrow suffixes on TME-105 and maps multi-page checkout routes', () => {
    const environmentLabel = 'staging.tokomeerkat.id/products → /checkout';
    expect(
      formatPreviewDisplayUrl({
        environmentLabel,
        effectivePath: '/app/products.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/products');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel,
        effectivePath: '/app/cart.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/cart');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel,
        effectivePath: '/app/checkout.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/checkout');
  });

  it('inherits host from environmentLabel for bare stageUrlPath values (KK-204 & DN-304)', () => {
    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.kasirkilat.id/settings',
        stageUrlPath: '/app/settings.html',
        effectivePath: '/app/settings.html',
        initialPath: '/app/settings.html',
      }),
    ).toBe('staging.kasirkilat.id/settings');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.dompetnusa.id/login',
        stageUrlPath: '/app/login.html',
        effectivePath: '/app/login.html',
        initialPath: '/app/login.html',
      }),
    ).toBe('staging.dompetnusa.id/login');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.dompetnusa.id/login',
        stageUrlPath: '/app/login.html',
        effectivePath: '/app/wallet.html',
        initialPath: '/app/login.html',
      }),
    ).toBe('staging.dompetnusa.id/wallet');
  });

  it('preserves custom default paths on initial page and handles edge cases cleanly', () => {
    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.tokomeerkat.id/orders/TME-8821',
        effectivePath: '/app/order-tracking.html',
        initialPath: '/app/order-tracking.html',
      }),
    ).toBe('staging.tokomeerkat.id/orders/TME-8821');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'ci.dompetnusa.id/flake-tracker',
        effectivePath: '/app/transactions.html',
        initialPath: '/app/transactions.html',
      }),
    ).toBe('ci.dompetnusa.id/flake-tracker');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.tokomeerkat.id/products',
        effectivePath: 'about:blank',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/products');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'https://staging.tokomeerkat.id/products',
        effectivePath: '/app/cart.html?promo=SAVE10#summary',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/cart?promo=SAVE10#summary');

    expect(
      formatPreviewDisplayUrl({
        environmentLabel: 'staging.tokomeerkat.id/products',
        effectivePath: '/app/index.html',
        initialPath: '/app/products.html',
      }),
    ).toBe('staging.tokomeerkat.id/');

    expect(
      formatPreviewDisplayUrl({
        effectivePath: '/app/cart.html',
        initialPath: '/app/products.html',
      }),
    ).toBeUndefined();
  });
});

describe('resolvePreviewConfig', () => {
  it('resolves realistic initial displayUrl across all 15 real sprint tickets', () => {
    expect(sprintChallenges).toHaveLength(15);

    const expectedInitialUrls: Record<string, string> = {
      'TME-101': 'staging.tokomeerkat.id/products',
      'TME-102': 'staging.tokomeerkat.id/checkout',
      'TME-103': 'build-a.tokomeerkat.id/login',
      'TME-104': 'staging.tokomeerkat.id/orders/TME-8821',
      'TME-105': 'staging.tokomeerkat.id/products',
      'KK-201': 'staging.kasirkilat.id/invoices',
      'KK-202': 'staging.kasirkilat.id/team',
      'KK-203': 'staging.kasirkilat.id/compliance',
      'KK-204': 'staging.kasirkilat.id/settings',
      'KK-205': 'staging.kasirkilat.id/team-directory',
      'DN-301': 'staging.dompetnusa.id/transfer-3ds',
      'DN-302': 'staging.dompetnusa.id/transfers',
      'DN-303': 'ci.dompetnusa.id/flake-tracker',
      'DN-304': 'staging.dompetnusa.id/login',
      'DN-305': 'staging.dompetnusa.id/disputes',
    };

    for (const ticket of sprintChallenges) {
      const key = ticket.sprint?.ticketKey ?? '';
      const initialPath = getInitialVfsPath(ticket);
      const resolved = resolvePreviewConfig(ticket, initialPath, null);

      expect(resolved.displayUrl).toBe(expectedInitialUrls[key]);
      expect(resolved.displayUrl).not.toContain('→');
      expect(resolved.displayUrl).not.toContain('.html');
      expect(resolved.displayUrl).not.toContain('/app/');
      expect(resolved.resolvedVfsPath).toBe(initialPath);
      expect(resolved.htmlContent.length).toBeGreaterThan(10);
    }
  });

  it('resolves all 8 verification gate stages across TME-102, TME-103, KK-204, and DN-304', () => {
    const stageChecks: Array<{
      ticketKey: string;
      stageId: string;
      path: string;
      expectedUrl: string;
    }> = [
      {
        ticketKey: 'TME-102',
        stageId: 'staging-buggy',
        path: '/app/checkout.html',
        expectedUrl: 'staging.tokomeerkat.id/checkout',
      },
      {
        ticketKey: 'TME-102',
        stageId: 'pr-patch',
        path: '/app/checkout.html',
        expectedUrl: 'pr-42.tokomeerkat.id/checkout',
      },
      {
        ticketKey: 'TME-103',
        stageId: 'build-a',
        path: '/app/login.html',
        expectedUrl: 'build-a.tokomeerkat.id/login',
      },
      {
        ticketKey: 'TME-103',
        stageId: 'build-b',
        path: '/app/login.html',
        expectedUrl: 'build-b.tokomeerkat.id/login',
      },
      {
        ticketKey: 'KK-204',
        stageId: 'staging-v210',
        path: '/app/settings.html',
        expectedUrl: 'staging.kasirkilat.id/settings',
      },
      {
        ticketKey: 'KK-204',
        stageId: 'hotfix-v211',
        path: '/app/settings.html',
        expectedUrl: 'staging.kasirkilat.id/settings',
      },
      {
        ticketKey: 'DN-304',
        stageId: 'staging-v302',
        path: '/app/login.html',
        expectedUrl: 'staging.dompetnusa.id/login',
      },
      {
        ticketKey: 'DN-304',
        stageId: 'hotfix-v303',
        path: '/app/login.html',
        expectedUrl: 'staging.dompetnusa.id/login',
      },
    ];

    expect(stageChecks).toHaveLength(8);
    for (const check of stageChecks) {
      const ticket = requireSprintTicket(check.ticketKey);
      const resolved = resolvePreviewConfig(ticket, check.path, check.stageId);
      expect(resolved.displayUrl).toBe(check.expectedUrl);
      expect(resolved.activeStage?.id).toBe(check.stageId);
      expect(resolved.activeEnvironmentId).toBe(check.stageId);
      expect(resolved.environments).toHaveLength(2);
      expect(resolved.environmentOptions).toEqual(resolved.environments);
    }
  });

  it('tracks snapshot URL and stageId while active and restores live page when exited', () => {
    const tme101 = requireSprintTicket('TME-101');
    const tme101Snapshot = resolvePreviewConfig(
      tme101,
      '/app/products.html',
      null,
      { active: true, url: '/app/cart.html', stageId: null },
    );
    expect(tme101Snapshot.displayUrl).toBe('staging.tokomeerkat.id/cart');
    expect(tme101Snapshot.resolvedVfsPath).toBe('/app/cart.html');

    const tme101Live = resolvePreviewConfig(
      tme101,
      '/app/products.html',
      null,
      { active: false, url: '/app/cart.html', stageId: null },
    );
    expect(tme101Live.displayUrl).toBe('staging.tokomeerkat.id/products');
    expect(tme101Live.resolvedVfsPath).toBe('/app/products.html');

    const tme103 = requireSprintTicket('TME-103');
    const tme103Snapshot = resolvePreviewConfig(
      tme103,
      '/app/login.html',
      'build-a',
      { active: true, url: '/app/dashboard.html', stageId: 'build-b' },
    );
    expect(tme103Snapshot.displayUrl).toBe('build-b.tokomeerkat.id/dashboard');
    expect(tme103Snapshot.resolvedVfsPath).toBe('/app/dashboard.html');
    expect(tme103Snapshot.activeStage?.id).toBe('build-b');
    expect(tme103Snapshot.activeEnvironmentId).toBe('build-b');

    const tme102 = requireSprintTicket('TME-102');
    const tme102Snapshot = resolvePreviewConfig(
      tme102,
      '/app/checkout.html',
      'staging-buggy',
      { active: true, url: '/app/checkout.html', stageId: 'pr-patch' },
    );
    expect(tme102Snapshot.displayUrl).toBe('pr-42.tokomeerkat.id/checkout');
    expect(tme102Snapshot.activeStage?.id).toBe('pr-patch');
    expect(tme102Snapshot.activeEnvironmentId).toBe('pr-patch');

    const dn304 = requireSprintTicket('DN-304');
    const dn304Snapshot = resolvePreviewConfig(
      dn304,
      '/app/login.html',
      'staging-v302',
      { active: true, url: '/app/wallet.html', stageId: 'hotfix-v303' },
    );
    expect(dn304Snapshot.displayUrl).toBe('staging.dompetnusa.id/wallet');
    expect(dn304Snapshot.resolvedVfsPath).toBe('/app/wallet.html');
    expect(dn304Snapshot.activeStage?.id).toBe('hotfix-v303');
  });

  it('keeps displayUrl undefined for non-sprint Skill Drills', () => {
    const drill = createChallenge({
      slug: 'pw-first-test',
      type: 'PLAYWRIGHT',
      files: {
        '/app/products.html': '<h1>Products</h1>',
        '/app/cart.html': '<h1>Your Cart</h1>',
      },
    });

    const live = resolvePreviewConfig(drill, '/app/products.html', null);
    expect(live.displayUrl).toBeUndefined();
    expect(live.resolvedVfsPath).toBe('/app/products.html');

    const snapshot = resolvePreviewConfig(drill, '/app/products.html', null, {
      active: true,
      url: '/app/cart.html',
      stageId: null,
    });
    expect(snapshot.displayUrl).toBeUndefined();
    expect(snapshot.resolvedVfsPath).toBe('/app/cart.html');
    expect(snapshot.htmlContent).toContain('Your Cart');
  });
});
