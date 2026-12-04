import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { AgentTrace } from "../../../services/chatServices";
import { GuideIcon, SparklesIcon } from "../../../components/Icons/AppIcons";

interface AgentTracePanelProps {
  trace?: AgentTrace;
  isAdmin?: boolean;
}

const ROUTE_LABELS: Record<string, string> = {
  "/tasks": "Mở trang Công việc",
  "/calendar": "Mở trang Lịch",
  "/teams": "Mở trang Nhóm",
  "/notifications": "Mở trang Thông báo",
  "/profile": "Mở Hồ sơ cá nhân",
  "/guide": "Mở trang Hướng dẫn",
  "/admin": "Mở trang Quản trị",
  "/chat": "Trang Chat AI",
};

const sanitizeRoute = (raw?: string): string => {
  const cleaned = String(raw || "")
    .replace(/`/g, "")
    .split(/[,|]/)[0]
    .trim();
  return cleaned.startsWith("/") ? cleaned : "";
};

export const AgentTracePanel: React.FC<AgentTracePanelProps> = ({
  trace,
  isAdmin = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  if (!trace) return null;

  const steps = Array.isArray(trace.steps) ? trace.steps : [];
  const rawSources = Array.isArray(trace.sources) ? trace.sources : [];
  const cleanedSources = rawSources.map((src) => ({
    ...src,
    cleanRoute: sanitizeRoute(src.route),
  }));

  // Regular users: hide technical debug trace (agentName, retrievalMode, raw KB chunks).
  // Show only (1) a subtle badge if tools acted on their real data, and
  // (2) max 2 clean, deduplicated quick-navigation pills to relevant feature pages.
  if (!isAdmin) {
    const actionSteps = steps.filter(
      (s) => s.tool !== "search_system_docs" && s.status === "ok",
    );

    const uniqueRoutes: Array<{ route: string; label: string; title: string }> =
      [];
    const seen = new Set<string>();
    for (const src of cleanedSources) {
      const r = src.cleanRoute;
      if (!r || r === "/admin" || r === location.pathname || seen.has(r)) {
        continue;
      }
      seen.add(r);
      uniqueRoutes.push({
        route: r,
        label: ROUTE_LABELS[r] || `Đi tới ${r}`,
        title: src.title,
      });
      if (uniqueRoutes.length >= 2) break;
    }

    if (actionSteps.length === 0 && uniqueRoutes.length === 0) {
      return null;
    }

    return (
      <div className="agent-user-footer">
        {actionSteps.length > 0 && (
          <div className="agent-user-status">
            <SparklesIcon size={12} style={{ color: "#0f7985" }} />
            <span>
              {actionSteps
                .slice(0, 2)
                .map((s) => `${s.label}: ${s.summary}`)
                .join(" · ")}
            </span>
          </div>
        )}
        {uniqueRoutes.length > 0 && (
          <div className="agent-user-links">
            {uniqueRoutes.map((item) => (
              <button
                key={item.route}
                type="button"
                className="user-quick-link"
                title={item.title}
                onClick={() => navigate(item.route)}
              >
                <GuideIcon size={12} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Admin view: full collapsible technical Agent Trace + clean clickable citations
  const hasSteps = steps.length > 0;
  const hasSources = cleanedSources.length > 0;
  if (!hasSteps && !hasSources) return null;

  return (
    <div className="agent-trace-wrap">
      <button
        type="button"
        className="agent-trace-toggle"
        onClick={() => setExpanded((v) => !v)}
      >
        <SparklesIcon size={13} style={{ color: "#0f7985" }} />
        <span className="agent-trace-name">{trace.agentName}</span>
        <span className="agent-trace-meta">
          {hasSteps ? `${steps.length} bước thực thi` : ""}
          {hasSteps && hasSources ? " · " : ""}
          {hasSources ? `${cleanedSources.length} nguồn tài liệu` : ""}
          {trace.retrievalMode ? ` · ${trace.retrievalMode}` : ""}
        </span>
        <span className="agent-trace-caret">{expanded ? "▴" : "▾"}</span>
      </button>

      {expanded && hasSteps && (
        <div className="agent-trace-steps">
          {steps.map((step, idx) => (
            <div key={`${step.tool}-${idx}`} className="agent-trace-step">
              <span
                className={`step-dot ${step.status === "ok" ? "ok" : "err"}`}
              />
              <span className="step-label">{step.label}</span>
              <span className="step-summary">{step.summary}</span>
            </div>
          ))}
        </div>
      )}

      {hasSources && (
        <div className="agent-citations">
          <span className="citations-label">Nguồn hệ thống (Admin):</span>
          {cleanedSources.map((src) => (
            <button
              key={src.id}
              type="button"
              className="citation-chip"
              title={src.snippet || src.title}
              onClick={() => {
                if (src.cleanRoute) {
                  navigate(src.cleanRoute);
                }
              }}
            >
              <GuideIcon size={12} />
              <span className="citation-title">{src.title}</span>
              {src.cleanRoute && (
                <span className="citation-route">{src.cleanRoute}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
