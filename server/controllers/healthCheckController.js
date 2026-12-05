import crypto from 'crypto';
import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import HealthCheckLead from '../models/HealthCheckLead.js';
import escapeRegex from '../utils/escapeRegex.js';
import ApiError from '../utils/ApiError.js';
import { CONSENT_TEXTS, RETENTION_MONTHS } from '../../src/utils/financialHealthCheck.js';
import { DIAGNOSTIC_VERSION, QUESTION_IDS, scorecardFromPicks } from '../../src/utils/diagnostic/diagnosticData.js';
import { leadIdSchema } from '../validations/healthCheckValidation.js';
import { buildHealthStats } from '../utils/healthCheckStats.js';

/** `date` plus whole calendar months in UTC, keeping the day of the month (clamped to the last day of a shorter month). */
export const addMonthsUtc = (date, months) => {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
};

export const hashConsentText = (version) => crypto.createHash('sha256').update(CONSENT_TEXTS[version]).digest('hex');

/**
 * Turns a validated callback request into the document that is stored. The consent time and the deletion date are set
 * here, on the server, never taken from the client, and the consent record carries a hash of the exact wording that the
 * allowed text version stands for. Nothing but the fields below is copied from the request.
 */
export const buildLeadDocument = (body, now = new Date()) => ({
  fullName: body.fullName,
  phone: body.phone,
  source: body.source || 'financial_health_checkup',
  status: 'completed',
  schemaVersion: 2,
  completedAt: now,
  consent: {
    callback: true,
    textVersion: body.consent.textVersion,
    textHash: hashConsentText(body.consent.textVersion),
    acceptedAt: now,
  },
  result: {
    scoringVersion: body.result.scoringVersion,
    shieldingApplicable: body.result.shieldingApplicable,
    emergencyMeasurable: body.result.emergencyMeasurable,
    points: {
      emi: body.result.points.emi,
      term: body.result.points.term,
      emergency: body.result.points.emergency,
      investment: body.result.points.investment,
      health: body.result.points.health,
      overlap: body.result.points.overlap,
      shielding: body.result.points.shielding,
    },
    earned: body.result.earned,
    applicable: body.result.applicable,
    score: body.result.score,
    band: body.result.band,
  },
  deleteAfter: addMonthsUtc(now, RETENTION_MONTHS),
});

/**
 * @desc    Save a callback request made after a Financial Health Check-up (contact details, explicit consent, score summary)
 * @route   POST /api/health-check
 * @access  Public
 */
export const submitHealthCheck = asyncHandler(async (req, res) => {
  const lead = await HealthCheckLead.create(buildLeadDocument(req.body));
  res.status(201).json(new ApiResponse(201, { id: lead._id }, 'Callback request received'));
});

/**
 * The stored row for someone who starts the check-up: contact details and the contact consent (with the hash of the exact
 * wording), status 'started', schemaVersion 3. Times are set on the server; nothing else is copied from the request.
 */
export const buildStartLeadDocument = (body, now = new Date()) => ({
  fullName: body.fullName,
  phone: body.phone,
  email: body.email,
  source: body.source || 'financial_health_checkup_full',
  status: 'started',
  schemaVersion: 3,
  consent: {
    callback: true,
    textVersion: body.consent.textVersion,
    textHash: hashConsentText(body.consent.textVersion),
    acceptedAt: now,
  },
  deleteAfter: addMonthsUtc(now, RETENTION_MONTHS),
});

/**
 * @desc    Save the contact details of someone starting the Financial Health Check-up (name, mobile, email, consent)
 * @route   POST /api/health-check/start
 * @access  Public
 */
export const startHealthCheck = asyncHandler(async (req, res) => {
  const lead = await HealthCheckLead.create(buildStartLeadDocument(req.body));
  res.status(201).json(new ApiResponse(201, { id: lead._id }, 'Details received'));
});

/**
 * @desc    List health-check entries
 * @route   GET /api/health-check
 * @access  Private/Admin
 */
export const getHealthChecks = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;

  const query = {};
  if (status) query.status = String(status);
  if (search) {
    const rx = { $regex: escapeRegex(String(search)), $options: 'i' };
    query.$or = [{ fullName: rx }, { phone: rx }, { email: rx }];
  }

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

  const total = await HealthCheckLead.countDocuments(query);
  // The consent hashes are internal integrity values: they stay in the database but are never sent to the admin dashboard.
  const entries = await HealthCheckLead.find(query)
    .select({ 'consent.textHash': 0, 'diagnostic.consent.textHash': 0 })
    .sort({ createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  res
    .status(200)
    .json(new ApiResponse(200, { total, totalPages: Math.ceil(total / limitNum) || 1, currentPage: pageNum, entries }, 'Health check entries retrieved'));
});

/** A scorecard can be added to a contact row for this long after the row was created (the same visit, with room to spare). */
export const SHARE_WINDOW_DAYS = 30;

/**
 * The diagnostic part stored when someone shares their scorecard. The pillar scores, total and tier are recalculated here
 * from the profile and the chosen options (the shared scoring module), never copied from the request; the consent time
 * is the server's and the consent record carries the hash of the exact share wording.
 */
export const buildDiagnosticDocument = (body, now = new Date()) => {
  const card = scorecardFromPicks(body.profile, body.picks);
  return {
    version: DIAGNOSTIC_VERSION,
    profile: body.profile,
    picks: Object.fromEntries(QUESTION_IDS.map((id) => [id, body.picks[id]])),
    pillars: { ...card.pillars },
    total: card.total,
    tier: card.tier,
    consent: {
      share: true,
      textVersion: body.consent.textVersion,
      textHash: hashConsentText(body.consent.textVersion),
      acceptedAt: now,
    },
    sharedAt: now,
  };
};

/**
 * @desc    Add a shared diagnostic scorecard to the contact row made when the person started (only with the share consent)
 * @route   POST /api/health-check/:id/diagnostic
 * @access  Public (the row id from the start response and the same mobile number are both needed)
 */
export const shareDiagnostic = asyncHandler(async (req, res) => {
  const id = leadIdSchema.safeParse(req.params.id);
  if (!id.success) throw new ApiError(404, 'Not found.');
  const now = new Date();
  const lead = await HealthCheckLead.findOne({ _id: id.data, schemaVersion: 3, phone: req.body.phone });
  // The same answer for a wrong id, a wrong number or an old row, so nothing can be learnt by guessing
  if (!lead || now - lead.createdAt > SHARE_WINDOW_DAYS * 24 * 60 * 60 * 1000) throw new ApiError(404, 'Not found.');
  lead.diagnostic = buildDiagnosticDocument(req.body, now);
  lead.status = 'completed';
  lead.completedAt = now;
  await lead.save();
  res.status(200).json(new ApiResponse(200, { id: lead._id }, 'Scorecard shared'));
});

/**
 * @desc    Counts, trends and the most common problems across all Health Check rows (no names, numbers or emails)
 * @route   GET /api/health-check/stats
 * @access  Private/Admin
 */
export const getHealthCheckStats = asyncHandler(async (req, res) => {
  const rows = await HealthCheckLead.find({}, 'createdAt status schemaVersion result.score result.band diagnostic.profile diagnostic.picks diagnostic.pillars diagnostic.total diagnostic.tier diagnostic.sharedAt').lean();
  res.status(200).json(new ApiResponse(200, buildHealthStats(rows), 'Health check stats retrieved'));
});
