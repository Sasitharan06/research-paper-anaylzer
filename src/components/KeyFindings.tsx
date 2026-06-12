import { useState, useEffect } from "react";
import { Award, FileText, RefreshCw, AlertTriangle, Lightbulb } from "lucide-react";
import { Paper } from "../types";

interface KeyFindingsProps {
  papers: Paper[];
}

export default function KeyFindings({ papers }: KeyFindingsProps) {
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [findings, setFindings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (papers.length > 0 && !selectedPaperId) {
      setSelectedPaperId(papers[0].id);
    }
  }, [papers]);

  useEffect(() => {
    if (selectedPaperId) {
      loadFindings();
    } else {
      setFindings([]);
    }
  }, [selectedPaperId]);

  const loadFindings = async () => {
    setError("");
    setLoading(true);
    setFindings([]);

    try {
      const res = await fetch(`/api/papers/${selectedPaperId}/findings`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("academic_token")}` }
      });

      const data = await res.json();
      if (!res.ok) {
         throw new Error(data.error || "Failed to extract key findings from paper.");
      }

      setFindings(data.findings || []);
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const currentPaper = papers.find(p => p.id === selectedPaperId);

  return (
    <div id="findings-view" className="space-y-6 font-sans max-w-4xl mx-auto text-[#e0e0e0] animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif italic text-white leading-tight">Top 10 Empirical Findings</h1>
          <p className="text-xs text-slate-400 mt-1">Isolate critical empirical parameters, baseline comparisons, and core technological findings.</p>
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
          <p className="text-sm font-serif italic text-white">Empty Library</p>
          <p className="text-xs text-slate-400">Please upload research papers to extract and isolate key findings.</p>
        </div>
      ) : loading ? (
        <div className="text-center py-24 bg-[#15171c] border border-white/5 rounded-2xl space-y-4 shadow-2xl">
          <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-white">Extracting Deep Claims...</p>
            <p className="text-xs text-indigo-300 animate-pulse font-medium">Isolating quantitative metrics and baseline breakthroughs from paper body...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-rose-950/20 border border-rose-900/30 rounded-2xl p-6 text-center max-w-md mx-auto space-y-4 shadow-xl">
          <AlertTriangle className="w-10 h-10 text-rose-450 mx-auto animate-pulse" strokeWidth={1.5} />
          <h3 className="text-sm font-serif italic text-white">Extraction Error</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{error}</p>
          <button
            onClick={loadFindings}
            className="bg-rose-600/20 border border-rose-500/30 hover:bg-rose-600/30 text-rose-300 text-xs px-4 py-2 rounded-lg font-semibold transition cursor-pointer"
          >
            Retry Extraction
          </button>
        </div>
      ) : findings.length > 0 ? (
        <div className="space-y-5" id="findings-list-container">
          <div className="bg-[#1a1c24] border-l-2 border-indigo-500/50 rounded-2xl p-6 border-y border-r border-white/5 flex items-start gap-4 shadow-xl animate-fadeIn">
            <div className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-indigo-400 shadow-sm shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expert Insights compiled</h3>
              <p className="text-xs text-slate-300 leading-relaxed mt-1">
                Found {findings.length} peer-review quality scientific points extracted directly from our analyzed text for <b className="text-white">"{currentPaper?.title}"</b>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {findings.map((finding, idx) => (
              <div
                key={idx}
                className="bg-[#15171c] border border-white/5 rounded-xl p-5 hover:border-white/15 hover:bg-[#1a1c24]/40 transition duration-150 flex items-start gap-4 h-full shadow-lg"
                id={`finding-cell-${idx}`}
              >
                <div className="h-8 w-8 rounded-lg bg-black/40 text-indigo-400 border border-white/10 flex items-center justify-center font-mono text-xs font-bold shrink-0 select-none">
                  {(idx + 1).toString().padStart(2, "0")}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed pt-0.5 select-text font-sans">
                  {finding}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
