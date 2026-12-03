# backend/moduleC — BACKEND, của Khánh
Code API của Khánh: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleC, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleA, moduleB, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.
