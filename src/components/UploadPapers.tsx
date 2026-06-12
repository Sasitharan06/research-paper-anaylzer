import React, { useState, useRef } from "react";
import { Upload, FileText, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { Paper } from "../types";

interface UploadPapersProps {
  papers: Paper[];
  onUploadSuccess: (paper: Paper) => void;
}

export default function UploadPapers({ papers, onUploadSuccess }: UploadPapersProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const [progressStage, setProgressStage] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("File validation failed. Please select a genuine high-quality PDF document.");
      return;
    }

    setError("");
    setLoading(true);
    setProgressStage("Reading PDF document layers...");

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onerror = () => {
      setError("Failed to read the local file on disk.");
      setLoading(false);
    };

    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(",")[1];
        
        setProgressStage("Defragmenting layout & cleaning running headers...");
        
        // Wait a small artificial delay to show progression states clearly
        await new Promise(r => setTimeout(r, 600));
        setProgressStage("Generating overlapping 800-character segments...");
        
        await new Promise(r => setTimeout(r, 500));
        setProgressStage("Requesting gemini-embedding-2 vectors...");

        const response = await fetch("/api/papers/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${localStorage.getItem("academic_token")}`
          },
          body: JSON.stringify({
            fileName: file.name,
            fileData: base64
          })
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to process research document.");
        }

        setProgressStage("Successfully indexed and saved paper!");
        await new Promise(r => setTimeout(r, 400));
        onUploadSuccess(data);
      } catch (err: any) {
        setError(err.message || "An error occurred parsing the PDF.");
      } finally {
        setLoading(false);
        setProgressStage("");
      }
    };
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerInputClick = () => {
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  return (
    <div id="upload-papers-view" className="space-y-8 font-sans max-w-4xl mx-auto text-[#e0e0e0] animate-fadeIn">
      <div>
        <h1 className="text-2xl font-serif italic text-white leading-tight">Upload Research Papers</h1>
        <p className="text-xs text-slate-400 mt-1">Inject scholarly PDFs directly to segment, map, and vector index them inside FAISS.</p>
      </div>

      {error && (
        <div id="upload-error" className="bg-rose-950/20 border border-rose-900/30 text-rose-300 rounded-xl p-4 flex gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold uppercase tracking-wider text-[10px] text-rose-300">Upload Error</p>
            <p className="mt-0.5 text-slate-300">{error}</p>
          </div>
        </div>
      )}

      {/* Drag & Drop Stage */}
      <div
        id="upload-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={!loading ? triggerInputClick : undefined}
        className={`border-2 border-dashed rounded-2xl p-12 text-center transition cursor-pointer flex flex-col items-center justify-center space-y-4 ${
          dragActive 
            ? "border-indigo-500 bg-indigo-500/10" 
            : "border-white/10 hover:bg-white/5 bg-[#15171c]"
        } ${loading ? "opacity-60 pointer-events-none" : ""}`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/pdf"
          className="hidden"
          id="pdf-file-picker"
        />

        {loading ? (
          <div className="space-y-4" id="upload-loading-progress">
            <RefreshCw className="w-10 h-10 text-indigo-400 animate-spin mx-auto animate-duration-1000" />
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-widest text-white">Uploading and Analyzing</p>
              <p className="text-xs text-indigo-400 font-medium tracking-wide animate-pulse">{progressStage}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="h-14 w-14 bg-indigo-600/15 text-indigo-400 rounded-2xl flex items-center justify-center border border-indigo-500/25 select-none">
              <Upload className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-200">
                Drag &amp; drop your scientific PDF here, or <span className="text-indigo-400 hover:text-indigo-300 hover:underline transition">browse files</span>
              </p>
              <p className="text-[11px] text-slate-500">Supports standard academic PDFs up to 50MB</p>
            </div>
          </>
        )}
      </div>

      {/* Already Uploaded List */}
      <div className="bg-[#15171c] border border-white/5 rounded-2xl p-6 shadow-xl" id="upload-papers-inventory">
        <h3 className="text-md font-serif italic text-white mb-4 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          Processed Documents ({papers.length})
        </h3>

        {papers.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center leading-relaxed">No scientific papers indexed yet. Upload papers above to begin.</p>
        ) : (
          <div className="space-y-3 max-h-[300px] overflow-y-auto scrollbar-none pr-1">
            {papers.map((paper) => (
              <div key={paper.id} className="p-3 bg-black/25 rounded-xl border border-white/5 flex items-center justify-between gap-4 hover:border-white/10 transition">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="p-2 bg-indigo-600/15 text-indigo-400 border border-indigo-500/25 rounded-lg shrink-0 mt-0.5 select-none">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-200 truncate select-default">{paper.title}</h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      {paper.authors.slice(0, 3).join(", ")}{paper.authors.length > 3 ? " et al." : ""} • {paper.year}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-300 font-mono bg-black/35 border border-white/5 px-2 py-0.5 rounded shadow-[0_1px_1px_rgba(0,0,0,0.1)] uppercase shrink-0">
                  {formatFileSize(paper.fileSize)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
