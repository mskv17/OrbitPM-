import { useState } from "react";
import {
  AlertCircle,
  Image,
  Laptop,
  Layers,
  Layout,
  Monitor,
  PenTool,
  Smartphone,
  Tablet,
  UploadCloud,
  X,
} from "lucide-react";
import { patch, post } from "../../services/api/api";
import { useStorageUpload } from "../../hooks/useStorageUpload";
import Spinner from "../Spinner";
import FormMessage from "../ui/FormMessage";

const DEVICE_OPTIONS = [
  { value: "desktop", label: "Desktop", icon: Monitor },
  { value: "mobile", label: "Mobile", icon: Smartphone },
  { value: "tablet", label: "Tablet", icon: Tablet },
  { value: "responsive", label: "Responsive", icon: Laptop },
];

const STATUS_OPTIONS = [
  { value: "concept", label: "Concept" },
  { value: "in-review", label: "In Review" },
  { value: "approved", label: "Approved" },
  { value: "hand-off", label: "Hand-off Ready" },
];

export function WireframeModal({
  isOpen,
  onClose,
  projectId,
  wireframe = null,
  onSaved,
}) {
  const [title, setTitle] = useState(wireframe?.title || "");
  const [description, setDescription] = useState(wireframe?.description || "");
  const [deviceType, setDeviceType] = useState(wireframe?.deviceType || "desktop");
  const [type, setType] = useState(wireframe?.type || (wireframe?.embedUrl ? "figma" : wireframe?.imageUrl ? "upload" : "scratch"));
  const [imageUrl, setImageUrl] = useState(wireframe?.imageUrl || "");
  const [embedUrl, setEmbedUrl] = useState(wireframe?.embedUrl || "");
  const [version, setVersion] = useState(wireframe?.version || "v1.0");
  const [status, setStatus] = useState(wireframe?.status || "concept");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { uploadFile, isUploading } = useStorageUpload();

  if (!isOpen) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (PNG, JPG, SVG, WebP).");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setError("Image file size must be less than 25MB.");
      return;
    }

    try {
      setError("");
      const publicUrl = await uploadFile("wireframes", file);
      if (publicUrl) {
        setImageUrl(publicUrl);
        if (!title.trim()) {
          const defaultName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
          setTitle(defaultName.charAt(0).toUpperCase() + defaultName.slice(1));
        }
      }
    } catch (err) {
      setError(err?.message || "Failed to upload image. You can also paste an image URL.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Wireframe title is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      // Determine final type based on user selection or inputs
      let finalType = type;
      if (type === "upload" && !imageUrl.trim()) {
        finalType = "scratch"; // Fallback gracefully to scratch concept if no image attached yet
      } else if (type === "figma" && !embedUrl.trim()) {
        finalType = "scratch"; // Fallback gracefully if no proto URL provided yet
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        deviceType,
        type: finalType,
        imageUrl: finalType === "upload" ? imageUrl.trim() : "",
        embedUrl: finalType === "figma" ? embedUrl.trim() : "",
        version: version.trim() || "v1.0",
        status,
        projectId,
      };

      if (wireframe?._id) {
        await patch(`/wireframes/${wireframe._id}`, payload);
      } else {
        await post("/wireframes", payload);
      }

      setIsSubmitting(false);
      onSaved();
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      setError(err?.message || "Failed to save wireframe.");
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
          maxWidth: "680px",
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
          <div>
            <h2 style={{ fontSize: "1.2rem", fontWeight: "700", color: "#0f172a", margin: 0 }}>
              {wireframe?._id ? "Edit Wireframe / Mockup" : "New Wireframe / Mockup"}
            </h2>
            <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "2px 0 0 0" }}>
              Start from scratch, upload UI mockups, or embed Figma interactive prototypes.
            </p>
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
            padding: "24px",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {error && <FormMessage type="error" text={error} />}

          {/* Type Selector (Scratch vs Figma vs Upload) */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "8px", display: "block" }}>
              Creation Method
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 112px), 1fr))", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setType("scratch")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "10px 8px",
                  borderRadius: "10px",
                  border: type === "scratch" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                  background: type === "scratch" ? "#eff6ff" : "#ffffff",
                  color: type === "scratch" ? "#1d4ed8" : "#475569",
                  fontWeight: "600",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <PenTool size={16} />
                <span>Start from Scratch</span>
              </button>

              <button
                type="button"
                onClick={() => setType("figma")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "10px 8px",
                  borderRadius: "10px",
                  border: type === "figma" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                  background: type === "figma" ? "#eff6ff" : "#ffffff",
                  color: type === "figma" ? "#1d4ed8" : "#475569",
                  fontWeight: "600",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <Layers size={16} />
                <span>Figma Prototype</span>
              </button>

              <button
                type="button"
                onClick={() => setType("upload")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "10px 8px",
                  borderRadius: "10px",
                  border: type === "upload" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                  background: type === "upload" ? "#eff6ff" : "#ffffff",
                  color: type === "upload" ? "#1d4ed8" : "#475569",
                  fontWeight: "600",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                <Image size={16} />
                <span>Image Upload</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
              Screen / Spec Title <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dashboard Redesign, Checkout Flow, Profile View..."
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

          {/* Device Type Selector */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "8px", display: "block" }}>
              Device Frame
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 112px), 1fr))", gap: "8px" }}>
              {DEVICE_OPTIONS.map((dev) => {
                const Icon = dev.icon;
                const isSelected = deviceType === dev.value;
                return (
                  <button
                    key={dev.value}
                    type="button"
                    onClick={() => setDeviceType(dev.value)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      padding: "10px 6px",
                      borderRadius: "8px",
                      border: isSelected ? "2px solid #2563eb" : "1px solid #e2e8f0",
                      background: isSelected ? "#eff6ff" : "#f8fafc",
                      color: isSelected ? "#1d4ed8" : "#64748b",
                      fontSize: "0.8rem",
                      fontWeight: isSelected ? "700" : "500",
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={18} />
                    <span>{dev.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Context Banner for Scratch mode */}
          {type === "scratch" && (
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "12px 14px",
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
              }}
            >
              <Layout size={18} color="#16a34a" style={{ marginTop: "2px", flexShrink: 0 }} />
              <div>
                <span style={{ fontSize: "0.84rem", fontWeight: "700", color: "#166534", display: "block" }}>
                  Starting from Scratch
                </span>
                <span style={{ fontSize: "0.78rem", color: "#15803d", lineHeight: 1.4, display: "block" }}>
                  No mockup or prototype needed! OrbitPM generates an architectural wireframe blueprint schematic for your device frame. You can attach Figma designs or mockups anytime later.
                </span>
              </div>
            </div>
          )}

          {/* Image Upload Area OR Figma Embed Input */}
          {type === "upload" && (
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Mockup Image (Optional - can be added later)
              </label>

              {imageUrl ? (
                <div style={{ position: "relative", borderRadius: "10px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                  <img
                    src={imageUrl}
                    alt="Mockup preview"
                    style={{ width: "100%", maxHeight: "200px", objectFit: "contain", background: "#f8fafc" }}
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    style={{
                      position: "absolute",
                      top: "8px",
                      right: "8px",
                      background: "rgba(15, 23, 42, 0.75)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "0.75rem",
                      cursor: "pointer",
                    }}
                  >
                    Change Image
                  </button>
                </div>
              ) : (
                <label
                  style={{
                    border: "2px dashed #cbd5e1",
                    borderRadius: "10px",
                    padding: "24px 16px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    cursor: isUploading ? "wait" : "pointer",
                    background: "#f8fafc",
                  }}
                >
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    style={{ display: "none" }}
                  />
                  {isUploading ? (
                    <Spinner label="Uploading to storage..." fullScreen={false} />
                  ) : (
                    <>
                      <UploadCloud size={28} color="#2563eb" />
                      <div style={{ textAlign: "center" }}>
                        <span style={{ fontSize: "0.88rem", fontWeight: "600", color: "#2563eb" }}>
                          Click to upload mockup
                        </span>
                        <p style={{ fontSize: "0.76rem", color: "#94a3b8", margin: "2px 0 0" }}>
                          PNG, JPG, SVG, WebP up to 25MB
                        </p>
                      </div>
                    </>
                  )}
                </label>
              )}

              {/* Or manual URL */}
              <div style={{ marginTop: "8px" }}>
                <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Or direct image link:</span>
                <input
                  type="url"
                  placeholder="https://example.com/mockup.png"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  style={{
                    width: "100%",
                    marginTop: "4px",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "0.82rem",
                  }}
                />
              </div>
            </div>
          )}

          {type === "figma" && (
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Figma or Prototype Embed URL (Optional - can be linked later)
              </label>
              <input
                type="url"
                placeholder="https://www.figma.com/file/... or /proto/..."
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "0.9rem",
                }}
              />
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px", color: "#64748b", fontSize: "0.76rem" }}>
                <AlertCircle size={13} />
                <span>OrbitPM embeds Figma prototypes directly in responsive device viewports.</span>
              </div>
            </div>
          )}

          {/* Version & Status */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "14px" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
                Version
              </label>
              <input
                type="text"
                placeholder="e.g. v1.0, v2.1-draft"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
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

          {/* Description / Notes / Layout Blueprint */}
          <div>
            <label style={{ fontSize: "0.82rem", fontWeight: "600", color: "#475569", marginBottom: "6px", display: "block" }}>
              {type === "scratch" ? "Screen Blueprint Notes & Layout Structure" : "Notes & Annotations"}
            </label>
            <textarea
              rows={3}
              placeholder={
                type === "scratch"
                  ? "Describe layout sections (e.g. Top nav with search, left filter drawer, 3-column data grid, floating CTA)..."
                  : "Design notes, interactions, state transitions, or feedback..."
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.88rem",
                fontFamily: "inherit",
                resize: "vertical",
              }}
            />
          </div>

          {/* Modal Actions */}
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
              disabled={isSubmitting || isUploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="org-btn org-btn--primary"
              disabled={isSubmitting || isUploading}
              style={{ display: "flex", alignItems: "center", gap: "6px" }}
            >
              {isSubmitting && <Spinner fullScreen={false} />}
              <span>{wireframe?._id ? "Update Wireframe" : "Create Wireframe"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default WireframeModal;
