import { queryLLM } from "./llm_router";
import { faissStore } from "./faiss_store";

export interface RagResult {
  answer: string;
  sourceChunks: {
    text: string;
    pageNumber: number;
    section: string;
    paperTitle: string;
  }[];
}

/**
 * Execute the fully structured RAG pipeline:
 * query -> retrieve top 5 -> build context -> compose prompt -> query model -> structure return
 */
export async function executeRagPipeline(
  query: string,
  paperId: string, // "all" to query across all papers
  paperTitlesMap: Record<string, string> // maps paperId -> paperTitle for source tracking
): Promise<RagResult> {
  // 1. Retrieve the top 5 related chunks via our cosine similarity store
  const fileFilter = paperId === "all" ? undefined : paperId;
  const searchResults = await faissStore.searchChunks(query, 5, fileFilter);

  // 2. Format context from hits
  let contextBlock = "No retrieved context available.";
  if (searchResults.length > 0) {
    contextBlock = searchResults
      .map((res, i) => {
        const title = paperTitlesMap[res.chunk.paperId] || "Unknown Paper";
        return `[Source ${i + 1}] Paper: "${title}" | Page: ${res.chunk.pageNumber} | Section: ${res.chunk.section}\nTextExcerpt:\n${res.chunk.text}`;
      })
      .join("\n\n---\n\n");
  }

  // 3. Compose prompt adhering strictly to prompt mandates
  const prompt = `You are a strict, top-tier research paper scientific QA assistant. Answer the user's research inquiry based ONLY on the following retrieved scientific context.

RETRIVED SCIENTIFIC CONTEXT:
${contextBlock}

USER INQUIRY:
"${query}"

STRICT COMPLIANCE RULES:
1. Answer the inquiry thoroughly, analytically, and objectively by relying DIRECTLY on the retrieved context.
2. Under no circumstances should you generate claims, assumptions, or theories that are not supported by the context above.
3. If the retrieved context does not contain sufficient information to directly answer the question, state exactly: "Information not found in uploaded papers." Do not generate external answers.
4. Cite sources in your response by adding bracketed numerals matching the Source tags (e.g. "We found an accuracy of 92% [Source 1], whereas the alternative got 85% [Source 2]").`;

  // 4. Query LLM (Gemini with Groq Failover)
  try {
    const answer = await queryLLM({
      contents: prompt,
      temperature: 0.1, // low temperature for high precision QA
      systemInstruction: "You are a precise, scholarly QA agent. You never hallucinate or draw from pre-training memory if not confirmed in the context.",
    });

    // 5. Structure return payload
    return {
      answer: answer || "No response generated.",
      sourceChunks: searchResults.map(res => ({
        text: res.chunk.text,
        pageNumber: res.chunk.pageNumber,
        section: res.chunk.section,
        paperTitle: paperTitlesMap[res.chunk.paperId] || "Unknown Paper"
      }))
    };
  } catch (error: any) {
    console.error("RAG model query error:", error);
    return {
      answer: `Error executing QA search: ${error.message || error}`,
      sourceChunks: []
    };
  }
}
