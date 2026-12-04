import type { CustomCodeCase } from '../types';

/** Monaco language id for a question's language. Only Python is bundled; others get plain text. */
export function editorLanguage(language: string | null): 'python' | 'plaintext' {
  return language !== null && /^python/i.test(language) ? 'python' : 'plaintext';
}

/** A one-line comment header in the question's language, so an empty editor still explains itself. */
export function starterCode(language: string | null, header: string): string {
  return editorLanguage(language) === 'python' ? `# ${header}\n\n` : '';
}

export const MAX_DRAFT_LENGTH = 65536;
export const MAX_SOURCE_BYTES = 32 * 1024;
export const MAX_CASE_BYTES = 4 * 1024;
export const MAX_CUSTOM_CASES = 10;

const encoder = new TextEncoder();

export function exceedsBytes(text: string, maxBytes: number): boolean {
  return encoder.encode(text).length > maxBytes;
}

export function loadCustomCases(questionId: string): CustomCodeCase[] {
  try {
    const cases: unknown = JSON.parse(browserStorage()?.getItem(`cb.practice.cases.${questionId}`) ?? '[]');
    if (!Array.isArray(cases)) return [];
    return cases.slice(0, MAX_CUSTOM_CASES).filter((test): test is CustomCodeCase =>
      typeof test === 'object' && test !== null && typeof test.input === 'string'
      && (test.expected === null || typeof test.expected === 'string'),
    );
  } catch {
    return [];
  }
}

export function saveCustomCases(questionId: string, cases: CustomCodeCase[]): void {
  try {
    const storage = browserStorage();
    const key = `cb.practice.cases.${questionId}`;
    if (cases.length === 0) {
      storage?.removeItem(key);
    } else {
      storage?.setItem(key, JSON.stringify(cases));
    }
  } catch {
    // The cases are still available in the workspace if browser storage is unavailable.
  }
}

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
