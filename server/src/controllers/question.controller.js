import prisma from '../config/prisma.js';

// POST /api/questions
export const createQuestion = async (req, res, next) => {
    try {
        const { classId, text, type, timeLimit, options } = req.body;

        const question = await prisma.question.create({
            data: {
                classId,
                text,
                type: type || 'MCQ',
                timeLimit: timeLimit || 60,
                options: {
                    create: options.map((o, i) => ({ text: o.text, isCorrect: o.isCorrect, order: i })),
                },
            },
            include: { options: true },
        });

        res.status(201).json({ success: true, question });
    } catch (err) {
        next(err);
    }
};

// PATCH /api/questions/:id/activate
export const activateQuestion = async (req, res, next) => {
    try {
        const question = await prisma.question.update({
            where: { id: req.params.id },
            data: { isActive: true, activatedAt: new Date() },
            include: { options: { select: { id: true, text: true, order: true } } },
        });

        // Broadcast to classroom
        req.app.get('io')?.to(question.classId).emit('question:activated', {
            questionId: question.id,
            text: question.text,
            type: question.type,
            timeLimit: question.timeLimit,
            options: question.options,
        });

        res.json({ success: true, question });
    } catch (err) {
        next(err);
    }
};

// POST /api/questions/:id/respond
export const submitResponse = async (req, res, next) => {
    try {
        const { optionId, textAnswer } = req.body;
        const question = await prisma.question.findUnique({
            where: { id: req.params.id },
            include: { options: true },
        });

        if (!question) return res.status(404).json({ success: false, message: 'Question not found' });
        if (!question.isActive) return res.status(400).json({ success: false, message: 'Question is not active' });

        let isCorrect = null;
        if (optionId) {
            const option = question.options.find((o) => o.id === optionId);
            isCorrect = option?.isCorrect ?? false;
        }

        const responseTime = question.activatedAt
            ? Date.now() - new Date(question.activatedAt).getTime()
            : null;

        const response = await prisma.response.upsert({
            where: { userId_questionId: { userId: req.user.id, questionId: question.id } },
            update: { optionId, textAnswer, isCorrect, respondedAt: new Date(), responseTime },
            create: {
                userId: req.user.id,
                questionId: question.id,
                optionId,
                textAnswer,
                isCorrect,
                responseTime,
            },
        });

        res.json({ success: true, response, isCorrect });
    } catch (err) {
        next(err);
    }
};

// GET /api/questions/:id/results
export const getResults = async (req, res, next) => {
    try {
        const question = await prisma.question.findUnique({
            where: { id: req.params.id },
            include: {
                options: {
                    include: { _count: { select: { responses: true } } },
                },
                responses: {
                    include: { user: { select: { id: true, name: true } } },
                },
            },
        });

        if (!question) return res.status(404).json({ success: false, message: 'Question not found' });

        const totalResponses = question.responses.length;
        const correctCount = question.responses.filter((r) => r.isCorrect).length;

        res.json({
            success: true,
            question: {
                id: question.id,
                text: question.text,
                type: question.type,
                totalResponses,
                correctCount,
                accuracy: totalResponses ? Math.round((correctCount / totalResponses) * 100) : 0,
                options: question.options,
                responses: question.responses,
            },
        });
    } catch (err) {
        next(err);
    }
};
