// scripts/ingest.js
const { qdrant, embeddings, COLLECTION_NAME } = require('../src/config');

const { products } = require('../src/data');

async function ingest() {
    // 1. Ensure collection exists
    try {
        await qdrant.getCollection(COLLECTION_NAME);
    } catch (e) {
        await qdrant.createCollection(COLLECTION_NAME, {
            vectors: { size: 1536, distance: 'Cosine' } // 1536 is OpenAI dim size
        });
    }

    console.log("Generating embeddings...");
    
    const points = [];
    for (const product of products) {
        // We embed the combined text to capture full context
        const textToEmbed = `${product.name} - ${product.category}: ${product.desc}`;
        const vector = await embeddings.embedQuery(textToEmbed);

        points.push({
            id: product.id,
            vector: vector,
            payload: product // Store raw data to retrieve later
        });
    }

    console.log("Upserting to Qdrant...");
    await qdrant.upsert(COLLECTION_NAME, { points });
    console.log("Done!");
}

ingest();