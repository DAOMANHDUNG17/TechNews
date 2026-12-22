import "server-only";

/**
 * Tài liệu API (/api-docs, /api/openapi.json) chỉ bật khi phát triển:
 * - npm run dev (NODE_ENV khác "production") → bật;
 * - npm start (production) → tắt, trừ khi đặt biến môi trường BAT_API_DOCS=true.
 * Đọc lúc chạy (không phải lúc build), nên đổi BAT_API_DOCS không cần build lại.
 */
export function apiDocsDangBat(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.BAT_API_DOCS === "true";
}
