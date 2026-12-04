/**
 * Pure helpers for the non-executing coding workspace. Code never leaves the browser: the judge is disabled, so
 * nothing is sent to the server, and drafts are kept in this browser's local storage only.
 */

/** Monaco language id for a question's language. Only Python is bundled; others get plain text. */
export function editorLanguage(language: string | null): 'python' | 'plaintext' {
  return language !== null && /^python/i.test(language) ? 'python' : 'plaintext';
}

/** A one-line comment header in the question's language, so an empty editor still explains itself. */
export function starterCode(language: string | null, header: string): string {
  return editorLanguage(language) === 'python' ? `# ${header}\n\n` : '';
}

export const MAX_DRAFT_LENGTH = 65536;

export function draftKey(questionId: string): string {
  return `cb.practice.draft.${questionId}`;
}

/** The saved draft, or null when there is none or storage is unavailable (private mode, quota). */
export function loadDraft(storage: Pick<Storage, 'getItem'> | undefined, questionId: string): string | null {
  try {
    return storage?.getItem(draftKey(questionId)) ?? null;
  } catch {
    return null;
  }
}

export function saveDraft(storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined, questionId: string, code: string): void {
  try {
    if (code.trim() === '') {
      storage?.removeItem(draftKey(questionId));
    } else {
      storage?.setItem(draftKey(questionId), code.slice(0, MAX_DRAFT_LENGTH));
    }
  } catch {
    // Drafts are a convenience; losing one is not an error worth showing.
  }
}

export function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
