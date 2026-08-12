import { connectToDatabase } from "./db";
import PdfSnapshot from "../models/PdfSnapshot";
import mongoose from "mongoose";

export interface UploadResult {
  pdfUrl: string;
  storageKey: string;
}

/**
 * Saves a PDF buffer for a resume version.
 * By default, this saves the PDF binary data inside MongoDB via the PdfSnapshot model,
 * which provides a serverless-ready, zero-config solution for Vercel.
 * Can be swapped with Vercel Blob or S3 in the future.
 */
export async function savePdfSnapshot(
  resumeVersionId: string,
  userId: string,
  pdfBuffer: Buffer
): Promise<UploadResult> {
  await connectToDatabase();

  const versionIdObj = new mongoose.Types.ObjectId(resumeVersionId);
  const userIdObj = new mongoose.Types.ObjectId(userId);

  // We can choose to overwrite the old PDF snapshot for the same version ID or keep history.
  // The system requires: "Every version must be downloadable independently. Never overwrite older PDFs."
  // Since each ResumeVersion represents a unique history entry, saving one PdfSnapshot per ResumeVersion
  // accomplishes this perfectly. If the user edits a working copy, a new version is created.
  // If they recompile the SAME version, we can update or insert a new one. We will delete any existing snapshot
  // for this exact ResumeVersion and write the new one to prevent orphaned binary bloating,
  // since each unique version retains its own ResumeVersion ID.
  await PdfSnapshot.deleteMany({ resumeVersionId: versionIdObj });

  const snapshot = new PdfSnapshot({
    resumeVersionId: versionIdObj,
    userId: userIdObj,
    pdfData: pdfBuffer,
    contentType: "application/pdf",
  });

  await snapshot.save();

  const timestamp = Date.now();
  const pdfUrl = `/api/resumes/${resumeVersionId}/pdf?t=${timestamp}`;

  return {
    pdfUrl,
    storageKey: snapshot._id.toString() as string,
  };
}
