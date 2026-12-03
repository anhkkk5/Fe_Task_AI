import React, { useEffect, useState } from "react";
import {
  Drawer,
  Button,
  Form,
  Input,
  Select,
  Tag,
  Spin,
  Empty,
  Popconfirm,
  Typography,
  message,
} from "antd";
import {
  listKbDocs,
  createKbDoc,
  deleteKbDoc,
  type KbDocSummary,
} from "../../../services/chatServices";
import {
  GuideIcon,
  PlusIcon,
  TrashIcon,
  SparklesIcon,
} from "../../../components/Icons/AppIcons";

const { Text } = Typography;

interface KnowledgeBaseDrawerProps {
  open: boolean;
  onClose: () => void;
}

const MODULE_OPTIONS = [
  { label: "Kiến trúc & Hệ thống", value: "system" },
  { label: "Công việc (/tasks)", value: "tasks" },
  { label: "Lịch & Routine (/calendar)", value: "calendar" },
  { label: "Nhóm (/teams)", value: "teams" },
  { label: "Thông báo (/notifications)", value: "notifications" },
  { label: "Chat AI & Hồ sơ (/chat)", value: "chat-and-profile" },
];

const MODULE_DEFAULT_ROUTE: Record<string, string> = {
  system: "/guide",
  tasks: "/tasks",
  calendar: "/calendar",
  teams: "/teams",
  notifications: "/notifications",
  "chat-and-profile": "/chat",
};

export const KnowledgeBaseDrawer: React.FC<KnowledgeBaseDrawerProps> = ({
  open,
  onClose,
}) => {
  const [docs, setDocs] = useState<KbDocSummary[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form] = Form.useForm();

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const res = await listKbDocs();
      setDocs(res.docs || []);
      setTotalChunks(res.totalChunks || 0);
    } catch {
      message.error("Không tải được Kho Tài Liệu Hệ Thống");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void fetchDocs();
    }
  }, [open]);

  const handleAddDoc = async () => {
    try {
      const values = await form.validateFields();
      setAdding(true);
      const moduleVal = values.module || "system";
      const res = await createKbDoc({
        title: values.title,
        module: moduleVal,
        route: MODULE_DEFAULT_ROUTE[moduleVal] || "/guide",
        content: values.content,
      });
      message.success(
        res.message || "Đã nạp tài liệu — Agent đã học ngay lập tức!",
      );
      form.resetFields();
      setShowForm(false);
      await fetchDocs();
    } catch (err: any) {
      if (err?.errorFields) return;
      message.error(
        err?.response?.data?.message || "Không thể nạp tài liệu mới",
      );
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteKbDoc(id);
      message.success("Đã xóa tài liệu tùy chỉnh");
      await fetchDocs();
    } catch {
      message.error("Không thể xóa tài liệu");
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={520}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <GuideIcon size={19} style={{ color: "#0f7985" }} />
          <span>Kho Tài Liệu Hệ Thống (Agent RAG)</span>
        </div>
      }
      extra={
        <Button
          type="primary"
          size="small"
          icon={<PlusIcon size={14} />}
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Đóng form" : "Dạy tài liệu mới"}
        </Button>
      }
    >
      <div
        style={{
          padding: "10px 12px",
          borderRadius: 10,
          background: "#f0fafb",
          border: "1px solid #ccecef",
          marginBottom: 16,
          fontSize: 13,
          color: "#134e54",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <SparklesIcon size={16} style={{ color: "#0f7985" }} />
        <span>
          Agent đang học <strong>{docs.length} tài liệu</strong> (
          <strong>{totalChunks} đoạn kiến thức</strong>) và tự động tra cứu
          Hybrid RAG (BM25 + Vector) trước khi trả lời.
        </span>
      </div>

      {showForm && (
        <div
          style={{
            padding: 14,
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            background: "#fafafa",
            marginBottom: 16,
          }}
        >
          <Form form={form} layout="vertical" initialValues={{ module: "system" }}>
            <Form.Item
              name="title"
              label="Tiêu đề tài liệu"
              rules={[{ required: true, message: "Nhập tiêu đề tài liệu" }]}
            >
              <Input placeholder="VD: Quy trình làm việc Sprint của Công ty A" />
            </Form.Item>
            <Form.Item name="module" label="Phân mục liên quan">
              <Select options={MODULE_OPTIONS} />
            </Form.Item>
            <Form.Item
              name="content"
              label="Nội dung tài liệu (hỗ trợ Markdown ## theo từng mục)"
              rules={[{ required: true, message: "Nhập nội dung để Agent học" }]}
            >
              <Input.TextArea
                rows={5}
                placeholder="VD:&#10;## Giờ họp Standup&#10;- Họp hàng ngày lúc 09:00 - 09:15 từ T2 đến T6.&#10;## Quy tắc review code&#10;- Mọi PR cần có ít nhất 1 reviewer..."
              />
            </Form.Item>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button onClick={() => setShowForm(false)}>Hủy</Button>
              <Button type="primary" loading={adding} onClick={handleAddDoc}>
                Lưu & Cho Agent học ngay
              </Button>
            </div>
          </Form>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: "center", padding: "32px 0" }}>
          <Spin />
        </div>
      ) : docs.length === 0 ? (
        <Empty description="Chưa có tài liệu nào" />
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {docs.map((doc) => (
            <div
              key={doc.id}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                background: "#fff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 14, color: "#0f172a" }}>
                  {doc.title}
                </div>
                {doc.source === "custom" && (
                  <Popconfirm
                    title="Xóa tài liệu này khỏi Agent?"
                    onConfirm={() => void handleDelete(doc.id)}
                    okText="Xóa"
                    cancelText="Hủy"
                  >
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<TrashIcon size={14} />}
                    />
                  </Popconfirm>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 6,
                  marginTop: 6,
                  marginBottom: 8,
                }}
              >
                <Tag
                  color={doc.source === "custom" ? "purple" : "cyan"}
                  style={{ margin: 0 }}
                >
                  {doc.source === "custom"
                    ? "Admin bổ sung (Toàn hệ thống)"
                    : "Tài liệu hệ thống"}
                </Tag>
                <Tag style={{ margin: 0 }}>{doc.module}</Tag>
                <Tag style={{ margin: 0 }}>{doc.chunksCount} đoạn</Tag>
                <Tag style={{ margin: 0 }}>{doc.route}</Tag>
              </div>

              <Text
                type="secondary"
                style={{
                  fontSize: 12.5,
                  whiteSpace: "pre-line",
                  display: "block",
                }}
              >
                {doc.preview}
                {doc.preview.length >= 275 ? "..." : ""}
              </Text>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
};
