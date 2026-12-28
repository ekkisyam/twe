import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { act, renderHook, waitFor } from '@testing-library/react';
import { storage } from '@/lib/storage-adapter';
import {
  cancelPendingEditorSaves,
  useEditorPersistence,
} from '@/components/challenges/editor/use-editor-persistence';

describe('useEditorPersistence guest draft migration', () => {
  const store = new Map<string, string>();
  let getItemSpy: ReturnType<typeof spyOn<typeof storage, 'getItem'>>;
  let setItemSpy: ReturnType<typeof spyOn<typeof storage, 'setItem'>>;
  let removeItemSpy: ReturnType<typeof spyOn<typeof storage, 'removeItem'>>;

  beforeEach(() => {
    store.clear();
    getItemSpy = spyOn(storage, 'getItem').mockImplementation((key: string) =>
      Promise.resolve(store.get(key) ?? null),
    );
    setItemSpy = spyOn(storage, 'setItem').mockImplementation(
      (key: string, value: string) => {
        store.set(key, value);
        return Promise.resolve();
      },
    );
    removeItemSpy = spyOn(storage, 'removeItem').mockImplementation(
      (key: string) => {
        store.delete(key);
        return Promise.resolve();
      },
    );
  });

  afterEach(() => {
    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    removeItemSpy.mockRestore();
  });

  it('migrates guest draft code into authenticated storage key when primary key is empty', async () => {
    store.set('challenge-pw-first-test', 'const guestAttempt = true;');
    let observedCode: string | undefined;
    const onChange = (next: string) => {
      observedCode = next;
    };

    const { result } = renderHook(() =>
      useEditorPersistence(
        'challenge-pw-first-test-user-1',
        'const starter = false;',
        onChange,
        'challenge-pw-first-test',
      ),
    );

    await waitFor(() => {
      expect(result.current.isStorageLoaded).toBe(true);
    });

    expect(result.current.code).toBe('const guestAttempt = true;');
    expect(observedCode).toBe('const guestAttempt = true;');
    expect(store.get('challenge-pw-first-test-user-1')).toBe(
      'const guestAttempt = true;',
    );
    expect(store.has('challenge-pw-first-test')).toBe(false);
  });

  it('does not overwrite existing authenticated user code with guest draft', async () => {
    store.set('challenge-pw-first-test', 'const guestAttempt = true;');
    store.set('challenge-pw-first-test-user-1', 'const savedUserCode = 42;');

    const { result } = renderHook(() =>
      useEditorPersistence(
        'challenge-pw-first-test-user-1',
        'const starter = false;',
        undefined,
        'challenge-pw-first-test',
      ),
    );

    await waitFor(() => {
      expect(result.current.isStorageLoaded).toBe(true);
    });

    expect(result.current.code).toBe('const savedUserCode = 42;');
    expect(store.get('challenge-pw-first-test-user-1')).toBe(
      'const savedUserCode = 42;',
    );
    expect(store.get('challenge-pw-first-test')).toBe(
      'const guestAttempt = true;',
    );
  });

  it('cancels a pending debounced save so stale code is not written after reset', async () => {
    const key = 'challenge-reset-race-test';
    const { result } = renderHook(() =>
      useEditorPersistence(key, 'const starter = true;'),
    );

    await waitFor(() => {
      expect(result.current.isStorageLoaded).toBe(true);
    });

    act(() => {
      result.current.setCode('// RESET_SENTINEL');
    });

    cancelPendingEditorSaves([key]);
    await storage.removeItem(key);

    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(store.has(key)).toBe(false);
  });
});
