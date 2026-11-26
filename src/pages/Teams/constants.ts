import type { TeamRole } from "../../services/teamServices";

export const roleColors: Record<TeamRole, string> = {
  owner: "gold",
  admin: "blue",
  student_leader: "geekblue",
  lecturer_leader: "purple",
  member: "default",
  viewer: "default",
};

export const roleLabels: Record<TeamRole, string> = {
  owner: "Trưởng nhóm (Owner)",
  admin: "Trưởng nhóm",
  student_leader: "Trưởng nhóm",
  lecturer_leader: "Cố vấn / GV",
  member: "Thành viên",
  viewer: "Người xem",
};

export const ALL_MANAGER_ROLES: TeamRole[] = [
  "owner",
  "admin",
  "student_leader",
  "lecturer_leader",
];

export function canManageByRole(
  _teamType: "student" | "company" | undefined,
  role: TeamRole | undefined,
): boolean {
  if (!role) return false;
  return ALL_MANAGER_ROLES.includes(role);
}
