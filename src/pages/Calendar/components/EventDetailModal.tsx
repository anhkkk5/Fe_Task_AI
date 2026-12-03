import React, { useState, useEffect, useMemo } from "react";
import {
  Modal,
  Button,
  Space,
  TimePicker,
  Select,
  Tag,
  Checkbox,
  Spin,
  Empty,
  Divider,
  Typography,
  message,
} from "antd";
import {
  TeamOutlined,
  CalendarOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { CalendarEvent } from "../types";
import { useNavigate } from "react-router-dom";
import { listTeams, type Team } from "../../../services/teamServices";
import {
  getRoutineTeamTasks,
  scheduleTeamTasksInRoutine,
  type RoutineTeamTaskItem,
} from "../../../services/routineServices";

const { Text } = Typography;

const PRIORITY_META: Record<string, { label: string; color: string }> = {
  urgent: { label: "Khẩn cấp", color: "red" },
  high: { label: "Cao", color: "orange" },
  medium: { label: "Trung bình", color: "blue" },
  low: { label: "Thấp", color: "default" },
};

interface EventDetailModalProps {
  event: CalendarEvent | null;
  open: boolean;
  weekStartDate?: string;
  onCancel: () => void;
  onSaveTime: (
    event: CalendarEvent,
    start: dayjs.Dayjs,
    end: dayjs.Dayjs,
    extra?: { linkedTeamIds?: string[] },
  ) => Promise<void>;
  onDelete: (event: CalendarEvent) => Promise<void>;
  onAfterTeamSchedule?: () => Promise<void> | void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  open,
  weekStartDate,
  onCancel,
  onSaveTime,
  onDelete,
  onAfterTeamSchedule,
}) => {
  const navigate = useNavigate();
  const [savingEventTime, setSavingEventTime] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);
  const [editEventStart, setEditEventStart] = useState<dayjs.Dayjs | null>(
    null,
  );
  const [editEventEnd, setEditEventEnd] = useState<dayjs.Dayjs | null>(null);

  // Routine -> Multi-Team & Weekly Sprint state
  const [teams, setTeams] = useState<Team[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [teamTasks, setTeamTasks] = useState<RoutineTeamTaskItem[]>([]);
  const [overdueCount, setOverdueCount] = useState(0);
  const [loadingTeamTasks, setLoadingTeamTasks] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [schedulingSprint, setSchedulingSprint] = useState(false);

  const isRoutine = Boolean(event?.isRoutine && event?.routineId);

  useEffect(() => {
    if (event && open) {
      if (isRoutine && event.routineStartTime && event.routineEndTime) {
        const [sh, sm] = event.routineStartTime.split(":").map(Number);
        const [eh, em] = event.routineEndTime.split(":").map(Number);
        setEditEventStart(event.start.clone().hour(sh || 0).minute(sm || 0));
        setEditEventEnd(event.end.clone().hour(eh || 0).minute(em || 0));
      } else {
        setEditEventStart(event.start);
        setEditEventEnd(event.end);
      }

      if (isRoutine) {
        setSelectedTeamIds(event.linkedTeamIds || []);
        setLoadingTeams(true);
        listTeams()
          .then((res) => setTeams(Array.isArray(res) ? res : []))
          .catch(() => setTeams([]))
          .finally(() => setLoadingTeams(false));
      } else {
        setSelectedTeamIds([]);
        setTeamTasks([]);
        setOverdueCount(0);
        setSelectedTaskIds([]);
      }
    }
  }, [event, open, isRoutine]);

  // Tải danh sách công việc của tôi khi chọn / thay đổi nhóm
  useEffect(() => {
    if (!open || !isRoutine || !event?.routineId) return;
    if (selectedTeamIds.length === 0) {
      setTeamTasks([]);
      setOverdueCount(0);
      setSelectedTaskIds([]);
      return;
    }

    let cancelled = false;
    setLoadingTeamTasks(true);
    getRoutineTeamTasks(event.routineId, selectedTeamIds)
      .then((res) => {
        if (cancelled) return;
        const items = res.tasks || [];
        setTeamTasks(items);
        setOverdueCount(res.overdueCount || 0);
        setSelectedTaskIds(
          items
            .filter((t) => t.status !== "completed" && t.status !== "cancelled")
            .map((t) => t.id),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setTeamTasks([]);
          setOverdueCount(0);
          setSelectedTaskIds([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTeamTasks(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, isRoutine, event?.routineId, selectedTeamIds]);

  const activeTeamTasks = useMemo(
    () =>
      teamTasks.filter(
        (t) => t.status !== "completed" && t.status !== "cancelled",
      ),
    [teamTasks],
  );

  const handleSave = async () => {
    if (!event) return;
    if (!editEventStart || !editEventEnd) {
      message.error("Vui lòng chọn thời gian bắt đầu và kết thúc");
      return;
    }

    const start = event.start
      .clone()
      .hour(editEventStart.hour())
      .minute(editEventStart.minute())
      .second(0);
    const end = event.end
      .clone()
      .hour(editEventEnd.hour())
      .minute(editEventEnd.minute())
      .second(0);

    if (!end.isAfter(start)) {
      message.error("Giờ kết thúc phải sau giờ bắt đầu");
      return;
    }

    setSavingEventTime(true);
    try {
      await onSaveTime(
        event,
        start,
        end,
        isRoutine ? { linkedTeamIds: selectedTeamIds } : undefined,
      );
    } finally {
      setSavingEventTime(false);
    }
  };

  const handleDelete = async () => {
    if (!event) return;
    setDeletingEvent(true);
    try {
      await onDelete(event);
    } finally {
      setDeletingEvent(false);
    }
  };

  const handleScheduleWeeklySprint = async () => {
    if (!event?.routineId) return;
    if (selectedTeamIds.length === 0) {
      message.warning("Vui lòng chọn ít nhất 1 nhóm để xếp công việc.");
      return;
    }
    if (selectedTaskIds.length === 0) {
      message.warning("Vui lòng chọn ít nhất 1 công việc để sắp xếp.");
      return;
    }

    setSchedulingSprint(true);
    try {
      const res = await scheduleTeamTasksInRoutine(event.routineId, {
        weekStartDate,
        teamIds: selectedTeamIds,
        taskIds: selectedTaskIds,
        breakMinutes: 15,
      });
      message.success(
        res.message ||
          `Đã phân bổ đều ${res.scheduled.length} công việc nhóm vào tuần này.`,
      );
      if (onAfterTeamSchedule) {
        await onAfterTeamSchedule();
      }
      onCancel();
    } catch (err: any) {
      message.error(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể xếp lịch công việc nhóm",
      );
    } finally {
      setSchedulingSprint(false);
    }
  };

  const toggleTaskSelect = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      width={isRoutine ? 620 : 480}
      title={
        <Space size={8}>
          <span>{event?.title || "Sự kiện"}</span>
          {isRoutine && <Tag color="orange">Khung giờ hàng ngày</Tag>}
        </Space>
      }
      footer={
        <Space wrap>
          {event && !event.sessionId && !isRoutine && (
            <Button
              onClick={() => {
                onCancel();
                navigate(`/tasks?task=${event.id}`);
              }}
            >
              Mở task
            </Button>
          )}
          <Button type="primary" loading={savingEventTime} onClick={handleSave}>
            {isRoutine ? "Lưu khung giờ" : "Lưu thời gian"}
          </Button>
          <Button danger loading={deletingEvent} onClick={handleDelete}>
            Xóa
          </Button>
          <Button onClick={onCancel}>Đóng</Button>
        </Space>
      }
    >
      {event && (
        <div>
          <div>
            <strong>Thời gian:</strong>{" "}
            {isRoutine && event.routineStartTime && event.routineEndTime
              ? `${event.routineStartTime} - ${event.routineEndTime}`
              : `${event.start.format("HH:mm")} - ${event.end.format("HH:mm")}`}
          </div>

          <div style={{ marginTop: 12 }}>
            <Space>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Bắt đầu</div>
                <TimePicker
                  value={editEventStart}
                  onChange={setEditEventStart}
                  format="HH:mm"
                  minuteStep={5}
                  allowClear={false}
                />
              </div>
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Kết thúc</div>
                <TimePicker
                  value={editEventEnd}
                  onChange={setEditEventEnd}
                  format="HH:mm"
                  minuteStep={5}
                  allowClear={false}
                />
              </div>
            </Space>
          </div>

          {isRoutine ? (
            <>
              <Divider style={{ margin: "16px 0 12px" }} />
              <div>
                <div
                  style={{
                    fontWeight: 600,
                    marginBottom: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <TeamOutlined />
                  <span>Nhóm được phép xếp việc trong khung giờ này</span>
                </div>
                <Text
                  type="secondary"
                  style={{ fontSize: 12, display: "block", marginBottom: 8 }}
                >
                  Chọn 1 hoặc nhiều nhóm. Công việc của bạn trong các nhóm này
                  sẽ được xếp lồng vào khung giờ này và chia đều các ngày trong
                  tuần (Sprint tuần).
                </Text>
                <Select
                  mode="multiple"
                  allowClear
                  loading={loadingTeams}
                  style={{ width: "100%" }}
                  placeholder="Chọn một hoặc nhiều nhóm..."
                  value={selectedTeamIds}
                  onChange={setSelectedTeamIds}
                  options={teams.map((t) => ({
                    label: t.name,
                    value: t.id,
                  }))}
                />
              </div>

              {selectedTeamIds.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>
                      Công việc của tôi ({activeTeamTasks.length})
                    </span>
                    <Button
                      type="primary"
                      size="small"
                      icon={<ThunderboltOutlined />}
                      loading={schedulingSprint}
                      disabled={selectedTaskIds.length === 0}
                      onClick={handleScheduleWeeklySprint}
                    >
                      Xếp đều tuần này ({selectedTaskIds.length})
                    </Button>
                  </div>

                  {loadingTeamTasks ? (
                    <div style={{ textAlign: "center", padding: "16px 0" }}>
                      <Spin size="small" />
                    </div>
                  ) : activeTeamTasks.length === 0 ? (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={
                        overdueCount > 0
                          ? `Không có công việc còn hạn (đã ẩn ${overdueCount} công việc quá hạn)`
                          : "Bạn chưa có công việc còn hạn nào trong các nhóm đã chọn"
                      }
                      style={{ margin: "12px 0" }}
                    />
                  ) : (
                    <>
                      {overdueCount > 0 && (
                        <Text
                          type="secondary"
                          style={{
                            fontSize: 12,
                            display: "block",
                            marginBottom: 6,
                          }}
                        >
                          Đã tự động ẩn {overdueCount} công việc quá hạn.
                        </Text>
                      )}
                      <div
                      style={{
                        maxHeight: 240,
                        overflowY: "auto",
                        border: "1px solid #f0f0f0",
                        borderRadius: 8,
                        padding: 8,
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      {activeTeamTasks.map((task) => {
                        const pMeta =
                          PRIORITY_META[task.priority] || PRIORITY_META.medium;
                        const checked = selectedTaskIds.includes(task.id);
                        return (
                          <div
                            key={task.id}
                            onClick={() => toggleTaskSelect(task.id)}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 8,
                              padding: "8px 10px",
                              borderRadius: 6,
                              background: checked ? "#f0fafb" : "#fafafa",
                              border: checked
                                ? "1px solid #b5e3e8"
                                : "1px solid #f0f0f0",
                              cursor: "pointer",
                            }}
                          >
                            <Checkbox
                              checked={checked}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => toggleTaskSelect(task.id)}
                              style={{ marginTop: 2 }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 500,
                                  fontSize: 13,
                                  lineHeight: 1.35,
                                }}
                              >
                                {task.title}
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 4,
                                  marginTop: 4,
                                  alignItems: "center",
                                }}
                              >
                                <Tag color="cyan" style={{ margin: 0 }}>
                                  {task.teamName}
                                </Tag>
                                <Tag color={pMeta.color} style={{ margin: 0 }}>
                                  {pMeta.label}
                                </Tag>
                                <Tag style={{ margin: 0 }}>
                                  {task.estimatedDuration} phút
                                </Tag>
                                {task.deadline && (
                                  <Text
                                    type="secondary"
                                    style={{ fontSize: 11 }}
                                  >
                                    Hạn: {dayjs(task.deadline).format("DD/MM")}
                                  </Text>
                                )}
                                {task.scheduledTime && (
                                  <Tag
                                    icon={<CalendarOutlined />}
                                    color="green"
                                    style={{ margin: 0 }}
                                  >
                                    {dayjs(task.scheduledTime.start).format(
                                      "DD/MM HH:mm",
                                    )}
                                  </Tag>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>
                Nhiệm vụ trong phiên
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                {(event.sessionTasks && event.sessionTasks.length > 0
                  ? event.sessionTasks
                  : [
                      {
                        title: event.title,
                        minutes: Math.max(
                          1,
                          event.end.diff(event.start, "minute"),
                        ),
                      },
                    ]
                ).map((item, index) => (
                  <div key={`${item.title}-${index}`} style={{ fontSize: 13 }}>
                    • {item.title}
                    {item.minutes ? ` (${item.minutes} phút)` : ""}
                    {item.description ? ` - ${item.description}` : ""}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
