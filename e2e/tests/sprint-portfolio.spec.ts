import { expect, test } from '@playwright/test';

test.describe('Multi-Sprint QA Portfolio', () => {
  test('switches across all 3 QA Sprints and toggles Skill Drills', async ({
    page,
  }) => {
    await page.goto('/en/practice');
    await expect(page.locator('body')).toHaveAttribute(
      'data-app-hydrated',
      'true',
      { timeout: 20_000 },
    );

    await expect(page.getByTestId('sprint-release-hub')).toBeVisible();
    await expect(page.getByTestId('sprint-switcher')).toBeVisible();
    await expect(page.getByTestId('sprint-portfolio-progress')).toBeVisible();

    await expect(
      page.getByTestId('sprint-card-tokomeerkat-sprint-1'),
    ).toBeVisible();
    await expect(
      page.getByTestId('sprint-card-kasirkilat-sprint-2'),
    ).toBeVisible();
    await expect(
      page.getByTestId('sprint-card-dompetnusa-sprint-3'),
    ).toBeVisible();

    await page.getByTestId('sprint-card-kasirkilat-sprint-2').click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get('sprint'))
      .toBe('kasirkilat-sprint-2');
    await expect(page.getByTestId('sprint-ticket-row-kk-201')).toBeVisible();

    await page.getByTestId('sprint-card-dompetnusa-sprint-3').click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get('sprint'))
      .toBe('dompetnusa-sprint-3');
    await expect(page.getByTestId('sprint-ticket-row-dn-301')).toBeVisible();

    await page.reload();
    await expect(page.locator('body')).toHaveAttribute(
      'data-app-hydrated',
      'true',
      { timeout: 20_000 },
    );
    await expect(page.getByTestId('sprint-ticket-row-dn-301')).toBeVisible();

    await page.getByTestId('practice-mode-drills').click();
    await expect(page.locator('#challenge-results')).toBeVisible();

    await page.getByTestId('practice-mode-sprints').click();
    await expect(page.getByTestId('sprint-release-hub')).toBeVisible();
  });

  test('renders Manual Test Case viewer and interactive checklist in Sprint Workstation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/practice/sprint2-kk-201-invoice-table');
    await expect(page.locator('body')).toHaveAttribute(
      'data-app-hydrated',
      'true',
      { timeout: 20_000 },
    );

    await expect(page.getByTestId('sprint-workstation-header')).toBeVisible();
    await expect(page.getByTestId('sprint-workstation-layout')).toBeVisible();

    const manualTcView = page.getByTestId('manual-test-case-view');
    await expect(manualTcView).toBeVisible();
    await expect(manualTcView).toContainText('TC-201');
    await expect(page.getByTestId('test-data-chip-0')).toBeVisible();

    const progress = page.getByTestId('manual-tc-progress');
    await expect(progress).toContainText('0/3');

    const firstCheckbox = page.getByTestId('manual-step-checkbox-0');
    await firstCheckbox.click();
    await expect(firstCheckbox).toHaveAttribute('aria-checked', 'true');
    await expect(progress).toContainText('1/3');
  });
});
