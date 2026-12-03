# frontend/moduleA — FRONTEND, của Dũng
Giao diện Website Admin của Dũng: mỗi chức năng 1 thư mục, `TrangXxx.tsx` + component nhỏ, vẽ bằng Ant Design.
Được import: code trong moduleA, `@/frontend/shared/*`, `@/shared/*`, `antd`. Cấm: moduleB, moduleC, `@/backend/**`, `@supabase/*` — gọi Backend qua `goiApi`.
