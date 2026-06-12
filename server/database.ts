import fs from "fs";
import path from "path";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
}

export interface Paper {
  id: string;
  userId: string;
  title: string;
  authors: string[];
  abstract: string;
  introduction?: string;
  methodology?: string;
  results?: string;
  conclusion?: string;
  references?: string[];
  year?: string;
  journal?: string;
  conference?: string;
  uploadedAt: string;
  fileSize: number;
}

export interface PaperChunk {
  id: string;
  paperId: string;
  chunkIndex: number;
  pageNumber: number;
  section: string;
  text: string;
  embedding?: number[];
}

export interface ChatMessage {
  id: string;
  userId: string;
  paperId: string; // "all" for general multi-paper chat
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface Summary {
  id: string;
  paperId: string;
  executive: string;
  abstract: string;
  methodology: string;
  results: string;
  conclusion: string;
  createdAt: string;
}

export interface Citation {
  id: string;
  paperId: string;
  apa: string;
  ieee: string;
  mla: string;
  createdAt: string;
}

export interface LiteratureReview {
  id: string;
  userId: string;
  paperIds: string[];
  title: string;
  overview: string;
  comparison: string;
  strengths: string;
  weaknesses: string;
  trends: string;
  scope: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: User[];
  papers: Paper[];
  chunks: PaperChunk[];
  chats: ChatMessage[];
  summaries: Summary[];
  citations: Citation[];
  literatureReviews: LiteratureReview[];
}

const DB_PATH = path.join(process.cwd(), "data", "database.json");

class Database {
  private data: DatabaseSchema = {
    users: [],
    papers: [],
    chunks: [],
    chats: [],
    summaries: [],
    citations: [],
    literatureReviews: []
  };

  constructor() {
    this.load();
  }

  private load() {
    try {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(DB_PATH)) {
        const fileContent = fs.readFileSync(DB_PATH, "utf8");
        this.data = JSON.parse(fileContent);
      } else {
        this.save();
      }
    } catch (e) {
      console.error("Failed to load local database, resetting", e);
      this.save();
    }
  }

  public save() {
    try {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), "utf8");
    } catch (e) {
      console.error("Failed to write database", e);
    }
  }

  // --- Users ---
  public getUsers(): User[] { return this.data.users; }
  public addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }

  // --- Papers ---
  public getPapers(): Paper[] { return this.data.papers; }
  public getPapersByUser(userId: string): Paper[] {
    return this.data.papers.filter(p => p.userId === userId);
  }
  public getPaperById(id: string): Paper | undefined {
    return this.data.papers.find(p => p.id === id);
  }
  public addPaper(paper: Paper) {
    this.data.papers.push(paper);
    this.save();
  }
  public deletePaper(id: string) {
    this.data.papers = this.data.papers.filter(p => p.id !== id);
    this.data.chunks = this.data.chunks.filter(c => c.paperId !== id);
    this.data.summaries = this.data.summaries.filter(s => s.paperId !== id);
    this.data.citations = this.data.citations.filter(c => c.paperId !== id);
    this.data.chats = this.data.chats.filter(ch => ch.paperId !== id);
    this.save();
  }

  // --- Chunks ---
  public getChunks(): PaperChunk[] { return this.data.chunks; }
  public getChunksByPaper(paperId: string): PaperChunk[] {
    return this.data.chunks.filter(c => c.paperId === paperId);
  }
  public addChunks(chunks: PaperChunk[]) {
    this.data.chunks.push(...chunks);
    this.save();
  }

  // --- Chats ---
  public getChatsByUserAndPaper(userId: string, paperId: string): ChatMessage[] {
    return this.data.chats.filter(c => c.userId === userId && c.paperId === paperId);
  }
  public addChatMessage(msg: ChatMessage) {
    this.data.chats.push(msg);
    this.save();
  }
  public clearChatHistory(userId: string, paperId: string) {
    this.data.chats = this.data.chats.filter(c => !(c.userId === userId && c.paperId === paperId));
    this.save();
  }

  // --- Summaries ---
  public getSummaryByPaper(paperId: string): Summary | undefined {
    return this.data.summaries.find(s => s.paperId === paperId);
  }
  public addSummary(summary: Summary) {
    this.data.summaries = this.data.summaries.filter(s => s.paperId !== summary.paperId);
    this.data.summaries.push(summary);
    this.save();
  }

  // --- Citations ---
  public getCitationByPaper(paperId: string): Citation | undefined {
    return this.data.citations.find(c => c.paperId === paperId);
  }
  public addCitation(citation: Citation) {
    this.data.citations = this.data.citations.filter(c => c.paperId !== citation.paperId);
    this.data.citations.push(citation);
    this.save();
  }

  // --- Literature Reviews ---
  public getLiteratureReviews(userId: string): LiteratureReview[] {
    return this.data.literatureReviews.filter(r => r.userId === userId);
  }
  public addLiteratureReview(review: LiteratureReview) {
    this.data.literatureReviews.push(review);
    this.save();
  }
  public deleteLiteratureReview(id: string) {
    this.data.literatureReviews = this.data.literatureReviews.filter(r => r.id !== id);
    this.save();
  }
}

export const db = new Database();
