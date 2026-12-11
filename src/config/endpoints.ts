const rawServerUrl = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim() || '';
const normalizedServerUrl = rawServerUrl.replace(/\/+$/, '');

export function getGeoApiUrl(): string {
  if (normalizedServerUrl) {
    return `${normalizedServerUrl}/api/geo`;
  }
  return '/api/geo';
}

export function getWebSocketUrl(): string {
  if (normalizedServerUrl) {
    const wsBase = normalizedServerUrl
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://');
    return `${wsBase}/ws`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export function isStaticHostingWithoutBackend(): boolean {
  if (normalizedServerUrl) return false;
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.github.io');
}
