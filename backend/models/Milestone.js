import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["planned", "in-progress", "completed", "delayed"],
      default: "planned",
    },
    quarter: {
      type: String,
      default: "Q1",
      trim: true,
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    startDate: {
      type: Date,
      default: null,
    },
    targetDate: {
      type: Date,
      default: null,
    },
    deliverables: [
      {
        title: { type: String, required: true, trim: true },
        isCompleted: { type: Boolean, default: false },
      },
    ],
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
    owner: {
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

milestoneSchema.index({ project: 1, isDeleted: 1 });
milestoneSchema.index({ organization: 1, isDeleted: 1 });

const Milestone = mongoose.model("Milestone", milestoneSchema);
export default Milestone;
