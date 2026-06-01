import { Router } from 'express';
import { getClassAnalytics, getLeaderboard } from '../controllers/analytics.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

// GET /api/analytics/:classId            — full analytics (TEACHER)
router.get('/:classId', authorize('TEACHER'), getClassAnalytics);

// GET /api/analytics/:classId/leaderboard — leaderboard (all)
router.get('/:classId/leaderboard', getLeaderboard);

export default router;
