import type { VerificationStage } from '@/lib/content.types';
import { omitUndefined } from '@/lib/omit-undefined';
import type { Challenge } from '../playground/types';
import { getInitialVfsPath } from '../playground/use-playground-state';

export type VerificationGateStage = VerificationStage;

export interface PreviewEnvironmentOption {
  id: string;
  label: string;
  tone?: 'buggy' | 'fixed' | 'neutral';
}

export interface SprintPreviewSnapshotContext {
  active: boolean;
  url?: string | null;
  stageId?: string | null;
}

export interface ResolvedPreviewConfig {
  htmlContent: string;
  files?: Record<string, string>;
  displayUrl?: string;
  resolvedVfsPath: string;
  activeStage?: VerificationGateStage;
  environments?: PreviewEnvironmentOption[];
  environmentOptions?: PreviewEnvironmentOption[];
  activeEnvironmentId?: string;
}

const FLOW_ARROW_SUFFIX_RE = /\s*(?:→|->).*$/;
const PROTOCOL_PREFIX_RE = /^https?:\/\//i;

function splitPathAndSuffix(rawPath: string): {
  pathname: string;
  suffix: string;
} {
  let trimmed = rawPath.trim();
  if (PROTOCOL_PREFIX_RE.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return {
        pathname: parsed.pathname || '/',
        suffix: `${parsed.search}${parsed.hash}`,
      };
    } catch {
      trimmed = trimmed.replace(PROTOCOL_PREFIX_RE, '');
    }
  }

  const queryIndex = trimmed.indexOf('?');
  const hashIndex = trimmed.indexOf('#');
  const suffixStart =
    queryIndex >= 0 && hashIndex >= 0
      ? Math.min(queryIndex, hashIndex)
      : Math.max(queryIndex, hashIndex);

  const rawPathname =
    suffixStart >= 0 ? trimmed.slice(0, suffixStart) : trimmed;
  const suffix = suffixStart >= 0 ? trimmed.slice(suffixStart) : '';

  const pathname = rawPathname
    ? rawPathname.startsWith('/')
      ? rawPathname
      : `/${rawPathname}`
    : '/';

  return { pathname, suffix };
}

function normalizeVfsRoute(rawPath: string): string {
  const { pathname, suffix } = splitPathAndSuffix(rawPath);
  let route = pathname;

  if (route === '/app' || route === '/app/') {
    route = '/';
  } else if (route.startsWith('/app/')) {
    route = route.slice('/app'.length);
  }

  if (route === '/index.html') {
    route = '/';
  } else if (route.endsWith('/index.html')) {
    route = route.slice(0, -'/index.html'.length) || '/';
  } else if (route.endsWith('.html')) {
    route = route.slice(0, -'.html'.length) || '/';
  }

  return `${route}${suffix}`;
}

function parseHostAndRoute(
  rawUrlOrLabel: string | undefined,
): { host: string; route: string } | undefined {
  if (!rawUrlOrLabel) return undefined;

  const cleaned = rawUrlOrLabel
    .replace(FLOW_ARROW_SUFFIX_RE, '')
    .trim()
    .replace(PROTOCOL_PREFIX_RE, '');
  if (!cleaned) return undefined;

  if (cleaned.startsWith('/')) {
    return { host: '', route: cleaned };
  }

  const slashIndex = cleaned.indexOf('/');
  if (slashIndex === -1) {
    return { host: cleaned, route: '' };
  }

  return {
    host: cleaned.slice(0, slashIndex),
    route: cleaned.slice(slashIndex),
  };
}

/**
 * Pure mapper turning sprint environment metadata, optional verification stage
 * URL path, and current/snapshot VFS path into a realistic browser address bar URL.
 */
export function formatPreviewDisplayUrl({
  environmentLabel,
  stageUrlPath,
  effectivePath,
  initialPath,
}: {
  environmentLabel?: string;
  stageUrlPath?: string;
  effectivePath: string;
  initialPath: string;
}): string | undefined {
  const envParts = parseHostAndRoute(environmentLabel);
  const stageParts = parseHostAndRoute(stageUrlPath);

  const baseHost =
    (stageParts?.host || undefined) ?? (envParts?.host || undefined);
  if (!baseHost) {
    return undefined;
  }

  const normalizedInitialPathname = splitPathAndSuffix(initialPath).pathname;
  const effectiveSource =
    effectivePath && effectivePath !== 'about:blank'
      ? effectivePath
      : initialPath;
  const { pathname: effectivePathname, suffix: effectiveSuffix } =
    splitPathAndSuffix(effectiveSource);

  let defaultRoute: string;
  if (stageParts) {
    if (stageParts.host) {
      defaultRoute = stageParts.route
        ? stageParts.route.endsWith('.html') ||
          stageParts.route.startsWith('/app/')
          ? normalizeVfsRoute(stageParts.route)
          : stageParts.route
        : '';
    } else if (
      stageParts.route === normalizedInitialPathname &&
      envParts?.route
    ) {
      defaultRoute = envParts.route;
    } else {
      defaultRoute = normalizeVfsRoute(stageParts.route);
    }
  } else {
    defaultRoute = envParts?.route ?? '';
  }

  if (effectivePathname === normalizedInitialPathname) {
    const resolvedDefault = defaultRoute || normalizeVfsRoute(initialPath);
    return `${baseHost}${resolvedDefault}${effectiveSuffix}`;
  }

  return `${baseHost}${normalizeVfsRoute(effectiveSource)}`;
}

/**
 * Resolve active HTML/VFS preview source, dynamic display URL, and optional
 * environment switcher metadata when a challenge defines a VerificationGate
 * or is displaying a post-run DOM snapshot.
 */
export function resolvePreviewConfig(
  challenge: Challenge,
  currentVfsPath: string,
  activeStageId: string | null,
  snapshot?: SprintPreviewSnapshotContext,
): ResolvedPreviewConfig {
  const gate = challenge.verificationGate;
  const stages = gate?.stages ?? [];
  const selectedStage =
    stages.find((stage) => stage.id === activeStageId) ?? stages[0];
  const snapshotStage =
    snapshot?.active && snapshot.stageId
      ? stages.find((stage) => stage.id === snapshot.stageId)
      : undefined;
  const activeStage = snapshotStage ?? selectedStage;

  const initialPath = getInitialVfsPath(challenge);
  const rawEffectivePath =
    snapshot?.active && snapshot.url && snapshot.url !== 'about:blank'
      ? snapshot.url
      : currentVfsPath;
  const resolvedVfsPath =
    rawEffectivePath && rawEffectivePath !== 'about:blank'
      ? rawEffectivePath
      : initialPath;

  const mergedFiles = challenge.files
    ? activeStage?.files
      ? { ...challenge.files, ...activeStage.files }
      : challenge.files
    : activeStage?.files;

  const htmlContent = mergedFiles
    ? Object.entries(mergedFiles).find(
        ([path]) => path === resolvedVfsPath,
      )?.[1] ||
      mergedFiles['/index.html'] ||
      Object.entries(mergedFiles).find(([path]) => path.endsWith('.html'))?.[1] ||
      '<div></div>'
    : activeStage?.htmlContent || challenge.htmlContent || '<div></div>';

  const displayUrl = challenge.sprint
    ? formatPreviewDisplayUrl({
        ...omitUndefined({
          environmentLabel: challenge.sprint.environmentLabel,
          stageUrlPath: activeStage?.urlPath,
        }),
        effectivePath: resolvedVfsPath,
        initialPath,
      })
    : undefined;

  const environments: PreviewEnvironmentOption[] | undefined =
    gate?.previewToggleEnabled && stages.length > 1
      ? stages.map((stage) => ({
          id: stage.id,
          label: stage.shortLabel,
          tone:
            gate.mode === 'red_green'
              ? stage.expectedOutcome === 'fail'
                ? ('buggy' as const)
                : ('fixed' as const)
              : ('neutral' as const),
        }))
      : undefined;

  return {
    htmlContent,
    resolvedVfsPath,
    ...omitUndefined({
      files: mergedFiles,
      displayUrl,
      activeStage,
      environments,
      environmentOptions: environments,
      activeEnvironmentId: environments && activeStage ? activeStage.id : undefined,
    }),
  };
}
