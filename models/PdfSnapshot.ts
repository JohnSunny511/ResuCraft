import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPdfSnapshot extends Document {
  resumeVersionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  pdfData: Buffer; // Store raw binary PDF buffer
  contentType: string;
  createdAt: Date;
}

const PdfSnapshotSchema = new Schema<IPdfSnapshot>(
  {
    resumeVersionId: { type: Schema.Types.ObjectId, ref: "ResumeVersion", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    pdfData: { type: Buffer, required: true },
    contentType: { type: String, default: "application/pdf" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const PdfSnapshot: Model<IPdfSnapshot> =
  mongoose.models.PdfSnapshot || mongoose.model<IPdfSnapshot>("PdfSnapshot", PdfSnapshotSchema);

export default PdfSnapshot;
