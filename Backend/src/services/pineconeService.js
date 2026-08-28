const { Pinecone } = require("@pinecone-database/pinecone");

// Initialize Pinecone with global control plane API
const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

// The name of your index in Pinecone. Adjust if you named it differently.
const indexName = "mira-memory"; 

/**
 * Upserts a vector into Pinecone
 * @param {string} id - Unique vector ID (usually stringified MongoDB ObjectId)
 * @param {Array<number>} values - The embedding array from OpenAI
 * @param {Object} metadata - Metadata to store alongside the vector for filtering
 */
const upsertVector = async (id, values, metadata = {}) => {
  try {
    const index = pc.Index(indexName);
    await index.upsert({
      records: [
        {
          id,
          values,
          metadata,
        }
      ]
    });
  } catch (error) {
    console.error("Pinecone Upsert Error:", error.message);
    throw new Error("Failed to save vector to Pinecone");
  }
};

/**
 * Searches Pinecone for the most similar vectors
 * @param {Array<number>} queryVector - The embedding array of the search query
 * @param {string} userId - The user ID to filter by (ensures privacy)
 * @param {number} topK - Number of results to return
 */
const searchSimilar = async (queryVector, userId, topK = 5) => {
  try {
    const index = pc.Index(indexName);
    const results = await index.query({
      topK,
      vector: queryVector,
      includeMetadata: true,
      filter: {
        userId: { $eq: userId }
      }
    });
    
    return results.matches;
  } catch (error) {
    console.error("Pinecone Search Error:", error.message);
    throw new Error("Failed to search vectors in Pinecone");
  }
};

/**
 * Deletes a vector from Pinecone
 * @param {string} id - The vector ID
 */
const deleteVector = async (id) => {
  try {
    const index = pc.Index(indexName);
    await index.deleteOne(id);
  } catch (error) {
    console.error("Pinecone Delete Error:", error.message);
    throw new Error("Failed to delete vector from Pinecone");
  }
};

module.exports = {
  upsertVector,
  searchSimilar,
  deleteVector
};
