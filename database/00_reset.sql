-- =====================================================================
-- TechNews 2 — 00_reset.sql
-- CẢNH BÁO: XÓA TOÀN BỘ bảng/dữ liệu TechNews trong schema public.
-- Chỉ chạy khi cả nhóm đồng ý làm lại database từ đầu.
-- Không xóa tài khoản trong Supabase Auth (auth.users).
-- =====================================================================
drop trigger if exists trg_auth_user_created on auth.users;
-- Hiểu nhanh, hỏi AI (13_hieu_nhanh.sql); hàm mark_quick_points_outdated xóa sau bảng articles
drop table if exists public.article_quick_points cascade;
drop table if exists public.ai_question_usage    cascade;
drop function if exists public.use_ai_question(uuid, integer, integer);
drop function if exists public.refund_ai_question(uuid);
-- Video ngắn (12_video_ngan.sql)
drop view  if exists public.short_video_list;
drop table if exists public.short_video_comments cascade;
drop table if exists public.short_video_likes    cascade;
drop table if exists public.short_videos         cascade;
drop function if exists public.check_video_comment();
-- Từ cấm (08_loc_tu_cam.sql); bảng comments xóa ở phần Giai đoạn 2
drop table if exists public.banned_words cascade;
drop function if exists public.tim_tu_cam(text);
drop function if exists public.chuan_hoa_binh_luan(text);
-- 1 bài nhiều danh mục (06_nhieu_danh_muc.sql)
drop view  if exists public.public_articles cascade;
drop table if exists public.article_categories cascade;
drop function if exists public.set_extra_categories(bigint, bigint[]);
-- Giai đoạn 2 (04_giai_doan_2.sql)
drop table if exists public.comments           cascade;
drop table if exists public.article_likes      cascade;
drop table if exists public.reading_history    cascade;
drop table if exists public.gold_price_history cascade;
drop table if exists public.gold_prices        cascade;
drop table if exists public.exchange_rates     cascade;
drop function if exists public.check_comment();
drop function if exists public.log_gold_price();
drop function if exists public.keep_prev_rate();
-- Giai đoạn 1
drop view  if exists public.admin_stats;
drop view  if exists public.public_articles;
drop table if exists public.feedback   cascade;
drop table if exists public.favorites  cascade;
drop table if exists public.articles   cascade;
drop table if exists public.categories cascade;
drop table if exists public.profiles   cascade;
drop function if exists public.mark_quick_points_outdated();
drop function if exists public.handle_new_user();
drop function if exists public.check_article_status();
drop function if exists public.sync_main_category();
drop function if exists public.check_feedback();
drop function if exists public.set_updated_at();
drop function if exists public.is_admin();
drop function if exists public.is_active_user();
