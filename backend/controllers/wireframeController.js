import Member from "../models/Member.js";
import Project from "../models/Project.js";
import Wireframe from "../models/Wireframe.js";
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

// POST /api/wireframes
export async function createWireframe(req, res) {
  const { title, description, deviceType, type, imageUrl, embedUrl, version, status, projectId } = req.body;

  if (!title || typeof title !== "string" || !title.trim()) {
    throw new AppError("Wireframe title is required", 400);
  }

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id, ["owner", "admin", "editor"], "create wireframes");

  const wireframe = await Wireframe.create({
    title: title.trim(),
    description: description ? String(description).trim() : "",
    deviceType: deviceType || "desktop",
    type: type || (embedUrl ? "figma" : imageUrl ? "upload" : "scratch"),
    imageUrl: imageUrl || "",
    embedUrl: embedUrl || "",
    version: version || "v1.0",
    status: status || "concept",
    project: projectId,
    organization: project.organization,
    createdBy: req.user._id,
  });

  const populated = await Wireframe.findById(wireframe._id).populate("createdBy", "name email avathar");
  sendResponse(res, 201, "Wireframe created successfully", populated);
}

// GET /api/wireframes?projectId=...&deviceType=...&search=...
export async function getWireframes(req, res) {
  const { projectId, deviceType, search } = req.query;

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id);

  const query = { project: projectId, isDeleted: false };

  if (deviceType) {
    query.deviceType = deviceType;
  }

  if (search && typeof search === "string" && search.trim()) {
    query.title = new RegExp(search.trim(), "i");
  }

  const wireframes = await Wireframe.find(query)
    .populate("createdBy", "name email avathar")
    .sort({ createdAt: -1 });

  sendResponse(res, 200, "Wireframes fetched successfully", wireframes);
}

// GET /api/wireframes/:id
export async function getWireframeById(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid wireframe ID", 400);
  }

  const wireframe = await Wireframe.findOne({ _id: id, isDeleted: false }).populate("createdBy", "name email avathar");
  if (!wireframe) {
    throw new AppError("Wireframe not found", 404);
  }

  await verifyMemberForProject(wireframe.organization, req.user._id);
  sendResponse(res, 200, "Wireframe fetched successfully", wireframe);
}

// PATCH /api/wireframes/:id
export async function updateWireframe(req, res) {
  const { id } = req.params;
  const { title, description, deviceType, type, imageUrl, embedUrl, version, status } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid wireframe ID", 400);
  }

  const wireframe = await Wireframe.findOne({ _id: id, isDeleted: false });
  if (!wireframe) {
    throw new AppError("Wireframe not found", 404);
  }

  await verifyMemberForProject(wireframe.organization, req.user._id, ["owner", "admin", "editor"], "update wireframes");

  if (title !== undefined) {
    const trimmed = String(title).trim();
    if (!trimmed) throw new AppError("Title cannot be empty", 400);
    wireframe.title = trimmed;
  }

  if (description !== undefined) wireframe.description = String(description).trim();
  if (deviceType !== undefined) wireframe.deviceType = deviceType;
  if (type !== undefined) wireframe.type = type;
  if (imageUrl !== undefined) wireframe.imageUrl = imageUrl;
  if (embedUrl !== undefined) wireframe.embedUrl = embedUrl;
  if (version !== undefined) wireframe.version = version;
  if (status !== undefined) wireframe.status = status;

  await wireframe.save();

  const populated = await Wireframe.findById(wireframe._id).populate("createdBy", "name email avathar");
  sendResponse(res, 200, "Wireframe updated successfully", populated);
}

// DELETE /api/wireframes/:id
export async function deleteWireframe(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid wireframe ID", 400);
  }

  const wireframe = await Wireframe.findOne({ _id: id, isDeleted: false });
  if (!wireframe) {
    throw new AppError("Wireframe not found", 404);
  }

  await verifyMemberForProject(wireframe.organization, req.user._id, ["owner", "admin"], "delete wireframes");

  wireframe.isDeleted = true;
  await wireframe.save();

  sendResponse(res, 200, "Wireframe deleted successfully", { _id: id });
}
