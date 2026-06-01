import { nanoid } from 'nanoid';
import prisma from '../config/prisma.js';

// Helper: generate unique 6-char class code
const generateCode = () => nanoid(6).toUpperCase();

// POST /api/classrooms
export const createClassroom = async (req, res, next) => {
    try {
        const { title, description } = req.body;
        let code;
        // Ensure code uniqueness
        do { code = generateCode(); } while (await prisma.class.findUnique({ where: { code } }));

        const classroom = await prisma.class.create({
            data: { title, description, code, teacherId: req.user.id },
        });

        res.status(201).json({ success: true, classroom });
    } catch (err) {
        next(err);
    }
};

// POST /api/classrooms/join
export const joinClassroom = async (req, res, next) => {
    try {
        const { code } = req.body;
        const classroom = await prisma.class.findUnique({ where: { code } });

        if (!classroom) return res.status(404).json({ success: false, message: 'Class not found' });
        if (classroom.status === 'ENDED')
            return res.status(400).json({ success: false, message: 'This class has ended' });

        const enrollment = await prisma.enrollment.upsert({
            where: { userId_classId: { userId: req.user.id, classId: classroom.id } },
            update: {},
            create: { userId: req.user.id, classId: classroom.id },
        });

        res.json({ success: true, classroom, enrollment });
    } catch (err) {
        next(err);
    }
};

// GET /api/classrooms
export const listClassrooms = async (req, res, next) => {
    try {
        let classrooms;
        if (req.user.role === 'TEACHER') {
            classrooms = await prisma.class.findMany({
                where: { teacherId: req.user.id },
                orderBy: { createdAt: 'desc' },
                include: { _count: { select: { enrollments: true } } },
            });
        } else {
            classrooms = await prisma.enrollment.findMany({
                where: { userId: req.user.id },
                include: {
                    class: { include: { _count: { select: { enrollments: true } } } },
                },
                orderBy: { joinedAt: 'desc' },
            });
        }
        res.json({ success: true, classrooms });
    } catch (err) {
        next(err);
    }
};

// GET /api/classrooms/:id
export const getClassroom = async (req, res, next) => {
    try {
        const classroom = await prisma.class.findUnique({
            where: { id: req.params.id },
            include: {
                teacher: { select: { id: true, name: true, email: true } },
                _count: { select: { enrollments: true } },
            },
        });
        if (!classroom) return res.status(404).json({ success: false, message: 'Class not found' });
        res.json({ success: true, classroom });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/classrooms/:id/start
export const startClass = async (req, res, next) => {
    try {
        const classroom = await prisma.class.update({
            where: { id: req.params.id, teacherId: req.user.id },
            data: { status: 'LIVE', startedAt: new Date() },
        });
        // Notify connected students via Socket.IO
        req.app.get('io')?.to(req.params.id).emit('class:started', { classId: req.params.id });
        res.json({ success: true, classroom });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/classrooms/:id/end
export const endClass = async (req, res, next) => {
    try {
        const classroom = await prisma.class.update({
            where: { id: req.params.id, teacherId: req.user.id },
            data: { status: 'ENDED', endedAt: new Date() },
        });
        req.app.get('io')?.to(req.params.id).emit('class:ended', { classId: req.params.id });
        res.json({ success: true, classroom });
    } catch (err) {
        next(err);
    }
};
