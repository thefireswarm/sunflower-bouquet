import prisma from '../config/prisma.js';

// GET /api/analytics/:classId
export const getClassAnalytics = async (req, res, next) => {
    try {
        const { classId } = req.params;

        const [enrollments, popupLogs, focusLogs, questions] = await Promise.all([
            prisma.enrollment.count({ where: { classId } }),
            prisma.popupLog.findMany({ where: { classId } }),
            prisma.focusLog.findMany({ where: { classId } }),
            prisma.question.findMany({
                where: { classId },
                include: { responses: true },
            }),
        ]);

        // Attendance score: % of students who responded to popups
        const uniquePopupStudents = new Set(popupLogs.map((p) => p.userId)).size;
        const respondedPopups = popupLogs.filter((p) => p.responded).length;
        const totalPopups = popupLogs.length;
        const attendanceScore = totalPopups ? (respondedPopups / totalPopups) * 100 : 0;

        // Focus score: % of time students were focused
        const focusedLogs = focusLogs.filter((f) => f.isFocused).length;
        const focusScore = focusLogs.length ? (focusedLogs / focusLogs.length) * 100 : 0;

        // Quiz accuracy
        const allResponses = questions.flatMap((q) => q.responses);
        const correctResponses = allResponses.filter((r) => r.isCorrect).length;
        const quizScore = allResponses.length ? (correctResponses / allResponses.length) * 100 : 0;

        // Composite engagement score
        const engagementScore = 0.5 * attendanceScore + 0.3 * focusScore + 0.2 * quizScore;

        res.json({
            success: true,
            analytics: {
                classId,
                enrollments,
                attendanceScore: Math.round(attendanceScore),
                focusScore: Math.round(focusScore),
                quizScore: Math.round(quizScore),
                engagementScore: Math.round(engagementScore),
                questionCount: questions.length,
                totalResponses: allResponses.length,
            },
        });
    } catch (err) {
        next(err);
    }
};

// GET /api/analytics/:classId/leaderboard
export const getLeaderboard = async (req, res, next) => {
    try {
        const { classId } = req.params;

        const enrollments = await prisma.enrollment.findMany({
            where: { classId },
            include: {
                user: {
                    select: { id: true, name: true, avatarUrl: true, points: true },
                },
            },
            orderBy: { user: { points: { total: 'desc' } } },
        });

        const leaderboard = enrollments.map((e, i) => ({
            rank: i + 1,
            userId: e.user.id,
            name: e.user.name,
            avatarUrl: e.user.avatarUrl,
            points: e.user.points?.total ?? 0,
        }));

        res.json({ success: true, leaderboard });
    } catch (err) {
        next(err);
    }
};
