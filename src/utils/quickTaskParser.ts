import dayjs, { type Dayjs } from "dayjs";

export interface ParsedQuickTask {
  title: string;
  estimatedDuration?: number;
  priority: "low" | "medium" | "high" | "urgent";
  deadline?: Dayjs;
  tags: string[];
  hasExplicitPriority: boolean;
}

const WEEKDAY_TOKENS: Array<{ regex: RegExp; targetDow: number }> = [
  // dayjs().day(): 0=CN, 1=T2, ..., 6=T7
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:chủ\s*nhật|chu\s*nhat|cn)(?![\p{L}\p{N}])/iu, targetDow: 0 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*2|thu\s*2|t2)(?![\p{L}\p{N}])/iu, targetDow: 1 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*3|thu\s*3|t3)(?![\p{L}\p{N}])/iu, targetDow: 2 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*4|thu\s*4|t4)(?![\p{L}\p{N}])/iu, targetDow: 3 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*5|thu\s*5|t5)(?![\p{L}\p{N}])/iu, targetDow: 4 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*6|thu\s*6|t6)(?![\p{L}\p{N}])/iu, targetDow: 5 },
  { regex: /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:thứ\s*7|thu\s*7|t7)(?![\p{L}\p{N}])/iu, targetDow: 6 },
];

const nextOccurrenceOfDow = (base: Dayjs, targetDow: number): Dayjs => {
  const currentDow = base.day();
  let diff = (targetDow - currentDow + 7) % 7;
  if (diff === 0) diff = 7;
  return base.add(diff, "day").hour(18).minute(0).second(0).millisecond(0);
};

/**
 * Parse câu nhập nhanh 1 dòng thành dữ liệu công việc có cấu trúc.
 * VD: "Ôn thi AWS 2h hạn T6 ưu tiên cao #hoc"
 *   -> { title: "Ôn thi AWS", estimatedDuration: 120, priority: "high", deadline: <T6 18:00>, tags: ["hoc"] }
 */
export function parseQuickTaskInput(
  rawInput: string,
  now: Dayjs = dayjs(),
): ParsedQuickTask {
  let text = String(rawInput || "").trim();
  const tags: string[] = [];

  // 1. Trích xuất #tag
  text = text.replace(/#([\p{L}\p{N}_-]+)/gu, (_m, tag) => {
    const clean = String(tag).trim();
    if (clean && !tags.includes(clean)) tags.push(clean);
    return " ";
  });

  // 2. Độ ưu tiên (dùng Unicode boundary cho tiếng Việt có dấu)
  let priority: ParsedQuickTask["priority"] = "medium";
  let hasExplicitPriority = false;
  const urgentRe =
    /(?<![\p{L}\p{N}])(?:ưu\s*tiên\s*)?(?:khẩn\s*cấp|khan\s*cap|rất\s*gấp|gấp|urgent)(?![\p{L}\p{N}])/iu;
  const highRe =
    /(?<![\p{L}\p{N}])(?:ưu\s*tiên\s*cao|uu\s*tien\s*cao|quan\s*trọng|quan\s*trong|priority\s*high|high)(?![\p{L}\p{N}])/iu;
  const lowRe =
    /(?<![\p{L}\p{N}])(?:ưu\s*tiên\s*thấp|uu\s*tien\s*thap|priority\s*low|low)(?![\p{L}\p{N}])/iu;

  if (urgentRe.test(text)) {
    priority = "urgent";
    hasExplicitPriority = true;
    text = text.replace(urgentRe, " ");
  } else if (highRe.test(text)) {
    priority = "high";
    hasExplicitPriority = true;
    text = text.replace(highRe, " ");
  } else if (lowRe.test(text)) {
    priority = "low";
    hasExplicitPriority = true;
    text = text.replace(lowRe, " ");
  }

  // 3a. Giờ cụ thể trong ngày (lúc 19h, tối nay 19h, 19:30, sáng 8h, 14h30)
  // Phải tách TRƯỚC thời lượng để "tối nay 19h 1h" không bị hiểu nhầm là thời lượng 19 giờ!
  let explicitTime: { hour: number; minute: number } | undefined;
  let impliedTodayFromPeriod = false;

  const clockWithContextRe =
    /(?<![\p{L}\p{N}])(?:(?:vào\s+)?(?:lúc|tối\s*nay|sáng\s*nay|chiều\s*nay|trưa\s*nay|tối|sáng|chiều|trưa)\s+)(\d{1,2})\s*(?:h|:)\s*(\d{2})?(?![\p{L}\p{N}])/iu;
  const ctxClockMatch = text.match(clockWithContextRe);
  if (ctxClockMatch) {
    let h = parseInt(ctxClockMatch[1], 10);
    const m = ctxClockMatch[2] ? parseInt(ctxClockMatch[2], 10) : 0;
    const prefixLower = ctxClockMatch[0].toLowerCase();
    if (/(?:tối|chiều)/.test(prefixLower) && h >= 1 && h <= 11) {
      h += 12;
    }
    if (/(?:nay)/.test(prefixLower)) {
      impliedTodayFromPeriod = true;
    }
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      explicitTime = { hour: h, minute: m };
      text = text.replace(ctxClockMatch[0], " ");
    }
  }

  if (!explicitTime) {
    // Dạng "19:30" hoặc "19h30" hoặc "19h" (7..23h) đứng độc lập — rõ ràng là mốc giờ trong ngày
    const standaloneClockRe =
      /(?<![\p{L}\p{N}])(\d{1,2}):(\d{2})(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])([7-9]|1\d|2[0-3])\s*h(?:\s*(\d{2}))?(?![\p{L}\p{N}])/iu;
    const clockMatch = text.match(standaloneClockRe);
    if (clockMatch) {
      const h = parseInt(clockMatch[1] || clockMatch[3], 10);
      const m = parseInt(clockMatch[2] || clockMatch[4] || "0", 10);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        explicitTime = { hour: h, minute: m };
        text = text.replace(clockMatch[0], " ");
      }
    }
  }

  // 3b. Thời lượng (1h30, 1.5h, 2 giờ, 2 tiếng, 90p, 45 phút, 30m)
  let estimatedDuration: number | undefined;
  const hmMatch = text.match(
    /(?<![\p{L}\p{N}])(\d+)\s*(?:h|giờ|gio|tiếng|tieng)\s*(\d{1,2})\s*(?:p|m|phút|phut)?(?![\p{L}\p{N}])/iu,
  );
  if (hmMatch) {
    const h = parseInt(hmMatch[1], 10);
    const m = parseInt(hmMatch[2], 10);
    if (h >= 0 && m >= 0 && h * 60 + m >= 5) {
      estimatedDuration = Math.min(1440, h * 60 + m);
      text = text.replace(hmMatch[0], " ");
    }
  }

  if (estimatedDuration === undefined) {
    const hourMatch = text.match(
      /(?<![\p{L}\p{N}])(\d+(?:[.,]\d+)?)\s*(?:h|giờ|gio|tiếng|tieng)(?![\p{L}\p{N}])/iu,
    );
    if (hourMatch) {
      const hours = parseFloat(hourMatch[1].replace(",", "."));
      if (Number.isFinite(hours) && hours > 0) {
        estimatedDuration = Math.min(1440, Math.max(15, Math.round(hours * 60)));
        text = text.replace(hourMatch[0], " ");
      }
    }
  }

  if (estimatedDuration === undefined) {
    const minMatch = text.match(
      /(?<![\p{L}\p{N}])(\d+)\s*(?:phút|phut|min|mins|p|m)(?![\p{L}\p{N}])/iu,
    );
    if (minMatch) {
      const mins = parseInt(minMatch[1], 10);
      if (Number.isFinite(mins) && mins >= 5) {
        estimatedDuration = Math.min(1440, mins);
        text = text.replace(minMatch[0], " ");
      }
    }
  }

  // 4. Hạn chót (ngày cụ thể dd/mm[/yyyy], hôm nay, tối nay, ngày mai, ngày kia, T2..CN)
  let deadline: Dayjs | undefined;

  const dateMatch = text.match(
    /(?<![\p{L}\p{N}])(?:hạn\s+|trước\s+|ngày\s+)?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?![\p{L}\p{N}])/iu,
  );
  if (dateMatch) {
    const day = parseInt(dateMatch[1], 10);
    const month = parseInt(dateMatch[2], 10);
    const rawYear = dateMatch[3] ? parseInt(dateMatch[3], 10) : now.year();
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      let candidate = dayjs(new Date(year, month - 1, day, 18, 0, 0, 0));
      if (!dateMatch[3] && candidate.isBefore(now.startOf("day"))) {
        candidate = candidate.add(1, "year");
      }
      if (candidate.isValid()) {
        deadline = candidate;
        text = text.replace(dateMatch[0], " ");
      }
    }
  }

  if (!deadline) {
  const todayRe =
    /(?<![\p{L}\p{N}])(?:(?<!gia\s)hạn\s+)?(?:hôm\s*nay|hom\s*nay|tối\s*nay|toi\s*nay|sáng\s*nay|chiều\s*nay|today)(?![\p{L}\p{N}])/iu;
    const tomorrowRe =
      /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:ngày\s*mai|ngay\s*mai|mai|tomorrow)(?![\p{L}\p{N}])/iu;
    const dayAfterRe = /(?<![\p{L}\p{N}])(?:hạn\s+)?(?:ngày\s*kia|ngay\s*kia)(?![\p{L}\p{N}])/iu;

    if (todayRe.test(text)) {
      deadline = now.hour(22).minute(0).second(0).millisecond(0);
      text = text.replace(todayRe, " ");
    } else if (tomorrowRe.test(text)) {
      deadline = now.add(1, "day").hour(18).minute(0).second(0).millisecond(0);
      text = text.replace(tomorrowRe, " ");
    } else if (dayAfterRe.test(text)) {
      deadline = now.add(2, "day").hour(18).minute(0).second(0).millisecond(0);
      text = text.replace(dayAfterRe, " ");
    } else {
      for (const token of WEEKDAY_TOKENS) {
        if (token.regex.test(text)) {
          deadline = nextOccurrenceOfDow(now, token.targetDow);
          text = text.replace(token.regex, " ");
          break;
        }
      }
    }
  }

  if (explicitTime) {
    const base = deadline ?? (impliedTodayFromPeriod ? now : now);
    deadline = base
      .hour(explicitTime.hour)
      .minute(explicitTime.minute)
      .second(0)
      .millisecond(0);
  }

  // Dọn khoảng trắng & từ "hạn" thừa ở cuối (không cắt chữ "hạn" trong cụm "gia hạn")
  const cleanTitle = text
    .replace(/(?<![\p{L}\p{N}])(?:(?<!gia\s)hạn|trước|ưu\s*tiên)\s*$/iu, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return {
    title: cleanTitle || rawInput.trim(),
    estimatedDuration,
    priority,
    deadline,
    tags,
    hasExplicitPriority,
  };
}
