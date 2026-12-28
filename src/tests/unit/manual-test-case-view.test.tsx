import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ManualTestCaseView } from '@/components/challenges/sprint/manual-test-case-view';
import type { ManualTestCase } from '@/lib/content.types';

const SAMPLE_TC: ManualTestCase = {
  caseId: 'TC-201',
  suite: 'Billing Regression',
  priority: 'P0',
  preconditions: ['Signed in as Billing Ops.'],
  testData: [
    { label: 'Invoice #', value: 'INV-2026-042' },
    { label: 'Balance', value: 'Rp 9.000.000' },
  ],
  steps: [
    {
      action: 'Filter status to Overdue.',
      expected: 'Only overdue invoices appear.',
    },
    {
      action: 'Click Mark Paid on INV-2026-042.',
      expected: 'Row status updates to Paid.',
    },
  ],
};

describe('ManualTestCaseView', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders TestRail metadata, toggles manual step checkboxes, resets on slug change, and copies test data chips', async () => {
    const writeText = mock(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const { rerender } = render(
      <ManualTestCaseView
        challengeSlug="sprint2-kk-201-invoice-table"
        manualTestCase={SAMPLE_TC}
        onOpenBrowser={() => {}}
        hideBrowserCta
      />,
    );

    expect(screen.getByText('TC-201')).toBeTruthy();
    expect(screen.getByText('P0')).toBeTruthy();
    expect(screen.getByText('Billing Regression')).toBeTruthy();
    expect(screen.getByText('Signed in as Billing Ops.')).toBeTruthy();
    expect(screen.getByText('Filter status to Overdue.')).toBeTruthy();
    expect(screen.getByText('Only overdue invoices appear.')).toBeTruthy();
    expect(screen.getByTestId('manual-tc-progress')).toBeTruthy();

    const step0 = screen.getByTestId('manual-step-checkbox-0');
    const step1 = screen.getByTestId('manual-step-checkbox-1');
    expect(step0.getAttribute('aria-checked')).toBe('false');
    expect(step1.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(step0);
    expect(step0.getAttribute('aria-checked')).toBe('true');
    expect(step1.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(screen.getByTestId('test-data-chip-0'));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('INV-2026-042');
    });

    // Reset checkboxes when switching ticket slug
    rerender(
      <ManualTestCaseView
        challengeSlug="sprint2-kk-202-member-confirm-modal"
        manualTestCase={SAMPLE_TC}
        onOpenBrowser={() => {}}
        hideBrowserCta
      />,
    );
    expect(screen.getByTestId('manual-step-checkbox-0').getAttribute('aria-checked')).toBe('false');
  });
});
