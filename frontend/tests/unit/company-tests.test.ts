import { describe, expect, it } from 'vitest';
import { invitationAction } from '../../src/features/assessments/logic';
import { assessmentText } from '../../src/features/assessments/text';
import type { StudentInvitation } from '../../src/features/assessments/types';
import {
  emptyQuestion,
  emptySettings,
  moveQuestion,
  questionsFromDetail,
  questionsToInput,
  removeOption,
  settingsFromDetail,
  settingsToInput,
  validateQuestions,
  validateSettings,
  type QuestionDraft,
} from '../../src/features/recruiter/tests/testForm';
import type { CompanyTestDetail } from '../../src/features/recruiter/tests/types';

const NOW = Date.parse('2026-12-04T10:00:00Z');

const invitation = (patch: Partial<StudentInvitation> = {}): StudentInvitation => ({
  applicationId: null,
  id: 'i1',
  assessmentId: 't1',
  title: 'SQL screen',
  skill: { slug: 'sql', name: 'SQL' },
  organizationName: 'Acme Labs',
  jobTitle: 'Backend Intern',
  durationSeconds: 1200,
  passPercent: 60,
  questionCount: 2,
  status: 'INVITED',
  invitedAt: '2026-12-01T10:00:00Z',
  expiresAt: '2026-12-08T10:00:00Z',
  attemptId: null,
  attemptStatus: null,
  outcome: null,
  percent: null,
  ...patch,
});

const question = (patch: Partial<QuestionDraft> = {}): QuestionDraft => ({
  key: 'k',
  prompt: 'What is a primary key?',
  options: ['A unique row id', 'A foreign table'],
  correct: 0,
  points: '2',
  ...patch,
});

describe('invitationAction', () => {
  it('offers start before expiry and nothing after', () => {
    expect(invitationAction(invitation(), NOW)).toEqual({ kind: 'start' });
    expect(invitationAction(invitation({ expiresAt: '2026-12-04T09:59:59Z' }), NOW)).toEqual({ kind: 'expired' });
    expect(invitationAction(invitation({ status: 'EXPIRED' }), NOW)).toEqual({ kind: 'expired' });
  });

  it('resumes an open attempt and shows the result of an ended one, never a retake', () => {
    expect(invitationAction(invitation({ attemptId: 'a1', attemptStatus: 'IN_PROGRESS', status: 'STARTED' }), NOW)).toEqual(
      { kind: 'resume', attemptId: 'a1' },
    );
    expect(
      invitationAction(
        invitation({ attemptId: 'a1', attemptStatus: 'GRADED', status: 'GRADED', outcome: 'FAILED', percent: 40 }),
        NOW,
      ),
    ).toEqual({ kind: 'result', attemptId: 'a1' });
    // An ended attempt wins over a passed expiry.
    expect(
      invitationAction(invitation({ attemptId: 'a1', attemptStatus: 'GRADED', expiresAt: '2026-12-01T00:00:00Z' }), NOW),
    ).toEqual({ kind: 'result', attemptId: 'a1' });
  });
});

describe('company test form', () => {
  it('validates settings and converts them for the API', () => {
    expect(Object.keys(validateSettings(emptySettings()))).toEqual(['title', 'skill']);
    const errors = validateSettings({ title: 'x', descriptionMarkdown: '', skill: 'sql', durationMinutes: '0', passPercent: '101' });
    expect(Object.keys(errors)).toEqual(['durationMinutes', 'passPercent']);
    expect(
      settingsToInput({ title: ' SQL ', descriptionMarkdown: ' Read carefully ', skill: 'sql', durationMinutes: '20', passPercent: '60' }),
    ).toEqual({ title: 'SQL', descriptionMarkdown: 'Read carefully', skill: 'sql', durationMinutes: 20, passPercent: 60 });
  });

  it('validates questions', () => {
    expect(validateQuestions([])).toEqual({ questions: 'Add at least one question' });
    expect(validateQuestions([question()])).toEqual({});
    expect(validateQuestions([question({ prompt: ' ' })])).toHaveProperty('q0.prompt');
    expect(validateQuestions([question({ options: ['A', ' '] })])['q0.options']).toBe('Fill in every option or remove it');
    expect(validateQuestions([question({ options: ['A', 'A '] })])['q0.options']).toBe('Each option must be different');
    expect(validateQuestions([question({ options: ['A'] })])['q0.options']).toBe('Give 2 to 6 options');
    expect(validateQuestions([question({ correct: 2 })])['q0.options']).toBe('Mark the correct option');
    expect(validateQuestions([question({ points: '0' })])).toHaveProperty('q0.points');
    expect(validateQuestions([question({ points: '1.5' })])).toHaveProperty('q0.points');
  });

  it('keeps the same option correct when another is removed', () => {
    const q = question({ options: ['A', 'B', 'C'], correct: 2 });
    expect(removeOption(q, 0)).toMatchObject({ options: ['B', 'C'], correct: 1 });
    expect(removeOption(q, 2)).toMatchObject({ options: ['A', 'B'], correct: 0 });
    expect(removeOption({ ...q, correct: 0 }, 1)).toMatchObject({ options: ['A', 'C'], correct: 0 });
  });

  it('moves questions within bounds', () => {
    const a = emptyQuestion();
    const b = emptyQuestion();
    expect(a.key).not.toBe(b.key);
    expect(moveQuestion([a, b], 0, 1)).toEqual([b, a]);
    expect(moveQuestion([a, b], 0, -1)).toEqual([a, b]);
  });

  it('round-trips a saved test into the editor and back', () => {
    const detail: CompanyTestDetail = {
      id: 't1',
      title: 'SQL screen',
      descriptionMarkdown: '',
      skill: { slug: 'sql', name: 'SQL' },
      status: 'DRAFT',
      durationSeconds: 1200,
      passPercent: 60,
      questionCount: 1,
      totalPoints: 3,
      createdAt: '2026-12-04T10:00:00Z',
      publishedAt: null,
      questions: [
        {
          id: 'q1',
          position: 0,
          promptMarkdown: 'Isolation level?',
          points: 3,
          options: [
            { key: 'a', label: 'Integrity' },
            { key: 'b', label: 'Isolation' },
          ],
          correctOptionKey: 'b',
        },
      ],
    };
    expect(settingsFromDetail(detail)).toMatchObject({ durationMinutes: '20', passPercent: '60', skill: 'sql' });
    expect(questionsToInput(questionsFromDetail(detail))).toEqual([
      { promptMarkdown: 'Isolation level?', options: ['Integrity', 'Isolation'], correctOption: 1, points: 3 },
    ]);
  });
});

describe('invitation text', () => {
  it('has the same keys in English and Bangla', () => {
    expect(Object.keys(assessmentText('bn').invites)).toEqual(Object.keys(assessmentText('en').invites));
    expect(assessmentText('bn').result.companyBody).toBeTruthy();
  });
});
