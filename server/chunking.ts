/**
 * Chunking Module
 * Splits research text into overlaps of target chunk sizes while maintaining metadata.
 */

export interface ChunkInput {
  text: string;
  pageNumber: number;
  section: string;
}

export interface ChunkOutput {
  chunkIndex: number;
  pageNumber: number;
  section: string;
  text: string;
}

export function chunkText(
  inputs: ChunkInput[],
  chunkSize: number = 800,
  chunkOverlap: number = 150
): ChunkOutput[] {
  const outputs: ChunkOutput[] = [];
  let globalChunkIndex = 0;

  for (const item of inputs) {
    const text = item.text;
    if (!text || text.trim().length === 0) continue;

    let cursor = 0;
    while (cursor < text.length) {
      // Create slice of size `chunkSize`
      let end = cursor + chunkSize;
      
      // Try to break at a clean sentence or space near the end to avoid word fragmentation
      if (end < text.length) {
        const potentialBreak = text.lastIndexOf(". ", end);
        if (potentialBreak > cursor + (chunkSize - chunkOverlap)) {
          end = potentialBreak + 1; // End at sentence period
        } else {
          const spaceBreak = text.lastIndexOf(" ", end);
          if (spaceBreak > cursor + (chunkSize - chunkOverlap)) {
            end = spaceBreak; // End at space
          }
        }
      } else {
        end = text.length;
      }

      const chunkString = text.slice(cursor, end).trim();
      if (chunkString.length > 50) { // skip tiny noise chunks
        outputs.push({
          chunkIndex: globalChunkIndex++,
          pageNumber: item.pageNumber,
          section: item.section || "Body",
          text: chunkString,
        });
      }

      // Step cursor forward by chunkSize minus overlap
      cursor = end - chunkOverlap;
      if (cursor >= text.length) break;
      if (end === text.length) break;
      if (cursor <= 0) { // Safety guard
        cursor = end;
      }
    }
  }

  return outputs;
}
