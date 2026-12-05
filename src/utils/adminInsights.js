/**
 * Labels and small formatters for the admin insight charts, kept as pure functions so they can be tested without
 * rendering. Nothing here reads a name, phone number or email: the charts only ever receive counts.
 */
import { getQuestionsForProfile, PILLARS, PROFILES } from './diagnostic/diagnosticData.js';

/** A plain name for the problem behind the weak options of each diagnostic question (what the planner should talk about). */
export const ISSUE_LABELS = Object.freeze({
  q1: 'Thin emergency reserve (under 3 months)',
  q2: 'Heavy EMI load (30%+ of monthly inflow)',
  q3: 'Weak health cover (employer-only or basic)',
  q4: 'Low term life cover (none or under 5x income)',
  q5: 'Scattered assets, never audited for overlap',
  q6: 'Cluttered, overlapping funds and policies',
  q7: 'Under 10% of surplus in growth assets',
  q8: 'Last-minute tax planning',
  q9: 'Family could not find assets and policies',
  q10: 'No regular review of the overall plan',
});

/** Option wording is the same for every profile apart from a few words, so the Salaried wording labels the charts. */
const QUESTIONS = getQuestionsForProfile('salaried');
export const QUESTION_INFO = Object.freeze(
  Object.fromEntries(
    QUESTIONS.map((q, i) => [q.id, { no: i + 1, title: q.title, pillarKey: q.pillarKey, options: q.options.map((o) => ({ label: o.label, score: o.score })) }])
  )
);

export const PILLAR_NAMES = Object.freeze(Object.fromEntries(PILLARS.map((p) => [p.key, p.name])));
export const PILLAR_SHORT = Object.freeze(Object.fromEntries(PILLARS.map((p) => [p.key, p.short])));
export const PROFILE_NAMES = Object.freeze(Object.fromEntries(Object.entries(PROFILES).map(([k, p]) => [k, p.shortLabel])));
export const TIER_NAMES = Object.freeze({ I: 'Tier I · Excellence', II: 'Tier II · Optimisation needed', III: 'Tier III · Critical gaps' });
/** Status tone of each tier, so the tier split uses the reserved status colours with an icon and a label. */
export const TIER_TONE = Object.freeze({ I: 'good', II: 'warning', III: 'critical' });

/** Chart colours: categorical slots 1 and 2 of the reference palette, and the reserved status colours. */
export const SERIES = Object.freeze(['#257de0', '#f47230']);
export const STATUS = Object.freeze({ good: '#0aac23', warning: '#fbb315', critical: '#dc3c3d' });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-11-30' -> '30 Nov' (read as a UTC date, the same way the server built it). */
export function shortDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return '';
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}`;
}

/** Share of a whole as a rounded percentage (0 when the whole is 0). */
export const percent = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

/** { a: 1, b: 2 } -> [{ key, label, count }] in the order of `keys`, labelled with `names`. */
export const toRows = (counts, keys, names) => keys.map((key) => ({ key, label: names[key] || key, count: counts?.[key] || 0 }));

/** Sum of the counts of a series. */
export const sumCounts = (series, key = 'count') => (Array.isArray(series) ? series.reduce((s, x) => s + (x?.[key] || 0), 0) : 0);
