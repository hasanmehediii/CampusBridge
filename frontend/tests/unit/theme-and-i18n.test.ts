import { describe, expect, it } from 'vitest';
import { describeError } from '../../src/api/errors';
import { formError } from '../../src/components/form';
import { formatTemplate } from '../../src/lib/i18n';
import { translations } from '../../src/lib/translations';

describe('translations (en and bn)', () => {
  it('provides matching keys and non-empty strings for both English and Bangla', () => {
    expect(translations.en.common.brand).toBe('CampusBridge');
    expect(translations.bn.common.brand).toBe('CampusBridge');

    expect(translations.en.landing.tracks).toHaveLength(7);
    expect(translations.bn.landing.tracks).toHaveLength(7);
    expect(translations.en.footer.trackNames).toHaveLength(7);
    expect(translations.bn.footer.trackNames).toHaveLength(7);

    expect(translations.en.auth.loginTitle).toBe('Sign in');
    expect(translations.bn.auth.loginTitle).toBe('সাইন ইন');
    expect(translations.en.auth.createAccountBtn).toBe('Create account');
    expect(translations.bn.auth.createAccountBtn).toBe('অ্যাকাউন্ট তৈরি করুন');
  });

  it('formats template placeholders accurately', () => {
    expect(formatTemplate(translations.en.admin.pageBadge, { page: 2, total: 5 })).toBe('Page 2 of 5');
    expect(formatTemplate(translations.bn.admin.pageBadge, { page: 2, total: 5 })).toBe('পৃষ্ঠা 2 / 5');
  });

  it('localizes generic errors in both English and Bangla', () => {
    const unknown = new Error('boom');
    expect(describeError(unknown, 'en')).toBe(translations.en.common.unknownError);
    expect(describeError(unknown, 'bn')).toBe(translations.bn.common.unknownError);
    expect(formError(unknown, 'bn')).toBe(translations.bn.common.unknownError);
  });
});
