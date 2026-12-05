import express from 'express';
import { submitHealthCheck, getHealthChecks, startHealthCheck, shareDiagnostic, getHealthCheckStats } from '../controllers/healthCheckController.js';
import { validate } from '../middleware/validateMiddleware.js';
import { submitHealthCheckSchema, startHealthCheckSchema, shareDiagnosticSchema } from '../validations/healthCheckValidation.js';
import { protect } from '../middleware/authMiddleware.js';
import { admin } from '../middleware/adminMiddleware.js';

const router = express.Router();

// Public: a visitor who has seen their result asks for a callback (one call: contact details + consent + score summary)
router.post('/', validate(submitHealthCheckSchema), submitHealthCheck);

// Public: someone starting the Financial Health Check-up leaves name, mobile, email and consent (no answers, no amounts)
router.post('/start', validate(startHealthCheckSchema), startHealthCheck);

// Public: after ticking the share consent on the scorecard, the person adds it to their own contact row (id + same mobile)
router.post('/:id/diagnostic', validate(shareDiagnosticSchema), shareDiagnostic);

// Admin: counts, trends and the most common problems (registered before nothing else matches '/stats')
router.get('/stats', protect, admin, getHealthCheckStats);

// Admin: see who asked for a callback (older 6-question rows are listed too)
router.get('/', protect, admin, getHealthChecks);

export default router;
