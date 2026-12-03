import { useMemo, useState } from "react";
import dayjs from "dayjs";
import type { CalendarEvent, CalendarSessionTaskItem } from "../types";
import type { DailyRoutineItem } from "../../../services/routineServices";

const parseSuggestedDuration = (suggestedTime?: string): number => {
  if (!suggestedTime) return 60;
  const match = suggestedTime.match(
    /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/,
  );
  if (!match) return 60;

  const startMinutes = Number(match[1]) * 60 + Number(match[2]);
  const endMinutes = Number(match[3]) * 60 + Number(match[4]);
  const diff = endMinutes - startMinutes;
  return diff > 0 ? diff : 60;
};

type TimeInterval = { start: dayjs.Dayjs; end: dayjs.Dayjs };

const subtractIntervals = (
  base: TimeInterval,
  busyList: TimeInterval[],
): TimeInterval[] => {
  let slices: TimeInterval[] = [base];

  for (const busy of busyList) {
    const nextSlices: TimeInterval[] = [];
    for (const slice of slices) {
      if (
        busy.end.isBefore(slice.start) ||
        busy.start.isAfter(slice.end) ||
        busy.end.isSame(slice.start) ||
        busy.start.isSame(slice.end)
      ) {
        nextSlices.push(slice);
        continue;
      }
      if (busy.start.isAfter(slice.start)) {
        nextSlices.push({ start: slice.start, end: busy.start });
      }
      if (busy.end.isBefore(slice.end)) {
        nextSlices.push({ start: busy.end, end: slice.end });
      }
    }
    slices = nextSlices.filter((s) => s.end.diff(s.start, "minute") >= 15);
  }

  return slices;
};

export const useCalendarData = (
  tasks: any[],
  activeSchedule: any,
  routines: DailyRoutineItem[] = [],
  weekDays: dayjs.Dayjs[] = [],
) => {
  const [hiddenEventIds, setHiddenEventIds] = useState<Set<string>>(new Set());

  const events = useMemo<CalendarEvent[]>(() => {
    const aiTaskIdsInSchedule = new Set<string>();
    if (activeSchedule?.schedule) {
      for (const day of activeSchedule.schedule) {
        for (const task of day.tasks || []) {
          if (!task?.taskId) continue;
          aiTaskIdsInSchedule.add(String(task.taskId));
        }
      }
    }

    const taskIdsWithParent = new Set<string>();
    tasks.forEach((t: any) => {
      if (t?.parentTaskId) {
        taskIdsWithParent.add(String(t.parentTaskId));
      }
    });

    const taskEvents = tasks
      .filter((t: any) => t?.scheduledTime?.start && t?.scheduledTime?.end)
      .filter((t: any) => {
        const taskId = String(t._id || t.id);
        if (taskIdsWithParent.has(taskId)) return false;
        if (t.parentTaskId && t.scheduledTime?.aiPlanned) return false;

        const isLegacyTeamAutoSlot =
          !!t.teamAssignment &&
          !t.scheduledTime?.aiPlanned &&
          String(t.scheduledTime?.reason || "").toLowerCase() ===
            "team task start time";
        if (isLegacyTeamAutoSlot) return false;

        return true;
      })
      .map((t: any) => {
        const start = dayjs(t.scheduledTime.start);
        const end = dayjs(t.scheduledTime.end);
        const durationMinutes = Math.max(1, end.diff(start, "minute"));
        return {
          id: t._id || t.id,
          title: t.title,
          start,
          end,
          priority: t.priority || "medium",
          status: t.status,
          aiScheduled: !!t?.scheduledTime?.aiPlanned,
          reason: t?.scheduledTime?.reason,
          sessionTasks: [
            {
              title: t.title,
              minutes: durationMinutes,
              description: t.description,
            },
          ],
        };
      });

    const tasksById = new Map<string, any>();
    tasks.forEach((t: any) => {
      tasksById.set(String(t._id || t.id), t);
    });

    const aiEvents: CalendarEvent[] = [];
    const aiSessionRefs: Array<{
      sessionKey: string;
      eventId: string;
      scheduleId?: string;
      taskId: string;
      title: string;
      priority: "low" | "medium" | "high" | "urgent";
      status: string;
      reason?: string;
      sessionId?: string;
      start: dayjs.Dayjs;
      end: dayjs.Dayjs;
      durationMinutes: number;
      existingSessionTasks: CalendarSessionTaskItem[];
    }> = [];

    if (activeSchedule?.schedule) {
      for (const day of activeSchedule.schedule) {
        const date = dayjs(day.date);
        for (const task of day.tasks) {
          if (String(task.status ?? "") === "skipped") continue;
          const timeMatch = task.suggestedTime.match(
            /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/,
          );
          if (timeMatch) {
            const start = date
              .hour(parseInt(timeMatch[1], 10))
              .minute(parseInt(timeMatch[2], 10));
            const end = date
              .hour(parseInt(timeMatch[3], 10))
              .minute(parseInt(timeMatch[4], 10));
            const eventId = task.sessionId || `${task.taskId}_${day.date}`;
            const scheduleId =
              (task as any).scheduleId ||
              (activeSchedule as any)?.id ||
              (activeSchedule as any)?._id;
            const rawSessionTasks = Array.isArray((task as any).sessionTasks)
              ? ((task as any).sessionTasks as CalendarSessionTaskItem[])
              : [];
            const normalizedSessionTasks = rawSessionTasks
              .map((item) => ({
                title: String(item?.title || "").trim(),
                minutes: Math.max(1, Number(item?.minutes) || 0),
                description:
                  typeof item?.description === "string"
                    ? item.description
                    : undefined,
              }))
              .filter((item) => item.title);

            aiSessionRefs.push({
              sessionKey:
                task.sessionId ||
                `${day.date}_${task.taskId}_${task.suggestedTime}`,
              eventId,
              scheduleId,
              taskId: String(task.taskId),
              title: task.title,
              priority: ((task.priority as any) || "medium") as
                | "low"
                | "medium"
                | "high"
                | "urgent",
              status: task.status || "pending",
              reason: task.reason,
              sessionId: task.sessionId,
              start,
              end,
              durationMinutes: parseSuggestedDuration(task.suggestedTime),
              existingSessionTasks: normalizedSessionTasks,
            });
          }
        }
      }
    }

    const refsByTaskId = new Map<string, typeof aiSessionRefs>();
    aiSessionRefs.forEach((ref) => {
      const current = refsByTaskId.get(ref.taskId) || [];
      current.push(ref);
      refsByTaskId.set(ref.taskId, current);
    });

    const sessionItemsByKey: Record<string, CalendarSessionTaskItem[]> = {};

    refsByTaskId.forEach((refs, taskId) => {
      const sortedRefs = [...refs].sort(
        (a, b) => a.start.valueOf() - b.start.valueOf(),
      );
      const sourceTask = tasksById.get(taskId);
      const breakdown = Array.isArray(sourceTask?.aiBreakdown)
        ? sourceTask.aiBreakdown
        : [];

      if (!breakdown.length) return;

      let stepIndex = 0;
      let remainingStepMinutes = Math.max(
        1,
        Number(breakdown[0]?.estimatedDuration) || 30,
      );

      for (const session of sortedRefs) {
        let remainingSessionMinutes = Math.max(1, session.durationMinutes);
        const packedItems: CalendarSessionTaskItem[] = [];

        while (remainingSessionMinutes > 0 && stepIndex < breakdown.length) {
          const currentStep = breakdown[stepIndex];
          const assignedMinutes = Math.min(
            remainingSessionMinutes,
            remainingStepMinutes,
          );

          packedItems.push({
            title: currentStep.title,
            description: currentStep.description,
            minutes: assignedMinutes,
          });

          remainingSessionMinutes -= assignedMinutes;
          remainingStepMinutes -= assignedMinutes;

          if (remainingStepMinutes <= 0) {
            stepIndex += 1;
            remainingStepMinutes =
              stepIndex < breakdown.length
                ? Math.max(
                    1,
                    Number(breakdown[stepIndex]?.estimatedDuration) || 30,
                  )
                : 0;
          }
        }

        sessionItemsByKey[session.sessionKey] = packedItems;
      }

      if (stepIndex < breakdown.length && sortedRefs.length > 0) {
        const lastSessionKey = sortedRefs[sortedRefs.length - 1].sessionKey;
        const overflowItems = sessionItemsByKey[lastSessionKey] || [];

        while (stepIndex < breakdown.length) {
          const currentStep = breakdown[stepIndex];
          overflowItems.push({
            title: currentStep.title,
            description: currentStep.description,
            minutes: remainingStepMinutes,
          });
          stepIndex += 1;
          remainingStepMinutes =
            stepIndex < breakdown.length
              ? Math.max(
                  1,
                  Number(breakdown[stepIndex]?.estimatedDuration) || 30,
                )
              : 0;
        }

        sessionItemsByKey[lastSessionKey] = overflowItems;
      }
    });

    aiSessionRefs.forEach((ref) => {
      const packedSessionTasks = sessionItemsByKey[ref.sessionKey] || [];
      const sessionTasks =
        ref.existingSessionTasks.length > 0
          ? ref.existingSessionTasks
          : packedSessionTasks.length > 0
            ? packedSessionTasks
            : [{ title: ref.title, minutes: ref.durationMinutes }];
      aiEvents.push({
        id: ref.eventId,
        title: ref.title,
        start: ref.start,
        end: ref.end,
        priority: ref.priority,
        status: ref.status,
        aiScheduled: true,
        reason: ref.reason,
        scheduleId: ref.scheduleId,
        sessionId: ref.sessionId,
        sessionTasks,
      });
    });

    // Render Daily Routines (Lịch lặp lại hàng ngày từ 1 bản ghi duy nhất)
    const routineEvents: CalendarEvent[] = [];
    if (routines && routines.length > 0 && weekDays && weekDays.length > 0) {
      weekDays.forEach((day) => {
        // dayjs: 0=Chủ Nhật, 1=Thứ 2, ..., 6=Thứ 7
        // Quy ước của chúng ta: 1=Thứ 2, ..., 6=Thứ 7, 7=Chủ Nhật
        const dayNum = day.day() === 0 ? 7 : day.day();

        const dateStr = day.format("YYYY-MM-DD");
        const dayStart = day.clone().startOf("day");
        const dayEnd = day.clone().endOf("day");

        // Specific concrete tasks on this day
        const dayTasks = [...taskEvents, ...aiEvents].filter(
          (t) => t.start.isBefore(dayEnd) && t.end.isAfter(dayStart),
        );
        const busyIntervals: TimeInterval[] = dayTasks.map((t) => ({
          start: t.start,
          end: t.end,
        }));

        routines.forEach((routine) => {
          if (!routine.isActive) return;
          if (routine.excludedDates && routine.excludedDates.includes(dateStr)) return;
          const matchDay =
            !routine.daysOfWeek ||
            routine.daysOfWeek.length === 0 ||
            routine.daysOfWeek.includes(dayNum);
          if (matchDay) {
            const [startH, startM] = (routine.startTime || "00:00")
              .split(":")
              .map(Number);
            const [endH, endM] = (routine.endTime || "00:00")
              .split(":")
              .map(Number);

            const baseStart = day.clone().hour(startH).minute(startM).second(0);
            const baseEnd = day.clone().hour(endH).minute(endM).second(0);

            // Carve out any overlapping specific task from this background routine
            const availableSlices = subtractIntervals(
              { start: baseStart, end: baseEnd },
              busyIntervals,
            );

            availableSlices.forEach((slice, sliceIdx) => {
              const sliceMinutes = Math.max(
                1,
                slice.end.diff(slice.start, "minute"),
              );
              routineEvents.push({
                id: `routine-${routine._id}-${day.format("YYYY-MM-DD")}-${sliceIdx}`,
                routineId: routine._id,
                routineStartTime: routine.startTime,
                routineEndTime: routine.endTime,
                linkedTeamIds: (routine.linkedTeamIds || []).map((id) =>
                  String(id),
                ),
                title: routine.title,
                start: slice.start,
                end: slice.end,
                priority: "medium",
                status: "scheduled",
                color: routine.color || "#10b981",
                isRoutine: true,
                reason:
                  routine.description ||
                  "Lịch sinh hoạt lặp lại hàng ngày (tự động co giãn theo công việc)",
                sessionTasks: [
                  {
                    title: routine.title,
                    minutes: sliceMinutes,
                    description: routine.description,
                  },
                ],
              });
            });
          }
        });
      });
    }

    return [...taskEvents, ...aiEvents, ...routineEvents].filter(
      (e) => !hiddenEventIds.has(e.id),
    );
  }, [tasks, activeSchedule, routines, weekDays, hiddenEventIds]);

  const hideEvent = (id: string) => {
    setHiddenEventIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const unhideEvent = (id: string) => {
    setHiddenEventIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  return { events, hiddenEventIds, hideEvent, unhideEvent };
};
