export interface User {
  id: string;
  email: string;
  name: string;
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
  year: string;
  journal?: string;
  conference?: string;
  uploadedAt: string;
  fileSize: number;
}

export interface Citation {
  id: string;
  paperId: string;
  apa: string;
  ieee: string;
  mla: string;
  createdAt: string;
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

export interface ChatMessage {
  id: string;
  userId: string;
  paperId: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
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

export interface ComparisonMatrixRow {
  paperTitle: string;
  model: string;
  dataset: string;
  accuracy: string;
  precision: string;
  recall: string;
  advantages: string;
  disadvantages: string;
}

export interface ConceptExplanation {
  beginner: string;
  technical: string;
  realWorldExample: string;
  interviewQuestions: string[];
}

export type TabKey =
  | "dashboard"
  | "upload"
  | "chat"
  | "summaries"
  | "findings"
  | "gap"
  | "review"
  | "compare"
  | "concept";
