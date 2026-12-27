import { describe, expect, it } from 'bun:test';
import type { VerificationGate } from '@/lib/content.types';
import type { ExecutionResult } from '@/core/executor/executor.types';
import {
  evaluateVerificationStage,
  isNonTestExecutionFailure,
  runVerificationGate,
} from '@/core/executor/verification-gate';

const redGreenGate: VerificationGate = {
  mode: 'red_green',
  previewToggleEnabled: true,
  stages: [
    {
      id: 'staging-buggy',
      label: 'Staging v1.4.2 (Buggy)',
      shortLabel: 'Staging v1.4.2',
      expectedOutcome: 'fail',
      mismatchMessage: 'False positive on buggy staging build.',
    },
    {
      id: 'pr-patch',
      label: 'PR #42 Patch (Fixed)',
      shortLabel: 'PR #42 Patch',
      expectedOutcome: 'pass',
      mismatchMessage: 'Fix verification failed on PR #42 patch.',
    },
  ],
};

const resilienceGate: VerificationGate = {
  mode: 'resilience_ab',
  previewToggleEnabled: true,
  stages: [
    {
      id: 'build-a',
      label: 'Build A',
      shortLabel: 'Build A',
      expectedOutcome: 'pass',
      mismatchMessage: 'Build A failed.',
    },
    {
      id: 'build-b',
      label: 'Build B',
      shortLabel: 'Build B',
      expectedOutcome: 'pass',
      mismatchMessage: 'Build B broke on regenerated IDs.',
    },
  ],
};

describe('verification-gate', () => {
  it('detects non-test execution failures so broken syntax never counts as bug_caught', () => {
    const strictViolation: ExecutionResult = {
      status: 'FAILED',
      output: 'Strict Mode Error: document is forbidden',
      error: 'Strict Mode Error: document is forbidden',
      executionTime: 10,
      sourceAnalysis: {
        strictViolations: ['document is forbidden'],
        calledMethods: [],
        calledFunctions: [],
        calledMemberCalls: [],
        asyncFunctions: [],
        awaitedFunctionCalls: [],
        awaitedFunctionCallCounts: {},
        functionMethods: {},
        awaitedMemberCalls: [],
        promiseAllFunctionCalls: [],
        constBindings: [],
        typeScriptEvidence: [],
        maxConditionalBranches: 0,
        tryCatchCount: 0,
        forbiddenMethods: [],
        structuralLocatorUsed: false,
        forcedActionUsed: false,
        directDomAccessUsed: false,
        swallowedErrorUsed: false,
      } as unknown as NonNullable<ExecutionResult['sourceAnalysis']>,
    };
    const timeoutResult: ExecutionResult = {
      status: 'TIMEOUT',
      output: 'Process timed out',
      error: 'Process timed out',
      executionTime: 4000,
    };
    const assertionFailure: ExecutionResult = {
      status: 'FAILED',
      output: 'Expected text "Signed up!" but received ""',
      error: 'Expected text "Signed up!" but received ""',
      executionTime: 1000,
    };

    expect(isNonTestExecutionFailure(strictViolation)).toBe(true);
    expect(isNonTestExecutionFailure(timeoutResult)).toBe(true);
    expect(isNonTestExecutionFailure(assertionFailure)).toBe(false);
  });

  it('rejects red_green false positive when test passes on buggy staging', async () => {
    const output = await runVerificationGate({
      code: 'test("no assert", async () => {});',
      gate: redGreenGate,
      baseHtml: '<div></div>',
      runner: () =>
        Promise.resolve({
          status: 'PASSED',
          output: 'Passed',
          executionTime: 25,
          assertionCount: 0,
        }),
    });

    expect(output.summary.passed).toBe(false);
    expect(output.summary.stages[0]?.statusBadge).toBe('false_positive');
    expect(output.summary.stages[0]?.passed).toBe(false);
  });

  it('rejects red_green syntax/strict error on buggy staging as syntax_error', () => {
    const evaluated = evaluateVerificationStage(
      redGreenGate.stages[0]!,
      'red_green',
      {
        status: 'ERROR',
        output: 'SyntaxError: Unexpected token',
        error: 'SyntaxError: Unexpected token',
        executionTime: 5,
      },
    );

    expect(evaluated.passed).toBe(false);
    expect(evaluated.statusBadge).toBe('syntax_error');
  });

  it('passes red_green when buggy staging fails assertion and PR patch passes with assertion', async () => {
    let callCount = 0;
    const output = await runVerificationGate({
      code: "await expect(page.getByRole('status')).toHaveText('Signed up!');",
      gate: redGreenGate,
      baseHtml: '<div></div>',
      runner: () => {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            status: 'FAILED',
            output: 'Expected "Signed up!", received ""',
            error: 'Expected "Signed up!", received ""',
            executionTime: 1005,
            assertionCount: 1,
          });
        }
        return Promise.resolve({
          status: 'PASSED',
          output: 'OK',
          executionTime: 60,
          assertionCount: 1,
          finalHtmlSnapshot: '<div role="status">Signed up!</div>',
        });
      },
    });

    expect(output.summary.passed).toBe(true);
    expect(output.summary.stages[0]?.statusBadge).toBe('bug_caught');
    expect(output.summary.stages[0]?.passed).toBe(true);
    expect(output.summary.stages[1]?.statusBadge).toBe('verified');
    expect(output.summary.stages[1]?.passed).toBe(true);
    expect(output.snapshotHtml).toBe('<div role="status">Signed up!</div>');
  });

  it('fails resilience_ab when Build A passes but Build B breaks', async () => {
    let callCount = 0;
    const output = await runVerificationGate({
      code: "await page.locator('#u-x8f3').fill('a');",
      gate: resilienceGate,
      baseHtml: '<div></div>',
      runner: () => {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            status: 'PASSED',
            output: 'OK',
            executionTime: 40,
            assertionCount: 1,
          });
        }
        return Promise.resolve({
          status: 'FAILED',
          output: 'Element #u-x8f3 not found',
          error: 'Element #u-x8f3 not found',
          executionTime: 1002,
          assertionCount: 0,
        });
      },
    });

    expect(output.summary.passed).toBe(false);
    expect(output.summary.stages[0]?.statusBadge).toBe('build_passed');
    expect(output.summary.stages[1]?.statusBadge).toBe('build_broken');
  });

  it('passes resilience_ab when both Build A and Build B pass with assertions', async () => {
    const output = await runVerificationGate({
      code: "await page.getByLabel('Email').fill('a');",
      gate: resilienceGate,
      baseHtml: '<div></div>',
      runner: () =>
        Promise.resolve({
          status: 'PASSED',
          output: 'OK',
          executionTime: 50,
          assertionCount: 1,
        }),
    });

    expect(output.summary.passed).toBe(true);
    expect(output.summary.stages[0]?.statusBadge).toBe('build_passed');
    expect(output.summary.stages[1]?.statusBadge).toBe('build_passed');
  });
});
