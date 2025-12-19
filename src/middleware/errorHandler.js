// src/middleware/errorHandler.js

const errorHandler = (err, req, res, next) => {
    console.error("Server Error:", err.stack);
    
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
        error: true,
        message: message,
        // Only show stack in development
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
};

module.exports = errorHandler;
