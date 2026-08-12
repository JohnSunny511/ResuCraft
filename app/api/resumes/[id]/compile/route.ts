import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import ResumeVersion from "@/models/ResumeVersion";
import { compileLatexToPdf } from "@/services/latexCompiler";
import { savePdfSnapshot } from "@/lib/storage";
import mongoose from "mongoose";

// POST /api/resumes/[id]/compile - Compile LaTeX and save PDF snapshot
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

    // 1. Find the target resume
    const resume = await ResumeVersion.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    });

    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    // 2. Read the LaTeX from request body (allows compiling working changes before saving)
    // or fallback to the saved database source
    let latexSourceToCompile = resume.latexSource;
    try {
      const body = await request.json();
      if (body && body.latexSource) {
        latexSourceToCompile = body.latexSource;
      }
    } catch (e) {
      // Body might be empty, which is completely fine
    }

    // 3. Trigger LaTeX compilation via service hook
    const pdfBuffer = await compileLatexToPdf(latexSourceToCompile);

    // 4. Save the compiled PDF binary via storage adapter
    const uploadResult = await savePdfSnapshot(
      resume._id.toString() as string,
      session.user.id,
      pdfBuffer
    );

    // 5. Update the Resume version record in DB
    resume.pdfUrl = uploadResult.pdfUrl;
    resume.pdfStorageKey = uploadResult.storageKey;
    
    // Also save the LaTeX source if we passed a new one in compile request
    if (latexSourceToCompile !== resume.latexSource) {
      resume.latexSource = latexSourceToCompile;
    }
    
    await resume.save();

    return NextResponse.json({
      message: "LaTeX compiled and PDF snapshot updated successfully.",
      pdfUrl: uploadResult.pdfUrl,
      resume,
    });
  } catch (error: any) {
    console.error("[Compile Resume API] Error:", error);
    return NextResponse.json({ error: error.message || "Failed to compile LaTeX source." }, { status: 500 });
  }
}
