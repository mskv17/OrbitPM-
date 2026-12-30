import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bold,
  CheckSquare,
  Code,
  Columns,
  Edit3,
  Eye,
  FileCode,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  Save,
  Sparkles,
  Table,
  X,
} from "lucide-react";
import FormMessage from "../ui/FormMessage";
import ButtonSpinner from "../ui/ButtonSpinner";
import { patch, post } from "../../services/api/api";

const PRD_TEMPLATE = `# Product Requirements Document (PRD)

## 1. Overview & Problem Statement
Describe the user problem this product or feature solves. Why are we building it now?

## 2. Target Audience & Personas
- **Primary Persona**: (e.g. Product Managers, Developers, Freelancers)
- **Key Pain Points**: Needs real-time visibility, automated status alerts.

## 3. Goals & Success Metrics (KPIs)
- **Primary Metric**: Increase sprint velocity by 25%.
- **Secondary Metric**: 90% positive team adoption within 30 days.

## 4. User Stories & Acceptance Criteria
- [ ] **Story 1**: As a user, I want to create tasks with due dates so I never miss deadlines.
  - *Acceptance*: Date picker allows past and future dates; shows overdue alert.
- [ ] **Story 2**: As a team member, I want to leave comments with notifications.
  - *Acceptance*: Assigned members receive in-app alert within 500ms.

## 5. Out of Scope (Non-Goals)
- Third-party Jira sync (planned for V2).
`;

const FRD_TEMPLATE = `# Functional Requirements Document (FRD)

## 1. System Architecture & Scope
Technical specification detailing system components, protocols, and data contracts.

## 2. Functional Capabilities & Business Logic
- **Authentication**: JWT HttpOnly cookies with Redis session store.
- **Real-Time Sync**: Socket.io room multiplexing (\`board:ID\`, \`user:ID\`).

## 3. API Contracts
- \`POST /api/cards\`: Creates card, generates position index, emits socket event.
- \`PATCH /api/cards/:id/move\`: Re-orders list items with atomic bulk write.

## 4. Data Flow & Security
- **RBAC**: Owner, Admin, Editor, Viewer permissions verified on every mutation.
- **Sanitization**: Request payloads sanitized before MongoDB insertion.

## 5. Error Handling & Edge Cases
- Network reconnection: Socket automatically rejoins active user/board rooms.
`;

export function DocumentEditorModal({
  isOpen,
  onClose,
  projectId,
  initialDoc = null,
  defaultType = "prd",
  onSaved,
}) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(initialDoc?._id);

  const [title, setTitle] = useState("");
  const [type, setType] = useState(defaultType);
  const [status, setStatus] = useState("draft");
  const [content, setContent] = useState("");
  const [viewMode, setViewMode] = useState("edit"); // "edit" | "split" | "preview"
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [prevDocId, setPrevDocId] = useState(null);

  const currentDocKey = `${initialDoc?._id || "new"}_${isOpen}`;
  if (currentDocKey !== prevDocId) {
    setPrevDocId(currentDocKey);
    if (initialDoc) {
      setTitle(initialDoc.title || "");
      setType(initialDoc.type || defaultType);
      setStatus(initialDoc.status || "draft");
      setContent(initialDoc.content || "");
    } else {
      setTitle("");
      setType(defaultType);
      setStatus("draft");
      setContent(defaultType === "frd" ? FRD_TEMPLATE : PRD_TEMPLATE);
    }
    setViewMode("edit");
    setFeedback({ type: "", text: "" });
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!title.trim()) {
        throw new Error("Document title is required.");
      }
      if (isEditing) {
        return await patch(`/documents/${initialDoc._id}`, {
          title: title.trim(),
          type,
          status,
          content,
        });
      }
      return await post("/documents", {
        title: title.trim(),
        type,
        status,
        content,
        projectId,
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["project-documents", projectId] });
      setFeedback({ type: "success", text: "Document saved successfully!" });
      onSaved?.(data?.data);
      setTimeout(() => {
        onClose();
      }, 600);
    },
    onError: (err) => {
      setFeedback({ type: "error", text: err?.message || "Failed to save document." });
    },
  });

  const insertSnippet = (snippet) => {
    setContent((prev) => (prev ? `${prev}\n\n${snippet}` : snippet));
  };

  const handleApplyTemplate = (templateContent) => {
    if (content.trim() && !window.confirm("Replace current editor content with this template?")) {
      return;
    }
    setContent(templateContent);
  };

  // Word & character stats
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const chars = content.length;

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(5px)",
        zIndex: 1050,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "min(1100px, 100%)",
          minWidth: 0,
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.3)",
          border: "1px solid #cbd5e1",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header Bar */}
        <div
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#ffffff",
            flexShrink: 0,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "0.72rem",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  background: type === "frd" ? "#f3e8ff" : "#eff6ff",
                  color: type === "frd" ? "#7e22ce" : "#2563eb",
                  border: type === "frd" ? "1px solid #e9d5ff" : "1px solid #bfdbfe",
                }}
              >
                {type === "frd" ? "Technical FRD" : "Product PRD"}
              </span>
              <h2 style={{ fontSize: "1.2rem", fontWeight: "800", color: "#0f172a", margin: 0 }}>
                {isEditing ? `Edit ${type.toUpperCase()}` : `Create New ${type.toUpperCase()}`}
              </h2>
            </div>
            <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "3px 0 0 0" }}>
              Draft product requirements, acceptance criteria, technical details, and user stories.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form Scrollable Body */}
        <div
          style={{
            padding: "20px clamp(12px, 4vw, 24px)",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            flex: "1 1 auto",
            minHeight: "min(180px, 40dvh)",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          {feedback.text && <FormMessage type={feedback.type} text={feedback.text} />}

          {/* Title & Metadata Row */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              alignItems: "center",
              flexWrap: "wrap",
              width: "100%",
            }}
          >
            <div style={{ flex: "1 1 320px", minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
              <label style={{ fontSize: "0.78rem", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                Document Title <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <input
                type="text"
                required
                placeholder={type === "frd" ? "e.g. Real-Time Sync Architecture FRD" : "e.g. Kanban Collaboration PRD"}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.95rem",
                  fontWeight: "600",
                  outline: "none",
                  background: "#ffffff",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "0.78rem", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                  Doc Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.86rem",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontWeight: "600",
                  }}
                >
                  <option value="prd">PRD (Product Requirement)</option>
                  <option value="frd">FRD (Functional Requirement)</option>
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "0.78rem", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.86rem",
                    background: "#ffffff",
                    cursor: "pointer",
                    fontWeight: "700",
                    color: status === "approved" ? "#16a34a" : status === "in-review" ? "#d97706" : "#475569",
                  }}
                >
                  <option value="draft">Draft</option>
                  <option value="in-review">In Review</option>
                  <option value="approved">Approved</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
          </div>

          {/* Quick Formatting Toolbar & Templates */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              padding: "10px 14px",
              background: "#f8fafc",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              width: "100%",
              boxSizing: "border-box",
            }}
          >
            {/* Formatting Snippet Tools */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => insertSnippet("# Section Heading")}
                title="Heading 1"
                style={toolBtnStyle}
              >
                <Heading1 size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("## Sub-Section Heading")}
                title="Heading 2"
                style={toolBtnStyle}
              >
                <Heading2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("### Detail Header")}
                title="Heading 3"
                style={toolBtnStyle}
              >
                <Heading3 size={15} />
              </button>

              <div style={{ width: "1px", height: "18px", background: "#cbd5e1", margin: "0 2px" }} />

              <button
                type="button"
                onClick={() => insertSnippet("**Bold text**")}
                title="Bold"
                style={toolBtnStyle}
              >
                <Bold size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("*Italic text*")}
                title="Italic"
                style={toolBtnStyle}
              >
                <Italic size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("- Feature item / bullet point")}
                title="Bullet list"
                style={toolBtnStyle}
              >
                <List size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("- [ ] Acceptance Criterion")}
                title="Checklist task"
                style={toolBtnStyle}
              >
                <CheckSquare size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("```javascript\n// code snippet or API contract\n```")}
                title="Code block"
                style={toolBtnStyle}
              >
                <Code size={15} />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("| Requirement | Target Date | Owner |\n| --- | --- | --- |\n| Feature spec | Q1 | Lead |")}
                title="Table"
                style={toolBtnStyle}
              >
                <Table size={15} />
              </button>
            </div>

            {/* Template Presets & View Mode Toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => handleApplyTemplate(PRD_TEMPLATE)}
                style={templateBtnStyle}
              >
                <Sparkles size={13} color="#2563eb" />
                <span>PRD Template</span>
              </button>

              <button
                type="button"
                onClick={() => handleApplyTemplate(FRD_TEMPLATE)}
                style={templateBtnStyle}
              >
                <FileCode size={13} color="#7e22ce" />
                <span>FRD Template</span>
              </button>

              {/* View Mode Switcher: Edit | Split | Preview */}
              <div
                style={{
                  display: "flex",
                  background: "#e2e8f0",
                  borderRadius: "8px",
                  padding: "2px",
                  gap: "2px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode("edit")}
                  title="Editor only"
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "edit" ? "#ffffff" : "transparent",
                    color: viewMode === "edit" ? "#1e293b" : "#64748b",
                    fontWeight: viewMode === "edit" ? "700" : "500",
                    fontSize: "0.78rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Edit3 size={13} />
                  <span>Editor</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  title="Side-by-side split"
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "split" ? "#ffffff" : "transparent",
                    color: viewMode === "split" ? "#1e293b" : "#64748b",
                    fontWeight: viewMode === "split" ? "700" : "500",
                    fontSize: "0.78rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Columns size={13} />
                  <span>Split</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("preview")}
                  title="Preview only"
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: "none",
                    background: viewMode === "preview" ? "#ffffff" : "transparent",
                    color: viewMode === "preview" ? "#1e293b" : "#64748b",
                    fontWeight: viewMode === "preview" ? "700" : "500",
                    fontSize: "0.78rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Eye size={13} />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          </div>

          {/* Content Workspace */}
          <div style={{ width: "100%", boxSizing: "border-box" }}>
            {viewMode === "split" ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                  gap: "14px",
                  width: "100%",
                }}
              >
                {/* Left Editor */}
                <textarea
                  placeholder="Draft your specifications in markdown..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.92rem",
                    lineHeight: "1.65",
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    outline: "none",
                    resize: "none",
                    height: "440px",
                    background: "#ffffff",
                  }}
                />

                {/* Right Live Preview */}
                <div
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    height: "440px",
                    overflowY: "auto",
                    padding: "16px 20px",
                    background: "#f8fafc",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    fontSize: "0.92rem",
                    lineHeight: "1.7",
                    whiteSpace: "pre-wrap",
                    fontFamily: "ui-sans-serif, system-ui, sans-serif",
                  }}
                >
                  {content || <span style={{ color: "#94a3b8" }}>Live preview will render here...</span>}
                </div>
              </div>
            ) : viewMode === "preview" ? (
              <div
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  minHeight: "min(440px, 50dvh)",
                  maxHeight: "56vh",
                  overflowY: "auto",
                  padding: "20px 24px",
                  background: "#ffffff",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  fontSize: "0.95rem",
                  lineHeight: "1.75",
                  whiteSpace: "pre-wrap",
                  fontFamily: "ui-sans-serif, system-ui, sans-serif",
                }}
              >
                {content || <span style={{ color: "#94a3b8" }}>No content drafted yet.</span>}
              </div>
            ) : (
              <textarea
                placeholder="Draft your product specifications, acceptance criteria, technical details, and user stories here..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "16px 18px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.92rem",
                  lineHeight: "1.65",
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  outline: "none",
                  resize: "vertical",
                  minHeight: "440px",
                  maxHeight: "58vh",
                  background: "#ffffff",
                }}
              />
            )}
          </div>
        </div>

        {/* Footer Bar */}
        <div
          style={{
            padding: "14px clamp(12px, 4vw, 24px)",
            flexWrap: "wrap",
            gap: "8px",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#ffffff",
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
            <span>{words} words</span> &bull; <span>{chars} characters</span>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={onClose}
              disabled={saveMutation.isPending}
              style={{
                padding: "8px 18px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.86rem",
              }}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              style={{
                padding: "8px 22px",
                borderRadius: "8px",
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                cursor: saveMutation.isPending ? "not-allowed" : "pointer",
                fontWeight: "700",
                fontSize: "0.86rem",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {saveMutation.isPending ? (
                <ButtonSpinner label="Saving..." />
              ) : (
                <>
                  <Save size={15} />
                  <span>Save Document</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const toolBtnStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: "6px",
  padding: "6px 8px",
  cursor: "pointer",
  color: "#475569",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "all 0.15s ease",
};

const templateBtnStyle = {
  background: "#ffffff",
  border: "1px solid #cbd5e1",
  borderRadius: "6px",
  padding: "5px 10px",
  cursor: "pointer",
  color: "#334155",
  fontSize: "0.78rem",
  fontWeight: "600",
  display: "flex",
  alignItems: "center",
  gap: "5px",
};

export default DocumentEditorModal;
