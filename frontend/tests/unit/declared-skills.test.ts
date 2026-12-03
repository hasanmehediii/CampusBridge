import { describe, expect, it } from 'vitest';
import { declaredLevelsOf, declaredSkillsBody, type StudentSkill } from '../../src/features/profile/api';

const skill = (skillId: string, declaredLevel: number, verifiedLevel = 0): StudentSkill => ({
  skillId, slug: skillId, name: skillId, category: 'Test', declaredLevel, verifiedLevel, evidenceAt: null,
});

describe('declared skills', () => {
  it('starts from declared levels only, ignoring verified-only skills', () => {
    expect(declaredLevelsOf([skill('a', 2), skill('b', 0, 3)])).toEqual({ a: 2 });
  });

  it('sends only valid levels and never a verified level', () => {
    const body = declaredSkillsBody({ a: 1, b: 3, c: 0, d: 4 });
    expect(body).toEqual({ skills: [{ skillId: 'a', level: 1 }, { skillId: 'b', level: 3 }] });
    expect(JSON.stringify(body)).not.toContain('verified');
  });

  it('can clear every declaration', () => {
    expect(declaredSkillsBody({})).toEqual({ skills: [] });
  });
});
