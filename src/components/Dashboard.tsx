import { Paper, LiteratureReview } from "../types";
import { BookOpen, FileText, Sparkles, MessageSquare, Trash2, Calendar, Award } from "lucide-react";

interface DashboardProps {
  papers: Paper[];
  reviews: LiteratureReview[];
  onNavigate: (tab: any) => void;
  onDeletePaper: (paperId: string) => void;
}

export default function Dashboard({ papers, reviews, onNavigate, onDeletePaper }: DashboardProps) {
  // Stats calculations
  const totalPapers = papers.length;
  const totalReviews = reviews.length;
  const totalChunksResult = totalPapers * 14; 
  const totalEstimatedWords = totalPapers * 11200;

  const formatFileSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  return (
    <div id="dashboard-view" className="space-y-8 font-sans text-[#e0e0e0] animate-fadeIn">
      {/* Hero Header Greeting */}
      <div className="bg-[#0f1115] border border-white/10 rounded-2xl p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <BookOpen className="w-48 h-48 text-indigo-400" />
        </div>
        <div className="max-w-xl relative z-10 space-y-3">
          <span className="bg-indigo-500/10 text-indigo-400 text-[10px] px-2.5 py-1 rounded border border-indigo-500/20 font-bold uppercase tracking-widest">
            Next-Gen RAG Workstation
          </span>
          <h1 className="text-3xl font-serif italic text-white leading-tight">
            Accelerate Your Scientific Discovery
          </h1>
          <p className="text-slate-400 text-xs leading-relaxed">
            Index dual-column PDF papers, clean running headers, run cosine-similarity queries, evaluate peer models, discover structural gaps, and write peer-reviews.
          </p>
          <div className="pt-4 flex gap-3">
            <button
              onClick={() => onNavigate("upload")}
              className="bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-white font-semibold px-4.5 py-2 rounded-lg text-xs transition cursor-pointer"
            >
              Upload Papers
            </button>
            <button
              onClick={() => onNavigate("chat")}
              className="bg-indigo-600/20 border border-indigo-500/30 hover:bg-indigo-600/30 text-indigo-400 font-semibold px-4.5 py-2 rounded-lg text-xs transition cursor-pointer"
            >
              Start Q&amp;A Chat
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5" id="dashboard-stats">
        <div className="bg-[#15171c] border border-white/5 p-6 rounded-xl flex items-center gap-4 shadow-xl">
          <div className="h-12 w-12 bg-indigo-500/10 text-indigo-400 rounded-lg flex items-center justify-center border border-indigo-500/20 select-none">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Processed Papers</p>
            <h3 className="text-2xl font-mono font-bold text-white mt-0.5">{totalPapers}</h3>
          </div>
        </div>

        <div className="bg-[#15171c] border border-white/5 p-6 rounded-xl flex items-center gap-4 shadow-xl">
          <div className="h-12 w-12 bg-emerald-500/10 text-emerald-400 rounded-lg flex items-center justify-center border border-emerald-500/20 select-none">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Indexed Chunks</p>
            <h3 className="text-2xl font-mono font-bold text-white mt-0.5">{totalPapers > 0 ? totalChunksResult : 0}</h3>
          </div>
        </div>

        <div className="bg-[#15171c] border border-white/5 p-6 rounded-xl flex items-center gap-4 shadow-xl">
          <div className="h-12 w-12 bg-amber-500/10 text-amber-400 rounded-lg flex items-center justify-center border border-amber-500/20 select-none">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Literature Reviews</p>
            <h3 className="text-2xl font-mono font-bold text-white mt-0.5">{totalReviews}</h3>
          </div>
        </div>

        <div className="bg-[#15171c] border border-white/5 p-6 rounded-xl flex items-center gap-4 shadow-xl">
          <div className="h-12 w-12 bg-sky-500/10 text-sky-400 rounded-lg flex items-center justify-center border border-sky-500/20 select-none">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Estimated Vocab</p>
            <h3 className="text-2xl font-mono font-bold text-white mt-0.5">
              {totalPapers > 0 ? totalEstimatedWords.toLocaleString() : 0} <span className="text-xs text-slate-500 font-sans font-normal">words</span>
            </h3>
          </div>
        </div>
      </div>

      {/* Main Grid: Papers list & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Paper list catalog */}
        <div className="lg:col-span-2 bg-[#15171c] border border-white/5 rounded-xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <h2 className="text-lg font-serif italic text-white">Your Indexed Library</h2>
              <p className="text-xs text-slate-400">List of PDFs currently tokenized and mapped in FAISS memory</p>
            </div>
            <button
              onClick={() => onNavigate("upload")}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
            >
              + Add Paper
            </button>
          </div>

          {papers.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <FileText className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-xs font-medium text-slate-400">Your library is currently empty.</p>
              <button
                onClick={() => onNavigate("upload")}
                className="bg-indigo-600/15 border border-indigo-500/20 hover:bg-indigo-600/25 text-indigo-400 text-xs px-4 py-2 rounded-lg font-semibold transition cursor-pointer"
              >
                Upload your first paper
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/5 overflow-y-auto max-h-[400px] pr-2 scrollbar-none">
              {papers.map((paper) => (
                <div key={paper.id} className="py-4 flex items-start justify-between gap-4 group" id={`paper-row-${paper.id}`}>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-slate-200 truncate group-hover:text-indigo-400 transition duration-150 cursor-default">
                      {paper.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="font-medium text-slate-300 truncate max-w-[200px]">
                        {paper.authors.slice(0, 2).join(", ")}{paper.authors.length > 2 ? " et al." : ""}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {paper.year}
                      </span>
                      <span className="bg-black/25 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-300 border border-white/5">
                        {formatFileSize(paper.fileSize)}
                      </span>
                      {paper.journal && (
                        <span className="text-indigo-400 font-medium truncate max-w-[150px]">
                          {paper.journal}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => onDeletePaper(paper.id)}
                    className="p-1 px-2 text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-lg transition"
                    title="Delete paper index"
                    id={`delete-btn-${paper.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Literature Review List & Quick Tips */}
        <div className="bg-[#15171c] border border-white/5 rounded-xl p-6 space-y-6 shadow-xl">
          <div>
            <h2 className="text-md font-serif italic text-white border-b border-white/5 pb-2">Completed Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 leading-relaxed">
                Compiled literature reviews will show up here. Multi-paper reviews synthesize technical mechanics across overlapping fields.
              </p>
            ) : (
              <div className="space-y-3 pt-3">
                {reviews.slice(0, 3).map((review) => (
                  <div
                    key={review.id}
                    onClick={() => onNavigate("review")}
                    className="p-3 bg-black/20 rounded-lg hover:bg-white/5 transition cursor-pointer border border-transparent hover:border-white/10"
                  >
                    <h4 className="text-xs font-semibold text-slate-200 line-clamp-1">{review.title}</h4>
                    <span className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase mt-1 block">
                      {review.paperIds.length} Papers Synths
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-md font-serif italic text-white border-b border-white/5 pb-2">Usage Quick Tips</h2>
            <ul className="text-xs text-slate-400 space-y-2.5 pt-3 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-indigo-400">•</span>
                <span>Upload individual 1-column or 2-column papers.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400">•</span>
                <span>Toggle direct <b>Q&amp;A Chat</b> to probe the document.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400">•</span>
                <span>Ask Gemini to summarize mathematical assumptions.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-400">•</span>
                <span>Select up to 4 papers to build a <b>Literature Review</b> recursively.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
