-- =====================================================================
-- TechNews 2 — 01_schema.sql
-- Tạo bảng, ràng buộc, trigger nghiệp vụ, view.
-- Chạy trên: Supabase SQL Editor (project dùng chung của nhóm).
-- Chạy lại nhiều lần được (idempotent): dùng IF NOT EXISTS / OR REPLACE.
-- Nguồn: docs/spec.md (BR01–BR18), docs/design.md
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Hàm dùng chung: tự cập nhật cột updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 1. profiles — hồ sơ người dùng (Module C – Khánh)
--    Mật khẩu do Supabase Auth quản lý (auth.users), KHÔNG lưu ở đây.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid        primary key references auth.users (id) on delete cascade,
  email       text        not null,
  full_name   text        not null default '',
  role        text        not null default 'student',
  status      text        not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_role_check      check (role in ('student', 'admin')),          -- BR11
  constraint profiles_status_check    check (status in ('active', 'locked')),        -- BR12
  constraint profiles_full_name_len   check (char_length(full_name) <= 100)
);
create unique index if not exists profiles_email_uq on public.profiles (lower(email));

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Khi có tài khoản mới trong Supabase Auth -> tự tạo hồ sơ vai trò student (BR11).
-- full_name lấy từ metadata khi đăng ký: supabase.auth.signUp({ options: { data: { full_name } } })
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 100), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Bù hồ sơ cho tài khoản đã tạo TRƯỚC khi có trigger (chạy lại không sao)
insert into public.profiles (id, email, full_name)
select u.id, u.email, coalesce(left(u.raw_user_meta_data ->> 'full_name', 100), '')
from auth.users u
where u.email is not null
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. categories — danh mục (Module A – Dũng)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id           bigint      generated always as identity primary key,
  code         text        not null,
  name         text        not null,
  description  text,
  sort_order   integer     not null default 0,
  is_visible   boolean     not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint categories_code_format check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(code) <= 50),
  constraint categories_name_len    check (char_length(btrim(name)) between 1 and 50)
);
-- BR08: mã và tên duy nhất, không phân biệt hoa/thường
create unique index if not exists categories_code_uq on public.categories (lower(code));
create unique index if not exists categories_name_uq on public.categories (lower(btrim(name)));

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. articles — bài viết (Module B – Thịnh)
-- ---------------------------------------------------------------------
create table if not exists public.articles (
  id            bigint      generated always as identity primary key,
  title         text        not null,
  category_id   bigint      not null references public.categories (id) on delete restrict,  -- BR07
  image_url     text,
  summary       text,          -- mô tả ngắn
  content       text,          -- nội dung giới thiệu
  student_note  text,          -- "Dành cho sinh viên CNTT"
  source_name   text,
  source_url    text,
  status        text        not null default 'draft',
  published_at  timestamptz,   -- BR04: ghi ở lần xuất bản đầu tiên
  created_by    uuid        not null references public.profiles (id) on delete restrict,
  updated_by    uuid        references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint articles_status_check  check (status in ('draft', 'published', 'hidden')),     -- BR01
  constraint articles_title_len     check (char_length(btrim(title)) between 1 and 200),
  constraint articles_summary_len   check (summary is null or char_length(summary) <= 500),
  constraint articles_image_https   check (image_url is null or image_url ~ '^https://'),
  constraint articles_source_https  check (source_url is null or source_url ~ '^https://'),
  -- BR03: bài không phải nháp phải đủ thông tin bắt buộc
  constraint articles_publish_ready check (
    status = 'draft' or (
          coalesce(btrim(summary), '')     <> ''
      and coalesce(btrim(content), '')     <> ''
      and coalesce(btrim(source_name), '') <> ''
      and source_url is not null
    )
  )
);
create index if not exists articles_public_list_idx on public.articles (status, published_at desc);
create index if not exists articles_category_idx    on public.articles (category_id);

drop trigger if exists trg_articles_updated_at on public.articles;
create trigger trg_articles_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

-- BR01, BR02, BR03 (danh mục phải đang hiển thị), BR04
create or replace function public.check_article_status()
returns trigger
language plpgsql
as $$
declare
  danh_muc_hien boolean;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'Bài mới phải ở trạng thái draft (BR01)' using errcode = 'P0001';
    end if;
    new.published_at := null;
    return new;
  end if;

  -- UPDATE
  if new.status is distinct from old.status then
    if not (
         (old.status = 'draft'     and new.status = 'published')
      or (old.status = 'published' and new.status = 'hidden')
      or (old.status = 'hidden'    and new.status = 'published')
      or (old.status = 'hidden'    and new.status = 'draft')
    ) then
      raise exception 'Không được chuyển trạng thái từ % sang % (BR02)', old.status, new.status
        using errcode = 'P0001';
    end if;
  end if;

  if new.status = 'published' and old.status <> 'published' then
    select is_visible into danh_muc_hien from public.categories where id = new.category_id;
    if not coalesce(danh_muc_hien, false) then
      raise exception 'Không xuất bản được: danh mục đang bị ẩn (BR03)' using errcode = 'P0001';
    end if;
  end if;

  -- BR04: giữ ngày xuất bản đầu tiên
  if old.published_at is not null then
    new.published_at := old.published_at;
  elsif new.status = 'published' then
    new.published_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_articles_status on public.articles;
create trigger trg_articles_status
  before insert or update on public.articles
  for each row execute function public.check_article_status();

-- ---------------------------------------------------------------------
-- 4. favorites — bài đã lưu (Module B – Thịnh)
-- ---------------------------------------------------------------------
create table if not exists public.favorites (
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  article_id  bigint      not null references public.articles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, article_id)     -- BR09: không lưu trùng
);
create index if not exists favorites_user_idx on public.favorites (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 5. feedback — phản hồi (Module C – Khánh)
-- ---------------------------------------------------------------------
create table if not exists public.feedback (
  id           bigint      generated always as identity primary key,
  user_id      uuid        not null references public.profiles (id) on delete cascade,
  type         text        not null,
  title        text        not null,
  content      text        not null,
  article_id   bigint      references public.articles (id) on delete restrict,
  status       text        not null default 'new',
  admin_reply  text,
  replied_by   uuid        references public.profiles (id) on delete set null,
  replied_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint feedback_type_check    check (type in ('suggestion', 'app_bug', 'topic_request', 'broken_link')),  -- BR13
  constraint feedback_status_check  check (status in ('new', 'in_progress', 'resolved')),                       -- BR14
  constraint feedback_title_len     check (char_length(btrim(title)) between 1 and 150),
  constraint feedback_content_len   check (char_length(btrim(content)) between 10 and 2000),
  constraint feedback_reply_len     check (admin_reply is null or char_length(admin_reply) <= 2000),
  constraint feedback_broken_link   check (type <> 'broken_link' or article_id is not null)                     -- BR13
);
create index if not exists feedback_user_idx   on public.feedback (user_id, created_at desc);
create index if not exists feedback_status_idx on public.feedback (status, created_at desc);

drop trigger if exists trg_feedback_updated_at on public.feedback;
create trigger trg_feedback_updated_at
  before update on public.feedback
  for each row execute function public.set_updated_at();

-- BR14 (luồng trạng thái), BR15 (1 lời trả lời), BR16 (chống gửi trùng)
create or replace function public.check_feedback()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.status      := 'new';
    new.admin_reply := null;
    new.replied_by  := null;
    new.replied_at  := null;
    if exists (
      select 1 from public.feedback f
      where f.user_id = new.user_id
        and f.content = new.content
        and f.created_at > now() - interval '1 minute'
    ) then
      raise exception 'Phản hồi trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR16)' using errcode = 'P0001';
    end if;
    return new;
  end if;

  -- UPDATE: người gửi và nội dung gốc không đổi (BR15)
  if new.user_id is distinct from old.user_id
     or new.type is distinct from old.type
     or new.title is distinct from old.title
     or new.content is distinct from old.content
     or new.article_id is distinct from old.article_id then
    raise exception 'Không được sửa nội dung phản hồi đã gửi (BR15)' using errcode = 'P0001';
  end if;

  if new.status is distinct from old.status then
    if not (
         (old.status = 'new'         and new.status in ('in_progress', 'resolved'))
      or (old.status = 'in_progress' and new.status = 'resolved')
    ) then
      raise exception 'Không được chuyển phản hồi từ % sang % (BR14)', old.status, new.status
        using errcode = 'P0001';
    end if;
  end if;

  if new.admin_reply is distinct from old.admin_reply then
    if coalesce(btrim(new.admin_reply), '') = '' then
      raise exception 'Lời trả lời không được rỗng' using errcode = 'P0001';
    end if;
    if new.replied_by is null then
      raise exception 'Thiếu replied_by (Admin trả lời)' using errcode = 'P0001';
    end if;
    new.replied_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_feedback_check on public.feedback;
create trigger trg_feedback_check
  before insert or update on public.feedback
  for each row execute function public.check_feedback();

-- ---------------------------------------------------------------------
-- 6. Views
-- ---------------------------------------------------------------------
-- Bài công khai cho App (BR05): Published + danh mục đang hiển thị.
-- API công khai (A08, B09) CHỈ đọc từ view này, không đọc thẳng bảng articles.
create or replace view public.public_articles
with (security_invoker = true) as
select a.id, a.title, a.category_id,
       c.code as category_code, c.name as category_name,
       a.image_url, a.summary, a.content, a.student_note,
       a.source_name, a.source_url, a.published_at
from public.articles a
join public.categories c on c.id = a.category_id
where a.status = 'published'
  and c.is_visible = true;

-- Thống kê cho Dashboard Admin (R12, A04/A09)
create or replace view public.admin_stats
with (security_invoker = true) as
select
  (select count(*) from public.articles)                                  as total_articles,
  (select count(*) from public.articles where status = 'published')       as published_articles,
  (select count(*) from public.articles where status = 'draft')           as draft_articles,
  (select count(*) from public.articles where status = 'hidden')          as hidden_articles,
  (select count(*) from public.categories)                                as total_categories,
  (select count(*) from public.feedback where status <> 'resolved')       as open_feedback;
