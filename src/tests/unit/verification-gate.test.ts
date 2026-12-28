import { describe, expect, it } from 'bun:test';
import type { VerificationGate } from '@/lib/content.types';
import type { ExecutionResult } from '@/core/executor/executor.types';
import { executePlaywrightCode } from '@/core/executor/iframe-executor';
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

  it('aligns red_green snapshotUrl and snapshotStageId to the pass stage when both stages run', async () => {
    let callCount = 0;
    const output = await runVerificationGate({
      code: "test('rejects expired promo', async ({ page }) => {});",
      gate: redGreenGate,
      baseHtml: '<div></div>',
      runner: () => {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            status: 'FAILED',
            output: 'Expected "Expired", received "Applied"',
            error: 'Expected "Expired", received "Applied"',
            executionTime: 100,
            assertionCount: 1,
            finalHtmlSnapshot: '<div>Buggy Staging</div>',
            finalUrl: '/app/checkout.html',
            testNames: ['rejects expired promo'],
          });
        }
        return Promise.resolve({
          status: 'PASSED',
          output: 'OK',
          executionTime: 55,
          assertionCount: 1,
          finalHtmlSnapshot: '<div>Fixed PR Patch</div>',
          finalUrl: '/app/checkout.html',
          testNames: ['rejects expired promo'],
        });
      },
    });

    expect(output.summary.passed).toBe(true);
    expect(output.snapshotHtml).toBe('<div>Fixed PR Patch</div>');
    expect(output.snapshotUrl).toBe('/app/checkout.html');
    expect(output.snapshotStageId).toBe('pr-patch');
    expect(output.primaryResult.testNames).toEqual(['rejects expired promo']);
  });

  it('aligns red_green snapshot metadata to pass stage on stage-1 failure and falls back to stage 0 when no pass stage exists', async () => {
    let callCount = 0;
    const stage1FailOutput = await runVerificationGate({
      code: "test('wallet persists across reload', async ({ page }) => {});",
      gate: redGreenGate,
      baseHtml: '<div></div>',
      runner: () => {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            status: 'FAILED',
            output: 'Expected wallet balance',
            error: 'Expected wallet balance',
            executionTime: 90,
            assertionCount: 1,
            finalHtmlSnapshot: '<div>Stage 0 Login</div>',
            finalUrl: '/app/login.html',
          });
        }
        return Promise.resolve({
          status: 'FAILED',
          output: 'Expected updated balance',
          error: 'Expected updated balance',
          executionTime: 120,
          assertionCount: 1,
          finalHtmlSnapshot: '<div>Stage 1 Wallet</div>',
          finalUrl: '/app/wallet.html',
        });
      },
    });

    expect(stage1FailOutput.summary.passed).toBe(false);
    expect(stage1FailOutput.snapshotStageId).toBe('pr-patch');
    expect(stage1FailOutput.snapshotUrl).toBe('/app/wallet.html');
    expect(stage1FailOutput.snapshotHtml).toBe('<div>Stage 1 Wallet</div>');

    const failOnlyGate: VerificationGate = {
      mode: 'red_green',
      stages: [redGreenGate.stages[0]!],
    };
    const failOnlyOutput = await runVerificationGate({
      code: "test('false positive', async () => {});",
      gate: failOnlyGate,
      baseHtml: '<div></div>',
      runner: () =>
        Promise.resolve({
          status: 'PASSED',
          output: 'OK',
          executionTime: 25,
          assertionCount: 1,
          finalHtmlSnapshot: '<div>Buggy Only</div>',
          finalUrl: '/app/checkout.html',
        }),
    });

    expect(failOnlyOutput.summary.passed).toBe(false);
    expect(failOnlyOutput.snapshotStageId).toBe('staging-buggy');
    expect(failOnlyOutput.snapshotUrl).toBe('/app/checkout.html');
    expect(failOnlyOutput.snapshotHtml).toBe('<div>Buggy Only</div>');
  });

  it('aligns resilience_ab snapshot to last pass stage when all pass and to first failed stage on failure', async () => {
    let passCall = 0;
    const bothPass = await runVerificationGate({
      code: "test('resilient login', async () => {});",
      gate: resilienceGate,
      baseHtml: '<div></div>',
      runner: () => {
        passCall += 1;
        return Promise.resolve(
          passCall === 1
            ? {
                status: 'PASSED',
                output: 'OK',
                executionTime: 40,
                assertionCount: 1,
                finalHtmlSnapshot: '<div>Build A Dashboard</div>',
                finalUrl: '/app/dashboard.html',
              }
            : {
                status: 'PASSED',
                output: 'OK',
                executionTime: 45,
                assertionCount: 1,
                finalHtmlSnapshot: '<div>Build B Dashboard</div>',
                finalUrl: '/app/dashboard.html',
              },
        );
      },
    });

    expect(bothPass.summary.passed).toBe(true);
    expect(bothPass.snapshotStageId).toBe('build-b');
    expect(bothPass.snapshotHtml).toBe('<div>Build B Dashboard</div>');
    expect(bothPass.snapshotUrl).toBe('/app/dashboard.html');

    let buildBFailCall = 0;
    const buildBFail = await runVerificationGate({
      code: "test('resilient login', async () => {});",
      gate: resilienceGate,
      baseHtml: '<div></div>',
      runner: () => {
        buildBFailCall += 1;
        return Promise.resolve(
          buildBFailCall === 1
            ? {
                status: 'PASSED',
                output: 'OK',
                executionTime: 40,
                assertionCount: 1,
                finalHtmlSnapshot: '<div>Build A Dashboard</div>',
                finalUrl: '/app/dashboard.html',
              }
            : {
                status: 'FAILED',
                output: 'Locator failed on Build B',
                error: 'Locator failed on Build B',
                executionTime: 100,
                assertionCount: 0,
                finalHtmlSnapshot: '<div>Build B Login</div>',
                finalUrl: '/app/login.html',
              },
        );
      },
    });

    expect(buildBFail.summary.passed).toBe(false);
    expect(buildBFail.snapshotStageId).toBe('build-b');
    expect(buildBFail.snapshotHtml).toBe('<div>Build B Login</div>');
    expect(buildBFail.snapshotUrl).toBe('/app/login.html');

    let buildAFailCall = 0;
    const buildAFail = await runVerificationGate({
      code: "test('resilient login', async () => {});",
      gate: resilienceGate,
      baseHtml: '<div></div>',
      runner: () => {
        buildAFailCall += 1;
        return Promise.resolve(
          buildAFailCall === 1
            ? {
                status: 'FAILED',
                output: 'Locator failed on Build A',
                error: 'Locator failed on Build A',
                executionTime: 100,
                assertionCount: 0,
                finalHtmlSnapshot: '<div>Build A Login</div>',
                finalUrl: '/app/login.html',
              }
            : {
                status: 'PASSED',
                output: 'OK',
                executionTime: 40,
                assertionCount: 1,
                finalHtmlSnapshot: '<div>Build B Dashboard</div>',
                finalUrl: '/app/dashboard.html',
              },
        );
      },
    });

    expect(buildAFail.summary.passed).toBe(false);
    expect(buildAFail.snapshotStageId).toBe('build-a');
    expect(buildAFail.snapshotHtml).toBe('<div>Build A Login</div>');
    expect(buildAFail.snapshotUrl).toBe('/app/login.html');
  });

  it('omits optional snapshot keys when no stages are configured', async () => {
    const output = await runVerificationGate({
      code: 'await expect(page).toHaveTitle("Test");',
      gate: { mode: 'red_green', stages: [] },
      baseHtml: '<div></div>',
    });

    expect('snapshotHtml' in output).toBe(false);
    expect('snapshotUrl' in output).toBe(false);
    expect('snapshotStageId' in output).toBe(false);
  });

  it('captures finalUrl and testNames from real executePlaywrightCode runs across pass, soft failure, and error paths', async () => {
    const vfsFiles = {
      '/app/products.html':
        '<h1>Products</h1><a href="/app/cart.html">Go to Cart</a>',
      '/app/cart.html': '<h1>Your Cart</h1>',
    };

    const passed = await executePlaywrightCode(
      `
        test('navigates from catalog to cart', async ({ page }) => {
          await page.goto('/app/products.html');
          await page.getByRole('link', { name: 'Go to Cart' }).click();
          await expect(page.getByRole('heading', { name: 'Your Cart' })).toBeVisible();
        });
      `,
      vfsFiles['/app/products.html'],
      { files: vfsFiles, timeout: 4000, actionTimeout: 1000, assertionTimeout: 1000 },
    );

    expect(passed.status).toBe('PASSED');
    expect(passed.finalUrl).toBe('/app/cart.html');
    expect(passed.testNames).toEqual(['navigates from catalog to cart']);

    const failed = await executePlaywrightCode(
      `
        test('fails after navigation', async ({ page }) => {
          await page.goto('/app/cart.html');
          throw new Error('Expected subtotal mismatch');
        });
      `,
      vfsFiles['/app/products.html'],
      { files: vfsFiles, timeout: 4000, actionTimeout: 1000, assertionTimeout: 1000 },
    );

    expect(failed.status).toBe('FAILED');
    expect(failed.finalUrl).toBe('/app/cart.html');
    expect(failed.testNames).toEqual(['fails after navigation']);

    const softFailed = await executePlaywrightCode(
      `
        test('soft assertion check', async ({ page }) => {
          await page.goto('/app/cart.html');
          expect.soft(1).toBe(2);
        });
      `,
      vfsFiles['/app/products.html'],
      { files: vfsFiles, timeout: 4000, actionTimeout: 1000, assertionTimeout: 1000 },
    );

    expect(softFailed.status).toBe('FAILED');
    expect(softFailed.finalUrl).toBe('/app/cart.html');
    expect(softFailed.testNames).toEqual(['soft assertion check']);

    const plain = await executePlaywrightCode(
      'const value = 42; return value;',
      '<div>Plain</div>',
      { timeout: 3000, strictMode: false },
    );

    expect(plain.status).toBe('PASSED');
    expect('finalUrl' in plain).toBe(false);
    expect('testNames' in plain).toBe(false);
  });
});
