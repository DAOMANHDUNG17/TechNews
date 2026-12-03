-- =====================================================================
-- TechNews 2 — 00_reset.sql
-- CẢNH BÁO: XÓA TOÀN BỘ bảng/dữ liệu TechNews trong schema public.
-- Chỉ chạy khi cả nhóm đồng ý làm lại database từ đầu.
-- Không xóa tài khoản trong Supabase Auth (auth.users).
-- =====================================================================
drop trigger if exists trg_auth_user_created on auth.users;
drop view  if exists public.admin_stats;
drop view  if exists public.public_articles;
drop table if exists public.feedback   cascade;
drop table if exists public.favorites  cascade;
drop table if exists public.articles   cascade;
drop table if exists public.categories cascade;
drop table if exists public.profiles   cascade;
drop function if exists public.handle_new_user();
drop function if exists public.check_article_status();
drop function if exists public.check_feedback();
drop function if exists public.set_updated_at();
drop function if exists public.is_admin();
drop function if exists public.is_active_user();
