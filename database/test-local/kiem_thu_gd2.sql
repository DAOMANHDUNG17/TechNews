-- Kiểm thử Giai đoạn 2 (BR22–BR32 + RLS) trên Postgres LOCAL (mô phỏng Supabase).
-- Chạy sau 01, 02, 03, 04, 05. Mọi thay đổi nằm trong transaction và ROLLBACK ở cuối.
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

select set_config('test.sv1', (select id::text from profiles where email='sv1@technews.test'), true);
select set_config('test.sv2', (select id::text from profiles where email='sv2@technews.test'), true);
select set_config('test.admin', (select id::text from profiles where role='admin' limit 1), true);

-- ===== BR22 giá vàng =====
select pg_temp.mong_doi_loi('BR22', 'Giá mua lớn hơn giá bán bị chặn',
  $q$insert into gold_prices(name,unit,buy_price,sell_price) values ('Thu A','luong',200,100)$q$);
select pg_temp.mong_doi_loi('BR22', 'Giá mua bằng 0 bị chặn',
  $q$insert into gold_prices(name,unit,buy_price,sell_price) values ('Thu B','luong',0,100)$q$);
select pg_temp.mong_doi_loi('BR22', 'Giá bán quá 1 tỷ bị chặn',
  $q$insert into gold_prices(name,unit,buy_price,sell_price) values ('Thu C','luong',100,1000000001)$q$);
select pg_temp.mong_doi_loi('BR22', 'Đơn vị ngoài lượng/chỉ bị chặn',
  $q$insert into gold_prices(name,unit,buy_price,sell_price) values ('Thu D','gram',100,200)$q$);
select pg_temp.mong_doi_loi('BR22', 'Tên loại vàng trùng (khác hoa/thường, thừa khoảng trắng) bị chặn',
  $q$insert into gold_prices(name,unit,buy_price,sell_price) values ('  nhẫn TRÒN 9999 ','chi',100,200)$q$);
insert into gold_prices(name,unit,buy_price,sell_price,updated_by) values ('Thu E','chi',100,200,current_setting('test.admin')::uuid);
select pg_temp.mong_doi('BR22', 'Thêm mới tự ghi 1 dòng lịch sử có người nhập',
  (select count(*)=1 and bool_and(recorded_by is not null) from gold_price_history h join gold_prices g on g.id=h.gold_price_id where g.name='Thu E'));
update gold_prices set name='Thu E2', sort_order=9, is_visible=false where name='Thu E';
select pg_temp.mong_doi('BR22', 'Đổi tên/thứ tự/ẩn không ghi lịch sử',
  (select count(*)=1 from gold_price_history h join gold_prices g on g.id=h.gold_price_id where g.name='Thu E2'));
update gold_prices set buy_price=150 where name='Thu E2';
select pg_temp.mong_doi('BR22', 'Đổi giá ghi thêm 1 dòng lịch sử',
  (select count(*)=2 from gold_price_history h join gold_prices g on g.id=h.gold_price_id where g.name='Thu E2'));
select set_config('test.ma_e2', (select id::text from gold_prices where name='Thu E2'), true);
delete from gold_prices where name='Thu E2';
select pg_temp.mong_doi('BR22', 'Xóa loại vàng xóa luôn lịch sử',
  not exists (select 1 from gold_price_history where gold_price_id=current_setting('test.ma_e2')::bigint));
select pg_temp.mong_doi('SEED', 'Dữ liệu mẫu: SJC có 2 dòng lịch sử (để thấy tăng/giảm)',
  (select count(*)=2 from gold_price_history h join gold_prices g on g.id=h.gold_price_id where g.name='Vàng miếng SJC 1 lượng'));

-- ===== BR20 tỷ giá: giữ giá lần trước =====
insert into exchange_rates(code,rate_vnd,source_updated_at) values ('USD',26000,now());
update exchange_rates set rate_vnd=26100, source_updated_at=now() where code='USD';
select pg_temp.mong_doi('BR20', 'Đổi tỷ giá: giá cũ chuyển sang prev_rate_vnd',
  (select rate_vnd=26100 and prev_rate_vnd=26000 from exchange_rates where code='USD'));
update exchange_rates set rate_vnd=26100 where code='USD';
select pg_temp.mong_doi('BR20', 'Tỷ giá không đổi: giữ nguyên giá lần trước',
  (select prev_rate_vnd=26000 from exchange_rates where code='USD'));
select pg_temp.mong_doi_loi('BR20', 'Mã ngoại tệ sai định dạng bị chặn',
  $q$insert into exchange_rates(code,rate_vnd,source_updated_at) values ('usd1',1,now())$q$);

-- ===== BR23/BR24 lịch sử đọc =====
insert into reading_history(user_id,article_id) values (current_setting('test.sv1')::uuid, 1);
select pg_temp.mong_doi('BR23', 'read_on mặc định = ngày giờ Việt Nam',
  (select read_on = (now() at time zone 'Asia/Ho_Chi_Minh')::date from reading_history where article_id=1));
select pg_temp.mong_doi_loi('BR24', 'Cùng người, cùng bài, cùng ngày không tạo dòng thứ 2',
  $q$insert into reading_history(user_id,article_id) values (current_setting('test.sv1')::uuid, 1)$q$);
insert into reading_history(user_id,article_id,read_on,read_at) values (current_setting('test.sv1')::uuid, 1, current_date, now())
  on conflict (user_id,article_id,read_on) do update set read_at = excluded.read_at;
insert into reading_history(user_id,article_id,read_on) values (current_setting('test.sv1')::uuid, 1, '2026-12-01');
select pg_temp.mong_doi('BR24', 'Cùng bài khác ngày được ghi (tính chuỗi ngày)',
  (select count(*)=2 from reading_history where user_id=current_setting('test.sv1')::uuid and article_id=1));

-- ===== BR26 thích =====
insert into article_likes(user_id,article_id) values (current_setting('test.sv1')::uuid, 1);
select pg_temp.mong_doi_loi('BR26', 'Thích trùng cùng bài bị chặn',
  $q$insert into article_likes(user_id,article_id) values (current_setting('test.sv1')::uuid, 1)$q$);

-- ===== BR29–BR32 bình luận =====
insert into comments(article_id,user_id,content,status,reviewed_by)
  values (1, current_setting('test.sv1')::uuid, 'Bài viết rất hay', 'approved', current_setting('test.admin')::uuid);
select pg_temp.mong_doi('BR30', 'Bình luận mới luôn là pending, xóa người duyệt gửi kèm',
  (select status='pending' and reviewed_by is null from comments where content='Bài viết rất hay'));
select pg_temp.mong_doi_loi('BR29', 'Nội dung chỉ có khoảng trắng bị chặn',
  $q$insert into comments(article_id,user_id,content) values (1, current_setting('test.sv1')::uuid, '   ')$q$);
select pg_temp.mong_doi_loi('BR29', 'Nội dung 501 ký tự bị chặn',
  $q$insert into comments(article_id,user_id,content) values (1, current_setting('test.sv1')::uuid, repeat('a',501))$q$);
select pg_temp.mong_doi_loi('BR32', 'Gửi trùng nội dung cùng bài trong 1 phút bị chặn',
  $q$insert into comments(article_id,user_id,content) values (1, current_setting('test.sv1')::uuid, ' Bài viết rất hay ')$q$);
insert into comments(article_id,user_id,content) values (2, current_setting('test.sv1')::uuid, 'Bài viết rất hay');
select pg_temp.mong_doi('BR32', 'Cùng nội dung nhưng khác bài được gửi',
  (select count(*)=2 from comments where content='Bài viết rất hay'));
select pg_temp.mong_doi_loi('BR31', 'Duyệt thiếu reviewed_by bị chặn',
  $q$update comments set status='approved' where article_id=1 and content='Bài viết rất hay'$q$);
update comments set status='approved', reviewed_by=current_setting('test.admin')::uuid where article_id=1 and content='Bài viết rất hay';
select pg_temp.mong_doi('BR31', 'Duyệt xong có reviewed_at',
  (select reviewed_at is not null and status='approved' from comments where article_id=1 and content='Bài viết rất hay'));
select pg_temp.mong_doi_loi('BR30', 'Approved -> pending bị chặn',
  $q$update comments set status='pending', reviewed_by=current_setting('test.admin')::uuid where article_id=1$q$);
select pg_temp.mong_doi_loi('BR31', 'Sửa nội dung bình luận bị chặn',
  $q$update comments set content='Đổi nội dung' where article_id=1$q$);
update comments set status='hidden', reviewed_by=current_setting('test.admin')::uuid where article_id=1;
update comments set status='approved', reviewed_by=current_setting('test.admin')::uuid where article_id=1;
select pg_temp.mong_doi('BR30', 'Approved -> hidden -> approved được',
  (select status='approved' from comments where article_id=1));
insert into comments(article_id,user_id,content) values (1, current_setting('test.sv2')::uuid, 'Bình luận chờ duyệt của sv2');

-- ===== RLS: khách (anon key) =====
update gold_prices set is_visible=false where name='Vàng nữ trang 18K';
set local role anon;
select pg_temp.mong_doi('RLS', 'Khách chỉ thấy loại vàng đang hiện (2)', (select count(*)=2 from gold_prices));
select pg_temp.mong_doi_loi('RLS', 'Khách đọc lịch sử giá bị chặn', $q$select * from gold_price_history$q$);
select pg_temp.mong_doi('RLS', 'Khách chỉ thấy bình luận đã duyệt (1)', (select count(*)=1 from comments));
select pg_temp.mong_doi('RLS', 'Khách không thấy lịch sử đọc, lượt thích',
  (select count(*) from reading_history)=0 and (select count(*) from article_likes)=0);
select pg_temp.mong_doi_loi('RLS', 'Khách gửi bình luận bị chặn',
  $q$insert into comments(article_id,user_id,content) values (1, current_setting('test.sv1')::uuid, 'hack')$q$);
select pg_temp.mong_doi('RLS', 'Khách đọc được tỷ giá', (select count(*)=1 from exchange_rates));
select pg_temp.mong_doi_loi('RLS', 'Khách ghi tỷ giá bị chặn',
  $q$insert into exchange_rates(code,rate_vnd,source_updated_at) values ('EUR',1,now())$q$);
select pg_temp.mong_doi_loi('RLS', 'Khách sửa giá vàng bị chặn',
  $q$do $d$ begin update gold_prices set buy_price=1 where id>0; if not found then raise exception 'chặn'; end if; end $d$$q$);
reset role;

-- ===== RLS: sv2 =====
select set_config('request.jwt.claim.sub', current_setting('test.sv2'), true);
set local role authenticated;
select pg_temp.mong_doi('RLS', 'sv2 không thấy lịch sử đọc, lượt thích của sv1',
  (select count(*) from reading_history)=0 and (select count(*) from article_likes)=0);
select pg_temp.mong_doi('RLS', 'sv2 thấy bình luận đã duyệt + bình luận chờ duyệt của mình (2)', (select count(*)=2 from comments));
select pg_temp.mong_doi_loi('RLS', 'sv2 ghi lịch sử đọc hộ sv1 bị chặn',
  $q$insert into reading_history(user_id,article_id) values (current_setting('test.sv1')::uuid, 2)$q$);
select pg_temp.mong_doi_loi('RLS', 'sv2 thích hộ sv1 bị chặn',
  $q$insert into article_likes(user_id,article_id) values (current_setting('test.sv1')::uuid, 2)$q$);
select pg_temp.mong_doi_loi('RLS', 'sv2 tự duyệt bình luận của mình bị chặn',
  $q$do $d$ begin update comments set status='approved', reviewed_by=auth.uid() where user_id=auth.uid(); if not found then raise exception 'chặn'; end if; end $d$$q$);
insert into article_likes(user_id,article_id) values (auth.uid(), 2);
insert into reading_history(user_id,article_id) values (auth.uid(), 2);
select pg_temp.mong_doi('RLS', 'sv2 thích, ghi lịch sử của chính mình được',
  (select count(*)=1 from article_likes) and (select count(*)=1 from reading_history));
reset role;

-- ===== RLS: tài khoản bị khóa (BR12) =====
update profiles set status='locked' where id=current_setting('test.sv2')::uuid;
set local role authenticated;
select pg_temp.mong_doi_loi('BR12', 'Tài khoản bị khóa thích bài bị chặn',
  $q$insert into article_likes(user_id,article_id) values (auth.uid(), 3)$q$);
select pg_temp.mong_doi_loi('BR12', 'Tài khoản bị khóa gửi bình luận bị chặn',
  $q$insert into comments(article_id,user_id,content) values (3, auth.uid(), 'Bị khóa vẫn gửi')$q$);
reset role;

-- ===== Admin =====
select set_config('request.jwt.claim.sub', current_setting('test.admin'), true);
set local role authenticated;
select pg_temp.mong_doi('RLS', 'Admin thấy mọi loại vàng (cả ẩn) và mọi bình luận',
  (select count(*)=3 from gold_prices) and (select count(*)>=3 from comments));
reset role;

\o
select trang_thai, ma, mo_ta from ket_qua;
select count(*) filter (where trang_thai='PASS') as so_pass, count(*) as tong from ket_qua;
rollback;
