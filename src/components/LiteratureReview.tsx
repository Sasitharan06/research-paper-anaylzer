import React, { useState, useEffect } from "react";
import { BookOpen, Compass, CheckCircle2, ChevronRight, FileText, RefreshCw, AlertTriangle, Trash2, HelpCircle } from "lucide-react";
import { Paper, LiteratureReview as ReviewType } from "../types";

interface ReviewProps {
  papers: Paper[];
  reviews: ReviewType[];
  onReviewCreated: (review: ReviewType) => void;
  onReviewDeleted: (reviewId: string) => void;
}

export default function LiteratureReview({ papers, reviews, onReviewCreated, onReviewDeleted }: ReviewProps) {
  const [selectedPaperIds, setSelectedPaperIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [activeReviewId, setActiveReviewId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState<"overview" | "comparison" | "strengths" | "weaknesses" | "trends" | "scope">("overview");

  useEffect(() => {
    if (reviews.length > 0 && !activeReviewId) {
      setActiveReviewId(reviews[0].id);
    }
  }, [reviews]);

  const handleTogglePaper = (id: string) => {
    setSelectedPaperIds(prev =>
      prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
    );
  };

  const handleCompile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPaperIds.length === 0) {
      setError("Please select at least 1 index paper to compile.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/lit-review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("academic_token")}`
        },
        body: JSON.stringify({
          paperIds: selectedPaperIds,
          title: title.trim() || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Synthesis pipeline crashed.");
      }

      onReviewCreated(data);
      setActiveReviewId(data.id);
      setSelectedPaperIds([]);
      setTitle("");
      setActiveSection("overview");
    } catch (err: any) {
      setError(err.message || "Synthesis failure.");
    } finally {
      setLoading(false);
    }
  };

  const activeReview = reviews.find(r => r.id === activeReviewId);

  return (
    <div id="lit-review-view" className="space-y-6 font-sans text-[#e0e0e0] animate-fadeIn">
      <div className="border-b border-white/5 pb-4">
        <h1 className="text-2xl font-serif italic text-white leading-tight">Literature Review Synthesis</h1>
        <p className="text-xs text-slate-400 mt-1 font-sans">Select multiple papers to cross-evaluate methodologies, strengths, and broader paradigm directions.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left column: Compilation Configurator & History */}
        <div className="space-y-5 lg:col-span-1">
          {/* Configurator Form */}
          {papers.length > 0 && (
            <form onSubmit={handleCompile} className="bg-[#15171c] border border-white/5 rounded-2xl p-5 space-y-4 shadow-xl" id="compile-review-form">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">Create Review Synthesis</h3>
              
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">Synthesis Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Deep Language Modality Benchmarks"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/10 rounded-lg text-xs outline-none focus:border-indigo-500/50 text-white placeholder-slate-600 font-sans"
                  id="review-title-input"
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">Select Papers ({selectedPaperIds.length} chosen)</label>
                <div className="max-h-40 overflow-y-auto border border-white/10 rounded-lg p-2.5 bg-black/45 space-y-1.5 pr-2 scrollbar-none font-sans">
                  {papers.map((p) => {
                    const isChecked = selectedPaperIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => !loading && handleTogglePaper(p.id)}
                        className={`flex items-center gap-2.5 p-2 rounded-md text-[11px] cursor-pointer transition ${
                          isChecked ? "bg-indigo-600/15 text-indigo-400 font-bold border-indigo-500/25 border" : "text-slate-400 hover:bg-white/5"
                        }`}
                        id={`choose-paper-${p.id}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // handled by row click
                          className="rounded text-indigo-600 focus:ring-indigo-500 shadow-xs pointer-events-none bg-black/40 border-white/10"
                        />
                        <span className="truncate flex-1 select-none">{p.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="text-[11px] text-rose-300 bg-rose-950/20 p-2.5 rounded-lg font-medium border border-rose-900/30" id="compile-error">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || selectedPaperIds.length === 0}
                className="w-full bg-indigo-600/25 border border-indigo-500/35 hover:bg-indigo-600/35 text-indigo-400 py-2.5 rounded-lg text-xs font-semibold transition shadow-lg disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
                id="compile-submit-btn"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Compiling reviews...
                  </>
                ) : (
                  <>
                    <BookOpen className="w-3.5 h-3.5" />
                    Compile Selected Papers
                  </>
                )}
              </button>
            </form>
          )}

          {/* History of Saved reviews */}
          <div className="bg-[#15171c] border border-white/5 rounded-2xl p-5 space-y-3 shadow-xl">
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-2">Saved Syntheses ({reviews.length})</h3>
            
            {reviews.length === 0 ? (
              <p className="text-[11px] text-slate-400">Your historical literature compilations will appear here.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-none font-sans">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    onClick={() => setActiveReviewId(rev.id)}
                    className={`p-2.5 rounded-xl text-left cursor-pointer border transition flex items-center justify-between gap-3 ${
                      rev.id === activeReviewId
                        ? "bg-indigo-600/15 border-indigo-500/30 text-white font-semibold shadow-lg"
                        : "bg-black/20 border-white/5 text-slate-400 hover:bg-white/5"
                    }`}
                    id={`review-history-row-${rev.id}`}
                  >
                    <div className="truncate flex-1 min-w-0">
                      <h4 className="text-xs line-clamp-1 text-slate-200">{rev.title}</h4>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        {rev.paperIds.length} papers references
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onReviewDeleted(rev.id);
                      }}
                      className="text-rose-450 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/20 p-1.5 rounded transition"
                      title="Delete review"
                      id={`delete-review-btn-${rev.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 2 columns: Display selected Review Synthesis */}
        <div className="lg:col-span-2">
          {papers.length === 0 ? (
            <div className="text-center py-20 bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-xl">
              <FileText className="w-12 h-12 text-slate-650 mx-auto mb-3 animate-pulse" />
              <p className="text-sm font-serif italic text-white">Library Empty</p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed mt-1">Please upload multiple scientific papers before running literature synthesis evaluation.</p>
            </div>
          ) : loading ? (
            <div className="text-center py-24 bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-2xl space-y-4">
              <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-widest text-white">Synthesizing Literature Review...</p>
                <p className="text-xs text-indigo-400 animate-pulse font-medium animate-duration-1000">Analyzing design trade-offs, method alignments, strengths, and future trends...</p>
              </div>
            </div>
          ) : activeReview ? (
            <div className="bg-[#15171c] border border-white/5 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-full min-h-[500px]">
              {/* Header */}
              <div className="p-6 bg-[#0f1115] border-b border-white/10">
                <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded font-bold uppercase tracking-widest">
                  Academic Synthesis Report
                </span>
                <h2 className="text-lg font-serif italic text-white mt-3 leading-snug select-default">{activeReview.title}</h2>
                <div className="flex items-center gap-3 text-[10px] text-slate-450 mt-2 font-mono uppercase tracking-wider">
                  <span>Compiled: {new Date(activeReview.createdAt).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{activeReview.paperIds.length} scientific sources</span>
                </div>
              </div>

              {/* Grid: Sections navigation & Viewer */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 items-start">
                {/* Horizontal-on-mobile, vertical-on-desktop sub-tabs */}
                <div className="md:col-span-1 border-b md:border-b-0 md:border-r border-white/5 p-2.5 space-y-1 bg-black/10 h-full font-sans">
                  {[
                    { key: "overview", label: "Research Overview" },
                    { key: "comparison", label: "Method Comparisons" },
                    { key: "strengths", label: "Method Strengths" },
                    { key: "weaknesses", label: "Critical Gaps" },
                    { key: "trends", label: "Emergence Trends" },
                    { key: "scope", label: "Theoretical Scope" },
                  ].map((subTab) => {
                    const isSelected = activeSection === subTab.key;
                    return (
                      <button
                        key={subTab.key}
                        onClick={() => setActiveSection(subTab.key as any)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[11px] font-semibold text-left transition focus:outline-none cursor-pointer ${
                          isSelected
                            ? "bg-white/5 text-white border border-white/10"
                            : "text-slate-400 hover:text-white hover:bg-white/5"
                        }`}
                        id={`review-subtab-${subTab.key}`}
                      >
                        {subTab.label}
                        {isSelected && <ChevronRight className="w-3.5 h-3.5 text-indigo-400 md:block hidden" />}
                      </button>
                    );
                  })}
                </div>

                {/* Display active segment text */}
                <div className="md:col-span-3 p-6 select-text max-h-[500px] overflow-y-auto scrollbar-none" id="review-content-container">
                  {activeSection === "overview" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Field Theme & Rationale</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.overview}</div>
                    </div>
                  )}

                  {activeSection === "comparison" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Methodology Divergences</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.comparison}</div>
                    </div>
                  )}

                  {activeSection === "strengths" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Key Technical Achievements</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.strengths}</div>
                    </div>
                  )}

                  {activeSection === "weaknesses" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Persistent Gaps & Faults</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.weaknesses}</div>
                    </div>
                  )}

                  {activeSection === "trends" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Collective Trajectories</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.trends}</div>
                    </div>
                  )}

                  {activeSection === "scope" && (
                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">Future Directions</h3>
                      <div className="text-[13px] text-slate-300 leading-relaxed font-sans bg-black/20 p-4 rounded-xl border border-white/5 whitespace-pre-line shadow-inner">{activeReview.scope}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-20 bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-2xl flex flex-col items-center justify-center space-y-3 min-h-[500px]">
              <HelpCircle className="w-12 h-12 text-slate-600 animate-pulse" />
              <p className="text-sm font-serif italic text-white">Select or Compile a Synthesis</p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">Choose up to 4 indexed academic papers on the left configuration panel and click compile to synthesize.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
