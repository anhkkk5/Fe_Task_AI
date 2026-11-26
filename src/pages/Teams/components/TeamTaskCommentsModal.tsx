import { Button, Divider, Empty, Input, Modal, Spin } from "antd";
import type { TeamTaskComment } from "../../../services/teamServices";

type TeamTaskCommentsModalProps = {
  open: boolean;
  commentTask: any;
  commentText: string;
  onCommentTextChange: (val: string) => void;
  commentItems: TeamTaskComment[];
  commentLoading: boolean;
  commentSubmitting: boolean;
  onClose: () => void;
  onSubmitComment: () => void;
};

export default function TeamTaskCommentsModal({
  open,
  commentTask,
  commentText,
  onCommentTextChange,
  commentItems,
  commentLoading,
  commentSubmitting,
  onClose,
  onSubmitComment,
}: TeamTaskCommentsModalProps) {
  return (
    <Modal
      title={
        commentTask
          ? `Bình luận: ${commentTask.title}`
          : "Bình luận công việc"
      }
      open={open}
      onCancel={onClose}
      footer={null}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <Input.TextArea
          rows={3}
          placeholder="Nhập bình luận... (gợi ý mention: @email hoặc @tenkhongdau)"
          value={commentText}
          onChange={(e) => onCommentTextChange(e.target.value)}
          maxLength={2000}
          showCount
        />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            type="primary"
            onClick={onSubmitComment}
            loading={commentSubmitting}
          >
            Gửi bình luận
          </Button>
        </div>

        <Divider style={{ margin: "8px 0" }} />

        <Spin spinning={commentLoading}>
          {commentItems.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa có bình luận"
            />
          ) : (
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {commentItems.map((comment) => (
                <div
                  key={comment.id}
                  style={{
                    padding: "8px 10px",
                    border: "1px solid #e5e7eb",
                    borderRadius: 8,
                    marginBottom: 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color: "var(--color-text-secondary)",
                      marginBottom: 4,
                    }}
                  >
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      {comment.authorName}
                    </strong>
                    <span>
                      {new Date(comment.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>
                    {comment.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Spin>
      </div>
    </Modal>
  );
}
