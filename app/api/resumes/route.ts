import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import ResumeVersion from "@/models/ResumeVersion";
import mongoose from "mongoose";

// GET /api/resumes - List and search resume versions
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const limit = parseInt(searchParams.get("limit") || "50");

    // Build the query
    const query: any = {
      userId: new mongoose.Types.ObjectId(session.user.id),
      deletionStatus: false,
    };

    // If search keyword is provided, perform full-text search or partial regex search
    if (search) {
      query.$or = [
        { versionName: { $regex: search, $options: "i" } },
        { jobDescription: { $regex: search, $options: "i" } },
        { aiSummary: { $regex: search, $options: "i" } },
        { latexSource: { $regex: search, $options: "i" } },
      ];
    }

    const resumes = await ResumeVersion.find(query)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json(resumes);
  } catch (error: any) {
    console.error("[Resumes API GET] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}

// POST /api/resumes - Create a brand new resume version or duplicate
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const body = await request.json();

    const {
      versionName,
      latexSource,
      jobDescription = "",
      pageLimit = "1",
      customPrompt = "",
      sourceVersionId,
    } = body;

    if (!versionName || !latexSource) {
      return NextResponse.json(
        { error: "Version name and LaTeX source are required" },
        { status: 400 }
      );
    }

    const newResume = new ResumeVersion({
      userId: new mongoose.Types.ObjectId(session.user.id),
      versionName,
      latexSource,
      jobDescription,
      pageLimit,
      customPrompt,
      sourceVersionId: sourceVersionId ? new mongoose.Types.ObjectId(sourceVersionId) : undefined,
      deletionStatus: false,
      addedItems: [],
      removedItems: [],
      modifiedSections: [],
    });

    await newResume.save();

    return NextResponse.json(newResume, { status: 201 });
  } catch (error: any) {
    console.error("[Resumes API POST] Error:", error);
    return NextResponse.json({ error: error.message || "Server Error" }, { status: 500 });
  }
}
