import React, { useState } from "react";
import { Search, Compass, Binary, Lightbulb, HelpCircle, RefreshCw, Sparkles, GraduationCap } from "lucide-react";
import { ConceptExplanation } from "../types";

export default function ConceptExplainer() {
  const [query, setQuery] = useState("");
  const [explanation, setExplanation] = useState<ConceptExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeSegment, setActiveSegment] = useState<"beginner" | "technical" | "example" | "interview">("beginner");

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setError("");
    setLoading(true);
    setExplanation(null);

    try {
      const res = await fetch("/api/concept/explain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("academic_token")}`
        },
        body: JSON.stringify({ concept: query })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Concept Tutor failed to resolve query.");
      }

      setExplanation(data);
      setActiveSegment("beginner");
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const loadPreset = (preset: string) => {
    setQuery(preset);
    // Submit implicitly by simulating or directly calling with preset
    setTimeout(() => {
      const btn = document.getElementById("explain-submit-btn");
      btn?.click();
    }, 50);
  };

  return (
    <div id="concept-explainer-view" className="space-y-6 font-sans max-w-4xl mx-auto text-[#e0e0e0] animate-fadeIn">
      <div>
        <h1 className="text-2xl font-serif italic text-white leading-tight">Adaptive Concept Tutor</h1>
        <p className="text-xs text-slate-400 mt-1">Demystify high-level scientific mechanics across 4 comprehensive, multi-modal cognitive layers.</p>
      </div>

      {/* Input query field */}
      <form onSubmit={handleExplain} className="bg-[#15171c] border border-white/5 p-4 rounded-xl flex gap-3 shadow-xl" id="concept-form">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type any concept (e.g. Transformer Self-Attention, Contrastive Loss, backpropagation...)"
            className="w-full pl-11 pr-4 py-2.5 bg-black/40 border border-white/10 rounded-lg text-xs outline-none focus:border-indigo-500/50 text-white transition placeholder-slate-600 focus:bg-[#0a0a0c]"
            id="concept-query-input"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          id="explain-submit-btn"
          disabled={loading || !query.trim()}
          className="bg-indigo-600/20 border border-indigo-500/30 hover:bg-indigo-600/30 text-indigo-400 px-5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-lg cursor-pointer shrink-0 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Tutor Thinking...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Teach Me
            </>
          )}
        </button>
      </form>

      {/* Quick Presets */}
      {!explanation && !loading && (
        <div className="space-y-3 pt-4">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Common Academic Presets</p>
          <div className="flex flex-wrap gap-2.5">
            {[
              "Transformer Self-Attention",
              "Latent Dirichlet Allocation (LDA)",
              "Stochastic Gradient Descent with Momentum",
              "Ablation Study design",
              "Cosine Similarity Vector indexing"
            ].map((preset) => (
              <button
                key={preset}
                onClick={() => loadPreset(preset)}
                className="bg-black/20 hover:bg-white/5 text-slate-400 hover:text-white border border-transparent hover:border-white/5 text-xs px-3 py-2 rounded-lg font-medium transition cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-950/20 border border-rose-900/30 text-rose-300 text-xs p-3.5 rounded-xl text-center" id="concept-error">
          {error}
        </div>
      )}

      {loading && (
        <div className="text-center py-20 bg-[#15171c] border border-white/5 rounded-2xl space-y-4 shadow-2xl">
          <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
          <p className="text-xs font-bold uppercase tracking-widest text-white animate-pulse">Consulting scientific corpora &amp; pedagogical baselines...</p>
        </div>
      )}

      {explanation && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start" id="explanation-container">
          {/* Vertical Menu Tabs */}
          <div className="bg-[#15171c] border border-white/5 p-2.5 rounded-xl lg:col-span-1 space-y-1 shadow-xl">
            {[
              { key: "beginner", label: "Analogous Beginner", icon: Compass },
              { key: "technical", label: "PhD Technical Specifications", icon: Binary },
              { key: "example", label: "Real-World Application", icon: Lightbulb },
              { key: "interview", label: "Viva/Interview Drill Board", icon: HelpCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeSegment === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveSegment(tab.key as any)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition focus:outline-none cursor-pointer ${
                    isSelected
                      ? "bg-white/5 border border-white/10 text-white"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                  id={`concept-tab-${tab.key}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active explanation panel */}
          <div className="bg-[#15171c] border border-white/5 p-7 rounded-2xl lg:col-span-3 space-y-5 shadow-2xl min-h-[300px]">
            <div className="border-b border-white/5 pb-3 flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-indigo-400 animate-bounce" />
              <div>
                <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{activeSegment} layer</h3>
                <h2 className="text-lg font-serif italic text-white mt-1 leading-tight">Learning topic: "{query}"</h2>
              </div>
            </div>

            <div className="text-xs leading-relaxed text-slate-300 select-text" id="explanation-content-panel">
              {activeSegment === "beginner" && (
                <div className="space-y-2.5">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Intuitive Explanation:</p>
                  <div className="whitespace-pre-line text-slate-300 bg-black/20 border border-white/5 p-4 rounded-xl leading-relaxed font-sans">{explanation.beginner}</div>
                </div>
              )}

              {activeSegment === "technical" && (
                <div className="space-y-2.5">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Engineering &amp; Formal Definitions:</p>
                  <div className="whitespace-pre-line text-slate-300 bg-black/20 border border-white/5 p-4 rounded-xl leading-relaxed font-sans">{explanation.technical}</div>
                </div>
              )}

              {activeSegment === "example" && (
                <div className="space-y-2.5">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Practical Application in Production:</p>
                  <div className="whitespace-pre-line text-slate-300 bg-black/20 border border-white/5 p-4 rounded-xl leading-relaxed font-sans">{explanation.realWorldExample}</div>
                </div>
              )}

              {activeSegment === "interview" && (
                <div className="space-y-4">
                  <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">PhD Screening Viva - Challenge Questions:</p>
                  <div className="space-y-3">
                    {explanation.interviewQuestions.map((q, idx) => (
                      <div key={idx} className="p-3.5 bg-black/25 border-l-2 border-amber-500/50 border-y border-r border-white/15 rounded-xl flex items-start gap-3 shadow-md">
                        <span className="h-6 w-6 rounded bg-black/45 text-amber-500 border border-white/10 font-mono text-xs font-bold flex items-center justify-center shrink-0 select-none">
                          {idx + 1}
                        </span>
                        <p className="text-xs font-semibold text-slate-300 leading-relaxed pt-0.5">{q}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
