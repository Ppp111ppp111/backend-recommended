// src/server.js
const express = require('express');
const cors = require('cors');
const { qdrant, embeddings, COLLECTION_NAME } = require('./config');

const app = express();
app.use(cors({
    origin: process.env.FRONTEND_URI || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
}));
app.use(express.json());

// Helper: Vector Math
const { products } = require('./data');

// Add Product Endpoint
app.get('/products', (req, res) => {
    res.json(products);
});

function addVectors(vecA, vecB) {
    return vecA.map((val, i) => val + vecB[i]);
}

function scaleVector(vec, scalar) {
    return vec.map(val => val * scalar);
}

function normalizeVector(vec, count) {
    return vec.map(val => val / count);
}

app.post('/recommend', async (req, res) => {
    // Expected Input: 
    // { history: [ { productId: 1, type: 'view' }, { productId: 3, type: 'cart' } ] }
    const { history } = req.body;

    if (!history || history.length === 0) {
        return res.json({ recommendations: [] }); // Or return popular items
    }

    try {
        // 1. Fetch vectors for all products in history
        const productIds = history.map(h => h.productId);
        
        // Retrieve points from Qdrant to get their cached vectors
        // (In prod, you might cache these vectors in Redis to avoid Qdrant lookups)
        const points = await qdrant.retrieve(COLLECTION_NAME, {
            ids: productIds,
            with_vector: true 
        });

        // 2. Calculate Weighted Centroid
        let weightedSumVector = new Array(1536).fill(0);
        let totalWeight = 0;

        history.forEach(event => {
            const point = points.find(p => p.id === event.productId);
            if (!point) return;

            let weight = 1.0; // Default view
            if (event.type === 'cart') weight = 5.0; // Stronger signal
            if (event.type === 'buy') weight = 10.0; // Strongest signal

            const weightedVec = scaleVector(point.vector, weight);
            weightedSumVector = addVectors(weightedSumVector, weightedVec);
            totalWeight += weight;
        });

        // The "Persona Vector" representing user's current intent
        const personaVector = normalizeVector(weightedSumVector, totalWeight);

        // 3. Search Qdrant using the Persona Vector
        const searchResults = await qdrant.search(COLLECTION_NAME, {
            vector: personaVector,
            limit: 5,
            // Exclude items user already bought/viewed if desired?
            // filter: { must_not: [ { has_id: productIds } ] } 
        });

        const recommendations = searchResults.map(res => ({
            ...res.payload,
            score: res.score
        }));

        res.json(recommendations);

    } catch (error) {
        console.error("Qdrant error, falling back to random:", error.message);
        // Fallback: Return 3 random products
        const shuffled = [...products].sort(() => 0.5 - Math.random());
        res.json(shuffled.slice(0, 3));
    }
});

// const PORT = process.env.PORT || 3001;

// if (require.main === module) {
//     app.listen(PORT, () => console.log(`Recommendation Server running on port ${PORT}`));
// }

module.exports = app;