const GUEST_SPRINT_STORAGE_KEY = 'twe-sprint-completed-v1';

function canUseLocalStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined' &&
    typeof window.localStorage.getItem === 'function'
  );
}

/** Read guest-completed sprint ticket slugs from localStorage safely. */
export function getGuestCompletedSprintSlugs(): string[] {
  if (!canUseLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(GUEST_SPRINT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

/** Record a sprint ticket as verified for guests in localStorage. */
export function markGuestSprintTicketCompleted(slug: string): string[] {
  const existing = new Set(getGuestCompletedSprintSlugs());
  existing.add(slug);
  const next = [...existing];
  if (canUseLocalStorage()) {
    try {
      window.localStorage.setItem(
        GUEST_SPRINT_STORAGE_KEY,
        JSON.stringify(next),
      );
    } catch {
      // Ignore quota/storage access failures so gameplay continues uninterrupted.
    }
  }
  return next;
}

/** Clear guest sprint completion records from localStorage. */
export function clearGuestSprintProgress(): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.removeItem(GUEST_SPRINT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}

/** Check whether a sprint ticket is completed via server progress or guest localStorage. */
export function isSprintTicketCompleted(
  slug: string,
  serverCompleted: boolean,
  guestSlugs: readonly string[],
): boolean {
  return serverCompleted || guestSlugs.includes(slug);
}
