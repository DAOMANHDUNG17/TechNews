-- Kiểm thử 1 bài nhiều danh mục (06_nhieu_danh_muc.sql) trên Postgres LOCAL (mô phỏng Supabase).
-- Chạy sau 01–06. Mọi thay đổi nằm trong transaction và ROLLBACK ở cuối.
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
-- Mã danh mục của bài, danh mục chính đứng đầu
create or replace function pg_temp.ma_dm(bai bigint) returns text language sql as $$
  select array_to_string(category_codes, ',') from public_articles where id = bai $$;

select set_config('test.sv1', (select id::text from profiles where email='sv1@technews.test'), true);
select set_config('test.admin', (select id::text from profiles where role='admin' limit 1), true);

-- Danh mục thử t1..t4, 1 bài thử danh mục chính t1
insert into categories(code,name,sort_order) values ('t1','Thử 1',91),('t2','Thử 2',92),('t3','Thử 3',93),('t4','Thử 4',94);
insert into articles(title,category_id,summary,content,source_name,source_url,created_by)
select 'Bài thử', id, 's','c','n','https://e.com', current_setting('test.admin')::uuid from categories where code='t1';
select set_config('test.bai', (select id::text from articles where title='Bài thử'), true);

select pg_temp.mong_doi('DATA', 'Mọi bài (cả bài có sẵn) đều có danh mục chính trong article_categories',
  not exists (select 1 from articles a where not exists
    (select 1 from article_categories ac where ac.article_id=a.id and ac.category_id=a.category_id)));
select pg_temp.mong_doi('DATA', 'Bài công khai cũ: categories có đúng 1 phần tử = danh mục chính',
  (select bool_and(jsonb_array_length(categories)=1 and categories->0->>'code'=category_code) from public_articles));

select set_extra_categories(current_setting('test.bai')::bigint, array(select id from categories where code in ('t3','t2')));
update articles set status='published' where id=current_setting('test.bai')::bigint;
select pg_temp.mong_doi('VIEW', 'Danh mục chính đứng đầu, danh mục phụ theo sort_order',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't1,t2,t3');
select pg_temp.mong_doi('VIEW', 'Lọc theo danh mục phụ ra bài, mỗi bài 1 dòng',
  (select count(*)=1 from public_articles where category_codes @> '{t3}'));
select pg_temp.mong_doi_loi('UQ', 'Không gắn trùng 1 danh mục 2 lần',
  $q$insert into article_categories(article_id,category_id) select current_setting('test.bai')::bigint, id from categories where code='t2'$q$);

select set_extra_categories(current_setting('test.bai')::bigint, array(select id from categories where code in ('t1','t4')));
select pg_temp.mong_doi('SET', 'Thay danh mục phụ: bỏ cái cũ, thêm cái mới, gửi cả danh mục chính cũng không trùng',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't1,t4');
select pg_temp.mong_doi_loi('SET', 'Danh mục phụ không tồn tại bị chặn',
  $q$select set_extra_categories(current_setting('test.bai')::bigint, array[999999]::bigint[])$q$);
select pg_temp.mong_doi('SET', 'Bị chặn thì danh mục phụ cũ còn nguyên',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't1,t4');

update articles set category_id=(select id from categories where code='t2') where id=current_setting('test.bai')::bigint;
select pg_temp.mong_doi('MAIN', 'Đổi danh mục chính: bỏ chính cũ, giữ danh mục phụ',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't2,t4');
update articles set category_id=(select id from categories where code='t4') where id=current_setting('test.bai')::bigint;
select pg_temp.mong_doi('MAIN', 'Danh mục phụ được nâng thành chính, không trùng',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4');
select set_extra_categories(current_setting('test.bai')::bigint, array(select id from categories where code='t1'));

update categories set is_visible=false where code='t1';
select pg_temp.mong_doi('BR05', 'Ẩn danh mục phụ: bài vẫn công khai, mất nhãn và không lọc ra theo mã đó',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4'
  and not exists (select 1 from public_articles where category_codes @> '{t1}'));
update categories set is_visible=true where code='t1';
select pg_temp.mong_doi('BR06', 'Hiện lại danh mục phụ: nhãn trở lại',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4,t1');
update categories set is_visible=false where code='t4';
select pg_temp.mong_doi('BR05', 'Ẩn danh mục chính: bài không còn công khai dù danh mục phụ đang hiện',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) is null);
update categories set is_visible=true where code='t4';

select pg_temp.mong_doi_loi('BR07', 'Không xóa được danh mục đang là danh mục phụ', $q$delete from categories where code='t1'$q$);
select pg_temp.mong_doi_loi('BR07', 'Không xóa được danh mục đang là danh mục chính', $q$delete from categories where code='t4'$q$);
select set_extra_categories(current_setting('test.bai')::bigint, '{}');
delete from categories where code='t1';
select pg_temp.mong_doi('BR07', 'Bỏ hết danh mục phụ (mảng rỗng) thì xóa được danh mục đó',
  not exists (select 1 from categories where code='t1') and pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4');

-- ===== RLS =====
select set_extra_categories(current_setting('test.bai')::bigint, array(select id from categories where code='t2'));
insert into articles(title,category_id,created_by) select 'Nháp thử', id, current_setting('test.admin')::uuid from categories where code='t3';
insert into comments(article_id,user_id,content) values (current_setting('test.bai')::bigint, current_setting('test.sv1')::uuid, 'Thử');
update comments set status='approved', reviewed_by=current_setting('test.admin')::uuid where content='Thử';
select set_config('test.nhap', (select id::text from articles where title='Nháp thử'), true);
set local role anon;
select pg_temp.mong_doi('RLS', 'Khách đọc được view công khai kèm danh mục phụ',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4,t2');
select pg_temp.mong_doi('RLS', 'Khách không thấy danh mục của bài nháp',
  not exists (select 1 from article_categories where article_id=current_setting('test.nhap')::bigint));
select pg_temp.mong_doi('RLS', 'Khách vẫn đọc được bình luận đã duyệt (policy dùng view public_articles)',
  exists (select 1 from comments where content='Thử'));
select pg_temp.mong_doi_loi('RLS', 'Khách không gọi được set_extra_categories',
  $q$select set_extra_categories(1, '{}')$q$);
reset role;
select set_config('request.jwt.claim.sub', current_setting('test.sv1'), true);
set local role authenticated;
select pg_temp.mong_doi_loi('RLS', 'Sinh viên không gắn được danh mục cho bài',
  $q$insert into article_categories(article_id,category_id) select current_setting('test.bai')::bigint, id from categories where code='t3'$q$);
reset role;
set local role service_role;
select set_extra_categories(current_setting('test.bai')::bigint, array(select id from categories where code='t3'));
reset role;
select pg_temp.mong_doi('RLS', 'API (service_role) đổi được danh mục phụ',
  pg_temp.ma_dm(current_setting('test.bai')::bigint) = 't4,t3');

delete from articles where id=current_setting('test.nhap')::bigint;
select pg_temp.mong_doi('DATA', 'Xóa bài thì dòng danh mục của bài mất theo',
  not exists (select 1 from article_categories where article_id=current_setting('test.nhap')::bigint));

\o
select trang_thai, ma, mo_ta from ket_qua;
select count(*) filter (where trang_thai='PASS') as so_pass, count(*) as tong from ket_qua;
rollback;
