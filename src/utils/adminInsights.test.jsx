import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ISSUE_LABELS, QUESTION_INFO, percent, shortDate, sumCounts, toRows } from './adminInsights.js';
import {
  CSV_HEADERS,
  SHARED_LABEL,
  csvRow,
  diagnosticAnswers,
  diagnosticPillars,
  diagnosticSummary,
  hasDiagnostic,
  scoreText,
  typeLabel,
  consentText,
  STARTED_LABEL,
} from './healthCheckAdminView.js';
import { OPTION_COUNTS, QUESTION_IDS, scorecardFromPicks } from './diagnostic/diagnosticData.js';
import { buildHealthStats } from '../../server/utils/healthCheckStats.js';
import { buildAdminAnalytics } from '../../server/utils/adminAnalytics.js';
import HealthInsights from '../components/admin/HealthInsights.jsx';
import DiagnosticLeadDetail from '../components/admin/DiagnosticLeadDetail.jsx';
import { BlogInsights, ConsultationInsights, DashboardOverview, NewsletterInsights, UserInsights } from '../components/admin/SectionInsights.jsx';

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const best = () => Object.fromEntries(QUESTION_IDS.map((id) => [id, OPTION_COUNTS[id] - 1]));
const worst = () => Object.fromEntries(QUESTION_IDS.map((id) => [id, 0]));

const sharedLead = (profile = 'hni', picks = { ...best(), q3: 0, q9: 1 }) => {
  const card = scorecardFromPicks(profile, picks);
  return {
    _id: 's1', fullName: 'Asha Rao', phone: '9876543210', email: 'asha@example.com', status: 'completed', schemaVersion: 3,
    createdAt: '2026-12-01T10:00:00Z', deleteAfter: '2028-12-01T10:00:00Z',
    consent: { callback: true, textVersion: 'hc-start-consent-v1', acceptedAt: '2026-12-01T10:00:00Z' },
    diagnostic: {
      version: 'wfad-v1', profile, picks, pillars: card.pillars, total: card.total, tier: card.tier,
      consent: { share: true, textVersion: 'hc-diagnostic-share-v1', acceptedAt: '2026-12-01T10:05:00Z' }, sharedAt: '2026-12-01T10:05:00Z',
    },
  };
};
const startLead = () => ({ ...sharedLead(), diagnostic: undefined });

describe('admin insight helpers', () => {
  it('has a plain problem name and the question wording for every question', () => {
    expect(Object.keys(ISSUE_LABELS)).toEqual(QUESTION_IDS);
    expect(Object.keys(QUESTION_INFO)).toEqual(QUESTION_IDS);
    QUESTION_IDS.forEach((id) => expect(QUESTION_INFO[id].options).toHaveLength(OPTION_COUNTS[id]));
  });
  it('formats dates and shares', () => {
    expect(shortDate('2026-11-30')).toBe('30 Nov');
    expect(shortDate('2026-01-05')).toBe('5 Jan');
    expect(shortDate('nope')).toBe('');
    expect(percent(1, 3)).toBe(33.3);
    expect(percent(1, 0)).toBe(0);
    expect(toRows({ a: 2 }, ['a', 'b'], { a: 'A' })).toEqual([{ key: 'a', label: 'A', count: 2 }, { key: 'b', label: 'b', count: 0 }]);
    expect(sumCounts([{ count: 2 }, { count: 3 }])).toBe(5);
  });
});

describe('a lead with a shared scorecard', () => {
  it('is labelled Scorecard shared and shows its diagnostic total', () => {
    expect(hasDiagnostic(sharedLead())).toBe(true);
    expect(hasDiagnostic(startLead())).toBe(false);
    expect(typeLabel(sharedLead())).toBe(SHARED_LABEL);
    expect(typeLabel(startLead())).toBe(STARTED_LABEL);
    expect(scoreText(sharedLead())).toBe(`${sharedLead().diagnostic.total}/100`);
  });
  it('lists every question with the option chosen and flags the gaps', () => {
    const answers = diagnosticAnswers(sharedLead());
    expect(answers).toHaveLength(10);
    const q3 = answers.find((a) => a.id === 'q3');
    expect(q3).toMatchObject({ points: 4, max: 20, gap: true });
    expect(answers.find((a) => a.id === 'q9')).toMatchObject({ points: 10, gap: true });
    expect(answers.filter((a) => a.gap).map((a) => a.id)).toEqual(['q3', 'q9']);
    expect(diagnosticPillars(sharedLead()).map((p) => p.key)).toEqual(['liquidity', 'protection', 'consolidation', 'growth', 'legacy']);
    expect(diagnosticSummary(sharedLead())).toMatchObject({ profileShort: 'HNI / Family Office' });
  });
  it('mentions both consents', () => {
    const line = consentText(sharedLead());
    expect(line).toContain('Contact consent given');
    expect(line).toContain('Scorecard share consent given');
    expect(line).toContain('hc-diagnostic-share-v1');
  });
  it('writes the diagnostic columns to CSV, and leaves them empty for other rows', () => {
    const at = (cells, name) => cells[CSV_HEADERS.indexOf(name)];
    const cells = csvRow(sharedLead());
    expect(cells).toHaveLength(CSV_HEADERS.length);
    expect(at(cells, 'Type')).toBe(`"${SHARED_LABEL}"`);
    expect(at(cells, 'Diagnostic Profile')).toBe('"HNI / Family Office"');
    expect(at(cells, 'Diagnostic Total')).toBe(`"${sharedLead().diagnostic.total}"`);
    expect(at(cells, 'Q3 Choice')).toContain('Employer-provided only');
    expect(at(cells, 'Risk Shield Pillar')).toBe(`"${sharedLead().diagnostic.pillars.protection}"`);
    const plain = csvRow(startLead());
    expect(at(plain, 'Diagnostic Total')).toBe('""');
    expect(at(plain, 'Q1 Choice')).toBe('""');
    expect(CSV_HEADERS.join(' ')).not.toMatch(/income|expense|saving|amount|paise|answers|hash/i);
  });
});

describe('the admin insight panels', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  const rows = [sharedLead('hni'), sharedLead('salaried', worst()), sharedLead('early', best()), startLead()].map((l, i) => ({ ...l, createdAt: new Date(now - i * 86400000) }));
  const stats = buildHealthStats(rows, now);

  it('show what customers struggle with, ranked, with the share of scorecards', () => {
    const t = text(renderToStaticMarkup(<HealthInsights stats={stats} />));
    expect(t).toContain('What customers struggle with most');
    expect(t).toContain(ISSUE_LABELS.q3);
    expect(t).toContain('Scorecards shared');
    expect(t).toContain('Average score per pillar');
    expect(t).toContain('People with a Priority Gap, by pillar');
    expect(t).toContain('Answer breakdown, question by question');
    expect(t).not.toMatch(/Asha|9876543210|asha@example/);
  });
  it('say plainly when nothing has been shared yet', () => {
    const t = text(renderToStaticMarkup(<HealthInsights stats={buildHealthStats([startLead()], now)} />));
    expect(t).toContain('No scorecards have been shared yet');
    expect(t).not.toContain('What customers struggle with most');
  });
  it('show one visitor\'s problems to discuss and every chosen option', () => {
    const t = text(renderToStaticMarkup(<DiagnosticLeadDetail lead={sharedLead()} />));
    expect(t).toContain('Problems to discuss (2)');
    expect(t).toContain(ISSUE_LABELS.q3);
    expect(t).toContain(ISSUE_LABELS.q9);
    expect(t).toContain('Option chosen');
    expect(t).not.toMatch(/textHash/);
  });
  it('render every section panel from the analytics counts', () => {
    const a = buildAdminAnalytics(
      {
        consultations: [{ status: 'Completed', goal: 'Retirement Planning', city: 'Pune', createdAt: now }],
        users: [{ role: 'user', isVerified: true, createdAt: now }],
        subscribers: [{ status: 'subscribed', source: 'footer', createdAt: now }],
        blogs: [{ status: 'published', category: 'Tax', publishedAt: now }],
      },
      now
    );
    const html = renderToStaticMarkup(
      <>
        <ConsultationInsights data={a.consultations} />
        <UserInsights data={a.users} />
        <NewsletterInsights data={a.newsletter} />
        <BlogInsights data={a.blogs} />
        <DashboardOverview analytics={a} healthStats={stats} onOpen={() => {}} />
      </>
    );
    const t = text(html);
    ['What clients want help with', 'Retirement Planning', 'Completion rate', 'Sign-ups per week', 'Where they signed up', 'Articles by category', "Customers' financial health at a glance"].forEach((s) =>
      expect(t, s).toContain(s)
    );
  });
});

describe('the admin chart files', () => {
  const dir = 'src/components/admin';
  const all = readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  it('never call the network themselves and never show the consent hash', () => {
    ['fetch(', 'axios', '/services/', 'localStorage', 'textHash'].forEach((needle) => expect(all, needle).not.toContain(needle));
  });
  it('never use a dual axis', () => {
    expect((all.match(/<YAxis/g) || []).length).toBe(1);
    expect(all).not.toContain('yAxisId');
  });
});
