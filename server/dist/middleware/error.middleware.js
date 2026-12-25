"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = void 0;
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
class AppError extends Error {
    statusCode;
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'AppError';
    }
}
exports.AppError = AppError;
function errorHandler(err, _req, res, _next) {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({ success: false, message: err.message });
        return;
    }
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            res.status(409).json({
                success: false,
                message: 'A record with this unique identifier already exists.',
            });
            return;
        }
        if (err.code === 'P2025') {
            res.status(404).json({ success: false, message: 'Requested record not found.' });
            return;
        }
        if (err.code === 'P2003') {
            res.status(409).json({
                success: false,
                message: 'Cannot delete or update this record because other records depend on it.',
            });
            return;
        }
    }
    console.error('Unhandled error:', err);
    res.status(500).json({
        success: false,
        message: err instanceof Error ? err.message : 'Internal server error',
    });
}
//# sourceMappingURL=error.middleware.js.map