import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Code,
  Edit3,
  FileCode,
  Filter,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { del, get } from "../../services/api/api";
import Spinner from "../Spinner";
import DocumentEditorModal from "./DocumentEditorModal";
import { getInitials } from "../../utils/getInitials";

const STATUS_BADGES = {
  draft: { label: "Draft", bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" },
  "in-review": { label: "In Review", bg: "#fef3c7", text: "#b45309", border: "#fde68a" },
  approved: { label: "Approved", bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" },
  archived: { label: "Archived", bg: "#f1f5f9", text: "#94a3b8", border: "#e2e8f0" },
};

export function FrdView({ projectId, canEdit = true }) {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingDoc, setEditingDoc] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [viewingDoc, setViewingDoc] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["project-documents", projectId, "frd"],
    queryFn: () => get(`/documents?projectId=${projectId}&type=frd`),
    enabled: Boolean(projectId),
  });

  const docs = useMemo(() => data?.data || [], [data]);

  const filteredDocs = useMemo(() => {
    return docs.filter((doc) => {
      const matchesSearch =
        !searchQuery.trim() ||
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.content?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || doc.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [docs, searchQuery, statusFilter]);

  const deleteMutation = useMutation({
    mutationFn: (id) => del(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-documents", projectId] });
      if (viewingDoc?._id) setViewingDoc(null);
    },
  });

  const handleOpenNew = () => {
    setEditingDoc(null);
    setIsEditorOpen(true);
  };

  const handleEdit = (doc) => {
    setEditingDoc(doc);
    setIsEditorOpen(true);
  };

  return (
    <div className="project-documents">
      {/* View Header & Action Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "14px",
          background: "#ffffff",
          padding: "18px 22px",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <FileCode size={20} color="#7c3aed" />
            <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: "700", color: "#0f172a" }}>
              Functional Requirement Documents (FRDs) & Tech Specs
            </h3>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "#64748b" }}>
            Technical specifications, API contracts, system architecture, database data flows, and business rules.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={handleOpenNew}
            style={{
              padding: "9px 18px",
              borderRadius: "8px",
              border: "none",
              background: "#7c3aed",
              color: "#ffffff",
              fontSize: "0.85rem",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 4px rgba(124,58,237,0.2)",
            }}
          >
            <Plus size={16} />
            <span>New FRD</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "min(100%, 220px)" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            placeholder="Search FRD technical specs or API endpoints..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 14px 9px 36px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "0.85rem",
              background: "#ffffff",
              outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Filter size={15} color="#64748b" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "0.84rem",
              background: "#ffffff",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <option value="all">All Statuses ({docs.length})</option>
            <option value="draft">Draft</option>
            <option value="in-review">In Review</option>
            <option value="approved">Approved</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Documents Grid */}
      {isLoading ? (
        <div style={{ padding: "40px", textAlign: "center" }}>
          <Spinner label="Loading FRDs..." fullScreen={false} />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div
          style={{
            padding: "50px 20px",
            textAlign: "center",
            background: "#ffffff",
            borderRadius: "14px",
            border: "1px dashed #cbd5e1",
          }}
        >
          <Code size={36} color="#94a3b8" style={{ margin: "0 auto 12px" }} />
          <h4 style={{ margin: "0 0 6px", fontSize: "1rem", color: "#1e293b", fontWeight: "700" }}>
            No Functional Requirement Documents Found
          </h4>
          <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: "0.84rem" }}>
            Document your system architecture, API schemas, and technical implementation specs.
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={handleOpenNew}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #7c3aed",
                background: "#f5f3ff",
                color: "#7c3aed",
                fontWeight: "700",
                fontSize: "0.84rem",
                cursor: "pointer",
              }}
            >
              Draft First FRD
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))", gap: "16px" }}>
          {filteredDocs.map((doc) => {
            const statusConfig = STATUS_BADGES[doc.status] || STATUS_BADGES.draft;
            const author = typeof doc.author === "object" ? doc.author : {};
            return (
              <div
                key={doc._id}
                className="spec-card"
                onClick={() => setViewingDoc(doc)}
                style={{
                  background: "#ffffff",
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  padding: "18px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "all 0.15s ease",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#c4b5fd")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#e2e8f0")}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <h4 style={{ margin: "0 0 8px", fontSize: "0.98rem", fontWeight: "700", color: "#0f172a" }}>
                      {doc.title}
                    </h4>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "6px",
                        fontSize: "0.72rem",
                        fontWeight: "700",
                        background: statusConfig.bg,
                        color: statusConfig.text,
                        border: `1px solid ${statusConfig.border}`,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: "0 0 14px",
                      fontSize: "0.82rem",
                      color: "#64748b",
                      fontFamily: "ui-monospace, monospace",
                      lineHeight: "1.45",
                      overflow: "hidden",
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                    }}
                  >
                    {doc.content || "Empty technical specification."}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "10px",
                    borderTop: "1px solid #f1f5f9",
                    paddingTop: "12px",
                    marginTop: "8px",
                    fontSize: "0.75rem",
                    color: "#94a3b8",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {author.avathar ? (
                      <img
                        src={author.avathar}
                        alt=""
                        style={{ width: "20px", height: "20px", borderRadius: "50%", objectFit: "cover" }}
                      />
                    ) : (
                      <span
                        style={{
                          width: "20px",
                          height: "20px",
                          borderRadius: "50%",
                          background: "#e2e8f0",
                          color: "#334155",
                          fontSize: "9px",
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {getInitials(author.name || "A")}
                      </span>
                    )}
                    <span className="spec-author" title={author.name}>{author.name || "Engineer"}</span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Clock size={12} />
                      {new Date(doc.updatedAt).toLocaleDateString()}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(doc);
                        }}
                        title="Edit FRD"
                        style={{ background: "transparent", border: "none", color: "#7c3aed", cursor: "pointer", padding: "2px" }}
                      >
                        <Edit3 size={14} />
                      </button>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Delete "${doc.title}"?`)) {
                            deleteMutation.mutate(doc._id);
                          }
                        }}
                        title="Delete FRD"
                        style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", padding: "2px" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Document Reader / Modal */}
      {viewingDoc && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 1050,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setViewingDoc(null)}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "min(960px, 100%)",
              minWidth: 0,
              maxHeight: "88vh",
              display: "flex",
              flexDirection: "column",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                flexWrap: "wrap",
                gap: "12px",
                padding: "16px clamp(14px, 4vw, 24px)",
                flexShrink: 0,
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: "700",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "#7c3aed",
                  }}
                >
                  FRD Technical Specification
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: "1.2rem", fontWeight: "700", color: "#0f172a" }}>
                  {viewingDoc.title}
                </h3>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      const docToEdit = viewingDoc;
                      setViewingDoc(null);
                      handleEdit(docToEdit);
                    }}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: "0.82rem",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingDoc(null)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "6px",
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontSize: "0.82rem",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>

            <div
              style={{
                padding: "clamp(14px, 4vw, 24px)",
                overflowY: "auto",
                fontSize: "0.92rem",
                lineHeight: "1.7",
                minHeight: "min(120px, 30dvh)",
                whiteSpace: "pre-wrap",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                background: "#fafafa",
              }}
            >
              {viewingDoc.content || "Empty technical document."}
            </div>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      <DocumentEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        projectId={projectId}
        initialDoc={editingDoc}
        defaultType="frd"
      />
    </div>
  );
}

export default FrdView;
