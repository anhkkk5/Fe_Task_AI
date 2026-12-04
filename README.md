# TaskMind AI — Frontend

> Giao diện quản lý công việc và lập lịch thông minh phong cách Google Calendar, tích hợp **TaskMind AI Agent** (Hybrid RAG + sửa lịch trực tiếp trong chat), **Quick Add 1 dòng**, **Weekly Sprint Load Balancing** đa nhóm và trung tâm **Quản trị Admin** trên nền React 19 + TypeScript 5.9 + Vite 7.

---

## Luồng trải nghiệm cốt lõi (Demo Flow)

```mermaid
flowchart LR
    QuickAdd["1. Nhập nhanh 1 dòng (Quick Add)"] --> Breakdown["2. AI Breakdown chia bước"]
    Breakdown --> Routines["3. Lịch rảnh & Khung giờ Đi làm (gắn nhiều Nhóm)"]
    Routines --> Optimize["4. AI Tối ưu Lịch & Xếp đều Sprint tuần"]
    Optimize --> Calendar["5. Lịch tuần pastel kéo thả"]
    Calendar --> Agent["6. TaskMind AI Agent (RAG + Sửa lịch ngay trong chat)"]
    Calendar --> Admin["7. Trung tâm Admin (Kho RAG + Logo Cloudinary)"]
```

1. **Quick Add 1 dòng & AI Breakdown**: Nhập tự nhiên kiểu `"Ôn tập báo cáo tối nay 19h 1h ưu tiên cao #hoc"` → tự tách tiêu đề, mốc giờ, thời lượng, độ ưu tiên, hashtag và hỗ trợ **Tạo & Xếp lịch 1 click** hoặc chia bước bằng **AI Breakdown**.
2. **Lịch rảnh, Daily Routines & Gắn nhiều Nhóm vào khung Đi làm**: Khai báo khung giờ làm việc cố định, gắn một hoặc nhiều **Nhóm** vào khung giờ **đi làm** rồi bấm **Xếp đều tuần này** (Weekly Sprint Load Balancing) để phân bổ đều công việc nhóm còn hạn từ T2→T6.
3. **AI Tối ưu Lịch & Smart Reschedule**: Tự động xếp công việc cá nhân ngoài giờ làm và việc nhóm vào trong giờ làm, xem trước và kéo thả trực tiếp trên lưới lịch tuần.
4. **TaskMind AI Agent (`/chat` & Widget nổi)**:
   - Hỏi đáp theo **Kho Tài Liệu Hệ Thống (Hybrid RAG)**, chịu được câu viết sai chính tả, không dấu, teencode, nói lái.
   - Thêm, chỉnh sửa, dời giờ hoặc hủy lịch trực tiếp trong khung chat qua **Thẻ đề xuất điều chỉnh lịch (`ScheduleActionCard`)** với 1 nút **Áp dụng**.
   - Giao diện tách bạch theo vai trò: **User thường** chỉ thấy nút mở nhanh trang liên quan gọn sạch; **Admin** xem được bảng **Agent Trace** đầy đủ và quản lý **Kho tài liệu RAG**.
5. **Trung tâm Quản trị (`/admin`)**: Quản lý người dùng/phân quyền, nạp/xóa tài liệu **Kho RAG toàn hệ thống**, cập nhật video hướng dẫn và **upload Logo thương hiệu lên Cloudinary** đồng bộ tức thì cho Sidebar, trang Đăng nhập và tab favicon.

---

## Kiến trúc Frontend

```mermaid
flowchart LR
    Pages["Lazy-Loaded Pages & Feature Modules"] --> State["TanStack React Query + Redux Toolkit (Auth) + BrandContext"]
    State --> Axios["Axios Client + Silent 401 Refresh Queue (25s Cold-Start Safe)"]
    Axios --> Backend["TaskMind Backend API (Express 5 + Groq/Gemini + MongoDB + Redis)"]
```

### Tối ưu hiệu năng triển khai (Vercel Production)
- **Code-splitting & Lazy Loading**: Tách riêng `LayoutDefault`, 15 trang route, `OnboardingTour`, `OnboardingMissions` và phân chunk vendor (`react-vendor`, `redux-vendor`, `query-vendor`, `antd-icons`, `antd-vendor`, `markdown-vendor`) → giảm **61.8%** JS entry ban đầu (`146.67 KB → 54.36 KB`, `21.00 KB` gzip).
- **Tối ưu tài nguyên ảnh**: Nén tài nguyên ảnh sang **WebP** giảm tới **95%** (`238 KB → 12 KB`, `693 KB → 37.5 KB`) và chuyển toàn bộ icon sidebar/chức năng sang thư viện SVG nét mảnh đồng bộ (`AppIcons.tsx`).
- **Caching & Preconnect tự động**: Cấu hình CDN `Cache-Control: public, max-age=31536000, immutable` trong `vercel.json`, tự động chèn `<link rel="preconnect">` tới domain Backend lúc build theo `VITE_API_BASE_URL`, và xóa sạch React Query cache khi chuyển đổi phiên tài khoản.

---

## Cấu trúc dự án

```text
src/
├── pages/
│   ├── Tasks/              # QuickTaskBar (1-line parser), Danh sách, Kanban, TaskDetailModal, AI Breakdown
│   ├── Calendar/           # Week grid, Availability, Daily Routines + Multi-Team Sprint Load Balancing
│   ├── Chat/               # TaskMind AI Agent, ScheduleActionCard, AgentTracePanel, KnowledgeBaseDrawer (Admin)
│   ├── Teams/              # Quản lý nhóm, phân công việc nhóm, bình luận @mention
│   ├── Admin/              # Dashboard quản trị, quản lý người dùng, Kho RAG & Upload Logo Cloudinary
│   ├── Notifications/      # Thông báo hạn chót, Snooze, Quiet Hours, gom nhóm, Digest Email
│   ├── Profile/            # Hồ sơ cá nhân & User Habits
│   ├── Guide/              # Hướng dẫn 6 bước, video nhúng & Onboarding Tour
│   └── Login/ & Register/  # Đăng nhập Email / Google OAuth, đăng ký OTP, Quên mật khẩu
├── components/
│   ├── Icons/AppIcons.tsx  # Bộ SVG icon nét mảnh đồng bộ
│   ├── Chatbot/            # Floating AI Chatbot widget nhận biết ngữ cảnh trang
│   ├── AITaskScheduler/    # Giao diện AI Tối ưu Lịch
│   ├── SmartRescheduleModal/
│   └── GuestManager/
├── contexts/               # BrandContext (Cloudinary logo + favicon sync), ChatbotContext
├── services/               # API services (tasks, ai, chat, calendar, teams, admin, auth...)
├── utils/
│   ├── axios/request.tsx   # Axios instance + silent 401 refresh queue
│   └── quickTaskParser.ts  # Bộ phân tích nhập nhanh tiếng Việt 1 dòng
├── lib/queryClient.ts      # TanStack Query config (staleTime 2m, gcTime 10m)
├── store/                  # Redux Toolkit store (auth state)
├── layouts/                # Lazy LayoutDefault & Sidebar
└── routes/                 # Lazy SPA routes
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript 5.9 |
| Build Tool | Vite 7 (esbuild minify, auto preconnect plugin) |
| UI Library | Ant Design 6 + Ant Design Icons + Custom SVG (`AppIcons`) + Sass |
| State & Data | TanStack React Query 5 · Redux Toolkit · React Context |
| Routing | React Router 7 (Lazy routes) |
| HTTP & Auth | Axios (Silent 401 Refresh Queue) · Google OAuth (`@react-oauth/google`) · JWT Cookie |
| Markdown & Testing | `react-markdown` · `remark-gfm` · `rehype-raw` · Vitest · Testing Library |

---

## Cài đặt & Chạy local

```bash
# 1. Cài đặt thư viện
npm install

# 2. Tạo file .env ở thư mục gốc web-task-AI
VITE_API_BASE_URL=http://localhost:3002

# 3. Chạy dev server (mặc định http://localhost:5173)
npm run dev

# 4. Chạy bộ unit test Vitest
npx vitest run

# 5. Kiểm tra TypeScript & Build production
npm run build

# 6. Xem thử bản build
npm run preview
```

Kết quả đo kiểm xác minh gần nhất:
- `npx vitest run`: **8/8 files — 41/41 tests PASS (100%)**
- `npm run build` (`tsc -b && vite build`): **PASS (0 lỗi)**
- Kiểm thử E2E thực tế trên Chrome (cả luồng Member & Admin): **100% PASS**

---

## Repository liên quan

- **Backend (Node.js 22 + Express 5 + MongoDB + Redis + Groq/Gemini + MCP)**: [anhkkk5/task-management-AI](https://github.com/anhkkk5/task-management-AI)
