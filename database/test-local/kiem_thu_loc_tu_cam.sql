-- Kiểm thử tự lọc bình luận (08_loc_tu_cam.sql) trên Postgres LOCAL (mô phỏng Supabase).
-- Chạy sau 01–08. Mọi thay đổi nằm trong transaction và ROLLBACK ở cuối.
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
-- Gửi 1 bình luận của sv1 rồi trả "trạng thái/tự ẩn/từ khớp"
create or replace function pg_temp.gui(noi_dung text) returns text language sql as $$
  insert into comments(article_id, user_id, content, status, reviewed_by)
  values (1, current_setting('test.sv1')::uuid, noi_dung, 'pending', current_setting('test.admin')::uuid)
  returning status || '/' || auto_hidden || '/' || coalesce(blocked_word, '-')
$$;

select set_config('test.sv1', (select id::text from profiles where email='sv1@technews.test'), true);
select set_config('test.admin', (select id::text from profiles where role='admin' limit 1), true);
delete from comments;

-- ===== Chuẩn hóa =====
select pg_temp.mong_doi('CHUAN', 'Bỏ dấu, đ/Đ, hoa thường, dấu câu, khoảng trắng thừa',
  chuan_hoa_binh_luan('  Đường   ĐI, khó…(quá)! ') = 'duong di kho qua');
select pg_temp.mong_doi('CHUAN', 'Dấu tổ hợp (NFD) cho cùng kết quả',
  chuan_hoa_binh_luan(normalize('Lừa Đảo ộ ễ ỹ', NFD)) = 'lua dao o e y');

-- ===== Lọc khi gửi =====
select pg_temp.mong_doi('LOC', 'Sạch -> approved, trạng thái gửi kèm bị bỏ qua', pg_temp.gui('Bài viết rất hay') = 'approved/false/-');
select pg_temp.mong_doi('LOC', 'Hệ thống lọc: không có người duyệt, có reviewed_at',
  (select reviewed_by is null and reviewed_at is not null from comments where content='Bài viết rất hay'));
select pg_temp.mong_doi('LOC', 'Từ cấm có dấu -> hidden', pg_temp.gui('Trang này lừa đảo đó') = 'hidden/true/lừa đảo');
select pg_temp.mong_doi('LOC', 'Không dấu -> hidden', pg_temp.gui('trang nay lua dao') = 'hidden/true/lừa đảo');
select pg_temp.mong_doi('LOC', 'Viết hoa -> hidden', pg_temp.gui('LỪA ĐẢO!!!') = 'hidden/true/lừa đảo');
select pg_temp.mong_doi('LOC', 'Chen dấu câu, xuống dòng -> hidden', pg_temp.gui(E'lừa.\n - đảo') = 'hidden/true/lừa đảo');
select pg_temp.mong_doi('LOC', 'Nằm trong từ khác -> không bắt', pg_temp.gui('mã vclx và xvcl, hoa lửa đảox') = 'approved/false/-');
select pg_temp.mong_doi('LOC', 'Chỉ khớp 1 phần cụm từ -> không bắt', pg_temp.gui('Đảo này có lửa trại') = 'approved/false/-');
select pg_temp.mong_doi('LOC', 'Chỉ có emoji / dấu câu -> approved', pg_temp.gui('👍 !!!') = 'approved/false/-');
select pg_temp.mong_doi('LOC', 'Câu công nghệ thường gặp không bị bắt nhầm với từ cấm mẫu',
  (select bool_and(tim_tu_cam(c) is null) from unnest(array[
    'Ngôn ngữ lập trình này rất mạnh, các bạn nên học',
    'Điều đó cho thấy thiết bị đeo có màn hình lớn hơn',
    'Máy vào chế độ ngủ, còn cho phép sạc điện buổi tối',
    'Đam mê máy tính nhưng mặt dày quá, dù mà đi bộ cũng khó',
    'Cả độ phân giải và pin đều có bậc cao']) c));
select pg_temp.mong_doi_loi('BR32', 'Gửi trùng nội dung trong 1 phút vẫn bị chặn', $q$select pg_temp.gui(' Bài viết rất hay ')$q$);
select pg_temp.mong_doi_loi('BR32', 'Gửi trùng bình luận đã bị tự ẩn cũng bị chặn', $q$select pg_temp.gui('LỪA ĐẢO!!!')$q$);

-- ===== Admin đổi tay =====
select pg_temp.mong_doi_loi('BR31', 'Bỏ ẩn thiếu reviewed_by bị chặn', $q$update comments set status='approved' where content='LỪA ĐẢO!!!'$q$);
update comments set status='approved', reviewed_by=current_setting('test.admin')::uuid where content='LỪA ĐẢO!!!';
select pg_temp.mong_doi('BR30', 'Admin bỏ ẩn: approved, auto_hidden = false, còn blocked_word',
  (select status='approved' and not auto_hidden and blocked_word='lừa đảo' and reviewed_by is not null from comments where content='LỪA ĐẢO!!!'));
update comments set status='hidden', reviewed_by=current_setting('test.admin')::uuid where content='Bài viết rất hay';
select pg_temp.mong_doi('BR30', 'Admin ẩn tay: auto_hidden = false',
  (select status='hidden' and not auto_hidden from comments where content='Bài viết rất hay'));
select pg_temp.mong_doi_loi('BR30', 'Quay lại pending bị chặn',
  $q$update comments set status='pending', reviewed_by=current_setting('test.admin')::uuid where content='Bài viết rất hay'$q$);
select pg_temp.mong_doi_loi('BR31', 'Sửa nội dung vẫn bị chặn', $q$update comments set content='khác' where content='LỪA ĐẢO!!!'$q$);

-- ===== banned_words =====
select pg_temp.mong_doi_loi('TU', 'Trùng sau chuẩn hóa bị chặn', $q$insert into banned_words(word) values ('LUA  ĐAO')$q$);
select pg_temp.mong_doi_loi('TU', 'Chỉ khoảng trắng bị chặn', $q$insert into banned_words(word) values ('   ')$q$);
select pg_temp.mong_doi_loi('TU', '51 ký tự bị chặn', $q$insert into banned_words(word) values (repeat('a',51))$q$);
select pg_temp.mong_doi_loi('TU', 'Chỉ dấu câu bị chặn', $q$insert into banned_words(word) values ('!!!')$q$);
insert into banned_words(word) values ('100%_x');
insert into banned_words(word) values ('lửa trại');
select pg_temp.mong_doi('TU', 'Từ có % và _ không thành ký tự đại diện',
  tim_tu_cam('100 điểm x') is null and tim_tu_cam('được 100% x nhé') = '100%_x');
select pg_temp.mong_doi('TU', 'Thêm từ cấm không đổi bình luận cũ',
  (select status='approved' and not auto_hidden from comments where content='Đảo này có lửa trại'));

-- ===== RLS =====
select set_config('request.jwt.claim.sub', current_setting('test.sv1'), true);
set local role anon;
select pg_temp.mong_doi_loi('RLS', 'Khách đọc từ cấm bị chặn', $q$select * from banned_words$q$);
reset role;
set local role authenticated;
select pg_temp.mong_doi('RLS', 'Sinh viên không thấy từ cấm', (select count(*)=0 from banned_words));
select pg_temp.mong_doi_loi('RLS', 'Sinh viên thêm từ cấm bị chặn', $q$insert into banned_words(word) values ('abc')$q$);
insert into comments(article_id,user_id,content) values (2, auth.uid(), 'khốn nạn thật');
select pg_temp.mong_doi('RLS', 'Sinh viên ghi thẳng database vẫn bị lọc',
  (select status='hidden' and auto_hidden from comments where content='khốn nạn thật'));
reset role;
select set_config('request.jwt.claim.sub', current_setting('test.admin'), true);
set local role authenticated;
insert into banned_words(word, created_by) values ('từ của admin', auth.uid());
delete from banned_words where word = 'từ của admin';
select pg_temp.mong_doi('RLS', 'Admin đọc, thêm, xóa được từ cấm', (select count(*)>=17 from banned_words));
reset role;

\o
select trang_thai, ma, mo_ta from ket_qua;
select count(*) filter (where trang_thai='PASS') as so_pass, count(*) as tong from ket_qua;
rollback;
