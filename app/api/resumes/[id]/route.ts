import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import ResumeVersion from "@/models/ResumeVersion";
import Trash from "@/models/Trash";
import mongoose from "mongoose";

// GET /api/resumes/[id] - Fetch a specific resume version
export async function GET(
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

    const resume = await ResumeVersion.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    }).lean();

    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    return NextResponse.json(resume);
  } catch (error: any) {
    console.error("[Resume ID API GET] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}

// PUT /api/resumes/[id] - Update a resume version
export async function PUT(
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
    const body = await request.json();

    const {
      versionName,
      latexSource,
      jobDescription,
      pageLimit,
      customPrompt,
      pdfUrl,
      pdfStorageKey,
      addedItems,
      removedItems,
      modifiedSections,
      aiSummary,
    } = body;

    const resume = await ResumeVersion.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    });

    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    // Apply updates
    if (versionName !== undefined) resume.versionName = versionName;
    if (latexSource !== undefined) resume.latexSource = latexSource;
    if (jobDescription !== undefined) resume.jobDescription = jobDescription;
    if (pageLimit !== undefined) resume.pageLimit = pageLimit;
    if (customPrompt !== undefined) resume.customPrompt = customPrompt;
    if (pdfUrl !== undefined) resume.pdfUrl = pdfUrl;
    if (pdfStorageKey !== undefined) resume.pdfStorageKey = pdfStorageKey;
    if (addedItems !== undefined) resume.addedItems = addedItems;
    if (removedItems !== undefined) resume.removedItems = removedItems;
    if (modifiedSections !== undefined) resume.modifiedSections = modifiedSections;
    if (aiSummary !== undefined) resume.aiSummary = aiSummary;

    await resume.save();

    return NextResponse.json(resume);
  } catch (error: any) {
    console.error("[Resume ID API PUT] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}

// DELETE /api/resumes/[id] - Soft-delete a resume version (move to Trash)
export async function DELETE(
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

    const resume = await ResumeVersion.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    });

    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    if (resume.deletionStatus) {
      return NextResponse.json({ message: "Resume is already in trash" });
    }

    // 1. Mark as soft-deleted
    resume.deletionStatus = true;
    await resume.save();

    // 2. Add to Trash collection with 10 days expiry (handled by TTL index)
    const trashEntry = new Trash({
      resumeVersionId: resume._id,
      userId: new mongoose.Types.ObjectId(session.user.id),
      deletedAt: new Date(),
      purgeAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days TTL
    });
    await trashEntry.save();

    return NextResponse.json({ message: "Resume version moved to Trash successfully", resume });
  } catch (error: any) {
    console.error("[Resume ID API DELETE] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}
