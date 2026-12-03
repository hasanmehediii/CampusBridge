const GITHUB_PREFIX_RE = /^https?:\/\/(?:www\.)?github\.com\/+/i;
const BARE_GITHUB_RE = /^(?:www\.)?github\.com\/+/i;
const HTTPS_PREFIX_RE = /^https:\/\//i;
const ANY_HTTP_RE = /^https?:\/\//i;

/** Formats a stored GitHub URL for editing inside a `https://github.com/` prefixed field. */
export function stripGithubPrefix(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value.trim().replace(GITHUB_PREFIX_RE, '');
}

/** Normalizes pasted/typed GitHub handle input so pasting a full GitHub URL doesn't duplicate the prefix. */
export function cleanGithubInput(raw: string): string {
  return raw
    .replace(GITHUB_PREFIX_RE, '')
    .replace(BARE_GITHUB_RE, '')
    .replace(/^[@/]+/, '');
}

/** Converts the GitHub field value to an absolute `https://` URL for the API, or `null` when blank. */
export function toGithubUrl(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  if (ANY_HTTP_RE.test(trimmed)) {
    return trimmed;
  }
  const handle = cleanGithubInput(trimmed);
  return handle === '' ? null : `https://github.com/${handle}`;
}

/** Formats a stored website/portfolio URL for editing inside a `https://` prefixed field. */
export function stripHttpsPrefix(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return value.trim().replace(HTTPS_PREFIX_RE, '');
}

/** Normalizes pasted/typed web URL input so pasting `https://...` doesn't duplicate the `https://` prefix. */
export function cleanWebInput(raw: string): string {
  return raw.replace(HTTPS_PREFIX_RE, '');
}

/** Converts a website/portfolio field value to an absolute `http(s)://` URL for the API, or `null` when blank. */
export function toHttpsUrl(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  return ANY_HTTP_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
}
