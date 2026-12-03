# app/ — lớp mỏng khai báo URL

Chỉ khai báo URL. Mỗi file 1–3 dòng chuyển tiếp sang backend/ hoặc frontend/. Không viết logic ở đây.

Ví dụ API (`app/api/admin/categories/route.ts` → URL `/api/admin/categories`):

```ts
export { GET, POST } from "@/backend/moduleA/danh-muc/api";
```

Ví dụ trang (`app/admin/danh-muc/page.tsx` → trang `/admin/danh-muc`):

```tsx
import TrangDanhMuc from "@/frontend/moduleA/danh-muc/TrangDanhMuc";
export default function Page() { return <TrangDanhMuc />; }
```
