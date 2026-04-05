"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const AppError_1 = require("../utils/AppError");
const errorHandler = (err, req, res, _next) => {
    let statusCode = 500;
    let message = 'Internal Server Error';
    if (err instanceof AppError_1.AppError) {
        statusCode = err.statusCode;
        message = err.message;
    }
    else if (err.name === 'ZodError') {
        statusCode = 400;
        message = 'Validation Error';
        // We handle ZodError specifically in the validate middleware usually,
        // but this acts as a fallback.
    }
    // Log error (in a real app, you'd use Winston/Pino here)
    console.error(`[Error] ${statusCode} - ${message}\n`, err);
    res.status(statusCode).json({
        status: 'error',
        statusCode,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};
exports.errorHandler = errorHandler;
