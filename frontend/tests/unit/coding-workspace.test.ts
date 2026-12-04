import { describe, expect, it } from 'vitest';
import {
  draftKey,
  editorLanguage,
  exceedsBytes,
  loadDraft,
  MAX_DRAFT_LENGTH,
  saveDraft,
  starterCode,
} from '../../src/features/practice/editor/code';
import { learnText } from '../../src/features/learning/text';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe('coding workspace helpers', () => {
  it('maps question languages to the bundled Monaco languages', () => {
    expect(editorLanguage('python3')).toBe('python');
    expect(editorLanguage('Python')).toBe('python');
    expect(editorLanguage('java')).toBe('java');
    expect(editorLanguage('javascript')).toBe('javascript');
    expect(editorLanguage(null)).toBe('plaintext');
  });

  it('uses starters for each supported runtime', () => {
    expect(starterCode('python3', 'Write here')).toBe('# Write here\n\n');
    expect(starterCode('java', 'Write here')).toContain('public class Main');
    expect(starterCode('javascript', 'Write here')).toContain("readFileSync(0, 'utf8')");
  });

  it('saves, loads and clears drafts per question, capped in size', () => {
    const storage = memoryStorage();
    expect(loadDraft(storage, 'q1')).toBeNull();
    saveDraft(storage, 'q1', 'print(1)');
    expect(loadDraft(storage, 'q1')).toBe('print(1)');
    saveDraft(storage, 'q1', 'class Main {}', 'java');
    expect(loadDraft(storage, 'q1', 'java')).toBe('class Main {}');
    expect(loadDraft(storage, 'q1', 'javascript')).toBeNull();
    expect(loadDraft(storage, 'q1', 'python3')).toBe('print(1)');
    expect(loadDraft(storage, 'q2')).toBeNull();
    saveDraft(storage, 'q1', '   ');
    expect(storage.map.has(draftKey('q1'))).toBe(false);
    expect(loadDraft(storage, 'q1', 'java')).toBe('class Main {}');
    saveDraft(storage, 'q1', 'x'.repeat(MAX_DRAFT_LENGTH + 10));
    expect(loadDraft(storage, 'q1')).toHaveLength(MAX_DRAFT_LENGTH);
  });

  it('treats a failing or missing storage as no draft', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined,
    };
    expect(loadDraft(broken, 'q1')).toBeNull();
    expect(() => saveDraft(broken, 'q1', 'code')).not.toThrow();
    expect(loadDraft(undefined, 'q1')).toBeNull();
  });

  it('has the workspace text in English and Bangla', () => {
    for (const lang of ['en', 'bn'] as const) {
      const t = learnText(lang).practice;
      expect(t.judgeUnavailable).toBeTruthy();
      expect(t.run).toBeTruthy();
      expect(t.submitCode).toBeTruthy();
    }
  });

  it('limits run inputs by UTF-8 byte length', () => {
    expect(exceedsBytes('বাংলা', 15)).toBe(false);
    expect(exceedsBytes('বাংলা', 14)).toBe(true);
  });
});
