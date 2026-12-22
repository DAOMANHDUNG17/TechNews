-- =====================================================================
-- TechNews 2 — 04_giai_doan_2.sql
-- Giai đoạn 2: Tiện ích (giá vàng, tỷ giá) + Tương tác (lịch sử đọc, thích, bình luận).
-- Chạy SAU 01, 02 (cần set_updated_at, is_admin, is_active_user, articles, profiles).
-- Chỉ THÊM bảng mới, không sửa bảng cũ. Chạy lại nhiều lần được.
-- Nguồn: giai-doan-2/DacTa_ThietKe_GiaiDoan2 (BR19–BR34, mục 7) – Dũng duyệt 18/12/2026
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. gold_prices — giá vàng do Admin nhập (Module C – Khánh)
-- ---------------------------------------------------------------------
create table if not exists public.gold_prices (
  id          bigint      generated always as identity primary key,
  name        text        not null,
  unit        text        not null default 'luong',
  buy_price   bigint      not null,
  sell_price  bigint      not null,
  sort_order  int         not null default 0,
  is_visible  boolean     not null default true,
  updated_by  uuid        references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint gold_prices_name_len   check (char_length(btrim(name)) between 1 and 100),
  constraint gold_prices_unit_check check (unit in ('luong', 'chi')),                                  -- BR22
  constraint gold_prices_gia_check  check (buy_price > 0 and sell_price >= buy_price
                                           and sell_price <= 1000000000)                                -- BR22
);
create unique index if not exists gold_prices_name_uq on public.gold_prices (lower(btrim(name)));
create index if not exists gold_prices_sort_idx on public.gold_prices (sort_order, id);

drop trigger if exists trg_gold_prices_updated_at on public.gold_prices;
create trigger trg_gold_prices_updated_at
  before update on public.gold_prices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. gold_price_history — mỗi lần thêm mới hoặc đổi giá (Module C)
-- ---------------------------------------------------------------------
create table if not exists public.gold_price_history (
  id             bigint      generated always as identity primary key,
  gold_price_id  bigint      not null references public.gold_prices (id) on delete cascade,
  buy_price      bigint      not null,
  sell_price     bigint      not null,
  recorded_by    uuid        references public.profiles (id) on delete set null,
  recorded_at    timestamptz not null default now()
);
create index if not exists gold_price_history_idx
  on public.gold_price_history (gold_price_id, recorded_at desc, id desc);

-- BR22: thêm mới hoặc đổi giá -> tự ghi 1 dòng lịch sử. Đổi tên/thứ tự/ẩn hiện thì không ghi.
create or replace function public.log_gold_price()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT'
     or new.buy_price is distinct from old.buy_price
     or new.sell_price is distinct from old.sell_price then
    insert into public.gold_price_history (gold_price_id, buy_price, sell_price, recorded_by)
    values (new.id, new.buy_price, new.sell_price, new.updated_by);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_gold_price_history on public.gold_prices;
create trigger trg_gold_price_history
  after insert or update on public.gold_prices
  for each row execute function public.log_gold_price();

-- ---------------------------------------------------------------------
-- 3. reading_history — lượt đọc theo ngày (Module A – Dũng)
--    read_on = ngày theo giờ Việt Nam, do API tính và ghi (BR23).
-- ---------------------------------------------------------------------
create table if not exists public.reading_history (
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  article_id  bigint      not null references public.articles (id) on delete cascade,
  read_on     date        not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  read_at     timestamptz not null default now(),
  primary key (user_id, article_id, read_on)                                                           -- BR24
);
create index if not exists reading_history_user_idx on public.reading_history (user_id, read_at desc);
create index if not exists reading_history_day_idx  on public.reading_history (read_on);

-- ---------------------------------------------------------------------
-- 4. article_likes — lượt thích (Module B – Thịnh)
-- ---------------------------------------------------------------------
create table if not exists public.article_likes (
  user_id     uuid        not null references public.profiles (id) on delete cascade,
  article_id  bigint      not null references public.articles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, article_id)                                                                    -- BR26
);
create index if not exists article_likes_article_idx on public.article_likes (article_id);

-- ---------------------------------------------------------------------
-- 5. comments — bình luận, Admin duyệt (Module C – Khánh)
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id           bigint      generated always as identity primary key,
  article_id   bigint      not null references public.articles (id) on delete cascade,
  user_id      uuid        not null references public.profiles (id) on delete cascade,
  content      text        not null,
  status       text        not null default 'pending',
  reviewed_by  uuid        references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint comments_content_len   check (char_length(btrim(content)) between 1 and 500),             -- BR29
  constraint comments_status_check  check (status in ('pending', 'approved', 'hidden'))                -- BR30
);
create index if not exists comments_article_idx on public.comments (article_id, status, created_at desc);
create index if not exists comments_user_idx    on public.comments (user_id, created_at desc);
create index if not exists comments_status_idx  on public.comments (status, created_at desc);

drop trigger if exists trg_comments_updated_at on public.comments;
create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- BR30 (luồng trạng thái), BR31 (không sửa nội dung, lưu người duyệt), BR32 (chống gửi trùng 1 phút)
create or replace function public.check_comment()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.status      := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    if exists (
      select 1 from public.comments c
      where c.user_id = new.user_id
        and c.article_id = new.article_id
        and btrim(c.content) = btrim(new.content)
        and c.created_at > now() - interval '1 minute'
    ) then
      raise exception 'Bình luận trùng nội dung vừa gửi, vui lòng đợi 1 phút (BR32)' using errcode = 'P0001';
    end if;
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
    if new.reviewed_by is null then
      raise exception 'Thiếu reviewed_by (Admin duyệt)' using errcode = 'P0001';
    end if;
    new.reviewed_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_comments_check on public.comments;
create trigger trg_comments_check
  before insert or update on public.comments
  for each row execute function public.check_comment();


-- ---------------------------------------------------------------------
-- 6. exchange_rates — tỷ giá tham khảo lần gần nhất + lần trước (Module B – Thịnh)
--    API lấy từ ExchangeRate-API rồi ghi vào đây; trigger tự giữ giá lần trước để App hiện ▲/▼ (BR20).
-- ---------------------------------------------------------------------
create table if not exists public.exchange_rates (
  code               text          primary key,
  rate_vnd           numeric(18,4) not null,
  prev_rate_vnd      numeric(18,4),
  source_updated_at  timestamptz   not null,
  fetched_at         timestamptz   not null default now(),
  constraint exchange_rates_code_check check (code ~ '^[A-Z]{3}$'),
  constraint exchange_rates_rate_check check (rate_vnd > 0)
);

-- Giá đổi thì chuyển giá cũ sang prev_rate_vnd; giá không đổi thì giữ prev cũ
create or replace function public.keep_prev_rate()
returns trigger
language plpgsql
as $$
begin
  if new.rate_vnd is distinct from old.rate_vnd then
    new.prev_rate_vnd := old.rate_vnd;
  else
    new.prev_rate_vnd := old.prev_rate_vnd;
  end if;
  new.fetched_at := now();
  return new;
end;
$$;

drop trigger if exists trg_exchange_rates_prev on public.exchange_rates;
create trigger trg_exchange_rates_prev
  before update on public.exchange_rates
  for each row execute function public.keep_prev_rate();

-- ---------------------------------------------------------------------
-- 7. RLS (lớp bảo vệ thứ 2; API dùng service_role nên phải tự kiểm tra quyền)
-- ---------------------------------------------------------------------
alter table public.gold_prices        enable row level security;
alter table public.gold_price_history enable row level security;
alter table public.reading_history    enable row level security;
alter table public.article_likes      enable row level security;
alter table public.comments           enable row level security;
alter table public.exchange_rates     enable row level security;

-- gold_prices: ai cũng đọc loại đang hiện; Admin toàn quyền
drop policy if exists gold_prices_public_read on public.gold_prices;
drop policy if exists gold_prices_admin_all   on public.gold_prices;
create policy gold_prices_public_read on public.gold_prices
  for select to anon, authenticated using (is_visible = true);
create policy gold_prices_admin_all on public.gold_prices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- gold_price_history: không có policy -> chỉ service_role (API) đọc/ghi
revoke all on public.gold_price_history from anon, authenticated;

-- exchange_rates: ai cũng đọc; chỉ service_role (API) ghi
drop policy if exists exchange_rates_public_read on public.exchange_rates;
create policy exchange_rates_public_read on public.exchange_rates
  for select to anon, authenticated using (true);

-- reading_history: chỉ của chính mình, tài khoản đang hoạt động (BR12, BR18)
drop policy if exists reading_history_own_select on public.reading_history;
drop policy if exists reading_history_own_insert on public.reading_history;
drop policy if exists reading_history_own_update on public.reading_history;
drop policy if exists reading_history_own_delete on public.reading_history;
create policy reading_history_own_select on public.reading_history
  for select to authenticated using (user_id = auth.uid());
create policy reading_history_own_insert on public.reading_history
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy reading_history_own_update on public.reading_history
  for update to authenticated using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid());
create policy reading_history_own_delete on public.reading_history
  for delete to authenticated using (user_id = auth.uid() and public.is_active_user());

-- article_likes: chỉ của chính mình (đếm lượt thích đi qua API)
drop policy if exists article_likes_own_select on public.article_likes;
drop policy if exists article_likes_own_insert on public.article_likes;
drop policy if exists article_likes_own_delete on public.article_likes;
create policy article_likes_own_select on public.article_likes
  for select to authenticated using (user_id = auth.uid());
create policy article_likes_own_insert on public.article_likes
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy article_likes_own_delete on public.article_likes
  for delete to authenticated using (user_id = auth.uid() and public.is_active_user());

-- comments: ai cũng đọc bình luận đã duyệt của bài công khai; người viết đọc của mình + gửi mới; Admin toàn quyền
drop policy if exists comments_public_read on public.comments;
drop policy if exists comments_own_select  on public.comments;
drop policy if exists comments_own_insert  on public.comments;
drop policy if exists comments_admin_all   on public.comments;
create policy comments_public_read on public.comments
  for select to anon, authenticated
  using (status = 'approved'
         and exists (select 1 from public.public_articles p where p.id = article_id));
create policy comments_own_select on public.comments
  for select to authenticated using (user_id = auth.uid());
create policy comments_own_insert on public.comments
  for insert to authenticated with check (user_id = auth.uid() and public.is_active_user());
create policy comments_admin_all on public.comments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
