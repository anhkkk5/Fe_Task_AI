import { Avatar, Button, Form, Input, Modal, Select, type FormInstance } from "antd";
import { CheckCircleFilled, LoadingOutlined } from "@ant-design/icons";
import type { TeamRole } from "../../../services/teamServices";

type InviteMemberModalProps = {
  open: boolean;
  form: FormInstance;
  inviting: boolean;
  lookupResult: { name: string; email: string; avatar?: string } | null;
  lookupLoading: boolean;
  lookupError: string | null;
  onEmailChange: (email: string) => void;
  onFinish: (values: { email: string; role: TeamRole }) => void;
  onCancel: () => void;
};

export default function InviteMemberModal({
  open,
  form,
  inviting,
  lookupResult,
  lookupLoading,
  lookupError,
  onEmailChange,
  onFinish,
  onCancel,
}: InviteMemberModalProps) {
  return (
    <Modal
      title="Mời thành viên"
      open={open}
      onCancel={onCancel}
      footer={null}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        style={{ marginTop: 8 }}
      >
        <Form.Item
          name="email"
          label="Email người được mời"
          rules={[
            {
              required: true,
              type: "email",
              message: "Vui lòng nhập email hợp lệ",
            },
          ]}
        >
          <Input
            placeholder="Ví dụ: baoawm1@gmail.com (không cần có tài khoản sẵn)"
            onChange={(e) => onEmailChange(e.target.value)}
            suffix={
              lookupLoading ? (
                <LoadingOutlined style={{ color: "var(--color-primary-blue)" }} />
              ) : null
            }
          />
        </Form.Item>

        {lookupResult && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 14px",
              background: "var(--color-very-light-blue)",
              borderRadius: 8,
              marginBottom: 16,
              border: "1px solid var(--color-lighter-blue)",
            }}
          >
            <Avatar
              src={lookupResult.avatar}
              size={40}
              style={{
                backgroundColor: "var(--color-primary-blue)",
                flexShrink: 0,
              }}
            >
              {!lookupResult.avatar &&
                lookupResult.name.slice(0, 2).toUpperCase()}
            </Avatar>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: "var(--color-text-primary)",
                }}
              >
                {lookupResult.name}
              </div>
              <div
                style={{ fontSize: 12, color: "var(--color-text-secondary)" }}
              >
                {lookupResult.email}
              </div>
            </div>
            <CheckCircleFilled
              style={{ color: "var(--color-success)", fontSize: 18 }}
            />
          </div>
        )}

        {lookupError && (
          <div
            style={{
              padding: "8px 12px",
              background: "#fffbe6",
              border: "1px solid #ffe58f",
              borderRadius: 6,
              fontSize: 13,
              color: "#ad6800",
              marginBottom: 16,
            }}
          >
            {lookupError}
          </div>
        )}

        <Form.Item name="role" label="Vai trò trong nhóm" initialValue="member">
          <Select>
            <Select.Option value="admin">
              👑 Trưởng nhóm (Leader / Admin) — Quản lý nhóm, phân chia công việc
            </Select.Option>
            <Select.Option value="member">
              👤 Thành viên (Member) — Nhận việc và làm việc
            </Select.Option>
            <Select.Option value="viewer">
              👁️ Người xem (Viewer) — Chỉ xem tiến độ công việc
            </Select.Option>
          </Select>
        </Form.Item>

        <div
          style={{
            fontSize: 12,
            color: "var(--color-text-secondary)",
            marginBottom: 16,
          }}
        >
          Lời mời sẽ được gửi qua email. Người được mời cần xác nhận để tham gia
          nhóm.
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <Button onClick={onCancel}>Huỷ</Button>
          <Button type="primary" htmlType="submit" loading={inviting}>
            Gửi lời mời
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
