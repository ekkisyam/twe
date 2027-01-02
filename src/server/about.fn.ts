import { createServerFn } from '@tanstack/react-start';
import {
  getCachedCatalogTierTotals,
  getTutorialCatalogList,
} from './content-catalog.server';

export interface AboutCatalogSummary {
  modules: number;
  lessons: number;
  challenges: number;
}

/**
 * Returns live Learn/Practice counts from the bundled in-memory catalog.
 * Intentionally avoids D1 queries so the public About page stays zero-cost.
 */
export const getAboutCatalogSummary = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AboutCatalogSummary> => {
    const [tutorials, tierTotals] = await Promise.all([
      getTutorialCatalogList('en'),
      getCachedCatalogTierTotals(),
    ]);

    const modules = new Set(tutorials.map((item) => item.module.slug)).size;
    const lessons = tutorials.length;
    const challenges = Object.values(tierTotals).reduce(
      (sum, count) => sum + count,
      0,
    );

    return { modules, lessons, challenges };
  },
);
