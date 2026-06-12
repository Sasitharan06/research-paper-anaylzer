import "dotenv/config";
import express, { Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

// Backend module imports
import { db } from "./server/database";
import { requireAuth, AuthenticatedRequest, hashPassword, generateToken } from "./server/auth";
import { processPdfPaper } from "./server/pdf_processor";
import {
  generateSummary as aiGenerateSummary,
  generateKeyFindings as aiGenerateKeyFindings,
  explainConcept as aiExplainConcept,
  generateResearchGap as aiGenerateResearchGap,
  generateLiteratureReview as aiGenerateLiteratureReview,
  generateComparisonMatrix,
} from "./server/gemini_service";
import { executeRagPipeline } from "./server/rag_pipeline";

// Logger utility helper
const LOG_DIR = path.join(process.cwd(), "logs");
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}
const LOG_FILE_PATH = path.join(LOG_DIR, "actions.log");

function logAction(userId: string | undefined, action: string, details?: any) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [USER: ${userId || "GUEST"}] [ACTION: ${action}] Details: ${details ? JSON.stringify(details) : "None"}\n`;
  console.log(logMessage.trim());
  fs.appendFileSync(LOG_FILE_PATH, logMessage, "utf8");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Maximize payload limits for standard large PDFs
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // --- API Endpoints ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // 1. Authenticated Register & Login Routes
  app.post("/api/auth/register", (req, res) => {
    try {
      const { email, password, name } = req.body;
      if (!email || !password || !name) {
        res.status(400).json({ error: "Email, password, and name are required." });
        return;
      }

      const existing = db.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        res.status(400).json({ error: "An account with that email already exists." });
        return;
      }

      const id = "user_" + Date.now();
      const passwordHash = hashPassword(password);
      const newUser = { id, email, passwordHash, name, createdAt: new Date().toISOString() };

      db.addUser(newUser);
      const token = generateToken(newUser);

      logAction(id, "REGISTER_SUCCESS", { email, name });

      res.status(201).json({
        token,
        user: { id, email, name }
      });
    } catch (err: any) {
      logAction(undefined, "REGISTER_ERROR", err.message);
      res.status(500).json({ error: "Failed to register user: " + err.message });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: "Email and password are required." });
        return;
      }

      const user = db.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user || user.passwordHash !== hashPassword(password)) {
        res.status(400).json({ error: "Incorrect email or password combination." });
        return;
      }

      const token = generateToken(user);
      logAction(user.id, "LOGIN_SUCCESS", { email: user.email });

      res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name }
      });
    } catch (err: any) {
      logAction(undefined, "LOGIN_ERROR", err.message);
      res.status(500).json({ error: "Failed to log in: " + err.message });
    }
  });

  app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // 2. Papers Management
  app.get("/api/papers", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const papers = db.getPapersByUser(userId);
    res.json(papers);
  });

  app.post("/api/papers/upload", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const { fileName, fileData } = req.body; // base64 encoded PDF

    if (!fileName || !fileData) {
      res.status(400).json({ error: "Missing paper fileName or PDF fileData payload." });
      return;
    }

    if (!fileName.toLowerCase().endsWith(".pdf")) {
      res.status(400).json({ error: "File validation failed. Please upload a standard academic PDF file." });
      return;
    }

    try {
      logAction(userId, "PAPER_UPLOAD_START", { fileName });
      const buffer = Buffer.from(fileData, "base64");

      const processedPaper = await processPdfPaper(userId, fileName, buffer);
      logAction(userId, "PAPER_UPLOAD_SUCCESS", { paperId: processedPaper.id, title: processedPaper.title });

      res.status(201).json(processedPaper);
    } catch (err: any) {
      logAction(userId, "PAPER_UPLOAD_ERROR", { fileName, error: err.message });
      res.status(500).json({ error: "Failed to read or parse PDF contents: " + err.message });
    }
  });

  app.delete("/api/papers/:id", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.id;

    const paper = db.getPaperById(paperId);
    if (!paper || paper.userId !== userId) {
      res.status(404).json({ error: "Research paper not found or access unauthorized." });
      return;
    }

    try {
      db.deletePaper(paperId);
      logAction(userId, "PAPER_DELETED", { paperId });
      res.json({ success: true, message: "Paper and associated chunk indices deleted successfully." });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to delete paper: " + err.message });
    }
  });

  app.get("/api/papers/:id/citation", requireAuth, (req: AuthenticatedRequest, res) => {
    const paperId = req.params.id;
    const citation = db.getCitationByPaper(paperId);
    if (!citation) {
      res.status(404).json({ error: "Citations not found for this paper." });
      return;
    }
    res.json(citation);
  });

  // 3. Summarizer Endpoint
  app.get("/api/papers/:id/summary", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.id;

    const paper = db.getPaperById(paperId);
    if (!paper || paper.userId !== userId) {
      res.status(404).json({ error: "Paper not found." });
      return;
    }

    // Check if summary pre-exists
    let summaryObj = db.getSummaryByPaper(paperId);
    if (summaryObj) {
      res.json(summaryObj);
      return;
    }

    try {
      logAction(userId, "SUMMARY_GEN_START", { paperId });
      // Get chunks text to summarize
      const chunks = db.getChunksByPaper(paperId);
      const sampleText = chunks.slice(0, 10).map(c => c.text).join("\n\n");

      const generatedParts = await aiGenerateSummary(paper.title, sampleText);
      const newSummary = {
        id: "sum_" + Date.now(),
        paperId,
        executive: generatedParts.executive,
        abstract: generatedParts.abstract,
        methodology: generatedParts.methodology,
        results: generatedParts.results,
        conclusion: generatedParts.conclusion,
        createdAt: new Date().toISOString()
      };

      db.addSummary(newSummary);
      logAction(userId, "SUMMARY_GEN_SUCCESS", { paperId });
      res.json(newSummary);
    } catch (err: any) {
      logAction(userId, "SUMMARY_GEN_ERROR", { paperId, error: err.message });
      res.status(500).json({ error: "Failed to run AI summarizer report: " + err.message });
    }
  });

  // 4. Key Findings Endpoint
  app.get("/api/papers/:id/findings", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.id;

    const paper = db.getPaperById(paperId);
    if (!paper || paper.userId !== userId) {
       res.status(404).json({ error: "Paper not found" });
       return;
    }

    try {
      logAction(userId, "FINDINGS_GEN_START", { paperId });
      const chunks = db.getChunksByPaper(paperId);
      const textSample = chunks.slice(0, 12).map(c => c.text).join("\n\n");

      const findingsList = await aiGenerateKeyFindings(paper.title, textSample);
      logAction(userId, "FINDINGS_GEN_SUCCESS", { paperId });
      res.json({ findings: findingsList });
    } catch (err: any) {
      logAction(userId, "FINDINGS_GEN_ERROR", { paperId, error: err.message });
      res.status(500).json({ error: "Failed to compile major findings: " + err.message });
    }
  });

  // 5. Research Gap Engine
  app.get("/api/papers/:id/research-gap", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.id;

    const paper = db.getPaperById(paperId);
    if (!paper || paper.userId !== userId) {
       res.status(404).json({ error: "Paper not found" });
       return;
    }

    try {
      logAction(userId, "RESEARCH_GAP_START", { paperId });
      const chunks = db.getChunksByPaper(paperId);
      const textSample = chunks.slice(0, 15).map(c => c.text).join("\n\n");

      const report = await aiGenerateResearchGap(paper.title, textSample);
      logAction(userId, "RESEARCH_GAP_SUCCESS", { paperId });
      res.json(report);
    } catch (err: any) {
      logAction(userId, "RESEARCH_GAP_ERROR", { paperId, error: err.message });
      res.status(500).json({ error: "Failed to conduct gap analysis: " + err.message });
    }
  });

  // 6. Concept Explainer Module
  app.post("/api/concept/explain", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const { concept } = req.body;

    if (!concept || concept.trim().length === 0) {
       res.status(400).json({ error: "Concept query cannot be empty." });
       return;
    }

    try {
      logAction(userId, "CONCEPT_EXPLAIN_START", { concept });
      const explanation = await aiExplainConcept(concept);
      logAction(userId, "CONCEPT_EXPLAIN_SUCCESS", { concept });
      res.json(explanation);
    } catch (err: any) {
      logAction(userId, "CONCEPT_EXPLAIN_ERROR", { concept, error: err.message });
      res.status(500).json({ error: "Concept tutor failed to respond: " + err.message });
    }
  });

  // 7. Literature Review Generator
  app.post("/api/lit-review", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const { paperIds, title } = req.body;

    if (!paperIds || !Array.isArray(paperIds) || paperIds.length === 0) {
       res.status(400).json({ error: "You must select at least 1 paper to synthesise." });
       return;
    }

    try {
      logAction(userId, "LIT_REVIEW_START", { paperIds });
      
      const papersToSynthesize = paperIds.map(id => {
        const paper = db.getPaperById(id);
        if (!paper || paper.userId !== userId) {
          throw new Error(`Paper index ${id} not found or unauthorized.`);
        }
        
        // Grab some chunks for context
        const chunks = db.getChunksByPaper(id);
        const excerptText = chunks.slice(0, 8).map(c => c.text).join("\n");
        return {
          title: paper.title,
          authors: paper.authors,
          text: excerptText || paper.abstract
        };
      });

      const report = await aiGenerateLiteratureReview(papersToSynthesize);

      const reviewId = "lit_" + Date.now();
      const reviewObj = {
        id: reviewId,
        userId,
        paperIds: paperIds.map((pid: any) => String(pid)),
        title: String(title || report.title || "Synthesized Review").slice(0, 512),
        overview: String(report.overview || ""),
        comparison: String(report.comparison || ""),
        strengths: String(report.strengths || ""),
        weaknesses: String(report.weaknesses || ""),
        trends: String(report.trends || ""),
        scope: String(report.scope || ""),
        createdAt: new Date().toISOString()
      };

      db.addLiteratureReview(reviewObj);
      logAction(userId, "LIT_REVIEW_SUCCESS", { reviewId });
      res.status(201).json(reviewObj);
    } catch (err: any) {
      logAction(userId, "LIT_REVIEW_ERROR", { paperIds, error: err.message });
      res.status(500).json({ error: "Failed to generate multi-paper literature review: " + err.message });
    }
  });

  app.get("/api/lit-review", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    res.json(db.getLiteratureReviews(userId));
  });

  app.delete("/api/lit-review/:id", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const reviewId = req.params.id;

    try {
      db.deleteLiteratureReview(reviewId);
      logAction(userId, "LIT_REVIEW_DELETE", { reviewId });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to delete review: " + err.message });
    }
  });

  // 8. Dynamic Comparison Matrix
  app.post("/api/papers/compare", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const { paperIds } = req.body;

    if (!paperIds || !Array.isArray(paperIds) || paperIds.length === 0) {
       res.status(400).json({ error: "Select at least 1 paper to load comparison benchmarks." });
       return;
    }

    try {
      logAction(userId, "PAPER_COMPARE_START", { paperIds });
      
      const comparisonCorps = paperIds.map(id => {
        const paper = db.getPaperById(id);
        if (!paper || paper.userId !== userId) {
          throw new Error(`Paper index ${id} not found.`);
        }
        
        const chunks = db.getChunksByPaper(id);
        const excerptText = chunks.slice(0, 8).map(c => c.text).join("\n");
        return {
          title: paper.title,
          text: excerptText || paper.abstract
        };
      });

      const matrix = await generateComparisonMatrix(comparisonCorps);
      logAction(userId, "PAPER_COMPARE_SUCCESS", { count: matrix.length });
      res.json(matrix);
    } catch (err: any) {
      logAction(userId, "PAPER_COMPARE_ERROR", { paperIds, error: err.message });
      res.status(500).json({ error: "Comparison benchmark compiler crashed: " + err.message });
    }
  });

  // 9. Interactive RAG Chat Q&A
  app.get("/api/chat/:paperId/history", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.paperId; // "all" or specific
    res.json(db.getChatsByUserAndPaper(userId, paperId));
  });

  app.post("/api/chat/:paperId/query", requireAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.paperId;
    const { message } = req.body;

    if (!message || message.trim().length === 0) {
       res.status(400).json({ error: "Query message cannot be empty." });
       return;
    }

    try {
      logAction(userId, "CHAT_QUERY", { paperId, message });

      // Gather a map of paperIds -> paperTitles to supply citations with titles
      const userPapers = db.getPapersByUser(userId);
      const titleMap: Record<string, string> = {};
      userPapers.forEach(p => {
        titleMap[p.id] = p.title;
      });

      // Execute RAG
      const ragPayload = await executeRagPipeline(message, paperId, titleMap);

      // Save message histories
      db.addChatMessage({
        id: "msg_user_" + Date.now(),
        userId,
        paperId,
        role: "user",
        content: message,
        timestamp: new Date().toISOString()
      });

      db.addChatMessage({
        id: "msg_ai_" + Date.now(),
        userId,
        paperId,
        role: "assistant",
        content: ragPayload.answer,
        timestamp: new Date().toISOString()
      });

      res.json(ragPayload);
    } catch (err: any) {
      res.status(500).json({ error: "QA Search failure: " + err.message });
    }
  });

  app.delete("/api/chat/:paperId/clear", requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;
    const paperId = req.params.paperId;

    try {
      db.clearChatHistory(userId, paperId);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to clear: " + err.message });
    }
  });

  // --- Client Client bundler mounting or statics fallbacks ---

  if (process.env.NODE_ENV !== "production") {
    // Mounting Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Mounting static outputs for production release
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bind to 0.0.0.0 and port 3000 strictly for ingress routing container
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched successfully at: http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((e) => {
  console.error("Vite/Express fullstack engine failed during boot:", e);
});
