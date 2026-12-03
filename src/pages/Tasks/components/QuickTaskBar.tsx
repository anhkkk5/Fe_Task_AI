import React, { useMemo, useState } from "react";
import { Input, Button, Tag, App, Tooltip } from "antd";
import dayjs from "dayjs";
import { parseQuickTaskInput } from "../../../utils/quickTaskParser";
import { createTask } from "../../../services/taskServices";
import { aiSchedulePlan, saveAISchedule } from "../../../services/aiServices";
import {
  PlusIcon,
  SparklesIcon,
  ClockIcon,
  CalendarIcon,
} from "../../../components/Icons/AppIcons";

interface QuickTaskBarProps {
  onCreated: () => Promise<unknown> | void;
}

const PRIORITY_LABELS: Record<string, { text: string; color: string }> = {
  urgent: { text: "Khẩn cấp", color: "red" },
  high: { text: "Cao", color: "orange" },
  medium: { text: "Trung bình", color: "blue" },
  low: { text: "Thấp", color: "default" },
};

export const QuickTaskBar: React.FC<QuickTaskBarProps> = ({ onCreated }) => {
  const { message } = App.useApp();
  const [rawText, setRawText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [scheduling, setScheduling] = useState(false);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseQuickTaskInput(rawText);
  }, [rawText]);

  const buildPayload = () => {
    const p = parseQuickTaskInput(rawText);
    return {
      title: p.title,
      priority: p.priority,
      deadline: p.deadline?.toISOString(),
      estimatedDuration: p.estimatedDuration,
      tags: p.tags,
    };
  };

  const handleQuickCreate = async (autoSchedule: boolean) => {
    if (!rawText.trim()) {
      message.info("Nhập nhanh tên công việc trước nhé!");
      return;
    }

    const payload = buildPayload();
    if (!payload.title) return;

    if (autoSchedule) setScheduling(true);
    else setSubmitting(true);

    try {
      const created = await createTask(payload);
      const createdId = created?.task?._id || created?.task?.id;

      if (autoSchedule && createdId) {
        try {
          const plan = await aiSchedulePlan({
            taskIds: [createdId],
            startDate: dayjs().format("YYYY-MM-DD"),
          });
          const firstDay = (plan?.schedule || []).find(
            (d) => Array.isArray(d.tasks) && d.tasks.length > 0,
          );
          if (firstDay) {
            await saveAISchedule(plan);
            const firstSlot = firstDay.tasks[0];
            message.success(
              `Đã tạo & tự xếp "${payload.title}" vào ${firstSlot.suggestedTime} (${dayjs(firstDay.date).format("DD/MM")})`,
            );
          } else {
            message.warning(
              `Đã tạo "${payload.title}", nhưng chưa tìm được khe trống phù hợp để xếp tự động.`,
            );
          }
        } catch {
          message.warning(
            `Đã tạo "${payload.title}" thành công (bạn có thể bấm AI Tối ưu Lịch để xếp sau).`,
          );
        }
      } else {
        message.success(`Đã thêm nhanh "${payload.title}"`);
      }

      setRawText("");
      await onCreated();
    } catch (err: any) {
      message.error(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể tạo công việc",
      );
    } finally {
      setSubmitting(false);
      setScheduling(false);
    }
  };

  const busy = submitting || scheduling;

  return (
    <div className="quick-task-bar">
      <div className="quick-task-input-row">
        <Input
          size="large"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          onPressEnter={() => void handleQuickCreate(false)}
          disabled={busy}
          allowClear
          prefix={<PlusIcon size={17} style={{ color: "#0f7985" }} />}
          placeholder='Thêm nhanh 1 dòng... VD: "Ôn thi AWS 2h hạn T6 ưu tiên cao #hoc"'
          className="quick-task-input"
        />
        <div className="quick-task-actions">
          <Button
            size="large"
            loading={submitting}
            disabled={busy || !rawText.trim()}
            onClick={() => void handleQuickCreate(false)}
          >
            Thêm nhanh
          </Button>
          <Tooltip title="Tạo công việc và tự động xếp vào khe giờ trống tối ưu ngay lập tức">
            <Button
              size="large"
              type="primary"
              icon={<SparklesIcon size={15} />}
              loading={scheduling}
              disabled={busy || !rawText.trim()}
              onClick={() => void handleQuickCreate(true)}
            >
              Tạo & Xếp lịch
            </Button>
          </Tooltip>
        </div>
      </div>

      {parsed && (
        <div className="quick-task-preview">
          <span className="preview-label">Nhận diện tự động:</span>
          <Tag style={{ margin: 0 }}>{parsed.title}</Tag>
          {parsed.estimatedDuration ? (
            <Tag
              color="cyan"
              icon={<ClockIcon size={12} />}
              style={{
                margin: 0,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              {parsed.estimatedDuration} phút
            </Tag>
          ) : (
            <Tag style={{ margin: 0, color: "#64748b" }}>
              Thời lượng: AI tự ước lượng
            </Tag>
          )}
          {parsed.deadline && (
            <Tag
              color="geekblue"
              icon={<CalendarIcon size={12} />}
              style={{
                margin: 0,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              Hạn: {parsed.deadline.format("DD/MM HH:mm")}
            </Tag>
          )}
          {parsed.hasExplicitPriority && (
            <Tag
              color={PRIORITY_LABELS[parsed.priority]?.color}
              style={{ margin: 0 }}
            >
              Ưu tiên: {PRIORITY_LABELS[parsed.priority]?.text}
            </Tag>
          )}
          {parsed.tags.map((tag) => (
            <Tag key={tag} style={{ margin: 0 }}>
              #{tag}
            </Tag>
          ))}
        </div>
      )}
    </div>
  );
};
