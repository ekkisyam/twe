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

  it('renders execution trace steps and coach nudge with inline tips and solution escape hatch', () => {
    const onRevealNextHint = mock();
    const onRequestSolution = mock();
    const onApplySolution = mock();

    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: false,
            error: 'Assertion failed',
          },
        ]}
        traceSteps={[
          {
            id: 'trace-1',
            kind: 'action',
            label: "page.getByRole('button', { name: 'Sign Up' }).click()",
            passed: true,
          },
          {
            id: 'trace-2',
            kind: 'assertion',
            label: "expect(page.getByRole('status')).toHaveText('Signed up!')",
            passed: false,
            error: 'Expected Signed up!',
          },
        ]}
        failedAttempts={2}
        hintsCount={2}
        revealedHintsCount={1}
        revealedHints={['Check the button role first']}
        onRevealNextHint={onRevealNextHint}
        canRevealSolution={true}
        onRequestSolution={onRequestSolution}
      />,
    );

    expect(screen.getByTestId('execution-trace-steps')).toBeTruthy();
    expect(
      screen.getByText("page.getByRole('button', { name: 'Sign Up' }).click()"),
    ).toBeTruthy();
    expect(screen.getByTestId('coach-hint-nudge')).toBeTruthy();
    expect(screen.getByText('Check the button role first')).toBeTruthy();

    fireEvent.click(screen.getByTestId('coach-reveal-tip-btn'));
    expect(onRevealNextHint).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('coach-view-solution-btn')).toBeNull();

    cleanup();

    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: false,
            error: 'Assertion failed',
          },
        ]}
        failedAttempts={3}
        hintsCount={2}
        revealedHintsCount={2}
        revealedHints={['Tip 1', 'Tip 2']}
        canRevealSolution={true}
        onRequestSolution={onRequestSolution}
      />,
    );

    fireEvent.click(screen.getByTestId('coach-view-solution-btn'));
    expect(onRequestSolution).toHaveBeenCalledTimes(1);

    cleanup();

    render(
      <TestResults
        challengeType="PLAYWRIGHT"
        results={[
          {
            id: 'main',
            name: 'Workflow Execution',
            passed: false,
            error: 'Assertion failed',
          },
        ]}
        failedAttempts={3}
        revealedSolution="await page.getByRole('button', { name: 'Sign Up' }).click();"
        onApplySolution={onApplySolution}
      />,
    );

    expect(screen.getByTestId('revealed-solution-box')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /challenges:hints\.loadIntoEditor/i }),
    );
    expect(onApplySolution).toHaveBeenCalledWith(
      "await page.getByRole('button', { name: 'Sign Up' }).click();",
    );
  });
});
