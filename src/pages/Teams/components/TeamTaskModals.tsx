import { DatePicker, Form, Input, Modal, Select, type FormInstance } from "antd";
import type { Team } from "../../../services/teamServices";

type TeamTaskModalsProps = {
  team: Team;
  currentUser: any;
  currentUserId: string;
  createOpen: boolean;
  onCloseCreate: () => void;
  createForm: FormInstance;
  creatingTask: boolean;
  onCreateTask: (values: any) => void;
  editOpen: boolean;
  onCloseEdit: () => void;
  editForm: FormInstance;
  updatingTask: boolean;
  onEditTask: (values: any) => void;
};

const STATUS_OPTIONS = [
  { value: "todo", label: "Chờ" },
  { value: "in_progress", label: "Đang làm" },
  { value: "completed", label: "Hoàn thành" },
  { value: "cancelled", label: "Huỷ" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
];

export default function TeamTaskModals({
  team,
  currentUser,
  currentUserId,
  createOpen,
  onCloseCreate,
  createForm,
  creatingTask,
  onCreateTask,
  editOpen,
  onCloseEdit,
  editForm,
  updatingTask,
  onEditTask,
}: TeamTaskModalsProps) {
  const memberOptions = team.members.map((m) => ({
    value: m.userId,
    label: `${m.name} (${m.email})`,
  }));

  return (
    <>
      <Modal
        title="Tạo công việc nhóm"
        open={createOpen}
        onCancel={onCloseCreate}
        onOk={() => createForm.submit()}
        confirmLoading={creatingTask}
        okText="Tạo"
        cancelText="Huỷ"
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={onCreateTask}
          initialValues={{
            status: "todo",
            priority: "medium",
            assigneeId: currentUserId,
          }}
        >
          <Form.Item
            name="title"
            label="Tên công việc"
            rules={[{ required: true, message: "Vui lòng nhập tên công việc" }]}
          >
            <Input placeholder="Ví dụ: Chuẩn bị báo cáo sprint" />
          </Form.Item>

          <Form.Item name="description" label="Mô tả">
            <Input.TextArea
              rows={3}
              placeholder="Mô tả output mong đợi, phạm vi và tiêu chí hoàn thành"
            />
          </Form.Item>

          <Form.Item
            name="status"
            label="Trạng thái"
            rules={[{ required: true, message: "Vui lòng chọn trạng thái" }]}
          >
            <Select options={STATUS_OPTIONS} />
          </Form.Item>

          <Form.Item name="priority" label="Độ ưu tiên">
            <Select options={PRIORITY_OPTIONS} />
          </Form.Item>

          <Form.Item
            name="assigneeId"
            label="Người thực hiện"
            rules={[
              { required: true, message: "Vui lòng chọn người thực hiện" },
            ]}
          >
            <Select options={memberOptions} />
          </Form.Item>

          <Form.Item label="Người giao việc">
            <Input
              value={currentUser?.name || currentUser?.email || "Bạn"}
              disabled
            />
          </Form.Item>

          <Form.Item name="startAt" label="Thời gian bắt đầu">
            <DatePicker
              showTime
              style={{ width: "100%" }}
              format="DD/MM/YYYY HH:mm"
            />
          </Form.Item>

          <Form.Item name="deadline" label="Deadline">
            <DatePicker
              showTime
              style={{ width: "100%" }}
              format="DD/MM/YYYY HH:mm"
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Chỉnh sửa công việc nhóm"
        open={editOpen}
        onCancel={onCloseEdit}
        onOk={() => editForm.submit()}
        confirmLoading={updatingTask}
        okText="Lưu"
        cancelText="Huỷ"
      >
        <Form form={editForm} layout="vertical" onFinish={onEditTask}>
          <Form.Item
            name="title"
            label="Tên công việc"
            rules={[{ required: true, message: "Vui lòng nhập tên công việc" }]}
          >
            <Input />
          </Form.Item>

          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item name="status" label="Trạng thái">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>

          <Form.Item name="priority" label="Độ ưu tiên">
            <Select options={PRIORITY_OPTIONS} />
          </Form.Item>

          <Form.Item name="assigneeId" label="Người thực hiện">
            <Select options={memberOptions} />
          </Form.Item>

          <Form.Item name="startAt" label="Bắt đầu">
            <DatePicker
              showTime
              style={{ width: "100%" }}
              format="DD/MM/YYYY HH:mm"
            />
          </Form.Item>

          <Form.Item name="deadline" label="Deadline">
            <DatePicker
              showTime
              style={{ width: "100%" }}
              format="DD/MM/YYYY HH:mm"
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
