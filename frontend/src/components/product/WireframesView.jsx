import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Eye,
  Filter,
  Laptop,
  Layers,
  Layout,
  Monitor,
  PenTool,
  Plus,
  Search,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from "lucide-react";
import { del, get } from "../../services/api/api";
import Spinner from "../Spinner";
import WireframeModal from "./WireframeModal";
import { getInitials } from "../../utils/getInitials";

const STATUS_BADGES = {
  concept: { label: "Concept", bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" },
  "in-review": { label: "In Review", bg: "#fef3c7", text: "#b45309", border: "#fde68a" },
  approved: { label: "Approved", bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" },
  "hand-off": { label: "Hand-off Ready", bg: "#ede9fe", text: "#6d28d9", border: "#ddd6fe" },
};

function formatFigmaEmbed(url) {
  if (!url) return "";
  if (url.includes("figma.com/embed")) return url;
  return `https://www.figma.com/embed?embed_host=astra&url=${encodeURIComponent(url)}`;
}

export function WireframesView({ projectId, canEdit = true }) {
  const queryClient = useQueryClient();
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWireframe, setEditingWireframe] = useState(null);
  const [previewWireframe, setPreviewWireframe] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["project-wireframes", projectId],
    queryFn: () => get(`/wireframes?projectId=${projectId}`),
    enabled: Boolean(projectId),
  });

  const wireframes = useMemo(() => data?.data || [], [data]);

  const filteredWireframes = useMemo(() => {
    return wireframes.filter((wf) => {
      const matchesSearch =
        !searchQuery.trim() ||
        wf.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (wf.description || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDevice = deviceFilter === "all" || wf.deviceType === deviceFilter;
      const matchesStatus = statusFilter === "all" || wf.status === statusFilter;

      return matchesSearch && matchesDevice && matchesStatus;
    });
  }, [wireframes, searchQuery, deviceFilter, statusFilter]);

  const deleteMutation = useMutation({
    mutationFn: (id) => del(`/wireframes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-wireframes", projectId] });
      if (previewWireframe) setPreviewWireframe(null);
    },
  });

  const getDeviceIcon = (device) => {
    switch (device) {
      case "mobile":
        return <Smartphone size={15} />;
      case "tablet":
        return <Tablet size={15} />;
      case "responsive":
        return <Laptop size={15} />;
      default:
        return <Monitor size={15} />;
    }
  };

  return (
    <div style={{ padding: "20px 24px", maxWidth: "1400px", margin: "0 auto", width: "100%" }}>
      {/* Top Filter and Controls Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          {/* Search Box */}
          <div style={{ position: "relative", minWidth: "240px" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
              }}
            />
            <input
              type="text"
              placeholder="Search wireframes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 32px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.85rem",
                outline: "none",
                background: "#ffffff",
              }}
            />
          </div>

          {/* Device Tabs */}
          <div
            style={{
              display: "flex",
              background: "#f1f5f9",
              borderRadius: "8px",
              padding: "3px",
              gap: "2px",
            }}
          >
            {[
              { id: "all", label: "All" },
              { id: "desktop", label: "Desktop" },
              { id: "mobile", label: "Mobile" },
              { id: "tablet", label: "Tablet" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDeviceFilter(tab.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "none",
                  background: deviceFilter === tab.id ? "#ffffff" : "transparent",
                  color: deviceFilter === tab.id ? "#1e293b" : "#64748b",
                  fontWeight: deviceFilter === tab.id ? "600" : "500",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  boxShadow: deviceFilter === tab.id ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Filter size={14} color="#64748b" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: "7px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.82rem",
                background: "#ffffff",
                color: "#334155",
              }}
            >
              <option value="all">All Statuses</option>
              <option value="concept">Concept</option>
              <option value="in-review">In Review</option>
              <option value="approved">Approved</option>
              <option value="hand-off">Hand-off Ready</option>
            </select>
          </div>
        </div>

        {/* Action Button */}
        {canEdit && (
          <button
            type="button"
            className="org-btn org-btn--primary"
            onClick={() => {
              setEditingWireframe(null);
              setIsModalOpen(true);
            }}
            style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 16px" }}
          >
            <Plus size={16} />
            <span>New Wireframe</span>
          </button>
        )}
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div style={{ padding: "60px 0" }}>
          <Spinner label="Loading wireframes and prototypes..." fullScreen={false} />
        </div>
      ) : filteredWireframes.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            border: "1px dashed #cbd5e1",
            padding: "50px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "#eff6ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#2563eb",
            }}
          >
            <Laptop size={28} />
          </div>
          <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "#1e293b", margin: 0 }}>
            {wireframes.length === 0 ? "No wireframes or mockups yet" : "No matching wireframes found"}
          </h3>
          <p style={{ fontSize: "0.88rem", color: "#64748b", maxWidth: "460px", margin: 0 }}>
            {wireframes.length === 0
              ? "Upload design screenshots, device mockups, or embed interactive Figma prototypes to guide your development team."
              : "Try adjusting your search criteria or device filter."}
          </p>
          {canEdit && wireframes.length === 0 && (
            <button
              type="button"
              className="org-btn org-btn--primary"
              onClick={() => {
                setEditingWireframe(null);
                setIsModalOpen(true);
              }}
              style={{ marginTop: "8px" }}
            >
              Upload First Wireframe
            </button>
          )}
        </div>
      ) : (
        /* Wireframe Gallery Grid */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))",
            gap: "20px",
          }}
        >
          {filteredWireframes.map((wf) => {
            const statusConfig = STATUS_BADGES[wf.status] || STATUS_BADGES.concept;
            const isFigma = wf.type === "figma" || Boolean(wf.embedUrl);

            return (
              <div
                key={wf._id}
                style={{
                  background: "#ffffff",
                  borderRadius: "14px",
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  display: "flex",
                  flexDirection: "column",
                  transition: "transform 0.15s ease, box-shadow 0.15s ease",
                  cursor: "pointer",
                }}
                onClick={() => setPreviewWireframe(wf)}
              >
                {/* Mockup Frame Header */}
                <div
                  style={{
                    background: "#0f172a",
                    padding: "8px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#ef4444" }} />
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f59e0b" }} />
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10b981" }} />
                    <span
                      style={{
                        marginLeft: "8px",
                        fontSize: "0.72rem",
                        color: "#94a3b8",
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      {getDeviceIcon(wf.deviceType)}
                      <span>{wf.deviceType}</span>
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: "600",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      background: "rgba(255,255,255,0.15)",
                      color: "#f8fafc",
                    }}
                  >
                    {wf.version || "v1.0"}
                  </span>
                </div>

                {/* Visual Thumbnail Area */}
                <div
                  style={{
                    height: "190px",
                    background: "#f8fafc",
                    position: "relative",
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  {wf.imageUrl ? (
                    <img
                      src={wf.imageUrl}
                      alt={wf.title}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: wf.deviceType === "mobile" ? "contain" : "cover",
                        objectPosition: "top center",
                      }}
                    />
                  ) : isFigma ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "10px",
                        color: "#0f172a",
                      }}
                    >
                      <div
                        style={{
                          width: "48px",
                          height: "48px",
                          borderRadius: "12px",
                          background: "#eff6ff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#2563eb",
                        }}
                      >
                        <Layers size={28} />
                      </div>
                      <span style={{ fontSize: "0.82rem", fontWeight: "600", color: "#334155" }}>
                        Figma Prototype
                      </span>
                    </div>
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        padding: "16px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        background: "#f0f7ff",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#2563eb", fontSize: "0.76rem", fontWeight: "700" }}>
                          <PenTool size={13} />
                          <span>Scratch Blueprint</span>
                        </div>
                        <span style={{ fontSize: "0.68rem", background: "#dbeafe", color: "#1d4ed8", padding: "2px 6px", borderRadius: "4px", fontWeight: "600" }}>
                          Draft Spec
                        </span>
                      </div>
                      <div style={{ flex: 1, border: "1.5px dashed #93c5fd", borderRadius: "8px", padding: "10px", display: "flex", flexDirection: "column", gap: "6px", background: "#ffffff" }}>
                        <div style={{ height: "10px", width: "70%", background: "#e2e8f0", borderRadius: "4px" }} />
                        <div style={{ height: "8px", width: "45%", background: "#f1f5f9", borderRadius: "4px" }} />
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "6px", marginTop: "auto" }}>
                          <div style={{ height: "34px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px" }} />
                          <div style={{ height: "34px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px" }} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Hover Overlay */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(15, 23, 42, 0.45)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "12px",
                      opacity: 0,
                      transition: "opacity 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "0")}
                  >
                    <button
                      type="button"
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#ffffff",
                        color: "#0f172a",
                        fontWeight: "600",
                        fontSize: "0.82rem",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={14} />
                      <span>Preview Spec</span>
                    </button>
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                    <h4
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: "700",
                        color: "#0f172a",
                        margin: 0,
                        lineHeight: 1.3,
                      }}
                    >
                      {wf.title}
                    </h4>

                    <span
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: "600",
                        padding: "3px 8px",
                        borderRadius: "12px",
                        background: statusConfig.bg,
                        color: statusConfig.text,
                        border: `1px solid ${statusConfig.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  {wf.description && (
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#64748b",
                        margin: 0,
                        lineHeight: 1.4,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {wf.description}
                    </p>
                  )}

                  {/* Creator & Quick Edit */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: "4px",
                      paddingTop: "8px",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      {wf.createdBy?.avathar ? (
                        <img
                          src={wf.createdBy.avathar}
                          alt={wf.createdBy.name}
                          style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            background: "#2563eb",
                            color: "#ffffff",
                            fontSize: "0.65rem",
                            fontWeight: "700",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {getInitials(wf.createdBy?.name || "U")}
                        </div>
                      )}
                      <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                        {wf.createdBy?.name || "Team Member"}
                      </span>
                    </div>

                    {canEdit && (
                      <div
                        style={{ display: "flex", alignItems: "center", gap: "6px" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWireframe(wf);
                            setIsModalOpen(true);
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#64748b",
                            cursor: "pointer",
                            fontSize: "0.78rem",
                            padding: "4px",
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete wireframe "${wf.title}"?`)) {
                              deleteMutation.mutate(wf._id);
                            }
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#ef4444",
                            cursor: "pointer",
                            fontSize: "0.78rem",
                            padding: "4px",
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Interactive Lightbox Modal */}
      {previewWireframe && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.9)",
            backdropFilter: "blur(6px)",
            zIndex: 1100,
            display: "flex",
            flexDirection: "column",
          }}
          onClick={() => setPreviewWireframe(null)}
        >
          {/* Header Bar */}
          <div
            style={{
              padding: "14px 24px",
              background: "#0f172a",
              borderBottom: "1px solid #1e293b",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              color: "#ffffff",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: "700", margin: 0, color: "#ffffff" }}>
                {previewWireframe.title}
              </h3>
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "2px 8px",
                  borderRadius: "12px",
                  background: "#334155",
                  color: "#e2e8f0",
                }}
              >
                {previewWireframe.version || "v1.0"}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "2px 8px",
                  borderRadius: "12px",
                  background: STATUS_BADGES[previewWireframe.status]?.bg || "#334155",
                  color: STATUS_BADGES[previewWireframe.status]?.text || "#ffffff",
                }}
              >
                {STATUS_BADGES[previewWireframe.status]?.label || previewWireframe.status}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {(previewWireframe.imageUrl || previewWireframe.embedUrl) && (
                <a
                  href={previewWireframe.imageUrl || previewWireframe.embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#1e293b",
                    color: "#f8fafc",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "0.82rem",
                    textDecoration: "none",
                  }}
                >
                  <ExternalLink size={14} />
                  <span>Open Full Asset</span>
                </a>
              )}

              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWireframe(previewWireframe);
                    setPreviewWireframe(null);
                    setIsModalOpen(true);
                  }}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    padding: "6px 14px",
                    borderRadius: "6px",
                    fontSize: "0.82rem",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Edit Spec
                </button>
              )}

              <button
                type="button"
                onClick={() => setPreviewWireframe(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  padding: "6px",
                  cursor: "pointer",
                }}
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* Device Viewport Canvas */}
          <div
            style={{
              flex: 1,
              padding: "24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {previewWireframe.embedUrl ? (
              <div
                style={{
                  width:
                    previewWireframe.deviceType === "mobile"
                      ? "375px"
                      : previewWireframe.deviceType === "tablet"
                      ? "768px"
                      : "1100px",
                  height: "85vh",
                  maxHeight: "800px",
                  background: "#ffffff",
                  borderRadius: "16px",
                  overflow: "hidden",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                  border: "1px solid #334155",
                }}
              >
                <iframe
                  title={previewWireframe.title}
                  src={formatFigmaEmbed(previewWireframe.embedUrl)}
                  style={{ width: "100%", height: "100%", border: "none" }}
                  allowFullScreen
                />
              </div>
            ) : previewWireframe.imageUrl ? (
              <div
                style={{
                  maxWidth:
                    previewWireframe.deviceType === "mobile"
                      ? "400px"
                      : previewWireframe.deviceType === "tablet"
                      ? "780px"
                      : "1150px",
                  maxHeight: "85vh",
                  overflow: "auto",
                  background: "#ffffff",
                  borderRadius: "16px",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                  border: "1px solid #334155",
                }}
              >
                <img
                  src={previewWireframe.imageUrl}
                  alt={previewWireframe.title}
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>
            ) : (
              <div
                style={{
                  width:
                    previewWireframe.deviceType === "mobile"
                      ? "375px"
                      : previewWireframe.deviceType === "tablet"
                      ? "720px"
                      : "1000px",
                  maxHeight: "85vh",
                  background: "#ffffff",
                  borderRadius: "16px",
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                  border: "1px solid #334155",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Blueprint Header */}
                <div style={{ background: "#1e293b", padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#f8fafc" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Layout size={16} color="#60a5fa" />
                    <span style={{ fontSize: "0.86rem", fontWeight: "700" }}>Scratch Wireframe Schematic</span>
                  </div>
                  <span style={{ fontSize: "0.75rem", background: "rgba(255,255,255,0.1)", padding: "2px 8px", borderRadius: "6px" }}>
                    {previewWireframe.deviceType} viewport
                  </span>
                </div>

                {/* Blueprint Canvas Body */}
                <div style={{ padding: "24px", background: "#f8fafc", flex: 1, display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div style={{ background: "#ffffff", border: "1.5px dashed #93c5fd", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f1f5f9", paddingBottom: "10px" }}>
                      <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: "700", color: "#0f172a" }}>{previewWireframe.title}</h4>
                      <span style={{ fontSize: "0.78rem", color: "#64748b" }}>Status: {previewWireframe.status}</span>
                    </div>

                    {previewWireframe.description ? (
                      <div style={{ background: "#f0f7ff", padding: "12px 16px", borderRadius: "8px", border: "1px solid #bfdbfe", color: "#1e3a8a", fontSize: "0.88rem", lineHeight: 1.5 }}>
                        <strong>Layout Blueprint Notes:</strong>
                        <p style={{ margin: "4px 0 0 0" }}>{previewWireframe.description}</p>
                      </div>
                    ) : (
                      <p style={{ color: "#94a3b8", fontSize: "0.85rem", fontStyle: "italic", margin: 0 }}>
                        No notes yet. Click "Edit Spec" above to outline layout sections or attach a Figma prototype URL / mockup image.
                      </p>
                    )}

                    {/* Schematic Wire Blocks */}
                    <div style={{ display: "grid", gridTemplateColumns: previewWireframe.deviceType === "mobile" ? "1fr" : "200px 1fr", gap: "12px", marginTop: "10px" }}>
                      {previewWireframe.deviceType !== "mobile" && (
                        <div style={{ background: "#f1f5f9", borderRadius: "8px", padding: "12px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "8px" }}>
                          <div style={{ height: "12px", width: "60%", background: "#cbd5e1", borderRadius: "4px" }} />
                          <div style={{ height: "10px", width: "80%", background: "#e2e8f0", borderRadius: "4px" }} />
                          <div style={{ height: "10px", width: "70%", background: "#e2e8f0", borderRadius: "4px" }} />
                          <div style={{ height: "10px", width: "85%", background: "#e2e8f0", borderRadius: "4px" }} />
                        </div>
                      )}

                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <div style={{ height: "45px", background: "#f1f5f9", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", padding: "0 12px" }}>
                          <div style={{ height: "12px", width: "30%", background: "#cbd5e1", borderRadius: "4px" }} />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "8px" }}>
                          <div style={{ height: "80px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }} />
                          <div style={{ height: "80px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }} />
                          <div style={{ height: "80px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wireframe Create/Edit Modal */}
      {isModalOpen && (
        <WireframeModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingWireframe(null);
          }}
          projectId={projectId}
          wireframe={editingWireframe}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ["project-wireframes", projectId] })}
        />
      )}
    </div>
  );
}

export default WireframesView;
