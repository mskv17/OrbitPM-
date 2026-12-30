import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  Flag,
  ListTodo,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { del, get, patch } from "../../services/api/api";
import Spinner from "../Spinner";
import MilestoneModal from "./MilestoneModal";
import { getInitials } from "../../utils/getInitials";

const STATUS_BADGES = {
  planned: { label: "Planned", bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" },
  "in-progress": { label: "In Progress", bg: "#dbeafe", text: "#1d4ed8", border: "#bfdbfe" },
  completed: { label: "Completed", bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" },
  delayed: { label: "Delayed", bg: "#fee2e2", text: "#b91c1c", border: "#fecaca" },
};

export function RoadmapView({ projectId, canEdit = true }) {
  const queryClient = useQueryClient();
  const [quarterFilter, setQuarterFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["project-milestones", projectId],
    queryFn: () => get(`/milestones?projectId=${projectId}`),
    enabled: Boolean(projectId),
  });

  const milestones = useMemo(() => data?.data || [], [data]);

  // Overall statistics
  const stats = useMemo(() => {
    const total = milestones.length;
    if (total === 0) return { total: 0, completed: 0, inProgress: 0, planned: 0, avgProgress: 0 };

    const completed = milestones.filter((m) => m.status === "completed").length;
    const inProgress = milestones.filter((m) => m.status === "in-progress").length;
    const planned = milestones.filter((m) => m.status === "planned").length;
    const avgProgress = Math.round(
      milestones.reduce((acc, m) => acc + (m.progress || 0), 0) / total
    );

    return { total, completed, inProgress, planned, avgProgress };
  }, [milestones]);

  // Unique quarters present in milestones
  const availableQuarters = useMemo(() => {
    const set = new Set(["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"]);
    milestones.forEach((m) => {
      if (m.quarter) set.add(m.quarter);
    });
    return Array.from(set);
  }, [milestones]);

  // Filtered milestones
  const filteredMilestones = useMemo(() => {
    return milestones.filter((m) => {
      const matchesSearch =
        !searchQuery.trim() ||
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.description || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesQuarter = quarterFilter === "all" || m.quarter === quarterFilter;
      const matchesStatus = statusFilter === "all" || m.status === statusFilter;

      return matchesSearch && matchesQuarter && matchesStatus;
    });
  }, [milestones, searchQuery, quarterFilter, statusFilter]);

  const deleteMutation = useMutation({
    mutationFn: (id) => del(`/milestones/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-milestones", projectId] });
    },
  });

  // Direct Deliverable Toggle Mutation with optimistic cache update
  const toggleDeliverableMutation = useMutation({
    mutationFn: ({ milestoneId, deliverables, progress }) =>
      patch(`/milestones/${milestoneId}`, { deliverables, progress }),
    onMutate: async ({ milestoneId, deliverables, progress }) => {
      await queryClient.cancelQueries({ queryKey: ["project-milestones", projectId] });
      const previousData = queryClient.getQueryData(["project-milestones", projectId]);

      queryClient.setQueryData(["project-milestones", projectId], (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((m) =>
            m._id === milestoneId ? { ...m, deliverables, progress } : m
          ),
        };
      });

      return { previousData };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["project-milestones", projectId], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["project-milestones", projectId] });
    },
  });

  const handleToggleDeliverable = (milestone, dIdx) => {
    const updated = milestone.deliverables.map((d, i) =>
      i === dIdx ? { ...d, isCompleted: !d.isCompleted } : d
    );
    const completedCount = updated.filter((d) => d.isCompleted).length;
    const newProgress = Math.round((completedCount / updated.length) * 100);

    toggleDeliverableMutation.mutate({
      milestoneId: milestone._id,
      deliverables: updated,
      progress: newProgress,
    });
  };

  return (
    <div style={{ padding: "20px 24px", maxWidth: "1400px", margin: "0 auto", width: "100%" }}>
      {/* Top Stats Overview */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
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
            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600", textTransform: "uppercase" }}>
              Total Milestones
            </span>
            <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#0f172a" }}>
              {stats.total}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              background: "#dcfce7",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#16a34a",
            }}
          >
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600", textTransform: "uppercase" }}>
              Completed
            </span>
            <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#16a34a" }}>
              {stats.completed}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              background: "#dbeafe",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#1d4ed8",
            }}
          >
            <Clock size={20} />
          </div>
          <div>
            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600", textTransform: "uppercase" }}>
              In Progress
            </span>
            <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#1d4ed8" }}>
              {stats.inProgress}
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            padding: "16px 20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              background: "#f3e8ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#7e22ce",
            }}
          >
            <TrendingUp size={20} />
          </div>
          <div>
            <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: "600", textTransform: "uppercase" }}>
              Overall Progress
            </span>
            <div style={{ fontSize: "1.4rem", fontWeight: "700", color: "#7e22ce" }}>
              {stats.avgProgress}%
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Actions Bar */}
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
          <div style={{ position: "relative", minWidth: "220px" }}>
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
              placeholder="Search roadmap..."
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

          {/* Quarter Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Calendar size={14} color="#64748b" />
            <select
              value={quarterFilter}
              onChange={(e) => setQuarterFilter(e.target.value)}
              style={{
                padding: "7px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "0.82rem",
                background: "#ffffff",
                color: "#334155",
              }}
            >
              <option value="all">All Quarters</option>
              {availableQuarters.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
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
              <option value="planned">Planned</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="delayed">Delayed</option>
            </select>
          </div>
        </div>

        {/* Action Button */}
        {canEdit && (
          <button
            type="button"
            className="org-btn org-btn--primary"
            onClick={() => {
              setEditingMilestone(null);
              setIsModalOpen(true);
            }}
            style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 16px" }}
          >
            <Plus size={16} />
            <span>New Milestone</span>
          </button>
        )}
      </div>

      {/* Main Roadmap Grid */}
      {isLoading ? (
        <div style={{ padding: "60px 0" }}>
          <Spinner label="Loading roadmap milestones..." fullScreen={false} />
        </div>
      ) : filteredMilestones.length === 0 ? (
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
            <Flag size={28} />
          </div>
          <h3 style={{ fontSize: "1.1rem", fontWeight: "700", color: "#1e293b", margin: 0 }}>
            {milestones.length === 0 ? "No roadmap milestones scheduled" : "No matching milestones found"}
          </h3>
          <p style={{ fontSize: "0.88rem", color: "#64748b", maxWidth: "460px", margin: 0 }}>
            {milestones.length === 0
              ? "Plan strategic product milestones, quarterly deliverables, and track delivery progress across the entire team."
              : "Try adjusting your search criteria or quarter filter."}
          </p>
          {canEdit && milestones.length === 0 && (
            <button
              type="button"
              className="org-btn org-btn--primary"
              onClick={() => {
                setEditingMilestone(null);
                setIsModalOpen(true);
              }}
              style={{ marginTop: "8px" }}
            >
              Add First Milestone
            </button>
          )}
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 360px), 1fr))",
            gap: "20px",
          }}
        >
          {filteredMilestones.map((m) => {
            const statusConfig = STATUS_BADGES[m.status] || STATUS_BADGES.planned;
            const deliverablesCount = m.deliverables?.length || 0;
            const completedDeliverables = m.deliverables?.filter((d) => d.isCompleted).length || 0;

            return (
              <div
                key={m._id}
                style={{
                  background: "#ffffff",
                  borderRadius: "14px",
                  border: "1px solid #e2e8f0",
                  padding: "20px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  transition: "box-shadow 0.15s ease",
                }}
              >
                {/* Header row: Quarter pill, Status badge, Edit/Delete */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: "700",
                        padding: "3px 10px",
                        borderRadius: "8px",
                        background: "#0f172a",
                        color: "#ffffff",
                      }}
                    >
                      {m.quarter || "Q1"}
                    </span>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        padding: "3px 8px",
                        borderRadius: "12px",
                        background: statusConfig.bg,
                        color: statusConfig.text,
                        border: `1px solid ${statusConfig.border}`,
                      }}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  {canEdit && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMilestone(m);
                          setIsModalOpen(true);
                        }}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#64748b",
                          cursor: "pointer",
                          fontSize: "0.8rem",
                          padding: "2px 6px",
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete milestone "${m.title}"?`)) {
                            deleteMutation.mutate(m._id);
                          }
                        }}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#ef4444",
                          cursor: "pointer",
                          padding: "2px",
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Title & Description */}
                <div>
                  <h4 style={{ fontSize: "1.05rem", fontWeight: "700", color: "#0f172a", margin: "0 0 6px 0" }}>
                    {m.title}
                  </h4>
                  {m.description && (
                    <p style={{ fontSize: "0.84rem", color: "#64748b", margin: 0, lineHeight: 1.45 }}>
                      {m.description}
                    </p>
                  )}
                </div>

                {/* Progress bar */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "6px" }}>
                    <span style={{ color: "#64748b", fontWeight: "500" }}>Progress</span>
                    <span style={{ color: "#0f172a", fontWeight: "700" }}>{m.progress || 0}%</span>
                  </div>
                  <div
                    style={{
                      height: "7px",
                      background: "#e2e8f0",
                      borderRadius: "999px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.min(100, Math.max(0, m.progress || 0))}%`,
                        background:
                          m.progress >= 100
                            ? "#16a34a"
                            : m.status === "delayed"
                            ? "#ef4444"
                            : "#2563eb",
                        borderRadius: "999px",
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>
                </div>

                {/* Target Date */}
                {m.targetDate && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#64748b", fontSize: "0.78rem" }}>
                    <Calendar size={14} />
                    <span>Target: {new Date(m.targetDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                )}

                {/* Deliverables Checklist */}
                {deliverablesCount > 0 && (
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: "10px",
                      padding: "10px 12px",
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: "700",
                          color: "#475569",
                          textTransform: "uppercase",
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <ListTodo size={13} />
                        <span>Deliverables</span>
                      </span>
                      <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "#2563eb" }}>
                        {completedDeliverables}/{deliverablesCount} done
                      </span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {m.deliverables.map((item, dIdx) => (
                        <label
                          key={dIdx}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "8px",
                            cursor: canEdit ? "pointer" : "default",
                            fontSize: "0.8rem",
                            color: item.isCompleted ? "#94a3b8" : "#1e293b",
                            textDecoration: item.isCompleted ? "line-through" : "none",
                            lineHeight: 1.3,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={item.isCompleted}
                            disabled={!canEdit}
                            onChange={() => handleToggleDeliverable(m, dIdx)}
                            style={{
                              marginTop: "2px",
                              accentColor: "#2563eb",
                              cursor: canEdit ? "pointer" : "default",
                            }}
                          />
                          <span>{item.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer: Owner info */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "auto",
                    paddingTop: "10px",
                    borderTop: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {m.owner?.avathar ? (
                      <img
                        src={m.owner.avathar}
                        alt={m.owner.name}
                        style={{ width: "22px", height: "22px", borderRadius: "50%", objectFit: "cover" }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "22px",
                          height: "22px",
                          borderRadius: "50%",
                          background: "#2563eb",
                          color: "#ffffff",
                          fontSize: "0.68rem",
                          fontWeight: "700",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {getInitials(m.owner?.name || "U")}
                      </div>
                    )}
                    <span style={{ fontSize: "0.76rem", color: "#64748b" }}>
                      {m.owner?.name || "Team Lead"}
                    </span>
                  </div>

                  <span style={{ fontSize: "0.72rem", color: "#94a3b8" }}>
                    {m.deliverables?.length ? `${m.deliverables.length} tasks` : "Key milestone"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Milestone Create/Edit Modal */}
      {isModalOpen && (
        <MilestoneModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingMilestone(null);
          }}
          projectId={projectId}
          milestone={editingMilestone}
          onSaved={() => queryClient.invalidateQueries({ queryKey: ["project-milestones", projectId] })}
        />
      )}
    </div>
  );
}

export default RoadmapView;
