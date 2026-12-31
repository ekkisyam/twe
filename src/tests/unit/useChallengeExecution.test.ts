import {
    describe,
    it,
    expect,
    mock,
    beforeEach,
    afterEach,
    spyOn,
} from 'bun:test';
import { renderHook, act } from '@testing-library/react';
import { useChallengeExecution } from '@/components/challenges/playground/use-challenge-execution';
import * as executor from '@/core/executor';
import * as storage from '@/lib/storage-adapter';
import i18n from '@/lib/i18n';
import {
    createChallenge,
    createPlaygroundProps,
    createPlaygroundState,
} from '@/tests/fixtures/playground';

describe('useChallengeExecution', () => {
    beforeEach(() => {
        void mock.module('@/core/executor/module-preloader', () => ({
            generatePreloadCode: () => '',
        }));

        void mock.module('@/lib/storage-adapter', () => ({
            storage: {
                getItem: mock(() => Promise.resolve(null)),
                setItem: mock(() => Promise.resolve()),
                removeItem: mock(() => Promise.resolve()),
                clear: mock(() => Promise.resolve()),
            },
        }));

        void mock.module('sonner', () => ({
            toast: {
                error: mock(),
                success: mock(),
            },
        }));
    });

    afterEach(() => {
        mock.restore();
    });
    const mockState = createPlaygroundState({
        code: 'console.log("hello")',
        selector: '',
        selectorType: 'css',
        fileContents: {},
        testResults: [],
        setTestResults: mock(),
        setConsoleLogs: mock(),
        setIsRunning: mock(),
        setHasPassed: mock(),
        setActiveTab: mock(),
        setCurrentVfsPath: mock(),
        previewValidation: null,
        setPreviewValidation: mock(),
        setCode: mock(),
        setSelector: mock(),
        setSelectorType: mock(),
        setResetCount: mock(),
        setIsResetConfirmOpen: mock(),
        setHintContent: mock(),
        setIsHintDialogOpen: mock(),
        setHintUsed: mock(),
        locale: 'en',
        isRunning: false,
        hasPassed: false,
        isCodeChallenge: true,
        isSelectorChallenge: false,
    });

    const mockProps = createPlaygroundProps({
        challenge: createChallenge({
            id: '1',
            slug: 'test',
            testCases: [
                {
                    id: 'case-1',
                    name: 'returns greeting',
                    expectedOutput: 'hello',
                },
            ],
            category: 'basics',
            starterCode: 'console.log("start")',
        }),
        onSubmit: mock(),
        userId: 'user1',
    });

    const mockIframe = { current: null };

    beforeEach(() => {});

    it('should run code successfully', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            returnValue: 'hello',
            executionTime: 100,
            logs: [],
        });

        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );

        await act(async () => {
            await result.current.handleRunCode();
        });

        expect(mockState.setIsRunning).toHaveBeenCalledWith(true);
        expect(mockState.setHasPassed).toHaveBeenCalledWith(true);
        expect(mockState.setTestResults).toHaveBeenCalledWith(
            expect.arrayContaining([expect.objectContaining({ passed: true })]),
        );
    });

    it('should handle execution failure', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'FAILED',
            output: 'Syntax Error',
            error: 'Syntax Error',
            executionTime: 0,
        });

        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );

        await act(async () => {
            await result.current.handleRunCode();
        });

        expect(mockState.setHasPassed).toHaveBeenCalledWith(false);
        expect(mockState.setTestResults).toHaveBeenCalledWith(
            expect.arrayContaining([
                expect.objectContaining({
                    passed: false,
                    error: 'Syntax Error',
                }),
            ]),
        );
    });

    it('should surface JavaScript syntax errors without allowing submission', async () => {
        const errorMessage =
            "SyntaxError: Unexpected token ';' near line 1";
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'FAILED',
            output: errorMessage,
            error: errorMessage,
            executionTime: 0,
        });

        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(mockState.setHasPassed).toHaveBeenCalledWith(false);
        expect(mockState.setTestResults).toHaveBeenCalledWith([
            expect.objectContaining({
                passed: false,
                error: errorMessage,
            }),
        ]);
    });

    it('should show TypeScript transpilation errors as failed results', async () => {
        const errorMessage =
            'Transpilation Error: Unexpected token in TypeScript source';
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'ERROR',
            output: errorMessage,
            error: errorMessage,
            executionTime: 0,
        });
        const state = createPlaygroundState({
            ...mockState,
            code: 'const value: = 1;',
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'TYPESCRIPT',
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
        expect(state.setTestResults).toHaveBeenCalledWith([
            expect.objectContaining({
                passed: false,
                error: errorMessage,
            }),
        ]);
    });

    it('should preserve timeout feedback as a failed result', async () => {
        const errorMessage =
            'Process timed out. Please review your logic for potential errors or long-running tasks.';
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'TIMEOUT',
            output: errorMessage,
            error: errorMessage,
            executionTime: 100,
        });

        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(mockState.setHasPassed).toHaveBeenCalledWith(false);
        expect(mockState.setTestResults).toHaveBeenCalledWith([
            expect.objectContaining({
                passed: false,
                error: errorMessage,
            }),
        ]);
    });

    it('should validate value mismatch for JS challenge', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            returnValue: 'wrong',
            executionTime: 100,
        });

        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );

        await act(async () => {
            await result.current.handleRunCode();
        });

        // Should fail because logic checks return value vs expected
        expect(mockState.setHasPassed).toHaveBeenCalledWith(false);
    });

    it('rejects Playwright code that skips task-specific validation methods', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            assertionCount: 1,
        });
        const state = createPlaygroundState({
            ...mockState,
            code: "await expect(page.locator('body')).toBeVisible();",
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'PLAYWRIGHT',
                validation: { requiredAssertions: ['toHaveText'] },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
    });

    it('shows localized feedback when a Playwright attempt has no assertions', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            assertionCount: 0,
        });
        const state = createPlaygroundState({
            ...mockState,
            locale: 'id',
            t: i18n.getFixedT('id'),
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'PLAYWRIGHT',
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
        expect(state.setTestResults).toHaveBeenCalledWith([
            expect.objectContaining({
                passed: false,
                error: state.t('challenges:playground.noAssertions'),
            }),
        ]);
    });

    it('shows localized feedback when a JavaScript result is undefined', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            returnValue: undefined,
        });
        const state = createPlaygroundState({
            ...mockState,
            locale: 'id',
            t: i18n.getFixedT('id'),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, mockProps, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
        expect(state.setTestResults).toHaveBeenCalledWith([
            expect.objectContaining({
                passed: false,
                error: state.t('challenges:playground.jsUndefined'),
            }),
        ]);
    });

    it('rejects masking methods forbidden by a challenge', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            assertionCount: 1,
        });
        const state = createPlaygroundState({
            ...mockState,
            code: "await page.waitForTimeout(1000); await expect(page.locator('body')).toBeVisible();",
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'PLAYWRIGHT',
                validation: { forbiddenMethods: ['waitForTimeout'] },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
    });

    it('rejects evaluate bypasses when a challenge forbids them', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            assertionCount: 1,
        });
        const state = createPlaygroundState({
            ...mockState,
            code: "await page.evaluate(() => document.querySelector('#confirmation'));",
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'PLAYWRIGHT',
                validation: { forbiddenMethods: ['evaluate'] },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
    });

    it('uses executed evidence and localized feedback for strict policies', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            executionTime: 100,
            error: 'The source-based fallback message',
            sourceAnalysis: {
                calledMethods: ['getByRole'],
                forbiddenMethods: [],
                structuralLocatorCalls: 0,
                forcedActions: [],
                directDomAccesses: [],
                swallowedErrorCount: 0,
                strictViolations: [],
            },
            runtimeTrace: { methodCalls: [], assertions: [] },
        });
        const state = createPlaygroundState({
            ...mockState,
            locale: 'id',
            t: i18n.getFixedT('id'),
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                type: 'PLAYWRIGHT',
                validation: {
                    requiredMethods: ['getByRole'],
                    policy: { requireExecutedEvidence: true },
                },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );
        await act(async () => result.current.handleRunCode());

        expect(state.setHasPassed).toHaveBeenCalledWith(false);
        expect(state.setTestResults).toHaveBeenCalledWith([
            {
                id: 'main',
                name: state.t('challenges:playground.results'),
                passed: false,
                error: state.t('challenges:playground.grading.missingEvidence', {
                    methods: 'getByRole',
                }),
                executionTime: 100,
            },
        ]);
    });

    it('should submit results if passed', () => {
        const { result } = renderHook(() =>
            useChallengeExecution(
                createPlaygroundState({ ...mockState, hasPassed: true }),
                mockProps,
                mockIframe,
            ),
        );

        act(() => {
            result.current.handleSubmit();
        });

        expect(mockProps.onSubmit).toHaveBeenCalled();
    });

    it('should validate selectors', () => {
        const selectorChallenge = createChallenge({
            ...mockProps.challenge,
            type: 'CSS_SELECTOR',
            targetSelector: '.target',
        });
        const selectorState = createPlaygroundState({
            ...mockState,
            isCodeChallenge: false,
            isSelectorChallenge: true,
            selector: '.target',
        });

        const { result } = renderHook(() =>
            useChallengeExecution(
                selectorState,
                createPlaygroundProps({
                    ...mockProps,
                    challenge: selectorChallenge,
                }),
                mockIframe,
            ),
        );

        act(() => {
            result.current.handleValidateSelector();
        });

        expect(mockState.setHasPassed).toHaveBeenCalledWith(true);
    });

    it('should report a useful error when a selector does not match', () => {
        const selectorChallenge = createChallenge({
            ...mockProps.challenge,
            type: 'CSS_SELECTOR',
            targetSelector: '.target',
        });
        const selectorState = createPlaygroundState({
            ...mockState,
            isCodeChallenge: false,
            isSelectorChallenge: true,
            selector: '.wrong-target',
            previewValidation: { isValid: false, matchCount: 0 },
        });

        const { result } = renderHook(() =>
            useChallengeExecution(
                selectorState,
                createPlaygroundProps({
                    ...mockProps,
                    challenge: selectorChallenge,
                }),
                mockIframe,
            ),
        );

        act(() => {
            result.current.handleValidateSelector();
        });

        expect(selectorState.setHasPassed).toHaveBeenCalledWith(false);
        expect(selectorState.setTestResults).toHaveBeenCalledWith([
            {
                id: 'selector',
                name: 'Selector Validation',
                passed: false,
                error: selectorState.t(
                    'challenges:playground.selectorMismatch',
                ),
            },
        ]);
    });

    it('should reset state on confirmReset', async () => {
        const { result } = renderHook(() =>
            useChallengeExecution(mockState, mockProps, mockIframe),
        );

        await act(async () => {
            await result.current.confirmReset();
        });

        // Check cleanup
        // The storage adapter method is intentionally inspected as a mock in this test.
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(storage.storage.removeItem).toHaveBeenCalled();
        expect(mockState.setCode).toHaveBeenCalledWith(expect.any(String)); // starterCode
        expect(mockState.setHasPassed).toHaveBeenCalledWith(false);
        expect(mockState.setTestResults).toHaveBeenCalledWith([]);
        expect(mockState.setIsResetConfirmOpen).toHaveBeenCalledWith(false);
    });

    it('should reset multi-file editor contents and per-file storage', async () => {
        const setFileContents = mock();
        const setSelectedFile = mock();
        const setOpenFiles = mock();
        const files = {
            '/app/products.html': '<h1>Products</h1>',
            '/tests/cart.spec.ts': 'starter test',
        };
        const fileState = createPlaygroundState({
            ...mockState,
            fileContents: {
                ...files,
                '/tests/cart.spec.ts': 'changed test',
            },
            setFileContents,
            setSelectedFile,
            setOpenFiles,
        });
        const fileProps = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                id: 'multi-file',
                type: 'PLAYWRIGHT',
                starterCode: 'starter test',
                files,
                editableFiles: ['/tests/cart.spec.ts'],
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(fileState, fileProps, mockIframe),
        );

        await act(async () => {
            await result.current.confirmReset();
        });

        expect(setFileContents).toHaveBeenCalledWith(files);
        expect(setSelectedFile).toHaveBeenCalledWith('/tests/cart.spec.ts');
        expect(setOpenFiles).toHaveBeenCalledWith(['/tests/cart.spec.ts']);
        // Check the mocked storage method directly to verify per-file cleanup.
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(storage.storage.removeItem).toHaveBeenCalledWith(
            'challenge-multi-file-user1-/tests/cart.spec.ts',
        );
    });

    it('should update file content on file change', () => {
        const fileState = createPlaygroundState({
            ...mockState,
            fileContents: { '/test.spec.ts': '' },
            setFileContents: mock(),
        });
        const fileProps = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                ...mockProps.challenge,
                editableFiles: ['/test.spec.ts'],
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(fileState, fileProps, mockIframe),
        );

        act(() => {
            result.current.handleFileChange('/test.spec.ts', 'new content');
        });

        expect(fileState.setFileContents).toHaveBeenCalledWith(
            expect.objectContaining({
                '/test.spec.ts': 'new content',
            }),
        );
        // Main file update also updates 'code' state
        expect(mockState.setCode).toHaveBeenCalledWith('new content');
    });

    it('captures snapshot URL and testNames without mutating live currentVfsPath on single Playwright runs', async () => {
        const setCurrentVfsPath = mock();
        const setExecutionHtmlSnapshot = mock();
        const setExecutionSnapshotUrl = mock();
        const setExecutionSnapshotStageId = mock();
        const setLastTestNames = mock();

        const execSpy = spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'All steps completed successfully',
            executionTime: 120,
            assertionCount: 2,
            finalHtmlSnapshot: '<h1>Your Cart</h1>',
            finalUrl: '/app/cart.html',
            testNames: ['adds mechanical keyboard to cart from catalog'],
        });

        const state = createPlaygroundState({
            ...mockState,
            currentVfsPath: '/app/products.html',
            setCurrentVfsPath,
            setExecutionHtmlSnapshot,
            setExecutionSnapshotUrl,
            setExecutionSnapshotStageId,
            setLastTestNames,
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                id: 'tme-101',
                slug: 'sprint1-tme-101-cart-triage',
                type: 'PLAYWRIGHT',
                files: {
                    '/tests/catalog.spec.ts': 'test code',
                    '/app/products.html': '<h1>Products</h1>',
                    '/app/cart.html': '<h1>Your Cart</h1>',
                },
                editableFiles: ['/tests/catalog.spec.ts'],
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );

        await act(async () => {
            await result.current.handleRunCode();
        });

        const calledOptions = execSpy.mock.calls[0]?.[2];
        expect(calledOptions?.onNavigate).toBeUndefined();
        expect(setCurrentVfsPath).not.toHaveBeenCalled();
        expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith('<h1>Your Cart</h1>');
        expect(setExecutionSnapshotUrl).toHaveBeenCalledWith('/app/cart.html');
        expect(setExecutionSnapshotStageId).toHaveBeenCalledWith(null);
        expect(setLastTestNames).toHaveBeenCalledWith([]);
        expect(setLastTestNames).toHaveBeenLastCalledWith([
            'adds mechanical keyboard to cart from catalog',
        ]);
    });

    it('captures verification gate snapshot URL, stageId, and testNames without mutating live currentVfsPath', async () => {
        const setCurrentVfsPath = mock();
        const setExecutionHtmlSnapshot = mock();
        const setExecutionSnapshotUrl = mock();
        const setExecutionSnapshotStageId = mock();
        const setLastTestNames = mock();
        const setVerificationGateSummary = mock();

        const gateSpy = spyOn(executor, 'runVerificationGate').mockResolvedValue({
            summary: {
                mode: 'resilience_ab',
                passed: true,
                totalExecutionTime: 95,
                stages: [
                    {
                        stageId: 'build-a',
                        label: 'Build A',
                        shortLabel: 'Build A',
                        expectedOutcome: 'pass',
                        actualStatus: 'PASSED',
                        passed: true,
                        statusBadge: 'build_passed',
                        executionTime: 45,
                    },
                    {
                        stageId: 'build-b',
                        label: 'Build B',
                        shortLabel: 'Build B',
                        expectedOutcome: 'pass',
                        actualStatus: 'PASSED',
                        passed: true,
                        statusBadge: 'build_passed',
                        executionTime: 50,
                    },
                ],
            },
            primaryResult: {
                status: 'PASSED',
                output: 'OK',
                executionTime: 45,
                assertionCount: 2,
                testNames: ['recovers from invalid password'],
            },
            snapshotHtml: '<h1>Dashboard</h1>',
            snapshotUrl: '/app/dashboard.html',
            snapshotStageId: 'build-b',
        });

        const state = createPlaygroundState({
            ...mockState,
            currentVfsPath: '/app/login.html',
            setCurrentVfsPath,
            setExecutionHtmlSnapshot,
            setExecutionSnapshotUrl,
            setExecutionSnapshotStageId,
            setLastTestNames,
            setVerificationGateSummary,
        });
        const props = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                id: 'tme-103',
                slug: 'sprint1-tme-103-resilient-login',
                type: 'PLAYWRIGHT',
                files: {
                    '/tests/login.spec.ts': 'test code',
                    '/app/login.html': '<h1>Login</h1>',
                    '/app/dashboard.html': '<h1>Dashboard</h1>',
                },
                editableFiles: ['/tests/login.spec.ts'],
                verificationGate: {
                    mode: 'resilience_ab',
                    previewToggleEnabled: true,
                    stages: [
                        {
                            id: 'build-a',
                            label: 'Build A',
                            shortLabel: 'Build A',
                            expectedOutcome: 'pass',
                            mismatchMessage: 'A failed',
                        },
                        {
                            id: 'build-b',
                            label: 'Build B',
                            shortLabel: 'Build B',
                            expectedOutcome: 'pass',
                            mismatchMessage: 'B failed',
                        },
                    ],
                },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, props, mockIframe),
        );

        await act(async () => {
            await result.current.handleRunCode();
        });

        const gateCallArg = gateSpy.mock.calls[0]?.[0];
        expect(gateCallArg?.onNavigate).toBeUndefined();
        expect(setCurrentVfsPath).not.toHaveBeenCalled();
        expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith('<h1>Dashboard</h1>');
        expect(setExecutionSnapshotUrl).toHaveBeenCalledWith('/app/dashboard.html');
        expect(setExecutionSnapshotStageId).toHaveBeenCalledWith('build-b');
        expect(setLastTestNames).toHaveBeenLastCalledWith([
            'recovers from invalid password',
        ]);
    });

    it('clears stale snapshot metadata on snapshot-less failure', async () => {
        const setExecutionHtmlSnapshot = mock();
        const setExecutionSnapshotUrl = mock();
        const setExecutionSnapshotStageId = mock();
        const setLastTestNames = mock();

        spyOn(executor, 'executePlaywrightCode').mockResolvedValueOnce({
            status: 'FAILED',
            output: 'Strict Mode Error',
            error: 'Strict Mode Error',
            executionTime: 0,
        });

        const playwrightState = createPlaygroundState({
            ...mockState,
            setExecutionHtmlSnapshot,
            setExecutionSnapshotUrl,
            setExecutionSnapshotStageId,
            setLastTestNames,
        });
        const playwrightProps = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                id: 'pw-strict',
                type: 'PLAYWRIGHT',
                htmlContent: '<div>Test</div>',
            }),
        });

        const { result: pwHook } = renderHook(() =>
            useChallengeExecution(playwrightState, playwrightProps, mockIframe),
        );
        await act(async () => {
            await pwHook.current.handleRunCode();
        });

        expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotUrl).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotStageId).toHaveBeenCalledWith(null);
        expect(setLastTestNames).toHaveBeenLastCalledWith([]);
    });

    it('preserves onNavigate callback for non-snapshot JS runs', async () => {
        const jsSetCurrentVfsPath = mock();
        const jsExecSpy = spyOn(
            executor,
            'executePlaywrightCode',
        ).mockResolvedValueOnce({
            status: 'PASSED',
            output: 'OK',
            returnValue: 'hello',
            executionTime: 10,
        });
        const jsState = createPlaygroundState({
            ...mockState,
            setCurrentVfsPath: jsSetCurrentVfsPath,
        });
        const { result: jsHook } = renderHook(() =>
            useChallengeExecution(jsState, mockProps, mockIframe),
        );
        await act(async () => {
            await jsHook.current.handleRunCode();
        });

        const jsOptions = jsExecSpy.mock.calls[0]?.[2];
        expect(typeof jsOptions?.onNavigate).toBe('function');
        jsOptions?.onNavigate?.('/next.html');
        expect(jsSetCurrentVfsPath).toHaveBeenCalledWith('/next.html');
    });

    it('preserves sprint .diff and .log artifact tabs and resets snapshot metadata on confirmReset', async () => {
        const setFileContents = mock();
        const setSelectedFile = mock();
        const setOpenFiles = mock();
        const setExecutionHtmlSnapshot = mock();
        const setExecutionSnapshotUrl = mock();
        const setExecutionSnapshotStageId = mock();
        const setLastTestNames = mock();
        const setNetworkLogs = mock();
        const setVerificationGateSummary = mock();
        const setCurrentVfsPath = mock();

        const files = {
            '/tests/catalog.spec.ts': 'starter spec',
            '/PR-39.diff': 'diff --git a/products.html b/products.html',
            '/ci-output.log': 'FAIL catalog.spec.ts',
            '/app/products.html': '<h1>Products</h1>',
            '/app/cart.html': '<h1>Your Cart</h1>',
        };
        const sprintState = createPlaygroundState({
            ...mockState,
            fileContents: {
                ...files,
                '/tests/catalog.spec.ts': 'edited spec',
            },
            executionHtmlSnapshot: '<h1>Your Cart</h1>',
            executionSnapshotUrl: '/app/cart.html',
            executionSnapshotStageId: 'pr-patch',
            lastTestNames: ['adds keyboard to cart'],
            currentVfsPath: '/app/cart.html',
            setFileContents,
            setSelectedFile,
            setOpenFiles,
            setExecutionHtmlSnapshot,
            setExecutionSnapshotUrl,
            setExecutionSnapshotStageId,
            setLastTestNames,
            setNetworkLogs,
            setVerificationGateSummary,
            setCurrentVfsPath,
        });
        const sprintProps = createPlaygroundProps({
            ...mockProps,
            challenge: createChallenge({
                id: 'sprint-tme-101',
                slug: 'sprint1-tme-101-cart-triage',
                type: 'PLAYWRIGHT',
                starterCode: 'starter spec',
                files,
                editableFiles: ['/tests/catalog.spec.ts'],
                sprint: {
                    sprintId: 'sprint-1-tokomeerkat',
                    sprintTitle: 'TokoMeerkat Storefront',
                    releaseVersion: 'v1.4.3',
                    ticketKey: 'TME-101',
                    ticketOrder: 1,
                    ticketType: 'ci_triage',
                    severity: 'critical',
                    environmentLabel: 'staging.tokomeerkat.id/products',
                    branchName: 'fix/tme-101',
                    reporter: { name: 'GitHub Actions', role: 'CI' },
                    contextNote: 'Context',
                    reproSteps: ['Step 1'],
                    acceptanceCriteria: ['Criterion 1'],
                    passNote: 'Verified',
                },
            }),
        });

        const { result } = renderHook(() =>
            useChallengeExecution(sprintState, sprintProps, mockIframe),
        );

        await act(async () => {
            await result.current.confirmReset();
        });

        expect(setOpenFiles).toHaveBeenCalledWith([
            '/tests/catalog.spec.ts',
            '/PR-39.diff',
            '/ci-output.log',
        ]);
        expect(setSelectedFile).toHaveBeenCalledWith('/tests/catalog.spec.ts');
        expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotUrl).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotStageId).toHaveBeenCalledWith(null);
        expect(setLastTestNames).toHaveBeenCalledWith([]);
        expect(setNetworkLogs).toHaveBeenCalledWith([]);
        expect(setVerificationGateSummary).toHaveBeenCalledWith(null);
        expect(setCurrentVfsPath).toHaveBeenCalledWith('/app/products.html');
    });

    it('clears snapshot URL and stageId when applying a reference solution', () => {
        const setExecutionHtmlSnapshot = mock();
        const setExecutionSnapshotUrl = mock();
        const setExecutionSnapshotStageId = mock();
        const setCode = mock();

        const state = createPlaygroundState({
            ...mockState,
            setCode,
            setExecutionHtmlSnapshot,
            setExecutionSnapshotUrl,
            setExecutionSnapshotStageId,
        });

        const { result } = renderHook(() =>
            useChallengeExecution(state, mockProps, mockIframe),
        );

        act(() => {
            result.current.handleApplySolution('const result = "hello";');
        });

        expect(setCode).toHaveBeenCalledWith('const result = "hello";');
        expect(setExecutionHtmlSnapshot).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotUrl).toHaveBeenCalledWith(null);
        expect(setExecutionSnapshotStageId).toHaveBeenCalledWith(null);
    });

    it('writes guest Sprint completion to localStorage only when unauthenticated', async () => {
        window.localStorage.clear();
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'PASSED',
            output: 'Success',
            assertionCount: 1,
            executionTime: 42,
            logs: [],
        });

        const sprintChallenge = createChallenge({
            id: 'sprint-tme-101',
            slug: 'sprint1-tme-101-cart-triage',
            type: 'PLAYWRIGHT',
            starterCode: 'expect(true).toBe(true);',
            sprint: {
                sprintId: 'tokomeerkat-sprint-1',
                sprintTitle: 'TokoMeerkat Storefront',
                releaseVersion: 'v1.4.3',
                ticketKey: 'TME-101',
                ticketOrder: 1,
                ticketType: 'ci_triage',
                severity: 'high',
                environmentLabel: 'staging.tokomeerkat.id/products',
                branchName: 'fix/tme-101',
                reporter: { name: 'GitHub Actions', role: 'CI' },
                contextNote: 'Context',
                reproSteps: ['Step 1'],
                acceptanceCriteria: ['Criterion 1'],
                passNote: 'Verified',
            },
        });

        const { result: authResult } = renderHook(() =>
            useChallengeExecution(
                createPlaygroundState({
                    ...mockState,
                    code: 'expect(true).toBe(true);',
                }),
                createPlaygroundProps({
                    ...mockProps,
                    challenge: sprintChallenge,
                    userId: 'user-123',
                }),
                mockIframe,
            ),
        );

        const { getGuestCompletedSprintSlugs } = await import(
            '@/lib/sprint-progress'
        );

        await act(async () => {
            await authResult.current.handleRunCode();
        });
        expect(getGuestCompletedSprintSlugs()).toEqual([]);

        const guestBaseProps = { ...mockProps };
        delete guestBaseProps.userId;
        const { result: guestResult } = renderHook(() =>
            useChallengeExecution(
                createPlaygroundState({
                    ...mockState,
                    code: 'expect(true).toBe(true);',
                }),
                createPlaygroundProps({
                    ...guestBaseProps,
                    challenge: sprintChallenge,
                }),
                mockIframe,
            ),
        );

        await act(async () => {
            await guestResult.current.handleRunCode();
        });
        expect(getGuestCompletedSprintSlugs()).toContain(
            'sprint1-tme-101-cart-triage',
        );
    });

    it('invokes onAttemptFailed for incomplete failed code and selector runs, and skips completed challenges', async () => {
        spyOn(executor, 'executePlaywrightCode').mockResolvedValue({
            status: 'FAILED',
            output: 'Assertion failed',
            error: 'Assertion failed',
            executionTime: 25,
        });

        const onAttemptFailed = mock();
        const { result: incompleteCode } = renderHook(() =>
            useChallengeExecution(
                mockState,
                createPlaygroundProps({
                    ...mockProps,
                    challenge: createChallenge({
                        ...mockProps.challenge,
                        isCompleted: false,
                    }),
                    onAttemptFailed,
                }),
                mockIframe,
            ),
        );
        await act(async () => {
            await incompleteCode.current.handleRunCode();
        });
        expect(onAttemptFailed).toHaveBeenCalledTimes(1);

        const onCompletedAttempt = mock();
        const { result: completedCode } = renderHook(() =>
            useChallengeExecution(
                mockState,
                createPlaygroundProps({
                    ...mockProps,
                    challenge: createChallenge({
                        ...mockProps.challenge,
                        isCompleted: true,
                    }),
                    onAttemptFailed: onCompletedAttempt,
                }),
                mockIframe,
            ),
        );
        await act(async () => {
            await completedCode.current.handleRunCode();
        });
        expect(onCompletedAttempt).not.toHaveBeenCalled();

        const onSelectorFailed = mock();
        const { result: selectorHook } = renderHook(() =>
            useChallengeExecution(
                createPlaygroundState({
                    ...mockState,
                    isCodeChallenge: false,
                    isSelectorChallenge: true,
                    selector: '.wrong',
                    previewValidation: { isValid: false, matchCount: 0 },
                }),
                createPlaygroundProps({
                    ...mockProps,
                    challenge: createChallenge({
                        ...mockProps.challenge,
                        type: 'CSS_SELECTOR',
                        targetSelector: '.right',
                        isCompleted: false,
                    }),
                    onAttemptFailed: onSelectorFailed,
                }),
                mockIframe,
            ),
        );
        act(() => {
            selectorHook.current.handleValidateSelector();
        });
        expect(onSelectorFailed).toHaveBeenCalledTimes(1);
    });
});
