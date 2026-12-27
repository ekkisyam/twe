import { useState, useEffect, useRef } from 'react';
import { storage } from '@/lib/storage-adapter';

export function useEditorPersistence(
    storageKey: string | undefined,
    initialCode: string,
    onChange?: (code: string) => void,
    fallbackStorageKey?: string
) {
    const [code, setCode] = useState<string>(initialCode);
    const [isStorageLoaded, setIsStorageLoaded] = useState(!storageKey);

    // Use ref for onChange to avoid triggering effect on every render
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    // Load code from storage - only depends on storageKey and fallbackStorageKey
    useEffect(() => {
        let mounted = true;

        const readWithTimeout = async (key: string): Promise<string | null> => {
            const timeoutPromise = new Promise<null>((resolve) => {
                setTimeout(() => resolve(null), 1000);
            });
            return Promise.race([storage.getItem(key), timeoutPromise]);
        };

        const loadCode = async () => {
            if (!storageKey) {
                setIsStorageLoaded(true);
                return;
            }

            try {
                const saved = await readWithTimeout(storageKey);

                if (mounted) {
                    if (saved !== null) {
                        setCode(saved);
                        onChangeRef.current?.(saved);
                    } else if (
                        fallbackStorageKey &&
                        fallbackStorageKey !== storageKey
                    ) {
                        const guestSaved = await readWithTimeout(fallbackStorageKey);
                        if (mounted && guestSaved !== null) {
                            setCode(guestSaved);
                            onChangeRef.current?.(guestSaved);
                            void storage.setItem(storageKey, guestSaved);
                            void storage.removeItem(fallbackStorageKey);
                        }
                    }
                    setIsStorageLoaded(true);
                }
            } catch (err) {
                console.warn('Failed to load code from storage:', err);
                if (mounted) setIsStorageLoaded(true);
            }
        };

        if (storageKey) {
            setIsStorageLoaded(false);
            void loadCode();
        } else {
            setIsStorageLoaded(true);
        }

        return () => {
            mounted = false;
        };
    }, [storageKey, fallbackStorageKey]); // Removed initialCode and onChange from deps

    // Auto-save to storage with debounce
    useEffect(() => {
        if (storageKey && isStorageLoaded) {
            const debounceTimer = setTimeout(() => {
                void storage.setItem(storageKey, code);
            }, 500);
            return () => clearTimeout(debounceTimer);
        }
        return undefined;
    }, [code, storageKey, isStorageLoaded]);

    return {
        code,
        setCode,
        isStorageLoaded,
    };
}
