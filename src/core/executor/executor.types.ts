import { MockedPlaywrightPage } from './playwright-shim';
import type {
  ExpectedStateRule,
  InteractionSequenceDefinition,
} from '@/lib/content.types';
import type { SourcePolicyAnalysis } from './source-policy-analyzer';
import type { RuntimeExecutionTrace } from './runtime-trace';

export interface NetworkLogEntry {
    id: string;
    method: string;
    url: string;
    status: number;
    mocked: boolean;
    responsePreview?: string;
    timestamp: number;
}

export interface ExecutionResult {
    status: 'PASSED' | 'FAILED' | 'ERROR' | 'TIMEOUT';
    output: string;
    executionTime: number;
    error?: string;
    returnValue?: unknown;
    logs?: Array<{ id: string; type: string; message: string }>;
    networkLogs?: NetworkLogEntry[];
    assertionCount?: number;
    sourceAnalysis?: SourcePolicyAnalysis;
    runtimeTrace?: RuntimeExecutionTrace;
    finalHtmlSnapshot?: string;
    finalUrl?: string;
    testNames?: string[];
}

export interface ExecuteOptions {
    timeout?: number;
    actionTimeout?: number;
    assertionTimeout?: number;
    testCases?: TestCase[];
    cssContent?: string;
    files?: Record<string, string>; // VFS: multi-page content for E2E challenges
    onNavigate?: (path: string) => void; // Callback for URL bar updates
    expectedState?: ExpectedStateRule[]; // DOM validation rules
    interactionSequence?: InteractionSequenceDefinition;
    validation?: import('@/lib/content.types').ChallengeValidationDefinition;
    isTypeScript?: boolean;
}

export interface TestCase {
    id: string;
    name: string;
    validate: (page: MockedPlaywrightPage) => Promise<boolean>;
}

export interface TestCaseResult {
    id: string;
    name: string;
    passed: boolean;
    error?: string;
}

export interface ExpectMatchers {
        // Generic Assertions
        toBe: (expected: unknown) => void | Promise<void>;
        toEqual: (expected: unknown) => void | Promise<void>;
        toBeTruthy: () => void | Promise<void>;
        toBeFalsy: () => void | Promise<void>;
        toBeNull: () => void | Promise<void>;
        toBeUndefined: () => void | Promise<void>;
        toBeDefined: () => void | Promise<void>;
        toBeGreaterThan: (expected: number) => void | Promise<void>;
        toBeGreaterThanOrEqual: (expected: number) => void | Promise<void>;
        toBeLessThan: (expected: number) => void | Promise<void>;
        toBeLessThanOrEqual: (expected: number) => void | Promise<void>;
        toBeCloseTo: (expected: number, precision?: number) => void | Promise<void>;
        toContain: (expected: unknown) => void | Promise<void>;
        toHaveLength: (expected: number) => void | Promise<void>;
        toMatch: (expected: string | RegExp) => void | Promise<void>;
        toHaveProperty: (path: string, value?: unknown) => void | Promise<void>;

        // Locator Assertions
        toBeVisible: (options?: { timeout?: number }) => Promise<void>;
        toBeHidden: (options?: { timeout?: number }) => Promise<void>;
        toHaveText: (text: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveValue: (value: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toContainText: (text: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveAttribute: (name: string, value?: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveClass: (className: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveCSS: (name: string, value: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveJSProperty: (name: string, value: unknown, options?: { timeout?: number }) => Promise<void>;
        toHaveCount: (count: number, options?: { timeout?: number }) => Promise<void>;
        toBeChecked: (options?: { timeout?: number }) => Promise<void>;
        toBeEnabled: (options?: { timeout?: number }) => Promise<void>;
        toBeDisabled: (options?: { timeout?: number }) => Promise<void>;
        toBeEditable: (options?: { timeout?: number }) => Promise<void>;
        toBeFocused: (options?: { timeout?: number }) => Promise<void>;
        toBeEmpty: (options?: { timeout?: number }) => Promise<void>;
        toHaveTitle: (title: string | RegExp, options?: { timeout?: number }) => Promise<void>;
        toHaveURL: (url: string | RegExp, options?: { timeout?: number }) => Promise<void>;

        not: Omit<ExpectMatchers, 'not'>;
}

export interface ExpectFunction {
    (actual: unknown): ExpectMatchers;
    soft: (actual: unknown) => ExpectMatchers;
}

export interface ExpectResult {
    expect: ExpectFunction;
    getAssertionCount: () => number;
    getTestResults: () => Array<{ message: string; passed: boolean }>;
}

export interface ExecutorTestFixtures {
    page: MockedPlaywrightPage;
    expect: ExpectFunction;
}

export interface ExecutorTestFunction {
    (
        name: string,
        callback: (fixtures: ExecutorTestFixtures) => Promise<void>,
    ): Promise<void>;
    step: (name: string, callback: () => Promise<unknown>) => Promise<void>;
}
