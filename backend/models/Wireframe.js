import mongoose from "mongoose";

const wireframeSchema = new mongoose.Schema(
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
    deviceType: {
      type: String,
      enum: ["desktop", "mobile", "tablet", "responsive"],
      default: "desktop",
    },
    type: {
      type: String,
      enum: ["upload", "figma", "external", "scratch"],
      default: "scratch",
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    embedUrl: {
      type: String,
      default: "",
      trim: true,
    },
    version: {
      type: String,
      default: "v1.0",
      trim: true,
    },
    status: {
      type: String,
      enum: ["concept", "in-review", "approved", "hand-off"],
      default: "concept",
    },
    tags: [
      {
        type: String,
        trim: true,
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
    createdBy: {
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

wireframeSchema.index({ project: 1, isDeleted: 1 });
wireframeSchema.index({ organization: 1, isDeleted: 1 });

const Wireframe = mongoose.model("Wireframe", wireframeSchema);
export default Wireframe;
