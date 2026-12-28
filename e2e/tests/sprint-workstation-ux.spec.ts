import { expect, test } from '@playwright/test';
import {
  COMPACT_DESKTOP_VIEWPORT,
  DESKTOP_VIEWPORT,
  LAPTOP_VIEWPORT,
  MOBILE_VIEWPORT,
  SOLUTIONS,
  SPRINT_IDS,
  SPRINT_SLUGS,
  dismissSnapshotBadge,
  expectDarkTechnicalPortal,
  expectElementNotTruncated,
  expectNeutralNotOrange,
  expectNoHorizontalOverflow,
  expectNoOrphanPunctuationWrap,
  expectNoRawI18nKeys,
  expectWarmLightSurface,
  getHeaderApproveButton,
  getHeaderRunButton,
  getSprintMonacoRenderedLines,
  getSprintMonacoValue,
  gotoSkillDrill,
  gotoWorkstation,
  runSprintSpecAndExpectPass,
  setSprintMonacoCode,
  waitForHydration,
  waitForPreviewContent,
  waitForSprintMonaco,
  waitForWorkstationReady,
} from '../helpers/sprint-workstation';

test.describe('Real QA Sprints Workstation UX Redesign', () => {
  test.describe('Tier 1: Feature Coverage', () => {
    test('renders 3-pane studio shell without redundant activity bar and toggles Brief via button and Cmd/Ctrl+B', async ({
      page,
    }) => {
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const header = page.getByTestId('sprint-workstation-header');
      const layout = page.getByTestId('sprint-workstation-layout');
      const brief = page.getByTestId('sprint-ticket-panel');
      const toggleBriefBtn = header.getByTestId('toggle-brief-btn');

      // Core 3 panes + header visible; redundant left <aside> activity bar removed.
      await expect(brief).toBeVisible();
      await expect(page.getByTestId('sprint-ide-panel')).toBeVisible();
      await expect(page.getByTestId('sprint-trace-runner')).toBeVisible();
      await expect(page.getByTestId('preview-header')).toBeVisible();
      await expect(layout.locator('aside')).toHaveCount(0);

      // Collapse & expand via header toggle button.
      await expect(toggleBriefBtn).toBeVisible();
      await toggleBriefBtn.click();
      await expect(brief).toBeHidden();

      await toggleBriefBtn.click();
      await expect(brief).toBeVisible();

      // Collapse & expand via Cmd/Ctrl+B keyboard shortcut.
      await header.getByRole('heading', { level: 1 }).click();
      await page.keyboard.press('ControlOrMeta+b');
      await expect(brief).toBeHidden();

      await page.keyboard.press('ControlOrMeta+b');
      await expect(brief).toBeVisible();
    });

    test('provides always-visible 5-ticket SprintTicketSwitcher with titles, hub link, and prev/next navigation', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const switcher = page.getByTestId('sprint-ticket-switcher');
      const prevBtn = page.getByTestId('sprint-ticket-prev');
      const trigger = page.getByTestId('sprint-ticket-trigger');
      const nextBtn = page.getByTestId('sprint-ticket-next');

      await expect(switcher).toBeVisible();
      await expect(prevBtn).toBeDisabled();
      await expect(nextBtn).toBeEnabled();
      await expect(trigger).toContainText('TME-101');
      await expect(trigger).toContainText('1/5');

      // Open switcher menu and verify all 5 Sprint 1 tickets + Release Hub link.
      await trigger.click();
      const menu = page.getByTestId('sprint-ticket-menu');
      await expect(menu).toBeVisible();

      const expectedTickets = [
        {
          key: 'TME-101',
          title: 'Triage nightly strict-mode failure',
        },
        {
          key: 'TME-102',
          title: 'Silent promo discount bug',
        },
        {
          key: 'TME-103',
          title: 'Refactor brittle auth spec',
        },
        {
          key: 'TME-104',
          title: 'Deflake order tracking',
        },
        {
          key: 'TME-105',
          title: 'Automate full cart recalculation',
        },
      ] as const;

      for (const ticket of expectedTickets) {
        const option = menu.getByTestId(`sprint-ticket-option-${ticket.key}`);
        await expect(option).toBeVisible();
        await expect(option).toContainText(ticket.key);
        await expect(option).toContainText(ticket.title);
      }

      const hubLink = menu.getByTestId('sprint-switcher-hub-link');
      await expect(hubLink).toBeVisible();
      await expect(hubLink).toHaveAttribute(
        'href',
        /sprint=tokomeerkat-sprint-1/,
      );

      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();

      // Advance to TME-102 via next button.
      await nextBtn.click();
      await expect(page).toHaveURL(/\/en\/practice\/sprint1-tme-102-promo-regression/);
      await waitForWorkstationReady(page);
      await expect(trigger).toContainText('TME-102');
      await expect(trigger).toContainText('2/5');
      await expect(prevBtn).toBeEnabled();

      // Return to TME-101 via prev button.
      await prevBtn.click();
      await expect(page).toHaveURL(/\/en\/practice\/sprint1-tme-101-cart-triage/);
      await waitForWorkstationReady(page);
      await expect(trigger).toContainText('TME-101');
      await expect(trigger).toContainText('1/5');
      await expect(prevBtn).toBeDisabled();
    });

    test('renders non-truncated Incident Brief metadata, artifact chips, de-duplicated CI failure card, Tips button, and viewport-pinned post-pass footer', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const brief = page.getByTestId('sprint-ticket-panel');

      // BRANCH & SUMBER metadata must not truncate at 1440x900.
      const branchValue = brief.getByText('fix/ci-catalog-smoke').first();
      const sourceName = brief.getByText('GitHub Actions').first();
      const sourceRole = brief.getByText('e2e-nightly').first();
      await expectElementNotTruncated(branchValue);
      await expectElementNotTruncated(sourceName);
      await expectElementNotTruncated(sourceRole);

      // Clickable artifact chips open their respective IDE tabs.
      await brief.getByTestId('sprint-artifact-chip-PR-39.diff').click();
      const diffTab = page.getByTestId('ide-tab-PR-39.diff');
      await expect(diffTab).toBeVisible();
      await expect(diffTab).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByTestId('sprint-diff-viewer')).toContainText(
        'Shopping Bag',
      );

      await brief.getByTestId('sprint-artifact-chip-ci-output.log').click();
      const logTab = page.getByTestId('ide-tab-ci-output.log');
      await expect(logTab).toBeVisible();
      await expect(logTab).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByTestId('sprint-log-viewer')).toContainText(
        'strict mode violation',
      );

      // Switch back to spec tab and verify de-duplicated CI failure summary card jumps to ci-output.log.
      await page.getByTestId('ide-tab-catalog.spec.ts').click();
      await expect(page.getByTestId('ide-tab-catalog.spec.ts')).toHaveAttribute(
        'aria-selected',
        'true',
      );

      const failureSummaryCard = brief.getByTestId(
        'sprint-failure-summary-card',
      );
      await expect(failureSummaryCard).toBeVisible();
      await failureSummaryCard.click();
      await expect(logTab).toHaveAttribute('aria-selected', 'true');

      // Brief header Tips button expands tips immediately (fixing tipsOpen sync bug).
      await page.getByTestId('brief-tips-btn').click();
      await expect(
        brief.locator('button[aria-expanded="true"]').first(),
      ).toBeVisible();
      const revealTipBtn = brief.getByRole('button', {
        name: /Buka tip|Reveal tip/i,
      });
      if ((await brief.getByText("getByRole('listitem')").count()) === 0) {
        await expect(revealTipBtn).toBeVisible();
        await revealTipBtn.click();
      }
      await expect(brief).toContainText("getByRole('listitem')");

      // Scroll Brief back to top so sticky footer visibility proves no scrolling is required after pass.
      await brief.evaluate((el) => {
        el.scrollTop = 0;
        let parent = el.parentElement;
        while (parent) {
          if (parent.scrollHeight > parent.clientHeight) {
            parent.scrollTop = 0;
            break;
          }
          parent = parent.parentElement;
        }
      });

      // Run passing solution and verify sticky post-pass footer is pinned inside viewport without scrolling.
      await page.getByTestId('ide-tab-catalog.spec.ts').click();
      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);

      const stickyFooter = page.getByTestId('sprint-sticky-pass-footer');
      const passNote = page.getByTestId('sprint-pass-note');
      await expect(stickyFooter).toBeVisible();
      await expect(passNote).toBeVisible();
      await expect(stickyFooter).toContainText('TME-102');

      const footerBox = await stickyFooter.boundingBox();
      expect(footerBox).not.toBeNull();
      if (footerBox) {
        expect(footerBox.y).toBeGreaterThanOrEqual(0);
        expect(footerBox.y + footerBox.height).toBeLessThanOrEqual(
          DESKTOP_VIEWPORT.height,
        );
      }
    });

    test('delivers unwrapped IDE ergonomics, dark-portaled Source menu, consistent DevTools tabs, and rich post-pass CI Checks', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const idePanel = page.getByTestId('sprint-ide-panel');
      await waitForSprintMonaco(page);

      // Default view and full passing solution must render with zero orphan punctuation wraps.
      await expectNoOrphanPunctuationWrap(page);
      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await expectNoOrphanPunctuationWrap(page);

      const renderedLines = await getSprintMonacoRenderedLines(page);
      expect(
        renderedLines.some(
          (line) =>
            line.includes("getByRole('heading', { name: 'Your Cart' })") &&
            line.includes('.toBeVisible();'),
        ),
      ).toBe(true);

      // Word-wrap toggle defaults to off ('false') and toggles cleanly on and off.
      const wrapToggle = idePanel.locator('button[aria-pressed]').first();
      await expect(wrapToggle).toBeVisible();
      await expect(wrapToggle).toHaveAttribute('aria-pressed', 'false');
      await wrapToggle.click();
      await expect(wrapToggle).toHaveAttribute('aria-pressed', 'true');
      await wrapToggle.click();
      await expect(wrapToggle).toHaveAttribute('aria-pressed', 'false');

      // Dark-portaled Source menu exposes Artifacts & App HTML entries.
      const sourceMenuTrigger = idePanel
        .locator('button[aria-haspopup="menu"]')
        .first();
      await expect(sourceMenuTrigger).toBeVisible();
      await sourceMenuTrigger.click();

      const sourceMenu = page.getByRole('menu');
      await expectDarkTechnicalPortal(sourceMenu);
      await expect(sourceMenu).toContainText('PR-39.diff');
      await expect(sourceMenu).toContainText('ci-output.log');
      await expect(sourceMenu).toContainText('products.html');
      await expect(sourceMenu).toContainText('cart.html');
      await page.keyboard.press('Escape');
      await expect(sourceMenu).toBeHidden();

      // DevTools dock tabs use consistent technical names (zero "Konsol" in /id/).
      const dock = page.getByTestId('sprint-trace-runner');
      await expect(dock.getByTestId('sprint-trace-tab-checks')).toContainText(
        'CI Checks',
      );
      await expect(dock.getByTestId('sprint-trace-tab-trace')).toContainText(
        'Step Trace',
      );
      await expect(dock.getByTestId('sprint-trace-tab-network')).toContainText(
        'Network',
      );
      const consoleTab = dock.getByTestId('sprint-trace-tab-console');
      await expect(consoleTab).toContainText('Console');
      await expect(consoleTab).not.toContainText('Konsol');
      await expect(dock).not.toContainText('Konsol');

      // Rich post-pass CI Checks panel with assertion checklist + inline Approve & Next CTAs.
      await runSprintSpecAndExpectPass(page);

      const passSummary = dock.getByTestId('sprint-ci-pass-summary');
      await expect(passSummary).toBeVisible();
      await expect(passSummary).toContainText(
        /adds mechanical keyboard to cart from catalog|toHaveURL|toBeVisible/i,
      );
      await expect(passSummary).toContainText('PR #39');

      const inlineApproveBtn = dock.getByTestId('sprint-ci-approve-btn');
      await expect(inlineApproveBtn).toBeVisible();
      await expect(inlineApproveBtn).toBeEnabled();

      const inlineNextLink = dock.getByTestId('sprint-ci-next-ticket-link');
      await expect(inlineNextLink).toBeVisible();
      await expect(inlineNextLink).toHaveAttribute(
        'href',
        /sprint1-tme-102-promo-regression/,
      );
    });

    test('syncs Live Browser Preview URL bar across live clicks and Setelah Run snapshot with neutral Preview tab, single reload, and hidden idle footer', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const previewHeader = page.getByTestId('preview-header');
      const urlBar = page.getByTestId('preview-url-bar');
      const layout = page.getByTestId('sprint-workstation-layout');

      // Initial URL bar, single reload button, neutral (non-orange) active Visual Preview tab.
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/products');
      await expect(
        previewHeader.getByRole('button', {
          name: /Reload Preview|Muat Ulang Preview|Reset Preview/i,
        }),
      ).toHaveCount(1);

      const visualPreviewBtn = previewHeader.getByRole('button', {
        name: 'Visual Preview',
      });
      await expect(visualPreviewBtn).toHaveAttribute('aria-pressed', 'true');
      await expectNeutralNotOrange(visualPreviewBtn);

      // Idle locator footer hidden on initial load; single 100% zoom indicator.
      await expect(page.getByTestId('picked-locator-bar')).toHaveCount(0);
      await expect(
        page.getByText(/Hover elements to inspect|Arahkan kursor ke elemen/i),
      ).toHaveCount(0);
      await expect(page.getByTestId('preview-zoom-value')).toHaveText('100%');
      await expect(layout.getByText('100%', { exact: true })).toHaveCount(1);

      // Live click inside preview iframe updates URL bar to /cart.
      const frame = await waitForPreviewContent(page, 'Hardware Catalog');
      await frame.getByRole('link', { name: /Cart \(0\)/ }).click();
      await expect(
        frame.getByRole('heading', { name: 'Your Cart' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/cart');

      // Single reload button resets preview back to initial /products route.
      await previewHeader
        .getByRole('button', {
          name: /Reload Preview|Muat Ulang Preview/i,
        })
        .click();
      await expect(
        frame.getByRole('heading', { name: 'Hardware Catalog' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/products');

      // Post-run Setelah Run snapshot renders Your Cart and syncs URL bar to /cart with still 1 reload button.
      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);

      const snapshotBadge = page.getByTestId('preview-snapshot-badge');
      await expect(snapshotBadge).toBeVisible();
      await expect(snapshotBadge).toContainText('Setelah Run');
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/cart');
      await expect(
        frame.getByRole('heading', { name: 'Your Cart' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(frame.locator('body')).toContainText('Mechanical Keyboard');
      await expect(frame.locator('body')).toContainText('Rp 450.000');

      await expect(
        previewHeader.getByRole('button', {
          name: /Reload Preview|Muat Ulang Preview|Reset Preview/i,
        }),
      ).toHaveCount(1);
    });
  });

  test.describe('Tier 2: Boundary & Corner Cases', () => {
    test('handles responsive breakpoints (1440x900, 1280x720, 1120x800, 390x844) and mobile Sprint 2 back-link without overflow', async ({
      page,
    }) => {
      test.slow();

      // 1440x900 desktop
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.kk201,
        viewport: DESKTOP_VIEWPORT,
      });
      await expect(page.getByTestId('sprint-ticket-switcher')).toBeVisible();
      await expect(page.getByTestId('manual-test-case-view')).toBeVisible();
      await expect(page.getByTestId('manual-test-case-view')).toContainText(
        'TC-201',
      );
      await expectNoHorizontalOverflow(page);

      // 1280x720 laptop
      await page.setViewportSize(LAPTOP_VIEWPORT);
      await expect(page.getByTestId('sprint-workstation-header')).toBeVisible();
      await expect(page.getByTestId('sprint-ticket-switcher')).toBeVisible();
      await expect(page.getByTestId('sprint-ticket-panel')).toBeVisible();
      await expect(page.getByTestId('manual-test-case-view')).toBeVisible();
      await expectNoHorizontalOverflow(page);

      // 1120x800 compact desktop (fresh layout state)
      await page.evaluate(() => localStorage.clear());
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.kk201,
        viewport: COMPACT_DESKTOP_VIEWPORT,
      });
      await expect(page.getByTestId('sprint-ticket-switcher')).toBeVisible();
      const brief = page.getByTestId('sprint-ticket-panel');
      const toggleBriefBtn = page.getByTestId('toggle-brief-btn');
      await expect(toggleBriefBtn).toBeVisible();

      const initiallyOpen = await brief.isVisible();
      await toggleBriefBtn.click();
      if (initiallyOpen) {
        await expect(brief).toBeHidden();
      } else {
        await expect(brief).toBeVisible();
      }
      await toggleBriefBtn.click();
      if (initiallyOpen) {
        await expect(brief).toBeVisible();
      } else {
        await expect(brief).toBeHidden();
      }
      await expectNoHorizontalOverflow(page);

      // 390x844 mobile
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.kk201,
        viewport: MOBILE_VIEWPORT,
      });
      await expect(page.getByTestId('sprint-ticket-switcher')).toBeVisible();

      const mobileBackLink = page.getByRole('link', {
        name: /(?:Release|Rilis) v2\.1\.0/i,
      });
      await expect(mobileBackLink).toBeVisible();
      await expect(mobileBackLink).toHaveAttribute(
        'href',
        /sprint=kasirkilat-sprint-2/,
      );
      await expect(
        page.getByRole('link', { name: /^Sprint 1$/i }),
      ).toHaveCount(0);
      await expect(page.getByTestId('manual-test-case-view')).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });

    test('preserves TME-103 standalone failureLog, inline Build A/B switcher, and live window.__VFS_NAVIGATE__ login to /dashboard', async ({
      page,
    }) => {
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme103,
        viewport: DESKTOP_VIEWPORT,
      });

      const brief = page.getByTestId('sprint-ticket-panel');

      // TME-103 has no .log artifact, so standalone failureLog must render directly without summary jump card.
      await expect(
        brief.getByTestId('sprint-failure-summary-card'),
      ).toHaveCount(0);
      await expect(brief).toContainText('PR Review [request-changes]');
      await expect(brief).toContainText('#u-x8f3');
      await expect(brief).toContainText('#fld-91az');

      // Inline Build A / Build B switcher updates preview URL bar.
      const envSwitcher = page.getByTestId('preview-environment-switcher');
      const buildABtn = page.getByTestId('preview-env-build-a');
      const buildBBtn = page.getByTestId('preview-env-build-b');
      const urlBar = page.getByTestId('preview-url-bar');

      await expect(envSwitcher).toBeVisible();
      await expect(buildABtn).toBeVisible();
      await expect(buildBBtn).toBeVisible();

      await buildABtn.click();
      await expect(buildABtn).toHaveAttribute('aria-pressed', 'true');
      await expect(urlBar).toHaveText('build-a.tokomeerkat.id/login');

      await buildBBtn.click();
      await expect(buildBBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(urlBar).toHaveText('build-b.tokomeerkat.id/login');

      // Live login inside preview iframe uses window.__VFS_NAVIGATE__ to navigate to /dashboard.
      const frame = await waitForPreviewContent(page, 'Merchant Sign In');
      await frame.getByLabel('Work Email').fill('ekki@tokomeerkat.id');
      await frame.getByLabel('Password').fill('meerkat-2026');
      await frame.getByRole('button', { name: 'Sign In' }).click();

      await expect(
        frame.getByRole('heading', { name: 'Merchant Dashboard' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(frame.locator('body')).toContainText('ekki@tokomeerkat.id');
      await expect(urlBar).toHaveText('build-b.tokomeerkat.id/dashboard');
    });

    test('normalizes TME-105 arrow-strip URL and tracks multi-page catalog -> cart -> checkout navigation', async ({
      page,
    }) => {
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme105,
        viewport: DESKTOP_VIEWPORT,
      });

      const urlBar = page.getByTestId('preview-url-bar');
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/products');
      await expect(urlBar).not.toContainText('→');
      await expect(urlBar).not.toContainText('/checkout');

      const frame = await waitForPreviewContent(page, 'Hardware Catalog');
      await frame.getByRole('link', { name: /Cart \(0\)/ }).click();
      await expect(
        frame.getByRole('heading', { name: 'Your Cart' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/cart');

      await frame.getByRole('link', { name: 'Proceed to Checkout' }).click();
      await expect(
        frame.getByRole('heading', { name: 'Shipping & Confirmation' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/checkout');
    });

    test('inherits stage host for bare urlPath on KK-204 and DN-304 and preserves ManualTestCaseView interactivity', async ({
      page,
    }) => {
      // KK-204: bare stage urlPath /app/settings.html -> staging.kasirkilat.id/settings
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.kk204,
        viewport: DESKTOP_VIEWPORT,
      });

      const urlBar = page.getByTestId('preview-url-bar');
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');
      await expect(urlBar).not.toContainText('/app/settings.html');

      await page.getByTestId('preview-env-staging-v210').click();
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');
      await page.getByTestId('preview-env-hotfix-v211').click();
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');

      const kkManual = page.getByTestId('manual-test-case-view');
      const kkProgress = page.getByTestId('manual-tc-progress');
      await expect(kkManual).toContainText('TC-204');
      await expect(kkProgress).toContainText('0/2');
      await page.getByTestId('manual-step-checkbox-0').click();
      await page.getByTestId('manual-step-checkbox-1').click();
      await expect(page.getByTestId('manual-step-checkbox-0')).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(page.getByTestId('manual-step-checkbox-1')).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(kkProgress).toContainText('2/2');

      // DN-304: bare stage urlPath /app/login.html -> staging.dompetnusa.id/login
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.dn304,
        viewport: DESKTOP_VIEWPORT,
      });

      await expect(urlBar).toHaveText('staging.dompetnusa.id/login');
      await expect(urlBar).not.toContainText('/app/login.html');

      await page.getByTestId('preview-env-staging-v302').click();
      await expect(urlBar).toHaveText('staging.dompetnusa.id/login');
      await page.getByTestId('preview-env-hotfix-v303').click();
      await expect(urlBar).toHaveText('staging.dompetnusa.id/login');

      const dnManual = page.getByTestId('manual-test-case-view');
      const dnProgress = page.getByTestId('manual-tc-progress');
      await expect(dnManual).toContainText('TC-304');
      await expect(dnProgress).toContainText('0/3');
      await page.getByTestId('manual-step-checkbox-0').click();
      await expect(page.getByTestId('manual-step-checkbox-0')).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(dnProgress).toContainText('1/3');
    });

    test('exits Setelah Run snapshot cleanly via Back to Catalog link and interactive pill dismiss, restoring live URL', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const urlBar = page.getByTestId('preview-url-bar');
      const snapshotBadge = page.getByTestId('preview-snapshot-badge');

      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);

      await expect(snapshotBadge).toBeVisible();
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/cart');
      const frame = await waitForPreviewContent(page, 'Your Cart');

      // Exit path 1: click Back to Catalog link inside snapshot iframe.
      await frame.getByRole('link', { name: 'Back to Catalog' }).click();
      await expect(snapshotBadge).toBeHidden({ timeout: 10_000 });
      await expect(
        frame.getByRole('heading', { name: 'Hardware Catalog' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/products');

      // Re-run spec to re-enter Setelah Run snapshot.
      const runButton = getHeaderRunButton(page);
      await runButton.click();
      await expect(snapshotBadge).toBeVisible({ timeout: 30_000 });
      await expect(runButton).toHaveAttribute('aria-busy', 'false', {
        timeout: 30_000,
      });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/cart');
      await expect(
        frame.getByRole('heading', { name: 'Your Cart' }),
      ).toBeVisible({ timeout: 15_000 });

      // Exit path 2: dismiss interactive Setelah Run snapshot pill.
      await dismissSnapshotBadge(page);
      await expect(
        frame.getByRole('heading', { name: 'Hardware Catalog' }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/products');
    });

    test('preserves open .diff and .log tabs when Reset Code restores starter spec', async ({
      page,
    }) => {
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const brief = page.getByTestId('sprint-ticket-panel');
      const idePanel = page.getByTestId('sprint-ide-panel');

      // Open both artifact tabs.
      await brief.getByTestId('sprint-artifact-chip-PR-39.diff').click();
      await expect(idePanel.getByTestId('ide-tab-PR-39.diff')).toBeVisible();
      await brief.getByTestId('sprint-artifact-chip-ci-output.log').click();
      await expect(
        idePanel.getByTestId('ide-tab-ci-output.log'),
      ).toBeVisible();

      // Switch back to catalog.spec.ts and modify code.
      await idePanel.getByTestId('ide-tab-catalog.spec.ts').click();
      await setSprintMonacoCode(page, '// WORKSTATION_RESET_SENTINEL');

      // Trigger Reset Code and confirm dialog.
      await idePanel
        .getByRole('button', { name: /Reset Code|Atur Ulang Kode/i })
        .click();
      const resetDialog = page.getByRole('dialog', {
        name: /Reset Challenge\?|Atur Ulang Tantangan\?/i,
      });
      await expect(resetDialog).toBeVisible();
      await resetDialog
        .getByRole('button', { name: /^(?:Reset|Atur Ulang)$/i })
        .click();

      // Starter code restored while artifact tabs remain open.
      await expect
        .poll(() => getSprintMonacoValue(page), { timeout: 10_000 })
        .toContain('Shopping Bag');
      await expect
        .poll(() => getSprintMonacoValue(page))
        .not.toContain('WORKSTATION_RESET_SENTINEL');

      await expect(idePanel.getByTestId('ide-tab-PR-39.diff')).toBeVisible();
      await expect(
        idePanel.getByTestId('ide-tab-ci-output.log'),
      ).toBeVisible();
    });

    test('renders dark .technical-surface computed colors on SprintTicketSwitcher and IDE Source Radix portals', async ({
      page,
    }) => {
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      // 1. SprintTicketSwitcher dropdown portal
      await page.getByTestId('sprint-ticket-trigger').click();
      const ticketMenu = page.getByTestId('sprint-ticket-menu');
      await expectDarkTechnicalPortal(ticketMenu);
      await page.keyboard.press('Escape');
      await expect(ticketMenu).toBeHidden();

      // 2. IDE Source dropdown portal
      await page
        .getByTestId('sprint-ide-panel')
        .locator('button[aria-haspopup="menu"]')
        .first()
        .click();
      const sourceMenu = page.getByRole('menu');
      await expectDarkTechnicalPortal(sourceMenu);
      await page.keyboard.press('Escape');
      await expect(sourceMenu).toBeHidden();
    });

    test('preserves warm-light non-sprint Skill Drills chrome and Inspect Active preview behavior', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP_VIEWPORT);
      await page.goto('/en/practice?mode=drills');
      await waitForHydration(page);

      await expect(page.getByTestId('practice-mode-drills')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.locator('#challenge-results')).toBeVisible({
        timeout: 20_000,
      });

      // Drill 1: CSS selector challenge via drills list link
      const cssDrillLink = page
        .locator(`a[href*="/practice/${SPRINT_SLUGS.cssSelector101}"]`)
        .first();
      await expect(cssDrillLink).toBeVisible();
      await cssDrillLink.click();
      await expect(page).toHaveURL(/\/en\/practice\/css-selector-101-id-class/);
      await expect(page.locator('.workspace-shell')).toBeVisible({
        timeout: 20_000,
      });
      await expect(page.locator('.workspace-shell .animate-pulse')).toHaveCount(
        0,
        { timeout: 20_000 },
      );

      const shell = page.locator('.workspace-shell');
      await expect(shell).not.toHaveClass(/technical-surface/);
      await expectWarmLightSurface(shell);
      await expect(page.getByTestId('sprint-workstation-header')).toHaveCount(
        0,
      );
      await expect(page.getByTestId('sprint-workstation-layout')).toHaveCount(
        0,
      );
      await expect(page.getByTestId('sprint-ticket-switcher')).toHaveCount(0);

      await page
        .locator('[role="tab"]:visible')
        .filter({ hasText: 'Target Preview' })
        .click();
      const cssPreviewHeader = page.getByTestId('preview-header');
      await expect(
        cssPreviewHeader.getByTestId('preview-inspect-badge'),
      ).toContainText('Inspect Active');
      await expect(cssPreviewHeader).toContainText('target-website.com/preview');
      await expect(
        cssPreviewHeader.getByTestId('preview-zoom-value'),
      ).toHaveText('100%');
      await expectNeutralNotOrange(
        cssPreviewHeader.getByRole('button', { name: 'Visual Preview' }),
      );
      await waitForPreviewContent(page, 'System Login');

      // Drill 2: Playwright multi-file Skill Drill (pw-first-test)
      await gotoSkillDrill(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.pwFirstTest,
        viewport: DESKTOP_VIEWPORT,
      });

      await expect(shell).not.toHaveClass(/technical-surface/);
      await expectWarmLightSurface(shell);
      await expect(page.getByTestId('sprint-workstation-header')).toHaveCount(
        0,
      );
      await expect(page.getByTestId('sprint-ticket-switcher')).toHaveCount(0);

      await page
        .locator('[role="tab"]:visible')
        .filter({ hasText: 'Target Preview' })
        .click();
      const pwPreviewHeader = page.getByTestId('preview-header');
      await expect(
        pwPreviewHeader.getByTestId('preview-inspect-badge'),
      ).toContainText('Inspect Active');
      await expect(pwPreviewHeader).toContainText(
        'testingwithekki.local/app/products.html',
      );
      await expect(
        pwPreviewHeader.getByTestId('preview-zoom-value'),
      ).toHaveText('100%');
      await expectNeutralNotOrange(
        pwPreviewHeader.getByRole('button', { name: 'Visual Preview' }),
      );
      await waitForPreviewContent(page, 'Mechanical Keyboard');
    });
  });

  test.describe('Tier 3: Cross-Feature Combinations', () => {
    test('chains Switcher navigation, artifact chip jumps, Tips reveal, Playwright run, URL sync, CI Checks inline Next CTA, and sticky Brief footer', async ({
      page,
    }) => {
      test.slow();

      // Start on TME-102 and switch to TME-101 via SprintTicketSwitcher menu.
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme102,
        viewport: DESKTOP_VIEWPORT,
      });
      await page.getByTestId('sprint-ticket-trigger').click();
      await page.getByTestId('sprint-ticket-option-TME-101').click();
      await expect(page).toHaveURL(/\/en\/practice\/sprint1-tme-101-cart-triage/);
      await waitForWorkstationReady(page);

      const brief = page.getByTestId('sprint-ticket-panel');
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        'TME-101',
      );

      // Jump through artifacts via Brief chips.
      await brief.getByTestId('sprint-artifact-chip-PR-39.diff').click();
      await expect(page.getByTestId('ide-tab-PR-39.diff')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await brief.getByTestId('sprint-artifact-chip-ci-output.log').click();
      await expect(page.getByTestId('ide-tab-ci-output.log')).toHaveAttribute(
        'aria-selected',
        'true',
      );

      // Reveal tip via Brief header Tips trigger.
      await page.getByTestId('brief-tips-btn').click();
      await expect(
        brief.locator('button[aria-expanded="true"]').first(),
      ).toBeVisible();
      if ((await brief.getByText("getByRole('listitem')").count()) === 0) {
        await brief
          .getByRole('button', { name: /Reveal tip|Buka tip/i })
          .click();
      }
      await expect(brief).toContainText("getByRole('listitem')");

      // Switch back to catalog.spec.ts and run passing Playwright spec.
      await page.getByTestId('ide-tab-catalog.spec.ts').click();
      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);

      // Verify all post-pass cross-feature invariants simultaneously.
      await expect(page.getByTestId('preview-url-bar')).toHaveText(
        'staging.tokomeerkat.id/cart',
      );
      await expect(page.getByTestId('preview-snapshot-badge')).toContainText(
        'After Run',
      );
      await expect(page.getByTestId('sprint-ci-pass-summary')).toBeVisible();

      const stickyFooter = page.getByTestId('sprint-sticky-pass-footer');
      await expect(stickyFooter).toBeVisible();
      await expect(page.getByTestId('sprint-pass-note')).toBeVisible();
      const stickyBox = await stickyFooter.boundingBox();
      expect(stickyBox).not.toBeNull();
      if (stickyBox) {
        expect(stickyBox.y + stickyBox.height).toBeLessThanOrEqual(
          DESKTOP_VIEWPORT.height,
        );
      }

      // Advance to TME-102 via inline CI Checks Next Ticket CTA.
      const nextCta = page.getByTestId('sprint-ci-next-ticket-link');
      await expect(nextCta).toBeVisible();
      await nextCta.click();
      await expect(page).toHaveURL(
        /\/en\/practice\/sprint1-tme-102-promo-regression/,
      );
      await waitForWorkstationReady(page);
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        'TME-102',
      );
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        '2/5',
      );
    });

    test('expands IDE width on Brief collapse and exercises Pick Locator toggle with unified locator bar copy and dismiss', async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);

      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const idePanel = page.getByTestId('sprint-ide-panel');
      const brief = page.getByTestId('sprint-ticket-panel');
      const toggleBriefBtn = page.getByTestId('toggle-brief-btn');

      const initialIdeBox = await idePanel.boundingBox();
      expect(initialIdeBox).not.toBeNull();
      const initialWidth = initialIdeBox?.width ?? 0;

      // Collapsing Brief must genuinely expand IDE panel width.
      await toggleBriefBtn.click();
      await expect(brief).toBeHidden();
      await expect
        .poll(async () => (await idePanel.boundingBox())?.width ?? 0, {
          timeout: 5_000,
        })
        .toBeGreaterThan(initialWidth + 40);

      // Enable Pick Locator, click an element in preview iframe, verify unified picked-locator-bar.
      await expect(page.getByTestId('picked-locator-bar')).toHaveCount(0);
      const pickBtn = page.getByTestId('preview-pick-locator-btn');
      await expect(pickBtn).toBeVisible();
      await pickBtn.click();
      await expect(pickBtn).toHaveAttribute('aria-pressed', 'true');

      const frame = await waitForPreviewContent(page, 'Hardware Catalog');
      await frame
        .getByRole('button', { name: 'Add to Cart' })
        .first()
        .click();

      const pickedBar = page.getByTestId('picked-locator-bar');
      await expect(pickedBar).toBeVisible({ timeout: 10_000 });
      await expect(pickedBar).toContainText(
        "page.getByRole('button', { name: 'Add to Cart' })",
      );

      // Copy and dismiss the unified locator footer bar.
      const copyBtn = pickedBar.getByRole('button', { name: /Copy|Salin/i });
      if ((await copyBtn.count()) > 0) {
        await copyBtn.first().click();
      } else {
        await pickedBar.getByRole('button').first().click();
      }

      const dismissBtn = pickedBar.getByRole('button', {
        name: /Dismiss|Tutup|Abaikan|Close/i,
      });
      if ((await dismissBtn.count()) > 0) {
        await dismissBtn.first().click();
      } else {
        await pickedBar.getByRole('button').last().click();
      }
      await expect(pickedBar).toHaveCount(0);

      // Re-expand Brief to verify panel recovery.
      await toggleBriefBtn.click();
      await expect(brief).toBeVisible();
    });

    test('maintains strict bilingual EN vs ID parity with zero raw i18n keys and zero Konsol regressions', async ({
      page,
    }) => {
      test.slow();

      // English locale (/en/)
      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      const header = page.getByTestId('sprint-workstation-header');
      const dock = page.getByTestId('sprint-trace-runner');
      const shell = page.locator('.workspace-shell');

      await expect(
        header.getByRole('link', { name: /Release v1\.4\.3/i }),
      ).toBeVisible();
      await expect(getHeaderRunButton(page)).toContainText('Run Playwright');
      await expect(getHeaderApproveButton(page)).toContainText(
        'Approve QA Gate',
      );
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        'TME-101',
      );
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        '1/5',
      );

      await expect(dock.getByTestId('sprint-trace-tab-checks')).toContainText(
        'CI Checks',
      );
      await expect(dock.getByTestId('sprint-trace-tab-trace')).toContainText(
        'Step Trace',
      );
      await expect(dock.getByTestId('sprint-trace-tab-network')).toContainText(
        'Network',
      );
      await expect(dock.getByTestId('sprint-trace-tab-console')).toContainText(
        'Console',
      );

      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);
      await expect(page.getByTestId('preview-snapshot-badge')).toContainText(
        'After Run',
      );
      await expect(header).toContainText('CHECKS GREEN');
      await expectNoRawI18nKeys(shell);

      // Indonesian locale (/id/) with clean local sprint progress
      await page.evaluate(() => localStorage.clear());
      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      await expect(
        header.getByRole('link', { name: /Rilis v1\.4\.3/i }),
      ).toBeVisible();
      await expect(getHeaderRunButton(page)).toContainText(
        'Jalankan Playwright',
      );
      await expect(getHeaderApproveButton(page)).toContainText(
        'Approve QA Gate',
      );
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        'TME-101',
      );
      await expect(page.getByTestId('sprint-ticket-trigger')).toContainText(
        '1/5',
      );

      await expect(dock.getByTestId('sprint-trace-tab-checks')).toContainText(
        'CI Checks',
      );
      await expect(dock.getByTestId('sprint-trace-tab-trace')).toContainText(
        'Step Trace',
      );
      await expect(dock.getByTestId('sprint-trace-tab-network')).toContainText(
        'Network',
      );
      await expect(dock.getByTestId('sprint-trace-tab-console')).toContainText(
        'Console',
      );
      await expect(
        dock.getByTestId('sprint-trace-tab-console'),
      ).not.toContainText('Konsol');
      await expect(dock).not.toContainText('Konsol');

      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);
      await expect(page.getByTestId('preview-snapshot-badge')).toContainText(
        'Setelah Run',
      );
      await expect(header).toContainText('CHECK HIJAU');
      await expectNoRawI18nKeys(shell);
    });
  });

  test.describe('Tier 4: Real-World End-to-End QA Sprint Workflows', () => {
    test('completes Sprint 1 QA triage session across TME-101, TME-102 Red-Green gate, and Release Hub ?sprint=tokomeerkat-sprint-1', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'id',
        slug: SPRINT_SLUGS.tme101,
        viewport: DESKTOP_VIEWPORT,
      });

      // Step 1: Inspect PR diff & CI failure log on TME-101.
      const brief = page.getByTestId('sprint-ticket-panel');
      await brief.getByTestId('sprint-artifact-chip-PR-39.diff').click();
      await expect(page.getByTestId('sprint-diff-viewer')).toBeVisible();
      await brief.getByTestId('sprint-artifact-chip-ci-output.log').click();
      await expect(page.getByTestId('sprint-log-viewer')).toBeVisible();

      // Step 2: Fix catalog.spec.ts and pass TME-101.
      await page.getByTestId('ide-tab-catalog.spec.ts').click();
      await setSprintMonacoCode(page, SOLUTIONS.TME_101);
      await runSprintSpecAndExpectPass(page);

      await expect(page.getByTestId('preview-url-bar')).toHaveText(
        'staging.tokomeerkat.id/cart',
      );
      await expect(page.getByTestId('preview-snapshot-badge')).toContainText(
        'Setelah Run',
      );
      await expect(page.getByTestId('sprint-ci-pass-summary')).toBeVisible();
      await expect(page.getByTestId('sprint-ci-approve-btn')).toBeEnabled();
      await expect(getHeaderApproveButton(page)).toBeEnabled();

      // Step 3: Verify sticky footer CTA is inside viewport and advance to TME-102.
      const stickyFooter = page.getByTestId('sprint-sticky-pass-footer');
      await expect(stickyFooter).toBeVisible();
      const stickyBox = await stickyFooter.boundingBox();
      expect(stickyBox).not.toBeNull();
      if (stickyBox) {
        expect(stickyBox.y + stickyBox.height).toBeLessThanOrEqual(
          DESKTOP_VIEWPORT.height,
        );
      }

      const stickyNextLink = stickyFooter.getByRole('link').first();
      await expect(stickyNextLink).toBeVisible();
      await stickyNextLink.click();
      await expect(page).toHaveURL(
        /\/id\/practice\/sprint1-tme-102-promo-regression/,
      );
      await waitForWorkstationReady(page);

      // Step 4: Inspect Staging v1.4.2 vs PR #42 Patch builds on TME-102.
      const urlBar = page.getByTestId('preview-url-bar');
      await page.getByTestId('preview-env-staging-buggy').click();
      await expect(urlBar).toHaveText('staging.tokomeerkat.id/checkout');

      await page.getByTestId('preview-env-pr-patch').click();
      await expect(urlBar).toHaveText('pr-42.tokomeerkat.id/checkout');

      // Step 5: Write & execute Red->Green verification gate regression spec.
      await setSprintMonacoCode(page, SOLUTIONS.TME_102);
      await runSprintSpecAndExpectPass(page);

      const gateResults = page.getByTestId('verification-gate-results');
      await expect(gateResults).toBeVisible();
      const buggyStage = gateResults.getByTestId(
        'verification-stage-staging-buggy',
      );
      const patchStage = gateResults.getByTestId('verification-stage-pr-patch');
      await expect(buggyStage).toBeVisible();
      await expect(buggyStage).toContainText('BUG TERTANGKAP');
      await expect(patchStage).toBeVisible();
      await expect(patchStage).toContainText('FIX TERVERIFIKASI');

      // Step 6: Navigate to Release Hub via SprintTicketSwitcher and verify Sprint 1 query & active card.
      await page.getByTestId('sprint-ticket-trigger').click();
      await page.getByTestId('sprint-switcher-hub-link').click();
      await expect
        .poll(() => new URL(page.url()).searchParams.get('sprint'), {
          timeout: 15_000,
        })
        .toBe(SPRINT_IDS.sprint1);
      await expect(page.getByTestId('sprint-release-hub')).toBeVisible({
        timeout: 15_000,
      });
      await expect(
        page.getByTestId(`sprint-card-${SPRINT_IDS.sprint1}`),
      ).toHaveAttribute('aria-pressed', 'true');
    });

    test('completes multi-sprint Sprint 2 session across KK-201 manual checklist, switcher jump to KK-204, build toggle, and Release Hub ?sprint=kasirkilat-sprint-2', async ({
      page,
    }) => {
      test.slow();

      await gotoWorkstation(page, {
        locale: 'en',
        slug: SPRINT_SLUGS.kk201,
        viewport: DESKTOP_VIEWPORT,
      });

      // Step 1: Verify & complete ManualTestCaseView checklist on KK-201 (0/3 -> 3/3).
      const manualView = page.getByTestId('manual-test-case-view');
      const progress = page.getByTestId('manual-tc-progress');
      await expect(manualView).toBeVisible();
      await expect(manualView).toContainText('TC-201');
      await expect(progress).toContainText('0/3');

      for (const stepIndex of [0, 1, 2] as const) {
        const checkbox = page.getByTestId(`manual-step-checkbox-${stepIndex}`);
        await checkbox.click();
        await expect(checkbox).toHaveAttribute('aria-checked', 'true');
      }
      await expect(progress).toContainText('3/3');

      // Step 2: Open SprintTicketSwitcher on KK-201 (1/5) and jump to KK-204.
      const trigger = page.getByTestId('sprint-ticket-trigger');
      await expect(trigger).toContainText('KK-201');
      await expect(trigger).toContainText('1/5');

      await trigger.click();
      const menu = page.getByTestId('sprint-ticket-menu');
      await expect(menu).toBeVisible();
      await menu.getByTestId('sprint-ticket-option-KK-204').click();

      await expect(page).toHaveURL(
        /\/en\/practice\/sprint2-kk-204-rbac-tab-regression/,
      );
      await waitForWorkstationReady(page);
      await expect(trigger).toContainText('KK-204');
      await expect(trigger).toContainText('4/5');

      // Step 3: Verify KK-204 bare stage urlPath host inheritance, ManualTestCaseView, and build toggles.
      const urlBar = page.getByTestId('preview-url-bar');
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');
      await expect(page.getByTestId('manual-test-case-view')).toContainText(
        'TC-204',
      );

      await page.getByTestId('preview-env-staging-v210').click();
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');
      await page.getByTestId('preview-env-hotfix-v211').click();
      await expect(urlBar).toHaveText('staging.kasirkilat.id/settings');

      // Step 4: Return to Release Hub via switcher and confirm Sprint 2 is active.
      await trigger.click();
      await page.getByTestId('sprint-switcher-hub-link').click();
      await expect
        .poll(() => new URL(page.url()).searchParams.get('sprint'), {
          timeout: 15_000,
        })
        .toBe(SPRINT_IDS.sprint2);
      await expect(page.getByTestId('sprint-release-hub')).toBeVisible({
        timeout: 15_000,
      });
      await expect(
        page.getByTestId(`sprint-card-${SPRINT_IDS.sprint2}`),
      ).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByTestId('sprint-ticket-row-kk-201')).toBeVisible();
      await expect(page.getByTestId('sprint-ticket-row-kk-204')).toBeVisible();
    });
  });
});
