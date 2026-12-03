import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { AgentTrace } from "../../../services/chatServices";
import { GuideIcon, SparklesIcon } from "../../../components/Icons/AppIcons";

interface AgentTracePanelProps {
  trace?: AgentTrace;
}

export const AgentTracePanel: React.FC<AgentTracePanelProps> = ({ trace }) => {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  if (!trace) return null;

  const hasSteps = Array.isArray(trace.steps) && trace.steps.length > 0;
  const hasSources = Array.isArray(trace.sources) && trace.sources.length > 0;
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
          {hasSteps ? `${trace.steps.length} bước thực thi` : ""}
          {hasSteps && hasSources ? " · " : ""}
          {hasSources ? `${trace.sources.length} nguồn tài liệu` : ""}
          {trace.retrievalMode ? ` · ${trace.retrievalMode}` : ""}
        </span>
        <span className="agent-trace-caret">{expanded ? "▴" : "▾"}</span>
      </button>

      {expanded && hasSteps && (
        <div className="agent-trace-steps">
          {trace.steps.map((step, idx) => (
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
          <span className="citations-label">Nguồn hệ thống:</span>
          {trace.sources.map((src) => (
            <button
              key={src.id}
              type="button"
              className="citation-chip"
              title={src.snippet || src.title}
              onClick={() => {
                if (src.route && src.route.startsWith("/")) {
                  navigate(src.route);
                }
              }}
            >
              <GuideIcon size={12} />
              <span className="citation-title">{src.title}</span>
              {src.route && <span className="citation-route">{src.route}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
