"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Input,
  Select,
  Textarea,
  Toast,
  Dialog,
} from "@/components/ui";
import {
  FileText,
  Save,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Code2,
  Columns,
  Sparkles,
  Play,
  RotateCcw,
  Plus,
  Download,
  Calendar,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FileDown,
  Info,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Briefcase,
} from "lucide-react";

export default function ResumeWorkspace() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const resumeId = params?.id as string;

  // --- CORE STATE ---
  const [resume, setResume] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [compileLoading, setCompileLoading] = useState(false);
  const [optimizeLoading, setOptimizeLoading] = useState(false);

  // Editor configuration
  const [editorView, setEditorView] = useState<"split" | "latex" | "preview">("split");
  const [latexSource, setLatexSource] = useState("");
  const [versionName, setVersionName] = useState("");
  const [pageLimit, setPageLimit] = useState("1");
  const [customPrompt, setCustomPrompt] = useState("");
  
  // Job Description configuration
  const [jobDescription, setJobDescription] = useState("");
  
  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Zooming PDF states
  const [zoomScale, setZoomScale] = useState(100);
  const [isJdDialogOpen, setIsJdDialogOpen] = useState(false);

  // Auto-scrolling gutter line numbers support
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [lineNumbers, setLineNumbers] = useState<number[]>([1]);

  // Auth Protection Isolation
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Fetch individual resume details
  const fetchResumeData = async () => {
    if (!resumeId || !session?.user?.id) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/resumes/${resumeId}`);
      const data = await response.json();
      if (response.ok) {
        setResume(data);
        setLatexSource(data.latexSource);
        setVersionName(data.versionName);
        setPageLimit(data.pageLimit || "1");
        setCustomPrompt(data.customPrompt || "");
        setJobDescription(data.jobDescription || "");
        
        // Count line numbers initially
        recalculateLineNumbers(data.latexSource);

        // If the resume has no PDF URL, trigger an initial compilation compile immediately
        if (!data.pdfUrl) {
          triggerCompilation(data.latexSource);
        }
      } else {
        showToast(data.error || "Failed to load resume", "error");
        router.push("/");
      }
    } catch (e) {
      showToast("Network error reading file.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated" && resumeId) {
      fetchResumeData();
    }
  }, [status, resumeId]);

  const showToast = (message: string, type: "success" | "error" | "info") => {
    setToast({ message, type });
  };

  // Line numbers calculation helper
  const recalculateLineNumbers = (val: string) => {
    const lines = val.split("\n").length;
    const nums = Array.from({ length: Math.max(1, lines) }, (_, i) => i + 1);
    setLineNumbers(nums);
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setLatexSource(val);
    recalculateLineNumbers(val);
  };

  // Keyboard tab indent capture inside monospaced text editor
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const value = textarea.value;

      const newValue = value.substring(0, start) + "    " + value.substring(end);
      setLatexSource(newValue);
      recalculateLineNumbers(newValue);

      // Reset cursor position
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4;
      }, 0);
    }
  };

  // --- CORE WORKSPACE INTERACTIONS ---

  // 1. SAVE DOCUMENT CHANGES
  const handleSaveDocument = async (showNotification = true) => {
    setSaveLoading(true);
    try {
      const response = await fetch(`/api/resumes/${resumeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionName,
          latexSource,
          jobDescription,
          pageLimit,
          customPrompt,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setResume(data);
        if (showNotification) {
          showToast("Document changes saved successfully.", "success");
        }
        return true;
      } else {
        showToast(data.error || "Save operation failed.", "error");
        return false;
      }
    } catch (err) {
      showToast("Failed to connect to save endpoint.", "error");
      return false;
    } finally {
      setSaveLoading(false);
    }
  };

  // 2. COMPILE LATEX SOURCE
  const triggerCompilation = async (sourceToCompile = latexSource) => {
    setCompileLoading(true);
    showToast("Triggering LaTeX compilation pipeline...", "info");
    
    try {
      const response = await fetch(`/api/resumes/${resumeId}/compile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latexSource: sourceToCompile }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast("LaTeX compilation successful! PDF compiled.", "success");
        setResume(data.resume);
      } else {
        showToast(data.error || "LaTeX compile error. Check markup syntax.", "error");
      }
    } catch (e) {
      showToast("Compilation service is offline.", "error");
    } finally {
      setCompileLoading(false);
    }
  };

  // 3. GEMINI AI ATS OPTIMIZATION PIPELINE
  const triggerAiOptimization = async () => {
    if (!jobDescription.trim()) {
      showToast("Please paste a Job Description first.", "error");
      return;
    }

    setOptimizeLoading(true);
    showToast("Invoking Gemini AI optimization client... Please wait.", "info");

    try {
      // 1. Save current editor state first
      const saved = await handleSaveDocument(false);
      if (!saved) {
        showToast("Pre-save failed. Aborting optimization.", "error");
        setOptimizeLoading(false);
        return;
      }

      // 2. Request Gemini ATS Optimization
      const response = await fetch(`/api/resumes/${resumeId}/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription,
          pageLimit,
          customPrompt,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast("Gemini optimization completed! Change logs generated.", "success");
        setResume(data.resume);
        setLatexSource(data.resume.latexSource);
        recalculateLineNumbers(data.resume.latexSource);

        // 3. Auto-compile the newly optimized LaTeX to refresh the PDF preview!
        await triggerCompilation(data.resume.latexSource);
      } else {
        showToast(data.error || "Gemini optimization failed.", "error");
      }
    } catch (err) {
      showToast("Network failure calling AI client.", "error");
    } finally {
      setOptimizeLoading(false);
    }
  };

  // 4. Download PDF helper
  const handleDownloadPdf = () => {
    if (!resume?.pdfUrl) {
      showToast("Please compile the document first to create a PDF snapshot.", "error");
      return;
    }
    const link = document.createElement("a");
    link.href = resume.pdfUrl;
    link.download = `${versionName.replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <Layers className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-500" />
          <span className="text-sm font-medium text-slate-500 dark:text-zinc-500">Seeding workspace files...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-zinc-950 transition-colors duration-300">
      <Navbar />

      {/* TOP SUBHEADER - WORKSPACE ACTION PANELS */}
      <div className="bg-white dark:bg-zinc-900 border-b border-slate-200/50 dark:border-zinc-800/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-16 z-30 shadow-sm backdrop-blur-sm bg-white/95 dark:bg-zinc-900/95 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={() => router.push("/")}
            className="p-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
          </Button>

          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2">
              <Input
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                className="font-bold text-sm h-8 py-0.5 px-2 bg-slate-100 dark:bg-zinc-800 border-transparent focus:border-blue-500 rounded max-w-[240px] truncate"
                placeholder="Rename version..."
              />
              <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                💾 auto-save active
              </span>
            </div>
            {resume?.sourceVersionId && (
              <span className="text-[10px] text-slate-500 dark:text-zinc-500 flex items-center gap-1 font-semibold">
                ⛓️ Working copy derived from historical version ID: {resume.sourceVersionId}
              </span>
            )}
          </div>
        </div>

        {/* Action button panel */}
        <div className="flex items-center gap-2">
          <Button
            variant="glass"
            loading={saveLoading}
            onClick={() => handleSaveDocument(true)}
            className="text-xs h-8 border border-slate-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-900/40"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </Button>

          <Button
            variant="success"
            loading={compileLoading}
            onClick={() => triggerCompilation()}
            className="text-xs h-8 shadow-sm"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Compile LaTeX</span>
          </Button>

          {resume?.pdfUrl && (
            <Button
              variant="glass"
              onClick={handleDownloadPdf}
              className="text-xs h-8 border border-slate-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-900/40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </Button>
          )}
        </div>
      </div>

      {/* THREE-PANEL LAYOUT STRUCTURE */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        
        {/* ========================================================================= */}
        {/* LEFT PANEL: RESUME METADATA CONFIG */}
        {/* ========================================================================= */}
        <aside className="w-full lg:w-64 bg-white dark:bg-zinc-900/50 border-r border-slate-200/50 dark:border-zinc-900 overflow-y-auto p-4 space-y-6 shrink-0 h-full">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> Version Settings
            </h3>
            
            <div className="space-y-4">
              {/* Page limit selector */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-400">
                  Strict Page Limit
                </label>
                <Select
                  value={pageLimit}
                  onChange={(e: any) => setPageLimit(e.target.value)}
                  className="h-8 py-0.5 text-xs border-slate-200 dark:border-zinc-800"
                >
                  <option value="1">1 Page Limit (Default)</option>
                  <option value="2">2 Pages Limit</option>
                  <option value="3">3 Pages Limit</option>
                </Select>
                <p className="text-[9px] text-slate-400 leading-normal">
                  💡 Gemini is instructed to compress details strictly to fit this pagination limit.
                </p>
              </div>

              {/* Custom Prompt override */}
              <div className="space-y-1.5 pt-2">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-400">
                  Custom Prompt Override
                </label>
                <Textarea
                  placeholder="e.g. Focus on MLOps roles, highlight Docker/Kubernetes projects, prioritize GenAI..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="h-20 text-xs px-2.5 py-1.5 border-slate-200 dark:border-zinc-800"
                />
                <p className="text-[9px] text-slate-400 leading-normal">
                  🚀 Overrides default system instructions to focus strictly on custom themes.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200/50 dark:border-zinc-800/50 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> History Timeline
            </h3>
            
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800 space-y-2.5 text-xs text-slate-500 dark:text-zinc-400">
              <div className="flex justify-between">
                <span>Created:</span>
                <span className="font-semibold text-slate-700 dark:text-zinc-300">
                  {new Date(resume?.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Last Edit:</span>
                <span className="font-semibold text-slate-700 dark:text-zinc-300">
                  {new Date(resume?.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Version ID:</span>
                <span className="font-mono text-[10px] text-slate-400 truncate max-w-[100px]" title={resumeId}>
                  {resumeId}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* CENTER PANEL: EDITABLE LATEX SOURCE & PDF PREVIEWER */}
        {/* ========================================================================= */}
        <section className="flex-1 flex flex-col bg-slate-100 dark:bg-zinc-950 overflow-hidden h-full">
          
          {/* Panel tab switcher */}
          <div className="bg-slate-200/50 dark:bg-zinc-900/80 px-4 py-2 border-b border-slate-300/40 dark:border-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-1.5 bg-slate-200 dark:bg-zinc-800 p-0.5 rounded-lg text-xs">
              <button
                onClick={() => setEditorView("split")}
                className={`flex items-center gap-1 px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  editorView === "split"
                    ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split Screen</span>
              </button>
              
              <button
                onClick={() => setEditorView("latex")}
                className={`flex items-center gap-1 px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  editorView === "latex"
                    ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>LaTeX Source</span>
              </button>
              
              <button
                onClick={() => setEditorView("preview")}
                className={`flex items-center gap-1 px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  editorView === "preview"
                    ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>PDF Preview</span>
              </button>
            </div>

            {/* Scale operations for PDF rendering */}
            {(editorView === "split" || editorView === "preview") && resume?.pdfUrl && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => setZoomScale(Math.max(50, zoomScale - 10))}
                  className="p-1 rounded bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-slate-800 dark:hover:text-white shadow-sm cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-semibold text-slate-500 dark:text-zinc-400 w-10 text-center">
                  {zoomScale}%
                </span>
                <button
                  onClick={() => setZoomScale(Math.min(150, zoomScale + 10))}
                  className="p-1 rounded bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-slate-800 dark:hover:text-white shadow-sm cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Interactive Workspace Area */}
          <div className="flex-1 flex overflow-hidden relative">
            
            {/* LATEX CODE EDITOR */}
            {(editorView === "split" || editorView === "latex") && (
              <div className={`flex-1 flex overflow-hidden bg-zinc-950 text-zinc-100 font-mono relative h-full ${editorView === "split" ? "border-r border-slate-300/40 dark:border-zinc-900" : ""}`}>
                {/* Vertical Gutter Line Numbers */}
                <div className="select-none py-4 px-2.5 text-right bg-zinc-950 border-r border-zinc-900 text-zinc-700 font-mono text-xs overflow-hidden leading-relaxed min-w-[3.5rem] select-none pointer-events-none">
                  {lineNumbers.map((num) => (
                    <div key={num} className="h-5">
                      {num}
                    </div>
                  ))}
                </div>

                {/* Text area source editor */}
                <textarea
                  ref={textareaRef}
                  value={latexSource}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  className="flex-1 resize-none bg-zinc-950 p-4 font-mono text-xs text-zinc-100 focus:outline-none overflow-y-auto leading-relaxed h-full select-text selection:bg-blue-600/35 whitespace-pre"
                  placeholder="Paste your LaTeX resume source code here..."
                  spellCheck="false"
                />
              </div>
            )}

            {/* HIGH-FIDELITY PDF PREVIEWER */}
            {(editorView === "split" || editorView === "preview") && (
              <div className="flex-1 bg-slate-200/40 dark:bg-zinc-950 overflow-hidden flex items-center justify-center p-4 h-full relative">
                {resume?.pdfUrl ? (
                  <div
                    className="w-full h-full flex justify-center items-center overflow-auto rounded-lg shadow-inner bg-slate-300/25 dark:bg-black/35"
                    style={{ padding: "10px" }}
                  >
                    <object
                      data={resume.pdfUrl}
                      type="application/pdf"
                      className="rounded-lg shadow-xl bg-white border border-slate-300 dark:border-zinc-900 transition-all duration-300 h-full"
                      style={{
                        width: `${zoomScale}%`,
                        maxHeight: "100%",
                      }}
                    >
                      {/* Iframe Fallback */}
                      <iframe
                        src={resume.pdfUrl}
                        className="w-full h-full rounded-lg border-0 bg-white"
                        title="PDF Resume Preview"
                      />
                    </object>
                  </div>
                ) : (
                  /* Compilation warning alert */
                  <div className="text-center p-6 glass-card rounded-xl max-w-sm">
                    <HelpCircle className="w-12 h-12 mx-auto text-blue-500 animate-bounce mb-3" />
                    <h3 className="font-bold text-slate-800 dark:text-zinc-100 text-md">PDF Snapshot Offline</h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed">
                      This version has not been compiled yet. Click the <strong>"Compile LaTeX"</strong> button above to invoke the PDF generation pipeline.
                    </p>
                  </div>
                )}
              </div>
            )}

          </div>
        </section>

        {/* ========================================================================= */}
        {/* RIGHT PANEL: JOB DESCRIPTION & GEMINI ATS OPTIMIZE */}
        {/* ========================================================================= */}
        <aside className="w-full lg:w-80 bg-white dark:bg-zinc-900/50 border-l border-slate-200/50 dark:border-zinc-900 overflow-y-auto p-4 space-y-6 shrink-0 h-full">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" /> Target Job Description
            </h3>
            
            <div className="space-y-3">
              <Textarea
                placeholder="Paste the target Job Description (JD) keywords, details, and requirements here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                className="h-44 text-xs px-2.5 py-1.5 border-slate-200 dark:border-zinc-800 font-sans leading-relaxed"
              />
              
              <div className="flex items-center justify-between">
                {resume?.jobDescription && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsJdDialogOpen(true)}
                    className="text-[10px] px-2 py-1 text-blue-600 dark:text-blue-400 flex items-center gap-1 h-fit"
                  >
                    View Original JD
                  </Button>
                )}

                <Button
                  loading={optimizeLoading}
                  onClick={triggerAiOptimization}
                  className="text-xs ml-auto bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 shadow-md font-semibold h-8"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                  <span>AI Optimize</span>
                </Button>
              </div>
            </div>
          </div>

          {/* DYNAMIC DIFF & LOG VISUALIZATION PANEL */}
          <div className="border-t border-slate-200/50 dark:border-zinc-800/50 pt-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Gemini Change logs
            </h3>

            {resume?.aiSummary ? (
              <div className="space-y-4 animate-fade-in">
                
                {/* AI Summary card */}
                <div className="p-3 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100/50 dark:border-blue-900/30 text-[11px] leading-relaxed text-slate-600 dark:text-zinc-300">
                  <p className="font-bold text-blue-800 dark:text-blue-400 mb-1 flex items-center gap-1">
                    <Info className="w-3 h-3" /> AI Summary:
                  </p>
                  {resume.aiSummary}
                </div>

                {/* Added keywords lists */}
                {resume.addedItems && resume.addedItems.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Added Items:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {resume.addedItems.map((item: string, i: number) => (
                        <span key={i} className="text-[10px] font-semibold bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200/40 dark:border-emerald-800/20 px-1.5 py-0.5 rounded">
                          + {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Removed items lists */}
                {resume.removedItems && resume.removedItems.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wide flex items-center gap-1">
                      <XCircle className="w-3 h-3 text-rose-500" /> Removed / Pruned:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {resume.removedItems.map((item: string, i: number) => (
                        <span key={i} className="text-[10px] font-semibold bg-rose-100/80 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-200/40 dark:border-rose-800/20 px-1.5 py-0.5 rounded line-through">
                          - {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modified sections lists */}
                {resume.modifiedSections && resume.modifiedSections.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1">
                      <Layers className="w-3 h-3 text-amber-500" /> Modified Sections:
                    </p>
                    <ul className="space-y-1 pl-1">
                      {resume.modifiedSections.map((sec: string, i: number) => (
                        <li key={i} className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-start gap-1">
                          <span className="text-amber-500 font-bold">•</span>
                          <span>{sec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              </div>
            ) : (
              /* Change logs blank alert */
              <div className="text-center py-8 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
                <HelpCircle className="w-8 h-8 mx-auto text-slate-400 animate-pulse" />
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-2 max-w-[160px] mx-auto leading-relaxed">
                  No optimization diff recorded yet. Trigger AI Optimize above to view logs.
                </p>
              </div>
            )}
          </div>
        </aside>

      </div>

      {/* --- WORKSPACE DIALOGS --- */}

      {/* View Original JD Dialog */}
      <Dialog
        isOpen={isJdDialogOpen}
        onClose={() => setIsJdDialogOpen(false)}
        title="Original Job Description Details"
      >
        <div className="space-y-4">
          <p className="text-[11px] text-slate-400">
            ℹ️ This was the exact target job description configuration submitted to the Gemini optimization pipeline when this version was created/last optimized.
          </p>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 max-h-[300px] overflow-y-auto whitespace-pre-wrap text-xs text-slate-700 dark:text-zinc-300 leading-relaxed font-mono">
            {resume?.jobDescription || "No target Job Description was provided."}
          </div>
          <div className="flex items-center justify-end">
            <Button size="sm" variant="secondary" onClick={() => setIsJdDialogOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Reactive Alerts Toaster */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
