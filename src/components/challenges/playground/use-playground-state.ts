import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { generateTypeDefinitions } from '@/core/type-generator';
import { omitUndefined } from '@/lib/omit-undefined';
import { useMediaQuery } from '@/lib/use-media-query';
import type {
    Challenge,
    ChallengePlaygroundProps,
    PlaygroundState,
} from './types';
import type { TestResult } from '../test-results';
import type { LogEntry } from '../console-output';
import type { FormattedTraceStep } from '@/lib/execution-trace';
import type { VerificationGateSummary } from '@/core/executor/verification-gate';

export function getInitialVfsPath(challenge: Challenge): string {
    const stageFiles = challenge.verificationGate?.stages[0]?.files;
    const files = challenge.files
        ? stageFiles
            ? { ...challenge.files, ...stageFiles }
            : challenge.files
        : stageFiles;

    if (!files) {
        return '/index.html';
    }

    const paths = Object.keys(files);
    if (paths.includes('/app/index.html')) {
        return '/app/index.html';
    }
    if (paths.includes('/index.html')) {
        return '/index.html';
    }

    const htmlFile = paths.find((path) => path.endsWith('.html'));
    return htmlFile ?? '/index.html';
}

export function getInitialOpenFiles(challenge: Challenge): string[] {
    if (!challenge.files) {
        return [];
    }

    const allKeys = Object.keys(challenge.files);
    const firstFile = allKeys[0];
    const editable = challenge.editableFiles ?? (firstFile ? [firstFile] : []);
    const artifactTabs = challenge.sprint
        ? allKeys.filter(
              (key) =>
                  !editable.includes(key) &&
                  (key.endsWith('.diff') || key.endsWith('.log')),
          )
        : [];
    return [...editable, ...artifactTabs];
}

export function usePlaygroundState({
    challenge,
    hintUsed: initialHintUsed = false,
    initialHintContent,
}: ChallengePlaygroundProps): PlaygroundState {
    const { t, i18n } = useTranslation(['challenges', 'common']);
    const locale = i18n.language;

    const [code, setCode] = useState(challenge.starterCode);
    const [selector, setSelector] = useState('');

    // Multi-file state
    const [fileContents, setFileContents] = useState<Record<string, string>>(challenge.files || {});
    const [selectedFile, setSelectedFile] = useState<string>('');
    const [openFiles, setOpenFiles] = useState<string[]>([]);

    const [resetCount, setResetCount] = useState(0);
    const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

    // AI Hint state
    const [isHintDialogOpen, setIsHintDialogOpen] = useState(false);
    const [hintContent, setHintContent] = useState<string | null>(null);
    const [storedHint, setStoredHint] = useState<string | null>(initialHintContent || null);
    const [hintUsed, setHintUsed] = useState(initialHintUsed);

    const [selectorType, setSelectorType] = useState<'css' | 'xpath'>(
        challenge.type === 'XPATH_SELECTOR' ? 'xpath' : 'css',
    );

    const [revealedHintsCount, setRevealedHintsCount] = useState(0);
    const [traceSteps, setTraceSteps] = useState<FormattedTraceStep[]>([]);
    const [networkLogs, setNetworkLogs] = useState<
        import('@/core/executor').NetworkLogEntry[]
    >([]);
    const [pickedLocator, setPickedLocator] = useState<string | null>(null);
    const [executionHtmlSnapshot, setExecutionHtmlSnapshot] = useState<
        string | null
    >(null);
    const [executionSnapshotUrl, setExecutionSnapshotUrl] = useState<
        string | null
    >(null);
    const [executionSnapshotStageId, setExecutionSnapshotStageId] = useState<
        string | null
    >(null);
    const [lastTestNames, setLastTestNames] = useState<string[]>([]);
    const [failedAttempts, setFailedAttempts] = useState(0);
    const [revealedSolution, setRevealedSolution] = useState<string | null>(
        null,
    );
    const [hasRevealedSolution, setHasRevealedSolution] = useState(false);
    const [isSolutionConfirmOpen, setIsSolutionConfirmOpen] = useState(false);
    const [activeStageId, setActiveStageId] = useState<string | null>(
        challenge.verificationGate?.stages[0]?.id ?? null,
    );
    const [verificationGateSummary, setVerificationGateSummary] =
        useState<VerificationGateSummary | null>(null);

    // Keep this in sync with the playground's responsive CSS without a resize listener.
    const isMobile = useMediaQuery('(max-width: 1023px)');

    // Layout readiness state
    const isCodeChallenge =
        challenge.type === 'JAVASCRIPT' ||
        challenge.type === 'TYPESCRIPT' ||
        challenge.type === 'PLAYWRIGHT';
    const isSelectorChallenge =
        challenge.type === 'CSS_SELECTOR' || challenge.type === 'XPATH_SELECTOR';

    // Generate type definitions for the editor
    const extraLibs = useMemo(() => {
        if (!challenge.files && challenge.type !== 'PLAYWRIGHT') return undefined;
        return generateTypeDefinitions(challenge.files ?? {}, challenge.preloadModules);
    }, [challenge.files, challenge.preloadModules, challenge.type]);

    const [isLayoutReady, setIsLayoutReady] = useState(!isCodeChallenge);


    // Reset layout readiness when challenge ID changes
    const [prevChallengeId, setPrevChallengeId] = useState(challenge.id);
    if (challenge.id !== prevChallengeId) {
        setPrevChallengeId(challenge.id);
        setIsLayoutReady(!isCodeChallenge);
    }

    // Initialization/Reset effect when challenge changes
    useEffect(() => {
        setCode(challenge.starterCode);
        setSelector('');
        setSelectorType(challenge.type === 'XPATH_SELECTOR' ? 'xpath' : 'css');
        setTestResults([]);
        setHasPassed(false);
        setIsRunning(false);
        setActiveTab('instructions');
        setPreviewValidation(null);
        setHintContent(null);
        setHintUsed(initialHintUsed);
        setRevealedHintsCount(0);
        setTraceSteps([]);
        setNetworkLogs([]);
        setPickedLocator(null);
        setExecutionHtmlSnapshot(null);
        setExecutionSnapshotUrl(null);
        setExecutionSnapshotStageId(null);
        setLastTestNames([]);
        setFailedAttempts(0);
        setRevealedSolution(null);
        setHasRevealedSolution(false);
        setIsSolutionConfirmOpen(false);
        setActiveStageId(challenge.verificationGate?.stages[0]?.id ?? null);
        setVerificationGateSummary(null);

        if (challenge.files) {
            setFileContents({ ...challenge.files });
            const firstFile = Object.keys(challenge.files)[0];
            const editable = challenge.editableFiles ?? (firstFile ? [firstFile] : []);
            setOpenFiles(getInitialOpenFiles(challenge));
            setSelectedFile(editable[0] ?? '');
        } else {
            setFileContents({});
            setOpenFiles([]);
            setSelectedFile('');
        }
    }, [challenge.id]); // Minimize dependencies to avoid redundant resets

    const [testResults, setTestResults] = useState<TestResult[]>([]);
    const [consoleLogs, setConsoleLogs] = useState<LogEntry[]>([]);
    const [resultsTab, setResultsTab] = useState<'results' | 'console'>('results');

    const [isRunning, setIsRunning] = useState(false);
    const [hasPassed, setHasPassed] = useState(false);

    const [activeTab, setActiveTab] = useState('instructions');

    const [previewValidation, setPreviewValidation] = useState<{
        isValid: boolean;
        matchCount: number;
    } | null>(null);

    const [currentVfsPath, setCurrentVfsPath] = useState<string>(() =>
        getInitialVfsPath(challenge),
    );

    // Initialization effect for VFS path
    useEffect(() => {
        setCurrentVfsPath(getInitialVfsPath(challenge));
    }, [challenge.id]);

    return {
        code,
        setCode,
        selector,
        setSelector,
        selectorType,
        setSelectorType,
        fileContents,
        setFileContents,
        selectedFile,
        setSelectedFile,
        openFiles,
        setOpenFiles,
        resetCount,
        setResetCount,
        isResetConfirmOpen,
        setIsResetConfirmOpen,
        isHintDialogOpen,
        setIsHintDialogOpen,
        hintContent,
        setHintContent,
        storedHint,
        setStoredHint,
        hintUsed,
        setHintUsed,
        isMobile,
        isLayoutReady,
        setIsLayoutReady,
        testResults,
        setTestResults,
        consoleLogs,
        setConsoleLogs,
        resultsTab,
        setResultsTab,
        isRunning,
        setIsRunning,
        hasPassed,
        setHasPassed,
        activeTab,
        setActiveTab,
        previewValidation,
        setPreviewValidation,
        currentVfsPath,
        setCurrentVfsPath,
        revealedHintsCount,
        setRevealedHintsCount,
        traceSteps,
        setTraceSteps,
        networkLogs,
        setNetworkLogs,
        pickedLocator,
        setPickedLocator,
        executionHtmlSnapshot,
        setExecutionHtmlSnapshot,
        executionSnapshotUrl,
        setExecutionSnapshotUrl,
        executionSnapshotStageId,
        setExecutionSnapshotStageId,
        lastTestNames,
        setLastTestNames,
        failedAttempts,
        setFailedAttempts,
        revealedSolution,
        setRevealedSolution,
        hasRevealedSolution,
        setHasRevealedSolution,
        isSolutionConfirmOpen,
        setIsSolutionConfirmOpen,
        activeStageId,
        setActiveStageId,
        verificationGateSummary,
        setVerificationGateSummary,
        isCodeChallenge,
        isSelectorChallenge,
        ...omitUndefined({ extraLibs }),
        locale,
        t,
    };
}
