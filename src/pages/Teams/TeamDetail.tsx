import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Tabs, Button, Spin, message, Tag, Form, Popconfirm } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
import {
  getTeam,
  type Team,
  type TeamRole,
  deleteTeam,
  inviteMember,
  listPendingInvites,
  revokeInvite,
  removeMember,
  getTeamBoard,
  createTeamTask,
  updateTeamTask,
  updateTeamTaskStatus,
  deleteTeamTask,
  lookupUserByEmail,
  updateMemberProfile,
  getTeamTaskComments,
  createTeamTaskComment,
  type TeamTaskComment,
} from "../../services/teamServices";
import {
  getCatalog,
  getIndustryInfo,
  type CatalogResponse,
  type IndustryInfo,
} from "../../services/catalogServices";
import { useMessenger } from "../../contexts/MessengerContext";
import { canManageByRole, roleColors, roleLabels } from "./constants";
import TeamMembersTab from "./components/TeamMembersTab";
import TeamTasksTab from "./components/TeamTasksTab";
import TeamTaskModals from "./components/TeamTaskModals";
import TeamTaskCommentsModal from "./components/TeamTaskCommentsModal";
import InviteMemberModal from "./components/InviteMemberModal";
import "./TeamDetail.scss";

export default function TeamDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { socket } = useMessenger();
  const currentUser = useSelector((s: any) => s.auth.user);
  const currentUserId =
    currentUser?._id || currentUser?.id || currentUser?.userId;

  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteForm] = Form.useForm();
  const [inviting, setInviting] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<any[]>([]);
  const [board, setBoard] = useState<any>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm] = Form.useForm();
  const [creatingTask, setCreatingTask] = useState(false);
  const [taskEditModalOpen, setTaskEditModalOpen] = useState(false);
  const [taskEditForm] = Form.useForm();
  const [editingTask, setEditingTask] = useState<any>(null);
  const [updatingTask, setUpdatingTask] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [deletingTeam, setDeletingTeam] = useState(false);
  const [taskKeyword, setTaskKeyword] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>("all");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState<string>("all");
  const [taskReporterFilter, setTaskReporterFilter] = useState<string>("all");
  const [taskStartRange, setTaskStartRange] = useState<
    [dayjs.Dayjs | null, dayjs.Dayjs | null] | null
  >(null);
  const [taskDeadlineRange, setTaskDeadlineRange] = useState<
    [dayjs.Dayjs | null, dayjs.Dayjs | null] | null
  >(null);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [commentTask, setCommentTask] = useState<any>(null);
  const [commentText, setCommentText] = useState("");
  const [commentItems, setCommentItems] = useState<TeamTaskComment[]>([]);
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [focusTaskIdFromQuery, setFocusTaskIdFromQuery] = useState<
    string | null
  >(null);
  const [lookupResult, setLookupResult] = useState<{
    name: string;
    email: string;
    avatar?: string;
  } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const myRole = team?.members.find((m) => m.userId === currentUserId)?.role;
  const isAdmin = canManageByRole(team?.teamType, myRole);
  const isOwner = team?.ownerId === currentUserId;
  const canCreateTeamTask = !!myRole && myRole !== "viewer";

  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  useEffect(() => {
    getCatalog()
      .then(setCatalog)
      .catch(() => {
        /* silent */
      });
  }, []);
  const industryInfo: IndustryInfo | null = catalog
    ? getIndustryInfo(catalog, team?.industry)
    : null;

  const loadTeam = async () => {
    try {
      setLoading(true);
      const [teamData, boardData] = await Promise.all([
        getTeam(id!),
        getTeamBoard(id!),
      ]);
      setTeam(teamData);
      setBoard(boardData);
      const myRoleInTeam = teamData.members.find(
        (m) => m.userId === currentUserId,
      )?.role;
      const canManageInvites = canManageByRole(teamData.teamType, myRoleInTeam);

      if (canManageInvites) {
        const invites = await listPendingInvites(id!);
        setPendingInvites(invites);
      }
    } catch {
      message.error("Không thể tải thông tin nhóm");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMemberProfile = async (
    memberId: string,
    patch: { position?: string | null; level?: string | null },
  ) => {
    try {
      const updated = await updateMemberProfile(id!, memberId, patch);
      setTeam(updated);
      message.success("Đã cập nhật vị trí / level");
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || "Không thể cập nhật vị trí / level",
      );
    }
  };

  const loadTaskComments = useCallback(
    async (taskId: string) => {
      try {
        setCommentLoading(true);
        const res = await getTeamTaskComments(id!, taskId);
        setCommentItems(res.items || []);
      } catch (err: any) {
        message.error(
          err?.response?.data?.message || "Không thể tải bình luận công việc",
        );
      } finally {
        setCommentLoading(false);
      }
    },
    [id],
  );

  const openCommentModal = useCallback(
    async (task: any) => {
      const taskId = String(task._id || task.id);
      setCommentTask(task);
      setCommentText("");
      setCommentModalOpen(true);
      await loadTaskComments(taskId);
    },
    [loadTaskComments],
  );

  const handleCreateComment = async () => {
    if (!commentTask) return;
    const content = commentText.trim();
    if (!content) {
      message.warning("Vui lòng nhập nội dung bình luận");
      return;
    }

    try {
      setCommentSubmitting(true);
      const taskId = String(commentTask._id || commentTask.id);
      await createTeamTaskComment(id!, taskId, content);
      setCommentText("");
      await loadTaskComments(taskId);
      message.success("Đã gửi bình luận");
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể gửi bình luận");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDeleteTeam = async () => {
    try {
      setDeletingTeam(true);
      await deleteTeam(id!);
      message.success("Đã xóa nhóm");
      navigate("/teams");
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể xóa nhóm");
    } finally {
      setDeletingTeam(false);
    }
  };

  const canManageTask = (task: any) => {
    const assignerId = String(task?.teamAssignment?.assignedBy || "");
    return Boolean(isOwner || assignerId === String(currentUserId));
  };

  const isTaskAssignee = (task: any) => {
    const assigneeId = String(task?.teamAssignment?.assigneeId || "");
    return assigneeId === String(currentUserId);
  };

  const canUpdateWorkflowStatus = () => true;

  const openEditTaskModal = (task: any) => {
    if (!canManageTask(task)) {
      message.warning(
        "Chỉ người giao việc hoặc owner mới có thể chỉnh sửa task",
      );
      return;
    }
    setEditingTask(task);
    taskEditForm.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority || "medium",
      assigneeId: task?.teamAssignment?.assigneeId,
      status: task.status === "scheduled" ? "todo" : task.status || "todo",
      startAt: task?.teamAssignment?.startAt
        ? dayjs(task.teamAssignment.startAt)
        : null,
      deadline: task?.deadline ? dayjs(task.deadline) : null,
    });
    setTaskEditModalOpen(true);
  };

  const handleEditTeamTask = async (values: any) => {
    if (!editingTask) return;

    try {
      setUpdatingTask(true);
      await updateTeamTask(id!, String(editingTask._id || editingTask.id), {
        title: values.title,
        description: values.description?.trim() || undefined,
        priority: values.priority,
        assigneeId: values.assigneeId,
        status: values.status,
        startAt: values.startAt?.toISOString(),
        deadline: values.deadline?.toISOString(),
      });
      message.success("Đã cập nhật công việc nhóm");
      setTaskEditModalOpen(false);
      setEditingTask(null);
      taskEditForm.resetFields();
      await loadTeam();
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || "Không thể cập nhật công việc",
      );
    } finally {
      setUpdatingTask(false);
    }
  };

  const handleUpdateTaskStatus = async (task: any, status: string) => {
    if (!canUpdateWorkflowStatus()) {
      message.warning("Bạn không có quyền cập nhật trạng thái task này");
      return;
    }

    try {
      await updateTeamTaskStatus(
        id!,
        String(task._id || task.id),
        status as "todo" | "in_progress" | "completed" | "cancelled",
      );
      message.success("Đã cập nhật trạng thái");
      await loadTeam();
    } catch (err: any) {
      message.error(
        err?.response?.data?.message || "Không thể cập nhật trạng thái",
      );
    }
  };

  const handleDeleteTask = async (task: any) => {
    const taskId = String(task._id || task.id);
    try {
      setDeletingTaskId(taskId);
      await deleteTeamTask(id!, taskId);
      message.success("Đã xóa công việc nhóm");
      await loadTeam();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể xóa công việc");
    } finally {
      setDeletingTaskId(null);
    }
  };

  const handleEmailChange = useCallback((email: string) => {
    setLookupResult(null);
    setLookupError(null);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    setLookupLoading(true);
    const timer = setTimeout(async () => {
      try {
        const user = await lookupUserByEmail(email);
        setLookupResult(user);
        setLookupError(null);
      } catch {
        setLookupResult(null);
        setLookupError(
          "Email này chưa có tài khoản trong hệ thống. Lời mời vẫn sẽ được gửi.",
        );
      } finally {
        setLookupLoading(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (id) loadTeam();
  }, [id]);

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    setFocusTaskIdFromQuery(query.get("taskId"));
  }, [location.search]);

  useEffect(() => {
    if (!socket || !id) return;

    const handleTeamTaskChanged = async (payload: {
      teamId?: string;
      actorId?: string;
    }) => {
      if (!payload?.teamId || String(payload.teamId) !== String(id)) return;
      if (
        payload.actorId &&
        String(payload.actorId) === String(currentUserId)
      ) {
        return;
      }

      try {
        const boardData = await getTeamBoard(id);
        setBoard(boardData);
      } catch {
        // silent fallback
      }
    };

    socket.on("team:task:changed", handleTeamTaskChanged);
    return () => {
      socket.off("team:task:changed", handleTeamTaskChanged);
    };
  }, [socket, id, currentUserId]);

  useEffect(() => {
    if (!focusTaskIdFromQuery || commentModalOpen) return;

    const tasks = board
      ? [
          ...(board.todo || []),
          ...(board.scheduled || []),
          ...(board.in_progress || []),
          ...(board.completed || []),
          ...(board.cancelled || []),
        ]
      : [];
    if (!tasks.length) return;

    const targetTask = tasks.find(
      (task: any) => String(task._id || task.id) === focusTaskIdFromQuery,
    );
    if (!targetTask) return;

    setFocusTaskIdFromQuery(null);
    void openCommentModal(targetTask);
  }, [board, focusTaskIdFromQuery, commentModalOpen, openCommentModal]);

  const handleCreateTeamTask = async (values: {
    title: string;
    description?: string;
    status: "todo" | "in_progress" | "completed" | "cancelled";
    priority?: "low" | "medium" | "high" | "urgent";
    assigneeId: string;
    startAt?: dayjs.Dayjs;
    deadline?: dayjs.Dayjs;
  }) => {
    try {
      setCreatingTask(true);
      await createTeamTask(id!, {
        title: values.title,
        description: values.description?.trim() || undefined,
        status: values.status,
        priority: values.priority,
        assigneeId: values.assigneeId,
        startAt: values.startAt?.toISOString(),
        deadline: values.deadline?.toISOString(),
      });
      message.success("Tạo công việc nhóm thành công");
      setTaskModalOpen(false);
      taskForm.resetFields();
      await loadTeam();
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể tạo công việc");
    } finally {
      setCreatingTask(false);
    }
  };

  const handleInvite = async (values: { email: string; role: TeamRole }) => {
    try {
      setInviting(true);
      await inviteMember(id!, values.email, values.role);
      message.success(`Đã gửi lời mời đến ${values.email}`);
      setInviteModal(false);
      inviteForm.resetFields();
      const invites = await listPendingInvites(id!);
      setPendingInvites(invites);
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể gửi lời mời");
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const updated = await removeMember(id!, memberId);
      setTeam(updated);
      message.success("Đã xóa thành viên");
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Không thể xóa thành viên");
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      await revokeInvite(id!, inviteId);
      setPendingInvites((prev) => prev.filter((i) => i._id !== inviteId));
      message.success("Đã thu hồi lời mời");
    } catch {
      message.error("Không thể thu hồi lời mời");
    }
  };

  if (loading)
    return (
      <div className="team-detail-loading">
        <Spin size="large" />
      </div>
    );
  if (!team) return <div>Team không tồn tại</div>;

  const allTasks = board
    ? [
        ...(board.todo || []),
        ...(board.scheduled || []),
        ...(board.in_progress || []),
        ...(board.completed || []),
        ...(board.cancelled || []),
      ]
    : [];

  const membersById = new Map(team.members.map((m) => [m.userId, m]));

  const filteredTasks = allTasks.filter((task: any) => {
    const matchesKeyword =
      !taskKeyword.trim() ||
      String(task.title || "")
        .toLowerCase()
        .includes(taskKeyword.trim().toLowerCase());

    const matchesStatus =
      taskStatusFilter === "all" || task.status === taskStatusFilter;

    const assigneeId = String(task.teamAssignment?.assigneeId || "");
    const matchesAssignee =
      taskAssigneeFilter === "all" || assigneeId === taskAssigneeFilter;

    const reporterId = String(task.teamAssignment?.assignedBy || "");
    const matchesReporter =
      taskReporterFilter === "all" || reporterId === taskReporterFilter;

    const taskStartRaw =
      task?.teamAssignment?.startAt || task?.scheduledTime?.start;
    const taskStart = taskStartRaw ? dayjs(taskStartRaw) : null;
    const matchesStartRange =
      !taskStartRange ||
      (!taskStartRange[0] && !taskStartRange[1]) ||
      (!!taskStart &&
        (!taskStartRange[0] || taskStart.isAfter(taskStartRange[0])) &&
        (!taskStartRange[1] || taskStart.isBefore(taskStartRange[1])));

    const taskDeadline = task?.deadline ? dayjs(task.deadline) : null;
    const matchesDeadlineRange =
      !taskDeadlineRange ||
      (!taskDeadlineRange[0] && !taskDeadlineRange[1]) ||
      (!!taskDeadline &&
        (!taskDeadlineRange[0] || taskDeadline.isAfter(taskDeadlineRange[0])) &&
        (!taskDeadlineRange[1] || taskDeadline.isBefore(taskDeadlineRange[1])));

    return (
      matchesKeyword &&
      matchesStatus &&
      matchesAssignee &&
      matchesReporter &&
      matchesStartRange &&
      matchesDeadlineRange
    );
  });

  return (
    <div className="team-detail-page">
      <div className="team-detail-main">
        <div className="team-detail-header">
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate("/teams")}
          >
            Quay lại
          </Button>
          <div className="team-title-section">
            <h2>{team.name}</h2>
            {team.description && <p>{team.description}</p>}
          </div>
          <div className="team-meta">
            <Tag color="blue">{team.members.length} thành viên</Tag>
            {myRole && (
              <Tag color={roleColors[myRole]}>{roleLabels[myRole]}</Tag>
            )}
            {isOwner && (
              <Popconfirm
                title="Xóa nhóm này?"
                description="Toàn bộ dữ liệu nhóm và công việc nhóm sẽ bị ẩn khỏi hệ thống."
                okText="Xóa nhóm"
                cancelText="Hủy"
                okButtonProps={{ danger: true, loading: deletingTeam }}
                onConfirm={handleDeleteTeam}
              >
                <Button danger size="small" loading={deletingTeam}>
                  Xóa nhóm
                </Button>
              </Popconfirm>
            )}
          </div>
        </div>

        <Tabs
          defaultActiveKey="members"
          items={[
            {
              key: "members",
              label: `Thành viên (${team.members.length})`,
              children: (
                <TeamMembersTab
                  team={team}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  catalog={catalog}
                  industryInfo={industryInfo}
                  pendingInvites={pendingInvites}
                  onOpenInviteModal={() => setInviteModal(true)}
                  onUpdateMemberProfile={handleUpdateMemberProfile}
                  onRemoveMember={handleRemoveMember}
                  onRevokeInvite={handleRevokeInvite}
                />
              ),
            },
            {
              key: "tasks",
              label: `Công việc (${allTasks.length})`,
              children: (
                <TeamTasksTab
                  team={team}
                  membersById={membersById}
                  filteredTasks={filteredTasks}
                  taskKeyword={taskKeyword}
                  onTaskKeywordChange={setTaskKeyword}
                  taskStatusFilter={taskStatusFilter}
                  onTaskStatusFilterChange={setTaskStatusFilter}
                  taskAssigneeFilter={taskAssigneeFilter}
                  onTaskAssigneeFilterChange={setTaskAssigneeFilter}
                  taskReporterFilter={taskReporterFilter}
                  onTaskReporterFilterChange={setTaskReporterFilter}
                  taskStartRange={taskStartRange}
                  onTaskStartRangeChange={setTaskStartRange}
                  taskDeadlineRange={taskDeadlineRange}
                  onTaskDeadlineRangeChange={setTaskDeadlineRange}
                  canCreateTeamTask={canCreateTeamTask}
                  onOpenCreateTaskModal={() => setTaskModalOpen(true)}
                  isTaskAssignee={isTaskAssignee}
                  canManageTask={canManageTask}
                  canUpdateWorkflowStatus={canUpdateWorkflowStatus}
                  deletingTaskId={deletingTaskId}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                  onOpenCommentModal={openCommentModal}
                  onOpenEditTaskModal={openEditTaskModal}
                  onDeleteTask={handleDeleteTask}
                />
              ),
            },
          ]}
        />
      </div>

      <TeamTaskModals
        team={team}
        currentUser={currentUser}
        currentUserId={currentUserId}
        createOpen={taskModalOpen}
        onCloseCreate={() => {
          setTaskModalOpen(false);
          taskForm.resetFields();
        }}
        createForm={taskForm}
        creatingTask={creatingTask}
        onCreateTask={handleCreateTeamTask}
        editOpen={taskEditModalOpen}
        onCloseEdit={() => {
          setTaskEditModalOpen(false);
          setEditingTask(null);
          taskEditForm.resetFields();
        }}
        editForm={taskEditForm}
        updatingTask={updatingTask}
        onEditTask={handleEditTeamTask}
      />

      <TeamTaskCommentsModal
        open={commentModalOpen}
        commentTask={commentTask}
        commentText={commentText}
        onCommentTextChange={setCommentText}
        commentItems={commentItems}
        commentLoading={commentLoading}
        commentSubmitting={commentSubmitting}
        onClose={() => {
          setCommentModalOpen(false);
          setCommentTask(null);
          setCommentText("");
          setCommentItems([]);
        }}
        onSubmitComment={handleCreateComment}
      />

      <InviteMemberModal
        open={inviteModal}
        form={inviteForm}
        inviting={inviting}
        lookupResult={lookupResult}
        lookupLoading={lookupLoading}
        lookupError={lookupError}
        onEmailChange={handleEmailChange}
        onFinish={handleInvite}
        onCancel={() => {
          setInviteModal(false);
          inviteForm.resetFields();
          setLookupResult(null);
          setLookupError(null);
        }}
      />
    </div>
  );
}
