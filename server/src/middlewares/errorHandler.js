import logger from '../utils/logger.js';

/**
 * Global error handler — must be registered LAST in Express middleware chain.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    // Prisma known errors
    if (err.code === 'P2002') {
        return res.status(409).json({
            success: false,
            message: 'A record with that value already exists.',
            field: err.meta?.target,
        });
    }

    if (err.code === 'P2025') {
        return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    // Validation errors (express-validator)
    if (err.type === 'validation') {
        return res.status(422).json({ success: false, message: 'Validation failed', errors: err.errors });
    }

    const statusCode = err.statusCode || err.status || 500;
    const message = err.message || 'Internal Server Error';

    if (statusCode >= 500) {
        logger.error(`[${req.method}] ${req.path} — ${message}`, { stack: err.stack });
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};
