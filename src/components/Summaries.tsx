import { useState, useEffect } from "react";
import { Sparkles, FileText, Bookmark, BarChart3, Binary, Compass, RefreshCw, AlertCircle } from "lucide-react";
import { Paper, Summary } from "../types";

interface SummariesProps {
  papers: Paper[];
}

type SummarySection = "executive" | "abstract" | "methodology" | "results" | "conclusion";

export default function Summaries({ papers }: SummariesProps) {
  const [selectedPaperId, setSelectedPaperId] = useState<string>("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<SummarySection>("executive");
  const [error, setError] = useState("");

  useEffect(() => {
    if (papers.length > 0 && !selectedPaperId) {
      setSelectedPaperId(papers[0].id);
    }
  }, [papers]);

  useEffect(() => {
    if (selectedPaperId) {
      loadSummary();
    } else {
      setSummary(null);
    }
  }, [selectedPaperId]);

  const loadSummary = async () => {
    setError("");
    setLoading(true);
    setSummary(null);

    try {
      const res = await fetch(`/api/papers/${selectedPaperId}/summary`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("academic_token")}` }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Summarization engine failed.");
      }

      setSummary(data);
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const currentPaper = papers.find(p => p.id === selectedPaperId);

  return (
    <div id="summaries-view" className="space-y-6 font-sans text-[#e0e0e0] animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif italic text-white leading-tight">Research Paper Summaries</h1>
          <p className="text-xs text-slate-400 mt-1">Deconstruct long manuscripts recursively into key functional structures instantly.</p>
        </div>

        {papers.length > 0 && (
          <select
            value={selectedPaperId}
            onChange={(e) => setSelectedPaperId(e.target.value)}
            className="bg-[#15171c] border border-white/10 rounded-xl text-xs font-semibold px-4 py-2.5 focus:outline-none focus:border-indigo-500/50 cursor-pointer text-slate-300 max-w-sm"
          >
            {papers.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#15171c] text-[#e0e0e0]">
                📄 {p.title.slice(0, 48)}...
              </option>
            ))}
          </select>
        )}
      </div>

      {papers.length === 0 ? (
        <div className="text-center py-16 bg-[#15171c] border border-white/5 rounded-2xl max-w-md mx-auto space-y-4 shadow-xl">
          <FileText className="w-12 h-12 text-slate-600 mx-auto" />
          <p className="text-sm font-serif italic text-white">Your research store is empty</p>
          <p className="text-xs text-slate-400">Please upload research papers to access structural summaries.</p>
        </div>
      ) : loading ? (
        <div className="text-center py-24 bg-[#15171c] border border-white/5 rounded-2xl space-y-4 shadow-2xl">
          <RefreshCw className="w-10 h-10 text-indigo-450 animate-spin mx-auto" />
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-white">Deconstructing Manuscripts...</p>
            <p className="text-xs text-indigo-400 animate-pulse font-medium">Formulating Executive, Technical Methodology &amp; Benchmarks summaries...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-rose-950/20 border border-rose-905/30 rounded-2xl p-6 text-center max-w-md mx-auto space-y-4 shadow-xl">
          <AlertCircle className="w-10 h-10 text-rose-450 mx-auto animate-pulse" />
          <h3 className="text-sm font-serif italic text-white">Summarization Failure</h3>
          <p className="text-xs text-slate-400 leading-relaxed">{error}</p>
          <button
            onClick={loadSummary}
            className="bg-rose-600/20 border border-rose-500/30 hover:bg-rose-600/30 text-rose-300 text-xs px-4 py-2 rounded-lg font-semibold transition cursor-pointer"
          >
            Retry Summarization
          </button>
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Vertical Navigation Tabs */}
          <div className="bg-[#15171c] border border-white/5 p-2.5 rounded-2xl lg:col-span-1 space-y-1 shadow-xl">
            {[
              { key: "executive", label: "Executive summary", icon: Sparkles },
              { key: "abstract", label: "Abstract background", icon: Bookmark },
              { key: "methodology", label: "Technical methodology", icon: Binary },
              { key: "results", label: "Experimental results", icon: BarChart3 },
              { key: "conclusion", label: "Conclusions & Future Scope", icon: Compass },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as SummarySection)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition focus:outline-none cursor-pointer ${
                    isSelected
                      ? "bg-white/5 border border-white/10 text-white"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }`}
                  id={`summary-tab-${tab.key}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Summary Panel Component (Streamlit Card aesthetic) */}
          <div className="bg-[#15171c] border border-white/5 p-8 rounded-2xl lg:col-span-3 space-y-5 shadow-2xl min-h-[300px]" id="summary-section-container">
            <div className="border-b border-white/5 pb-4">
              <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                Section: {activeTab}
              </span>
              <h2 className="text-lg font-serif italic text-white mt-3.5 leading-tight truncate">
                {currentPaper?.title}
              </h2>
              <p className="text-xs text-slate-400 mt-1 truncate">
                {currentPaper?.authors?.join(", ")} ({currentPaper?.year})
              </p>
            </div>

            <div className="text-[13px] text-slate-300 leading-relaxed whitespace-pre-wrap font-sans select-text">
              {summary[activeTab]}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
