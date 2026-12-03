-- =====================================================================
-- TechNews 2 — 02_rls.sql
-- Row Level Security: lớp bảo vệ thứ 2.
-- Lớp 1 là API Next.js (kiểm tra phiên + vai trò, trả 401/403).
-- Lớp 2 (file này) chặn trường hợp ai đó dùng anon key gọi thẳng Supabase.
-- Next.js dùng service_role key ở máy chủ -> bỏ qua RLS, nên API PHẢI tự kiểm tra quyền.
-- Chạy lại được: DROP POLICY IF EXISTS trước khi CREATE.
-- =====================================================================

-- Hàm kiểm tra người đang đăng nhập có phải Admin đang hoạt động không
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

-- Hàm kiểm tra tài khoản đang hoạt động (BR12)
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  );
$$;

alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.articles   enable row level security;
alter table public.favorites  enable row level security;
alter table public.feedback   enable row level security;

-- ---------------- profiles ----------------
-- Chỉ xem hồ sơ của mình; Admin xem tất cả. Không có policy UPDATE cho Student:
-- sửa họ tên đi qua API (để không ai tự đổi role/status).
drop policy if exists profiles_select_own   on public.profiles;
drop policy if exists profiles_admin_all    on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_admin_all on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------- categories ----------------
drop policy if exists categories_public_read on public.categories;
drop policy if exists categories_admin_all   on public.categories;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (is_visible = true);
create policy categories_admin_all on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------- articles ----------------
-- BR05: công khai chỉ khi Published và danh mục đang hiển thị
drop policy if exists articles_public_read on public.articles;
drop policy if exists articles_admin_all   on public.articles;
create policy articles_public_read on public.articles
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (select 1 from public.categories c where c.id = category_id and c.is_visible = true)
  );
create policy articles_admin_all on public.articles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------- favorites ----------------
-- BR09, BR18: chỉ thao tác bản lưu của chính mình
drop policy if exists favorites_own_select on public.favorites;
drop policy if exists favorites_own_insert on public.favorites;
drop policy if exists favorites_own_delete on public.favorites;
create policy favorites_own_select on public.favorites
  for select to authenticated using (user_id = auth.uid());
create policy favorites_own_insert on public.favorites
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy favorites_own_delete on public.favorites
  for delete to authenticated using (user_id = auth.uid() and public.is_active_user());

-- ---------------- feedback ----------------
drop policy if exists feedback_own_select on public.feedback;
drop policy if exists feedback_own_insert on public.feedback;
drop policy if exists feedback_admin_all  on public.feedback;
create policy feedback_own_select on public.feedback
  for select to authenticated using (user_id = auth.uid());
create policy feedback_own_insert on public.feedback
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy feedback_admin_all on public.feedback
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- View admin_stats chỉ dành cho máy chủ (service_role)
revoke all on public.admin_stats from anon, authenticated;
