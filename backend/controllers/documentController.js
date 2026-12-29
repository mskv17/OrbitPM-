import Document from "../models/Document.js";
import Member from "../models/Member.js";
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

// POST /api/documents
export async function createDocument(req, res) {
  const { title, type, content, status, projectId } = req.body;

  if (!title || typeof title !== "string" || !title.trim()) {
    throw new AppError("Document title is required", 400);
  }

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id, ["owner", "admin", "editor"], "create documents");

  const doc = await Document.create({
    title: title.trim(),
    type: type === "frd" ? "frd" : "prd",
    content: content || "",
    status: status || "draft",
    project: projectId,
    organization: project.organization,
    author: req.user._id,
  });

  const populated = await Document.findById(doc._id).populate("author", "name email avathar");
  sendResponse(res, 201, "Document created successfully", populated);
}

// GET /api/documents?projectId=...&type=...&search=...
export async function getDocuments(req, res) {
  const { projectId, type, search } = req.query;

  if (!projectId || !isValidObjectId(projectId)) {
    throw new AppError("Valid project ID is required", 400);
  }

  const project = await Project.findOne({ _id: projectId, isDeleted: false });
  if (!project) {
    throw new AppError("Project not found", 404);
  }

  await verifyMemberForProject(project.organization, req.user._id);

  const query = { project: projectId, isDeleted: false };

  if (type === "prd" || type === "frd") {
    query.type = type;
  }

  if (search && typeof search === "string" && search.trim()) {
    query.title = new RegExp(search.trim(), "i");
  }

  const docs = await Document.find(query)
    .populate("author", "name email avathar")
    .sort({ updatedAt: -1 });

  sendResponse(res, 200, "Documents fetched successfully", docs);
}

// GET /api/documents/:id
export async function getDocumentById(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid document ID", 400);
  }

  const doc = await Document.findOne({ _id: id, isDeleted: false }).populate("author", "name email avathar");
  if (!doc) {
    throw new AppError("Document not found", 404);
  }

  await verifyMemberForProject(doc.organization, req.user._id);

  sendResponse(res, 200, "Document fetched successfully", doc);
}

// PATCH /api/documents/:id
export async function updateDocument(req, res) {
  const { id } = req.params;
  const { title, content, status, type } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid document ID", 400);
  }

  const doc = await Document.findOne({ _id: id, isDeleted: false });
  if (!doc) {
    throw new AppError("Document not found", 404);
  }

  await verifyMemberForProject(doc.organization, req.user._id, ["owner", "admin", "editor"], "edit documents");

  if (title !== undefined) {
    const trimmed = String(title).trim();
    if (!trimmed) throw new AppError("Title cannot be empty", 400);
    doc.title = trimmed;
  }

  if (content !== undefined) {
    doc.content = String(content);
  }

  if (status !== undefined) {
    const validStatuses = ["draft", "in-review", "approved", "archived"];
    if (!validStatuses.includes(status)) {
      throw new AppError("Invalid status value", 400);
    }
    doc.status = status;
  }

  if (type === "prd" || type === "frd") {
    doc.type = type;
  }

  await doc.save();

  const populated = await Document.findById(doc._id).populate("author", "name email avathar");
  sendResponse(res, 200, "Document updated successfully", populated);
}

// DELETE /api/documents/:id
export async function deleteDocument(req, res) {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError("Invalid document ID", 400);
  }

  const doc = await Document.findOne({ _id: id, isDeleted: false });
  if (!doc) {
    throw new AppError("Document not found", 404);
  }

  await verifyMemberForProject(doc.organization, req.user._id, ["owner", "admin"], "delete documents");

  doc.isDeleted = true;
  await doc.save();

  sendResponse(res, 200, "Document deleted successfully", { _id: id });
}
