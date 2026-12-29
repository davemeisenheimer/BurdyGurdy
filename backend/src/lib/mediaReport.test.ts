import { describe, it, expect } from 'vitest';
import { validateMediaReport, buildMediaReportEmail, buildReportResolvedEmail } from './mediaReport';

const valid = { url: 'https://x.org/a.jpg', mediaType: 'photo', speciesCode: 'amerob', comName: 'American Robin', issueType: 'wrong_bird' };

describe('validateMediaReport', () => {
  it('accepts a minimal report, with blanks as null', () => {
    expect(validateMediaReport({ ...valid, wrongBird: '', description: null })).toEqual({
      ok: true,
      value: { ...valid, service: null, wrongBird: null, description: null, regionCode: null, notifyEmail: false, imageKey: null },
    });
  });
  it('accepts protocol-relative URLs, as xeno-canto returns', () => {
    expect(validateMediaReport({ ...valid, url: '//xeno-canto.org/1' }).ok).toBe(true);
  });
  it.each([
    ['missing url', { url: '' }],
    ['script url', { url: 'javascript:alert(1)' }],
    ['unknown media type', { mediaType: '<b>' }],
    ['unknown issue type', { issueType: 'toString' }],
    ['object instead of text', { comName: { a: 1 } }],
    ['oversized text', { description: 'x'.repeat(2001) }],
  ])('rejects %s', (_, change) => {
    expect(validateMediaReport({ ...valid, ...change }).ok).toBe(false);
  });
});

describe('report emails', () => {
  it('escape everything a user can supply', () => {
    const bad = '<img src=x>';
    const a = buildMediaReportEmail({ reporterName: bad, mediaType: 'photo', comName: bad, issueType: 'egg' });
    const b = buildReportResolvedEmail({ mediaType: bad, comName: bad, actionLabel: 'Done', note: bad });
    expect(a.html + b.html).not.toContain('<img');
    expect(a.html).toContain('contains egg');
    expect(b.html).toContain('Note from reviewer');
  });
});
