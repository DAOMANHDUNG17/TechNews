# shared — dùng chung cả BACKEND và FRONTEND, của cả nhóm
Chỉ khai báo kiểu dữ liệu theo API contract (ví dụ `kieu-du-lieu.ts`), không có logic, không gọi Supabase, không dùng Ant Design.
Sửa file ở đây phải báo cả nhóm trước. Không import từ `@/backend/**` hay `@/frontend/**`.
