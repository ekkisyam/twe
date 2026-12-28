import {
  afterEach,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { runInNewContext } from 'node:vm';
import { createRef } from 'react';
import {
  INJECTED_SCRIPTS,
  normalizePreviewVfsPath,
} from '@/components/challenges/preview/constants';
import { PreviewFooter } from '@/components/challenges/preview/preview-footer';
import { PreviewHeader } from '@/components/challenges/preview/preview-header';
import * as previewStateModule from '@/components/challenges/preview/use-preview-state';
import { WebComponentPreview } from '@/components/challenges/web-component-preview';

function mockPreviewState(
  overrides: Partial<ReturnType<typeof previewStateModule.usePreviewState>> = {},
) {
  return spyOn(previewStateModule, 'usePreviewState').mockReturnValue({
    zoom: 100,
    setZoom: mock(),
    hoveredElement: null,
    hoveredInspector: null,
    viewMode: 'preview',
    setViewMode: mock(),
    isFullscreen: false,
    setIsFullscreen: mock(),
    pickLocatorActive: false,
    handleTogglePickLocator: mock(),
    handleReload: mock(),
    handleZoomIn: mock(),
    handleZoomOut: mock(),
    ...overrides,
  });
}

describe('M2: Browser Preview Chrome & VFS Navigation Bridge', () => {
  afterEach(() => {
    cleanup();
    mock.restore();
  });

  describe('normalizePreviewVfsPath', () => {
    it('accepts local VFS routes and normalizes relative html paths', () => {
      expect(normalizePreviewVfsPath('/app/dashboard.html')).toBe(
        '/app/dashboard.html',
      );
      expect(normalizePreviewVfsPath('/app/cart.html?tab=1#top')).toBe(
        '/app/cart.html?tab=1#top',
      );
      expect(normalizePreviewVfsPath('cart.html')).toBe('/cart.html');
      expect(normalizePreviewVfsPath('./app/checkout.html')).toBe(
        '/app/checkout.html',
      );
    });

    it('rejects empty, hash-only, external scheme, protocol-relative, and traversal paths', () => {
      expect(normalizePreviewVfsPath('')).toBeNull();
      expect(normalizePreviewVfsPath('   ')).toBeNull();
      expect(normalizePreviewVfsPath('#')).toBeNull();
      expect(normalizePreviewVfsPath('javascript:alert(1)')).toBeNull();
      expect(normalizePreviewVfsPath('https://evil.example/app.html')).toBeNull();
      expect(normalizePreviewVfsPath('//evil.example/app.html')).toBeNull();
      expect(normalizePreviewVfsPath('/app/../secret.html')).toBeNull();
      expect(normalizePreviewVfsPath('/app\\secret.html')).toBeNull();
    });
  });

  describe('PreviewHeader neutral Preview | HTML switch & chrome variants', () => {
    it('uses neutral non-primary styling on active Preview and HTML tabs in both default and workstation modes', () => {
      const setViewMode = mock();
      const { rerender } = render(
        <PreviewHeader
          viewMode="preview"
          setViewMode={setViewMode}
          zoom={100}
          handleZoomIn={mock()}
          handleZoomOut={mock()}
          showControls={true}
        />,
      );

      const defaultPreviewBtn = screen.getByLabelText('Visual Preview');
      const defaultSourceBtn = screen.getByLabelText('View Source');
      expect(defaultPreviewBtn.getAttribute('aria-pressed')).toBe('true');
      expect(defaultPreviewBtn.className).not.toContain('bg-primary');
      expect(defaultPreviewBtn.className).toContain('bg-secondary');
      expect(defaultSourceBtn.className).not.toContain('bg-primary');

      rerender(
        <PreviewHeader
          chromeVariant="workstation"
          viewMode="source"
          setViewMode={setViewMode}
          zoom={100}
          handleZoomIn={mock()}
          handleZoomOut={mock()}
          showControls={true}
          displayUrl="staging.tokomeerkat.id/cart"
          resolvedVfsPath="/app/cart.html"
        />,
      );

      const wsPreviewBtn = screen.getByLabelText('Visual Preview');
      const wsSourceBtn = screen.getByLabelText('View Source');
      expect(wsPreviewBtn.getAttribute('aria-pressed')).toBe('false');
      expect(wsSourceBtn.getAttribute('aria-pressed')).toBe('true');
      expect(wsSourceBtn.className).not.toContain('bg-primary');
      expect(wsSourceBtn.className).toContain('bg-secondary');
    });

    it('renders studio workstation chrome with single reload, inline interactive snapshot pill, route tooltip, and inline build switcher', () => {
      const onResetSnapshot = mock();
      const onReloadPreview = mock();
      const onEnvironmentChange = mock();
      const onTogglePickLocator = mock();

      render(
        <PreviewHeader
          chromeVariant="workstation"
          displayUrl="staging.tokomeerkat.id/cart"
          resolvedVfsPath="/app/cart.html"
          viewMode="preview"
          setViewMode={mock()}
          zoom={100}
          handleZoomIn={mock()}
          handleZoomOut={mock()}
          showControls={true}
          isSnapshotActive={true}
          onResetSnapshot={onResetSnapshot}
          onReloadPreview={onReloadPreview}
          pickLocatorActive={false}
          onTogglePickLocator={onTogglePickLocator}
          environmentOptions={[
            { id: 'build-a', label: 'Build A', tone: 'neutral' },
            { id: 'build-b', label: 'Build B', tone: 'fixed' },
          ]}
          activeEnvironmentId="build-a"
          onEnvironmentChange={onEnvironmentChange}
        />,
      );

      const header = screen.getByTestId('preview-header');
      expect(header.className).toContain('@container');

      const urlBar = screen.getByTestId('preview-url-bar');
      expect(urlBar.textContent).toBe('staging.tokomeerkat.id/cart');
      expect(urlBar.getAttribute('title')).toBe(
        'challenges:sprint.preview.routeTooltip',
      );

      // Exactly one reload button and zero legacy Reset Preview buttons
      const reloadButtons = screen.getAllByLabelText(
        'challenges:sprint.workspace.reloadPreview',
      );
      expect(reloadButtons).toHaveLength(1);
      expect(
        screen.queryByLabelText('challenges:playground.resetPreview'),
      ).toBeNull();
      fireEvent.click(reloadButtons[0]!);
      expect(onReloadPreview).toHaveBeenCalledTimes(1);

      // Interactive snapshot badge lives inside address bar and exits snapshot on click
      const snapshotBadge = screen.getByTestId('preview-snapshot-badge');
      expect(snapshotBadge.tagName).toBe('BUTTON');
      expect(snapshotBadge.textContent).toContain(
        'challenges:playground.afterRunBadge',
      );
      expect(snapshotBadge.getAttribute('title')).toBe(
        'challenges:sprint.preview.exitSnapshot',
      );
      fireEvent.click(snapshotBadge);
      expect(onResetSnapshot).toHaveBeenCalledTimes(1);

      // Slim toolbar strip hosts inline Build switcher (no separate 3rd row outside header)
      const toolbar = screen.getByRole('toolbar');
      const envSwitcher = screen.getByTestId('preview-environment-switcher');
      expect(toolbar.contains(envSwitcher)).toBe(true);
      expect(header.contains(envSwitcher)).toBe(true);

      const buildA = screen.getByTestId('preview-env-build-a');
      const buildB = screen.getByTestId('preview-env-build-b');
      expect(buildA.getAttribute('aria-pressed')).toBe('true');
      expect(buildB.getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(buildB);
      expect(onEnvironmentChange).toHaveBeenCalledWith('build-b');

      // Keyboard navigation across toolbar controls
      const visualBtn = screen.getByLabelText('Visual Preview');
      const sourceBtn = screen.getByLabelText('View Source');
      visualBtn.focus();
      expect(document.activeElement).toBe(visualBtn);
      fireEvent.keyDown(toolbar, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(sourceBtn);
      fireEvent.keyDown(toolbar, { key: 'Home' });
      expect(document.activeElement).toBe(visualBtn);
      fireEvent.keyDown(toolbar, { key: 'End' });
      expect(document.activeElement).toBe(screen.getByLabelText('Zoom In'));
    });

    it('preserves default Skill Drills mode with testingwithekki.local fallback and Inspect Active badge', () => {
      render(
        <PreviewHeader
          files={{ '/app/products.html': '<div>Products</div>' }}
          currentPath="/app/products.html"
          viewMode="preview"
          setViewMode={mock()}
          zoom={100}
          handleZoomIn={mock()}
          handleZoomOut={mock()}
          showControls={true}
        />,
      );

      expect(screen.getByTestId('preview-header').className).toContain(
        'flex-wrap',
      );
      expect(screen.getByTestId('preview-url-bar').textContent).toBe(
        'testingwithekki.local/app/products.html',
      );
      expect(screen.getByTestId('preview-inspect-badge').textContent).toContain(
        'Inspect Active',
      );
    });
  });

  describe('PreviewFooter on-demand workstation & unified picked locator bar', () => {
    it('renders nothing when idle in workstation mode', () => {
      const { container } = render(
        <PreviewFooter
          chromeVariant="workstation"
          hoveredElement={null}
          hoveredInspector={null}
          inspectorMode="playwright"
          isPicking={false}
          pickedLocator={null}
        />,
      );

      expect(container.firstChild).toBeNull();
      expect(screen.queryByTestId('picked-locator-bar')).toBeNull();
    });

    it('renders active picking prompt when Pick Locator is enabled and no locator is picked yet', () => {
      render(
        <PreviewFooter
          chromeVariant="workstation"
          hoveredElement={null}
          hoveredInspector={null}
          inspectorMode="playwright"
          isPicking={true}
          pickedLocator={null}
        />,
      );

      expect(screen.getByRole('status').textContent).toContain(
        'challenges:sprint.preview.pickingHint',
      );
      expect(screen.queryByTestId('picked-locator-bar')).toBeNull();
    });

    it('renders unified picked-locator-bar with Copy and Dismiss actions and falls back to clipboard', () => {
      const onCopy = mock();
      const onDismiss = mock();
      const locator = "page.getByRole('button', { name: 'Add to Cart' })";

      const { rerender } = render(
        <PreviewFooter
          chromeVariant="workstation"
          hoveredElement={null}
          hoveredInspector={null}
          inspectorMode="playwright"
          isPicking={false}
          pickedLocator={locator}
          onCopyPickedLocator={onCopy}
          onDismissPickedLocator={onDismiss}
        />,
      );

      const bar = screen.getByTestId('picked-locator-bar');
      expect(bar.textContent).toContain(locator);
      const buttons = bar.querySelectorAll('button');
      expect(buttons).toHaveLength(2);

      fireEvent.click(buttons[0]!);
      expect(onCopy).toHaveBeenCalledTimes(1);

      fireEvent.click(buttons[1]!);
      expect(onDismiss).toHaveBeenCalledTimes(1);

      // Clipboard fallback when onCopyPickedLocator is omitted
      const writeText = mock(() => Promise.resolve());
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });

      rerender(
        <PreviewFooter
          chromeVariant="workstation"
          hoveredElement={null}
          hoveredInspector={null}
          inspectorMode="playwright"
          isPicking={false}
          pickedLocator={locator}
          onDismissPickedLocator={onDismiss}
        />,
      );

      const fallbackCopyBtn = screen
        .getByTestId('picked-locator-bar')
        .querySelectorAll('button')[0]!;
      fireEvent.click(fallbackCopyBtn);
      expect(writeText).toHaveBeenCalledWith(locator);
    });

    it('preserves default Skill Drills hover footer without duplicating zoom readout', () => {
      const { container } = render(
        <PreviewFooter
          chromeVariant="default"
          hoveredElement={null}
          hoveredInspector={null}
          inspectorMode="playwright"
        />,
      );

      expect(container.textContent).toContain(
        'challenges:playground.inspectPlaywrightPrompt',
      );
      expect(container.textContent).not.toContain('100%');
    });
  });

  describe('WebComponentPreview integration & VFS navigation bridge', () => {
    it('keeps a single 100% zoom readout and hides idle footer in workstation mode', () => {
      mockPreviewState();

      const { container } = render(
        <WebComponentPreview
          chromeVariant="workstation"
          htmlContent="<h1>Catalog</h1>"
          displayUrl="staging.tokomeerkat.id/products"
          resolvedVfsPath="/app/products.html"
          inspectorMode="playwright"
          onReloadPreview={mock()}
        />,
      );

      expect(screen.getAllByText('100%')).toHaveLength(1);
      expect(screen.queryByTestId('picked-locator-bar')).toBeNull();
      expect(container.textContent).not.toContain(
        'challenges:playground.inspectPlaywrightPrompt',
      );
      expect(screen.getByTestId('preview-pick-locator-btn')).toBeTruthy();
    });

    it('renders unified picked-locator-bar and single 100% in workstation mode when pickedLocator is active', () => {
      mockPreviewState();
      const onCopyPickedLocator = mock();
      const onDismissPickedLocator = mock();

      render(
        <WebComponentPreview
          chromeVariant="workstation"
          htmlContent="<h1>Catalog</h1>"
          displayUrl="staging.tokomeerkat.id/products"
          resolvedVfsPath="/app/products.html"
          inspectorMode="playwright"
          pickedLocator="page.getByRole('link', { name: 'Cart (0)' })"
          onCopyPickedLocator={onCopyPickedLocator}
          onDismissPickedLocator={onDismissPickedLocator}
        />,
      );

      const bar = screen.getByTestId('picked-locator-bar');
      expect(bar.textContent).toContain("page.getByRole('link', { name: 'Cart (0)' })");
      const [copyBtn, dismissBtn] = Array.from(bar.querySelectorAll('button'));
      fireEvent.click(copyBtn!);
      fireEvent.click(dismissBtn!);
      expect(onCopyPickedLocator).toHaveBeenCalledTimes(1);
      expect(onDismissPickedLocator).toHaveBeenCalledTimes(1);
    });

    it('injects window.__VFS_NAVIGATE__ in INJECTED_SCRIPTS and handles link clicks, form submits, and unsafe paths', async () => {
      const postedMessages: unknown[] = [];
      const docListeners = new Map<
        string,
        Array<(event: Record<string, unknown>) => void>
      >();
      const winListeners = new Map<
        string,
        Array<(event: Record<string, unknown>) => void>
      >();

      const fakeWindow: {
        __TWE_PICK_LOCATOR__: boolean;
        __TWE_PICK_INTERCEPT__: boolean;
        __VFS_NAVIGATE__?: (path: string) => void;
        parent: {
          postMessage: (msg: unknown) => void;
        };
        addEventListener: (
          type: string,
          handler: (event: Record<string, unknown>) => void,
        ) => void;
      } = {
        __TWE_PICK_LOCATOR__: false,
        __TWE_PICK_INTERCEPT__: false,
        parent: {
          postMessage: (msg: unknown) => {
            postedMessages.push(msg);
          },
        },
        addEventListener: (
          type: string,
          handler: (event: Record<string, unknown>) => void,
        ) => {
          const list = winListeners.get(type) ?? [];
          list.push(handler);
          winListeners.set(type, list);
        },
      };

      const fakeDocument = {
        body: {},
        querySelectorAll: () => [],
        addEventListener: (
          type: string,
          handler: (event: Record<string, unknown>) => void,
        ) => {
          const list = docListeners.get(type) ?? [];
          list.push(handler);
          docListeners.set(type, list);
        },
      };

      runInNewContext(INJECTED_SCRIPTS, {
        window: fakeWindow,
        document: fakeDocument,
        Promise,
      });

      const vfsNavigate = fakeWindow.__VFS_NAVIGATE__;
      expect(typeof vfsNavigate).toBe('function');

      // Direct JS navigation (e.g. TME-103 login submit -> /app/dashboard.html)
      vfsNavigate?.('/app/dashboard.html');
      expect(postedMessages).toEqual([
        { type: 'vfsNavigate', path: '/app/dashboard.html' },
      ]);

      // Deduplicates same-tick duplicate calls (e.g. capture link click + inline onclick)
      vfsNavigate?.('/app/dashboard.html');
      expect(postedMessages).toHaveLength(1);

      // Flush microtask queue so subsequent navigation to same path is allowed
      await Promise.resolve();
      postedMessages.length = 0;

      // Rejects unsafe/external paths
      vfsNavigate?.('javascript:alert(1)');
      vfsNavigate?.('https://evil.example/steal.html');
      vfsNavigate?.('//evil.example/steal.html');
      vfsNavigate?.('/../secret.html');
      expect(postedMessages).toHaveLength(0);

      // Link click interception routes through window.__VFS_NAVIGATE__
      const clickHandler = docListeners.get('click')?.[0];
      expect(clickHandler).toBeDefined();
      let linkPrevented = false;
      const fakeAnchor = {
        getAttribute: (attr: string) =>
          attr === 'href' ? '/app/cart.html' : null,
      };
      clickHandler?.({
        target: {
          closest: (selector: string) =>
            selector === 'a[href]' ? fakeAnchor : null,
        },
        preventDefault: () => {
          linkPrevented = true;
        },
      });
      // Inline script calling __VFS_NAVIGATE__ in same click turn is deduped
      vfsNavigate?.('/app/cart.html');
      expect(linkPrevented).toBe(true);
      expect(postedMessages).toEqual([
        { type: 'vfsNavigate', path: '/app/cart.html' },
      ]);

      await Promise.resolve();
      postedMessages.length = 0;

      // Form submit without action prevents default without stopping form's own JS submit handler
      const submitHandler = docListeners.get('submit')?.[0];
      expect(submitHandler).toBeDefined();
      let noActionPrevented = false;
      submitHandler?.({
        target: { getAttribute: () => null },
        preventDefault: () => {
          noActionPrevented = true;
        },
      });
      expect(noActionPrevented).toBe(true);
      expect(postedMessages).toHaveLength(0);

      // Form submit WITH VFS action posts vfsNavigate
      let actionPrevented = false;
      submitHandler?.({
        target: {
          getAttribute: (attr: string) =>
            attr === 'action' ? '/app/checkout.html' : null,
        },
        preventDefault: () => {
          actionPrevented = true;
        },
      });
      expect(actionPrevented).toBe(true);
      expect(postedMessages).toEqual([
        { type: 'vfsNavigate', path: '/app/checkout.html' },
      ]);
    });

    it('forwards validated vfsNavigate messages from preview iframe to onNavigate and exits active snapshot', () => {
      const onNavigate = mock();
      const onResetSnapshot = mock();
      const iframeRef = createRef<HTMLIFrameElement>();

      // Stub HTMLIFrameElement.prototype.srcdoc locally to avoid Happy DOM async script loops
      // while exercising the REAL usePreviewState message listener end-to-end.
      const originalDescriptor = Object.getOwnPropertyDescriptor(
        HTMLIFrameElement.prototype,
        'srcdoc',
      );
      let capturedSrcdoc = '';
      Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', {
        configurable: true,
        get: () => capturedSrcdoc,
        set: (value: string) => {
          capturedSrcdoc = value;
        },
      });

      try {
        render(
          <WebComponentPreview
            chromeVariant="workstation"
            htmlContent="<main>Catalog</main>"
            executionSnapshotHtml="<main>Your Cart</main>"
            displayUrl="staging.tokomeerkat.id/cart"
            resolvedVfsPath="/app/cart.html"
            iframeRef={iframeRef}
            onNavigate={onNavigate}
            onResetSnapshot={onResetSnapshot}
          />,
        );

        expect(capturedSrcdoc).toContain('window.__VFS_NAVIGATE__');

        // Simulate postMessage arriving from the mounted iframe contentWindow
        const sourceWindow = iframeRef.current?.contentWindow ?? null;
        window.dispatchEvent(
          new MessageEvent('message', {
            data: { type: 'vfsNavigate', path: '/app/products.html' },
            source: sourceWindow,
          }),
        );

        expect(onResetSnapshot).toHaveBeenCalledTimes(1);
        expect(onNavigate).toHaveBeenCalledWith('/app/products.html');

        // Malicious path is rejected by parent-side defense-in-depth guard
        window.dispatchEvent(
          new MessageEvent('message', {
            data: { type: 'vfsNavigate', path: 'javascript:alert(1)' },
            source: sourceWindow,
          }),
        );
        expect(onNavigate).toHaveBeenCalledTimes(1);
      } finally {
        if (originalDescriptor) {
          Object.defineProperty(
            HTMLIFrameElement.prototype,
            'srcdoc',
            originalDescriptor,
          );
        }
      }
    });
  });
});
