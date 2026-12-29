import { describe, it, expect } from 'vitest';
import { parseProxyUrl, assertRedirectAllowed, safeImageType, safeAudioType } from './proxyPolicy';

describe('parseProxyUrl', () => {
  it.each(['https://xeno-canto.org/123/download', 'https://www.xeno-canto.org/a.mp3'])('allows %s', u => {
    expect(parseProxyUrl(u)?.href).toBe(u);
  });
  it.each([
    'https://evil-xeno-canto.org/x.html',
    'https://evilxeno-canto.org/x',
    'https://xeno-canto.org.evil.com/x',
    'https://xeno-canto.org@evil.com/x',
    'https://user:pw@xeno-canto.org/x',
    'http://xeno-canto.org/x',
    'https://xeno-canto.org:8443/x',
    'file:///etc/passwd',
    'not a url',
    undefined,
    ['https://xeno-canto.org/a'],
  ])('rejects %s', u => {
    expect(parseProxyUrl(u)).toBeNull();
  });
});

describe('assertRedirectAllowed', () => {
  it('allows xeno-canto and rejects anything else', () => {
    expect(() => assertRedirectAllowed({ href: 'https://xeno-canto.org/b.mp3' })).not.toThrow();
    expect(() => assertRedirectAllowed({ href: 'http://169.254.169.254/' })).toThrow();
    expect(() => assertRedirectAllowed({})).toThrow();
  });
});

describe('content types', () => {
  it('passes audio and defaults unlabelled files to MP3', () => {
    expect(safeAudioType('audio/mpeg')).toBe('audio/mpeg');
    expect(safeAudioType('audio/x-wav; charset=binary')).toBe('audio/x-wav');
    expect(safeAudioType('application/octet-stream')).toBe('audio/mpeg');
    expect(safeAudioType(undefined)).toBe('audio/mpeg');
  });
  it('rejects pages, and SVG images', () => {
    expect(safeAudioType('text/html')).toBeNull();
    expect(safeImageType('text/html')).toBeNull();
    expect(safeImageType('image/svg+xml')).toBeNull();
    expect(safeImageType('image/png')).toBe('image/png');
  });
});
