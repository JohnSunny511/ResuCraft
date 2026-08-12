import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import ResumeVersion from "@/models/ResumeVersion";
import { optimizeResumeWithGemini } from "@/services/gemini";
import mongoose from "mongoose";

// POST /api/resumes/[id]/optimize - Run Gemini optimization on LaTeX source
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    // 1. Find the target resume (working copy)
    const resume = await ResumeVersion.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    });

    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    // 2. Read optimization inputs from body
    const body = await request.json();
    const { jobDescription, pageLimit = "1", customPrompt = "" } = body;

    if (!jobDescription) {
      return NextResponse.json({ error: "Job description is required for optimization." }, { status: 400 });
    }

    // 3. Call the Gemini ATS optimization service
    const optimizationResult = await optimizeResumeWithGemini({
      currentLatex: resume.latexSource,
      jobDescription,
      pageLimit,
      customPrompt,
    });

    // 4. Update the working copy resume record with optimized content and change logs
    resume.latexSource = optimizationResult.updated_latex;
    resume.jobDescription = jobDescription;
    resume.pageLimit = pageLimit;
    resume.customPrompt = customPrompt;
    resume.addedItems = optimizationResult.added_items;
    resume.removedItems = optimizationResult.removed_items;
    resume.modifiedSections = optimizationResult.modified_sections;
    resume.aiSummary = optimizationResult.summary;

    await resume.save();

    return NextResponse.json({
      message: "AI Optimization complete",
      addedItems: optimizationResult.added_items,
      removedItems: optimizationResult.removed_items,
      modifiedSections: optimizationResult.modified_sections,
      summary: optimizationResult.summary,
      resume,
    });
  } catch (error: any) {
    console.error("[Optimize Resume API] Error:", error);
    return NextResponse.json({ error: error.message || "Failed to optimize resume." }, { status: 500 });
  }
}
