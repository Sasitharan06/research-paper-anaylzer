import { PaperChunk, db } from "./database";
import { generateEmbedding } from "./embedding";

/**
 * Calculates cosine similarity between two numeric vectors of identical sizes.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export interface VectorSearchResult {
  chunk: PaperChunk;
  score: number;
}

class FaissStore {
  /**
   * Performs top-K search on chunks.
   * Can be scoped to a single paper, multiple papers, or all papers.
   */
  public async searchChunks(
    queryText: string,
    k: number = 5,
    filterPaperId?: string | string[]
  ): Promise<VectorSearchResult[]> {
    const queryVector = await generateEmbedding(queryText);
    
    // Retrieve all active chunks from database that have embeddings
    let allChunks = db.getChunks();

    // Filter by paper if supplied
    if (filterPaperId) {
      if (Array.isArray(filterPaperId)) {
        allChunks = allChunks.filter(c => filterPaperId.includes(c.paperId));
      } else if (filterPaperId !== "all") {
        allChunks = allChunks.filter(c => c.paperId === filterPaperId);
      }
    }

    const results: VectorSearchResult[] = [];

    for (const chunk of allChunks) {
      if (!chunk.embedding || chunk.embedding.length === 0) continue;
      const score = cosineSimilarity(queryVector, chunk.embedding);
      results.push({ chunk, score });
    }

    // Sort descending by similarity score
    results.sort((a, b) => b.score - a.score);

    // Return top-k
    return results.slice(0, k);
  }
}

export const faissStore = new FaissStore();
