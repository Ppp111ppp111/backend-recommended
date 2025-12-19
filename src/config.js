// src/config.js
require('dotenv').config();
const { QdrantClient } = require('@qdrant/js-client-rest');
const { OpenAIEmbeddings } = require('@langchain/openai');

// Initialize Qdrant Client
const qdrant = new QdrantClient({
    url: process.env.QDRANT_URL || 'http://localhost:6333', 
    apiKey: process.env.QDRANT_API_KEY, // Optional if using cloud
});

// Initialize LangChain Embeddings
const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: "text-embedding-3-small" // Cheaper & faster for e-commerce
});

const COLLECTION_NAME = "ecommerce_products";

module.exports = { qdrant, embeddings, COLLECTION_NAME };