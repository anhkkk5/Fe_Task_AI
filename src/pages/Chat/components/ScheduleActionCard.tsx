import React, { useState } from "react";
import { Button, Checkbox, Tag, message } from "antd";
import {
  CalendarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SwapOutlined,
  ThunderboltOutlined,
  ClockCircleOutlined,
  CheckOutlined,
} from "@ant-design/icons";
import {
  applyCalendarAction,
  type ScheduleActionPayload,
  type ScheduleActionItem,
} from "../../../services/chatServices";
import "./ScheduleActionCard.scss";

interface ScheduleActionCardProps {
  action: ScheduleActionPayload;
  onApplied?: () => void;
}

const buildIsoIfClock = (
  targetDate: string | undefined,
  raw: unknown,
): string | undefined => {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const val = raw.trim();
  if (val.includes("T")) return val;
  if (targetDate && /^\d{1,2}:\d{2}$/.test(val)) {
    const [h, m] = val.split(":");
    return `${targetDate}T${h.padStart(2, "0")}:${m}:00+07:00`;
  }
  return val;
};

/**
 * Chuẩn hóa `actions` từ LLM (hỗ trợ cả dạng Array chuẩn lẫn dạng Object
 * `{ cancel_routine, replace, create_event }` mà một số model đôi khi sinh ra)
 * để tuyệt đối không bao giờ crash trang /chat.
 */
export const normalizeScheduleActions = (
  rawActions: unknown,
  targetDate?: string,
): ScheduleActionItem[] => {
  const out: ScheduleActionItem[] = [];

  const pushOne = (item: any, fallbackAction?: ScheduleActionItem["action"]) => {
    if (!item) return;
    if (typeof item === "string") {
      if (fallbackAction === "cancel_routine") {
        out.push({
          action: "cancel_routine",
          routineId: /^[a-f0-9]{24}$/i.test(item) ? item : undefined,
          title: /^[a-f0-9]{24}$/i.test(item) ? "Thói quen trong khung giờ này" : item,
          checked: true,
        });
      }
      return;
    }
    if (typeof item !== "object") return;

    const actionType = (item.action || fallbackAction || "create_event") as ScheduleActionItem["action"];
    const startTime = item.startTime || item.start_time;
    const endTime = item.endTime || item.end_time;
    const start = buildIsoIfClock(targetDate, item.start ?? startTime);
    const end = buildIsoIfClock(targetDate, item.end ?? endTime);
    const time =
      item.time ||
      (startTime && endTime ? `${startTime} - ${endTime}` : undefined);

    out.push({
      ...item,
      action: actionType,
      title: item.title || item.eventTitle || item.newTitle || item.oldTitle || "Sự kiện",
      newTitle: item.newTitle || item.eventTitle || item.title,
      oldTitle: item.oldTitle || item.replaceTitle,
      start,
      end,
      time,
      checked: item.checked !== false,
    });
  };

  if (Array.isArray(rawActions)) {
    for (const item of rawActions) pushOne(item);
    return out;
  }

  if (rawActions && typeof rawActions === "object") {
    const obj = rawActions as Record<string, unknown>;
    const knownKeys: Array<ScheduleActionItem["action"]> = [
      "cancel_routine",
      "replace",
      "create_event",
      "create",
    ];
    for (const key of knownKeys) {
      const val = obj[key];
      if (!val) continue;
      if (Array.isArray(val)) {
        for (const entry of val) pushOne(entry, key);
      } else {
        pushOne(val, key);
      }
    }
  }

  return out;
};

export const ScheduleActionCard: React.FC<ScheduleActionCardProps> = ({
  action,
  onApplied,
}) => {
  const [items, setItems] = useState<ScheduleActionItem[]>(() =>
    normalizeScheduleActions(action?.actions, action?.targetDate),
  );
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);

  if (items.length === 0) return null;

  const toggleItem = (index: number) => {
    if (applied) return;
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleApply = async () => {
    if (loading || applied) return;
    const selectedItems = items.filter((i) => i.checked);
    if (selectedItems.length === 0) {
      message.warning("Vui lòng chọn ít nhất 1 mục để áp dụng lên lịch!");
      return;
    }

    setLoading(true);
    try {
      const res = await applyCalendarAction({
        targetDate: action.targetDate,
        actions: selectedItems,
      });

      if (res.success) {
        setApplied(true);
        message.success(res.message || "Đã áp dụng lên lịch trình thành công!");

        // Dispatch events so Calendar and Tasks update instantly
        window.dispatchEvent(
          new CustomEvent("ai-tasks-created", {
            detail: { count: res.appliedCount },
          })
        );
        window.dispatchEvent(
          new CustomEvent("calendar-updated", {
            detail: { date: action.targetDate },
          })
        );

        onApplied?.();
      } else {
        message.error(res.message || "Áp dụng thất bại, vui lòng thử lại!");
      }
    } catch (err: any) {
      message.error(err?.message || "Có lỗi xảy ra khi cập nhật lịch!");
    } finally {
      setLoading(false);
    }
  };

  const renderBadge = (item: ScheduleActionItem) => {
    switch (item.action) {
      case "cancel_routine":
        return (
          <Tag color="error" className="action-tag cancel-tag">
            <CloseCircleOutlined /> Bỏ thói quen
          </Tag>
        );
      case "replace":
        return (
          <Tag color="warning" className="action-tag replace-tag">
            <SwapOutlined /> Thay thế
          </Tag>
        );
      case "create_event":
      case "create":
        if (item.taskId) {
          return (
            <Tag color="processing" className="action-tag task-tag">
              <ThunderboltOutlined /> Nhặt task tồn
            </Tag>
          );
        }
        return (
          <Tag color="success" className="action-tag create-tag">
            <CalendarOutlined /> Lên lịch mới
          </Tag>
        );
      default:
        return (
          <Tag color="default" className="action-tag">
            <ClockCircleOutlined /> Lịch trình
          </Tag>
        );
    }
  };

  const selectedCount = items.filter((i) => i.checked).length;

  return (
    <div className={`schedule-action-card ${applied ? "is-applied" : ""}`}>
      {/* Header */}
      <div className="card-header">
        <div className="header-left">
          <div className="header-icon-wrap">
            <CalendarOutlined className="header-icon" />
          </div>
          <div className="header-titles">
            <div className="card-title">
              Điều phối Lịch trình & Thói quen
              {action.targetDayVi && (
                <span className="target-day-badge">{action.targetDayVi}</span>
              )}
            </div>
            {action.summary && (
              <div className="card-summary">{action.summary}</div>
            )}
          </div>
        </div>
        {applied && (
          <div className="applied-pill">
            <CheckCircleOutlined /> Đã áp dụng
          </div>
        )}
      </div>

      {/* Items list */}
      <div className="card-items-list">
        {items.map((item, index) => {
          const isCancel = item.action === "cancel_routine";
          const isReplace = item.action === "replace";

          return (
            <div
              key={index}
              className={`action-item ${item.checked ? "checked" : "unchecked"} ${
                isCancel ? "is-cancel" : ""
              }`}
              onClick={() => toggleItem(index)}
            >
              <div className="item-checkbox-wrap" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={item.checked}
                  disabled={applied}
                  onChange={() => toggleItem(index)}
                />
              </div>

              <div className="item-content">
                <div className="item-top-row">
                  {renderBadge(item)}
                  {item.time && (
                    <span className="item-time">
                      <ClockCircleOutlined /> {item.time}
                    </span>
                  )}
                </div>

                <div className="item-main-row">
                  {isReplace ? (
                    <div className="replace-titles">
                      {item.oldTitle && (
                        <span className="old-title-strike">{item.oldTitle}</span>
                      )}
                      <span className="arrow-sep">➔</span>
                      <span className="new-title-strong">
                        {item.newTitle || item.title}
                      </span>
                    </div>
                  ) : isCancel ? (
                    <div className="cancel-title">
                      <span className="cancelled-text">{item.title}</span>
                      {item.reason && (
                        <span className="item-reason">({item.reason})</span>
                      )}
                    </div>
                  ) : (
                    <div className="normal-title">
                      <span className="title-text">{item.title}</span>
                      {item.reason && (
                        <span className="item-reason">— {item.reason}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="card-footer">
        <div className="footer-status">
          {applied ? (
            <span className="status-text success">
              <CheckOutlined /> Lịch trình đã được cập nhật vào Calendar của bạn.
            </span>
          ) : (
            <span className="status-text">
              Đã chọn <strong>{selectedCount}</strong> / {items.length} mục
            </span>
          )}
        </div>

        <div className="footer-actions">
          {applied ? (
            <Button
              type="primary"
              className="apply-btn applied"
              icon={<CheckCircleOutlined />}
              disabled
            >
              Đã lên lịch thành công
            </Button>
          ) : (
            <Button
              type="primary"
              className="apply-btn"
              icon={<ThunderboltOutlined />}
              loading={loading}
              onClick={handleApply}
              disabled={selectedCount === 0}
            >
              ✨ Áp dụng lên lịch ngay
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
