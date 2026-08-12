"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  Input,
  Select,
  Dialog,
  Toast,
} from "@/components/ui";
import {
  Plus,
  Search,
  FileText,
  Calendar,
  Layers,
  Copy,
  Trash2,
  Edit3,
  Download,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Inbox,
  Filter,
  RefreshCw,
} from "lucide-react";

// Standard elegant default LaTeX resume template to bootstrap new users!
const DEFAULT_LATEX_TEMPLATE = `%------------------------------------
% ResuCraft Premium LaTeX Resume Template
%------------------------------------
\\documentclass[10pt,letterpaper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=0.75in]{geometry}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}

% Configure margins and styles
\\pagestyle{empty}
\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}[\\titlerule]
\\titlespacing{\\section}{0pt}{10pt}{5pt}
\\setlist[itemize]{noitemsep, topsep=0pt, leftmargin=1.5em}

\\begin{document}

\\begin{center}
    {\\LARGE \\bfseries JANE DOE} \\\\
    \\vspace{2pt}
    jane.doe@example.com $|$ +1 (555) 019-2834 $|$ \\href{https://linkedin.com/in/janedoe}{linkedin.com/in/janedoe}
\\end{center}

\\section{Education}
\\textbf{University of Tech} \\hfill City, State \\\\
Bachelor of Science in Computer Science \\hfill Sep 2020 -- Jun 2024

\\section{Technical Skills}
\\textbf{Languages:} Python, TypeScript, SQL, Java, C++ \\\\
\\textbf{Frameworks:} React, Next.js, FastAPI, Node.js, PyTorch \\\\
\\textbf{Developer Tools:} Git, Docker, AWS (S3, EC2), PostgreSQL, MongoDB

\\section{Professional Experience}
\\textbf{Software Engineering Intern} \\hfill Tech Solutions Inc. \\\\
\\emph{Jun 2023 -- Sep 2023} \\hfill Remote
\\begin{itemize}
    \\item Designed and implemented a responsive analytics dashboard using Next.js, improving load time by 35\\%.
    \\item Collaborated with senior engineers to optimize PostgreSQL database queries, reducing latency by 20\\%.
    \\item Integrated third-party REST APIs for real-time user notification services using Node.js.
\\end{itemize}

\\vspace{6pt}
\\textbf{Research Assistant} \\hfill AI Labs at University \\\\
\\emph{Sep 2022 -- May 2023} \\hfill On-Site
\\begin{itemize}
    \\item Developed computer vision scripts in Python to automate analysis of 10,000+ biological images.
    \\item Achieved 94\\% classification accuracy using custom neural network architectures in PyTorch.
\\end{itemize}

\\section{Projects}
\\textbf{Smart Portfolio AI} $|$ \\emph{Next.js, FastAPI, PyTorch, Gemini API} \\hfill Jan 2024
\\begin{itemize}
    \\item Created an AI agent that optimizes financial portfolios based on real-time news sentiments.
    \\item Deployed the web microservice using Docker to AWS, securing 500+ active monthly users.
\\end{itemize}

\\end{document}
`;

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Core Data States
  const [resumes, setResumes] = useState<any[]>([]);
  const [trashItems, setTrashItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("updated-desc");
  const [dateFilter, setDateFilter] = useState("all");

  // Interactive UI triggers
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [isTrashDialogOpen, setIsTrashDialogOpen] = useState(false);
  
  // Input fields for modals
  const [newResumeName, setNewResumeName] = useState("");
  const [selectedResume, setSelectedResume] = useState<any>(null);
  const [renameValue, setRenameValue] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Authenticate isolation redirect
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Load resumes and trash
  const fetchDashboardData = async () => {
    if (!session?.user?.id) return;
    setLoading(true);
    try {
      // 1. Fetch active resumes
      const resResumes = await fetch(`/api/resumes?search=${encodeURIComponent(searchQuery)}`);
      const dataResumes = await resResumes.json();
      if (resResumes.ok) {
        setResumes(dataResumes);
      } else {
        showToast(dataResumes.error || "Failed to load resumes", "error");
      }

      // 2. Fetch trash (triggers lazy garbage collection dynamically!)
      const resTrash = await fetch("/api/trash");
      const dataTrash = await resTrash.json();
      if (resTrash.ok) {
        setTrashItems(dataTrash);
      }
    } catch (e) {
      showToast("Failed to communicate with server.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      fetchDashboardData();
    }
  }, [status, searchQuery]);

  const showToast = (message: string, type: "success" | "error" | "info") => {
    setToast({ message, type });
  };

  // --- CORE WORKFLOW ACTIONS ---

  // 1. Open Resume: ALWAYS creates a working copy (duplicate) before editing!
  // This guarantees the user's historical PDF record is never accidentally modified.
  const handleOpenResume = async (resume: any) => {
    setActionLoading(true);
    showToast(`Initializing secure workspace for: ${resume.versionName}...`, "info");
    
    try {
      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionName: `${resume.versionName} (Working Copy)`,
          latexSource: resume.latexSource,
          jobDescription: resume.jobDescription,
          pageLimit: resume.pageLimit,
          customPrompt: resume.customPrompt,
          sourceVersionId: resume._id, // Trace parent version
        }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast("Working copy spawned. Redirecting...", "success");
        router.push(`/resumes/${data._id}`);
      } else {
        showToast(data.error || "Failed to generate working copy", "error");
      }
    } catch (err) {
      showToast("Network error. Please try again.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Create Brand New Resume from template
  const handleCreateNewResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResumeName.trim()) {
      showToast("Please enter a name for the resume", "error");
      return;
    }

    setActionLoading(true);
    try {
      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionName: newResumeName,
          latexSource: DEFAULT_LATEX_TEMPLATE,
          pageLimit: "1",
        }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast("New resume version initialized!", "success");
        setIsNewDialogOpen(false);
        setNewResumeName("");
        
        // Auto compile the newly created template so there's a valid mock PDF immediately
        await fetch(`/api/resumes/${data._id}/compile`, { method: "POST" });
        
        fetchDashboardData();
      } else {
        showToast(data.error || "Failed to create resume", "error");
      }
    } catch (e) {
      showToast("Failed to communicate with server.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Duplicate Resume directly in list
  const handleDuplicateResume = async (resume: any) => {
    setActionLoading(true);
    try {
      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          versionName: `${resume.versionName} (Copy)`,
          latexSource: resume.latexSource,
          jobDescription: resume.jobDescription,
          pageLimit: resume.pageLimit,
          customPrompt: resume.customPrompt,
          sourceVersionId: resume._id,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast(`Duplicated: ${resume.versionName}`, "success");
        
        // Clone the PDF too if the source version had one
        if (resume.pdfUrl) {
          await fetch(`/api/resumes/${data._id}/compile`, { method: "POST" });
        }
        
        fetchDashboardData();
      } else {
        showToast(data.error || "Failed to duplicate", "error");
      }
    } catch (e) {
      showToast("Connection failed.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Rename Resume
  const handleRenameResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameValue.trim() || !selectedResume) return;

    setActionLoading(true);
    try {
      const response = await fetch(`/api/resumes/${selectedResume._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionName: renameValue }),
      });

      if (response.ok) {
        showToast("Resume version renamed successfully.", "success");
        setIsRenameDialogOpen(false);
        setSelectedResume(null);
        setRenameValue("");
        fetchDashboardData();
      } else {
        showToast("Failed to rename document.", "error");
      }
    } catch (e) {
      showToast("Server error.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Delete Resume: Soft deletes (moves to trash)
  const handleDeleteResume = async (resume: any) => {
    if (!confirm(`Are you sure you want to move ${resume.versionName} to the Trash?`)) return;

    try {
      const response = await fetch(`/api/resumes/${resume._id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast(`Moved ${resume.versionName} to Trash`, "info");
        fetchDashboardData();
      } else {
        showToast("Failed to delete resume.", "error");
      }
    } catch (e) {
      showToast("Failed to complete request.", "error");
    }
  };

  // 6. Restore from Trash
  const handleRestoreTrash = async (trashId: string, name: string) => {
    try {
      const response = await fetch("/api/trash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeVersionId: trashId }),
      });

      if (response.ok) {
        showToast(`Successfully restored: ${name}`, "success");
        fetchDashboardData();
      } else {
        showToast("Failed to restore item.", "error");
      }
    } catch (e) {
      showToast("Restoration failed.", "error");
    }
  };

  // 7. Permanent Delete from Trash
  const handlePermanentDelete = async (trashId: string, name: string) => {
    if (
      !confirm(
        `🚨 WARNING: Are you absolutely sure you want to permanently delete ${name}? This action cannot be undone.`
      )
    )
      return;

    try {
      const response = await fetch(`/api/trash?resumeVersionId=${trashId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast(`Permanently deleted: ${name}`, "success");
        fetchDashboardData();
      } else {
        showToast("Deletion failed.", "error");
      }
    } catch (e) {
      showToast("Server connection error.", "error");
    }
  };

  // 8. Download compiled PDF helper
  const handleDownloadPdf = (resume: any) => {
    if (!resume.pdfUrl) {
      showToast("No compiled PDF snapshot exists for this version. Compile it inside the editor.", "error");
      return;
    }
    
    // Open in new tab or trigger browser download
    const link = document.createElement("a");
    link.href = resume.pdfUrl;
    link.download = `${resume.versionName.replace(/\s+/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`Downloading: ${resume.versionName} PDF`, "success");
  };

  // --- FILTERING & SORTING COMPUTATION ---
  const getFilteredResumes = () => {
    let result = [...resumes];

    // Client-side Date filtering
    if (dateFilter !== "all") {
      const now = new Date();
      const cutoff = new Date();
      if (dateFilter === "today") cutoff.setDate(now.getDate() - 1);
      else if (dateFilter === "week") cutoff.setDate(now.getDate() - 7);
      else if (dateFilter === "month") cutoff.setDate(now.getDate() - 30);

      result = result.filter((r) => new Date(r.updatedAt) >= cutoff);
    }

    // Client-side sorting
    result.sort((a, b) => {
      if (sortBy === "updated-desc") {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      } else if (sortBy === "updated-asc") {
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      } else if (sortBy === "name-asc") {
        return a.versionName.localeCompare(b.versionName);
      } else if (sortBy === "name-desc") {
        return b.versionName.localeCompare(a.versionName);
      }
      return 0;
    });

    return result;
  };

  const filteredResumes = getFilteredResumes();
  const latestResume = resumes.length > 0 ? resumes[0] : null;

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-500" />
          <span className="text-sm font-medium text-slate-500 dark:text-zinc-500">Checking credentials session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-zinc-950 grid-bg transition-colors duration-300">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in space-y-8">
        
        {/* Dashboard Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/50 dark:border-zinc-800/50 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Owner Dashboard
            </h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Maintain a master LaTeX resume and generate optimized variants powered by Gemini.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button
              variant="glass"
              onClick={() => setIsTrashDialogOpen(true)}
              className="relative flex items-center gap-2 border border-slate-200 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-900/50 hover:scale-102"
            >
              <Trash2 className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
              <span>Trash Bin</span>
              {trashItems.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white font-extrabold text-[10px] flex items-center justify-center animate-pulse border-2 border-white dark:border-zinc-950">
                  {trashItems.length}
                </span>
              )}
            </Button>

            <Button
              onClick={() => setIsNewDialogOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-500 hover:to-indigo-400 shadow-md hover:scale-102"
            >
              <Plus className="w-4 h-4" />
              <span>Create Resume</span>
            </Button>
          </div>
        </div>

        {/* Top Feature Layout: Latest Resume Card */}
        {latestResume ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LATEST RESUME DYNAMIC SPECIAL CARD */}
            <Card className="lg:col-span-2 border border-blue-100/50 dark:border-blue-900/10 relative overflow-hidden bg-gradient-to-tr from-white to-blue-50/20 dark:from-zinc-950 dark:to-blue-950/10 shadow-lg shadow-blue-500/[0.02]">
              <div className="absolute top-0 right-0 p-8 opacity-5 dark:opacity-10 pointer-events-none">
                <Sparkles className="w-40 h-40 text-blue-500" />
              </div>

              <div className="flex flex-col h-full justify-between">
                <CardHeader>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="primary" className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300">
                      ★ Active Master
                    </Badge>
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Last modified: {new Date(latestResume.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="text-2xl font-bold dark:text-white truncate">
                    {latestResume.versionName}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 max-w-xl text-slate-500 dark:text-zinc-400 mt-2">
                    {latestResume.aiSummary || "This is your active master resume. Open this version to launch the workspace and trigger tailored job descriptions optimizations."}
                  </CardDescription>
                </CardHeader>

                <div className="p-5 pt-0 flex flex-wrap items-center gap-3 border-t border-slate-200/50 dark:border-zinc-800/40 mt-4">
                  <Button
                    loading={actionLoading}
                    onClick={() => handleOpenResume(latestResume)}
                    className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-semibold"
                  >
                    <span>Open Resume Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>

                  <Button
                    variant="glass"
                    onClick={() => handleDuplicateResume(latestResume)}
                    className="flex items-center gap-2 border border-slate-200 dark:border-zinc-800/80 bg-white/40 dark:bg-zinc-900/40"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Duplicate</span>
                  </Button>

                  {latestResume.pdfUrl && (
                    <Button
                      variant="glass"
                      onClick={() => handleDownloadPdf(latestResume)}
                      className="flex items-center gap-2 border border-slate-200 dark:border-zinc-800/80 bg-white/40 dark:bg-zinc-900/40"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download PDF</span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Quick Stats overview panel */}
            <Card className="border border-slate-200/50 dark:border-zinc-800/80">
              <CardHeader>
                <CardTitle className="text-md flex items-center gap-2">
                  <Layers className="w-4.5 h-4.5 text-blue-500" />
                  <span>Platform Statistics</span>
                </CardTitle>
                <CardDescription>Key metrics of your personal repository.</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/40 dark:border-zinc-800/40 pb-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Total Active Versions:</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">{resumes.length}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/40 dark:border-zinc-800/40 pb-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Page limit standard:</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">1 Page</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/40 dark:border-zinc-800/40 pb-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Gemini model config:</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200/50 dark:border-zinc-700/50">
                    gemini-1.5-flash
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Deleted buffer queue:</span>
                  <span className="text-sm font-bold text-rose-500">{trashItems.length} items</span>
                </div>
              </CardContent>
            </Card>

          </div>
        ) : (
          /* Empty State Banner */
          <Card className="border-2 border-dashed border-slate-200 dark:border-zinc-800/80 p-12 text-center max-w-xl mx-auto my-8">
            <CardContent className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-zinc-900/60 border border-blue-200 dark:border-zinc-800 flex items-center justify-center text-blue-600 dark:text-blue-500">
                <Inbox className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold dark:text-white">No Resumes Found</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-sm">
                Get started by creating your very first master resume from our beautiful pre-designed LaTeX template.
              </p>
              <Button
                onClick={() => setIsNewDialogOpen(true)}
                className="mt-2 bg-gradient-to-r from-blue-600 to-indigo-500 shadow-md"
              >
                <Plus className="w-4.5 h-4.5" /> Create Master Resume
              </Button>
            </CardContent>
          </Card>
        )}

        {/* RESUME VERSION HISTORY LISTING */}
        {resumes.length > 0 && (
          <div className="space-y-4">
            
            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white/40 dark:bg-zinc-900/40 p-3 rounded-xl border border-slate-200/50 dark:border-zinc-800/80 backdrop-blur-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search by name, company, keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">Filters:</span>
                </div>

                <Select
                  value={dateFilter}
                  onChange={(e: any) => setDateFilter(e.target.value)}
                  className="h-9 py-1 text-xs w-[130px] border-slate-200 dark:border-zinc-800"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="week">Past Week</option>
                  <option value="month">Past Month</option>
                </Select>

                <Select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="h-9 py-1 text-xs w-[150px] border-slate-200 dark:border-zinc-800"
                >
                  <option value="updated-desc">Latest Modified</option>
                  <option value="updated-asc">Oldest Modified</option>
                  <option value="name-asc">Name A-Z</option>
                  <option value="name-desc">Name Z-A</option>
                </Select>
              </div>
            </div>

            {/* Versions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResumes.map((resume) => (
                <Card
                  key={resume._id}
                  className="flex flex-col justify-between border border-slate-200/50 dark:border-zinc-800/80 hover:border-blue-400 dark:hover:border-blue-800/70 hover:shadow-lg hover:shadow-blue-500/[0.01] hover:scale-[1.01] transition-all"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-500" />
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium">
                          {new Date(resume.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      {resume.pageLimit && (
                        <Badge variant="secondary" className="px-1.5 text-[9px]">
                          {resume.pageLimit} Page{parseInt(resume.pageLimit) > 1 ? "s" : ""}
                        </Badge>
                      )}
                    </div>

                    <CardTitle className="text-sm font-bold dark:text-zinc-100 truncate mt-2">
                      {resume.versionName}
                    </CardTitle>

                    {resume.jobDescription ? (
                      <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold bg-blue-100/30 dark:bg-blue-900/10 px-2 py-0.5 rounded w-fit max-w-full truncate mt-1">
                        💼 Linked JD active
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                        ✏️ No target JD specified
                      </p>
                    )}
                  </CardHeader>

                  <CardContent className="pb-3">
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed h-[32px]">
                      {resume.aiSummary || "No optimization record. Open version to trigger Gemini optimize."}
                    </p>
                  </CardContent>

                  <CardFooter className="flex items-center justify-between border-t border-slate-100 dark:border-zinc-900 pt-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenResume(resume)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 px-2 py-1 rounded hover:bg-blue-50/50 dark:hover:bg-blue-900/10 cursor-pointer flex items-center gap-1"
                        title="Open copy in Editor"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </button>

                      <button
                        onClick={() => handleDuplicateResume(resume)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer flex items-center gap-1"
                        title="Duplicate version"
                      >
                        Copy
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setSelectedResume(resume);
                          setRenameValue(resume.versionName);
                          setIsRenameDialogOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                        title="Rename Version"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {resume.pdfUrl && (
                        <button
                          onClick={() => handleDownloadPdf(resume)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                          title="Download PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteResume(resume)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                        title="Soft Delete (Trash)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* --- DIALOGS & POPUPS --- */}

      {/* 1. Create New Resume Dialog */}
      <Dialog
        isOpen={isNewDialogOpen}
        onClose={() => setIsNewDialogOpen(false)}
        title="Create New Resume Version"
      >
        <form onSubmit={handleCreateNewResume} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Resume Version Name
            </label>
            <Input
              required
              placeholder="e.g. Master Resume - June 2026"
              value={newResumeName}
              onChange={(e) => setNewResumeName(e.target.value)}
            />
            <p className="text-[10px] text-slate-400">
              Your resume will bootstrap instantly using our premium professional standard LaTeX template.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsNewDialogOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={actionLoading}
              className="text-xs bg-gradient-to-r from-blue-600 to-indigo-500 text-white"
            >
              Initialize Document
            </Button>
          </div>
        </form>
      </Dialog>

      {/* 2. Rename Resume Dialog */}
      <Dialog
        isOpen={isRenameDialogOpen}
        onClose={() => setIsRenameDialogOpen(false)}
        title="Rename Resume Version"
      >
        <form onSubmit={handleRenameResume} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              New Version Name
            </label>
            <Input
              required
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsRenameDialogOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button type="submit" loading={actionLoading} className="text-xs">
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>

      {/* 3. Trash System Manager Dialog */}
      <Dialog
        isOpen={isTrashDialogOpen}
        onClose={() => setIsTrashDialogOpen(false)}
        title="Trash Bin Manager"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
            🗑️ <strong>Trash Purge System:</strong> Deleted items reside here safely. Restoring them moves them back to your main grid. Items are **automatically permanently purged after 10 days**.
          </p>

          {trashItems.length > 0 ? (
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {trashItems.map((item) => (
                <div
                  key={item.trashId}
                  className="p-3.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 bg-white/30 dark:bg-zinc-900/30 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 truncate">
                    <p className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                      {item.resume.versionName}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-zinc-500">
                      Deleted: {new Date(item.deletedAt).toLocaleDateString()}
                    </p>
                    <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                      ⏱️ Purging in {item.daysRemaining} day{item.daysRemaining !== 1 ? "s" : ""}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="glass"
                      onClick={() => handleRestoreTrash(item.resume._id, item.resume.versionName)}
                      className="text-xs py-1 border border-slate-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-900/40"
                    >
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handlePermanentDelete(item.resume._id, item.resume.versionName)}
                      className="text-xs py-1"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
              <Inbox className="w-10 h-10 mx-auto text-slate-400 animate-pulse" />
              <p className="text-xs text-slate-400 mt-2">Your trash bin is empty.</p>
            </div>
          )}

          <div className="flex items-center justify-end pt-3">
            <Button variant="secondary" onClick={() => setIsTrashDialogOpen(false)} className="text-xs">
              Close Bin
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Reactive Global Alerts Notification */}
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
