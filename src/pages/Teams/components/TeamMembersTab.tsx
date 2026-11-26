import { Avatar, Button, Popconfirm, Select, Table, Tag } from "antd";
import { DeleteOutlined, UserAddOutlined } from "@ant-design/icons";
import type { Team, TeamMember, TeamRole } from "../../../services/teamServices";
import type { CatalogResponse, IndustryInfo } from "../../../services/catalogServices";
import { roleColors, roleLabels } from "../constants";

type TeamMembersTabProps = {
  team: Team;
  currentUserId: string;
  isAdmin: boolean;
  catalog: CatalogResponse | null;
  industryInfo: IndustryInfo | null;
  pendingInvites: any[];
  onOpenInviteModal: () => void;
  onUpdateMemberProfile: (
    memberId: string,
    patch: { position?: string | null; level?: string | null },
  ) => void;
  onRemoveMember: (memberId: string) => void;
  onRevokeInvite: (inviteId: string) => void;
};

export default function TeamMembersTab({
  team,
  currentUserId,
  isAdmin,
  catalog,
  industryInfo,
  pendingInvites,
  onOpenInviteModal,
  onUpdateMemberProfile,
  onRemoveMember,
  onRevokeInvite,
}: TeamMembersTabProps) {
  const memberColumns = [
    {
      title: "Thành viên",
      key: "member",
      render: (m: TeamMember) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar
            src={m.avatar}
            style={{ backgroundColor: "var(--color-primary-blue)" }}
          >
            {!m.avatar && m.name.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 500 }}>{m.name}</div>
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              {m.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Role",
      key: "role",
      render: (m: TeamMember) => (
        <Tag color={roleColors[m.role]}>{roleLabels[m.role]}</Tag>
      ),
    },
    {
      title: "Vị trí",
      key: "position",
      render: (m: TeamMember) => {
        const canEdit = isAdmin || m.userId === currentUserId;
        const positionLabel =
          industryInfo?.positions.find((p) => p.code === m.position)?.label ||
          m.position ||
          "-";
        if (!team?.industry) {
          return (
            <span style={{ color: "var(--color-text-secondary)" }}>
              Team chưa chọn ngành
            </span>
          );
        }
        if (!canEdit) {
          return <span>{positionLabel}</span>;
        }
        return (
          <Select
            size="small"
            style={{ minWidth: 160 }}
            allowClear
            value={m.position || undefined}
            placeholder="Chọn vị trí"
            onChange={(val) =>
              onUpdateMemberProfile(m.userId, {
                position: val || null,
              })
            }
            options={(industryInfo?.positions || []).map((p) => ({
              label: p.label,
              value: p.code,
            }))}
          />
        );
      },
    },
    {
      title: "Level",
      key: "level",
      render: (m: TeamMember) => {
        const canEdit = isAdmin || m.userId === currentUserId;
        const industryLevels = industryInfo?.levels || [];
        const levelLabel =
          industryLevels.find((l) => l.code === m.level)?.label ||
          catalog?.levels.find((l) => l.code === m.level)?.label ||
          m.level ||
          "-";
        if (!team?.industry) return <span>-</span>;
        if (!canEdit) return <span>{levelLabel}</span>;
        const availableLevels = industryInfo?.availableLevels || [];
        const levelOptions =
          industryLevels.length > 0
            ? industryLevels.map((l) => ({ label: l.label, value: l.code }))
            : availableLevels.map((code) => {
                const info = catalog?.levels.find((l) => l.code === code);
                return { label: info?.label || code, value: code };
              });
        return (
          <Select
            size="small"
            style={{ minWidth: 130 }}
            allowClear
            value={m.level || undefined}
            placeholder="Chọn level"
            onChange={(val) =>
              onUpdateMemberProfile(m.userId, {
                level: val || null,
              })
            }
            options={levelOptions}
          />
        );
      },
    },
    {
      title: "Tham gia",
      key: "joinedAt",
      render: (m: TeamMember) =>
        new Date(m.joinedAt).toLocaleDateString("vi-VN"),
    },
    ...(isAdmin
      ? [
          {
            title: "",
            key: "actions",
            render: (m: TeamMember) =>
              m.role !== "owner" ? (
                <Popconfirm
                  title="Xóa thành viên này?"
                  onConfirm={() => onRemoveMember(m.userId)}
                  okText="Xóa"
                  cancelText="Huỷ"
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                  />
                </Popconfirm>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <div>
      {isAdmin && (
        <div
          style={{
            marginBottom: 16,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            onClick={onOpenInviteModal}
          >
            Mời thành viên
          </Button>
        </div>
      )}
      <Table
        dataSource={team.members}
        columns={memberColumns}
        rowKey="userId"
        pagination={false}
        size="middle"
      />
      {pendingInvites.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4
            style={{
              marginBottom: 12,
              color: "var(--color-text-secondary)",
            }}
          >
            Lời mời đang chờ ({pendingInvites.length})
          </h4>
          <Table
            dataSource={pendingInvites}
            rowKey="_id"
            size="small"
            pagination={false}
            columns={[
              { title: "Email", dataIndex: "email" },
              {
                title: "Role",
                dataIndex: "role",
                render: (r: TeamRole) => (
                  <Tag color={roleColors[r]}>{roleLabels[r]}</Tag>
                ),
              },
              {
                title: "Hết hạn",
                dataIndex: "expiresAt",
                render: (d: string) =>
                  new Date(d).toLocaleDateString("vi-VN"),
              },
              {
                title: "",
                render: (inv: any) => (
                  <Popconfirm
                    title="Thu hồi lời mời?"
                    onConfirm={() => onRevokeInvite(inv._id)}
                    okText="Thu hồi"
                    cancelText="Huỷ"
                  >
                    <Button type="text" danger size="small">
                      Thu hồi
                    </Button>
                  </Popconfirm>
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
