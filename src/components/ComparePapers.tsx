import { useState } from "react";
import { GitCompare, FileText, Check, Columns, RefreshCw, AlertCircle, Info } from "lucide-react";
import { Paper, ComparisonMatrixRow } from "../types";

interface CompareProps {
  papers: Paper[];
}

export default function ComparePapers({ papers }: CompareProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<ComparisonMatrixRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleToggleSelect = (id: string) => {
    setError("");
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(pid => pid !== id);
      }
      if (prev.length >= 4) {
        setError("You can compare a maximum of 4 research papers concurrently.");
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) {
      setError("Please select at least 2 scientific manuscripts to initiate benchmarking comparisons.");
      return;
    }

    setError("");
    setLoading(true);
    setMatrix([]);

    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("academic_token")}`
        },
        body: JSON.stringify({ paperIds: selectedIds })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to compile the side-by-side comparison matrix.");
      }

      setMatrix(data.matrix || []);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during matrix generation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="compare-papers-view" className="space-y-6 font-sans text-[#e0e0e0] animate-fadeIn">
      <div>
        <h1 className="text-2xl font-serif italic text-white leading-tight">Side-by-Side Model Benchmarking</h1>
        <p className="text-xs text-slate-400 mt-1">Cross-evaluate performance metrics, custom datasets, architectures, and mechanical constraints.</p>
      </div>

      {papers.length === 0 ? (
        <div className="text-center py-16 bg-[#15171c] border border-white/5 rounded-2xl max-w-md mx-auto space-y-4 shadow-xl">
          <FileText className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
          <p className="text-sm font-serif italic text-white">Library Empty</p>
          <p className="text-xs text-slate-400">Please upload research papers to initiate benchmarking comparisons.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Config Panel: Paper Choice selection */}
          <div className="bg-[#15171c] border border-white/5 p-5 rounded-2xl space-y-4 lg:col-span-1 shadow-xl">
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 border-b border-white/5 pb-2">
              <Columns className="w-4 h-4 text-indigo-400 font-bold" />
              Select Manuscripts
            </h3>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              Select 2 to 4 papers to build a structured academic benchmarking sheet.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 scrollbar-none">
              {papers.map((p) => {
                const isSelected = selectedIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => handleToggleSelect(p.id)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition flex items-start gap-2.5 ${
                      isSelected
                        ? "bg-indigo-600/15 border-indigo-500/30 text-white font-semibold"
                        : "bg-black/20 border-white/5 text-slate-400 hover:bg-white/5"
                    }`}
                    id={`compare-select-${p.id}`}
                  >
                    <div className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                      isSelected ? "bg-indigo-600 text-white border-indigo-500/50" : "bg-black/45 border-white/10"
                    }`}>
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                    <div className="truncate flex-1 min-w-0">
                      <h4 className="text-xs line-clamp-2 leading-relaxed text-slate-200">{p.title}</h4>
                      <span className="text-[10px] text-slate-500 block mt-1">{p.authors[0]} et al. ({p.year})</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="text-[11px] text-rose-300 bg-rose-950/20 p-2.5 rounded-lg font-medium border border-rose-900/30" id="compare-panel-error">
                {error}
              </div>
            )}

            <button
              onClick={handleCompare}
              disabled={loading || selectedIds.length < 2}
              className="w-full bg-indigo-600/20 border border-indigo-500/30 hover:bg-indigo-600/30 text-indigo-400 py-2.5 rounded-lg text-xs font-semibold transition shadow-lg disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
              id="compare-trigger-btn"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Generating comparison...
                </>
              ) : (
                <>
                  <GitCompare className="w-3.5 h-3.5" />
                  Matrix Comparison
                </>
              )}
            </button>
          </div>

          {/* Right Panel: Side-by-Side comparison spreadsheet */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="text-center py-32 bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-2xl space-y-4">
                <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-widest text-white">Compiling Empirical Grid...</p>
                  <p className="text-xs text-indigo-400 animate-pulse font-medium">Extracting mathematical formulations, benchmarks, and data targets...</p>
                </div>
              </div>
            ) : matrix.length > 0 ? (
              <div className="bg-[#15171c] border border-white/5 rounded-2xl overflow-hidden shadow-2xl overflow-x-auto scrollbar-none" id="comparison-table-wrapper">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-[#0f1115] text-[#e0e0e0] text-[10px] font-bold tracking-widest uppercase border-b border-white/10">
                      <th className="p-4 w-1/4 select-none">Research Paper</th>
                      <th className="p-4 border-l border-white/5 select-none">Proposed model / Core Theory</th>
                      <th className="p-4 border-l border-white/5 select-none font-sans">Dataset / Size</th>
                      <th className="p-4 border-l border-white/5 select-none font-sans">Claimed Accuracy</th>
                      <th className="p-4 border-l border-white/5 select-none">Technical Advantages</th>
                      <th className="p-4 border-l border-white/5 select-none">Structural Disadvantages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-300 font-medium select-text font-sans">
                    {matrix.map((row, index) => (
                      <tr key={index} className="hover:bg-white/5 transition" id={`compare-row-${index}`}>
                        <td className="p-4 font-serif italic text-sm font-bold text-white bg-black/10 select-default min-w-[150px]">{row.paperTitle}</td>
                        <td className="p-4 leading-relaxed border-l border-white/5">{row.model}</td>
                        <td className="p-4 border-l border-white/5">{row.dataset}</td>
                        <td className="p-4 whitespace-nowrap border-l border-white/5">
                          <span className="bg-[#10b981]/15 text-[#10b981] font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded border border-[#10b981]/25 select-all">
                            {row.accuracy || "N/A"}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400 leading-relaxed border-l border-white/5">{row.advantages}</td>
                        <td className="p-4 text-slate-400 leading-relaxed border-l border-white/5">{row.disadvantages}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-20 bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-2xl flex flex-col items-center justify-center space-y-3 min-h-[400px]">
                <GitCompare className="w-12 h-12 text-slate-600 animate-pulse" />
                <p className="text-sm font-serif italic text-white">Initiate Matrix Benchmark</p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Select 2 or more indexed academic papers in the configuration panel on the left and click compare to benchmark.
                </p>
                <div className="bg-[#1a1c24] border-l-2 border-indigo-500/50 border-y border-r border-white/5 rounded-xl p-3.5 max-w-sm flex gap-2.5 w-full text-left mt-2.5 shadow-md">
                  <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-slate-450 leading-relaxed">
                    Matrix benchmark runs separate high-speed extraction routines inside Gemini to map the respective performance configurations in visual table components.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
