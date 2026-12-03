import { describe, expect, it } from 'vitest';
import {
  cleanGithubInput,
  cleanWebInput,
  stripGithubPrefix,
  stripHttpsPrefix,
  toGithubUrl,
  toHttpsUrl,
} from '../../src/lib/urls';

describe('URL prefix helpers', () => {
  it('handles GitHub handles and full URLs cleanly', () => {
    expect(stripGithubPrefix('https://github.com/hasanmehediii')).toBe('hasanmehediii');
    expect(stripGithubPrefix('http://www.github.com/hasanmehediii')).toBe('hasanmehediii');
    expect(stripGithubPrefix(null)).toBe('');

    expect(cleanGithubInput('https://github.com/hasanmehediii')).toBe('hasanmehediii');
    expect(cleanGithubInput('github.com/hasanmehediii')).toBe('hasanmehediii');
    expect(cleanGithubInput('@hasanmehediii')).toBe('hasanmehediii');

    expect(toGithubUrl('hasanmehediii')).toBe('https://github.com/hasanmehediii');
    expect(toGithubUrl('https://github.com/hasanmehediii')).toBe('https://github.com/hasanmehediii');
    expect(toGithubUrl('   ')).toBeNull();
  });

  it('handles portfolio and organization website URLs cleanly', () => {
    expect(stripHttpsPrefix('https://hasanmehedi.vercel.app')).toBe('hasanmehedi.vercel.app');
    expect(stripHttpsPrefix('http://example.com')).toBe('http://example.com');
    expect(stripHttpsPrefix(null)).toBe('');

    expect(cleanWebInput('https://hasanmehedi.vercel.app')).toBe('hasanmehedi.vercel.app');
    expect(toHttpsUrl('hasanmehedi.vercel.app')).toBe('https://hasanmehedi.vercel.app');
    expect(toHttpsUrl('http://example.com')).toBe('http://example.com');
    expect(toHttpsUrl('  ')).toBeNull();
  });
});
