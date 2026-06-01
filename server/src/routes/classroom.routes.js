import { Router } from 'express';
import { body } from 'express-validator';
import {
    createClassroom,
    joinClassroom,
    listClassrooms,
    getClassroom,
    startClass,
    endClass,
} from '../controllers/classroom.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// All classroom routes require authentication
router.use(authenticate);

// GET  /api/classrooms          — list all classes for the current user
router.get('/', listClassrooms);

// GET  /api/classrooms/:id      — get a single class
router.get('/:id', getClassroom);

// POST /api/classrooms          — create a class (TEACHER only)
router.post(
    '/',
    authorize('TEACHER'),
    [
        body('title').trim().notEmpty().withMessage('Title is required'),
        body('description').optional().trim(),
    ],
    validate,
    createClassroom
);

// POST /api/classrooms/join     — join a class with code (STUDENT)
router.post(
    '/join',
    [body('code').trim().notEmpty().withMessage('Class code is required')],
    validate,
    joinClassroom
);

// PATCH /api/classrooms/:id/start  — teacher starts the class
router.patch('/:id/start', authorize('TEACHER'), startClass);

// PATCH /api/classrooms/:id/end    — teacher ends the class
router.patch('/:id/end', authorize('TEACHER'), endClass);

export default router;
