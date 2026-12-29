import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["prd", "frd"],
      required: true,
      default: "prd",
    },
    status: {
      type: String,
      enum: ["draft", "in-review", "approved", "archived"],
      default: "draft",
    },
    content: {
      type: String,
      default: "",
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

documentSchema.index({ project: 1, type: 1, isDeleted: 1 });
documentSchema.index({ organization: 1, isDeleted: 1 });

const Document = mongoose.model("Document", documentSchema);
export default Document;
