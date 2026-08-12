import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import ResumeVersion from "@/models/ResumeVersion";
import Trash from "@/models/Trash";
import PdfSnapshot from "@/models/PdfSnapshot";
import mongoose from "mongoose";

// GET /api/trash - List all soft-deleted resumes & execute lazy Garbage Collection (GC)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const userIdObj = new mongoose.Types.ObjectId(session.user.id);

    // --- LAZY GARBAGE COLLECTION (GC) ---
    // Since MongoDB's TTL index on the Trash collection automatically deletes expired Trash entries,
    // we can perform a lazy garbage collection: any ResumeVersion marked as soft-deleted (deletionStatus: true)
    // that does NOT have a corresponding active Trash document has officially expired (older than 10 days)
    // and should be permanently purged!
    const softDeletedResumes = await ResumeVersion.find({
      userId: userIdObj,
      deletionStatus: true,
    });

    for (const resume of softDeletedResumes) {
      const activeTrashRecord = await Trash.findOne({ resumeVersionId: resume._id });
      if (!activeTrashRecord) {
        // Expired! Permanently purge the resume and its PDF snapshots
        console.log(`[Lazy Trash GC] Purging expired resume version: ${resume.versionName} (${resume._id})`);
        await PdfSnapshot.deleteMany({ resumeVersionId: resume._id });
        await ResumeVersion.deleteOne({ _id: resume._id });
      }
    }
    // ------------------------------------

    // Fetch the updated active trash entries
    const trashItems = await Trash.find({ userId: userIdObj })
      .populate("resumeVersionId")
      .sort({ deletedAt: -1 })
      .lean();

    // Map to return original version details and deletions info
    const formattedTrash = trashItems
      .filter((item: any) => item.resumeVersionId !== null) // filter out database inconsistencies
      .map((item: any) => ({
        trashId: item._id,
        deletedAt: item.deletedAt,
        purgeAt: item.purgeAt,
        daysRemaining: Math.max(
          0,
          Math.ceil((new Date(item.purgeAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        ),
        resume: item.resumeVersionId,
      }));

    return NextResponse.json(formattedTrash);
  } catch (error: any) {
    console.error("[Trash API GET] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}

// POST /api/trash - Restore a soft-deleted resume version
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const body = await request.json();
    const { resumeVersionId } = body;

    if (!resumeVersionId) {
      return NextResponse.json({ error: "Resume version ID is required" }, { status: 400 });
    }

    const userIdObj = new mongoose.Types.ObjectId(session.user.id);
    const resumeIdObj = new mongoose.Types.ObjectId(resumeVersionId);

    // 1. Find and update the resume status
    const resume = await ResumeVersion.findOne({ _id: resumeIdObj, userId: userIdObj });
    if (!resume) {
      return NextResponse.json({ error: "Resume version not found" }, { status: 404 });
    }

    resume.deletionStatus = false;
    await resume.save();

    // 2. Delete the Trash record
    await Trash.deleteOne({ resumeVersionId: resumeIdObj, userId: userIdObj });

    return NextResponse.json({ message: "Resume version restored successfully", resume });
  } catch (error: any) {
    console.error("[Trash API POST] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}

// DELETE /api/trash - Permanently purge a resume version
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const resumeVersionId = searchParams.get("resumeVersionId");

    if (!resumeVersionId) {
      return NextResponse.json({ error: "Resume version ID is required" }, { status: 400 });
    }

    const userIdObj = new mongoose.Types.ObjectId(session.user.id);
    const resumeIdObj = new mongoose.Types.ObjectId(resumeVersionId);

    // Permanently delete: PDF Snapshot, Resume Version, and Trash Record
    await PdfSnapshot.deleteMany({ resumeVersionId: resumeIdObj, userId: userIdObj });
    await ResumeVersion.deleteOne({ _id: resumeIdObj, userId: userIdObj });
    await Trash.deleteOne({ resumeVersionId: resumeIdObj, userId: userIdObj });

    return NextResponse.json({ message: "Resume version permanently purged." });
  } catch (error: any) {
    console.error("[Trash API DELETE] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}
