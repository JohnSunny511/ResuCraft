import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/db";
import PdfSnapshot from "@/models/PdfSnapshot";
import mongoose from "mongoose";

// GET /api/resumes/[id]/pdf - Stream compiled PDF from MongoDB
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    await connectToDatabase();

    const snapshot = await PdfSnapshot.findOne({
      resumeVersionId: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(session.user.id),
    });

    if (!snapshot || !snapshot.pdfData) {
      return new NextResponse("PDF Snapshot not found. Please compile the resume first.", { status: 404 });
    }

    // Return binary stream with PDF content-type headers
    return new NextResponse(new Uint8Array(snapshot.pdfData), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline; filename=\"resume.pdf\"",
        "Cache-Control": "private, max-age=60", // 1 minute private caching for performance
      },
    });
  } catch (error: any) {
    console.error("[Resume PDF Stream API] Error:", error);
    return new NextResponse(error.message || "Internal Server Error", { status: 500 });
  }
}
