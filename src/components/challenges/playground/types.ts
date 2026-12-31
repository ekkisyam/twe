import type { TestResult } from '../test-results';
import type { LogEntry } from '../console-output';
import type { TFunction } from 'i18next';
import type { TypeDefinition } from '@/core/type-generator';
import type { VerificationGateSummary } from '@/core/executor/verification-gate';
import type {
    ChallengeValidationDefinition,
    SprintTicketMetadata,
    SprintTicketNavItem,
    VerificationGate,
} from '@/lib/content.types';
import type { FormattedTraceStep } from '@/lib/execution-trace';

export type ChallengeType =
    | 'JAVASCRIPT'
    | 'TYPESCRIPT'
    | 'PLAYWRIGHT'
    | 'CSS_SELECTOR'
    | 'XPATH_SELECTOR'
    | 'SELECTOR';

export interface Challenge {
    id: string;
    slug: string;
    title: string;
    description: string;
    type: ChallengeType;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    xp: number;
    instructions: string;
    hints?: string[];
    starterCode: string;
    htmlContent?: string;
    targetSelector?: string | string[];
    files?: Record<string, string>; // VFS: multi-page content for E2E challenges
    editableFiles?: string[]; // Which files user can edit
    preloadModules?: Record<
        string,
        {
            exports: string[];
            source: string;
        }
    >;

    testCases?: {
        id: string;
        name: string;
        input?: unknown;
        expectedOutput?: unknown;
    }[];
    expectedState?: {
        selector: string;
        visible?: boolean;
        hidden?: boolean;
        containsText?: string;
        count?: number;
        hasAttribute?: { name: string; value?: string | RegExp };
    }[];
    validation?: ChallengeValidationDefinition;
    sprint?: SprintTicketMetadata;
    verificationGate?: VerificationGate;
    sprintTickets?: SprintTicketNavItem[];
    category?: string;
    tutorial?: {
        slug: string;
        title: string;
    };
    isCompleted?: boolean;
    nextChallenge?: {
        slug: string;
        title: string;
    };
    prevChallenge?: {
        slug: string;
        title: string;
    };
}

export interface ChallengePlaygroundProps {
    challenge: Challenge;
    onSubmit?: (data: {
        code: string;
        passed: boolean;
        testResults: TestResult[];
        executionTime?: number;
        revealedSolution?: boolean;
    }) => void;
    onAttemptFailed?: (data: {
        code: string;
        testResults: TestResult[];
        executionTime?: number;
    }) => void;
    userId?: string;
    className?: string;
    hintUsed?: boolean; // Whether user has already used hint for this challenge
    initialHintContent?: string | null;
}

export interface PlaygroundState {
    // State
    code: string;
    setCode: (code: string) => void;
    selector: string;
    setSelector: (selector: string) => void;
    selectorType: 'css' | 'xpath';
    setSelectorType: (type: 'css' | 'xpath') => void;
    fileContents: Record<string, string>;
    setFileContents: (contents: Record<string, string>) => void;
    selectedFile: string;
    setSelectedFile: (file: string) => void;
    openFiles: string[];
    setOpenFiles: (files: string[]) => void;
    resetCount: number;
    setResetCount: (count: (prev: number) => number) => void;
    isResetConfirmOpen: boolean;
    setIsResetConfirmOpen: (open: boolean) => void;
    isHintDialogOpen: boolean;
    setIsHintDialogOpen: (open: boolean) => void;
    hintContent: string | null;
    setHintContent: (content: string | null) => void;
    storedHint: string | null;
    setStoredHint: (content: string | null) => void;
    hintUsed: boolean;
    setHintUsed: (used: boolean) => void;
    isMobile: boolean;
    isLayoutReady: boolean;
    setIsLayoutReady: (ready: boolean) => void;
    testResults: TestResult[];
    setTestResults: (results: TestResult[]) => void;
    consoleLogs: LogEntry[];
    setConsoleLogs: (logs: LogEntry[]) => void;
    resultsTab: 'results' | 'console';
    setResultsTab: (tab: 'results' | 'console') => void;
    isRunning: boolean;
    setIsRunning: (running: boolean) => void;
    hasPassed: boolean;
    setHasPassed: (passed: boolean) => void;
    activeTab: string;
    setActiveTab: (tab: string) => void;
    previewValidation: { isValid: boolean; matchCount: number } | null;
    setPreviewValidation: (
        validation: { isValid: boolean; matchCount: number } | null,
    ) => void;
    currentVfsPath: string;
    setCurrentVfsPath: (path: string) => void;
    revealedHintsCount: number;
    setRevealedHintsCount: (count: number) => void;
    traceSteps: FormattedTraceStep[];
    setTraceSteps: (steps: FormattedTraceStep[]) => void;
    networkLogs: import('@/core/executor').NetworkLogEntry[];
    setNetworkLogs: (logs: import('@/core/executor').NetworkLogEntry[]) => void;
    pickedLocator: string | null;
    setPickedLocator: (locator: string | null) => void;
    executionHtmlSnapshot: string | null;
    setExecutionHtmlSnapshot: (html: string | null) => void;
    executionSnapshotUrl: string | null;
    setExecutionSnapshotUrl: (url: string | null) => void;
    executionSnapshotStageId: string | null;
    setExecutionSnapshotStageId: (stageId: string | null) => void;
    lastTestNames: string[];
    setLastTestNames: (names: string[]) => void;
    failedAttempts: number;
    setFailedAttempts: (count: number | ((prev: number) => number)) => void;
    revealedSolution: string | null;
    setRevealedSolution: (solution: string | null) => void;
    hasRevealedSolution: boolean;
    setHasRevealedSolution: (revealed: boolean) => void;
    isSolutionConfirmOpen: boolean;
    setIsSolutionConfirmOpen: (open: boolean) => void;
    activeStageId: string | null;
    setActiveStageId: (stageId: string | null) => void;
    verificationGateSummary: VerificationGateSummary | null;
    setVerificationGateSummary: (summary: VerificationGateSummary | null) => void;

    // Derived
    isCodeChallenge: boolean;
    isSelectorChallenge: boolean;
    extraLibs?: TypeDefinition[];
    locale: string;
    t: TFunction;
}
