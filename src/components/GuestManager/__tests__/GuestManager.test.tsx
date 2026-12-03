import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import GuestManager from "../GuestManager";
import * as requestUtils from "../../../utils/axios/request";

vi.mock("../../../utils/axios/request", () => ({
  get: vi.fn(),
  post: vi.fn(),
  del: vi.fn(),
  patch: vi.fn(),
}));

describe("GuestManager Component", () => {
  const mockEventId = "event123";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requestUtils.get).mockResolvedValue({
      success: true,
      data: { guests: [] },
    });
  });

  it("should render GuestManager component with heading and input", async () => {
    render(<GuestManager eventId={mockEventId} />);
    await waitFor(() => {
      expect(screen.getAllByText("Guests (0)").length).toBeGreaterThan(0);
    });
    expect(
      screen.getByPlaceholderText("Enter email address..."),
    ).toBeInTheDocument();
  });

  it("should load existing guests on mount", async () => {
    const mockGuests = [
      {
        _id: "guest1",
        eventId: mockEventId,
        email: "john@example.com",
        name: "John Doe",
        avatar: "https://example.com/avatar.jpg",
        permission: "view_guest_list" as const,
      },
    ];

    vi.mocked(requestUtils.get).mockResolvedValueOnce({
      success: true,
      data: { guests: mockGuests },
    });

    render(<GuestManager eventId={mockEventId} />);

    await waitFor(() => {
      expect(screen.getAllByText("Guests (1)").length).toBeGreaterThan(0);
    });
  });

  it("should display empty state when no guests", async () => {
    render(<GuestManager eventId={mockEventId} />);

    await waitFor(() => {
      expect(screen.getByText("No guests added yet")).toBeInTheDocument();
    });
  });

  it("should handle read-only mode", async () => {
    render(<GuestManager eventId={mockEventId} readOnly={true} />);
    await waitFor(() => {
      expect(screen.getAllByText("Guests (0)").length).toBeGreaterThan(0);
    });
    expect(
      screen.queryByPlaceholderText("Enter email address..."),
    ).not.toBeInTheDocument();
  });

  it("should call onGuestAdded callback when guest is added", async () => {
    const onGuestAdded = vi.fn();
    const mockGuest = {
      _id: "guest1",
      eventId: mockEventId,
      email: "john@example.com",
      name: "john",
      permission: "view_guest_list" as const,
    };

    vi.mocked(requestUtils.get)
      .mockResolvedValueOnce({ success: true, data: { guests: [] } })
      .mockResolvedValueOnce({ success: true, data: { contacts: [] } });

    vi.mocked(requestUtils.post).mockResolvedValueOnce({
      success: true,
      data: mockGuest,
    });

    render(<GuestManager eventId={mockEventId} onGuestAdded={onGuestAdded} />);

    const input = await screen.findByPlaceholderText("Enter email address...");
    fireEvent.change(input, { target: { value: "john@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /add/i }));

    await waitFor(() => {
      expect(onGuestAdded).toHaveBeenCalledWith(mockGuest);
    });
  });
});
