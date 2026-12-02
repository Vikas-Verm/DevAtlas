const LOCAL_DEVELOPMENT_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function getApprovedDevelopmentRendererUrl(value: string | undefined): URL | undefined {
  if (!value) return undefined;

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' || !LOCAL_DEVELOPMENT_HOSTS.has(parsed.hostname)) {
      return undefined;
    }
    if (parsed.username || parsed.password) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

export function isAllowedDevelopmentNavigation(rendererUrl: string, candidateUrl: string): boolean {
  const approved = getApprovedDevelopmentRendererUrl(rendererUrl);
  if (!approved) return false;

  try {
    const candidate = new URL(candidateUrl);
    return candidate.origin === approved.origin && candidate.pathname.startsWith(approved.pathname);
  } catch {
    return false;
  }
}
