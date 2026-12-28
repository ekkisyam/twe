import type {
  ChallengeValidationDefinition,
  VerificationGate,
  VerificationStage,
} from '@/lib/content.types';
import { omitUndefined } from '@/lib/omit-undefined';
import {
  type ChallengeValidationFailure,
  validateChallengeExecution,
} from './challenge-validator';
import type { ExecuteOptions, ExecutionResult } from './executor.types';
import { executePlaywrightCode } from './iframe-executor';

export type VerificationStageBadge =
  | 'bug_caught'
  | 'false_positive'
  | 'verified'
  | 'build_passed'
  | 'build_broken'
  | 'syntax_error';

export interface VerificationStageResult {
  stageId: string;
  label: string;
  shortLabel: string;
  expectedOutcome: 'fail' | 'pass';
  actualStatus: ExecutionResult['status'];
  passed: boolean;
  statusBadge: VerificationStageBadge;
  executionTime: number;
  message?: string;
  error?: string;
  validationFailure?: ChallengeValidationFailure;
}

export interface VerificationGateSummary {
  mode: VerificationGate['mode'];
  passed: boolean;
  totalExecutionTime: number;
  stages: VerificationStageResult[];
}

export interface VerificationGateRunOutput {
  summary: VerificationGateSummary;
  primaryResult: ExecutionResult;
  snapshotHtml?: string;
  snapshotUrl?: string;
  snapshotStageId?: string;
}

const NON_TEST_FAILURE_PATTERNS = [
  'strict mode error',
  'syntaxerror',
  'typescript compilation',
  'transform failed',
  'unexpected token',
  'could not access iframe',
  'referenceerror',
];

/**
 * Returns true when an execution failed due to broken syntax, strict-mode
 * violations, compilation errors, or timeouts rather than a genuine test
 * assertion/locator mismatch against the application under test.
 */
export function isNonTestExecutionFailure(result: ExecutionResult): boolean {
  if (result.status === 'TIMEOUT' || result.status === 'ERROR') {
    return true;
  }
  if (result.status !== 'FAILED') {
    return false;
  }
  if (result.sourceAnalysis && result.sourceAnalysis.strictViolations.length > 0) {
    return true;
  }
  const haystack = `${result.error ?? ''}\n${result.output ?? ''}`.toLowerCase();
  return NON_TEST_FAILURE_PATTERNS.some((pattern) => haystack.includes(pattern));
}

export function evaluateVerificationStage(
  stage: VerificationStage,
  mode: VerificationGate['mode'],
  result: ExecutionResult,
  validation?: ChallengeValidationDefinition,
): VerificationStageResult {
  const base = {
    stageId: stage.id,
    label: stage.label,
    shortLabel: stage.shortLabel,
    expectedOutcome: stage.expectedOutcome,
    actualStatus: result.status,
    executionTime: result.executionTime,
  };

  if (stage.expectedOutcome === 'fail') {
    if (isNonTestExecutionFailure(result)) {
      return {
        ...base,
        passed: false,
        statusBadge: 'syntax_error',
        ...omitUndefined({
          error: result.error || result.output,
        }),
      };
    }

    if (result.status === 'FAILED') {
      return {
        ...base,
        passed: true,
        statusBadge: 'bug_caught',
        ...omitUndefined({
          message: result.error || result.output,
        }),
      };
    }

    return {
      ...base,
      passed: false,
      statusBadge: 'false_positive',
      message: stage.mismatchMessage,
      error: stage.mismatchMessage,
    };
  }

  // expectedOutcome === 'pass'
  const grading = validateChallengeExecution(result, validation);
  const assertionCount = result.assertionCount ?? 0;

  if (grading.failure) {
    return {
      ...base,
      passed: false,
      statusBadge: mode === 'resilience_ab' ? 'build_broken' : 'syntax_error',
      validationFailure: grading.failure,
      message: stage.mismatchMessage,
      error: stage.mismatchMessage,
    };
  }

  if (result.status !== 'PASSED') {
    return {
      ...base,
      passed: false,
      statusBadge: isNonTestExecutionFailure(result)
        ? 'syntax_error'
        : 'build_broken',
      ...omitUndefined({
        error: result.error || result.output || stage.mismatchMessage,
      }),
      message: stage.mismatchMessage,
    };
  }

  if (assertionCount === 0) {
    return {
      ...base,
      passed: false,
      statusBadge: 'false_positive',
      message: stage.mismatchMessage,
      error: stage.mismatchMessage,
    };
  }

  return {
    ...base,
    passed: true,
    statusBadge: mode === 'red_green' ? 'verified' : 'build_passed',
  };
}

export interface RunVerificationGateOptions {
  code: string;
  gate: VerificationGate;
  baseHtml: string;
  baseFiles?: Record<string, string>;
  executeOptions?: Omit<ExecuteOptions, 'files' | 'onNavigate'> & {
    strictMode?: boolean;
  };
  onNavigate?: (path: string) => void;
  runner?: typeof executePlaywrightCode;
}

/**
 * Executes learner test code across every stage in a VerificationGate
 * (e.g., Red -> Green bug hunt or Build A / Build B selector resilience check).
 */
export async function runVerificationGate({
  code,
  gate,
  baseHtml,
  baseFiles,
  executeOptions,
  onNavigate,
  runner = executePlaywrightCode,
}: RunVerificationGateOptions): Promise<VerificationGateRunOutput> {
  const stageResults: VerificationStageResult[] = [];
  const executionResults: ExecutionResult[] = [];
  let totalExecutionTime = 0;

  for (const [index, stage] of gate.stages.entries()) {
    const mergedFiles = stage.files
      ? { ...(baseFiles ?? {}), ...stage.files }
      : baseFiles;
    const html = stage.htmlContent ?? baseHtml;
    const isSecondaryFastStage =
      stage.expectedOutcome === 'fail' ||
      (gate.mode === 'resilience_ab' && index > 0);

    const isPrimaryPreviewStage =
      stage.expectedOutcome === 'pass' &&
      (index === gate.stages.length - 1 || gate.mode === 'red_green');

    const result = await runner(code, html, {
      timeout: isSecondaryFastStage ? 4000 : (executeOptions?.timeout ?? 8000),
      actionTimeout: isSecondaryFastStage
        ? 1000
        : (executeOptions?.actionTimeout ?? 2500),
      assertionTimeout: isSecondaryFastStage
        ? 1000
        : (executeOptions?.assertionTimeout ?? 2500),
      ...omitUndefined({
        ...executeOptions,
        files: mergedFiles,
        onNavigate: isPrimaryPreviewStage ? onNavigate : undefined,
      }),
    });

    const evaluated = evaluateVerificationStage(
      stage,
      gate.mode,
      result,
      executeOptions?.validation,
    );

    stageResults.push(evaluated);
    executionResults.push(result);
    totalExecutionTime += result.executionTime;
  }

  const passed = stageResults.every((stage) => stage.passed);

  // Surface trace/logs from the pass-expected stage in Red->Green, or the first failing stage otherwise.
  const firstFailedIndex = stageResults.findIndex((stage) => !stage.passed);
  const preferredPassIndex = gate.stages.findIndex(
    (stage) => stage.expectedOutcome === 'pass',
  );
  const traceIndex =
    firstFailedIndex >= 0
      ? firstFailedIndex
      : preferredPassIndex >= 0
        ? preferredPassIndex
        : 0;
  const primaryResult =
    executionResults[traceIndex] ??
    executionResults[0] ?? {
      status: 'ERROR' as const,
      output: 'No verification stages configured.',
      executionTime: 0,
      logs: [],
    };

  let lastPassIndex = -1;
  for (let index = gate.stages.length - 1; index >= 0; index -= 1) {
    if (gate.stages[index]?.expectedOutcome === 'pass') {
      lastPassIndex = index;
      break;
    }
  }

  const snapshotStageIndex =
    gate.mode === 'resilience_ab'
      ? firstFailedIndex >= 0
        ? firstFailedIndex
        : lastPassIndex >= 0
          ? lastPassIndex
          : executionResults.length - 1
      : preferredPassIndex >= 0 && preferredPassIndex < executionResults.length
        ? preferredPassIndex
        : firstFailedIndex >= 0
          ? firstFailedIndex
          : executionResults.length - 1;

  const snapshotResult =
    snapshotStageIndex >= 0 ? executionResults[snapshotStageIndex] : undefined;
  const snapshotStage =
    snapshotStageIndex >= 0 ? gate.stages[snapshotStageIndex] : undefined;
  const snapshotHtml = snapshotResult?.finalHtmlSnapshot;
  const snapshotUrl = snapshotResult?.finalUrl;
  const snapshotStageId = snapshotStage?.id;

  return {
    summary: {
      mode: gate.mode,
      passed,
      totalExecutionTime,
      stages: stageResults,
    },
    primaryResult,
    ...omitUndefined({ snapshotHtml, snapshotUrl, snapshotStageId }),
  };
}
