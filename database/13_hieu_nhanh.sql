-- =====================================================================
-- TechNews — 13_hieu_nhanh.sql
-- "Hiểu nhanh" (Module B) gồm 2 phần:
--   1. article_quick_points: 3 ý chính của bài, AI viết nháp, Admin duyệt rồi mới lưu.
--   2. ai_question_usage: đếm số câu mỗi người đã hỏi AI trong ngày. KHÔNG lưu nội dung câu hỏi, câu trả lời.
-- Chạy SAU 12. Chỉ THÊM 2 bảng, 2 trigger, 3 hàm; không sửa bảng cũ, không sửa view. Chạy lại nhiều lần được.
--
-- Quy tắc 3 ý chính:
--   - Có dòng trong bảng = Admin đã duyệt. Bản nháp AI KHÔNG lưu vào database.
--   - Sửa tiêu đề / mô tả ngắn / nội dung bài -> is_outdated = true, App ngừng hiện tới khi Admin duyệt lại.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. 3 ý chính
-- ---------------------------------------------------------------------
create table if not exists public.article_quick_points (
  article_id   bigint      primary key references public.articles (id) on delete cascade,
  points       text[]      not null,                -- đúng 3 ý, mỗi ý 1–200 ký tự (API kiểm tra độ dài từng ý)
  is_outdated  boolean     not null default false,  -- true = bài đã sửa sau khi duyệt
  approved_by  uuid        references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint article_quick_points_du_3_y
    check (array_ndims(points) = 1 and cardinality(points) = 3 and array_position(points, null) is null)
);

drop trigger if exists trg_article_quick_points_updated_at on public.article_quick_points;
create trigger trg_article_quick_points_updated_at
  before update on public.article_quick_points
  for each row execute function public.set_updated_at();

-- Bài đổi chữ -> 3 ý có thể không còn đúng
create or replace function public.mark_quick_points_outdated()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.article_quick_points
  set is_outdated = true
  where article_id = new.id and not is_outdated;
  return null;
end;
$$;

drop trigger if exists trg_articles_quick_points_outdated on public.articles;
create trigger trg_articles_quick_points_outdated
  after update of title, summary, content on public.articles
  for each row
  when (old.title is distinct from new.title
     or old.summary is distinct from new.summary
     or old.content is distinct from new.content)
  execute function public.mark_quick_points_outdated();

-- Quyền + RLS (lớp bảo vệ thứ 2; API dùng service_role nên phải tự kiểm tra quyền)
grant select on public.article_quick_points to anon;
grant select, insert, update, delete on public.article_quick_points to authenticated, service_role;
alter table public.article_quick_points enable row level security;

drop policy if exists article_quick_points_public_read on public.article_quick_points;
drop policy if exists article_quick_points_admin_all   on public.article_quick_points;
create policy article_quick_points_public_read on public.article_quick_points
  for select to anon, authenticated
  using (not is_outdated and exists (select 1 from public.articles a where a.id = article_id));
create policy article_quick_points_admin_all on public.article_quick_points
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 2. Đếm lượt hỏi AI: mỗi người mỗi ngày 1 dòng (ngày theo giờ Việt Nam)
-- ---------------------------------------------------------------------
create table if not exists public.ai_question_usage (
  user_id         uuid    not null references public.profiles (id) on delete cascade,
  used_on         date    not null,
  question_count  integer not null default 0 check (question_count >= 0),
  primary key (user_id, used_on)
);
create index if not exists ai_question_usage_used_on_idx on public.ai_question_usage (used_on);

-- Bật RLS, không có policy và thu hồi quyền: App không đọc/ghi thẳng được, chỉ máy chủ (service_role) dùng.
alter table public.ai_question_usage enable row level security;
revoke all on public.ai_question_usage from anon, authenticated;
grant select, insert, update, delete on public.ai_question_usage to service_role;

-- Giữ 1 lượt TRƯỚC khi gọi AI. Trả về số lượt còn lại của người đó hôm nay (>= 0),
-- -1 = người này hết lượt, -2 = cả App hết lượt (key AI dùng chung nên có hạn mức chung).
-- Khóa theo ngày để nhiều người hỏi cùng lúc vẫn không vượt hạn mức.
create or replace function public.use_ai_question(p_user_id uuid, p_user_limit integer, p_app_limit integer)
returns integer
language plpgsql
set search_path = public
as $$
declare
  v_ngay    date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_da_hoi  integer;
  v_ca_app  bigint;
begin
  perform pg_advisory_xact_lock(hashtext('ai_question_usage'));

  select question_count into v_da_hoi
  from public.ai_question_usage where user_id = p_user_id and used_on = v_ngay;
  v_da_hoi := coalesce(v_da_hoi, 0);
  if v_da_hoi >= p_user_limit then return -1; end if;

  select coalesce(sum(question_count), 0) into v_ca_app
  from public.ai_question_usage where used_on = v_ngay;
  if v_ca_app >= p_app_limit then return -2; end if;

  insert into public.ai_question_usage (user_id, used_on, question_count)
  values (p_user_id, v_ngay, 1)
  on conflict (user_id, used_on)
  do update set question_count = public.ai_question_usage.question_count + 1;

  return p_user_limit - v_da_hoi - 1;
end;
$$;

-- AI lỗi, người dùng không nhận được câu trả lời -> trả lại lượt vừa giữ
create or replace function public.refund_ai_question(p_user_id uuid)
returns void
language sql
set search_path = public
as $$
  update public.ai_question_usage
  set question_count = question_count - 1
  where user_id = p_user_id
    and used_on = (now() at time zone 'Asia/Ho_Chi_Minh')::date
    and question_count > 0;
$$;

revoke execute on function public.use_ai_question(uuid, integer, integer) from public, anon, authenticated;
revoke execute on function public.refund_ai_question(uuid)                from public, anon, authenticated;
grant  execute on function public.use_ai_question(uuid, integer, integer) to service_role;
grant  execute on function public.refund_ai_question(uuid)                to service_role;

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy bảng mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi (lần đầu): rls_3_y = true, rls_luot_hoi = true, so_bai_co_hieu_nhanh = 0
-- so_bai_du_dai = số bài đang hiện trên App đủ dài (từ 300 ký tự) để AI tóm tắt
select (select relrowsecurity from pg_class where oid = 'public.article_quick_points'::regclass) as rls_3_y,
       (select relrowsecurity from pg_class where oid = 'public.ai_question_usage'::regclass) as rls_luot_hoi,
       (select count(*) from public.article_quick_points) as so_bai_co_hieu_nhanh,
       (select count(*) from public.public_articles) as so_bai_dang_hien,
       (select count(*) from public.public_articles where char_length(content) >= 300) as so_bai_du_dai;
