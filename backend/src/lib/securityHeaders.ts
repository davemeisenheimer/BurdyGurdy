import type { RequestHandler } from 'express';

/**
 * Baseline browser protections for every response. The CSP is deliberately partial: a script-src
 * policy would have to list everything AdSense and Google Analytics load.
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':   "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  'Referrer-Policy':           'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options':    'nosniff',
  'X-Frame-Options':           'SAMEORIGIN',
};

export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.set(SECURITY_HEADERS);
  next();
};
