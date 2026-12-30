"use client";

// Trang soạn bài mới (/admin/bai-viet/moi) và sửa bài (/admin/bai-viet/[id]) — B04, B05, W16.
//   Không có id → "Viết bài mới": Lưu nháp = POST /api/admin/articles → chuyển sang /admin/bai-viet/<id mới>.
//   Có id       → "Sửa bài viết": GET /api/admin/articles/<id> đổ vào form; Lưu = PATCH gửi đủ 9 ô.
// Đổi trạng thái (Xuất bản / Ẩn / Hiện lại / Đưa về nháp): NutTrangThai.tsx (W17-FE), chỉ hiện ở trang Sửa.
// 3 ý chính "Hiểu nhanh" (AI viết nháp, Admin duyệt): KhoiHieuNhanh.tsx, chỉ hiện ở trang Sửa.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Descriptions, Form, message, Modal, Result, Spin, Tag, Typography } from "antd";
import { ArrowLeftOutlined, EyeOutlined, SaveOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio, NHAN_TRANG_THAI_BAI } from "@/frontend/shared/dinh-dang";
import type { AdminArticle, Category } from "@/shared/kieu-du-lieu";
import FormBaiViet, { FORM_TRONG, type DuLieuFormBai } from "@/frontend/moduleB/soan-bai/FormBaiViet";
import XemTruocBai from "@/frontend/moduleB/soan-bai/XemTruocBai";
import KhoiHieuNhanh from "@/frontend/moduleB/soan-bai/KhoiHieuNhanh";
import NutTrangThai, { TEN_O_THEO_NHAN } from "@/frontend/moduleB/soan-bai/NutTrangThai";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";

const DUONG_DAN_BANG_BAI = "/admin/bai-viet";

/**
 * Lưu nháp bài mới xong thì chuyển sang trang Sửa — trang cũ bị gỡ nên thông báo của nó mất theo.
 * Ghi mã bài vừa tạo vào sessionStorage; trang Sửa tải đúng bài đó thì hiện "Đã lưu nháp" rồi xóa khóa.
 */
const KHOA_VUA_LUU_NHAP = "technews_vua_luu_nhap";

function ghiVuaLuuNhap(id: number) {
  try {
    sessionStorage.setItem(KHOA_VUA_LUU_NHAP, String(id));
  } catch {
    // trình duyệt chặn sessionStorage: chỉ mất thông báo, bài vẫn đã lưu
  }
}

function layVuaLuuNhap(id: number): boolean {
  try {
    if (sessionStorage.getItem(KHOA_VUA_LUU_NHAP) !== String(id)) return false;
    sessionStorage.removeItem(KHOA_VUA_LUU_NHAP);
    return true;
  } catch {
    return false;
  }
}

/** Body gửi API W15: ô trống → null; title, category_id luôn có. */
type BaiGuiLen = {
  title: string;
  category_id: number | null;
  extra_category_ids: number[];
  image_url: string | null;
  summary: string | null;
  content: string | null;
  student_note: string | null;
  source_name: string | null;
  source_url: string | null;
};

/** Cắt khoảng trắng 2 đầu (gộp dấu tiếng Việt NFC); rỗng → null — giống cách API W15 lưu. */
function chuHoacNull(giaTri: string | undefined): string | null {
  const chu = (giaTri ?? "").normalize("NFC").trim();
  return chu === "" ? null : chu;
}

function taoBody(giaTri: Partial<DuLieuFormBai>): BaiGuiLen {
  return {
    title: chuHoacNull(giaTri.title) ?? "",
    category_id: giaTri.category_id ?? null,
    // Sắp theo mã: chọn lại cùng các danh mục theo thứ tự khác thì không tính là đã đổi
    extra_category_ids: [...(giaTri.extra_category_ids ?? [])].sort((a, b) => a - b),
    image_url: chuHoacNull(giaTri.image_url),
    summary: chuHoacNull(giaTri.summary),
    content: chuHoacNull(giaTri.content),
    student_note: chuHoacNull(giaTri.student_note),
    source_name: chuHoacNull(giaTri.source_name),
    source_url: chuHoacNull(giaTri.source_url),
  };
}

/** Bài từ API → giá trị form (null → chuỗi rỗng). */
function baiVeForm(bai: AdminArticle): DuLieuFormBai {
  return {
    title: bai.title,
    category_id: bai.category_id,
    extra_category_ids: bai.extra_categories.map((d) => d.id),
    image_url: bai.image_url ?? "",
    summary: bai.summary ?? "",
    content: bai.content ?? "",
    student_note: bai.student_note ?? "",
    source_name: bai.source_name ?? "",
    source_url: bai.source_url ?? "",
  };
}

/** Dấu vân tay của dữ liệu form để so "đã đổi chưa" (so sau khi chuẩn hóa như lúc gửi API). */
function vanTay(giaTri: Partial<DuLieuFormBai>): string {
  return JSON.stringify(taoBody(giaTri));
}

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

type TrangThaiTai =
  | { loai: "dang-tai" }
  | { loai: "xong"; bai: AdminArticle | null }
  | { loai: "khong-thay" }
  | { loai: "loi"; thongBao: string };

type Props = {
  /** Mã bài trên URL (chưa kiểm tra). Không có = viết bài mới. */
  id?: string;
};

export default function TrangSoanBai({ id }: Props) {
  const router = useRouter();
  const [thongBao, contextHolderThongBao] = message.useMessage();
  const [hopThoai, contextHolderHopThoai] = Modal.useModal();
  const [form] = Form.useForm<DuLieuFormBai>();

  const laBaiMoi = id === undefined;
  const [taiBai, setTaiBai] = useState<TrangThaiTai>(laBaiMoi ? { loai: "xong", bai: null } : { loai: "dang-tai" });
  const [danhMuc, setDanhMuc] = useState<Category[]>([]);
  const [dangTaiDanhMuc, setDangTaiDanhMuc] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);
  const [daDoi, setDaDoi] = useState(false);
  /** Khối Hiểu nhanh có chữ chưa lưu — chỉ dùng để cảnh báo khi rời trang, không tính là bài chưa lưu. */
  const [hieuNhanhChuaLuu, setHieuNhanhChuaLuu] = useState(false);
  const [baiXem, setBaiXem] = useState<DuLieuFormBai | null>(null);

  /** Vân tay của lần tải/lưu gần nhất — form khác cái này = còn thay đổi chưa lưu. */
  const banDaLuu = useRef(vanTay(FORM_TRONG));
  const daTaiDanhMuc = useRef(false);
  const idDaTai = useRef<string | null>(null);

  // Danh mục cho ô chọn: tải 1 lần (ref chặn lần gọi lặp của StrictMode khi dev)
  useEffect(() => {
    if (daTaiDanhMuc.current) return;
    daTaiDanhMuc.current = true;
    goiApi<Category[]>("GET", "/api/admin/categories")
      .then(setDanhMuc)
      .catch((loi) => {
        thongBao.error(cauLoi(loi));
      })
      .finally(() => setDangTaiDanhMuc(false));
  }, [thongBao]);

  // Trang Sửa: tải bài. id sai (400) / không có (404) → Result "Không tìm thấy bài viết".
  useEffect(() => {
    if (id === undefined || idDaTai.current === id) return;
    idDaTai.current = id;
    goiApi<AdminArticle>("GET", `/api/admin/articles/${encodeURIComponent(id)}`)
      .then((bai) => {
        banDaLuu.current = vanTay(baiVeForm(bai));
        setTaiBai({ loai: "xong", bai });
        if (layVuaLuuNhap(bai.id)) thongBao.success("Đã lưu nháp");
      })
      .catch((loi) => {
        if (loi instanceof LoiApi && (loi.maHttp === 400 || loi.maHttp === 404)) setTaiBai({ loai: "khong-thay" });
        else setTaiBai({ loai: "loi", thongBao: cauLoi(loi) });
      });
  }, [id, thongBao]);

  // Còn thay đổi chưa lưu: F5 / đóng tab → hộp cảnh báo của trình duyệt.
  // Bấm menu bên trái (Link của App Router) chưa chặn được — Next chưa có API chặn điều hướng phía client.
  const canCanhBaoRoiTrang = daDoi || hieuNhanhChuaLuu;
  useEffect(() => {
    if (!canCanhBaoRoiTrang) return;
    const canhBao = (suKien: BeforeUnloadEvent) => {
      suKien.preventDefault();
      suKien.returnValue = ""; // trình duyệt cũ cần dòng này
    };
    window.addEventListener("beforeunload", canhBao);
    return () => window.removeEventListener("beforeunload", canhBao);
  }, [canCanhBaoRoiTrang]);

  const kiemTraDaDoi = useCallback(() => {
    setDaDoi(vanTay(form.getFieldsValue(true)) !== banDaLuu.current);
  }, [form]);

  /** Đổi trạng thái xong: chỉ thay bài (Tag, ngày giờ, nút); không đụng chữ trong form, không bật "chưa lưu". */
  function capNhatTrangThai(baiMoi: AdminArticle) {
    setTaiBai({ loai: "xong", bai: baiMoi });
  }

  /** Xuất bản bị 400 thiếu trường: tô đỏ đúng các ô thiếu rồi cuộn tới ô đầu tiên. Gõ vào ô → lỗi tự mất. */
  function danhDauOThieu(cacNhan: string[]) {
    const cacO = cacNhan.map((nhan) => TEN_O_THEO_NHAN[nhan]).filter((ten) => ten !== undefined);
    if (cacO.length === 0) return;
    form.setFields(cacO.map((ten) => ({ name: ten, errors: ["Cần có để xuất bản"] })));
    form.scrollToField(cacO[0], { block: "center" });
  }

  function veBangBai() {
    // Có lịch sử → Back để bảng W10 giữ đúng bộ lọc + trang trên URL; mở thẳng tab mới → về bảng
    if (window.history.length > 1) router.back();
    else router.push(DUONG_DAN_BANG_BAI);
  }

  function quayLai() {
    if (!canCanhBaoRoiTrang) {
      veBangBai();
      return;
    }
    hopThoai.confirm({
      title: "Bài có thay đổi chưa lưu. Rời trang?",
      content: "Các thay đổi chưa lưu sẽ bị mất.",
      okText: "Rời trang",
      okButtonProps: { danger: true },
      cancelText: "Ở lại",
      onOk: veBangBai,
    });
  }

  async function luu(giaTri: DuLieuFormBai) {
    const body = taoBody({ ...form.getFieldsValue(true), ...giaTri });
    setDangLuu(true);
    try {
      if (laBaiMoi) {
        const baiMoi = await goiApi<AdminArticle>("POST", "/api/admin/articles", body);
        banDaLuu.current = vanTay(baiVeForm(baiMoi));
        setDaDoi(false);
        ghiVuaLuuNhap(baiMoi.id); // trang Sửa sẽ hiện "Đã lưu nháp"
        router.replace(`/admin/bai-viet/${baiMoi.id}`); // F5 sau đó vẫn đúng bài
        return;
      }
      if (taiBai.loai !== "xong" || !taiBai.bai) return;
      const baiSua = await goiApi<AdminArticle>("PATCH", `/api/admin/articles/${taiBai.bai.id}`, body);
      const giaTriMoi = baiVeForm(baiSua);
      form.setFieldsValue(giaTriMoi); // hiện đúng giá trị máy chủ đã lưu (đã cắt khoảng trắng)
      banDaLuu.current = vanTay(giaTriMoi);
      setDaDoi(false);
      setTaiBai({ loai: "xong", bai: baiSua });
      thongBao.success("Đã lưu");
    } catch (loi) {
      // 400 (vd. "Bài đã xuất bản/ẩn phải giữ đủ: ..."), 404, mất mạng: form giữ nguyên chữ đang gõ
      thongBao.error(cauLoi(loi));
    } finally {
      setDangLuu(false);
    }
  }

  const contextHolder = (
    <>
      {contextHolderThongBao}
      {contextHolderHopThoai}
    </>
  );

  if (taiBai.loai === "dang-tai") {
    return (
      <>
        {contextHolder}
        <Spin size="large" style={{ display: "block", margin: "48px auto" }} />
      </>
    );
  }

  if (taiBai.loai === "khong-thay" || taiBai.loai === "loi") {
    return (
      <>
        {contextHolder}
        <Result
          status={taiBai.loai === "khong-thay" ? "404" : "error"}
          title={taiBai.loai === "khong-thay" ? "Không tìm thấy bài viết" : "Không tải được bài viết"}
          subTitle={taiBai.loai === "loi" ? taiBai.thongBao : undefined}
          extra={
            <Button type="primary" onClick={() => router.push(DUONG_DAN_BANG_BAI)}>
              Về danh sách bài
            </Button>
          }
        />
      </>
    );
  }

  const bai = taiBai.bai;
  const laNhap = !bai || bai.status === "draft";

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe={laBaiMoi ? "Viết bài mới" : "Sửa bài viết"}
        phuTieuDe={
          <>
            {bai && <Tag color={NHAN_TRANG_THAI_BAI[bai.status].mau}>{NHAN_TRANG_THAI_BAI[bai.status].nhan}</Tag>}
            {daDoi && <Typography.Text type="warning">• Chưa lưu</Typography.Text>}
          </>
        }
        hanhDong={
          <>
            <Button icon={<ArrowLeftOutlined />} onClick={quayLai} disabled={dangLuu}>
              Quay lại
            </Button>
            <Button icon={<EyeOutlined />} onClick={() => setBaiXem({ ...FORM_TRONG, ...form.getFieldsValue(true) })}>
              Xem trước
            </Button>
            {bai && (
              <NutTrangThai
                bai={bai}
                daDoi={daDoi}
                onDaDoi={capNhatTrangThai}
                onThieuTruong={danhDauOThieu}
                thongBao={thongBao}
              />
            )}
            <Button type="primary" icon={<SaveOutlined />} loading={dangLuu} onClick={() => form.submit()}>
              {laNhap ? "Lưu nháp" : "Lưu"}
            </Button>
          </>
        }
      />

      <FormBaiViet
        form={form}
        giaTriDau={bai ? baiVeForm(bai) : FORM_TRONG}
        danhMuc={danhMuc}
        dangTaiDanhMuc={dangTaiDanhMuc}
        dangLuu={dangLuu}
        onLuu={luu}
        onDoi={kiemTraDaDoi}
        khoiDuoiNoiDung={
          bai && (
            <KhoiHieuNhanh
              bai={bai}
              daDoi={daDoi}
              dangLuu={dangLuu}
              onChuaLuu={setHieuNhanhChuaLuu}
              thongBao={thongBao}
            />
          )
        }
        khoiThongTin={
          <Card variant="borderless" title="Thông tin bài">
            {bai ? (
              <Descriptions
                column={1}
                size="small"
                items={[
                  {
                    key: "trang-thai",
                    label: "Trạng thái",
                    children: (
                      <Tag color={NHAN_TRANG_THAI_BAI[bai.status].mau}>{NHAN_TRANG_THAI_BAI[bai.status].nhan}</Tag>
                    ),
                  },
                  { key: "xuat-ban", label: "Xuất bản lúc", children: hienNgayGio(bai.published_at) },
                  { key: "cap-nhat", label: "Cập nhật lúc", children: hienNgayGio(bai.updated_at) },
                ]}
              />
            ) : (
              <Typography.Text type="secondary">Bài mới, chưa lưu. Bấm «Lưu nháp» để tạo bài ở trạng thái Nháp.</Typography.Text>
            )}
          </Card>
        }
      />

      <XemTruocBai baiXem={baiXem} danhMuc={danhMuc} onDong={() => setBaiXem(null)} />
    </>
  );
}
