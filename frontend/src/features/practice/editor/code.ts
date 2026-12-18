import type { CodingLanguage, CustomCodeCase } from '../types';

export const codingLanguages = {
  python3: 'Python 3',
  java: 'Java',
  javascript: 'JavaScript (Node.js)',
} satisfies Record<CodingLanguage, string>;

export function isCodingLanguage(value: string | null): value is CodingLanguage {
  return value !== null && Object.hasOwn(codingLanguages, value);
}

/** Monaco IDs for the bundled syntax highlighters. */
export function editorLanguage(language: string | null): 'python' | 'java' | 'javascript' | 'plaintext' {
  if (language === 'java' || language === 'javascript') return language;
  return language !== null && /^python/i.test(language) ? 'python' : 'plaintext';
}

export function starterCode(language: string | null, header: string): string {
  switch (editorLanguage(language)) {
    case 'python': return `# ${header}\n\n`;
    case 'java': return `public class Main {\n    public static void main(String[] args) {\n        // ${header}\n    }\n}\n`;
    case 'javascript': return `// ${header}\nconst input = require('fs').readFileSync(0, 'utf8');\n\n`;
    default: return '';
  }
}

export const MAX_DRAFT_LENGTH = 65536;
export const MAX_SOURCE_BYTES = 32 * 1024;
export const MAX_CASE_BYTES = 4 * 1024;
export const MAX_CUSTOM_CASES = 10;

const encoder = new TextEncoder();

export function exceedsBytes(text: string, maxBytes: number): boolean {
  return encoder.encode(text).length > maxBytes;
}

// Match Java's Character.isWhitespace, which treats non-breaking spaces as significant.
const controlSeparators = String.fromCharCode(0x1c, 0x1d, 0x1e, 0x1f);
const outputWhitespace = new RegExp(`[\\t\\v\\f ${controlSeparators}\\u1680\\u2000-\\u2006\\u2008-\\u200a\\u2028\\u2029\\u205f\\u3000]`, 'u');

/** Same output comparison as the server-side judge. */
export function normalizeOutput(output: string): string {
  const lines = output.replace(/\r\n?/g, '\n').split('\n').map((line) => {
    let end = line.length;
    while (end > 0 && outputWhitespace.test(line[end - 1])) end--;
    return line.slice(0, end);
  });
  while (lines.at(-1) === '') lines.pop();
  return lines.join('\n');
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

export function draftKey(questionId: string, language: CodingLanguage = 'python3'): string {
  const key = `cb.practice.draft.${questionId}`;
  return language === 'python3' ? key : `${key}.${language}`;
}

/** The saved draft, or null when there is none or storage is unavailable (private mode, quota). */
export function loadDraft(storage: Pick<Storage, 'getItem'> | undefined, questionId: string, language?: CodingLanguage): string | null {
  try {
    return storage?.getItem(draftKey(questionId, language)) ?? null;
  } catch {
    return null;
  }
}

export function saveDraft(storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined, questionId: string, code: string, language?: CodingLanguage): void {
  try {
    if (code.trim() === '') {
      storage?.removeItem(draftKey(questionId, language));
    } else {
      storage?.setItem(draftKey(questionId, language), code.slice(0, MAX_DRAFT_LENGTH));
    }
  } catch {
    // Drafts are a convenience; losing one is not an error worth showing.
  }
}

export function loadLanguage(questionId: string, fallback: string | null): CodingLanguage {
  try {
    const saved = browserStorage()?.getItem(`cb.practice.language.${questionId}`) ?? null;
    if (isCodingLanguage(saved)) return saved;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return isCodingLanguage(fallback) ? fallback : 'python3';
}

export function saveLanguage(questionId: string, language: CodingLanguage): void {
  try {
    browserStorage()?.setItem(`cb.practice.language.${questionId}`, language);
  } catch {
    // Editing can continue with the current selection.
  }
}

export function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
