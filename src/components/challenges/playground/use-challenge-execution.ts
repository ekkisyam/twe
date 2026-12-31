import { useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    executePlaywrightCode,
    runVerificationGate,
    validateChallengeExecution,
} from '@/core/executor';
import type { ChallengeValidationFailure } from '@/core/executor';
import { generatePreloadCode } from '@/core/executor/module-preloader';
import { trackEvent } from '@/lib/analytics';
import { formatRuntimeTraceSteps } from '@/lib/execution-trace';
import { markGuestSprintTicketCompleted } from '@/lib/sprint-progress';
import { storage } from '@/lib/storage-adapter';
import { omitUndefined } from '@/lib/omit-undefined';
import { defaultSelectorStyles, e2eSelectorStyles } from './constants';
import { cancelPendingEditorSaves } from '../editor/use-editor-persistence';
import type { ElementInspectorInfo } from '../preview/types';
import { getInitialOpenFiles, getInitialVfsPath } from './use-playground-state';
import type { ChallengePlaygroundProps, PlaygroundState } from './types';
import type { TestResult } from '../test-results';
import type { SelectorType } from '../selector-input';

export interface ChallengeExecution {
    handleRunCode: () => Promise<void>;
    handleValidateSelector: () => void;
    handleReset: () => void;
    confirmReset: () => Promise<void>;
    handleSubmit: () => void;
    handleSelectorChange: (value: string, type: SelectorType) => void;
    handleFileChange: (path: string, newCode: string) => void;
    handleSelectFile: (path: string) => void;
    handleCloseFile: (path: string) => void;
    handlePreviewValidation: (result: {
        isValid: boolean;
        matchCount: number;
    }) => void;
    handleInspectElementClick: (info: ElementInspectorInfo) => void;
    handleRevealNextHint: () => void;
    handleApplySolution: (solution: string) => void;
    hintMutation: {
        isPending: boolean;
        mutate: () => void;
    };
    solutionMutation: {
        isPending: boolean;
        mutate: () => void;
    };
}

function formatValidationFailure(
    failure: ChallengeValidationFailure,
    t: PlaygroundState['t'],
): string {
    const methods = failure.methods?.join(', ') ?? '';
    const matcher = failure.methods?.[0] ?? 'assertion';

    switch (failure.kind) {
        case 'missing-required-evidence':
            return t('challenges:playground.grading.missingEvidence', {
                methods,
            });
        case 'forbidden-method':
            return t('challenges:playground.grading.forbiddenMethods', {
                methods,
            });
        case 'structural-locator':
            return t('challenges:playground.grading.structuralLocator');
        case 'forced-action':
            return t('challenges:playground.grading.forcedAction');
        case 'direct-dom-access':
            return t('challenges:playground.grading.directDomAccess');
        case 'swallowed-error':
            return t('challenges:playground.grading.swallowedError');
        case 'failed-assertion':
            return t('challenges:playground.grading.failedAssertion', {
                matcher,
            });
        case 'failed-action':
            return t('challenges:playground.grading.failedAction', {
                method: matcher,
            });
        case 'source-analysis-unavailable':
            return t('challenges:playground.grading.sourceAnalysisUnavailable');
    }
}

export function useChallengeExecution(
    state: PlaygroundState,
    props: ChallengePlaygroundProps,
    previewIframeRef: React.RefObject<HTMLIFrameElement | null>,
): ChallengeExecution {
    void previewIframeRef;
    const { challenge, onSubmit, onAttemptFailed, userId } = props;
    const {
        code,
        selector,
        fileContents,
        testResults,
        setTestResults,
        setConsoleLogs,
        setIsRunning,
        setHasPassed,
        setActiveTab,
        setCurrentVfsPath,
        previewValidation,
        setPreviewValidation,
        setCode,
        setFileContents,
        setSelectedFile,
        setOpenFiles,
        setSelector,
        setSelectorType,
        setResetCount,
        setIsResetConfirmOpen,
        setHintContent,
        setIsHintDialogOpen,
        setHintUsed,
        t,
        locale,
        hasPassed,
        isCodeChallenge,
        isSelectorChallenge,
    } = state;

    // Run code for Playwright/JS challenges
    const handleRunCode = useCallback(async () => {
        const needsHtmlRun = Boolean(
            (challenge.htmlContent || challenge.files) &&
                challenge.type !== 'JAVASCRIPT',
        );

        if (!isCodeChallenge) return;

        // Initial path is set by usePlaygroundState. We don't reset it here
        // to avoid blank previews for challenges starting on /app/ or other paths.

        if (needsHtmlRun && !state.isMobile && !challenge.sprint) {
            setActiveTab('preview');
        }

        setIsRunning(true);
        setTestResults([]);
        setConsoleLogs([]);
        state.setTraceSteps([]);
        state.setNetworkLogs([]);
        state.setVerificationGateSummary(null);
        state.setLastTestNames([]);

        await new Promise((resolve) => setTimeout(resolve, 100));

        try {
            let codeToRun = code;
            if (
                challenge.type === 'JAVASCRIPT' ||
                challenge.type === 'TYPESCRIPT'
            ) {
                codeToRun +=
                    '\nif (typeof result !== "undefined") return result;';
            }

            const initialHtml = challenge.files
                ? challenge.files['/index.html'] || '<div></div>'
                : challenge.htmlContent || '<div></div>';

            let preloadCode = '';
            if (challenge.preloadModules) {
                preloadCode = generatePreloadCode({
                    modules: challenge.preloadModules,
                    files: challenge.files || {},
                });
            }

            const sharedCssContent = challenge.category?.startsWith('e2e')
                ? e2eSelectorStyles
                : defaultSelectorStyles;

            const attemptCode = challenge.files
                ? JSON.stringify(fileContents)
                : code;

            if (challenge.verificationGate) {
                const gateOutput = await runVerificationGate({
                    code: preloadCode + '\n' + codeToRun,
                    gate: challenge.verificationGate,
                    baseHtml: initialHtml,
                    ...omitUndefined({
                        baseFiles: challenge.files,
                        onNavigate: needsHtmlRun
                            ? undefined
                            : (path: string) => setCurrentVfsPath(path),
                    }),
                    executeOptions: {
                        timeout: 8000,
                        ...omitUndefined({
                            expectedState: challenge.expectedState,
                            validation: challenge.validation,
                            interactionSequence:
                                challenge.validation?.interactionSequence,
                        }),
                        strictMode: challenge.type === 'PLAYWRIGHT',
                        cssContent: sharedCssContent,
                        isTypeScript:
                            challenge.type === 'TYPESCRIPT' ||
                            challenge.type === 'PLAYWRIGHT',
                    },
                });

                state.setVerificationGateSummary(gateOutput.summary);
                state.setTraceSteps(
                    formatRuntimeTraceSteps(
                        gateOutput.primaryResult.runtimeTrace,
                    ),
                );
                state.setNetworkLogs(
                    gateOutput.primaryResult.networkLogs ?? [],
                );
                const hasSnapshot = Boolean(
                    needsHtmlRun && gateOutput.snapshotHtml,
                );
                state.setExecutionHtmlSnapshot(
                    hasSnapshot ? (gateOutput.snapshotHtml ?? null) : null,
                );
                state.setExecutionSnapshotUrl(
                    hasSnapshot ? (gateOutput.snapshotUrl ?? null) : null,
                );
                state.setExecutionSnapshotStageId(
                    hasSnapshot ? (gateOutput.snapshotStageId ?? null) : null,
                );
                state.setLastTestNames(
                    gateOutput.primaryResult.testNames ?? [],
                );

                const mappedResults: TestResult[] = gateOutput.summary.stages.map(
                    (stage) => ({
                        id: stage.stageId,
                        name: stage.label,
                        passed: stage.passed,
                        ...omitUndefined({
                            error: stage.passed
                                ? undefined
                                : stage.validationFailure
                                  ? formatValidationFailure(
                                        stage.validationFailure,
                                        t,
                                    )
                                  : stage.error || stage.message,
                        }),
                        executionTime: stage.executionTime,
                    }),
                );

                setTestResults(mappedResults);
                setHasPassed(gateOutput.summary.passed);

                if (gateOutput.summary.passed && challenge.sprint && !userId) {
                    markGuestSprintTicketCompleted(challenge.slug);
                } else if (!gateOutput.summary.passed) {
                    state.setFailedAttempts((prev) => prev + 1);
                    if (!challenge.isCompleted && attemptCode.trim().length > 0) {
                        onAttemptFailed?.({
                            code: attemptCode,
                            testResults: mappedResults,
                            executionTime: gateOutput.summary.totalExecutionTime,
                        });
                    }
                }

                trackEvent('challenge_run', {
                    slug: challenge.slug,
                    type: challenge.type,
                    passed: gateOutput.summary.passed,
                    authenticated: Boolean(userId),
                });

                if (gateOutput.primaryResult.logs) {
                    setConsoleLogs(
                        gateOutput.primaryResult.logs.map((log) => ({
                            type: log.type as 'log' | 'warn' | 'error',
                            message: log.message,
                        })),
                    );
                }
                return;
            }

            const result = await executePlaywrightCode(
                preloadCode + '\n' + codeToRun,
                initialHtml,
                {
                    timeout: 10000,
                    ...omitUndefined({
                        files: challenge.files,
                        expectedState: challenge.expectedState,
                        validation: challenge.validation,
                        interactionSequence:
                            challenge.validation?.interactionSequence,
                        onNavigate: needsHtmlRun
                            ? undefined
                            : (path: string) => setCurrentVfsPath(path),
                    }),
                    strictMode: challenge.type === 'PLAYWRIGHT',
                    cssContent: sharedCssContent,
                    isTypeScript:
                        challenge.type === 'TYPESCRIPT' ||
                        challenge.type === 'PLAYWRIGHT',
                },
            );

            state.setTraceSteps(formatRuntimeTraceSteps(result.runtimeTrace));
            state.setNetworkLogs(result.networkLogs ?? []);
            const hasSnapshot = Boolean(
                needsHtmlRun && result.finalHtmlSnapshot,
            );
            state.setExecutionHtmlSnapshot(
                hasSnapshot ? (result.finalHtmlSnapshot ?? null) : null,
            );
            state.setExecutionSnapshotUrl(
                hasSnapshot ? (result.finalUrl ?? null) : null,
            );
            state.setExecutionSnapshotStageId(null);
            state.setLastTestNames(result.testNames ?? []);

            const grading = validateChallengeExecution(
                result,
                challenge.validation,
            );
            let validationPassed = grading.passed;
            let outputMessage = result.output;

            if (grading.failure) {
                result.status = 'FAILED';
                outputMessage = formatValidationFailure(grading.failure, t);
            }

            const hasExpectedState = (challenge.expectedState?.length ?? 0) > 0;
            // All Playwright challenges that aren't checking specific DOM state side-effects
            // generally require assertions to happen in the test code to be considered valid.
            const isAssertionChallenge =
                challenge.type === 'PLAYWRIGHT' && !hasExpectedState;

            if (
                isAssertionChallenge &&
                !hasExpectedState &&
                result.status === 'PASSED'
            ) {
                const assertionCount = result.assertionCount ?? 0;
                if (assertionCount === 0) {
                    validationPassed = false;
                    outputMessage = t('challenges:playground.noAssertions');
                    result.status = 'FAILED';
                } else {
                    outputMessage = t('challenges:playground.correct');
                }
            } else if (
                isCodeChallenge &&
                !isAssertionChallenge &&
                challenge.testCases?.[0] &&
                result.status === 'PASSED'
            ) {
                const expected = challenge.testCases[0].expectedOutput;
                const actual = result.returnValue;

                let expectedValue = expected;
                if (
                    expected &&
                    typeof expected === 'object' &&
                    'value' in expected
                ) {
                    expectedValue = (expected as { value: unknown }).value;
                }

                if (
                    actual != expectedValue &&
                    String(actual) !== String(expectedValue)
                ) {
                    validationPassed = false;
                    outputMessage =
                        actual === undefined
                            ? t('challenges:playground.jsUndefined')
                            : t('challenges:playground.jsMismatch');
                    result.status = 'FAILED';
                } else {
                    outputMessage = `${t('challenges:playground.correct')} Result is ${String(actual)}`;
                }
            }

            const testResult: TestResult = {
                id: 'main',
                name: t('challenges:playground.results'),
                passed: validationPassed,
                ...omitUndefined({
                    error: validationPassed
                        ? undefined
                        : grading.failure
                          ? outputMessage
                          : result.error || outputMessage,
                }),
                executionTime: result.executionTime,
            };

            setTestResults([testResult]);
            setHasPassed(validationPassed);
            if (validationPassed && challenge.sprint && !userId) {
                markGuestSprintTicketCompleted(challenge.slug);
            } else if (!validationPassed) {
                state.setFailedAttempts((prev) => prev + 1);
                if (!challenge.isCompleted && attemptCode.trim().length > 0) {
                    onAttemptFailed?.({
                        code: attemptCode,
                        testResults: [testResult],
                        ...omitUndefined({
                            executionTime: result.executionTime,
                        }),
                    });
                }
            }
            trackEvent('challenge_run', {
                slug: challenge.slug,
                type: challenge.type,
                passed: validationPassed,
                authenticated: Boolean(userId),
            });

            if (result.logs) {
                setConsoleLogs(
                    result.logs.map((log) => ({
                        type: log.type as 'log' | 'warn' | 'error',
                        message: log.message,
                    })),
                );
            }
        } catch (error) {
            state.setExecutionHtmlSnapshot(null);
            state.setExecutionSnapshotUrl(null);
            state.setExecutionSnapshotStageId(null);
            state.setLastTestNames([]);
            const errorResult: TestResult = {
                id: 'error',
                name: t('challenges:playground.executionError'),
                passed: false,
                error:
                    error instanceof Error
                        ? error.message
                        : t('common:messages.error'),
            };
            setTestResults([errorResult]);
            setHasPassed(false);
            state.setFailedAttempts((prev) => prev + 1);
            const fallbackAttemptCode = challenge.files
                ? JSON.stringify(fileContents)
                : code;
            if (
                !challenge.isCompleted &&
                fallbackAttemptCode.trim().length > 0
            ) {
                onAttemptFailed?.({
                    code: fallbackAttemptCode,
                    testResults: [errorResult],
                });
            }
        } finally {
            setIsRunning(false);
        }
    }, [
        code,
        fileContents,
        challenge,
        isCodeChallenge,
        onAttemptFailed,
        state.isMobile,
        state.setTraceSteps,
        state.setNetworkLogs,
        state.setExecutionHtmlSnapshot,
        state.setExecutionSnapshotUrl,
        state.setExecutionSnapshotStageId,
        state.setLastTestNames,
        state.setFailedAttempts,
        state.setVerificationGateSummary,
        setCurrentVfsPath,
        setActiveTab,
        setIsRunning,
        setTestResults,
        setConsoleLogs,
        setHasPassed,
        userId,
        t,
    ]);

    // AI Hint mutation
    const hintMutation = useMutation({
        mutationFn: async () => {
            const { getAIHint } = await import('@/server/ai.fn');

            let currentCode = isCodeChallenge ? code : selector;

            // For multi-file challenges (POM), bundle all files into the user attempt
            if (isCodeChallenge && challenge.files && fileContents) {
                currentCode = Object.entries(fileContents)
                    .map(([path, content]) => `// File: ${path}\n${content}`)
                    .join('\n\n');
            }

            return getAIHint({
                data: {
                    challengeSlug: challenge.slug,
                    userAttempt: currentCode || undefined,
                    locale,
                    staticHints: challenge.hints?.slice(
                        0,
                        state.revealedHintsCount,
                    ),
                },
            });
        },
        onSuccess: (result) => {
            setIsHintDialogOpen(false);

            if (result.success && result.hint) {
                setHintContent(result.hint);
                state.setStoredHint(result.hint);
                setHintUsed(true);
            } else if (!result.success && result.error) {
                toast.error(
                    t('challenges:hints.errorTitle', 'Hint Generation Failed'),
                    {
                        description: result.error,
                    },
                );
            }
        },
        onError: (error) => {
            console.error('[AI Hint] Error:', error);
            setIsHintDialogOpen(false);
            toast.error(t('challenges:hints.errorTitle', 'Error'), {
                description: t(
                    'challenges:hints.errorGeneric',
                    'Something went wrong. Please try again.',
                ),
            });
        },
    });

    const handlePreviewValidation = useCallback(
        (result: { isValid: boolean; matchCount: number }) => {
            setPreviewValidation(result);
        },
        [setPreviewValidation],
    );

    const handleValidateSelector = useCallback(() => {
        if (!isSelectorChallenge || !challenge.targetSelector) return;

        let isValid = false;
        if (previewValidation) {
            isValid = previewValidation.isValid;
        } else {
            const targetSelectors = Array.isArray(challenge.targetSelector)
                ? challenge.targetSelector
                : [challenge.targetSelector];
            isValid = targetSelectors.includes(selector);
        }

        setHasPassed(isValid);
        if (!isValid) {
            state.setFailedAttempts((prev) => prev + 1);
        }
        trackEvent('challenge_run', {
            slug: challenge.slug,
            type: challenge.type,
            passed: isValid,
            authenticated: Boolean(userId),
        });

        if (isValid) {
            setTestResults([
                {
                    id: 'selector',
                    name: 'Selector Validation',
                    passed: true,
                },
            ]);
        } else {
            const failedResult: TestResult = {
                id: 'selector',
                name: 'Selector Validation',
                passed: false,
                error: t('challenges:playground.selectorMismatch'),
            };
            setTestResults([failedResult]);
            if (!challenge.isCompleted && selector.trim().length > 0) {
                onAttemptFailed?.({
                    code: selector,
                    testResults: [failedResult],
                });
            }
        }
    }, [
        selector,
        challenge.slug,
        challenge.type,
        challenge.targetSelector,
        challenge.isCompleted,
        isSelectorChallenge,
        previewValidation,
        onAttemptFailed,
        setHasPassed,
        setTestResults,
        state.setFailedAttempts,
        userId,
        t,
    ]);

    const handleReset = useCallback(() => {
        setIsResetConfirmOpen(true);
    }, [setIsResetConfirmOpen]);

    const confirmReset = useCallback(async () => {
        const storageKey = userId
            ? `challenge-${challenge.id}-${userId}`
            : `challenge-${challenge.id}`;

        const storageKeys = challenge.files
            ? [
                  storageKey,
                  ...Object.keys(challenge.files).map(
                      (path) => `${storageKey}-${path}`,
                  ),
              ]
            : [storageKey];

        const uniqueStorageKeys = [...new Set(storageKeys)];
        cancelPendingEditorSaves(uniqueStorageKeys);

        await Promise.all(
            uniqueStorageKeys.map((key) => storage.removeItem(key)),
        );

        cancelPendingEditorSaves(uniqueStorageKeys);

        setCode(challenge.starterCode);
        if (challenge.files) {
            setFileContents({ ...challenge.files });
            const firstFile = Object.keys(challenge.files)[0];
            const editableFiles =
                challenge.editableFiles ?? (firstFile ? [firstFile] : []);
            setOpenFiles(getInitialOpenFiles(challenge));
            setSelectedFile(editableFiles[0] ?? '');
        }
        setSelector('');
        setTestResults([]);
        setHasPassed(false);
        setPreviewValidation(null);
        state.setTraceSteps([]);
        state.setNetworkLogs([]);
        state.setExecutionHtmlSnapshot(null);
        state.setExecutionSnapshotUrl(null);
        state.setExecutionSnapshotStageId(null);
        state.setLastTestNames([]);
        state.setVerificationGateSummary(null);
        setCurrentVfsPath(getInitialVfsPath(challenge));
        state.setFailedAttempts(0);
        setResetCount((prev) => prev + 1);
        setIsResetConfirmOpen(false);
    }, [
        challenge,
        userId,
        setCode,
        setSelector,
        setTestResults,
        setHasPassed,
        setPreviewValidation,
        state.setTraceSteps,
        state.setNetworkLogs,
        state.setExecutionHtmlSnapshot,
        state.setExecutionSnapshotUrl,
        state.setExecutionSnapshotStageId,
        state.setLastTestNames,
        state.setVerificationGateSummary,
        setCurrentVfsPath,
        state.setFailedAttempts,
        setResetCount,
        setFileContents,
        setSelectedFile,
        setOpenFiles,
        setIsResetConfirmOpen,
    ]);

    const handleSubmit = useCallback(() => {
        const submissionCode = isCodeChallenge
            ? challenge.files
                ? JSON.stringify(fileContents)
                : code
            : selector;
        const totalExecutionTime = testResults.reduce(
            (acc, r) => acc + (r.executionTime || 0),
            0,
        );

        onSubmit?.({
            code: submissionCode,
            passed: hasPassed,
            testResults,
            executionTime: totalExecutionTime,
            revealedSolution: state.hasRevealedSolution,
        });
    }, [
        code,
        selector,
        hasPassed,
        onSubmit,
        isCodeChallenge,
        testResults,
        challenge.files,
        fileContents,
        state.hasRevealedSolution,
    ]);

    const handleSelectorChange = useCallback(
        (value: string, type: SelectorType) => {
            setSelector(value);
            setSelectorType(type);
        },
        [setSelector, setSelectorType],
    );

    const handleFileChange = useCallback(
        (path: string, newCode: string) => {
            state.setFileContents({
                ...state.fileContents,
                [path]: newCode,
            });

            const mainFile = challenge.editableFiles?.[0] || '/test.spec.ts';
            if (path === mainFile) {
                setCode(newCode);
            }
        },
        [
            challenge.editableFiles,
            state.fileContents,
            state.setFileContents,
            setCode,
        ],
    );

    const handleSelectFile = useCallback(
        (path: string) => {
            state.setSelectedFile(path);
            if (!state.openFiles.includes(path)) {
                state.setOpenFiles([...state.openFiles, path]);
            }
        },
        [state.openFiles, state.setOpenFiles, state.setSelectedFile],
    );

    const handleCloseFile = useCallback(
        (path: string) => {
            const newOpenFiles = state.openFiles.filter((p) => p !== path);
            state.setOpenFiles(newOpenFiles);
            if (state.selectedFile === path) {
                const nextFile = newOpenFiles.at(-1);
                if (nextFile !== undefined) {
                    state.setSelectedFile(nextFile);
                }
            }
        },
        [
            state.openFiles,
            state.setOpenFiles,
            state.selectedFile,
            state.setSelectedFile,
        ],
    );

    const handleInspectElementClick = useCallback(
        (info: ElementInspectorInfo) => {
            if (challenge.type !== 'PLAYWRIGHT' || !info.suggestedLocator) {
                return;
            }
            state.setPickedLocator(info.suggestedLocator);
            void navigator.clipboard?.writeText(info.suggestedLocator);
            toast.success(
                t('challenges:playground.locatorCopied', {
                    locator: info.suggestedLocator,
                    defaultValue: 'Copied: {{locator}}',
                }),
            );
        },
        [challenge.type, state.setPickedLocator, t],
    );

    const handleRevealNextHint = useCallback(() => {
        const maxHints = challenge.hints?.length ?? 0;
        if (state.revealedHintsCount < maxHints) {
            state.setRevealedHintsCount(state.revealedHintsCount + 1);
        }
    }, [challenge.hints, state.revealedHintsCount, state.setRevealedHintsCount]);

    const solutionMutation = useMutation({
        mutationFn: async () => {
            const { getChallengeSolution } = await import(
                '@/server/challenges.fn'
            );
            return getChallengeSolution({
                data: { slug: challenge.slug, locale },
            });
        },
        onSuccess: (result) => {
            state.setIsSolutionConfirmOpen(false);
            if (result.success) {
                state.setRevealedSolution(result.solution);
                state.setHasRevealedSolution(true);
                trackEvent('solution_revealed', {
                    slug: challenge.slug,
                    failedAttempts: state.failedAttempts,
                });
            } else {
                toast.error(result.error);
            }
        },
        onError: (error) => {
            state.setIsSolutionConfirmOpen(false);
            toast.error(
                error instanceof Error
                    ? error.message
                    : t('common:messages.error'),
            );
        },
    });

    const handleApplySolution = useCallback(
        (solutionText: string) => {
            if (isSelectorChallenge) {
                handleSelectorChange(solutionText, state.selectorType);
                toast.success(
                    t('challenges:hints.solutionLoaded', 'Solution loaded'),
                );
                return;
            }

            let nextCode = solutionText;
            if (
                challenge.type === 'PLAYWRIGHT' &&
                !solutionText.includes('test(') &&
                !solutionText.includes('import ')
            ) {
                const indented = solutionText
                    .split('\n')
                    .map((line) => (line ? `  ${line}` : line))
                    .join('\n');
                nextCode = `import { test, expect } from '@playwright/test';\n\ntest('practice', async ({ page }) => {\n${indented}\n});`;
            }

            if (challenge.files) {
                const targetPath =
                    challenge.editableFiles?.[0] || '/test.spec.ts';
                handleFileChange(targetPath, nextCode);
            } else {
                setCode(nextCode);
            }
            state.setExecutionHtmlSnapshot(null);
            state.setExecutionSnapshotUrl(null);
            state.setExecutionSnapshotStageId(null);
            toast.success(
                t('challenges:hints.solutionLoaded', 'Solution loaded'),
            );
        },
        [
            isSelectorChallenge,
            handleSelectorChange,
            state.selectorType,
            challenge.type,
            challenge.files,
            challenge.editableFiles,
            handleFileChange,
            setCode,
            state.setExecutionHtmlSnapshot,
            state.setExecutionSnapshotUrl,
            state.setExecutionSnapshotStageId,
            t,
        ],
    );

    return {
        handleRunCode,
        handleValidateSelector,
        handleReset,
        confirmReset,
        handleSubmit,
        handleSelectorChange,
        handleFileChange,
        handleSelectFile,
        handleCloseFile,
        handlePreviewValidation,
        handleInspectElementClick,
        handleRevealNextHint,
        handleApplySolution,
        hintMutation,
        solutionMutation,
    };
}
