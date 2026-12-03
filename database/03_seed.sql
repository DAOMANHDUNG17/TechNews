-- =====================================================================
-- TechNews 2 — 03_seed.sql
-- Dữ liệu mẫu (giả lập, không phải dữ liệu cá nhân thật). Chạy lại được.
--
-- TRƯỚC KHI CHẠY: tạo 3 tài khoản thử trong Supabase Dashboard
--   Authentication > Users > Add user (tick "Auto Confirm User"):
--     admin@technews.test   (sẽ được nâng lên admin)
--     sv1@technews.test     (student)
--     sv2@technews.test     (student)
--   Mật khẩu do nhóm tự đặt, KHÔNG ghi vào repo.
-- Nếu chưa có admin@technews.test, script chỉ tạo danh mục và báo NOTICE.
-- =====================================================================

-- 1. Danh mục (≥ 5) — 1 danh mục ẩn để thử BR06
insert into public.categories (code, name, description, sort_order, is_visible) values
  ('ai',          'Trí tuệ nhân tạo', 'AI, học máy, mô hình ngôn ngữ',          1, true),
  ('lap-trinh',   'Lập trình',        'Ngôn ngữ, framework, công cụ lập trình', 2, true),
  ('bao-mat',     'Bảo mật',          'An toàn thông tin, lỗ hổng, bảo vệ dữ liệu', 3, true),
  ('di-dong',     'Di động',          'Android, iOS, thiết bị di động',         4, true),
  ('cloud-devops','Cloud & DevOps',   'Điện toán đám mây, CI/CD, hạ tầng',      5, true),
  ('phan-cung',   'Phần cứng',        'Chip, máy tính, linh kiện',              6, true),
  ('blockchain',  'Blockchain',       'Danh mục ẩn để thử BR06',                7, false)
on conflict ((lower(code))) do nothing;

-- 2. Hồ sơ thử: đặt tên + nâng quyền admin
update public.profiles set full_name = 'Quản trị viên', role = 'admin'
  where lower(email) = 'admin@technews.test';
update public.profiles set full_name = 'Sinh viên Một'
  where lower(email) = 'sv1@technews.test' and full_name = '';
update public.profiles set full_name = 'Sinh viên Hai'
  where lower(email) = 'sv2@technews.test' and full_name = '';

-- 3. Bài viết mẫu: tạo ở draft (BR01) rồi chuyển trạng thái theo đúng luồng (BR02)
do $$
declare
  ma_admin uuid;
  bai record;
  ma_bai bigint;
begin
  select id into ma_admin from public.profiles where lower(email) = 'admin@technews.test';
  if ma_admin is null then
    raise notice 'Chưa có tài khoản admin@technews.test -> bỏ qua bài viết mẫu.';
    return;
  end if;

  -- trang_thai_cuoi: published | draft | hidden
  for bai in
    select * from (values
      ('ai',           'Mô hình ngôn ngữ lớn là gì? Giải thích cho sinh viên năm nhất',
       'Tổng quan về LLM và cách chúng được huấn luyện.',
       'Bài viết giới thiệu khái niệm mô hình ngôn ngữ lớn, dữ liệu huấn luyện và giới hạn của chúng.',
       'Nên học thêm xác suất thống kê và Python trước khi tìm hiểu sâu.',
       'Google for Developers', 'https://developers.google.com/machine-learning', 'published'),
      ('lap-trinh',    'Java 21 có gì mới cho lập trình viên Android',
       'Điểm qua các tính năng ngôn ngữ đáng chú ý.',
       'Record, pattern matching và virtual threads: tính năng nào dùng được trên Android.',
       'Hữu ích cho môn Lập trình hướng đối tượng và Lập trình di động.',
       'Oracle Java', 'https://dev.java', 'published'),
      ('bao-mat',      '5 thói quen bảo mật tài khoản sinh viên nên có',
       'Mật khẩu mạnh, xác thực 2 lớp và hơn thế nữa.',
       'Hướng dẫn các bước cơ bản để bảo vệ tài khoản học tập và mạng xã hội.',
       'Áp dụng ngay cho tài khoản email trường.',
       'OWASP', 'https://owasp.org', 'published'),
      ('di-dong',      'RecyclerView: hiển thị danh sách hiệu quả trên Android',
       'Vì sao nên dùng RecyclerView thay cho ListView.',
       'Giải thích Adapter, ViewHolder và LayoutManager qua ví dụ đơn giản.',
       'Kiến thức trực tiếp dùng trong bài tập lớn Android.',
       'Android Developers', 'https://developer.android.com/develop/ui/views/layout/recyclerview', 'published'),
      ('cloud-devops', 'GitHub Actions cơ bản: tự động kiểm thử khi push code',
       'Thiết lập CI đầu tiên cho dự án nhóm.',
       'Cách viết workflow chạy test mỗi khi có pull request.',
       'Giúp nhóm phát hiện lỗi sớm trước khi gộp code.',
       'GitHub Docs', 'https://docs.github.com/actions', 'published'),
      ('phan-cung',    'Chip ARM và x86 khác nhau thế nào',
       'So sánh kiến trúc vi xử lý phổ biến.',
       'Tìm hiểu vì sao điện thoại dùng ARM còn đa số máy tính dùng x86.',
       'Liên quan môn Kiến trúc máy tính.',
       'Arm', 'https://www.arm.com', 'published'),
      ('blockchain',   'Blockchain hoạt động như thế nào',
       'Bài thuộc danh mục bị ẩn để thử BR06.',
       'Bài này đã xuất bản nhưng không hiện trên App vì danh mục đang ẩn.',
       null,
       'Ethereum', 'https://ethereum.org', 'published'),
      ('ai',           'Bản nháp: Xu hướng AI năm tới',
       null, null, null, null, null, 'draft'),
      ('bao-mat',      'Bài đã ẩn: Sự cố rò rỉ dữ liệu (mẫu thử)',
       'Bài này đã bị Admin ẩn để thử TC03.',
       'Nội dung mẫu cho bài bị ẩn.',
       null,
       'Ví dụ', 'https://example.com', 'hidden')
    ) as t(ma_danh_muc, tieu_de, mo_ta, noi_dung, ghi_chu_sv, ten_nguon, link_nguon, trang_thai_cuoi)
  loop
    continue when exists (select 1 from public.articles where title = bai.tieu_de);

    -- Tạo bài ở danh mục hiển thị tạm (nếu danh mục đích đang ẩn thì xuất bản trước rồi mới chuyển)
    insert into public.articles (title, category_id, summary, content, student_note,
                                 source_name, source_url, status, created_by)
    select bai.tieu_de, c.id, bai.mo_ta, bai.noi_dung, bai.ghi_chu_sv,
           bai.ten_nguon, bai.link_nguon, 'draft', ma_admin
    from public.categories c where c.code = bai.ma_danh_muc
    returning id into ma_bai;

    if bai.trang_thai_cuoi in ('published', 'hidden') then
      -- Danh mục ẩn: tạm hiện để xuất bản đúng BR03, sau đó ẩn lại
      update public.categories set is_visible = true
        where code = bai.ma_danh_muc and code = 'blockchain';
      update public.articles set status = 'published' where id = ma_bai;
      update public.categories set is_visible = false
        where code = bai.ma_danh_muc and code = 'blockchain';
    end if;
    if bai.trang_thai_cuoi = 'hidden' then
      update public.articles set status = 'hidden' where id = ma_bai;
    end if;
  end loop;
end;
$$;

-- 4. Phản hồi mẫu (chỉ tạo khi có sv1 và chưa có phản hồi nào của sv1)
insert into public.feedback (user_id, type, title, content)
select p.id, 'topic_request', 'Đề xuất chủ đề Kotlin',
       'Mong ứng dụng có thêm bài viết về Kotlin cho người mới bắt đầu.'
from public.profiles p
where lower(p.email) = 'sv1@technews.test'
  and not exists (select 1 from public.feedback f where f.user_id = p.id);

-- 5. Kiểm tra nhanh
select 'categories' as bang, count(*) from public.categories
union all select 'articles',        count(*) from public.articles
union all select 'public_articles', count(*) from public.public_articles
union all select 'profiles',        count(*) from public.profiles
union all select 'feedback',        count(*) from public.feedback;
