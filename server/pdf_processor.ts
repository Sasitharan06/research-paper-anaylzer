import { PDFParse } from "pdf-parse";
import { cleanText } from "./text_cleaner";
import { chunkText, ChunkInput } from "./chunking";
import { generateEmbedding } from "./embedding";
import { generateCitations } from "./gemini_service";
import { db, Paper, PaperChunk } from "./database";

interface ParsedSections {
  title: string;
  authors: string[];
  abstract: string;
  introduction: string;
  methodology: string;
  results: string;
  conclusion: string;
  references: string[];
  year: string;
}

/**
 * Searches for headers and slices text into sections.
 */
export function partitionText(rawText: string): ParsedSections {
  const sections: ParsedSections = {
    title: "",
    authors: [],
    abstract: "",
    introduction: "",
    methodology: "",
    results: "",
    conclusion: "",
    references: [],
    year: new Date().getFullYear().toString(),
  };

  const text = rawText;

  // Simple rule-based regex boundaries
  const abstractRegex = /(?:abstract|summary of paper)[\s\S]*?(?=introduction|1\.\s+intro)/i;
  const introRegex = /(?:introduction|1\.\s+intro)[\s\S]*?(?=methodology|methods|system design|3\.\s+method)/i;
  const methodologyRegex = /(?:methodology|methods|system design|technical approach|experimental design|3\.\s+method)[\s\S]*?(?=results|experimental evaluation|evaluation|experiments|performance)/i;
  const resultsRegex = /(?:results|experimental evaluation|evaluation|experiments|discussions)[\s\S]*?(?=conclusion|concluding remarks|summary and future work)/i;
  const conclusionRegex = /(?:conclusion|concluding remarks|summary and future work)[\s\S]*?(?=references|bibliography|acknowledgment)/i;
  const referencesRegex = /(?:references|bibliography|works cited)[\s\S]*$/i;

  const abMatch = text.match(abstractRegex);
  const introMatch = text.match(introRegex);
  const methMatch = text.match(methodologyRegex);
  const resMatch = text.match(resultsRegex);
  const concMatch = text.match(conclusionRegex);
  const refMatch = text.match(referencesRegex);

  sections.abstract = abMatch ? cleanText(abMatch[0]) : "";
  sections.introduction = introMatch ? cleanText(introMatch[0]) : "";
  sections.methodology = methMatch ? cleanText(methMatch[0]) : "";
  sections.results = resMatch ? cleanText(resMatch[0]) : "";
  sections.conclusion = concMatch ? cleanText(concMatch[0]) : "";

  // Set default values if empty
  if (!sections.abstract) {
    sections.abstract = cleanText(text.slice(0, Math.min(2000, text.length)));
  }

  // Handle citations partition
  if (refMatch) {
    const refsRaw = cleanText(refMatch[0]);
    // Split into individual lines to store references list
    sections.references = refsRaw
      .split(/\n+/)
      .map(line => line.trim())
      .filter(line => line.length > 15 && /^[\[\d]/i.test(line) || line.includes("19") || line.includes("20"));
  }

  // Attempt to parse first 5 paragraphs for title and auths
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length > 0) {
    sections.title = lines[0].slice(0, 150);
  }
  if (lines.length > 1) {
    // Collect a few lines as probable authors
    sections.authors = [lines[1], lines[2] || ""].filter(Boolean);
  }

  return sections;
}

/**
 * Handles high-fidelity processing of an uploaded PDF buffer.
 */
export async function processPdfPaper(
  userId: string,
  fileName: string,
  pdfBuffer: Buffer
): Promise<Paper> {
  // 1. Parse raw text via pdf-parse
  const parser = new PDFParse({ data: pdfBuffer });
  const result = await parser.getText();
  const rawText = result.text;

  if (!rawText || rawText.trim().length === 0) {
    throw new Error("Unable to extract text from PDF. The document might be fully scanned (image-only) without optical text layers.");
  }

  // 2. Partition and clean text
  const sections = partitionText(rawText);

  // 3. Fallback title/metadata extraction using direct LLM citation detector
  // If we query citations, it analyzes the first few paragraphs and returns precise Title, Authors, Year etc. !
  let citationsInfo = {
    title: fileName.replace(/\.[^/.]+$/, ""),
    authors: ["Anonymous"],
    year: "2026",
    apa: "",
    ieee: "",
    mla: "",
    journal: "Preprint",
    conference: ""
  };

  try {
    const apiCitations = await generateCitations(sections.title || fileName, rawText.substring(0, 10000));
    citationsInfo = { ...citationsInfo, ...apiCitations };
  } catch (citErr) {
    console.error("Failed to run Gemini citation extractor on paper upload", citErr);
  }

  // 4. Create and save the Paper in our database
  const paperId = "paper_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  const paper: Paper = {
    id: paperId,
    userId,
    title: String(citationsInfo.title || sections.title || fileName).slice(0, 1000),
    authors: (citationsInfo.authors || sections.authors || ["Unknown Author"]).map(a => String(a)),
    abstract: String(sections.abstract || rawText.substring(0, 1500)).slice(0, 130000),
    introduction: String(sections.introduction || rawText.substring(0, 3000)),
    methodology: String(sections.methodology || "Refer to full indexed chunks for methodological detail."),
    results: String(sections.results || "Refer to findings or chunks for numerical metrics."),
    conclusion: sections.conclusion ? String(sections.conclusion) : "",
    references: (sections.references || []).map(r => String(r)),
    year: String(citationsInfo.year || new Date().getFullYear()),
    journal: citationsInfo.journal ? String(citationsInfo.journal) : "Preprint",
    conference: citationsInfo.conference ? String(citationsInfo.conference) : "",
    uploadedAt: new Date().toISOString(),
    fileSize: Number(pdfBuffer.length),
  };

  db.addPaper(paper);

  // 5. Generate APA/IEEE/MLA citations and save them
  db.addCitation({
    id: "cit_" + Date.now(),
    paperId,
    apa: citationsInfo.apa || `${paper.authors.join(", ")} (${paper.year}). ${paper.title}. Academic Library.`,
    ieee: citationsInfo.ieee || `[1] ${paper.authors[0]} et al., "${paper.title}," ${paper.year}.`,
    mla: citationsInfo.mla || `${paper.authors[1] ? paper.authors[0] + " and " + paper.authors[1] : paper.authors[0]}. "${paper.title}." ${paper.year}.`,
    createdAt: new Date().toISOString()
  });

  // 6. Partition sections into chunking inputs
  const chunkInputs: ChunkInput[] = [];

  const addPart = (secText: string, secName: string) => {
    if (secText && secText.length > 50) {
      chunkInputs.push({
        text: secText,
        pageNumber: 1, // fallback since section-level text is joined
        section: secName,
      });
    }
  };

  addPart(sections.abstract, "Abstract");
  addPart(sections.introduction, "Introduction");
  addPart(sections.methodology, "Methodology");
  addPart(sections.results, "Results");
  addPart(sections.conclusion, "Conclusion");

  // If we ended up with no partitioned inputs, feed the whole rawText as sections
  if (chunkInputs.length === 0) {
    chunkInputs.push({
      text: rawText,
      pageNumber: 1,
      section: "Document Body",
    });
  }

  // 7. Chunk and generates vector embeddings
  const extractedChunks = chunkText(chunkInputs, 800, 150);
  const finalizedChunks: PaperChunk[] = [];

  for (let i = 0; i < extractedChunks.length; i++) {
    const rawChunk = extractedChunks[i];
    
    // Generate vector embedding for EACH distinct chunk
    let embedding: number[] = [];
    try {
      embedding = await generateEmbedding(rawChunk.text);
    } catch (embErr) {
      console.error(`Failed to generate embedding for chunk indexing ${i}`, embErr);
    }

    finalizedChunks.push({
      id: `chunk_${paperId}_${i}`,
      paperId,
      chunkIndex: rawChunk.chunkIndex,
      pageNumber: rawChunk.pageNumber,
      section: rawChunk.section,
      text: rawChunk.text,
      embedding,
    });
  }

  // Save parsed chunk entries in SQLite-like json dataset
  db.addChunks(finalizedChunks);

  return paper;
}
