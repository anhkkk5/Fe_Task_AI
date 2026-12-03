import React from "react";

export interface AppIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  strokeWidth?: number;
}

const baseProps = (
  size: number,
  strokeWidth: number,
  className?: string,
  style?: React.CSSProperties,
) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: className ? `app-icon ${className}` : "app-icon",
  style: { display: "inline-block", verticalAlign: "middle", flexShrink: 0, ...style },
  "aria-hidden": true as const,
});

/** Kho tài liệu / Hướng dẫn — 2 tờ tài liệu bo tròn (giống mẫu hiện đại) */
export const GuideIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M15 2H9a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6Z" />
    <path d="M15 2v4a1 1 0 0 0 1 1h3" />
    <path d="M5 7v11a2 2 0 0 0 2 2h7" />
  </svg>
);

/** Công việc — ô check bo tròn mềm mại */
export const TasksIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
    <path d="m8.5 12.2 2.3 2.3 4.8-4.8" />
  </svg>
);

/** Nhóm — 3 người nét mảnh bo tròn đồng đều */
export const TeamsIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <circle cx="12" cy="8.5" r="2.6" />
    <path d="M8 18.5a4 4 0 0 1 8 0" />
    <circle cx="5.8" cy="10.2" r="1.9" />
    <path d="M2.8 17.5a3 3 0 0 1 3.7-2.9" />
    <circle cx="18.2" cy="10.2" r="1.9" />
    <path d="M21.2 17.5a3 3 0 0 0-3.7-2.9" />
  </svg>
);

/** Lịch — bo tròn nhẹ kèm móc lịch gọn gàng */
export const CalendarIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <rect x="3.5" y="4.5" width="17" height="16" rx="3.5" />
    <path d="M8 2.5v3.5" />
    <path d="M16 2.5v3.5" />
    <path d="M3.5 9.5h17" />
    <circle cx="8.5" cy="13.5" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="12" cy="13.5" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="13.5" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="16.8" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="12" cy="16.8" r="0.7" fill="currentColor" stroke="none" />
  </svg>
);

/** Thông báo — chuông cong mượt */
export const BellIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 4.5 1.8 6 2.5 6.5H4c.7-.5 2.5-2 2.5-6.5Z" />
    <path d="M10 19.2a2.2 2.2 0 0 0 4 0" />
  </svg>
);

/** Chat AI — bong bóng chat bo mềm có 2 dòng tin nhắn */
export const ChatBubbleIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M20.5 11.2a7.5 7.5 0 0 1-7.8 7.5 7.7 7.7 0 0 1-3.4-.8L4 19.5l1.4-4.2A7.4 7.4 0 0 1 4.5 11.2a7.5 7.5 0 0 1 8-7.4 7.5 7.5 0 0 1 8 7.4Z" />
    <path d="M9 10h6" />
    <path d="M9 13.2h4" />
  </svg>
);

/** AI Sparkles — đường cong mượt chuẩn hiện đại (thay hoàn toàn RobotOutlined) */
export const SparklesIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.75,
  className,
  style,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className, style)} {...rest}>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
    <path d="M20 3v4" />
    <path d="M22 5h-4" />
    <path d="M4 17v2" />
    <path d="M5 18H3" />
  </svg>
);

/** Quản trị */
export const ShieldCheckIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6l-7-3Z" />
    <path d="m9.2 12.2 2 2 3.8-4" />
  </svg>
);

/** Thu gọn sidebar hiện đại (PanelLeftClose) */
export const PanelLeftCloseIcon: React.FC<AppIconProps> = ({
  size = 17,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <rect x="3.5" y="4" width="17" height="16" rx="3" />
    <path d="M9.5 4v16" />
    <path d="m15.5 10-2 2 2 2" />
  </svg>
);

export const MenuIcon: React.FC<AppIconProps> = ({
  size = 19,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </svg>
);

export const CloseIcon: React.FC<AppIconProps> = ({
  size = 17,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const UserIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 19.5a7 7 0 0 1 14 0" />
  </svg>
);

export const LogOutIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4" />
    <path d="m15 16 4-4-4-4" />
    <path d="M19 12H9" />
  </svg>
);

export const PlusIcon: React.FC<AppIconProps> = ({
  size = 17,
  strokeWidth = 1.85,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
);

export const ClockIcon: React.FC<AppIconProps> = ({
  size = 17,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 1.8" />
  </svg>
);

export const RepeatIcon: React.FC<AppIconProps> = ({
  size = 17,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="m17 3 3 3-3 3" />
    <path d="M4 11V9a3 3 0 0 1 3-3h13" />
    <path d="m7 21-3-3 3-3" />
    <path d="M20 13v2a3 3 0 0 1-3 3H4" />
  </svg>
);

export const TrashIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.75,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="M4 7h16" />
    <path d="M9.5 4h5" />
    <path d="M6.5 7l.8 11.5a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7" />
    <path d="M10 11v5.5" />
    <path d="M14 11v5.5" />
  </svg>
);

export const ChevronLeftIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.85,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="m14.5 6-6 6 6 6" />
  </svg>
);

export const ChevronRightIcon: React.FC<AppIconProps> = ({
  size = 16,
  strokeWidth = 1.85,
  className,
  ...rest
}) => (
  <svg {...baseProps(size, strokeWidth, className)} {...rest}>
    <path d="m9.5 6 6 6-6 6" />
  </svg>
);
