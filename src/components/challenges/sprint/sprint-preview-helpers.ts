import type { Challenge } from '../playground/types';

export interface ResolvedPreviewConfig {
  htmlContent: string;
  files?: Record<string, string>;
  displayUrl?: string;
  environmentOptions?: Array<{
    id: string;
    label: string;
    tone?: 'buggy' | 'fixed' | 'neutral';
  }>;
  activeEnvironmentId?: string;
}

/**
 * Resolve active HTML/VFS preview source and optional environment switcher
 * metadata when a challenge defines a multi-stage VerificationGate.
 */
export function resolvePreviewConfig(
  challenge: Challenge,
  currentVfsPath: string,
  activeStageId: string | null,
): ResolvedPreviewConfig {
  const gate = challenge.verificationGate;
  const stages = gate?.stages ?? [];
  const activeStage =
    stages.find((stage) => stage.id === activeStageId) ?? stages[0];

  const mergedFiles = challenge.files
    ? activeStage?.files
      ? { ...challenge.files, ...activeStage.files }
      : challenge.files
    : activeStage?.files;

  const htmlContent = mergedFiles
    ? Object.entries(mergedFiles).find(([path]) => path === currentVfsPath)?.[1] ||
      mergedFiles['/index.html'] ||
      Object.entries(mergedFiles).find(([path]) => path.endsWith('.html'))?.[1] ||
      '<div></div>'
    : activeStage?.htmlContent || challenge.htmlContent || '<div></div>';

  const displayUrl =
    activeStage?.urlPath ?? challenge.sprint?.environmentLabel;

  const environmentOptions =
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
    ...(mergedFiles ? { files: mergedFiles } : {}),
    ...(displayUrl ? { displayUrl } : {}),
    ...(environmentOptions ? { environmentOptions } : {}),
    ...(environmentOptions && activeStage
      ? { activeEnvironmentId: activeStage.id }
      : {}),
  };
}
