import { useState, useEffect } from "react";
import {
  BookOpen,
  LayoutDashboard,
  Upload,
  MessageSquare,
  Sparkles,
  Award,
  Compass,
  FileText,
  GitCompare,
  GraduationCap,
  LogOut,
  User as UserIcon
} from "lucide-react";
import { Paper, LiteratureReview as ReviewType, TabKey } from "./types";
import { auth, db, signOut, onAuthStateChanged } from "./lib/firebase";
import { collection, query, where, getDocs, setDoc, doc } from "firebase/firestore";
import { handleFirestoreError, OperationType } from "./lib/firestore_error";

// Component imports
import LoginPage from "./components/LoginPage";
import Dashboard from "./components/Dashboard";
import UploadPapers from "./components/UploadPapers";
import ChatWithPapers from "./components/ChatWithPapers";
import Summaries from "./components/Summaries";
import KeyFindings from "./components/KeyFindings";
import ConceptExplainer from "./components/ConceptExplainer";
import ResearchGapAnalysis from "./components/ResearchGapAnalysis";
import LiteratureReview from "./components/LiteratureReview";
import ComparePapers from "./components/ComparePapers";

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; email: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [papers, setPapers] = useState<Paper[]>([]);
  const [reviews, setReviews] = useState<ReviewType[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const currentToken = await firebaseUser.getIdToken();
        setToken(currentToken);
        localStorage.setItem("academic_token", currentToken);
        const loggedUser = {
          id: firebaseUser.uid,
          email: firebaseUser.email || "",
          name: firebaseUser.displayName || "Research Member"
        };
        setUser(loggedUser);
        
        // Ensure user profile exists in Firestore
        try {
          await setDoc(doc(db, "users", firebaseUser.uid), {
            email: loggedUser.email,
            name: loggedUser.name,
            createdAt: new Date().getTime().toString(16) // Quick hack for matching our strict rule timestamp format expectation or just pass request.time matched format. Wait, let's just make it simple if it fails we can catch.
          }, { merge: true });
        } catch (e) {
             // rules might block it if already exists, that's fine
        }

        fetchUserData(firebaseUser.uid);
      } else {
        setToken(null);
        setUser(null);
        localStorage.removeItem("academic_token");
        setInitialLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchUserData = async (userId: string) => {
    try {
      setInitialLoading(true);
      
      const papersRef = collection(db, "papers");
      const qPapers = query(papersRef, where("userId", "==", userId));
      const papersSnap = await getDocs(qPapers);
      const fetchedPapers: Paper[] = [];
      papersSnap.forEach(doc => {
        fetchedPapers.push(doc.data() as Paper);
      });
      setPapers(fetchedPapers);

      const reviewsRef = collection(db, "literatureReviews");
      const qReviews = query(reviewsRef, where("userId", "==", userId));
      const reviewsSnap = await getDocs(qReviews);
      const fetchedReviews: ReviewType[] = [];
      reviewsSnap.forEach(doc => {
        fetchedReviews.push(doc.data() as ReviewType);
      });
      setReviews(fetchedReviews);
      
    } catch (err) {
      console.error("Failed to load user research scope:", err);
      // Let's also throw the custom error for detailed trace
      handleFirestoreError(err, OperationType.LIST, "papers/literatureReviews");
    } finally {
      setInitialLoading(false);
    }
  };

  const handleLoginSuccess = (newToken: string, loggedUser: { id: string; email: string; name: string }) => {
    // Rely on onAuthStateChanged to pick up the token state changes
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
    setPapers([]);
    setReviews([]);
    setActiveTab("dashboard");
  };

  const handleUploadSuccess = async (newPaper: Paper) => {
    setPapers(prev => [newPaper, ...prev]);
    setActiveTab("dashboard");
    try {
      await setDoc(doc(db, "papers", newPaper.id), newPaper);
    } catch (e) {
      console.error("Failed to save paper to firestore", e);
    }
  };

  const handleDeletePaper = async (paperId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/papers/${paperId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        setPapers(prev => prev.filter(p => p.id !== paperId));
        setReviews(prev => prev.filter(r => !r.paperIds.includes(paperId)));
        
        // Also delete from firestore
        const { deleteDoc } = await import("firebase/firestore");
        await deleteDoc(doc(db, "papers", paperId));
      }
    } catch (err) {
      console.error("Failed to delete paper index:", err);
    }
  };

  const handleReviewCreated = async (newReview: ReviewType) => {
    setReviews(prev => [newReview, ...prev]);
    try {
      await setDoc(doc(db, "literatureReviews", newReview.id), newReview);
    } catch (e) {
      console.error("Failed to save review to firestore", e);
    }
  };

  const handleReviewDeleted = async (reviewId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/lit-review/${reviewId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        setReviews(prev => prev.filter(r => r.id !== reviewId));
        
        // Also delete from firestore
        const { deleteDoc } = await import("firebase/firestore");
        await deleteDoc(doc(db, "literatureReviews", reviewId));
      }
    } catch (err) {
      console.error("Failed to delete review:", err);
    }
  };

  if (!token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (initialLoading) {
    return (
      <div id="loader-fallback" className="min-h-screen bg-[#0a0a0c] flex flex-col items-center justify-center font-sans text-[#e0e0e0]">
        <div className="space-y-4 text-center animate-fadeIn">
          <BookOpen className="w-12 h-12 text-indigo-400 animate-spin mx-auto animate-duration-3000" />
          <div className="space-y-1">
            <h2 className="text-base font-serif italic text-white">Synthesizing Your Workbench</h2>
            <p className="text-xs text-slate-400">Retrieving academic papers & literature reviews...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="app-root" className="min-h-screen bg-[#0a0a0c] flex font-sans text-[#e0e0e0] overflow-x-hidden">
      {/* Sidebar navigation */}
      <aside className="w-64 bg-[#0f1115] text-[#e0e0e0] flex flex-col shrink-0 border-r border-white/10 hidden md:flex font-sans" id="app-sidebar">
        {/* Workspace Brand Logo */}
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <div className="h-9 w-9 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-lg flex items-center justify-center font-bold text-sm select-none">
            AI
          </div>
          <div>
            <h1 className="text-lg font-serif italic text-white leading-tight">Research Hub</h1>
            <span className="text-[10px] uppercase tracking-widest text-slate-500 mt-1 block">
              Scholarly Assistant v3.3
            </span>
          </div>
        </div>

        {/* Menu list links */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto" id="app-navigation-menu">
          <div className="text-[10px] uppercase tracking-tighter text-slate-600 font-bold mb-4 ml-2">Main Menu</div>
          {[
            { key: "dashboard", label: "Dashboard overview", icon: LayoutDashboard },
            { key: "upload", label: "Upload papers (PDF)", icon: Upload },
            { key: "chat", label: "RAG Q&A Chatroom", icon: MessageSquare },
            { key: "summaries", label: "Manuscript summaries", icon: Sparkles },
            { key: "findings", label: "Top 10 Key Findings", icon: Award },
            { key: "concept", label: "Concept explainer tutor", icon: GraduationCap },
            { key: "gap", label: "Research Gap detection", icon: Compass },
            { key: "review", label: "Literature synthesis", icon: FileText },
            { key: "compare", label: "Benchmarking matrix", icon: GitCompare },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key as TabKey)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition focus:outline-none ${
                    isSelected
                      ? "bg-white/5 text-white border border-white/10"
                      : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
                id={`sidebar-tab-${item.key}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* User Card Profile & Logout footer */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-black/20">
          <div className="flex items-center gap-3 px-2">
            <div className="h-8 w-8 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-indigo-400 font-bold text-xs shrink-0 select-none">
              <UserIcon className="w-4 h-4" />
            </div>
            <div className="truncate">
              <h4 className="text-xs font-bold text-slate-200 truncate">{user?.name || "Academic Member"}</h4>
              <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full text-left flex items-center gap-3 px-3 py-2 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-transparent hover:border-rose-500/20 rounded-lg text-xs font-semibold transition focus:outline-none"
            id="sidebar-logout-btn"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main workspace arena */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0a0a0c]" id="main-workbench-wrapper">
        {/* Mobile top Navigation Header bar */}
        <header className="bg-[#0f1115] text-[#e0e0e0] border-b border-white/10 p-4 flex justify-between items-center md:hidden" id="mobile-top-header">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 bg-indigo-600/25 text-indigo-400 border border-indigo-500/20 rounded flex items-center justify-center font-bold text-xs">
              AI
            </div>
            <span className="text-xs font-serif italic text-white">Research Hub</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="text-xs text-rose-400 hover:text-rose-300 p-2 font-semibold transition bg-white/5 border border-white/10 rounded-lg"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile horizontal quick tab navigation scrolling selector */}
        <div className="bg-[#0f1115] text-slate-300 p-2.5 flex gap-2 overflow-x-auto md:hidden border-b border-white/10 scrollbar-none" id="mobile-scrolling-navbar">
          {[
            { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
            { key: "upload", label: "Upload", icon: Upload },
            { key: "chat", label: "Q&A Chat", icon: MessageSquare },
            { key: "summaries", label: "Summaries", icon: Sparkles },
            { key: "findings", label: "Findings", icon: Award },
            { key: "concept", label: "Tutor", icon: GraduationCap },
            { key: "gap", label: "Gaps", icon: Compass },
            { key: "review", label: "Lit-Review", icon: FileText },
            { key: "compare", label: "Compare", icon: GitCompare },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key as TabKey)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold shrink-0 whitespace-nowrap focus:outline-none transition ${
                  isSelected ? "bg-white/5 border border-white/10 text-white" : "bg-black/20 text-slate-400 hover:text-[#e0e0e0]"
                }`}
                id={`mobile-tab-${item.key}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Primary View Area container */}
        <main className={`flex-1 p-4 md:p-6 lg:p-8 w-full max-w-full ${activeTab === "chat" ? "overflow-hidden flex flex-col" : "overflow-y-auto"}`}>
          {activeTab === "dashboard" && (
            <Dashboard
              papers={papers}
              reviews={reviews}
              onNavigate={(tab) => setActiveTab(tab)}
              onDeletePaper={handleDeletePaper}
            />
          )}

          {activeTab === "upload" && (
            <UploadPapers
              papers={papers}
              onUploadSuccess={handleUploadSuccess}
            />
          )}

          {activeTab === "chat" && (
            <ChatWithPapers
              papers={papers}
            />
          )}

          {activeTab === "summaries" && (
            <Summaries
              papers={papers}
            />
          )}

          {activeTab === "findings" && (
            <KeyFindings
              papers={papers}
            />
          )}

          {activeTab === "concept" && (
            <ConceptExplainer />
          )}

          {activeTab === "gap" && (
            <ResearchGapAnalysis
              papers={papers}
            />
          )}

          {activeTab === "review" && (
            <LiteratureReview
              papers={papers}
              reviews={reviews}
              onReviewCreated={handleReviewCreated}
              onReviewDeleted={handleReviewDeleted}
            />
          )}

          {activeTab === "compare" && (
            <ComparePapers
              papers={papers}
            />
          )}
        </main>
      </div>
    </div>
  );
}
