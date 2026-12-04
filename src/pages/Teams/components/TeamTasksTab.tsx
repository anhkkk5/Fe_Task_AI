import {
  Avatar,
  Badge,
  Button,
  DatePicker,
  Empty,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  message,
} from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { Team, TeamMember } from "../../../services/teamServices";

type TeamTasksTabProps = {
  team: Team;
  membersById: Map<string, TeamMember>;
  filteredTasks: any[];
  taskKeyword: string;
  onTaskKeywordChange: (val: string) => void;
  taskStatusFilter: string;
  onTaskStatusFilterChange: (val: string) => void;
  taskAssigneeFilter: string;
  onTaskAssigneeFilterChange: (val: string) => void;
  taskReporterFilter: string;
  onTaskReporterFilterChange: (val: string) => void;
  taskStartRange: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null;
  onTaskStartRangeChange: (
    val: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
  ) => void;
  taskDeadlineRange: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null;
  onTaskDeadlineRangeChange: (
    val: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
  ) => void;
  canCreateTeamTask: boolean;
  onOpenCreateTaskModal: () => void;
  isTaskAssignee: (task: any) => boolean;
  canManageTask: (task: any) => boolean;
  canUpdateWorkflowStatus: () => boolean;
  deletingTaskId: string | null;
  onUpdateTaskStatus: (task: any, nextStatus: string) => void;
  onOpenCommentModal: (task: any) => void;
  onOpenEditTaskModal: (task: any) => void;
  onDeleteTask: (task: any) => void;
};

export default function TeamTasksTab({
  team,
  membersById,
  filteredTasks,
  taskKeyword,
  onTaskKeywordChange,
  taskStatusFilter,
  onTaskStatusFilterChange,
  taskAssigneeFilter,
  onTaskAssigneeFilterChange,
  taskReporterFilter,
  onTaskReporterFilterChange,
  taskStartRange,
  onTaskStartRangeChange,
  taskDeadlineRange,
  onTaskDeadlineRangeChange,
  canCreateTeamTask,
  onOpenCreateTaskModal,
  isTaskAssignee,
  canManageTask,
  canUpdateWorkflowStatus,
  deletingTaskId,
  onUpdateTaskStatus,
  onOpenCommentModal,
  onOpenEditTaskModal,
  onDeleteTask,
}: TeamTasksTabProps) {
  const taskColumns = [
    {
      title: "Công việc",
      dataIndex: "title",
      key: "title",
      render: (title: string, task: any) => (
        <div>
          <div style={{ fontWeight: 500 }}>{title}</div>
          {task.description && (
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              {task.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Người thực hiện",
      key: "assignee",
      render: (task: any) =>
        task.teamAssignment ? (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Avatar
              size="small"
              style={{ backgroundColor: "var(--color-primary-blue)" }}
            >
              {task.teamAssignment.assigneeName?.charAt(0)}
            </Avatar>
            <span style={{ fontSize: 13 }}>
              {task.teamAssignment.assigneeName}
            </span>
          </div>
        ) : (
          <span style={{ color: "var(--color-text-tertiary)", fontSize: 13 }}>
            Chưa phân công
          </span>
        ),
    },
    {
      title: "Người giao",
      key: "reporter",
      render: (task: any) => {
        const reporterId = String(task.teamAssignment?.assignedBy || "");
        const reporter = membersById.get(reporterId);
        return reporter ? reporter.name : "-";
      },
    },
    {
      title: "Lịch cá nhân",
      key: "personalSchedule",
      render: (task: any) => {
        if (!isTaskAssignee(task)) {
          return (
            <span style={{ color: "var(--color-text-tertiary)", fontSize: 12 }}>
              Riêng tư
            </span>
          );
        }

        const hasPersonalSchedule =
          Boolean(task?.scheduledTime?.start) || task?.status === "scheduled";
        return hasPersonalSchedule ? (
          <Badge status="processing" text="Đã lên lịch" />
        ) : (
          <Badge status="default" text="Chưa lên lịch" />
        );
      },
    },
    {
      title: "Trạng thái công việc",
      dataIndex: "status",
      key: "status",
      render: (s: string, task: any) => {
        const workflowStatus = s === "scheduled" ? "todo" : s;
        const map: Record<string, string> = {
          todo: "default",
          in_progress: "processing",
          completed: "success",
          cancelled: "error",
        };
        const labels: Record<string, string> = {
          todo: "Chờ",
          in_progress: "Đang làm",
          completed: "Hoàn thành",
          cancelled: "Huỷ",
        };

        if (!canUpdateWorkflowStatus()) {
          return (
            <Badge
              status={map[workflowStatus] as any}
              text={labels[workflowStatus] || workflowStatus}
            />
          );
        }

        return (
          <Select
            value={workflowStatus}
            size="small"
            style={{ width: 140 }}
            onChange={(nextStatus) => onUpdateTaskStatus(task, nextStatus)}
            options={[
              { value: "todo", label: "Chờ" },
              { value: "in_progress", label: "Đang làm" },
              { value: "completed", label: "Hoàn thành" },
              { value: "cancelled", label: "Huỷ" },
            ]}
          />
        );
      },
    },
    {
      title: "Ưu tiên",
      dataIndex: "priority",
      key: "priority",
      render: (p: string) => {
        const colors: Record<string, string> = {
          low: "default",
          medium: "blue",
          high: "orange",
          urgent: "red",
        };
        const labels: Record<string, string> = {
          low: "Thấp",
          medium: "Trung bình",
          high: "Cao",
          urgent: "Khẩn cấp",
        };
        return <Tag color={colors[p] || "blue"}>{labels[p] || p}</Tag>;
      },
    },
    {
      title: "Bắt đầu",
      key: "startAt",
      render: (task: any) =>
        task?.teamAssignment?.startAt || task?.scheduledTime?.start
          ? dayjs(
              task?.teamAssignment?.startAt || task?.scheduledTime?.start,
            ).format("DD/MM/YYYY HH:mm")
          : "-",
    },
    {
      title: "Deadline",
      key: "deadline",
      render: (task: any) =>
        task?.deadline ? dayjs(task.deadline).format("DD/MM/YYYY HH:mm") : "-",
    },
    {
      title: "Thao tác",
      key: "actions",
      render: (task: any) => {
        const canManage = canManageTask(task);

        return (
          <Space>
            <Button
              type="text"
              size="small"
              icon={<MessageOutlined />}
              onClick={() => onOpenCommentModal(task)}
            >
              Bình luận
            </Button>
            {canManage ? (
              <>
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => onOpenEditTaskModal(task)}
                >
                  Sửa
                </Button>
                <Popconfirm
                  title="Xóa công việc này?"
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => onDeleteTask(task)}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    loading={deletingTaskId === String(task._id || task.id)}
                  >
                    Xóa
                  </Button>
                </Popconfirm>
              </>
            ) : (
              <span
                style={{ color: "var(--color-text-tertiary)", fontSize: 12 }}
              >
                Chỉ người giao/owner được sửa/xóa
              </span>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <Space wrap>
          <Input
            placeholder="Tìm theo tên công việc"
            value={taskKeyword}
            onChange={(e) => onTaskKeywordChange(e.target.value)}
            style={{ width: 220 }}
          />
          <Select
            value={taskStatusFilter}
            onChange={onTaskStatusFilterChange}
            style={{ width: 150 }}
          >
            <Select.Option value="all">Tất cả trạng thái</Select.Option>
            <Select.Option value="todo">Chờ</Select.Option>
            <Select.Option value="in_progress">Đang làm</Select.Option>
            <Select.Option value="completed">Hoàn thành</Select.Option>
            <Select.Option value="cancelled">Huỷ</Select.Option>
          </Select>
          <Select
            value={taskAssigneeFilter}
            onChange={onTaskAssigneeFilterChange}
            style={{ width: 170 }}
          >
            <Select.Option value="all">Tất cả người làm</Select.Option>
            {team.members.map((m) => (
              <Select.Option key={m.userId} value={m.userId}>
                {m.name}
              </Select.Option>
            ))}
          </Select>
          <Select
            value={taskReporterFilter}
            onChange={onTaskReporterFilterChange}
            style={{ width: 170 }}
          >
            <Select.Option value="all">Tất cả người giao</Select.Option>
            {team.members.map((m) => (
              <Select.Option key={m.userId} value={m.userId}>
                {m.name}
              </Select.Option>
            ))}
          </Select>
          <DatePicker.RangePicker
            showTime
            value={taskStartRange as any}
            onChange={(value) => onTaskStartRangeChange(value as any)}
            format="DD/MM/YYYY HH:mm"
            placeholder={["Bắt đầu từ", "Bắt đầu đến"]}
          />
          <DatePicker.RangePicker
            showTime
            value={taskDeadlineRange as any}
            onChange={(value) => onTaskDeadlineRangeChange(value as any)}
            format="DD/MM/YYYY HH:mm"
            placeholder={["Deadline từ", "Deadline đến"]}
          />
        </Space>

        <Button
          type="primary"
          onClick={() => {
            if (!canCreateTeamTask) {
              message.warning("Viewer không thể tạo công việc nhóm");
              return;
            }
            onOpenCreateTaskModal();
          }}
        >
          Thêm công việc nhóm
        </Button>
      </div>

      <Table
        dataSource={filteredTasks}
        columns={taskColumns}
        rowKey="_id"
        size="middle"
        pagination={{ pageSize: 10 }}
        locale={{
          emptyText: (
            <Empty description="Chưa có công việc nào được phân công" />
          ),
        }}
      />
    </>
  );
}
