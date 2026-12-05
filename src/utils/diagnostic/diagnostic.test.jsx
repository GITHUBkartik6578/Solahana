import React from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import DiagnosticResult from '../../components/diagnostic/DiagnosticResult.jsx';
import WealthDiagnostic from '../../components/diagnostic/WealthDiagnostic.jsx';
import { clearSession } from '../kundli/kundliSession.js';
import { CONSENT_TEXTS, SHARE_CONSENT_VERSION } from '../financialHealthCheck.js';
import { getQuestionsForProfile, OPTION_COUNTS, QUESTION_IDS, pillarStatus, PILLAR_KEYS, PROFILE_KEYS, scoreDiagnostic, tierFor, topRecommendations } from './diagnosticData.js';

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const best = () => Object.fromEntries(getQuestionsForProfile('hni').map((q) => [q.id, Math.max(...q.options.map((o) => o.score))]));
const worst = () => Object.fromEntries(getQuestionsForProfile('hni').map((q) => [q.id, Math.min(...q.options.map((o) => o.score))]));

describe('the questions', () => {
  it.each(PROFILE_KEYS)('%s: ten questions, two per pillar, in order', (p) => {
    const qs = getQuestionsForProfile(p);
    expect(qs.map((q) => q.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10']);
    PILLAR_KEYS.forEach((k) => expect(qs.filter((q) => q.pillarKey === k)).toHaveLength(2));
    qs.forEach((q) => {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(Math.max(...q.options.map((o) => o.score))).toBe(20); // every question can reach full marks
    });
  });
  it('the wording of three questions follows the profile', () => {
    const wide = getQuestionsForProfile('business');
    const narrow = getQuestionsForProfile('salaried');
    expect(wide[0].title).not.toBe(narrow[0].title);
    expect(wide[3].title).not.toBe(narrow[3].title);
    expect(getQuestionsForProfile('hni')[0].title).toBe(wide[0].title);
    expect(narrow[2].context).toContain('Employer-provided group cover');
    expect(wide[2].context).toContain('Medical inflation');
    expect(getQuestionsForProfile()[0].title).toBe(narrow[0].title); // no profile = salaried
  });
});

describe('scoring', () => {
  it('full marks give 100 and every pillar 20', () => {
    const r = scoreDiagnostic(best());
    expect(r.total).toBe(100);
    PILLAR_KEYS.forEach((k) => expect(r.pillars[k]).toBe(20));
  });
  it('the lowest answers give 22 (each pillar is the rounded average of its two questions)', () => {
    expect(scoreDiagnostic(worst())).toEqual({ pillars: { liquidity: 4, protection: 4, consolidation: 5, growth: 5, legacy: 4 }, total: 22 });
  });
  it('a missing answer counts as 0, and nothing answered gives 0', () => {
    expect(scoreDiagnostic({}).total).toBe(0);
    expect(scoreDiagnostic({ q1: 20 }).pillars.liquidity).toBe(10);
  });
  it('tiers switch at 55 and 80', () => {
    expect([100, 80, 79, 55, 54, 0].map((t) => tierFor(t).id)).toEqual(['I', 'I', 'II', 'II', 'III', 'III']);
    expect(tierFor(60, 'business').commentary).toBe(tierFor(60, 'salaried').commentary); // tier II text has no profile name
    expect(tierFor(90, 'business').commentary).toContain('As a Business Owner,');
  });
  it('pillar status switches at 11 and 16', () => {
    expect([4, 10, 11, 15, 16, 20].map((s) => pillarStatus(s).label)).toEqual(['Priority Gap', 'Priority Gap', 'Moderate', 'Moderate', 'Strong', 'Strong']);
  });
  it('the three recommendations are the three lowest pillars (ties keep the pillar order) and follow the profile', () => {
    const pillars = { liquidity: 20, protection: 8, consolidation: 8, growth: 12, legacy: 4 };
    expect(topRecommendations(pillars, 'salaried').map((r) => r.key)).toEqual(['legacy', 'protection', 'consolidation']);
    const wide = topRecommendations(pillars, 'hni').find((r) => r.key === 'protection');
    const narrow = topRecommendations(pillars, 'early').find((r) => r.key === 'protection');
    expect(wide.body).toContain('MWPA');
    expect(narrow.body).toContain('employer-dependent');
  });
});

describe('the screens', () => {
  it('the page opens on the owner\'s intro and nothing is asked yet', () => {
    clearSession();
    const t = text(renderToStaticMarkup(<MemoryRouter><WealthDiagnostic /></MemoryRouter>));
    ['Wealth & Financial Architecture Diagnostic', 'Begin Diagnostic', 'Zero account credentials or sensitive numbers required', 'Five Structural Pillars Evaluated (100-Point Index)', '05. LEGACY'].forEach((s) => expect(t).toContain(s));
    expect(t).not.toContain('Step 00');
  });
  it('the scorecard shows the score, tier, five pillars, three recommendations and says what happens next', () => {
    const result = scoreDiagnostic(best());
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DiagnosticResult profile="hni" result={result} contact={{ fullName: 'Asha Rao', phone: '9876543210' }} onRetake={() => {}} />
      </MemoryRouter>,
    );
    const t = text(html);
    expect(t).toContain('Tier I · Architectural Excellence');
    expect(t).toContain('HNI / Family Office Benchmark');
    expect(html).toContain('aria-label="Score 100 out of 100"');
    PILLAR_KEYS.forEach((k) => expect(html).toContain(`>${result.pillars[k]}/20<`));
    expect(t).toContain('Priority Architectural Recommendations');
    expect(t).toContain('Thank you, Asha.');
    expect(t).toContain('Your answers and your score stay in this browser; they have not been sent to Solahana unless you choose to share them below.');
    expect(t).toContain('not financial, tax or insurance advice');
    // there is no second form: the details were given on the contact screen; without a saved contact row nothing can be shared
    expect(html).not.toContain('<form');
    expect(html).not.toContain('<input');
    expect(t).not.toContain('Share with my planner');
  });
  it('with a saved contact row, offers an unticked share box with the share wording and a disabled button', () => {
    const picked = Object.fromEntries(QUESTION_IDS.map((id) => [id, OPTION_COUNTS[id] - 1]));
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DiagnosticResult profile="hni" result={scoreDiagnostic(best())} picked={picked} contact={{ fullName: 'Asha Rao', phone: '9876543210', id: '64b7f0c2a1b2c3d4e5f60718' }} onRetake={() => {}} />
      </MemoryRouter>,
    );
    const t = text(html);
    expect(t).toContain('Share with my planner');
    expect(t.replace(/ \./g, '.')).toContain(CONSENT_TEXTS[SHARE_CONSENT_VERSION]);
    expect(html).toContain('type="checkbox"');
    expect(html).not.toMatch(/type="checkbox"[^>]*checked/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Share with my planner/s);
    expect(html).toContain('href="/privacy-policy"');
  });
  it('offers no share box when the answers are incomplete', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DiagnosticResult profile="hni" result={scoreDiagnostic(best())} picked={{ q1: 3 }} contact={{ fullName: 'Asha Rao', phone: '9876543210', id: '64b7f0c2a1b2c3d4e5f60718' }} onRetake={() => {}} />
      </MemoryRouter>,
    );
    expect(html).not.toContain('<input');
  });
});

describe('what was left out of the owner\'s page, on purpose', () => {
  const dirs = ['src/utils/diagnostic', 'src/components/diagnostic'];
  const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(js|jsx|css)$/.test(f) && !f.includes('.test.')).map((f) => join(d, f)));
  const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  it('finds the source files', () => expect(files.length).toBeGreaterThanOrEqual(4));
  it('makes no insurance-regulator registration claim and does not name the insurance marketing firm', () => {
    // the regulator's name is built from pieces so this test file never contains it on a line of its own
    expect(all).not.toMatch(new RegExp(['IR', 'DAI?[- ]registered'].join(''), 'i'));
    expect(all).not.toContain(['Shr', 'ingi'].join(''));
  });
  it('does not claim the score was attached or sent anywhere', () => {
    expect(all).not.toMatch(/attached automatically|has been logged|logged with/i);
  });
  it('stores nothing and has no direct network, storage or cookie use', () => {
    ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'console.', 'axios', '/api/'].forEach((needle) => expect(all, needle).not.toContain(needle));
  });
  it('only the share box imports a service, and only the share call is made from it', () => {
    const withService = files.filter((f) => readFileSync(f, 'utf8').includes('/services/'));
    expect(withService.map((f) => f.replace(/\\/g, '/'))).toEqual(['src/components/diagnostic/DiagnosticShare.jsx']);
    const share = readFileSync(withService[0], 'utf8');
    expect(share.match(/healthCheckService\.\w+/g)).toEqual(['healthCheckService.shareDiagnostic']);
    // starts unticked and sends only the profile, the picks, the phone and the consent (never a score)
    expect(share).toContain('useState(false)');
    expect(share).not.toMatch(/total|pillars|tier/);
  });
  it('uses the site\'s own contact email, not a different address', () => {
    expect(all).toContain('CONTACT_EMAIL');
    expect(all).not.toContain('connect@solahana.com');
  });
});
