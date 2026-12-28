import { expect } from '@playwright/test';
import type { FrameLocator, Locator, Page } from '@playwright/test';

export type Locale = 'en' | 'id';

export interface ViewportSize {
  width: number;
  height: number;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
  raw: string;
}

export const DESKTOP_VIEWPORT: ViewportSize = { width: 1440, height: 900 };
export const LAPTOP_VIEWPORT: ViewportSize = { width: 1280, height: 720 };
export const COMPACT_DESKTOP_VIEWPORT: ViewportSize = {
  width: 1120,
  height: 800,
};
export const MOBILE_VIEWPORT: ViewportSize = { width: 390, height: 844 };

export const SPRINT_IDS = {
  sprint1: 'tokomeerkat-sprint-1',
  sprint2: 'kasirkilat-sprint-2',
  sprint3: 'dompetnusa-sprint-3',
} as const;

export const SPRINT_SLUGS = {
  tme101: 'sprint1-tme-101-cart-triage',
  tme102: 'sprint1-tme-102-promo-regression',
  tme103: 'sprint1-tme-103-resilient-login',
  tme104: 'sprint1-tme-104-order-network',
  tme105: 'sprint1-tme-105-checkout-e2e',
  kk201: 'sprint2-kk-201-invoice-table',
  kk204: 'sprint2-kk-204-rbac-tab-regression',
  dn304: 'sprint3-dn-304-session-reload-bug',
  pwFirstTest: 'pw-first-test',
  cssSelector101: 'css-selector-101-id-class',
} as const;

export const SPRINT_MONACO_SELECTOR =
  '[data-testid="sprint-ide-panel"] .monaco-editor';

export const RAW_I18N_KEY_PATTERN =
  /\b(?:sprint\.(?:workstation|workspace|dock|ide|preview|manualCase|gate|hub)|hints\.|console\.|playground\.)[a-zA-Z0-9_.]+\b/;

const RGB_COLOR_PATTERN = /^rgba?\(([^)]+)\)$/;
const ORPHAN_PUNCTUATION_LINE_PATTERN = /^[()[\]{};.,]+$/;

export const SOLUTIONS = {
  TME_101: `import { test, expect } from '@playwright/test';

test('adds mechanical keyboard to cart from catalog', async ({ page }) => {
  await page.goto('/app/products.html');

  const keyboardCard = page.getByRole('listitem').filter({ hasText: 'Mechanical Keyboard' });
  await keyboardCard.getByRole('button', { name: 'Add to Cart' }).click();

  const cartLink = page.getByRole('link', { name: 'Cart (1)' });
  await expect(cartLink).toBeVisible();
  await cartLink.click();

  await expect(page).toHaveURL('/app/cart.html');
  await expect(page.getByRole('heading', { name: 'Your Cart' })).toBeVisible();
  await expect(page.getByText('Mechanical Keyboard')).toBeVisible();
  await expect(page.getByText('Rp 450.000')).toBeVisible();
});`,
  TME_102: `import { test, expect } from '@playwright/test';

test('rejects expired promo and recalculates grand total for HEMAT20', async ({ page }) => {
  await page.goto('/app/checkout.html');

  await page.getByLabel('Promo Code').fill('EXPIRED99');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid or expired promo code');
  await expect(page.getByTestId('grand-total')).toHaveText('Rp 500.000');

  await page.getByLabel('Promo Code').fill('HEMAT20');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByRole('status')).toContainText('Promo HEMAT20 applied');
  await expect(page.getByTestId('discount-amount')).toHaveText('-Rp 100.000');
  await expect(page.getByTestId('grand-total')).toHaveText('Rp 400.000');
});`,
  TME_103: `import { test, expect } from '@playwright/test';

test('recovers from invalid password and signs into merchant dashboard', async ({ page }) => {
  await page.goto('/app/login.html');

  await page.getByLabel('Work Email').fill('ekki@tokomeerkat.id');
  await page.getByLabel('Password').fill('wrong-pass');
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page.getByRole('alert')).toContainText('Invalid email or password');
  await expect(page).toHaveURL('/app/login.html');

  await page.getByLabel('Password').fill('meerkat-2026');
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL('/app/dashboard.html');
  await expect(page.getByRole('heading', { name: 'Merchant Dashboard' })).toBeVisible();
  await expect(page.getByText('ekki@tokomeerkat.id')).toBeVisible();
});`,
} as const;

export async function waitForHydration(
  page: Page,
  timeout = 20_000,
): Promise<void> {
  await expect(page.locator('body')).toHaveAttribute(
    'data-app-hydrated',
    'true',
    { timeout },
  );
}

export async function waitForWorkstationReady(
  page: Page,
  options?: { isMobile?: boolean; timeout?: number },
): Promise<void> {
  const timeout = options?.timeout ?? 20_000;
  const isMobile = options?.isMobile ?? false;

  await expect(page.locator('.workspace-shell')).toBeVisible({ timeout });
  await expect(page.locator('.workspace-shell .animate-pulse')).toHaveCount(0, {
    timeout,
  });

  if (!isMobile) {
    await expect(page.getByTestId('sprint-workstation-header')).toBeVisible({
      timeout,
    });
    await expect(page.getByTestId('sprint-workstation-layout')).toBeVisible({
      timeout,
    });
  }
}

export async function gotoWorkstation(
  page: Page,
  options: {
    locale: Locale;
    slug: string;
    viewport?: ViewportSize;
  },
): Promise<void> {
  const viewport = options.viewport ?? DESKTOP_VIEWPORT;
  await page.setViewportSize(viewport);
  await page.goto(`/${options.locale}/practice/${options.slug}`);
  await waitForHydration(page);
  await waitForWorkstationReady(page, {
    isMobile: viewport.width < 1024,
  });
}

export async function gotoSkillDrill(
  page: Page,
  options: {
    locale: Locale;
    slug: string;
    viewport?: ViewportSize;
  },
): Promise<void> {
  const viewport = options.viewport ?? DESKTOP_VIEWPORT;
  await page.setViewportSize(viewport);
  await page.goto(`/${options.locale}/practice/${options.slug}`);
  await waitForHydration(page);
  await expect(page.locator('.workspace-shell')).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.locator('.workspace-shell .animate-pulse')).toHaveCount(0, {
    timeout: 20_000,
  });
}

export async function waitForSprintMonaco(
  page: Page,
  timeout = 30_000,
): Promise<Locator> {
  const editor = page.locator(SPRINT_MONACO_SELECTOR).first();
  await editor.waitFor({ state: 'visible', timeout });
  await editor.locator('.view-lines').waitFor({ state: 'visible', timeout });
  return editor;
}

export async function getSprintMonacoValue(page: Page): Promise<string> {
  return page.evaluate((selector) => {
    const amdRequire = window.require;
    if (!amdRequire) return '';

    return new Promise<string>((resolve, reject) => {
      amdRequire(
        ['vs/editor/editor.main'],
        (loaded) => {
          const monaco = 'm' in loaded ? loaded.m : loaded;
          const editorElement = document.querySelector(selector);
          const monacoEditor = monaco.editor
            .getEditors()
            .find((candidate) => candidate.getDomNode() === editorElement);
          resolve(monacoEditor?.getValue() ?? '');
        },
        reject,
      );
    });
  }, SPRINT_MONACO_SELECTOR);
}

export async function setSprintMonacoCode(
  page: Page,
  code: string,
): Promise<void> {
  const trimmed = code.trim();
  const editor = await waitForSprintMonaco(page);
  await editor.locator('.view-lines').click();

  await page.evaluate(
    ({ selector, value }) => {
      const amdRequire = window.require;
      if (!amdRequire) {
        throw new Error('Monaco AMD loader is not available.');
      }

      return new Promise<void>((resolve, reject) => {
        amdRequire(
          ['vs/editor/editor.main'],
          (loaded) => {
            const monaco = 'm' in loaded ? loaded.m : loaded;
            const editorElement = document.querySelector(selector);
            const monacoEditor = monaco.editor
              .getEditors()
              .find((candidate) => candidate.getDomNode() === editorElement);
            if (!monacoEditor) {
              reject(
                new Error(
                  `Rendered Monaco editor instance not found for ${selector}`,
                ),
              );
              return;
            }
            monacoEditor.setValue(value);
            resolve();
          },
          reject,
        );
      });
    },
    { selector: SPRINT_MONACO_SELECTOR, value: trimmed },
  );

  await expect
    .poll(() => getSprintMonacoValue(page), { timeout: 10_000 })
    .toBe(trimmed);
}

export async function getSprintMonacoRenderedLines(
  page: Page,
): Promise<string[]> {
  const editor = await waitForSprintMonaco(page);
  const rawLines = await editor.locator('.view-line').allTextContents();
  return rawLines.map((line) => line.replace(/\u00a0/g, ' ').trim());
}

export async function expectNoOrphanPunctuationWrap(page: Page): Promise<void> {
  await expect
    .poll(async () => {
      const [renderedLines, sourceValue] = await Promise.all([
        getSprintMonacoRenderedLines(page),
        getSprintMonacoValue(page),
      ]);
      const sourceCounts = new Map<string, number>();
      for (const rawLine of sourceValue.split(/\r?\n/)) {
        const trimmed = rawLine.trim();
        if (ORPHAN_PUNCTUATION_LINE_PATTERN.test(trimmed)) {
          sourceCounts.set(trimmed, (sourceCounts.get(trimmed) ?? 0) + 1);
        }
      }

      const wrappedOrphans: string[] = [];
      for (const line of renderedLines) {
        if (!ORPHAN_PUNCTUATION_LINE_PATTERN.test(line)) continue;
        const remainingSourceCount = sourceCounts.get(line) ?? 0;
        if (remainingSourceCount > 0) {
          sourceCounts.set(line, remainingSourceCount - 1);
        } else {
          wrappedOrphans.push(line);
        }
      }
      return wrappedOrphans;
    })
    .toEqual([]);
}

export function getHeaderRunButton(page: Page): Locator {
  return page
    .getByTestId('sprint-workstation-header')
    .locator('button[aria-busy]')
    .first();
}

export function getHeaderApproveButton(page: Page): Locator {
  return page
    .getByTestId('sprint-workstation-header')
    .getByRole('button', { name: 'Approve QA Gate' });
}

export async function runSprintSpecAndExpectPass(
  page: Page,
  timeout = 30_000,
): Promise<void> {
  const runButton = getHeaderRunButton(page);
  await expect(runButton).toBeEnabled({ timeout: 10_000 });
  await runButton.click();

  await expect(runButton).toHaveAttribute('aria-busy', 'false', { timeout });
  await expect(getHeaderApproveButton(page)).toBeEnabled({ timeout });
  await expect(page.getByTestId('sprint-workstation-header')).toContainText(
    /CHECKS GREEN|CHECK HIJAU/,
    { timeout },
  );
  await expect(page.getByTestId('sprint-ci-pass-summary')).toBeVisible({
    timeout,
  });
}

export function getPreviewFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Challenge Preview"]');
}

export async function waitForPreviewContent(
  page: Page,
  expectedText: string | RegExp,
  timeout = 20_000,
): Promise<FrameLocator> {
  const iframe = page.locator('iframe[title="Challenge Preview"]');
  await expect(iframe).toBeVisible({ timeout });
  const frame = getPreviewFrame(page);
  await expect(frame.locator('body')).toContainText(expectedText, { timeout });
  return frame;
}

export async function dismissSnapshotBadge(page: Page): Promise<void> {
  const badge = page.getByTestId('preview-snapshot-badge');
  await expect(badge).toBeVisible({ timeout: 10_000 });

  const nestedButtons = badge.locator('button');
  if ((await nestedButtons.count()) > 0) {
    await nestedButtons.first().click();
  } else {
    await badge.click();
  }

  await expect(badge).toBeHidden({ timeout: 10_000 });
}

export function parseRgbColor(cssColor: string): RgbColor {
  const match = RGB_COLOR_PATTERN.exec(cssColor.trim());
  const channelText = match?.[1];
  if (!channelText) {
    throw new Error(`Unable to parse RGB color from "${cssColor}"`);
  }
  const parts = channelText.split(',').map((part) => Number(part.trim()));
  const r = parts[0];
  const g = parts[1];
  const b = parts[2];
  const a = parts[3] ?? 1;
  if (
    parts.length < 3 ||
    parts.length > 4 ||
    r === undefined ||
    g === undefined ||
    b === undefined ||
    Number.isNaN(r) ||
    Number.isNaN(g) ||
    Number.isNaN(b) ||
    Number.isNaN(a)
  ) {
    throw new Error(`Incomplete or invalid RGB channels in "${cssColor}"`);
  }
  return {
    r,
    g,
    b,
    a,
    raw: cssColor,
  };
}

export async function getComputedColors(
  locator: Locator,
): Promise<{ background: RgbColor; foreground: RgbColor }> {
  const styles = await locator.evaluate((el) => {
    const computed = getComputedStyle(el);
    return {
      backgroundColor: computed.backgroundColor,
      color: computed.color,
    };
  });
  return {
    background: parseRgbColor(styles.backgroundColor),
    foreground: parseRgbColor(styles.color),
  };
}

export async function expectDarkTechnicalPortal(
  locator: Locator,
): Promise<void> {
  await expect(locator).toBeVisible();

  const hasTechnicalSurface = await locator.evaluate((el) =>
    Boolean(
      el.classList.contains('technical-surface') ||
        el.closest('.technical-surface'),
    ),
  );
  expect(hasTechnicalSurface).toBe(true);

  const { background, foreground } = await getComputedColors(locator);
  expect(background.a).toBeGreaterThanOrEqual(0.85);
  expect(background.raw).not.toBe('rgb(251, 249, 244)');
  expect(background.raw).not.toBe('rgb(244, 240, 232)');
  expect(background.r).toBeLessThan(70);
  expect(background.g).toBeLessThan(70);
  expect(background.b).toBeLessThan(70);

  expect(foreground.a).toBeGreaterThanOrEqual(0.85);
  expect(foreground.r).toBeGreaterThan(180);
  expect(foreground.g).toBeGreaterThan(180);
  expect(foreground.b).toBeGreaterThan(180);
}

export async function expectNeutralNotOrange(locator: Locator): Promise<void> {
  const { background } = await getComputedColors(locator);
  expect(background.a).toBeGreaterThan(0);
  expect(background.raw).not.toBe('rgb(230, 95, 58)');
  expect(background.raw).not.toBe('rgb(178, 63, 28)');
  const chroma =
    Math.max(background.r, background.g, background.b) -
    Math.min(background.r, background.g, background.b);
  expect(chroma).toBeLessThan(35);
}

export async function expectWarmLightSurface(locator: Locator): Promise<void> {
  const { background } = await getComputedColors(locator);
  expect(background.a).toBeGreaterThanOrEqual(0.85);
  expect(background.r).toBeGreaterThan(230);
  expect(background.g).toBeGreaterThan(230);
  expect(background.b).toBeGreaterThan(220);
}

export async function expectElementNotTruncated(
  locator: Locator,
): Promise<void> {
  await expect(locator).toBeVisible();
  const clippedDescendant = await locator.evaluate((el) => {
    const candidates: Element[] = [
      el,
      ...Array.from(el.querySelectorAll('span, code, p')),
    ];
    const parentDd = el.closest('dd');
    if (parentDd && parentDd !== el) {
      candidates.push(parentDd);
    }
    for (const node of candidates) {
      if (node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 1) {
        return {
          text: (node.textContent ?? '').trim(),
          scrollWidth: node.scrollWidth,
          clientWidth: node.clientWidth,
        };
      }
    }
    return null;
  });
  expect(clippedDescendant).toBeNull();
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
}

export async function expectNoRawI18nKeys(locator: Locator): Promise<void> {
  const text = await locator.innerText();
  expect(text).not.toMatch(RAW_I18N_KEY_PATTERN);
}
