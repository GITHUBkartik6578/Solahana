import { z } from 'zod';
// The scoring rules, the allowed consent texts and the score-consistency check live in one shared pure module
// (plain ESM, no imports besides a sibling helper), so the server cannot drift from what the browser calculated.
import {
  CALLBACK_CONSENT_VERSIONS,
  SCORING_VERSION,
  SHARE_CONSENT_VERSION,
  BAND_IDS,
  START_CONSENT_VERSION,
  checkLeadResult,
  isValidEmail,
  isValidMobile,
  normalizeEmail,
  normalizePhone,
} from '../../src/utils/financialHealthCheck.js';
import { isValidPicks, PROFILE_KEYS, QUESTION_IDS } from '../../src/utils/diagnostic/diagnosticData.js';

const points = (message) => z.number({ error: message }).int({ error: message });

/**
 * A callback request from the Financial Health Check-up. Strict at every level: any key that is not listed here (an
 * income, a savings figure, an answer...) is rejected, so financial amounts cannot be stored by accident even if a
 * client sends them. The score is calculated in the browser; the server can only check that the submitted numbers agree
 * with each other (allowed point values, applicable maximum, earned total, normalisation, band). It cannot verify the
 * figures the person typed, because they never reach the server.
 */
export const submitHealthCheckSchema = z.strictObject({
  fullName: z
    .string({ error: 'Please enter your name.' })
    .trim()
    .min(2, 'Please enter your name.')
    .max(80, 'Name is too long.'),
  phone: z
    .string({ error: 'Please enter a valid 10-digit mobile number.' })
    .transform(normalizePhone)
    .refine(isValidMobile, 'Please enter a valid 10-digit mobile number.'),
  source: z.string().trim().max(40).optional(),
  consent: z.strictObject(
    {
      callback: z.literal(true, { error: 'Please tick the consent box to request a callback.' }),
      textVersion: z
        .string({ error: 'Unknown consent text version.' })
        .refine((v) => CALLBACK_CONSENT_VERSIONS.includes(v), 'Unknown consent text version.'),
    },
    { error: 'Please tick the consent box to request a callback.' }
  ),
  result: z
    .strictObject(
      {
        scoringVersion: z.literal(SCORING_VERSION, { error: 'Unknown scoring version.' }),
        shieldingApplicable: z.boolean({ error: 'Applicability flags must be true or false.' }),
        emergencyMeasurable: z.boolean({ error: 'Applicability flags must be true or false.' }),
        points: z.strictObject(
          {
            emi: points('Invalid category points.'),
            term: points('Invalid category points.'),
            emergency: points('Invalid category points.').nullable(),
            investment: points('Invalid category points.'),
            health: points('Invalid category points.'),
            overlap: points('Invalid category points.'),
            shielding: points('Invalid category points.').nullable(),
          },
          { error: 'Invalid category points.' }
        ),
        earned: points('Invalid earned points.'),
        applicable: points('Invalid applicable maximum.'),
        score: points('Invalid score.'),
        band: z.enum(BAND_IDS, { error: 'Invalid band.' }),
      },
      { error: 'Invalid result.' }
    )
    .superRefine((value, ctx) => {
      checkLeadResult(value).forEach((message) => ctx.addIssue({ code: 'custom', message }));
    }),
});

/**
 * Contact details given on the screen before the Financial Health Check-up starts. Strict: only name, mobile, email,
 * source and the contact consent are accepted (no answer, amount or score), and only the start consent wording.
 */
export const startHealthCheckSchema = z.strictObject({
  fullName: z
    .string({ error: 'Please enter your name.' })
    .trim()
    .min(2, 'Please enter your name.')
    .max(80, 'Name is too long.'),
  phone: z
    .string({ error: 'Please enter a valid 10-digit mobile number.' })
    .transform(normalizePhone)
    .refine(isValidMobile, 'Please enter a valid 10-digit mobile number.'),
  email: z
    .string({ error: 'Please enter a valid email address.' })
    .transform(normalizeEmail)
    .refine(isValidEmail, 'Please enter a valid email address.'),
  source: z.string().trim().max(40).optional(),
  consent: z.strictObject(
    {
      contact: z.literal(true, { error: 'Please tick the consent box to continue.' }),
      textVersion: z.literal(START_CONSENT_VERSION, { error: 'Unknown consent text version.' }),
    },
    { error: 'Please tick the consent box to continue.' }
  ),
});

const pick = z.number({ error: 'Invalid answer.' }).int({ error: 'Invalid answer.' }).min(0, 'Invalid answer.').max(3, 'Invalid answer.');

/**
 * A scorecard shared from the Wealth & Financial Architecture Diagnostic, after the person ticked the share consent. Only
 * the profile and the option number chosen for each question are accepted (no score, no amount, no free text): the
 * server recalculates the pillar scores, total and tier from them. The mobile number must match the contact row that the
 * scorecard is added to.
 */
export const shareDiagnosticSchema = z.strictObject({
  phone: z
    .string({ error: 'Please enter a valid 10-digit mobile number.' })
    .transform(normalizePhone)
    .refine(isValidMobile, 'Please enter a valid 10-digit mobile number.'),
  profile: z.enum(PROFILE_KEYS, { error: 'Invalid profile.' }),
  picks: z
    .strictObject(Object.fromEntries(QUESTION_IDS.map((id) => [id, pick])), { error: 'Invalid answers.' })
    .refine(isValidPicks, 'Invalid answers.'),
  consent: z.strictObject(
    {
      share: z.literal(true, { error: 'Please tick the box to share your scorecard.' }),
      textVersion: z.literal(SHARE_CONSENT_VERSION, { error: 'Unknown consent text version.' }),
    },
    { error: 'Please tick the box to share your scorecard.' }
  ),
});

/** The id in /api/health-check/:id/diagnostic must look like a MongoDB id before any lookup is made. */
export const leadIdSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Not found.');
