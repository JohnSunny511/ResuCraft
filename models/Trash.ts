import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITrash extends Document {
  resumeVersionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  deletedAt: Date;
  purgeAt: Date; // TTL (Time-To-Live) index makes MongoDB purge automatically, or we run manual hook
}

const TrashSchema: Schema<ITrash> = new Schema(
  {
    resumeVersionId: { type: Schema.Types.ObjectId, ref: "ResumeVersion", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deletedAt: { type: Date, default: Date.now, required: true },
    purgeAt: {
      type: Date,
      required: true,
      // Default purge date is 10 days from deletion
      default: () => new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      index: { expires: 0 }, // MongoDB automatic TTL indexing
    },
  },
  { timestamps: true }
);

const Trash: Model<ITrash> = mongoose.models.Trash || mongoose.model<ITrash>("Trash", TrashSchema);

export default Trash;
