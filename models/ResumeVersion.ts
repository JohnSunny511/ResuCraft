import mongoose, { Schema, Document, Model } from "mongoose";

export interface IResumeVersion extends Document {
  userId: mongoose.Types.ObjectId;
  versionName: string;
  latexSource: string;
  jobDescription?: string;
  aiSummary?: string;
  addedItems: string[];
  removedItems: string[];
  modifiedSections: string[];
  pageLimit: string; // '1', '2', '3'
  customPrompt?: string;
  pdfUrl?: string;
  pdfStorageKey?: string;
  deletionStatus: boolean;
  sourceVersionId?: mongoose.Types.ObjectId; // Parent version ID
  createdAt: Date;
  updatedAt: Date;
}

const ResumeVersionSchema: Schema<IResumeVersion> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    versionName: { type: String, required: true },
    latexSource: { type: String, required: true },
    jobDescription: { type: String, default: "" },
    aiSummary: { type: String, default: "" },
    addedItems: [{ type: String }],
    removedItems: [{ type: String }],
    modifiedSections: [{ type: String }],
    pageLimit: { type: String, default: "1" },
    customPrompt: { type: String, default: "" },
    pdfUrl: { type: String, default: "" },
    pdfStorageKey: { type: String, default: "" },
    deletionStatus: { type: Boolean, default: false, index: true },
    sourceVersionId: { type: Schema.Types.ObjectId, ref: "ResumeVersion" },
  },
  { timestamps: true }
);

// Add text indexing to make searching versions extremely fast and comprehensive
ResumeVersionSchema.index({
  versionName: "text",
  latexSource: "text",
  jobDescription: "text",
  aiSummary: "text",
});

const ResumeVersion: Model<IResumeVersion> =
  mongoose.models.ResumeVersion || mongoose.model<IResumeVersion>("ResumeVersion", ResumeVersionSchema);

export default ResumeVersion;
