import crypto from 'crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./models/HealthCheckLead.js', () => ({ default: { create: vi.fn(), countDocuments: vi.fn(), find: vi.fn(), findOne: vi.fn() } }));

import HealthCheckLead from './models/HealthCheckLead.js';
import { buildDiagnosticDocument, getHealthCheckStats, SHARE_WINDOW_DAYS, shareDiagnostic } from './controllers/healthCheckController.js';
import { leadIdSchema, shareDiagnosticSchema, submitHealthCheckSchema } from './validations/healthCheckValidation.js';
import { buildHealthStats, GAP_BELOW } from './utils/healthCheckStats.js';
import { buildAdminAnalytics, countBy, weekly, weekStart } from './utils/adminAnalytics.js';
import { CONSENT_TEXTS, SHARE_CONSENT_VERSION, buildLeadPayload, scoreHealthCheck } from '../src/utils/financialHealthCheck.js';
import { isValidPicks, OPTION_COUNTS, QUESTION_IDS, scorecardFromPicks } from '../src/utils/diagnostic/diagnosticData.js';

const best = () => Object.fromEntries(QUESTION_IDS.map((id) => [id, OPTION_COUNTS[id] - 1]));
const worst = () => Object.fromEntries(QUESTION_IDS.map((id) => [id, 0]));
const shareBody = (over = {}) => ({
  phone: '9876543210',
  profile: 'salaried',
  picks: best(),
  consent: { share: true, textVersion: SHARE_CONSENT_VERSION },
  ...over,
});

describe('diagnostic picks and scorecard', () => {
  it('accepts exactly q1..q10 with an option that exists', () => {
    expect(isValidPicks(best())).toBe(true);
    expect(isValidPicks(worst())).toBe(true);
  });
  it('rejects a missing question, an extra key, an option that does not exist and a non-integer', () => {
    const { q10, ...missing } = best();
    expect(q10).toBe(3);
    expect(isValidPicks(missing)).toBe(false);
    expect(isValidPicks({ ...best(), q11: 0 })).toBe(false);
    expect(isValidPicks({ ...best(), q6: 3 })).toBe(false); // q6 has 3 options
    expect(isValidPicks({ ...best(), q8: 3 })).toBe(false); // q8 has 3 options
    expect(isValidPicks({ ...best(), q1: 1.5 })).toBe(false);
    expect(isValidPicks({ ...best(), q1: -1 })).toBe(false);
    expect(isValidPicks(null)).toBe(false);
  });
  it('scores the best options as 100 / tier I and the weakest as 22 / tier III', () => {
    expect(scorecardFromPicks('salaried', best())).toMatchObject({ total: 100, tier: 'I' });
    const low = scorecardFromPicks('hni', worst());
    expect(low.total).toBe(22);
    expect(low.tier).toBe('III');
    expect(low.pillars).toEqual({ liquidity: 4, protection: 4, consolidation: 5, growth: 5, legacy: 4 });
  });
});

describe('shareDiagnosticSchema', () => {
  it('accepts a correct share request and normalises the phone', () => {
    const parsed = shareDiagnosticSchema.parse(shareBody({ phone: '+91 98765 43210' }));
    expect(parsed.phone).toBe('9876543210');
  });
  it('rejects a score, total or tier sent by the browser (the server recalculates them)', () => {
    expect(shareDiagnosticSchema.safeParse({ ...shareBody(), total: 100 }).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse({ ...shareBody(), tier: 'I' }).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse({ ...shareBody(), pillars: {} }).success).toBe(false);
  });
  it('rejects extra keys anywhere, a bad option, an unknown profile and a missing question', () => {
    expect(shareDiagnosticSchema.safeParse({ ...shareBody(), income: 500000 }).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ picks: { ...best(), note: 1 } })).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ picks: { ...best(), q6: 3 } })).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ profile: 'retired' })).success).toBe(false);
    const { q3, ...missing } = best();
    expect(q3).toBe(3);
    expect(shareDiagnosticSchema.safeParse(shareBody({ picks: missing })).success).toBe(false);
  });
  it('needs the ticked share consent with the share wording only', () => {
    expect(shareDiagnosticSchema.safeParse(shareBody({ consent: { share: false, textVersion: SHARE_CONSENT_VERSION } })).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ consent: { share: true, textVersion: 'hc-consent-v1' } })).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ consent: { share: true, textVersion: 'hc-start-consent-v1' } })).success).toBe(false);
    expect(shareDiagnosticSchema.safeParse(shareBody({ consent: { share: true, textVersion: SHARE_CONSENT_VERSION, extra: 1 } })).success).toBe(false);
  });
  it('rejects an invalid mobile number', () => {
    expect(shareDiagnosticSchema.safeParse(shareBody({ phone: '12345' })).success).toBe(false);
  });
});

describe('the callback request does not accept the share or start wording', () => {
  const values = { income: 10_000_000, expenses: 0, emi: 0, savings: 0, termCover: 0, healthCover: 0, investments: 0, overlap: 'no', business: 'na' };
  const payload = (textVersion) => {
    const p = buildLeadPayload({ fullName: 'Asha Rao', phone: '9876543210', result: scoreHealthCheck(values) });
    return { ...p, consent: { ...p.consent, textVersion } };
  };
  it('still accepts its own versions and rejects the others', () => {
    expect(submitHealthCheckSchema.safeParse(payload('hc-consent-v1')).success).toBe(true);
    expect(submitHealthCheckSchema.safeParse(payload(SHARE_CONSENT_VERSION)).success).toBe(false);
    expect(submitHealthCheckSchema.safeParse(payload('hc-start-consent-v1')).success).toBe(false);
  });
});

describe('leadIdSchema', () => {
  it('accepts only a 24-character hex id', () => {
    expect(leadIdSchema.safeParse('64b7f0c2a1b2c3d4e5f60718').success).toBe(true);
    expect(leadIdSchema.safeParse('64b7f0c2a1b2c3d4e5f6071').success).toBe(false);
    expect(leadIdSchema.safeParse({ $gt: '' }).success).toBe(false);
  });
});

describe('buildDiagnosticDocument', () => {
  const now = new Date('2026-12-05T10:00:00Z');
  it('recalculates the scores from the picks and stores the hash of the share wording', () => {
    const doc = buildDiagnosticDocument(shareDiagnosticSchema.parse(shareBody({ profile: 'hni', picks: worst() })), now);
    expect(doc).toMatchObject({ version: 'wfad-v1', profile: 'hni', total: 22, tier: 'III', sharedAt: now });
    expect(doc.pillars).toEqual({ liquidity: 4, protection: 4, consolidation: 5, growth: 5, legacy: 4 });
    expect(doc.consent).toEqual({
      share: true,
      textVersion: SHARE_CONSENT_VERSION,
      textHash: crypto.createHash('sha256').update(CONSENT_TEXTS[SHARE_CONSENT_VERSION]).digest('hex'),
      acceptedAt: now,
    });
  });
  it('ignores any score the body carries and copies only the ten picks', () => {
    const doc = buildDiagnosticDocument({ ...shareBody({ picks: { ...worst(), extra: 2 } }), total: 100, tier: 'I' }, now);
    expect(doc.total).toBe(22);
    expect(doc.tier).toBe('III');
    expect(Object.keys(doc.picks)).toEqual(QUESTION_IDS);
    expect(Object.keys(doc).sort()).toEqual(['consent', 'picks', 'pillars', 'profile', 'sharedAt', 'tier', 'total', 'version']);
  });
});

describe('shareDiagnostic', () => {
  const run = async (id, body) => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();
    await shareDiagnostic({ params: { id }, body }, res, next);
    await new Promise((r) => setTimeout(r, 0));
    return { res, next };
  };
  beforeEach(() => HealthCheckLead.findOne.mockReset());

  it('saves the scorecard on the matching start row and responds 200', async () => {
    const save = vi.fn().mockResolvedValue();
    const lead = { _id: '64b7f0c2a1b2c3d4e5f60718', createdAt: new Date(), save };
    HealthCheckLead.findOne.mockResolvedValue(lead);
    const body = shareDiagnosticSchema.parse(shareBody());
    const { res, next } = await run(lead._id, body);
    expect(HealthCheckLead.findOne).toHaveBeenCalledWith({ _id: lead._id, schemaVersion: 3, phone: '9876543210' });
    expect(save).toHaveBeenCalled();
    expect(lead.diagnostic.total).toBe(100);
    expect(lead.status).toBe('completed');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });
  it('answers 404 for a bad id, an unknown row or a row past the share window', async () => {
    const body = shareDiagnosticSchema.parse(shareBody());
    let out = await run('not-an-id', body);
    expect(out.next.mock.calls[0][0].statusCode).toBe(404);
    expect(HealthCheckLead.findOne).not.toHaveBeenCalled();

    HealthCheckLead.findOne.mockResolvedValue(null);
    out = await run('64b7f0c2a1b2c3d4e5f60718', body);
    expect(out.next.mock.calls[0][0].statusCode).toBe(404);

    const save = vi.fn();
    HealthCheckLead.findOne.mockResolvedValue({ createdAt: new Date(Date.now() - (SHARE_WINDOW_DAYS + 1) * 86400000), save });
    out = await run('64b7f0c2a1b2c3d4e5f60718', body);
    expect(out.next.mock.calls[0][0].statusCode).toBe(404);
    expect(save).not.toHaveBeenCalled();
  });
});

describe('getHealthCheckStats', () => {
  it('selects no name, phone, email or consent hash', async () => {
    const lean = vi.fn().mockResolvedValue([]);
    HealthCheckLead.find.mockReturnValue({ lean });
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await getHealthCheckStats({}, res, vi.fn());
    await new Promise((r) => setTimeout(r, 0));
    const projection = HealthCheckLead.find.mock.calls.at(-1)[1];
    expect(projection).not.toMatch(/fullName|phone|email|textHash/);
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

describe('buildHealthStats', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  const shared = (profile, picks, at) => {
    const card = scorecardFromPicks(profile, picks);
    return { schemaVersion: 3, createdAt: at, diagnostic: { profile, picks, pillars: card.pillars, total: card.total, tier: card.tier, sharedAt: at } };
  };
  const rows = [
    shared('salaried', best(), new Date('2026-12-05T09:00:00Z')),
    shared('hni', worst(), new Date('2026-12-04T09:00:00Z')),
    shared('salaried', { ...best(), q3: 0, q4: 1 }, new Date('2026-12-04T10:00:00Z')),
    { schemaVersion: 3, createdAt: new Date('2026-12-03T09:00:00Z') },
    { schemaVersion: 2, createdAt: new Date('2026-10-01T09:00:00Z'), result: { score: 80, band: 'strong' } },
    { schemaVersion: 2, createdAt: new Date('2026-10-02T09:00:00Z'), result: { score: 40, band: 'attention' } },
    { createdAt: new Date('2026-01-01T09:00:00Z') },
  ];
  const stats = buildHealthStats(rows, now);

  it('counts started, shared, callback and legacy rows and the share rate', () => {
    expect(stats.totals).toEqual({ all: 7, started: 4, shared: 3, callbacks: 2, legacy: 1, shareRate: 75 });
  });
  it('builds 30 days, oldest first, ending today', () => {
    expect(stats.daily).toHaveLength(30);
    expect(stats.daily.at(-1)).toEqual({ date: '2026-12-05', started: 1, shared: 1 });
    expect(stats.daily.at(-2)).toEqual({ date: '2026-12-04', started: 2, shared: 2 });
    expect(stats.daily.at(-3)).toEqual({ date: '2026-12-03', started: 1, shared: 0 });
  });
  it('splits tiers, profiles, score buckets and average pillars', () => {
    const d = stats.diagnostic;
    expect(d.count).toBe(3);
    expect(d.profiles).toEqual({ salaried: 2, business: 0, hni: 1, early: 0 });
    expect(d.tiers.III).toBe(1);
    expect(d.buckets.reduce((s, b) => s + b.count, 0)).toBe(3);
    expect(d.buckets[9].count).toBe(1); // the 100
    expect(d.buckets[2].count).toBe(1); // the 22
    expect(d.pillarGaps.protection).toBe(2); // worst + q3/q4 low (4+10)/2 = 7
    expect(d.avgPillars.liquidity).toBe(14.7);
  });
  it('counts each chosen option and ranks the most common gaps first', () => {
    const q3 = stats.diagnostic.questions.find((q) => q.id === 'q3');
    expect(q3.counts).toEqual([2, 0, 0, 1]);
    expect(q3.gaps).toBe(2);
    expect(stats.diagnostic.topIssues[0]).toEqual({ questionId: 'q3', count: 2, share: 66.7 });
    expect(stats.diagnostic.topIssues.every((x) => x.count > 0)).toBe(true);
    expect(GAP_BELOW).toBe(11);
  });
  it('summarises the older callback scores', () => {
    expect(stats.callbacks).toEqual({ count: 2, bands: { strong: 1, good: 0, attention: 1 }, avgScore: 60 });
  });
  it('returns empty numbers for no rows and never leaks names or numbers', () => {
    const empty = buildHealthStats([], now);
    expect(empty.diagnostic.avgTotal).toBeNull();
    expect(empty.diagnostic.topIssues).toEqual([]);
    const withPii = buildHealthStats([{ ...rows[0], fullName: 'Asha Rao', phone: '9876543210' }], now);
    expect(JSON.stringify(withPii)).not.toMatch(/Asha|9876543210/);
  });
});

describe('admin analytics helpers', () => {
  const now = new Date('2026-12-05T12:00:00Z'); // a Saturday
  it('countBy sorts, folds the tail into Other and names blanks', () => {
    const rows = ['a', 'b', 'b', 'c', 'c', 'c', '', null].map((v) => ({ v }));
    expect(countBy(rows, (r) => r.v, { top: 2 })).toEqual([
      { label: 'c', count: 3 },
      { label: 'b', count: 2 },
      { label: 'Other', count: 3 },
    ]);
    expect(countBy([{ v: 'x' }], (r) => r.v, { known: ['y', 'x'] })).toEqual([{ label: 'y', count: 0 }, { label: 'x', count: 1 }]);
  });
  it('weekStart is the Monday and weekly counts the last 12 weeks', () => {
    expect(new Date(weekStart(now)).toISOString().slice(0, 10)).toBe('2026-11-30');
    const series = weekly([{ d: '2026-12-01' }, { d: '2026-11-29' }, { d: '2025-01-01' }, { d: null }], (r) => r.d, now);
    expect(series).toHaveLength(12);
    expect(series.at(-1)).toEqual({ week: '2026-11-30', count: 1 });
    expect(series.at(-2)).toEqual({ week: '2026-11-23', count: 1 });
  });
  it('buildAdminAnalytics works out the section numbers', () => {
    const a = buildAdminAnalytics(
      {
        consultations: [
          { status: 'Completed', goal: 'Retirement', createdAt: '2026-12-01' },
          { status: 'Cancelled', goal: 'Retirement', createdAt: '2026-06-01' },
          { status: 'Pending', createdAt: '2026-12-02' },
          { status: 'Pending', createdAt: '2026-12-03' },
        ],
        users: [
          { role: 'user', isVerified: true, lastLogin: '2026-12-01', createdAt: '2026-12-01' },
          { role: 'admin', isActive: false, createdAt: '2025-01-01' },
        ],
        subscribers: [{ status: 'subscribed', source: 'footer', createdAt: '2026-12-01' }, { status: 'unsubscribed', createdAt: '2026-01-01' }],
        blogs: [{ status: 'published', category: 'Tax', publishedAt: '2026-12-01' }, { isPublished: false, createdAt: '2026-11-01' }],
      },
      now
    );
    expect(a.consultations).toMatchObject({ total: 4, last30: 3, completionRate: 25, cancellationRate: 25 });
    expect(a.consultations.byStatus.map((s) => s.label)).toEqual(['Pending', 'Confirmed', 'Completed', 'Cancelled']);
    expect(a.consultations.byGoal).toEqual([{ label: 'Not given', count: 2 }, { label: 'Retirement', count: 2 }]);
    expect(a.users).toMatchObject({ total: 2, last30: 1, activeLast30: 1, verified: 1, disabled: 1 });
    expect(a.newsletter).toMatchObject({ total: 2, subscribed: 1, unsubscribed: 1, last30: 1 });
    expect(a.blogs).toMatchObject({ total: 2, published: 1, drafts: 1 });
  });
});
