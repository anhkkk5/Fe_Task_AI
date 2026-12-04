import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Tự động chèn <link rel="preconnect"> và <link rel="dns-prefetch"> tới domain Backend (Render)
 * dựa trên VITE_API_BASE_URL lúc build trên Vercel — giảm độ trễ DNS + TLS cho API đầu tiên.
 */
function apiPreconnectPlugin(apiBaseUrl?: string): Plugin {
  let apiOrigin = "";
  try {
    if (apiBaseUrl && /^https?:\/\//i.test(apiBaseUrl)) {
      const parsed = new URL(apiBaseUrl);
      if (parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        apiOrigin = parsed.origin;
      }
    }
  } catch {
    apiOrigin = "";
  }

  return {
    name: "api-preconnect-plugin",
    transformIndexHtml(html) {
      if (!apiOrigin) return html;
      const tags = [
        `    <link rel="dns-prefetch" href="${apiOrigin}" />`,
        `    <link rel="preconnect" href="${apiOrigin}" crossorigin />`,
      ].join("\n");
      return html.replace("</head>", `${tags}\n  </head>`);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiBaseUrl = process.env.VITE_API_BASE_URL || env.VITE_API_BASE_URL;

  return {
    plugins: [react(), apiPreconnectPlugin(apiBaseUrl)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      // Modern browsers only — skips polyfills, smaller bundle.
      target: "es2020",
      // Inline tiny assets (<4KB) to save round-trips.
      assetsInlineLimit: 4096,
      // Drop console.* and debugger in prod — smaller bundle, faster parse.
      minify: "esbuild",
      cssMinify: true,
      sourcemap: false,
      // Split heavy vendor libs into cacheable chunks so initial load & login stay lean
      rollupOptions: {
        output: {
          manualChunks: {
            "react-vendor": ["react", "react-dom", "react-router-dom"],
            "redux-vendor": ["@reduxjs/toolkit", "react-redux", "redux"],
            "query-vendor": ["@tanstack/react-query"],
            "antd-icons": ["@ant-design/icons"],
            "antd-vendor": ["antd"],
            "markdown-vendor": ["react-markdown", "remark-gfm", "rehype-raw"],
          },
        },
      },
      chunkSizeWarningLimit: 800,
    },
    esbuild: {
      drop: ["console", "debugger"],
    },
  };
});
