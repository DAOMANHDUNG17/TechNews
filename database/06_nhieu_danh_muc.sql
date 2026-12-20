-- =====================================================================
-- TechNews 2 — 06_nhieu_danh_muc.sql
-- 1 bài có nhiều danh mục: 1 danh mục CHÍNH (articles.category_id, giữ nguyên) + nhiều danh mục PHỤ.
-- Chạy SAU 01, 02, 04. Không xóa, không sửa dữ liệu cũ. Chạy lại nhiều lần được.
--
-- Quy tắc:
--   - Ẩn danh mục chính -> bài không còn công khai (BR05 như cũ). Ẩn danh mục phụ -> bài chỉ mất nhãn đó.
--   - Không xóa được danh mục còn bài, kể cả khi chỉ là danh mục phụ (BR07).
--   - Xuất bản chỉ cần danh mục chính đang hiển thị (BR03 như cũ).
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. article_categories — MỌI danh mục của bài (cả chính lẫn phụ)
--    Danh mục phụ = dòng có category_id khác articles.category_id.
--    Cố ý dùng khóa chính riêng + UNIQUE, KHÔNG dùng khóa chính ghép (article_id, category_id):
--    khóa chính ghép làm Supabase (PostgREST) coi articles–categories có 2 quan hệ, và các truy vấn
--    nhúng cũ như articles.select("categories(name)") sẽ báo lỗi PGRST201.
-- ---------------------------------------------------------------------
create table if not exists public.article_categories (
  id           bigint generated always as identity primary key,
  article_id   bigint not null references public.articles (id)   on delete cascade,
  category_id  bigint not null references public.categories (id) on delete restrict,                  -- BR07
  constraint article_categories_uq unique (article_id, category_id)
);
create index if not exists article_categories_category_idx on public.article_categories (category_id);

-- ---------------------------------------------------------------------
-- 2. Danh mục chính luôn có mặt trong article_categories
-- ---------------------------------------------------------------------
create or replace function public.sync_main_category()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and new.category_id is distinct from old.category_id then
    delete from public.article_categories
    where article_id = new.id and category_id = old.category_id;
  end if;
  insert into public.article_categories (article_id, category_id)
  values (new.id, new.category_id)
  on conflict (article_id, category_id) do nothing;
  return null;
end;
$$;

drop trigger if exists trg_articles_main_category on public.articles;
create trigger trg_articles_main_category
  after insert or update of category_id on public.articles
  for each row execute function public.sync_main_category();

-- Các bài đã có từ trước
insert into public.article_categories (article_id, category_id)
select id, category_id from public.articles
on conflict (article_id, category_id) do nothing;

-- ---------------------------------------------------------------------
-- 3. Thay toàn bộ danh mục phụ của 1 bài trong 1 lần gọi (cùng thành công hoặc cùng không đổi)
-- ---------------------------------------------------------------------
create or replace function public.set_extra_categories(p_article_id bigint, p_category_ids bigint[])
returns void
language sql
as $$
  delete from public.article_categories ac
  using public.articles a
  where a.id = p_article_id
    and ac.article_id = a.id
    and ac.category_id <> a.category_id
    and ac.category_id <> all (p_category_ids);

  insert into public.article_categories (article_id, category_id)
  select p_article_id, dm from unnest(p_category_ids) as dm
  on conflict (article_id, category_id) do nothing;
$$;

-- ---------------------------------------------------------------------
-- 4. View bài công khai: thêm 2 cột ở cuối, các cột cũ giữ nguyên
--    categories     = danh mục đang hiển thị của bài [{id, code, name}], danh mục chính đứng đầu
--    category_codes = mã của các danh mục đó, dùng để lọc
-- ---------------------------------------------------------------------
create or replace view public.public_articles
with (security_invoker = true) as
select a.id, a.title, a.category_id,
       c.code as category_code, c.name as category_name,
       a.image_url, a.summary, a.content, a.student_note,
       a.source_name, a.source_url, a.published_at,
       dm.categories, dm.category_codes
from public.articles a
join public.categories c on c.id = a.category_id
cross join lateral (
  select jsonb_agg(jsonb_build_object('id', x.id, 'code', x.code, 'name', x.name)
                   order by (x.id <> a.category_id), x.sort_order, x.id) as categories,
         array_agg(x.code order by (x.id <> a.category_id), x.sort_order, x.id) as category_codes
  from public.article_categories ac
  join public.categories x on x.id = ac.category_id
  where ac.article_id = a.id
    and x.is_visible = true
) dm
where a.status = 'published'
  and c.is_visible = true;

-- ---------------------------------------------------------------------
-- 5. Quyền + RLS (lớp bảo vệ thứ 2; API dùng service_role nên phải tự kiểm tra quyền)
-- ---------------------------------------------------------------------
grant select on public.article_categories to anon;
grant select, insert, update, delete on public.article_categories to authenticated, service_role;
alter table public.article_categories enable row level security;

-- Đọc được khi đọc được bài (policy của articles đã lọc bài công khai — BR05); Admin toàn quyền
drop policy if exists article_categories_public_read on public.article_categories;
drop policy if exists article_categories_admin_all   on public.article_categories;
create policy article_categories_public_read on public.article_categories
  for select to anon, authenticated
  using (exists (select 1 from public.articles a where a.id = article_id));
create policy article_categories_admin_all on public.article_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Chỉ API (service_role) được gọi hàm này
revoke all on function public.set_extra_categories(bigint, bigint[]) from public, anon, authenticated;
grant execute on function public.set_extra_categories(bigint, bigint[]) to service_role;

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy bảng và cột mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi: so_bai = so_bai_co_danh_muc_chinh
select (select count(*) from public.articles) as so_bai,
       (select count(*) from public.articles a
         where exists (select 1 from public.article_categories ac
                       where ac.article_id = a.id and ac.category_id = a.category_id)) as so_bai_co_danh_muc_chinh;
