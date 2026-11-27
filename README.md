# TaskMind AI — Frontend

> Giao diện quản lý công việc và lập lịch thông minh phong cách Google Calendar, tích hợp trợ lý AI theo ngữ cảnh trang, AI Breakdown và đồng bộ thời gian thực trên nền React 19 + TypeScript.

---

## Luồng trải nghiệm cốt lõi (Demo Flow)

```mermaid
flowchart LR
    Create["1. Tạo công việc"] --> Breakdown["2. AI Breakdown chia bước"]
    Breakdown --> Avail["3. Khai báo Lịch rảnh và Daily Routines"]
    Avail --> Optimize["4. AI Tối ưu Lịch xếp slot"]
    Optimize --> Calendar["5. Lịch tuần pastel kéo thả"]
    Calendar --> Assistant["6. Chatbot AI theo ngữ cảnh trang"]
    Calendar --> Notify["7. Nhắc nhở đúng giờ qua Socket.IO"]
```

1. **Tạo công việc & AI Breakdown**: Nhập tiêu đề, mô tả, deadline → AI chia nhỏ thành các bước hành động kèm thời lượng ước tính.
2. **Thiết lập Lịch rảnh & Thói quen hằng ngày (Routines)**: Khai báo giờ rảnh cố định và các sinh hoạt lặp hằng ngày (có thể cho phép AI co giãn khi cần).
3. **AI Tối ưu Lịch**: Hệ thống gợi ý khung giờ phù hợp nhất trên tuần hiện tại; người dùng duyệt và kéo thả trực tiếp trên lưới lịch.
4. **Trợ lý AI theo ngữ cảnh**: Widget Chatbot nổi tự nhận biết trang người dùng đang mở (`/tasks`, `/calendar`, `/teams`, `/notifications`, `/profile`), gợi ý nhanh câu hỏi phù hợp và chèn link điều hướng SPA nội bộ.

---

## Kiến trúc Frontend

```mermaid
flowchart LR
    Pages["Pages & Feature Modules"] --> State["React Query (Server) + Redux Toolkit (Auth) + Contexts"]
    State --> Axios["Axios Client + Silent 401 Refresh Queue"]
    State --> Socket["Socket.IO Realtime Client"]
    Axios --> Backend["TaskMind Backend API (Express 5)"]
    Socket --> Backend
```

---

## Tính năng chính

### Nhóm tính năng Lõi (Lập lịch & AI)
- **Calendar tuần phong cách Google Calendar**: Lưới giờ chi tiết, đường chỉ giờ hiện tại, kéo thả sự kiện, màu pastel dịu mắt phân biệt rõ sự kiện, việc AI xếp lịch và Daily Routines.
- **Quản lý công việc & AI Breakdown**: Xem dạng danh sách hoặc Kanban, gợi ý độ ưu tiên, chia nhỏ bước làm việc và AI Copilot hỗ trợ ngay trong chi tiết task.
- **Lịch rảnh & Daily Routines**: Thiết lập khung giờ làm việc linh hoạt theo từng ngày trong tuần hoặc ghi đè theo ngày cụ thể.
- **AI Chat & Widget Chatbot nổi**: Hỗ trợ streaming câu trả lời, lịch sử hội thoại theo task/chung, render Markdown với link nội bộ React Router (`SPA navigation`), xác nhận lưu lịch trực tiếp bằng card tương tác.
- **Trung tâm Thông báo**: Nhắc việc sắp bắt đầu, cảnh báo sắp đến hạn, Snooze (tạm ẩn), Quiet Hours (giờ không làm phiền), gom nhóm thông báo và cập nhật real-time qua Socket.IO.

### Nhóm tính năng Mở rộng (Cộng tác)
- **Teams**: Tạo nhóm theo ngành/vị trí/level, mời thành viên qua email, phân công việc nhóm, bình luận `@mention` và theo dõi tiến độ theo vai trò.
- **Realtime Messenger**: Chat cá nhân/nhóm thời gian thực, trạng thái online, đính kèm ảnh/file và quản lý khách mời sự kiện.

---

## Cấu trúc dự án

```text
src/
├── pages/
│   ├── Calendar/           # Week grid, Availability modal, Routines settings, hooks/useCalendarData
│   ├── Tasks/              # Danh sách công việc, Kanban, TaskDetailModal, AI features
│   ├── Chat/               # Trang Chat AI toàn màn hình
│   ├── Notifications/      # Thông báo real-time, Snooze, Quiet Hours, Digest settings
│   ├── Teams/              # Quản lý nhóm & TeamDetail module hóa (components/, constants.ts)
│   ├── Messenger/          # Nhắn tin real-time toàn màn hình
│   ├── Profile/            # Hồ sơ cá nhân & User Habits
│   ├── Guide/              # Trang hướng dẫn sử dụng
│   ├── Login/ & Register/  # Đăng nhập Email / Google OAuth, đăng ký OTP
├── components/
│   ├── Chatbot/            # Floating AI Chatbot widget, page-aware quick prompts, Markdown SPA links
│   ├── AITaskScheduler/    # Giao diện AI Tối ưu Lịch
│   ├── AIBreakdownButton/  # Kích hoạt AI Breakdown theo hồ sơ công việc
│   ├── SmartRescheduleModal/
│   ├── GuestManager/
│   └── Messenger/
├── services/               # API services (tasks, ai, chat, calendar, teams, auth...)
├── utils/axios/            # Axios instance + silent 401 refresh interceptor (xếp hàng request)
├── contexts/               # ChatbotContext, MessengerContext (Socket.IO), NotificationContext
├── store/                  # Redux Toolkit store (auth state)
├── layouts/                # Sidebar & MainLayout
└── routes/                 # Định nghĩa route SPA
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript 5.9 |
| Build Tool | Vite 7 |
| UI Library | Ant Design 6 + Ant Design Icons + Sass |
| State & Data | TanStack React Query 5 · Redux Toolkit · React Context |
| Routing | React Router 7 |
| Real-time & HTTP | Socket.IO Client 4 · Axios (Auto Refresh Token Queue) |
| Auth | Google OAuth (`@react-oauth/google`) + JWT Cookie/Bearer |
| Markdown & Testing | `react-markdown` · `remark-gfm` · `rehype-raw` · Vitest · Testing Library |

---

## Cài đặt & Chạy local

```bash
# 1. Cài đặt thư viện
npm install

# 2. Tạo file .env ở thư mục gốc web-task-AI
VITE_API_URL=http://localhost:3002
VITE_GOOGLE_CLIENT_ID=your-google-client-id

# 3. Chạy dev server (mặc định http://localhost:5173)
npm run dev

# 4. Kiểm tra TypeScript & Build production
npm run build

# 5. Xem thử bản build
npm run preview
```

---

## Repository liên quan

- **Backend (Node.js + Express 5 + MongoDB + Redis + MCP)**: [BE-Task-Calendar-managerment](https://github.com/tuananh271020k5/BE-Task-Calendar-managerment)
