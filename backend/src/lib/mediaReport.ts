// Pure helpers for player reports about photos and recordings: validation and email bodies.
import { escapeHtml } from './feedback';
import type { ValidationResult } from './feedback';

const ISSUE_LABELS = {
  wrong_bird:   'wrong bird',
  poor_quality: 'poor quality',
  confusing:    'confusing',
  nest:         'contains nest',
  egg:          'contains egg',
  other:        'other issue',
} as const;
export type MediaIssueType = keyof typeof ISSUE_LABELS;

export interface MediaReportInput {
  url: string; mediaType: 'photo' | 'audio'; service: string | null; speciesCode: string; comName: string;
  issueType: MediaIssueType; wrongBird: string | null; description: string | null; regionCode: string | null;
  notifyEmail: boolean; imageKey: string | null;
}

/** Trimmed text; null when blank or not a string; undefined when over the limit. */
function text(v: unknown, max: number): string | null | undefined {
  if (typeof v !== 'string' || !v.trim()) return null;
  const s = v.trim();
  return s.length > max ? undefined : s;
}

export function validateMediaReport(body: unknown): ValidationResult<MediaReportInput> {
  const b = (body ?? {}) as Record<string, unknown>;
  const fields = {
    url:         text(b.url, 2000),
    service:     text(b.service, 100),
    speciesCode: text(b.speciesCode, 20),
    comName:     text(b.comName, 120),
    wrongBird:   text(b.wrongBird, 200),
    description: text(b.description, 2000),
    regionCode:  text(b.regionCode, 40),
    imageKey:    text(b.imageKey, 2000),
  };
  const tooLong = Object.entries(fields).find(([, v]) => v === undefined);
  if (tooLong) return { ok: false, error: `${tooLong[0]} is too long` };
  const f = fields as Record<keyof typeof fields, string | null>;

  if (!f.url || !f.speciesCode || !f.comName) return { ok: false, error: 'Missing required fields' };
  if (!/^(https?:)?\/\//i.test(f.url)) return { ok: false, error: 'Invalid url' };
  if (b.mediaType !== 'photo' && b.mediaType !== 'audio') return { ok: false, error: 'Invalid mediaType' };
  if (typeof b.issueType !== 'string' || !Object.keys(ISSUE_LABELS).includes(b.issueType)) return { ok: false, error: 'Invalid issueType' };

  return {
    ok: true,
    value: {
      ...f, url: f.url, speciesCode: f.speciesCode, comName: f.comName,
      mediaType: b.mediaType, issueType: b.issueType as MediaIssueType, notifyEmail: b.notifyEmail === true,
    },
  };
}

interface EmailContent { subject: string; text: string; html: string }

export function buildMediaReportEmail(p: { reporterName: string; mediaType: string; comName: string; issueType: MediaIssueType }): EmailContent {
  const issue = ISSUE_LABELS[p.issueType];
  return {
    subject: `New ${p.mediaType} report for ${p.comName}`,
    text:    `${p.reporterName} submitted a new ${p.mediaType} report for ${p.comName}.\n\nIssue: ${issue}\n\nLog in and open the Curation panel to review it.`,
    html: `
                <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
                  <h2 style="color: #2d6a4f;">New media report</h2>
                  <p><strong>${escapeHtml(p.reporterName)}</strong> submitted a new <strong>${escapeHtml(p.mediaType)}</strong> report for <strong>${escapeHtml(p.comName)}</strong>.</p>
                  <p>Issue: ${escapeHtml(issue)}</p>
                  <p style="color: #666; font-size: 13px;">Log in and open the Curation panel to review it.</p>
                </div>
              `,
  };
}

export function buildReportResolvedEmail(p: { mediaType: string; comName: string; actionLabel: string; note: string | null }): EmailContent {
  return {
    subject: 'Your BurdyGurdy report has been reviewed',
    text:    `Your ${p.mediaType} report for ${p.comName} has been reviewed.\n\n${p.actionLabel}${p.note ? `\n\nNote from reviewer: ${p.note}` : ''}\n\nThank you for helping improve BurdyGurdy!`,
    html: `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
            <h2 style="color: #2d6a4f;">Your report has been reviewed</h2>
            <p>Your <strong>${escapeHtml(p.mediaType)}</strong> report for <strong>${escapeHtml(p.comName)}</strong> has been reviewed.</p>
            <p>${escapeHtml(p.actionLabel)}</p>
            ${p.note ? `<p><strong>Note from reviewer:</strong> ${escapeHtml(p.note)}</p>` : ''}
            <p style="color: #666; font-size: 13px;">Thank you for helping improve BurdyGurdy!</p>
          </div>
        `,
  };
}
