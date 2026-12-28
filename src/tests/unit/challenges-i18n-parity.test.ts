import { describe, expect, it } from 'bun:test';
import i18n from '@/lib/i18n';
import enChallenges from '@/lib/i18n/resources/en/challenges.json';
import idChallenges from '@/lib/i18n/resources/id/challenges.json';

function flattenLeaves(
  obj: Record<string, unknown>,
  prefix = '',
  out = new Map<string, string>(),
): Map<string, string> {
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nested = value as Record<string, unknown>;
      expect(
        Object.keys(nested).length,
        `Empty nested object at ${fullKey}`,
      ).toBeGreaterThan(0);
      flattenLeaves(nested, fullKey, out);
    } else {
      expect(typeof value, `Expected string leaf at ${fullKey}`).toBe('string');
      out.set(fullKey, value as string);
    }
  }
  return out;
}

function extractPlaceholders(value: string): string[] {
  const matches = Array.from(value.matchAll(/\{\{(\w+)\}\}/g));
  return matches
    .map((match) => match[1])
    .filter((name): name is string => name !== undefined)
    .sort();
}

const REQUIRED_CANONICAL_CONTRACTS: ReadonlyArray<
  readonly [string, readonly string[]]
> = [
  ['sprint.workstation.tabs.console', []],
  ['hints.showSolution', []],
  ['hints.solutionTitle', []],
  ['hints.applySolution', []],
  ['sprint.workstation.briefShort', []],
  ['sprint.workstation.tipsShort', []],
  ['sprint.workstation.artifacts', []],
  ['sprint.workstation.openFile', ['file']],
  ['sprint.workstation.switcherHeading', []],
  ['sprint.workstation.switcherProgress', ['completed', 'total']],
  ['sprint.workstation.currentTicket', []],
  ['sprint.workstation.openReleaseHub', ['version']],
  ['sprint.workstation.prevTicket', []],
  ['sprint.workstation.nextTicket', []],
  ['sprint.workstation.rerunPlaywright', []],
  ['sprint.workstation.nextTicketShort', ['key']],
  ['sprint.workstation.signoffShort', []],
  ['sprint.workstation.acceptanceProgress', ['done', 'total']],
  ['sprint.workstation.copyBranch', []],
  ['sprint.workstation.branchCopied', []],
  ['sprint.ide.sourceMenu', []],
  ['sprint.ide.artifactsGroup', []],
  ['sprint.ide.appHtmlGroup', []],
  ['sprint.ide.toggleWrap', []],
  ['sprint.ide.closeTab', ['file']],
  ['sprint.ide.readOnlyBanner', []],
  ['sprint.dock.assertionsSummary', ['passed', 'total']],
  ['sprint.dock.stepsSummary', ['passed', 'total']],
  ['sprint.dock.requestsSummary', ['count']],
  ['sprint.dock.inspectAllSteps', ['count']],
  ['sprint.dock.jumpToTrace', []],
  ['sprint.dock.pendingChecks', []],
  ['sprint.dock.runShortcutHint', []],
  ['sprint.dock.failingStep', []],
  ['sprint.dock.verifiedAssertions', []],
  ['sprint.dock.networkMethod', []],
  ['sprint.dock.networkStatus', []],
  ['sprint.dock.networkPath', []],
  ['sprint.dock.networkSource', []],
  ['sprint.dock.networkPayload', []],
  ['sprint.dock.copy', []],
  ['sprint.dock.dismiss', []],
  ['sprint.preview.liveMode', []],
  ['sprint.preview.exitSnapshot', []],
  ['sprint.preview.pickingHint', []],
  ['sprint.preview.routeTooltip', ['route', 'url']],
  ['console.emptyTitle', []],
  ['console.emptyHint', []],
  ['console.entryCount_one', ['count']],
  ['console.entryCount_other', ['count']],
  ['console.clear', []],
];

describe('challenges.json EN/ID i18n parity', () => {
  const enLeaves = flattenLeaves(enChallenges as Record<string, unknown>);
  const idLeaves = flattenLeaves(idChallenges as Record<string, unknown>);

  it('maintains exact 1:1 flattened leaf key parity between EN and ID', () => {
    const enKeys = [...enLeaves.keys()].sort();
    const idKeys = [...idLeaves.keys()].sort();
    const enOnly = enKeys.filter((key) => !idLeaves.has(key));
    const idOnly = idKeys.filter((key) => !enLeaves.has(key));

    expect(enOnly).toEqual([]);
    expect(idOnly).toEqual([]);
    expect(enKeys).toEqual(idKeys);
    expect(enKeys.length).toBeGreaterThanOrEqual(389);
  });

  it('ensures every leaf value in EN and ID is non-empty with matching balanced {{placeholders}}', () => {
    for (const [key, enVal] of enLeaves.entries()) {
      const idVal = idLeaves.get(key) ?? '';

      expect(enVal.trim().length, `Empty EN leaf: ${key}`).toBeGreaterThan(0);
      expect(idVal.trim().length, `Empty ID leaf: ${key}`).toBeGreaterThan(0);

      const enPlaceholders = extractPlaceholders(enVal);
      const idPlaceholders = extractPlaceholders(idVal);
      expect(idPlaceholders, `Placeholder mismatch for ${key}`).toEqual(
        enPlaceholders,
      );

      expect(
        enVal.split('{{').length - 1,
        `Unbalanced mustache in EN ${key}`,
      ).toBe(enPlaceholders.length);
      expect(
        enVal.split('}}').length - 1,
        `Unbalanced closing mustache in EN ${key}`,
      ).toBe(enPlaceholders.length);
      expect(
        idVal.split('{{').length - 1,
        `Unbalanced mustache in ID ${key}`,
      ).toBe(idPlaceholders.length);
      expect(
        idVal.split('}}').length - 1,
        `Unbalanced closing mustache in ID ${key}`,
      ).toBe(idPlaceholders.length);
    }
  });

  it('includes all required M1 canonical workstation, dock, IDE, preview, console, and hints keys', () => {
    expect(REQUIRED_CANONICAL_CONTRACTS).toHaveLength(51);

    for (const [key, expectedPlaceholders] of REQUIRED_CANONICAL_CONTRACTS) {
      expect(enLeaves.has(key), `EN missing required key: ${key}`).toBe(true);
      expect(idLeaves.has(key), `ID missing required key: ${key}`).toBe(true);
      expect(
        extractPlaceholders(enLeaves.get(key) ?? ''),
        `EN placeholders for ${key}`,
      ).toEqual([...expectedPlaceholders]);
      expect(
        extractPlaceholders(idLeaves.get(key) ?? ''),
        `ID placeholders for ${key}`,
      ).toEqual([...expectedPlaceholders]);
    }
  });

  it('keeps DevTools workstation dock tab labels consistent ("Console", not "Konsol") in both EN and ID', () => {
    expect(enLeaves.get('sprint.workstation.tabs.checks')).toBe('CI Checks');
    expect(idLeaves.get('sprint.workstation.tabs.checks')).toBe('CI Checks');
    expect(enLeaves.get('sprint.workstation.tabs.trace')).toBe('Step Trace');
    expect(idLeaves.get('sprint.workstation.tabs.trace')).toBe('Step Trace');
    expect(enLeaves.get('sprint.workstation.tabs.network')).toBe('Network');
    expect(idLeaves.get('sprint.workstation.tabs.network')).toBe('Network');
    expect(enLeaves.get('sprint.workstation.tabs.console')).toBe('Console');
    expect(idLeaves.get('sprint.workstation.tabs.console')).toBe('Console');
  });

  it('resolves console.entryCount pluralization and key interpolations cleanly at runtime in EN and ID', () => {
    expect(
      i18n.t('challenges:console.entryCount', { lng: 'en', count: 0 }),
    ).toBe('0 entries');
    expect(
      i18n.t('challenges:console.entryCount', { lng: 'en', count: 1 }),
    ).toBe('1 entry');
    expect(
      i18n.t('challenges:console.entryCount', { lng: 'en', count: 5 }),
    ).toBe('5 entries');

    expect(
      i18n.t('challenges:console.entryCount', { lng: 'id', count: 0 }),
    ).toBe('0 entri');
    expect(
      i18n.t('challenges:console.entryCount', { lng: 'id', count: 1 }),
    ).toBe('1 entri');
    expect(
      i18n.t('challenges:console.entryCount', { lng: 'id', count: 5 }),
    ).toBe('5 entri');

    for (const lng of ['en', 'id'] as const) {
      const hubText = i18n.t('challenges:sprint.workstation.openReleaseHub', {
        lng,
        version: 'v1.4.3',
      });
      const assertionsText = i18n.t(
        'challenges:sprint.dock.assertionsSummary',
        { lng, passed: 4, total: 4 },
      );
      const tooltipText = i18n.t('challenges:sprint.preview.routeTooltip', {
        lng,
        url: 'staging.tokomeerkat.id/cart',
        route: '/app/cart.html',
      });

      expect(hubText).toContain('v1.4.3');
      expect(hubText).not.toContain('{{');
      expect(assertionsText).toContain('4/4');
      expect(assertionsText).not.toContain('{{');
      expect(tooltipText).toContain('staging.tokomeerkat.id/cart');
      expect(tooltipText).toContain('/app/cart.html');
      expect(tooltipText).not.toContain('{{');
    }
  });

  it('preserves QA-owned realistic copy with zero PM/BE persona leaks across sprint, hints, and console keys', () => {
    const forbiddenPersonaPattern = /\b(product manager|backend engineer)\b/i;

    for (const [locale, leaves] of [
      ['en', enLeaves],
      ['id', idLeaves],
    ] as const) {
      for (const [key, value] of leaves.entries()) {
        if (
          key.startsWith('sprint.') ||
          key.startsWith('hints.') ||
          key.startsWith('console.')
        ) {
          expect(
            forbiddenPersonaPattern.test(value),
            `Unexpected PM/BE persona leak in ${locale}:${key} -> ${value}`,
          ).toBe(false);
        }
      }
    }
  });
});
