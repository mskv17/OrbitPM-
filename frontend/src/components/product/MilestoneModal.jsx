import { useState } from "react";
import {
  Flag,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { patch, post } from "../../services/api/api";
import Spinner from "../Spinner";
import FormMessage from "../ui/FormMessage";

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "delayed", label: "Delayed" },
];

const QUARTER_OPTIONS = [
  "Q1 2026",
  "Q2 2026",
  "Q3 2026",
  "Q4 2026",
  "Q1 2027",
  "Q2 2027",
];

export function MilestoneModal({
  isOpen,
  onClose,
  projectId,
  milestone = null,
  onSaved,
}) {
  const [title, setTitle] = useState(milestone?.title || "");
  const [description, setDescription] = useState(milestone?.description || "");
  const [status, setStatus] = useState(milestone?.status || "planned");
  const [quarter, setQuarter] = useState(milestone?.quarter || "Q1 2026");
  const [progress, setProgress] = useState(milestone?.progress ?? 0);
  const [startDate, setStartDate] = useState(
    milestone?.startDate ? new Date(milestone.startDate).toISOString().split("T")[0] : ""
  );
  const [targetDate, setTargetDate] = useState(
    milestone?.targetDate ? new Date(milestone.targetDate).toISOString().split("T")[0] : ""
  );
  const [deliverables, setDeliverables] = useState(
    milestone?.deliverables ? [...milestone.deliverables] : []
  );
  const [newDeliverableText, setNewDeliverableText] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAddDeliverable = () => {
    if (!newDeliverableText.trim()) return;
    const updated = [...deliverables, { title: newDeliverableText.trim(), isCompleted: false }];
    setDeliverables(updated);
    setNewDeliverableText("");

    // Calculate progress automatically if user wants
    const completedCount = updated.filter((d) => d.isCompleted).length;
    setProgress(Math.round((completedCount / updated.length) * 100));
  };

  const handleToggleDeliverable = (index) => {
    const updated = deliverables.map((d, i) =>
      i === index ? { ...d, isCompleted: !d.isCompleted } : d
    );
    setDeliverables(updated);
    const completedCount = updated.filter((d) => d.isCompleted).length;
    setProgress(Math.round((completedCount / updated.length) * 100));
  };

  const handleRemoveDeliverable = (index) => {
    const updated = deliverables.filter((_, i) => i !== index);
    setDeliverables(updated);
    if (updated.length > 0) {
      const completedCount = updated.filter((d) => d.isCompleted).length;
      setProgress(Math.round((completedCount / updated.length) * 100));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Milestone title is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      const payload = {
        title: title.trim(),
        description: description.trim(),
        status,
        quarter,
        progress: Number(progress),
        startDate: startDate || null,
        targetDate: targetDate || null,
        deliverables,
        projectId,
      };

      if (milestone?._id) {
        await patch(`/milestones/${milestone._id}`, payload);
      } else {
        await post("/milestones", payload);
      }

      setIsSubmitting(false);
      onSaved();
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      setError(err?.message || "Failed to save milestone.");
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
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
          width: "100%",
          maxWidth: "640px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "#eff6ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#2563eb",
              }}
            >
              <Flag size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "1.15rem", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                {milestone?._id ? "Edit Roadmap Milestone" : "New Roadmap Milestone"}
              </h2>
              <p style={{ fontSize: "0.8rem", color: "#64748b", margin: 0 }}>
                Define release targets, quarterly deliverables, and progress tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
              color: "#64748b",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            padding: "20px 24px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          {error && <FormMessage type="error" text={error} />}

          {/* Title */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
              Milestone / Release Title <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Q1 Alpha Release, Payment Gateway Integration, Mobile MVP..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.9rem",
              }}
            />
          </div>

          {/* Quarter & Status */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Target Quarter
              </label>
              <select
                value={quarter}
                onChange={(e) => setQuarter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.88rem",
                  background: "#ffffff",
                }}
              >
                {QUARTER_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.88rem",
                  background: "#ffffff",
                }}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date Range */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Start Date (Optional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.88rem",
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Target Delivery Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.88rem",
                }}
              />
            </div>
          </div>

          {/* Progress Slider */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569" }}>
                Completion Progress
              </label>
              <span style={{ fontSize: "0.85rem", fontWeight: "700", color: "#2563eb" }}>
                {progress}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#2563eb", cursor: "pointer" }}
            />
          </div>

          {/* Deliverables Checklist */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
              Key Deliverables & Acceptance Checklist
            </label>

            <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
              <input
                type="text"
                placeholder="Add deliverable (e.g. Auth flow spec, Stripe webhooks)..."
                value={newDeliverableText}
                onChange={(e) => setNewDeliverableText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddDeliverable();
                  }
                }}
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.85rem",
                }}
              />
              <button
                type="button"
                className="org-btn org-btn--secondary"
                onClick={handleAddDeliverable}
                style={{ padding: "8px 14px", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "4px" }}
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>

            {deliverables.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  background: "#f8fafc",
                  borderRadius: "10px",
                  padding: "10px",
                  border: "1px solid #e2e8f0",
                  maxHeight: "160px",
                  overflowY: "auto",
                }}
              >
                {deliverables.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "6px 8px",
                      background: "#ffffff",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                        fontSize: "0.82rem",
                        color: item.isCompleted ? "#94a3b8" : "#1e293b",
                        textDecoration: item.isCompleted ? "line-through" : "none",
                        flex: 1,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.isCompleted}
                        onChange={() => handleToggleDeliverable(index)}
                        style={{ accentColor: "#2563eb", width: "15px", height: "15px" }}
                      />
                      <span>{item.title}</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => handleRemoveDeliverable(index)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#94a3b8",
                        cursor: "pointer",
                        padding: "2px 4px",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
              Milestone Context / Goals
            </label>
            <textarea
              rows={3}
              placeholder="Strategic outcome, target audience, release criteria..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.85rem",
                fontFamily: "inherit",
                resize: "vertical",
              }}
            />
          </div>

          {/* Actions */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              paddingTop: "12px",
              borderTop: "1px solid #e2e8f0",
            }}
          >
            <button
              type="button"
              className="org-btn org-btn--secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="org-btn org-btn--primary"
              disabled={isSubmitting}
              style={{ display: "flex", alignItems: "center", gap: "6px" }}
            >
              {isSubmitting && <Spinner fullScreen={false} />}
              <span>{milestone?._id ? "Update Milestone" : "Create Milestone"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MilestoneModal;
