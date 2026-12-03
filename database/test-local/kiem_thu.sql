-- Kiểm thử business rules + RLS trên Postgres LOCAL (mô phỏng Supabase).
-- Chạy sau 01, 02, 03. Mọi thay đổi nằm trong transaction và ROLLBACK ở cuối.
-- Mỗi dòng in ra: PASS/FAIL | mã | mô tả
\o /dev/null
begin;
create temp table ket_qua (ma text, mo_ta text, trang_thai text);
grant all on ket_qua to anon, authenticated;

create or replace function pg_temp.mong_doi_loi(ma text, mo_ta text, cau_lenh text) returns void
language plpgsql as $$
begin
  begin
    execute cau_lenh;
    insert into ket_qua values (ma, mo_ta, 'FAIL (không bị chặn)');
  exception when others then
    insert into ket_qua values (ma, mo_ta, 'PASS');
  end;
end $$;
create or replace function pg_temp.mong_doi(ma text, mo_ta text, dung boolean) returns void
language sql as $$ insert into ket_qua values (ma, mo_ta, case when dung then 'PASS' else 'FAIL' end) $$;

-- ===== Business rules (chạy với quyền postgres, giống service_role) =====
select pg_temp.mong_doi_loi('BR01', 'Tạo bài mới ở trạng thái published bị chặn',
  $q$insert into articles(title,category_id,status,created_by,summary,content,source_name,source_url)
     select 'x',1,'published',id,'a','b','c','https://a.vn' from profiles where role='admin'$q$);
select pg_temp.mong_doi_loi('BR02', 'Draft -> Hidden bị chặn',
  $q$update articles set status='hidden' where status='draft'$q$);
select pg_temp.mong_doi_loi('BR02', 'Published -> Draft bị chặn',
  $q$update articles set status='draft' where id=1$q$);
select pg_temp.mong_doi_loi('BR03', 'Xuất bản bản nháp thiếu nguồn bị chặn',
  $q$update articles set status='published' where status='draft'$q$);
select pg_temp.mong_doi_loi('BR03', 'Link nguồn http:// bị chặn',
  $q$update articles set source_url='http://a.vn' where id=1$q$);
select pg_temp.mong_doi_loi('BR03', 'Xuất bản vào danh mục đang ẩn bị chặn',
  $q$insert into articles(title,category_id,created_by,summary,content,source_name,source_url)
     select 'bai blockchain 2',(select id from categories where code='blockchain'),id,'a','b','c','https://a.vn' from profiles where role='admin';
     update articles set status='published' where title='bai blockchain 2'$q$);

-- BR04: ẩn rồi hiện lại giữ published_at
create temp table t_ngay as select published_at from articles where id=1;
update articles set status='hidden' where id=1;
update articles set status='published' where id=1;
select pg_temp.mong_doi('BR04', 'Ẩn rồi hiện lại giữ nguyên ngày xuất bản',
  (select a.published_at = t.published_at from articles a, t_ngay t where a.id=1));

-- BR05/BR06
select pg_temp.mong_doi('BR05', 'View công khai không có bài draft/hidden',
  not exists (select 1 from public_articles p join articles a using(id) where a.status<>'published'));
select pg_temp.mong_doi('BR06', 'Bài published trong danh mục ẩn không lên view công khai',
  not exists (select 1 from public_articles where category_code='blockchain'));
update categories set is_visible=false where code='ai';
select pg_temp.mong_doi('BR06', 'Ẩn danh mục AI: bài biến mất nhưng vẫn giữ trạng thái published',
  not exists (select 1 from public_articles where category_code='ai')
  and exists (select 1 from articles a join categories c on c.id=a.category_id where c.code='ai' and a.status='published'));
update categories set is_visible=true where code='ai';
select pg_temp.mong_doi('BR06', 'Hiện lại danh mục AI: bài xuất hiện lại',
  exists (select 1 from public_articles where category_code='ai'));

-- BR07, BR08
select pg_temp.mong_doi_loi('BR07', 'Xóa danh mục đang có bài bị chặn', $q$delete from categories where code='ai'$q$);
select pg_temp.mong_doi_loi('BR08', 'Tên danh mục trùng (khác hoa/thường) bị chặn',
  $q$insert into categories(code,name) values ('ai-2','LẬP TRÌNH')$q$);
select pg_temp.mong_doi_loi('BR08', 'Mã danh mục sai định dạng bị chặn',
  $q$insert into categories(code,name) values ('Lap Trinh!','Abc')$q$);

-- BR09
insert into favorites(user_id,article_id) select id,1 from profiles where email='sv1@technews.test';
select pg_temp.mong_doi_loi('BR09', 'Lưu trùng cùng bài bị chặn',
  $q$insert into favorites(user_id,article_id) select id,1 from profiles where email='sv1@technews.test'$q$);

-- BR11
insert into auth.users(email) values ('moi@technews.test');
select pg_temp.mong_doi('BR11', 'Tài khoản mới tự có hồ sơ vai trò student',
  (select role='student' from profiles where email='moi@technews.test'));
select pg_temp.mong_doi_loi('BR11', 'Vai trò ngoài student/admin bị chặn',
  $q$update profiles set role='editor' where email='moi@technews.test'$q$);

-- BR13, BR14, BR15, BR16
select pg_temp.mong_doi_loi('BR13', 'Báo link lỗi không gắn bài bị chặn',
  $q$insert into feedback(user_id,type,title,content) select id,'broken_link','Link lỗi','Link bài này không mở được' from profiles where email='sv2@technews.test'$q$);
select pg_temp.mong_doi_loi('BR16', 'Gửi trùng nội dung trong 1 phút bị chặn',
  $q$insert into feedback(user_id,type,title,content) select id,'topic_request','Lặp','Mong ứng dụng có thêm bài viết về Kotlin cho người mới bắt đầu.' from profiles where email='sv1@technews.test'$q$);
select pg_temp.mong_doi_loi('BR15', 'Trả lời thiếu replied_by bị chặn',
  $q$update feedback set admin_reply='Cảm ơn bạn' where id=1$q$);
update feedback set admin_reply='Cảm ơn bạn, nhóm sẽ bổ sung.', replied_by=(select id from profiles where role='admin'), status='resolved' where id=1;
select pg_temp.mong_doi('BR15', 'Admin trả lời: có replied_at, trạng thái resolved',
  (select replied_at is not null and status='resolved' from feedback where id=1));
select pg_temp.mong_doi_loi('BR14', 'Resolved -> new bị chặn', $q$update feedback set status='new' where id=1$q$);
select pg_temp.mong_doi_loi('BR15', 'Sửa nội dung phản hồi đã gửi bị chặn', $q$update feedback set content='Đổi nội dung khác đi nhé' where id=1$q$);

-- ===== RLS: giả lập người gọi thẳng Supabase bằng anon key =====
set local role anon;
select pg_temp.mong_doi('RLS', 'Khách chỉ thấy bài công khai (6 bài)', (select count(*)=6 from articles));
select pg_temp.mong_doi('RLS', 'Khách không thấy danh mục ẩn', not exists (select 1 from categories where code='blockchain'));
select pg_temp.mong_doi('RLS', 'Khách không thấy hồ sơ/phản hồi/bài lưu',
  (select count(*) from profiles)=0 and (select count(*) from feedback)=0 and (select count(*) from favorites)=0);
select pg_temp.mong_doi_loi('RLS', 'Khách thêm danh mục bị chặn', $q$insert into categories(code,name) values ('hack','Hack')$q$);
reset role;

-- Student sv2 (lấy sẵn id của sv1 trước khi đổi vai trò, vì sv2 không đọc được hồ sơ sv1)
select set_config('test.ma_sv1', (select id::text from profiles where email='sv1@technews.test'), true);
select set_config('request.jwt.claim.sub', (select id::text from profiles where email='sv2@technews.test'), true);
set local role authenticated;
select pg_temp.mong_doi('RLS', 'sv2 không thấy phản hồi và bài lưu của sv1',
  (select count(*) from feedback)=0 and (select count(*) from favorites)=0);
select pg_temp.mong_doi('RLS', 'sv2 chỉ thấy hồ sơ của mình', (select count(*)=1 from profiles));
select pg_temp.mong_doi_loi('RLS', 'sv2 lưu bài hộ sv1 bị chặn',
  $q$insert into favorites(user_id,article_id) values (current_setting('test.ma_sv1')::uuid, 2)$q$);
select pg_temp.mong_doi_loi('RLS', 'sv2 tự nâng quyền admin bị chặn',
  $q$do $d$ begin update profiles set role='admin' where id=auth.uid(); if not found then raise exception 'chặn'; end if; end $d$$q$);
select pg_temp.mong_doi_loi('RLS', 'sv2 sửa bài viết bị chặn',
  $q$do $d$ begin update articles set title='hack' where id=2; if not found then raise exception 'chặn'; end if; end $d$$q$);
select pg_temp.mong_doi_loi('RLS', 'sv2 đọc admin_stats bị chặn', $q$select * from admin_stats$q$);
insert into favorites(user_id,article_id) values (auth.uid(), 2);
select pg_temp.mong_doi('RLS', 'sv2 lưu bài của chính mình được', (select count(*)=1 from favorites));
reset role;

-- Admin
select set_config('request.jwt.claim.sub', (select id::text from profiles where role='admin'), true);
set local role authenticated;
select pg_temp.mong_doi('RLS', 'Admin thấy mọi bài (kể cả draft/hidden)', (select count(*) >= 9 from articles));
select pg_temp.mong_doi('RLS', 'Admin thấy mọi phản hồi', (select count(*) >= 1 from feedback));
reset role;

\o
select trang_thai, ma, mo_ta from ket_qua;
select count(*) filter (where trang_thai='PASS') as so_pass, count(*) as tong from ket_qua;
rollback;
