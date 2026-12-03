# backend/moduleB — BACKEND, của Thịnh
Code API của Thịnh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleB, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleC, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.
