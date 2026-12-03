import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getConversations,
  getConversationMessages,
  sendChatMessage,
  getOrCreateConversationByParent,
  deleteConversation,
  renameConversation,
  applyCalendarAction,
} from "../chatServices";

vi.mock("../../utils/axios/request", () => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
  getAccessToken: vi.fn(() => "mock-token"),
}));

describe("Chat Services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should call getConversations with correct URL", async () => {
    const { get } = await import("../../utils/axios/request");
    await getConversations();
    expect(get).toHaveBeenCalledWith("/ai/conversations");
  });

  it("should call getConversationMessages with correct URL", async () => {
    const { get } = await import("../../utils/axios/request");
    await getConversationMessages("conv-123");
    expect(get).toHaveBeenCalledWith("/ai/conversations/conv-123");
  });

  it("should call sendChatMessage with payload and 60s timeout", async () => {
    const { post } = await import("../../utils/axios/request");
    const payload = { message: "Hello", currentPage: "/tasks" };
    await sendChatMessage(payload);
    expect(post).toHaveBeenCalledWith("/ai/chat", payload, { timeout: 60000 });
  });

  it("should call getOrCreateConversationByParent with encoded params", async () => {
    const { get } = await import("../../utils/axios/request");
    await getOrCreateConversationByParent("task-1", "My Task");
    expect(get).toHaveBeenCalledWith(
      "/ai/conversations/by-parent/task-1?title=My%20Task",
    );
  });

  it("should call deleteConversation with correct URL", async () => {
    const { del } = await import("../../utils/axios/request");
    await deleteConversation("conv-123");
    expect(del).toHaveBeenCalledWith("/ai/conversations/conv-123");
  });

  it("should call renameConversation with correct data", async () => {
    const { patch } = await import("../../utils/axios/request");
    await renameConversation("conv-123", "Updated Title");
    expect(patch).toHaveBeenCalledWith("/ai/conversations/conv-123", {
      title: "Updated Title",
    });
  });

  it("should call applyCalendarAction with correct payload", async () => {
    const { post } = await import("../../utils/axios/request");
    const payload = { targetDate: "2026-11-27", actions: [] };
    await applyCalendarAction(payload);
    expect(post).toHaveBeenCalledWith("/ai/apply-calendar-action", payload);
  });
});
