/**
 * What the media proxy may fetch and return. The proxy answers from our own origin, so fetching from
 * another host, or passing on a page or SVG, would let someone run script as our site.
 */

function isXenoCantoHost(hostname: string): boolean {
  return hostname === 'xeno-canto.org' || hostname.endsWith('.xeno-canto.org');
}

/** Parses a URL the proxy may fetch: https, default port, on xeno-canto.org or a subdomain. Otherwise null. */
export function parseProxyUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string') return null;
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== 'https:' || url.port !== '' || url.username || url.password) return null;
  return isXenoCantoHost(url.hostname) ? url : null;
}

/** axios `beforeRedirect` hook: every redirect hop must satisfy the same rule as the original URL. */
export function assertRedirectAllowed(options: Record<string, unknown>): void {
  if (!parseProxyUrl(options.href)) throw new Error('Redirect to a disallowed URL');
}

function mimeType(contentType: unknown): string {
  return typeof contentType === 'string' ? contentType.split(';')[0].trim().toLowerCase() : '';
}

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

/** The content type to send for an image, or null if it isn't a plain raster image (SVG can hold script). */
export function safeImageType(contentType: unknown): string | null {
  const type = mimeType(contentType);
  return IMAGE_TYPES.has(type) ? type : null;
}

/** The content type to send for audio, or null if upstream sent something else (e.g. an HTML page). */
export function safeAudioType(contentType: unknown): string | null {
  const type = mimeType(contentType);
  if (/^audio\/[a-z0-9.+-]+$/.test(type)) return type;
  // Unlabelled files are xeno-canto MP3s
  return type === '' || type === 'application/octet-stream' ? 'audio/mpeg' : null;
}
