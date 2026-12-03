# backend/moduleA — BACKEND, của Dũng
Code API của Dũng: mỗi chức năng 1 thư mục gồm `api.ts` (export GET/POST…) + `truy-van.ts` (truy vấn Supabase). Mọi file có `import "server-only";`.
Được import: code trong moduleA, `@/backend/shared/*`, `@/shared/*`. Cấm: moduleB, moduleC, `antd`, `@/frontend/**` — cần dữ liệu của người khác thì gọi qua API của họ.
