import { Router } from 'express';
import authRoutes from './auth.routes.js';
import classroomRoutes from './classroom.routes.js';
import questionRoutes from './question.routes.js';
import analyticsRoutes from './analytics.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/classrooms', classroomRoutes);
router.use('/questions', questionRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
