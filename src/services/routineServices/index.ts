import { get, post, put, del } from "../../utils/axios/request";

export interface DailyRoutineItem {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  daysOfWeek: number[]; // 1=T2, ..., 7=CN
  category?: string;
  color?: string;
  allowTaskOverlap?: boolean;
  linkedTeamIds?: string[];
  isActive: boolean;
  excludedDates?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface RoutineTeamTaskItem {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: "low" | "medium" | "high" | "urgent";
  deadline: string | null;
  estimatedDuration: number;
  teamId: string;
  teamName: string;
  scheduledTime: {
    start: string;
    end: string;
    reason?: string;
  } | null;
}

export interface CreateRoutinePayload {
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  daysOfWeek: number[];
  category?: string;
  color?: string;
  allowTaskOverlap?: boolean;
  linkedTeamIds?: string[];
}

export interface UpdateRoutinePayload {
  title?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  daysOfWeek?: number[];
  category?: string;
  color?: string;
  allowTaskOverlap?: boolean;
  linkedTeamIds?: string[];
  isActive?: boolean;
}

export const getRoutines = async (): Promise<{ routines: DailyRoutineItem[] }> => {
  return get("/routines");
};

export const createRoutine = async (
  payload: CreateRoutinePayload
): Promise<{ routine: DailyRoutineItem; message: string }> => {
  return post("/routines", payload);
};

export const updateRoutine = async (
  id: string,
  payload: UpdateRoutinePayload
): Promise<{ routine: DailyRoutineItem; message: string }> => {
  return put(`/routines/${id}`, payload);
};

export const deleteRoutine = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  return del(`/routines/${id}`);
};

export const seedDefaultRoutines = async (): Promise<{
  routines: DailyRoutineItem[];
  message: string;
}> => {
  return post("/routines/seed", {});
};

export const clearAllRoutines = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  return del("/routines/clear-all");
};

export const getRoutineTeamTasks = async (
  routineId: string,
  teamIds?: string[],
): Promise<{
  routineId: string;
  linkedTeamIds: string[];
  teams: Array<{ id: string; name: string }>;
  tasks: RoutineTeamTaskItem[];
  overdueCount?: number;
}> => {
  const query =
    teamIds && teamIds.length > 0
      ? `?teamIds=${encodeURIComponent(teamIds.join(","))}`
      : "";
  return get(`/routines/${routineId}/team-tasks${query}`);
};

export const scheduleTeamTasksInRoutine = async (
  routineId: string,
  payload: {
    weekStartDate?: string;
    teamIds?: string[];
    taskIds?: string[];
    breakMinutes?: number;
  },
): Promise<{
  scheduled: Array<{
    id: string;
    title: string;
    teamName: string;
    date: string;
    start: string;
    end: string;
    durationMinutes: number;
  }>;
  unscheduled: Array<{ id: string; title: string; reason: string }>;
  daySummary: Array<{
    date: string;
    taskCount: number;
    assignedMinutes: number;
  }>;
  message: string;
}> => {
  return post(`/routines/${routineId}/schedule-team-tasks`, payload);
};
