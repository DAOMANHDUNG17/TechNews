# frontend/moduleB — FRONTEND, của Thịnh
Giao diện Website Admin của Thịnh: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleB, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleA, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.
