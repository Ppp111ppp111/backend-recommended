const express = require('express');
const cors = require('cors');
const { products } = require('./data');
const { validateHistory } = require('./middleware/validateInput');
const errorHandler = require('./middleware/errorHandler');
const { getProductVectors, calculatePersonaVector, recommendProducts } = require('./services/qdrantService');

const app = express();

// --- Middleware ---
app.use(cors({
    origin: process.env.FRONTEND_URI || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
}));
app.use(express.json());

// --- Routes ---

// Health Check
app.get('/', (req, res) => {
    res.json({ status: 'API is running', endpoints: ['/products', '/recommend'] });
});

// Get All Products
app.get('/products', (req, res) => {
    res.json(products);
});

// Recommendation Endpoint
// Uses validation middleware
app.post('/recommend', validateHistory, async (req, res, next) => {
    try {
        const { history } = req.body;

        if (history.length === 0) {
            return res.json({ recommendations: [] });
        }

        // 1. Get Vectors for viewed products
        const productIds = history.map(h => Number(h.productId)).filter(id => !isNaN(id));
        
        if (productIds.length === 0) {
            return res.json({ recommendations: [] });
        }

        const points = await getProductVectors(productIds);

        // 2. Calculate Persona
        const personaVector = calculatePersonaVector(history, points);

        if (!personaVector) {
            // Logic: If we can't build a persona (e.g. products not found in DB), fallback
            console.warn("Could not calculate persona vector, falling back to random.");
            return fallbackToRandom(res);
        }

        // 3. Get Recommendations
        const recommendations = await recommendProducts(personaVector, 5);
        
        res.json(recommendations);

    } catch (error) {
        next(error); // Pass to global error handler
    }
});

function fallbackToRandom(res) {
    const shuffled = [...products].sort(() => 0.5 - Math.random());
    res.json(shuffled.slice(0, 3));
}

// Global Error Handler (Must be last)
app.use(errorHandler);

// const PORT = process.env.PORT || 3001;

// if (require.main === module) {
//     app.listen(PORT, () => console.log(`Recommendation Server running on port ${PORT}`));
// }

module.exports = app;
