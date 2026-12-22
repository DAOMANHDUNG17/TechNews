-- =====================================================================
-- TechNews — 12_video_ngan.sql
-- Mục Video ngắn (Module A – Dũng): Admin dán link YouTube Shorts, App phát bằng trình phát YouTube.
-- Tim và bình luận của video để ở bảng riêng, KHÔNG đụng tới article_likes, comments của bài viết.
-- Chạy SAU 09 (cần tim_tu_cam của file 08). Chỉ THÊM bảng mới, không sửa bảng cũ. Chạy lại nhiều lần được.
-- Database chỉ giữ mã video (11 ký tự), KHÔNG chứa file video.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. short_videos — video Admin đã thêm
-- ---------------------------------------------------------------------
create table if not exists public.short_videos (
  id            bigint      generated always as identity primary key,
  youtube_id    text        not null,                 -- mã 11 ký tự trong link YouTube
  title         text        not null,
  channel_name  text        not null,                 -- tên kênh, hiện dưới tiêu đề để ghi nguồn
  is_visible    boolean     not null default true,    -- false = ẩn khỏi App
  created_by    uuid        references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint short_videos_youtube_id_format check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  constraint short_videos_title_len         check (char_length(btrim(title)) between 1 and 200),
  constraint short_videos_channel_len       check (char_length(btrim(channel_name)) between 1 and 100),
  constraint short_videos_youtube_id_uq     unique (youtube_id)
);
create index if not exists short_videos_moi_nhat_idx
  on public.short_videos (created_at desc, id desc) where is_visible;

drop trigger if exists trg_short_videos_updated_at on public.short_videos;
create trigger trg_short_videos_updated_at
  before update on public.short_videos
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. short_video_likes — tim: mỗi người 1 tim cho 1 video
-- ---------------------------------------------------------------------
create table if not exists public.short_video_likes (
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  video_id    bigint      not null references public.short_videos (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, video_id)
);
create index if not exists short_video_likes_video_idx on public.short_video_likes (video_id);

-- ---------------------------------------------------------------------
-- 3. short_video_comments — bình luận video, tự lọc bằng CÙNG danh sách từ cấm với bài viết
-- ---------------------------------------------------------------------
create table if not exists public.short_video_comments (
  id            bigint      generated always as identity primary key,
  video_id      bigint      not null references public.short_videos (id) on delete cascade,
  user_id       uuid        not null references public.profiles (id) on delete cascade,
  content       text        not null,
  status        text        not null default 'approved',
  auto_hidden   boolean     not null default false,
  blocked_word  text,
  created_at    timestamptz not null default now(),
  constraint short_video_comments_content_len  check (char_length(btrim(content)) between 1 and 500),
  constraint short_video_comments_status_check check (status in ('approved', 'hidden'))
);
create index if not exists short_video_comments_video_idx
  on public.short_video_comments (video_id, status, created_at desc);

create or replace function public.check_video_comment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- Chống gửi trùng nội dung trong 1 phút (BR32)
    if exists (
      select 1 from public.short_video_comments c
      where c.user_id = new.user_id
        and c.video_id = new.video_id
        and btrim(c.content) = btrim(new.content)
        and c.created_at > now() - interval '1 minute'
    ) then
      raise exception 'Bình luận trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR32)' using errcode = 'P0001';
    end if;
    -- Sạch -> hiện ngay; có từ cấm -> tự ẩn (BR30)
    new.blocked_word := public.tim_tu_cam(new.content);
    new.auto_hidden  := new.blocked_word is not null;
    new.status       := case when new.auto_hidden then 'hidden' else 'approved' end;
    return new;
  end if;

  -- UPDATE: chỉ được đổi trạng thái (BR31)
  if new.user_id is distinct from old.user_id
     or new.video_id is distinct from old.video_id
     or new.content is distinct from old.content then
    raise exception 'Không được sửa nội dung bình luận đã gửi (BR31)' using errcode = 'P0001';
  end if;
  if new.status is distinct from old.status then
    new.auto_hidden := false; -- Admin đã xem lại; blocked_word giữ để biết vì sao từng bị ẩn
  end if;
  return new;
end;
$$;

drop trigger if exists trg_short_video_comments_check on public.short_video_comments;
create trigger trg_short_video_comments_check
  before insert or update on public.short_video_comments
  for each row execute function public.check_video_comment();

-- ---------------------------------------------------------------------
-- 4. View cho API: video + số tim + số bình luận đang hiện (chỉ máy chủ đọc)
-- ---------------------------------------------------------------------
create or replace view public.short_video_list with (security_invoker = true) as
select v.id, v.youtube_id, v.title, v.channel_name, v.is_visible, v.created_at, v.updated_at,
       (select count(*) from public.short_video_likes l where l.video_id = v.id)::int as like_count,
       (select count(*) from public.short_video_comments c
         where c.video_id = v.id and c.status = 'approved')::int as comment_count
from public.short_videos v;

-- ---------------------------------------------------------------------
-- 5. Quyền + RLS. App và Web đều đi qua API (service_role) nên bảng tim, bình luận, view không mở cho anon key.
-- ---------------------------------------------------------------------
revoke all on public.short_videos, public.short_video_likes, public.short_video_comments, public.short_video_list
  from anon, authenticated;
grant select on public.short_videos to anon;
grant select, insert, update, delete on public.short_videos to authenticated;
grant select, insert, update, delete
  on public.short_videos, public.short_video_likes, public.short_video_comments to service_role;
grant select on public.short_video_list to service_role;
alter table public.short_videos         enable row level security;
alter table public.short_video_likes    enable row level security;
alter table public.short_video_comments enable row level security;
drop policy if exists short_videos_public_read on public.short_videos;
drop policy if exists short_videos_admin_all   on public.short_videos;
-- short_videos: ai cũng đọc được video đang hiện; chỉ Admin thêm / sửa / xóa
create policy short_videos_public_read on public.short_videos
  for select to anon, authenticated using (is_visible);
create policy short_videos_admin_all on public.short_videos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy bảng mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi: so_bang = 3, rls_bat = 3, so_video = 0 (lần chạy đầu)
select count(*) as so_bang, count(*) filter (where relrowsecurity) as rls_bat,
       (select count(*) from public.short_videos) as so_video
from pg_class
where oid in ('public.short_videos'::regclass, 'public.short_video_likes'::regclass,
              'public.short_video_comments'::regclass);
