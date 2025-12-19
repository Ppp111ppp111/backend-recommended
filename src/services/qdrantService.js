// src/services/qdrantService.js
const { qdrant, COLLECTION_NAME } = require('../config');

// Helper: Vector Math
function addVectors(vecA, vecB) {
    return vecA.map((val, i) => val + vecB[i]);
}

function scaleVector(vec, scalar) {
    return vec.map(val => val * scalar);
}

function normalizeVector(vec, count) {
    return vec.map(val => val / count);
}

/**
 * Fetch product vectors from Qdrant by IDs
 * @param {Array<number>} productIds 
 */
async function getProductVectors(productIds) {
    if (!productIds || productIds.length === 0) return [];
    
    try {
        const points = await qdrant.retrieve(COLLECTION_NAME, {
            ids: productIds,
            with_vector: true 
        });
        return points;
    } catch (error) {
        console.error("Error retrieving vectors:", error);
        throw new Error("Failed to retrieve product vectors from database");
    }
}

/**
 * Calculate user persona vector based on interaction history
 * @param {Array} history - Array of { productId, type }
 * @param {Array} points - Array of Qdrant points with vectors
 */
function calculatePersonaVector(history, points) {
    let weightedSumVector = new Array(1536).fill(0);
    let totalWeight = 0;

    history.forEach(event => {
        const pid = Number(event.productId);
        const point = points.find(p => p.id === pid);
        
        if (!point || !point.vector) return;

        let weight = 1.0; 
        if (event.type === 'cart') weight = 5.0; 
        if (event.type === 'buy') weight = 10.0; 

        const weightedVec = scaleVector(point.vector, weight);
        weightedSumVector = addVectors(weightedSumVector, weightedVec);
        totalWeight += weight;
    });

    if (totalWeight === 0) return null;

    return normalizeVector(weightedSumVector, totalWeight);
}

/**
 * Search for similar products using a persona vector
 * @param {Array<number>} vector 
 * @param {number} limit 
 */
async function recommendProducts(vector, limit = 5) {
    try {
        const searchResults = await qdrant.search(COLLECTION_NAME, {
            vector: vector,
            limit: limit
        });

        return searchResults.map(res => ({
            ...res.payload,
            score: res.score
        }));
    } catch (error) {
        console.error("Error searching in Qdrant:", error);
        throw new Error("Recommendation search failed");
    }
}

module.exports = {
    getProductVectors,
    calculatePersonaVector,
    recommendProducts
};
