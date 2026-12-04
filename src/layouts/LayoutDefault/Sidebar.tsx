import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Avatar, Dropdown, Tooltip } from "antd";
import {
  GuideIcon,
  TasksIcon,
  TeamsIcon,
  CalendarIcon,
  BellIcon,
  ChatBubbleIcon,
  SparklesIcon,
  ShieldCheckIcon,
  PanelLeftCloseIcon,
  MenuIcon,
  CloseIcon,
  UserIcon,
  LogOutIcon,
} from "../../components/Icons/AppIcons";
import { clearAccessToken } from "../../utils/axios/request";
import { logout } from "../../store/slices/authSlice";
import { logoutUser } from "../../services/authServices";
import { queryClient } from "../../lib/queryClient";
import { useBrand } from "../../contexts/BrandContext";
import "./Sidebar.scss";

const menuItems = [
  {
    key: "/guide",
    icon: <GuideIcon size={20} />,
    label: "Hướng dẫn",
    badge: null,
  },
  {
    key: "/tasks",
    icon: <TasksIcon size={20} />,
    label: "Công việc",
    badge: null,
  },
  {
    key: "/teams",
    icon: <TeamsIcon size={20} />,
    label: "Nhóm",
    badge: null,
  },
  {
    key: "/calendar",
    icon: <CalendarIcon size={20} />,
    label: "Lịch",
    badge: null,
  },
  {
    key: "/notifications",
    icon: <BellIcon size={20} />,
    label: "Thông báo",
    badge: null,
  },
  {
    key: "/chat",
    icon: <ChatBubbleIcon size={20} />,
    label: "Chat AI",
    badge: null,
    ai: true,
  },
];

interface SidebarProps {
  onCollapse?: (collapsed: boolean) => void;
}

function Sidebar({ onCollapse }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useSelector((state: any) => state.auth);
  const { logoUrl } = useBrand();

  const toggleCollapse = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    onCollapse?.(newState);
  };

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Lock body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isAdmin = user?.role === "admin";

  const effectiveMenuItems = [
    ...menuItems,
    ...(isAdmin
      ? [
          {
            key: "/admin",
            icon: <ShieldCheckIcon size={20} />,
            label: "Quản trị",
            badge: null,
          },
        ]
      : []),
  ];

  const handleMenuClick = (key: string) => {
    if (key === "logout") {
      void logoutUser().catch(() => {});
      clearAccessToken();
      queryClient.clear();
      dispatch(logout());
      navigate("/login");
    } else if (key === "profile") {
      navigate("/profile");
    } else if (key === "admin") {
      navigate("/admin");
    }
  };

  const userMenuItems = [
    {
      key: "profile",
      icon: <UserIcon size={16} />,
      label: "Hồ sơ cá nhân",
    },
    ...(isAdmin
      ? [
          {
            key: "admin",
            icon: <ShieldCheckIcon size={16} style={{ color: "#7c3aed" }} />,
            label: "Trang Quản trị",
          },
        ]
      : []),
    { type: "divider" as const },
    {
      key: "logout",
      icon: <LogOutIcon size={16} />,
      label: "Đăng xuất",
      danger: true,
    },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile hamburger - fixed top-left on small screens */}
      <button
        type="button"
        className="sidebar-mobile-trigger"
        onClick={() => setMobileOpen(true)}
        aria-label="Mở menu"
      >
        <MenuIcon size={20} />
      </button>

      {/* Backdrop for mobile drawer */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
      >
        {/* Mobile close button */}
        <button
          type="button"
          className="sidebar-mobile-close"
          onClick={() => setMobileOpen(false)}
          aria-label="Đóng menu"
        >
          <CloseIcon size={17} />
        </button>

        {/* Logo Section */}
        <div className="sidebar-logo">
          <Link to="/" className="logo-link">
            <div
              className="logo-icon-wrapper"
              onClick={collapsed ? toggleCollapse : undefined}
              style={collapsed ? { cursor: "pointer" } : undefined}
              title={collapsed ? "Mở rộng sidebar" : undefined}
            >
              <img
                src={logoUrl}
                alt="TaskMind AI Logo"
                className="brand-logo-img"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  if (!img.src.endsWith("/logo.svg")) {
                    img.src = "/logo.svg";
                  }
                }}
              />
            </div>
            {!collapsed && (
              <div className="logo-text">
                <span className="logo-brand">TaskMind</span>
                <span className="logo-ai">AI</span>
              </div>
            )}
          </Link>
          {!collapsed && (
            <button
              className="collapse-btn"
              onClick={toggleCollapse}
              title="Thu gọn thanh bên"
              aria-label="Thu gọn thanh bên"
            >
              <PanelLeftCloseIcon size={17} />
            </button>
          )}
        </div>

        {/* Main Navigation */}
        <nav className="sidebar-nav">
          {effectiveMenuItems.map((item) => (
            <Tooltip
              key={item.key}
              title={collapsed ? item.label : null}
              placement="right"
            >
              <Link
                to={item.key}
                id={`tour-nav-${item.key.replace("/", "")}`}
                className={`nav-item ${isActive(item.key) ? "active" : ""}`}
              >
                <div className="nav-icon">
                  {item.icon}
                  {collapsed && item.badge && (
                    <span className="nav-badge-dot" />
                  )}
                </div>
                {!collapsed && (
                  <>
                    <span className="nav-label">{item.label}</span>
                    {item.badge && (
                      <span className="nav-badge-pill">{item.badge}</span>
                    )}
                    {item.ai && (
                      <span className="ai-indicator">
                        <SparklesIcon size={15} />
                      </span>
                    )}
                  </>
                )}
              </Link>
            </Tooltip>
          ))}
        </nav>

        {/* Bottom Section - User */}
        <div className="sidebar-footer">
          <Dropdown
            menu={{
              items: userMenuItems,
              onClick: (e) => handleMenuClick(e.key),
            }}
            placement="topRight"
            trigger={["click"]}
          >
            <div className="user-menu">
              <Avatar
                size={collapsed ? 32 : 38}
                src={user?.avatar}
                className="user-avatar"
                style={{
                  backgroundColor: user?.avatar
                    ? undefined
                    : "var(--color-primary-blue)",
                }}
              >
                {!user?.avatar && (user?.name?.charAt(0)?.toUpperCase() || "U")}
              </Avatar>
              {!collapsed && (
                <div className="user-info">
                  <span className="user-name">
                    {user?.name || "Người dùng"}
                  </span>
                  <span className="user-role">
                    {user?.role === "admin" ? "Quản trị viên" : "Thành viên"}
                  </span>
                </div>
              )}
            </div>
          </Dropdown>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
