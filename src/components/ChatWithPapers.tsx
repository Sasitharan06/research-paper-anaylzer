import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, RefreshCw, Trash2, Library, GraduationCap, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { Paper, ChatMessage } from "../types";

interface ChatProps {
  papers: Paper[];
}

interface SourceChunk {
  text: string;
  pageNumber: number;
  section: string;
  paperTitle: string;
}

interface ThreadMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: SourceChunk[];
}

export default function ChatWithPapers({ papers }: ChatProps) {
  const [selectedPaperId, setSelectedPaperId] = useState<string>("all");
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load chat history on paper scope change
  useEffect(() => {
    loadHistory();
  }, [selectedPaperId]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const loadHistory = async () => {
    try {
      const res = await fetch(`/api/chat/${selectedPaperId}/history`, {
        headers: { "Authorization": `Bearer ${localStorage.getItem("academic_token")}` }
      });
      if (res.ok) {
        const history = await res.json();
        setMessages(history.map((m: ChatMessage) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp
        })));
      }
    } catch (e) {
      console.error("Failed to fetch history:", e);
    }
  };

  const clearHistory = async () => {
    try {
      const res = await fetch(`/api/chat/${selectedPaperId}/clear`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${localStorage.getItem("academic_token")}` }
      });
      if (res.ok) {
        setMessages([]);
      }
    } catch (e) {
      console.error("Failed to clear chat history:", e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text) return;

    if (!textToSend) setInput("");

    // Add user message immediately
    const userMsg: ThreadMessage = {
      id: "user_" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch(`/api/chat/${selectedPaperId}/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("academic_token")}`
        },
        body: JSON.stringify({ message: text })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "RAG engine failed to answer.");
      }

      const aiMsg: ThreadMessage = {
        id: "ai_" + Date.now(),
        role: "assistant",
        content: data.answer,
        timestamp: new Date().toISOString(),
        sources: data.sourceChunks
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      const errorMsg: ThreadMessage = {
        id: "err_" + Date.now(),
        role: "assistant",
        content: `Error running RAG pipeline: ${err.message || "Endpoint error."}`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const presetQueries = [
    "Summarize the primary research targets & findings.",
    "What core methodology or engineering models are proposed?",
    "Does this paper note any dataset constraints or limitations?",
    "Find concrete mathematical assumptions or derivations."
  ];

  const toggleSources = (msgId: string) => {
    setOpenSources(prev => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  return (
    <div id="chat-papers-view" className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 lg:gap-6 font-sans text-[#e0e0e0] animate-fadeIn w-full max-w-full overflow-hidden">
      {/* Sidebar navigation for scope & presets */}
      <div className="lg:w-80 shrink-0 flex flex-col gap-4 lg:gap-5 h-fit lg:h-full">
        {/* Scope Selector */}
        <div className="bg-[#15171c] border border-white/5 rounded-xl p-4 space-y-3.5 shadow-xl shrink-0">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Search Scope</label>
          <div className="relative">
            <Library className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <select
              value={selectedPaperId}
              onChange={(e) => setSelectedPaperId(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs outline-none focus:border-indigo-500/50 cursor-pointer text-slate-300 font-semibold"
              id="chat-scope-selector"
            >
              <option value="all">🔍 Search ALL Papers</option>
              {papers.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#15171c] text-[#e0e0e0]">
                  📄 {p.title.slice(0, 32)}...
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {selectedPaperId === "all"
              ? "Q&A will query cosine-similarity matches across all processed research papers."
              : "QA will isolate vector search and ground queries perfectly within this specific paper."}
          </p>
        </div>

        {/* Preset Queries Shortcuts */}
        <div className="bg-[#15171c] border border-white/5 rounded-xl p-4 space-y-3 flex-none lg:flex-1 lg:overflow-y-auto max-h-[160px] lg:max-h-none shadow-xl scrollbar-none hidden md:block">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-indigo-400 font-bold" />
            Scholarly Prompts
          </label>
          <div className="space-y-2">
            {presetQueries.map((query, i) => (
              <button
                key={i}
                onClick={() => !loading && handleSend(query)}
                disabled={loading || papers.length === 0}
                className="w-full text-left p-2.5 text-xs text-slate-300 hover:text-white bg-black/20 hover:bg-white/5 border border-transparent hover:border-white/5 rounded-lg transition duration-150 leading-relaxed disabled:opacity-30 disabled:pointer-events-none"
              >
                {query}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Terminal Frame */}
      <div className="flex-1 min-h-0 bg-[#15171c] border border-white/5 rounded-2xl flex flex-col h-full overflow-hidden shadow-2xl">
        {/* Terminal Header bar */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0f1115]/50 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-serif italic text-white leading-tight">Research Q&amp;A Chatroom</h3>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide">Underpinned by gemini-3.5-flash with clean references</p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearHistory}
              className="text-xs text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-transparent hover:border-rose-500/20 px-2.5 py-1.5 rounded-lg transition flex items-center gap-1.5 font-semibold focus:outline-none cursor-pointer"
              id="clear-chat-btn"
            >
              <Trash2 className="w-4 h-4" />
              Clear Thread
            </button>
          )}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 scrollbar-none" id="chat-messages-container">
          {papers.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <Library className="w-12 h-12 text-slate-600 animate-pulse" />
              <div className="space-y-1">
                <p className="text-sm font-serif italic text-white">Your research store is empty</p>
                <p className="text-xs text-slate-400 max-w-sm leading-relaxed">Please upload PDF documents first using the "Upload Papers" tab so we can run clean segment vectors.</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <MessageSquare className="w-12 h-12 text-indigo-500/20" />
              <div className="space-y-1">
                <p className="text-sm font-serif italic text-white">Enter Your Inquiry</p>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">Ask direct questions. Our RAG engine extracts matching snippets and locks citations accurately.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#0f1115]/80 text-white rounded-br-none border border-white/10"
                        : "bg-[#0f1115] text-[#e0e0e0] rounded-bl-none border border-white/5"
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>

                  {/* Sources Popover section */}
                  {msg.role === "assistant" && msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 text-xs w-full max-w-[85%]" id={`sources-${msg.id}`}>
                      <button
                        onClick={() => toggleSources(msg.id)}
                        className="text-indigo-400 font-semibold flex items-center gap-1.5 py-1 px-2 hover:bg-white/5 rounded transition text-[10px] focus:outline-none cursor-pointer"
                      >
                        {openSources[msg.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {openSources[msg.id] ? "Hide Citation Sources" : `Cites ${msg.sources.length} matching segments`}
                      </button>

                      {openSources[msg.id] && (
                        <div className="mt-2 p-3.5 bg-black/25 border-l-2 border-indigo-500/30 rounded-xl space-y-3 text-[11px] text-slate-400 animate-fadeIn">
                          {msg.sources.map((src, idx) => (
                            <div key={idx} className="space-y-1.5 border-b border-white/5 pb-2.5 last:border-b-0 last:pb-0">
                              <p className="font-bold flex items-center gap-1.5 text-indigo-300">
                                <FileText className="w-3.5 h-3.5 shrink-0" />
                                [Source {idx + 1}] {src.paperTitle} • Page {src.pageNumber} • {src.section}
                              </p>
                              <p className="italic text-slate-300 leading-relaxed pl-5 bg-black/20 p-2.5 rounded-lg border border-white/5">
                                "{src.text}"
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-[11px] font-semibold text-indigo-400 pl-1 py-2 animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  RAG retrieving corresponding sectors and reasoning answers...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Tray */}
        {papers.length > 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-white/10 bg-[#0f1115]/50 flex gap-3"
            id="chat-input-form"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              placeholder="Ask structured queries regarding algorithms, datasets, or theoretical claims..."
              className="flex-1 bg-black/45 border border-white/10 rounded-xl text-xs px-4 py-3 outline-none focus:border-indigo-500/50 text-white disabled:opacity-40 transition"
              id="chat-text-input"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-indigo-600/20 border border-indigo-500/30 hover:bg-indigo-600/30 text-indigo-400 p-3 rounded-xl transition disabled:opacity-35 shrink-0 cursor-pointer"
              id="send-query-btn"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
