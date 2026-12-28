import { describe, expect, it } from 'bun:test';
import {
  formatLocatorEvidence,
  formatRuntimeTraceSteps,
} from '@/lib/execution-trace';
import type { RuntimeExecutionTrace } from '@/core/executor/runtime-trace';

describe('execution-trace formatter', () => {
  it('formats semantic locators, filters, and scopes cleanly', () => {
    expect(
      formatLocatorEvidence({
        method: 'getByRole',
        value: 'button',
        name: 'Sign Up',
      }),
    ).toBe("page.getByRole('button', { name: 'Sign Up' })");

    expect(
      formatLocatorEvidence({
        method: 'getByText',
        value: 'Order complete',
        exact: true,
      }),
    ).toBe("page.getByText('Order complete', { exact: true })");

    expect(
      formatLocatorEvidence({
        method: 'getByRole',
        value: 'button',
        name: 'Buy',
        scope: {
          method: 'getByRole',
          value: 'article',
          filters: [{ hasText: 'Keyboard' }],
        },
      }),
    ).toBe(
      "page.getByRole('article').filter({ hasText: 'Keyboard' }).getByRole('button', { name: 'Buy' })",
    );
  });

  it('skips passing passive locator calls and preserves actions, failed lookups, and assertions', () => {
    const trace: RuntimeExecutionTrace = {
      methodCalls: [],
      assertions: [],
      events: [
        {
          type: 'method',
          call: {
            target: 'page',
            method: 'getByRole',
            arguments: ['button'],
            succeeded: true,
          },
        },
        {
          type: 'method',
          call: {
            target: 'locator',
            method: 'click',
            locator: {
              method: 'getByRole',
              value: 'button',
              name: 'Sign Up',
            },
            succeeded: true,
          },
        },
        {
          type: 'method',
          call: {
            target: 'page',
            method: 'getByRole',
            arguments: ['status'],
            succeeded: false,
            error: 'Element not found',
          },
        },
        {
          type: 'assertion',
          assertion: {
            matcher: 'toHaveText',
            arguments: ['Signed up!'],
            locator: {
              method: 'getByRole',
              value: 'status',
            },
            passed: false,
            error: 'Expected Signed up!',
          },
        },
      ],
    };

    expect(formatRuntimeTraceSteps(trace)).toEqual([
      {
        id: 'trace-1',
        kind: 'action',
        label: "page.getByRole('button', { name: 'Sign Up' }).click()",
        passed: true,
      },
      {
        id: 'trace-2',
        kind: 'action',
        label: "page.getByRole('status')",
        passed: false,
        error: 'Element not found',
      },
      {
        id: 'trace-3',
        kind: 'assertion',
        label: "expect(page.getByRole('status')).toHaveText('Signed up!')",
        passed: false,
        error: 'Expected Signed up!',
      },
    ]);
  });

  it('formats page-level assertions (toHaveURL, toHaveTitle) with expect(page) and keeps plain assertions as expect(value)', () => {
    const trace: RuntimeExecutionTrace = {
      methodCalls: [],
      assertions: [],
      events: [
        {
          type: 'assertion',
          assertion: {
            matcher: 'toHaveURL',
            arguments: ['/app/cart.html'],
            passed: true,
          },
        },
        {
          type: 'assertion',
          assertion: {
            matcher: 'toHaveTitle',
            arguments: ['Cart'],
            passed: true,
          },
        },
        {
          type: 'assertion',
          assertion: {
            matcher: 'toBe',
            arguments: [2],
            passed: true,
          },
        },
      ],
    };

    expect(formatRuntimeTraceSteps(trace)).toEqual([
      {
        id: 'trace-0',
        kind: 'assertion',
        label: "expect(page).toHaveURL('/app/cart.html')",
        passed: true,
      },
      {
        id: 'trace-1',
        kind: 'assertion',
        label: "expect(page).toHaveTitle('Cart')",
        passed: true,
      },
      {
        id: 'trace-2',
        kind: 'assertion',
        label: 'expect(value).toBe(2)',
        passed: true,
      },
    ]);
  });
});
