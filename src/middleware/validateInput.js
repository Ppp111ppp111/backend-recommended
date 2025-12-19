// src/middleware/validateInput.js

const validateHistory = (req, res, next) => {
    const { history } = req.body;

    if (!history) {
        return res.status(400).json({ error: "Missing 'history' in request body" });
    }

    if (!Array.isArray(history)) {
        return res.status(400).json({ error: "'history' must be an array" });
    }

    if (history.length === 0) {
        // Valid but empty, we can handle this in the controller or return early here.
        // Let's attach a flag or just let controller handle empty logic.
        // For now, next() is fine, controller handles empty array logic.
    }

    // Validate structure of history items
    const isValid = history.every(item => 
        item.hasOwnProperty('productId') && 
        item.hasOwnProperty('type')
    );

    if (!isValid) {
        return res.status(400).json({ error: "Each history item must have 'productId' and 'type'" });
    }

    next();
};

module.exports = { validateHistory };
