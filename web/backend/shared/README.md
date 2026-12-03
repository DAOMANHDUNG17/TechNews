# backend/shared — BACKEND, dùng chung cả nhóm
Hàm dùng chung cho API (kết nối Supabase, trả JSON, phân trang, xác thực). Sửa file ở đây phải báo cả nhóm trước.
Mọi file có dòng `import "server-only";`. Được import: `@/backend/shared/*`, `@/shared/*`, `@supabase/*`. Cấm: `antd`, `@ant-design/*`, `@/frontend/**`.
