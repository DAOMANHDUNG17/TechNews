-- =====================================================================
-- TechNews 2 — 08_loc_tu_cam.sql
-- Tự lọc bình luận bằng danh sách từ cấm (thay BR30 cũ "bình luận mới phải chờ duyệt").
-- Chạy SAU 04 (và 05, 06, 07). Không xóa bình luận nào. Chạy lại nhiều lần được.
--
--   - Bình luận mới không có từ cấm -> approved (hiện ngay).
--   - Có từ cấm                     -> hidden, auto_hidden = true, blocked_word = từ đã khớp.
--   - Admin vẫn đổi được approved <-> hidden; đổi tay thì auto_hidden = false.
-- So khớp NGUYÊN TỪ / NGUYÊN CỤM, không phân biệt hoa thường và dấu.
-- LƯU Ý: bỏ dấu nên từ 1 âm tiết dễ trùng từ bình thường ("chó" = "cho", "ngu" = "ngữ") -> nên cấm cả cụm từ.
-- Chạy lại 04 sẽ đưa trigger về bản cũ -> phải chạy lại file này ngay sau đó.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Chuẩn hóa: bỏ dấu, chữ thường, ký tự không phải chữ/số -> khoảng trắng, gộp khoảng trắng
--    unaccent chỉ là STABLE (từ điển đổi được) nên phải bọc lại thành IMMUTABLE mới dùng cho cột sinh tự động.
--    NFKC: chữ gõ kiểu dấu tổ hợp hay chữ toàn khổ cũng về cùng 1 dạng. Bỏ dấu TRƯỚC lower để không phụ thuộc collation.
-- ---------------------------------------------------------------------
create extension if not exists unaccent with schema extensions;

create or replace function public.chuan_hoa_binh_luan(p_chu text)
returns text
language sql
immutable
set search_path = extensions, public
as $$
  select btrim(regexp_replace(
    lower(replace(replace(unaccent('unaccent', normalize(p_chu, NFKC)), 'đ', 'd'), 'Đ', 'D')),
    '[^a-z0-9]+', ' ', 'g'));
$$;

-- ---------------------------------------------------------------------
-- 2. banned_words — danh sách từ cấm (Module C – Khánh)
-- ---------------------------------------------------------------------
create table if not exists public.banned_words (
  id               bigint      generated always as identity primary key,
  word             text        not null,
  word_normalized  text        generated always as (public.chuan_hoa_binh_luan(word)) stored,
  created_by       uuid        references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  constraint banned_words_word_len check (char_length(btrim(word)) between 1 and 50),
  -- Chỉ toàn dấu câu / emoji thì chuẩn hóa ra rỗng, không so khớp được
  constraint banned_words_co_chu   check (word_normalized <> ''),
  constraint banned_words_uq       unique (word_normalized)
);

-- ---------------------------------------------------------------------
-- 3. comments: vì sao bị tự ẩn
-- ---------------------------------------------------------------------
alter table public.comments
  add column if not exists auto_hidden  boolean not null default false,
  add column if not exists blocked_word text;

-- Từ cấm đầu tiên (thêm trước) có trong nội dung; không có -> null.
-- security definer: sinh viên không đọc được banned_words (RLS) nhưng bình luận của họ vẫn phải bị lọc.
create or replace function public.tim_tu_cam(p_noi_dung text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  with nd as materialized (select ' ' || public.chuan_hoa_binh_luan(p_noi_dung) || ' ' as chu)
  select b.word
  from public.banned_words b, nd
  where position(' ' || b.word_normalized || ' ' in nd.chu) > 0
  order by b.id
  limit 1;
$$;

-- ---------------------------------------------------------------------
-- 4. Trigger bình luận: tự lọc khi thêm; BR31 (không sửa nội dung), BR32 (chống gửi trùng 1 phút) giữ nguyên
-- ---------------------------------------------------------------------
create or replace function public.check_comment()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if exists (
      select 1 from public.comments c
      where c.user_id = new.user_id
        and c.article_id = new.article_id
        and btrim(c.content) = btrim(new.content)
        and c.created_at > now() - interval '1 minute'
    ) then
      raise exception 'Bình luận trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR32)' using errcode = 'P0001';
    end if;
    new.blocked_word := public.tim_tu_cam(new.content);
    new.auto_hidden  := new.blocked_word is not null;
    new.status       := case when new.auto_hidden then 'hidden' else 'approved' end;
    new.reviewed_by  := null;
    new.reviewed_at  := now();
    return new;
  end if;

  -- UPDATE: người viết, bài và nội dung không đổi (BR31)
  if new.user_id is distinct from old.user_id
     or new.article_id is distinct from old.article_id
     or new.content is distinct from old.content then
    raise exception 'Không được sửa nội dung bình luận đã gửi (BR31)' using errcode = 'P0001';
  end if;

  if new.status is distinct from old.status then
    if not (
         (old.status = 'pending'  and new.status in ('approved', 'hidden'))
      or (old.status = 'approved' and new.status = 'hidden')
      or (old.status = 'hidden'   and new.status = 'approved')
    ) then
      raise exception 'Không được chuyển bình luận từ % sang % (BR30)', old.status, new.status
        using errcode = 'P0001';
    end if;
    -- technews.he_thong = 'on': chỉ bước dọn ở mục 6 bật, hệ thống tự lọc nên không có người duyệt
    if coalesce(current_setting('technews.he_thong', true), '') <> 'on' then
      if new.reviewed_by is null then
        raise exception 'Thiếu reviewed_by (Admin duyệt)' using errcode = 'P0001';
      end if;
      new.auto_hidden := false; -- Admin đã xem lại; blocked_word giữ để biết vì sao từng bị ẩn
    end if;
    new.reviewed_at := now();
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Từ cấm mẫu. Phải có TRƯỚC bước dọn ở mục 6. Chọn cụm từ không trùng từ bình thường khi bỏ dấu.
-- ---------------------------------------------------------------------
insert into public.banned_words (word) values
  ('địt mẹ'), ('địt con mẹ'), ('đụ mẹ'), ('đkm'), ('đcm'), ('vcl'),
  ('óc chó'), ('ngu như chó'), ('ngu như bò'), ('thằng ngu'),
  ('khốn nạn'), ('khốn kiếp'), ('súc vật'),
  ('lừa đảo'), ('kiếm tiền online'), ('vay tiền nhanh'), ('nhà cái uy tín')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 6. Dọn bình luận cũ đang chờ duyệt: lọc như bình luận mới.
--    Không có Admin nào duyệt -> bật biến phiên cho trigger biết đây là hệ thống; biến tự mất khi commit.
-- ---------------------------------------------------------------------
set local technews.he_thong = 'on';
update public.comments c
set status       = case when t.tu is null then 'approved' else 'hidden' end,
    auto_hidden  = t.tu is not null,
    blocked_word = t.tu
from (select id, public.tim_tu_cam(content) as tu from public.comments where status = 'pending') t
where c.id = t.id;
set local technews.he_thong = 'off';

-- ---------------------------------------------------------------------
-- 7. Quyền + RLS: chỉ Admin đọc/ghi từ cấm
-- ---------------------------------------------------------------------
revoke all on public.banned_words from anon;
grant select, insert, update, delete on public.banned_words to authenticated, service_role;
alter table public.banned_words enable row level security;
drop policy if exists banned_words_admin_all on public.banned_words;
create policy banned_words_admin_all on public.banned_words
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on function public.chuan_hoa_binh_luan(text) from public, anon;
revoke all on function public.tim_tu_cam(text)          from public, anon;
grant execute on function public.chuan_hoa_binh_luan(text) to authenticated, service_role;
grant execute on function public.tim_tu_cam(text)          to authenticated, service_role;

commit;

-- Báo Supabase API nạp lại cấu trúc để thấy bảng và cột mới ngay
notify pgrst, 'reload schema';

-- Kết quả mong đợi: so_tu_cam = 17 (lần chạy đầu), cho_duyet = 0
select (select count(*) from public.banned_words)  as so_tu_cam,
       count(*) filter (where status = 'pending')  as cho_duyet,
       count(*) filter (where status = 'approved') as da_duyet,
       count(*) filter (where status = 'hidden')   as da_an,
       count(*) filter (where auto_hidden)         as tu_an
from public.comments;
