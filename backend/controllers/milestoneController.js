import Member from "../models/Member.js";
import Milestone from "../models/Milestone.js";
import Project from "../models/Project.js";
import AppError from "../utils/AppError.js";
import isValidObjectId from "../utils/helper/isValidObjectId.js";
import sendResponse from "../utils/sendResponse.js";

async function verifyMemberForProject(organizationId, userId, allowedRoles = [], actionName = "perform this action") {
  const member = await Member.findOne({
    organization: organizationId,
    user: userId,
    isDeleted: false,
  });

  if (!member) {
    throw new AppError("You are not a member of this organization", 403);
  }

  if (member.isSuspended) {
    throw new AppError("Your account is suspended in this organization", 403);
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(member.role)) {
    throw new AppError(`Only ${allowedRoles.join(" or ")} can ${actionName}`, 403);
  }

  return member;
}

// POST /api/milestones
export async function createMilestone(req, res) {
  const { title, description, status, quarter, progress, startDate, targetDate, deliverables, projectId } = req.body;

  if (!title || typeof title !== "string" || !title.trim()) {
    throw new AppError("Milestone title is required", 400);
  }

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id, ["owner", "admin", "editor"], "create roadmap milestones");

  const milestone = await Milestone.create({
    title: title.trim(),
    description: description ? String(description).trim() : "",
    status: status || "planned",
    quarter: quarter || "Q1",
    progress: typeof progress === "number" ? Math.min(100, Math.max(0, progress)) : 0,
    startDate: startDate ? new Date(startDate) : null,
    targetDate: targetDate ? new Date(targetDate) : null,
    deliverables: Array.isArray(deliverables) ? deliverables : [],
    project: projectId,
    organization: project.organization,
    owner: req.user._id,
  });

  const populated = await Milestone.findById(milestone._id).populate("owner", "name email avathar");
  sendResponse(res, 201, "Milestone created successfully", populated);
}

// GET /api/milestones?projectId=...&status=...&quarter=...
export async function getMilestones(req, res) {
  const { projectId, status, quarter } = req.query;

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id);

  const query = { project: projectId, isDeleted: false };
  if (status) query.status = status;
  if (quarter) query.quarter = quarter;

  const milestones = await Milestone.find(query)
    .populate("owner", "name email avathar")
    .sort({ targetDate: 1, createdAt: -1 });

  sendResponse(res, 200, "Milestones fetched successfully", milestones);
}

// GET /api/milestones/:id
export async function getMilestoneById(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid milestone ID", 400);
  }

  const milestone = await Milestone.findOne({ _id: id, isDeleted: false }).populate("owner", "name email avathar");
  if (!milestone) {
    throw new AppError("Milestone not found", 404);
  }

  await verifyMemberForProject(milestone.organization, req.user._id);
  sendResponse(res, 200, "Milestone fetched successfully", milestone);
}

// PATCH /api/milestones/:id
export async function updateMilestone(req, res) {
  const { id } = req.params;
  const { title, description, status, quarter, progress, startDate, targetDate, deliverables } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid milestone ID", 400);
  }

  const milestone = await Milestone.findOne({ _id: id, isDeleted: false });
  if (!milestone) {
    throw new AppError("Milestone not found", 404);
  }

  await verifyMemberForProject(milestone.organization, req.user._id, ["owner", "admin", "editor"], "update milestones");

  if (title !== undefined) {
    const trimmed = String(title).trim();
    if (!trimmed) throw new AppError("Title cannot be empty", 400);
    milestone.title = trimmed;
  }

  if (description !== undefined) milestone.description = String(description).trim();
  if (status !== undefined) milestone.status = status;
  if (quarter !== undefined) milestone.quarter = quarter;
  if (progress !== undefined) milestone.progress = Math.min(100, Math.max(0, Number(progress)));
  if (startDate !== undefined) milestone.startDate = startDate ? new Date(startDate) : null;
  if (targetDate !== undefined) milestone.targetDate = targetDate ? new Date(targetDate) : null;
  if (Array.isArray(deliverables)) milestone.deliverables = deliverables;

  await milestone.save();

  const populated = await Milestone.findById(milestone._id).populate("owner", "name email avathar");
  sendResponse(res, 200, "Milestone updated successfully", populated);
}

// DELETE /api/milestones/:id
export async function deleteMilestone(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid milestone ID", 400);
  }

  const milestone = await Milestone.findOne({ _id: id, isDeleted: false });
  if (!milestone) {
    throw new AppError("Milestone not found", 404);
  }

  await verifyMemberForProject(milestone.organization, req.user._id, ["owner", "admin"], "delete milestones");

  milestone.isDeleted = true;
  await milestone.save();

  sendResponse(res, 200, "Milestone deleted successfully", { _id: id });
}
