import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 phút dữ liệu fresh — chuyển trang tức thì không re-fetch thừa
      gcTime: 10 * 60 * 1000, // 10 phút giữ trong bộ nhớ cache
      refetchOnWindowFocus: false, // Tránh gọi dồn API lên Render mỗi lần chuyển tab trình duyệt
      retry: 1,
    },
  },
});
