import { useState, useEffect } from "react";
import { AlertCircle, FileText, Compass, AlertTriangle, Cpu, Lightbulb, RefreshCw } from "lucide-react";
import { Paper } from "../types";

interface GapProps {
  papers: Paper[];
}

interface GapReport {
  limitations: string[];
  missingExperiments: string[];
  futureOpportunities: string[];
  unsolvedProblems: string[];
}

export default function ResearchGapAnalysis({ papers }: GapProps) {
  const [selectedPaperId, setSelectedPaperId] = useState("");
  const [report, setReport] = useState<GapReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (papers.length > 0 && !selectedPaperId) {
      setSelectedPaperId(papers[0].id);
    }
  }, [papers]);

  useEffect(() => {
    if (selectedPaperId) {
      loadReport();
    } else {
      setReport(null);
    }
  }, [selectedPaperId]);

  const loadReport = async () => {
    setError("");
    setLoading(true);
    setReport(null);

    try {
      const res = await fetch(`/api/papers/${selectedPaperId}/research-gap`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("academic_token")}` }
      });

      const data = await res.json();
      if (!res.ok) {
         throw new Error(data.error || "Failed to conduct research gap analysis.");
      }

      setReport(data);
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const currentPaper = papers.find(p => p.id === selectedPaperId);

  return (
    <div id="gap-analysis-view" className="space-y-6 font-sans max-w-4xl mx-auto text-[#e0e0e0] animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif italic text-white leading-tight">Research Gap Detection</h1>
          <p className="text-xs text-slate-400 mt-1">Unearth unconducted experiments, parameters, and theoretical limitations within the manuscript.</p>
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
          <FileText className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
          <p className="text-sm font-serif italic text-white">No Manuscripts Indexed</p>
          <p className="text-xs text-slate-400">Please upload research papers to generate gap analyses.</p>
        </div>
      ) : loading ? (
        <div className="text-center py-24 bg-[#15171c] border border-white/5 rounded-2xl space-y-4 shadow-2xl">
          <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-white">Deconstructing Design Matrix...</p>
            <p className="text-xs text-indigo-400 animate-pulse font-medium">Unearthing model scaling thresholds and missing ablation studies...</p>
          </div>
        </div>
      ) : error ? (
        <div className="bg-rose-950/20 border border-rose-900/30 rounded-2xl p-6 text-center max-w-md mx-auto space-y-4 shadow-xl">
          <AlertCircle className="w-10 h-10 text-rose-450 mx-auto animate-pulse" strokeWidth={1.5} />
          <h3 className="text-sm font-serif italic text-white">Gap Analysis Interrupted</h3>
          <p className="text-xs text-slate-350 leading-relaxed">{error}</p>
          <button
            onClick={loadReport}
            className="bg-rose-600/20 border border-rose-500/30 hover:bg-rose-600/30 text-rose-300 text-xs px-4 py-2 rounded-lg font-semibold transition cursor-pointer"
          >
            Retry Analysis
          </button>
        </div>
      ) : report ? (
        <div className="space-y-6" id="gap-report-quadrants">
          {/* Header citation banner */}
          <div className="bg-[#0f1115] text-white rounded-2xl p-6 shadow-2xl border border-white/10 flex items-start gap-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-indigo-400 shrink-0 mt-0.5">
              <Compass className="w-6 h-6 animate-spin animate-duration-3000 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2.5 py-0.5 rounded border border-indigo-500/20 font-bold uppercase tracking-widest">
                PhD Gap Report
              </span>
              <h2 className="text-lg font-serif italic text-white mt-2 leading-tight truncate">{currentPaper?.title}</h2>
              <p className="text-xs text-slate-450 mt-1">Comprehensive weakness audits &amp; baseline opportunities map.</p>
            </div>
          </div>

          {/* Bento grid panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Quadrant 1: Limitations */}
            <div className="bg-[#15171c] border border-white/5 p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2 text-rose-450">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-rose-400 font-sans">Design Limitations</h3>
              </div>
              <ul className="space-y-3 select-text">
                {report.limitations.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
                    <span className="h-5 w-5 rounded bg-black/40 text-rose-400 border border-white/10 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 select-none">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-sans">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quadrant 2: Missing experiments */}
            <div className="bg-[#15171c] border border-white/5 p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2 text-indigo-450">
                <Cpu className="w-5 h-5 shrink-0" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#818cf8] font-sans">Missing Experiments &amp; Baselines</h3>
              </div>
              <ul className="space-y-3 select-text">
                {report.missingExperiments.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
                    <span className="h-5 w-5 rounded bg-black/40 text-[#818cf8] border border-white/10 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 select-none">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-sans">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quadrant 3: Future opportunities */}
            <div className="bg-[#15171c] border border-white/5 p-6 rounded-2xl space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2 text-emerald-450">
                <Lightbulb className="w-5 h-5 shrink-0" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-sans">Next-Step Opportunities</h3>
              </div>
              <ul className="space-y-3 select-text">
                {report.futureOpportunities.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
                    <span className="h-5 w-5 rounded bg-black/40 text-emerald-400 border border-white/10 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 select-none">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-sans">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quadrant 4: Unsolved problems */}
            <div className="bg-[#15171c] border border-white/5 p-6 rounded-2xl space-y-4 shadow-xl font-sans">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2 text-amber-500">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-400 font-sans">Open Domain Challenges</h3>
              </div>
              <ul className="space-y-3 select-text">
                {report.unsolvedProblems.map((item, i) => (
                  <li key={i} className="text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
                    <span className="h-5 w-5 rounded bg-black/40 text-amber-400 border border-white/10 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 select-none">
                      {i + 1}
                    </span>
                    <span className="flex-1 font-sans">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
