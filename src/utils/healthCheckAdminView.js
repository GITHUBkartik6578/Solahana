/**
 * How the admin dashboard shows a Health Check lead and writes it to CSV, as pure functions so they can be tested
 * without rendering. A lead is either a Financial Health Check-up request (schemaVersion 2: contact details, consent
 * and a score summary) or a legacy row from the earlier 6-question check. No row ever holds a rupee amount.
 */
import { CATEGORY_IDS, CATEGORY_MAX } from './financialHealthCheck.js';
import { BANDS, CATEGORY_LABELS } from './financialHealthCheckCopy.js';
import { getQuestionsForProfile, PILLARS, pillarStatus, PROFILES, QUESTION_IDS, tierFor } from './diagnostic/diagnosticData.js';

export const LEGACY_LABEL = 'Legacy 6-question';
export const NEW_LABEL = 'Check-up';
export const SELF_REPORTED = 'Self-reported';
export const STARTED_LABEL = 'Check-up started';
export const CONTACT_ONLY = 'Contact details only';
export const SHARED_LABEL = 'Scorecard shared';
/** A chosen option below this many points is shown as a gap (the scorecard's own "Priority Gap" line). */
export const GAP_BELOW = 11;

/** True for the contact details left when someone starts the Financial Health Check-up (schemaVersion 3, no score). */
export const isStartLead = (lead) => Boolean(lead && lead.schemaVersion === 3);

/** True when the visitor ticked the share box on the scorecard and the server stored their diagnostic. */
export const hasDiagnostic = (lead) => Boolean(isStartLead(lead) && lead.diagnostic && lead.diagnostic.picks && typeof lead.diagnostic.total === 'number');

/** The Type label of any lead. */
export const typeLabel = (lead) =>
  hasDiagnostic(lead) ? SHARED_LABEL : isStartLead(lead) ? STARTED_LABEL : isCheckupLead(lead) ? NEW_LABEL : LEGACY_LABEL;

/** Profile, tier badge and headline of a shared diagnostic. */
export function diagnosticSummary(lead) {
  if (!hasDiagnostic(lead)) return null;
  const d = lead.diagnostic;
  const tier = tierFor(d.total, d.profile);
  return { profile: PROFILES[d.profile]?.label || d.profile, profileShort: PROFILES[d.profile]?.shortLabel || d.profile, total: d.total, tier: tier.id, badge: tier.badge, headline: tier.headline };
}

/** The five pillar scores of a shared diagnostic: { key, name, score, status, tone }. */
export function diagnosticPillars(lead) {
  if (!hasDiagnostic(lead)) return [];
  return PILLARS.map((p) => {
    const score = lead.diagnostic.pillars?.[p.key] ?? 0;
    const st = pillarStatus(score);
    return { key: p.key, no: p.no, name: p.name, short: p.short, score, status: st.label, tone: st.tone };
  });
}

/** Each question with the option the visitor chose, its points and whether it is a gap. */
export function diagnosticAnswers(lead) {
  if (!hasDiagnostic(lead)) return [];
  const d = lead.diagnostic;
  return getQuestionsForProfile(d.profile).map((q) => {
    const option = q.options[d.picks[q.id]];
    const max = Math.max(...q.options.map((o) => o.score));
    return {
      id: q.id,
      pillar: q.pillar,
      pillarKey: q.pillarKey,
      question: q.title,
      choice: option ? option.label : 'Unknown option',
      detail: option ? option.sub : '',
      points: option ? option.score : null,
      max,
      gap: option ? option.score < GAP_BELOW : false,
    };
  });
}

/** True for a Financial Health Check-up request, false for a legacy 6-question row. */
export const isCheckupLead = (lead) => Boolean(lead && lead.schemaVersion === 2 && lead.result && typeof lead.result === 'object');

const formatDate = (value, locale = 'en-IN') => (value ? new Date(value).toLocaleString(locale) : '');

/** Per-category points for display: { id, label, points, max, applies }. */
export function categoryRows(lead) {
  const points = lead?.result?.points || {};
  return CATEGORY_IDS.map((id) => {
    const value = points[id];
    const applies = value !== null && value !== undefined;
    return { id, label: CATEGORY_LABELS[id], points: applies ? value : null, max: CATEGORY_MAX[id], applies };
  });
}

export const bandTitle = (band) => BANDS[band]?.title || '';

/** The text of the score cell for any lead. */
export function scoreText(lead) {
  if (hasDiagnostic(lead)) return `${lead.diagnostic.total}/100`;
  if (isCheckupLead(lead)) return `${lead.result.score}/100`;
  if (lead?.status === 'completed' && lead.score !== null && lead.score !== undefined) return `${lead.score}/${lead.maxScore} (${lead.percent}%)`;
  return '—';
}

/** Second line under the score of a Check-up lead, e.g. "53 of 95 applicable points". */
export const applicableText = (lead) => (isCheckupLead(lead) ? `${lead.result.earned} of ${lead.result.applicable} applicable points` : '');

/** Consent line for a Check-up lead. */
export function consentText(lead) {
  const c = lead?.consent;
  if (!c || c.callback !== true) return 'No callback consent recorded';
  if (isStartLead(lead)) {
    const share = lead.diagnostic?.consent;
    const shared = share && share.share === true ? `. Scorecard share consent given ${formatDate(share.acceptedAt)} (wording ${share.textVersion})` : '';
    return `Contact consent given ${formatDate(c.acceptedAt)} (wording ${c.textVersion})${shared}`;
  }
  return `Callback consent given ${formatDate(c.acceptedAt)} (wording ${c.textVersion})`;
}

/** Stops a spreadsheet from running a name that starts with = + - @ as a formula. */
const safeText = (value) => {
  const text = String(value ?? '');
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
};

const quote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export const CSV_HEADERS = Object.freeze([
  'Type',
  'Name',
  'Phone',
  'Email',
  'Status',
  'Score',
  'Earned',
  'Applicable',
  'Band',
  ...CATEGORY_IDS.map((id) => CATEGORY_LABELS[id]),
  'Consent',
  'Consent Text Version',
  'Consent Time',
  'Delete After',
  'Source of Score',
  'Diagnostic Profile',
  'Diagnostic Total',
  'Diagnostic Tier',
  ...PILLARS.map((p) => `${p.short} Pillar`),
  ...QUESTION_IDS.map((id) => `${id.toUpperCase()} Choice`),
  'Share Consent Time',
  'Legacy Score',
  'Legacy Max Score',
  'Legacy Percent',
  'Legacy Result',
  'Taken On',
]);

/** One CSV row (array of quoted cells) in the order of CSV_HEADERS. */
export function csvRow(lead) {
  const checkup = isCheckupLead(lead);
  const started = isStartLead(lead);
  const r = checkup ? lead.result : null;
  const legacyDone = !checkup && !started && lead.status === 'completed';
  const consentRow = checkup || started;
  const shared = hasDiagnostic(lead);
  const summary = shared ? diagnosticSummary(lead) : null;
  const answers = shared ? diagnosticAnswers(lead) : [];
  const cells = [
    typeLabel(lead),
    safeText(lead.fullName),
    lead.phone,
    safeText(lead.email || ''),
    lead.status,
    checkup ? r.score : '',
    checkup ? r.earned : '',
    checkup ? r.applicable : '',
    checkup ? bandTitle(r.band) : '',
    ...CATEGORY_IDS.map((id) => (checkup ? (r.points?.[id] === null || r.points?.[id] === undefined ? 'N/A' : r.points[id]) : '')),
    consentRow ? (lead.consent?.callback === true ? 'Given' : 'Not recorded') : '',
    consentRow ? lead.consent?.textVersion : '',
    consentRow ? formatDate(lead.consent?.acceptedAt) : '',
    consentRow ? formatDate(lead.deleteAfter) : '',
    checkup || shared ? SELF_REPORTED : '',
    shared ? summary.profileShort : '',
    shared ? summary.total : '',
    shared ? summary.badge : '',
    ...PILLARS.map((p) => (shared ? lead.diagnostic.pillars?.[p.key] ?? '' : '')),
    ...QUESTION_IDS.map((id) => (shared ? safeText(answers.find((a) => a.id === id)?.choice || '') : '')),
    shared ? formatDate(lead.diagnostic.consent?.acceptedAt || lead.diagnostic.sharedAt) : '',
    legacyDone ? lead.score : '',
    legacyDone ? lead.maxScore : '',
    legacyDone ? lead.percent : '',
    legacyDone ? lead.verdict : '',
    formatDate(lead.createdAt),
  ];
  return cells.map(quote);
}

/** The whole CSV text (header line plus one line per lead). */
export const buildCsv = (leads) => [CSV_HEADERS.map(quote).join(','), ...leads.map((l) => csvRow(l).join(','))].join('\n');
