import { afterEach, describe, expect, it, mock } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TestResults } from '@/components/challenges/test-results';

describe('TestResults', () => {
  afterEach(() => {
    cleanup();
  });

  it('auto-expands failed results immediately and allows collapsing and re-expanding', () => {
    const errorMessage =
      'The required calls were not executed in the test path: getByRole.';

    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: false,
            error: errorMessage,
          },
        ]}
      />,
    );

    expect(screen.getByText('✕ FAILED')).toBeTruthy();
    expect(screen.getByText(errorMessage)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(screen.queryByText(errorMessage)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Expand Failed' }));
    expect(screen.getByText(errorMessage)).toBeTruthy();
  });

  it('shows a prominent submit CTA when all tests pass and triggers onSubmit', () => {
    const onSubmit = mock();
    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        onSubmit={onSubmit}
        isAuthenticated={false}
        isCompleted={false}
        xpReward={25}
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: true,
          },
        ]}
      />,
    );

    const cta = screen.getByTestId('results-submit-cta');
    expect(cta).toBeTruthy();
    expect(cta.textContent).toContain('challenges:playground.signInToSaveXp');

    fireEvent.click(cta);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    cleanup();

    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        onSubmit={onSubmit}
        isAuthenticated={true}
        isCompleted={false}
        xpReward={25}
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: true,
          },
        ]}
      />,
    );

    expect(screen.getByTestId('results-submit-cta').textContent).toContain(
      'challenges:playground.submitWithXp',
    );
  });
});
