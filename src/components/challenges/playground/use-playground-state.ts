import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { generateTypeDefinitions } from '@/core/type-generator';
import { omitUndefined } from '@/lib/omit-undefined';
import { useMediaQuery } from '@/lib/use-media-query';
import type {
    ChallengePlaygroundProps,
    PlaygroundState
} from './types';
import type { TestResult } from '../test-results';
import type { LogEntry } from '../console-output';
import type { FormattedTraceStep } from '@/lib/execution-trace';
import type { VerificationGateSummary } from '@/core/executor/verification-gate';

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
        setFailedAttempts(0);
        setRevealedSolution(null);
        setHasRevealedSolution(false);
        setIsSolutionConfirmOpen(false);
        setActiveStageId(challenge.verificationGate?.stages[0]?.id ?? null);
        setVerificationGateSummary(null);

        if (challenge.files) {
            setFileContents({ ...challenge.files });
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
            setOpenFiles([...editable, ...artifactTabs]);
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

    const [currentVfsPath, setCurrentVfsPath] = useState<string>('/index.html');

    // Initialization effect for VFS path
    useEffect(() => {
        if (challenge.files) {
            const paths = Object.keys(challenge.files);
            if (paths.includes('/app/index.html')) {
                setCurrentVfsPath('/app/index.html');
            } else if (paths.includes('/index.html')) {
                setCurrentVfsPath('/index.html');
            } else if (paths.length > 0) {
                const htmlFile = paths.find(p => p.endsWith('.html'));
                const firstPath = paths[0];
                if (htmlFile) {
                    setCurrentVfsPath(htmlFile);
                } else if (firstPath) {
                    setCurrentVfsPath(firstPath);
                }
            }
        } else {
            setCurrentVfsPath('/index.html');
        }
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
