/**
 * Numbers for the admin "Health Checks" insights, worked out from the stored rows as a pure function (so it can be
 * tested without a database). Rows hold no rupee amount; a diagnostic row holds only the profile, the option number
 * chosen per question and the scores the server recalculated. Names, numbers and emails are never part of the result.
 */
import { getQuestionsForProfile, PILLAR_KEYS, PROFILE_KEYS, QUESTION_IDS, TIER_IDS } from '../../src/utils/diagnostic/diagnosticData.js';

const DAY = 24 * 60 * 60 * 1000;
// Option scores are the same for every profile (only some labels change), so one question set gives the points.
const QUESTIONS = getQuestionsForProfile('salaried');
const POINTS = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options.map((o) => o.score)]));
/** A chosen option below this many points is a gap (the same line the scorecard uses for "Priority Gap"). */
export const GAP_BELOW = 11;

const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const round1 = (n) => Math.round(n * 10) / 10;
const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

export function buildHealthStats(rows, now = new Date(), days = 30) {
  const list = Array.isArray(rows) ? rows : [];
  const started = list.filter((r) => r.schemaVersion === 3);
  const shared = started.filter((r) => r.diagnostic && r.diagnostic.picks);
  const callbacks = list.filter((r) => r.schemaVersion === 2 && r.result);
  const legacy = list.length - started.length - callbacks.length;

  // Day by day for the last `days` days (UTC dates), oldest first
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daily = Array.from({ length: days }, (_, i) => ({ date: dayKey(end - (days - 1 - i) * DAY), started: 0, shared: 0 }));
  const byDay = Object.fromEntries(daily.map((d) => [d.date, d]));
  started.forEach((r) => {
    const d = byDay[dayKey(r.createdAt)];
    if (d) d.started += 1;
  });
  shared.forEach((r) => {
    const d = byDay[dayKey(r.diagnostic.sharedAt || r.createdAt)];
    if (d) d.shared += 1;
  });

  const n = shared.length;
  const tiers = Object.fromEntries(TIER_IDS.map((t) => [t, 0]));
  const profiles = Object.fromEntries(PROFILE_KEYS.map((p) => [p, 0]));
  const pillarSum = Object.fromEntries(PILLAR_KEYS.map((k) => [k, 0]));
  const pillarGaps = Object.fromEntries(PILLAR_KEYS.map((k) => [k, 0]));
  const buckets = Array.from({ length: 10 }, (_, i) => ({ from: i * 10, to: i === 9 ? 100 : i * 10 + 9, count: 0 }));
  const options = Object.fromEntries(QUESTION_IDS.map((id) => [id, POINTS[id].map(() => 0)]));
  const questionGaps = Object.fromEntries(QUESTION_IDS.map((id) => [id, 0]));
  let totalSum = 0;

  shared.forEach(({ diagnostic: d }) => {
    if (tiers[d.tier] !== undefined) tiers[d.tier] += 1;
    if (profiles[d.profile] !== undefined) profiles[d.profile] += 1;
    totalSum += d.total;
    buckets[Math.min(9, Math.floor(d.total / 10))].count += 1;
    PILLAR_KEYS.forEach((k) => {
      pillarSum[k] += d.pillars[k];
      if (d.pillars[k] < GAP_BELOW) pillarGaps[k] += 1;
    });
    QUESTION_IDS.forEach((id) => {
      const i = d.picks[id];
      if (options[id][i] === undefined) return;
      options[id][i] += 1;
      if (POINTS[id][i] < GAP_BELOW) questionGaps[id] += 1;
    });
  });

  // The most common problems: per question, how many people chose an option that is a gap, most first
  const topIssues = QUESTION_IDS.map((id) => ({ questionId: id, count: questionGaps[id], share: pct(questionGaps[id], n) }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || QUESTION_IDS.indexOf(a.questionId) - QUESTION_IDS.indexOf(b.questionId));

  const bands = { strong: 0, good: 0, attention: 0 };
  let callbackScoreSum = 0;
  callbacks.forEach((r) => {
    if (bands[r.result.band] !== undefined) bands[r.result.band] += 1;
    callbackScoreSum += r.result.score;
  });

  return {
    totals: { all: list.length, started: started.length, shared: n, callbacks: callbacks.length, legacy, shareRate: pct(n, started.length) },
    daily,
    diagnostic: {
      count: n,
      avgTotal: n ? round1(totalSum / n) : null,
      tiers,
      profiles,
      avgPillars: Object.fromEntries(PILLAR_KEYS.map((k) => [k, n ? round1(pillarSum[k] / n) : null])),
      pillarGaps,
      buckets,
      questions: QUESTION_IDS.map((id) => ({ id, counts: options[id], gaps: questionGaps[id] })),
      topIssues,
    },
    callbacks: { count: callbacks.length, bands, avgScore: callbacks.length ? round1(callbackScoreSum / callbacks.length) : null },
  };
}
