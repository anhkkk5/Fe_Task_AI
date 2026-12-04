import { describe, it, expect } from "vitest";
import dayjs from "dayjs";
import { parseQuickTaskInput } from "../quickTaskParser";

describe("parseQuickTaskInput", () => {
  // Thứ 5, 03/12/2026
  const fixedNow = dayjs("2026-12-03T10:00:00");

  it("nhận diện đầy đủ tiêu đề, thời lượng, hạn thứ trong tuần, ưu tiên và hashtag", () => {
    const result = parseQuickTaskInput(
      "Ôn thi AWS 2h hạn T6 ưu tiên cao #hoc #cloud",
      fixedNow,
    );

    expect(result.title).toBe("Ôn thi AWS");
    expect(result.estimatedDuration).toBe(120);
    expect(result.priority).toBe("high");
    expect(result.hasExplicitPriority).toBe(true);
    expect(result.deadline?.format("YYYY-MM-DD")).toBe("2026-12-04");
    expect(result.tags).toEqual(["hoc", "cloud"]);
  });

  it("hỗ trợ định dạng thời lượng 1h30, 90p và ngày mai + gấp", () => {
    const r1 = parseQuickTaskInput("Fix bug login 1h30 ngày mai gấp", fixedNow);
    expect(r1.title).toBe("Fix bug login");
    expect(r1.estimatedDuration).toBe(90);
    expect(r1.priority).toBe("urgent");
    expect(r1.deadline?.format("YYYY-MM-DD")).toBe("2026-12-04");

    const r2 = parseQuickTaskInput("Đọc tài liệu Redis 45 phút 10/12", fixedNow);
    expect(r2.title).toBe("Đọc tài liệu Redis");
    expect(r2.estimatedDuration).toBe(45);
    expect(r2.deadline?.format("YYYY-MM-DD")).toBe("2026-12-10");
  });

  it("phân biệt đúng mốc giờ trong ngày (tối nay 19h) với thời lượng (1h)", () => {
    const result = parseQuickTaskInput(
      "[E2E] Ôn tập báo cáo tối nay 19h 1h",
      fixedNow,
    );
    expect(result.title).toBe("[E2E] Ôn tập báo cáo");
    expect(result.estimatedDuration).toBe(60);
    expect(result.deadline?.format("YYYY-MM-DD HH:mm")).toBe(
      "2026-12-03 19:00",
    );
  });

  it("giữ nguyên tiêu đề và để trống thời lượng khi chỉ nhập câu đơn giản", () => {
    const result = parseQuickTaskInput("Viết báo cáo tuần", fixedNow);
    expect(result.title).toBe("Viết báo cáo tuần");
    expect(result.estimatedDuration).toBeUndefined();
    expect(result.priority).toBe("medium");
    expect(result.hasExplicitPriority).toBe(false);
    expect(result.deadline).toBeUndefined();
    expect(result.tags).toEqual([]);
  });
});
