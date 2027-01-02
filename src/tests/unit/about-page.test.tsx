import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import aboutEn from '@/lib/i18n/resources/en/about.json';
import aboutId from '@/lib/i18n/resources/id/about.json';
import { AboutSpecimenHero } from '@/components/about/about-specimen-hero';
import { CareerTraceViewer } from '@/components/about/career-trace-viewer';
import { AboutPage } from '@/routes/$locale/about';

function collectShapeKeys(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      collectShapeKeys(item, `${prefix}[${index}]`),
    );
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .flatMap(([key, child]) =>
        collectShapeKeys(child, prefix ? `${prefix}.${key}` : key),
      )
      .sort();
  }
  return [prefix];
}

describe('Revamped About page (QA Dossier & Interactive Career Trace)', () => {
  afterEach(() => {
    cleanup();
    globalThis.mockLoaderData = {
      success: false,
      error: 'No mock loader data configured',
    };
  });

  describe('Bilingual i18n parity & privacy/SEO guards', () => {
    it('maintains identical nested schema keys between en and id about.json', () => {
      expect(collectShapeKeys(aboutEn)).toEqual(collectShapeKeys(aboutId));
    });

    it('preserves exact SEO title and description asserted by E2E tests', () => {
      expect(aboutEn.seo.title).toBe('About Ekki — TestingWithEkki');
      expect(aboutEn.seo.description).toBe(
        'Meet Ekki, the QA/SDET, mentor, and creator behind TestingWithEkki.',
      );
      expect(aboutId.seo.title).toBe('Tentang Ekki — TestingWithEkki');
      expect(aboutId.seo.description).toBe(
        'Kenali Ekki, QA/SDET, mentor, dan kreator di balik TestingWithEkki.',
      );
    });

    it('excludes personal phone, personal gmail, CV PDF link, and job-seeker phrasing', () => {
      const serialized = JSON.stringify({ en: aboutEn, id: aboutId });
      expect(serialized).not.toContain('Ekki_Syam_CV.pdf');
      expect(serialized).not.toContain('ekkisyam2310@gmail.com');
      expect(serialized).not.toContain('8131-241-6950');
      expect(serialized).not.toContain('6281312416950');
      expect(serialized.toLowerCase()).not.toContain('open to work');
      expect(serialized.toLowerCase()).not.toContain('hire me');
    });

    it('lists verified open-source project URLs in both locales', () => {
      const expectedUrls = [
        'https://ekkisyam.github.io/Latch/',
        'https://github.com/ekkisyam/klikagent',
        'https://github.com/ekkisyam/github-projects-e2e',
      ];
      expect(aboutEn.projects.items.map((item) => item.url)).toEqual(
        expectedUrls,
      );
      expect(aboutId.projects.items.map((item) => item.url)).toEqual(
        expectedUrls,
      );
      expect(aboutEn.projects.items[0]?.repoUrl).toBe(
        'https://github.com/ekkisyam/Latch',
      );
    });
  });

  describe('AboutSpecimenHero', () => {
    it('toggles Inspect DOM mode and exposes inspector readout cleanly', () => {
      render(<AboutSpecimenHero copy={aboutEn.specimen} />);

      const toggle = screen.getByTestId('about-inspect-toggle');
      expect(toggle.getAttribute('aria-pressed')).toBe('false');
      expect(screen.queryByTestId('about-inspect-panel')).toBeNull();
      expect(screen.getByText('Senior SDET 2 · Ninja Van')).toBeTruthy();

      fireEvent.click(toggle);
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByTestId('about-inspect-panel')).toBeTruthy();
      expect(
        screen.getByText(aboutEn.specimen.inspector.locator),
      ).toBeTruthy();

      fireEvent.click(toggle);
      expect(toggle.getAttribute('aria-pressed')).toBe('false');
      expect(screen.queryByTestId('about-inspect-panel')).toBeNull();
    });
  });

  describe('CareerTraceViewer', () => {
    it('renders 4 chronological chapters defaulting to chapter 4 and supports click + keyboard navigation', () => {
      render(<CareerTraceViewer copy={aboutEn.trace} />);

      const tabs = screen.getAllByRole('tab');
      expect(tabs).toHaveLength(4);
      expect(tabs[3]?.getAttribute('aria-selected')).toBe('true');
      expect(tabs[0]?.getAttribute('aria-selected')).toBe('false');

      const panels = screen.getAllByRole('tabpanel', { hidden: true });
      expect(panels).toHaveLength(4);
      expect(panels[3]?.hasAttribute('hidden')).toBe(false);
      expect(panels[0]?.getAttribute('hidden')).toBe('until-found');

      // Click chapter 2
      fireEvent.click(tabs[1]!);
      expect(tabs[1]?.getAttribute('aria-selected')).toBe('true');
      expect(panels[1]?.hasAttribute('hidden')).toBe(false);
      expect(panels[3]?.getAttribute('hidden')).toBe('until-found');

      // ArrowRight -> chapter 3
      fireEvent.keyDown(tabs[1]!, { key: 'ArrowRight' });
      expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
      expect(panels[2]?.hasAttribute('hidden')).toBe(false);

      // Home -> chapter 1
      fireEvent.keyDown(tabs[2]!, { key: 'Home' });
      expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');

      // End -> chapter 4
      fireEvent.keyDown(tabs[0]!, { key: 'End' });
      expect(tabs[3]?.getAttribute('aria-selected')).toBe('true');

      // ArrowLeft -> chapter 3
      fireEvent.keyDown(tabs[3]!, { key: 'ArrowLeft' });
      expect(tabs[2]?.getAttribute('aria-selected')).toBe('true');
    });

    it('toggles Play/Pause journey button cleanly', () => {
      render(<CareerTraceViewer copy={aboutEn.trace} />);

      const playButton = screen.getByTestId('career-trace-play');
      expect(playButton.getAttribute('aria-pressed')).toBe('false');

      // Starting from the last chapter rewinds to chapter 1 and begins playback
      fireEvent.click(playButton);
      expect(playButton.getAttribute('aria-pressed')).toBe('true');

      const tabs = screen.getAllByRole('tab');
      expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');

      // Pausing stops playback cleanly
      fireEvent.click(playButton);
      expect(playButton.getAttribute('aria-pressed')).toBe('false');
    });
  });

  describe('AboutPage route assembly', () => {
    it('renders social links including YouTube, omits CV download, and wires clickable ecosystem links without workshop on EN', () => {
      Reflect.set(globalThis, 'mockLoaderData', {
        modules: 9,
        lessons: 28,
        challenges: 112,
      });
      const { container } = render(<AboutPage />);

      expect(
        container.querySelector('a[href="/Ekki_Syam_CV.pdf"]'),
      ).toBeNull();
      expect(
        container.querySelector(
          'a[href="https://www.linkedin.com/in/ekkisyamsugiardi/"]',
        ),
      ).toBeTruthy();
      expect(
        container.querySelector('a[href="https://github.com/ekkisyam"]'),
      ).toBeTruthy();
      expect(
        container.querySelector(
          'a[href="https://www.youtube.com/@TestingWithEkki"]',
        ),
      ).toBeTruthy();

      const ecosystem = screen.getByTestId('about-ecosystem-grid');
      const links = Array.from(ecosystem.querySelectorAll('a')).map((a) =>
        a.getAttribute('href'),
      );
      expect(links).toEqual([
        '/$locale/learn',
        '/$locale/practice',
        '/$locale/labs',
      ]);

      // Ensure no heading elements are nested inside <summary>
      container.querySelectorAll('summary').forEach((summary) => {
        expect(
          summary.querySelector('h1, h2, h3, h4, h5, h6'),
        ).toBeNull();
      });
    });

    it('gates Ngulik Playwright ecosystem card strictly to Indonesian locale and keeps details accordion semantic', () => {
      const source = readFileSync(
        resolve(process.cwd(), 'src/routes/$locale/about.tsx'),
        'utf-8',
      );
      expect(source).toContain("locale === 'id'");
      expect(source).toContain('LocaleRoutes.playwrightWorkshop');
      expect(source).toContain('open={index === 0}');
      expect(source).not.toContain('Ekki_Syam_CV.pdf');
    });
  });
});
