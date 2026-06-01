import { Router } from 'express';
import { body } from 'express-validator';
import {
    createQuestion,
    activateQuestion,
    submitResponse,
    getResults,
} from '../controllers/question.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.use(authenticate);

// POST /api/questions                    — create question (TEACHER)
router.post(
    '/',
    authorize('TEACHER'),
    [
        body('classId').notEmpty().withMessage('classId is required'),
        body('text').trim().notEmpty().withMessage('Question text is required'),
        body('type').optional().isIn(['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER']),
        body('timeLimit').optional().isInt({ min: 10, max: 300 }),
        body('options').isArray({ min: 2 }).withMessage('At least 2 options required'),
        body('options.*.text').notEmpty().withMessage('Option text is required'),
        body('options.*.isCorrect').isBoolean(),
    ],
    validate,
    createQuestion
);

// PATCH /api/questions/:id/activate      — broadcast question (TEACHER)
router.patch('/:id/activate', authorize('TEACHER'), activateQuestion);

// POST /api/questions/:id/respond        — student submits answer
router.post(
    '/:id/respond',
    [body('optionId').optional().isString(), body('textAnswer').optional().isString()],
    validate,
    submitResponse
);

// GET  /api/questions/:id/results        — get results (TEACHER)
router.get('/:id/results', authorize('TEACHER'), getResults);

export default router;
