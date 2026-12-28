import type {
  EvidenceArgument,
  LocatorEvidenceDefinition,
  LocatorTargetEvidenceDefinition,
} from '@/lib/content.types';
import { omitUndefined } from '@/lib/omit-undefined';
import { PLAYWRIGHT_LOCATOR_RETURNING_METHODS } from '@/core/executor/playwright-methods';
import type { RuntimeExecutionTrace } from '@/core/executor/runtime-trace';

export interface FormattedTraceStep {
  id: string;
  kind: 'action' | 'assertion';
  label: string;
  passed: boolean;
  error?: string;
}

const PASSIVE_LOCATOR_METHODS = new Set<string>([
  ...PLAYWRIGHT_LOCATOR_RETURNING_METHODS,
  'first',
  'last',
  'nth',
]);

const PAGE_ASSERTION_MATCHERS = new Set<string>(['toHaveURL', 'toHaveTitle']);

function quoteString(value: string): string {
  return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

function formatArgument(argument: EvidenceArgument): string {
  if (typeof argument === 'string') return quoteString(argument);
  return String(argument);
}

function formatLocatorTargetCall(
  target: LocatorTargetEvidenceDefinition,
): string {
  const args: string[] = [];
  if (target.value !== undefined) {
    args.push(quoteString(target.value));
  }

  const options: string[] = [];
  if (target.name !== undefined) {
    options.push(`name: ${quoteString(target.name)}`);
  }
  if (target.exact !== undefined) {
    options.push(`exact: ${String(target.exact)}`);
  }
  if (options.length > 0) {
    args.push(`{ ${options.join(', ')} }`);
  }

  let expression = `.${target.method}(${args.join(', ')})`;

  for (const filter of target.filters ?? []) {
    const filterParts: string[] = [];
    if (filter.hasText !== undefined) {
      filterParts.push(`hasText: ${quoteString(filter.hasText)}`);
    }
    if (filter.has !== undefined) {
      filterParts.push(`has: page${formatLocatorTargetCall(filter.has)}`);
    }
    if (filterParts.length > 0) {
      expression += `.filter({ ${filterParts.join(', ')} })`;
    }
  }

  return expression;
}

export function formatLocatorEvidence(
  locator?: LocatorEvidenceDefinition,
): string {
  if (!locator) return 'page';

  const scopePrefix = locator.scope
    ? formatLocatorTargetCall(locator.scope)
    : '';
  return `page${scopePrefix}${formatLocatorTargetCall(locator)}`;
}

export function formatRuntimeTraceSteps(
  trace?: RuntimeExecutionTrace,
): FormattedTraceStep[] {
  const events = trace?.events ?? [];
  const steps: FormattedTraceStep[] = [];

  for (const [index, event] of events.entries()) {

    if (event.type === 'method') {
      const { call } = event;
      if (call.succeeded && PASSIVE_LOCATOR_METHODS.has(call.method)) {
        continue;
      }

      const base =
        call.target === 'locator'
          ? formatLocatorEvidence(call.locator)
          : 'page';
      const args = (call.arguments ?? []).map(formatArgument).join(', ');
      steps.push({
        id: `trace-${index}`,
        kind: 'action',
        label: `${base}.${call.method}(${args})`,
        passed: call.succeeded,
        ...omitUndefined({ error: call.error }),
      });
      continue;
    }

    const { assertion } = event;
    const prefix = assertion.soft ? 'expect.soft' : 'expect';
    const target = assertion.locator
      ? formatLocatorEvidence(assertion.locator)
      : PAGE_ASSERTION_MATCHERS.has(assertion.matcher)
        ? 'page'
        : 'value';
    const args = (assertion.arguments ?? []).map(formatArgument).join(', ');

    steps.push({
      id: `trace-${index}`,
      kind: 'assertion',
      label: `${prefix}(${target}).${assertion.matcher}(${args})`,
      passed: assertion.passed,
      ...omitUndefined({ error: assertion.error }),
    });
  }

  return steps;
}
