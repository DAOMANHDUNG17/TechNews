"use client";

// Trang /admin/phan-hoi (C05, W21-FE): bảng phản hồi của sinh viên + bộ lọc + Drawer trả lời / đổi trạng thái.
// Bộ lọc và trang giữ trên URL (?status&type&page&limit — trùng tên tham số API) để F5 vẫn đúng chỗ
// và trang Thống kê (W12) dẫn thẳng tới /admin/phan-hoi?status=new được. URL đổi → gọi lại GET /api/admin/feedback.

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, Flex, message, Spin, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { hienNgayGio, NHAN_LOAI_PHAN_HOI, NHAN_TRANG_THAI_PHAN_HOI } from "@/frontend/shared/dinh-dang";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import type { Feedback, LoaiPhanHoi, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";
import BoLocPhanHoi, { type GiaTriBoLocPhanHoi } from "@/frontend/moduleC/phan-hoi/BoLocPhanHoi";
import ChiTietPhanHoi, { LinkBaiLienQuan, TagTrangThaiPhanHoi } from "@/frontend/moduleC/phan-hoi/ChiTietPhanHoi";

/** Các khóa trên URL = tham số của GET /api/admin/feedback. */
const CAC_KHOA = ["status", "type", "page", "limit"] as const;
type KhoaUrl = (typeof CAC_KHOA)[number];

const TRANG_MAC_DINH = 1;
const SO_DONG_MAC_DINH = 20;

/** Kết quả đã tải cho 1 khóa (tham số + lần tải). Đang tải = khóa khác khóa hiện tại. */
type KetQuaTai = { khoa: string; danhSach: Feedback[]; tong: number };

/** Lấy đúng 4 tham số trên URL, bỏ tham số rỗng → chuỗi "status=new&page=2" (dùng gọi API). */
function locThamSo(thamSo: URLSearchParams): string {
  const ketQua = new URLSearchParams();
  for (const khoa of CAC_KHOA) {
    const giaTri = thamSo.get(khoa)?.trim();
    if (giaTri) ketQua.set(khoa, giaTri);
  }
  return ketQua.toString();
}

/** Số nguyên dương trên URL; không có / sai → mặc định (API sẽ báo 400 nếu sai). */
function docSo(giaTri: string | null, macDinh: number): number {
  const so = Number(giaTri);
  return Number.isInteger(so) && so > 0 ? so : macDinh;
}

function laTrangThai(giaTri: string | null): giaTri is TrangThaiPhanHoi {
  return giaTri !== null && giaTri in NHAN_TRANG_THAI_PHAN_HOI;
}

function laLoai(giaTri: string | null): giaTri is LoaiPhanHoi {
  return giaTri !== null && giaTri in NHAN_LOAI_PHAN_HOI;
}

/** Chữ xám nhỏ. */
function chuXam(noiDung: string) {
  return (
    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
      {noiDung}
    </Typography.Text>
  );
}

function NoiDungTrangPhanHoi() {
  const router = useRouter();
  const duongDan = usePathname();
  const thamSoUrl = useSearchParams();
  const [thongBao, contextHolder] = message.useMessage();

  const thamSoApi = locThamSo(thamSoUrl);
  const trang = docSo(thamSoUrl.get("page"), TRANG_MAC_DINH);
  const soDong = docSo(thamSoUrl.get("limit"), SO_DONG_MAC_DINH);
  const trangThaiUrl = thamSoUrl.get("status");
  const loaiUrl = thamSoUrl.get("type");
  const boLoc: GiaTriBoLocPhanHoi = {
    status: laTrangThai(trangThaiUrl) ? trangThaiUrl : null,
    type: laLoai(loaiUrl) ? loaiUrl : null,
  };

  // Tải lại (nút Tải lại, sau khi lưu / lỗi 409) = tăng soLanTai → khóa đổi → effect gọi lại API
  const [soLanTai, setSoLanTai] = useState(0);
  const khoa = `${thamSoApi}#${soLanTai}`;
  const [ketQua, setKetQua] = useState<KetQuaTai | null>(null);
  const [dangMo, setDangMo] = useState<Feedback | null>(null);
  const khoaMoiNhat = useRef<string | null>(null);
  const dangTai = ketQua?.khoa !== khoa;

  // Khóa đổi → tải bảng. Kết quả về muộn của khóa cũ bị bỏ qua (bấm nhanh không làm bảng nhảy lùi).
  useEffect(() => {
    if (khoaMoiNhat.current === khoa) return; // StrictMode gọi lặp → không gọi lại
    khoaMoiNhat.current = khoa;
    goiApiDanhSach<Feedback>(`/api/admin/feedback${thamSoApi ? `?${thamSoApi}` : ""}`)
      .then(({ data, meta }) => {
        if (khoaMoiNhat.current === khoa) setKetQua({ khoa, danhSach: data, tong: meta.total });
      })
      .catch((loi) => {
        if (khoaMoiNhat.current !== khoa) return;
        // vd. URL sửa tay ?status=abc → 400 câu tiếng Việt từ API; bảng rỗng, trang không vỡ
        thongBao.error(loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại");
        setKetQua({ khoa, danhSach: [], tong: 0 });
      });
  }, [khoa, thamSoApi, thongBao]);

  /** Ghi tham số mới lên URL. giuTrang = false → về trang 1 (đổi bộ lọc). */
  function doiUrl(thayDoi: Partial<Record<KhoaUrl, string | number | null>>, giuTrang: boolean) {
    const moi = new URLSearchParams(thamSoApi);
    if (!giuTrang) moi.delete("page");
    for (const [ten, giaTri] of Object.entries(thayDoi)) {
      if (giaTri === null || giaTri === "") moi.delete(ten);
      else moi.set(ten, String(giaTri));
    }
    // Giá trị mặc định không cần ghi lên URL
    if (moi.get("page") === String(TRANG_MAC_DINH)) moi.delete("page");
    if (moi.get("limit") === String(SO_DONG_MAC_DINH)) moi.delete("limit");
    const chuoi = moi.toString();
    router.push(chuoi ? `${duongDan}?${chuoi}` : duongDan, { scroll: false });
  }

  const taiLaiBang = () => setSoLanTai((n) => n + 1);

  // Thời gian thực: sinh viên vừa gửi phản hồi / Admin khác vừa xử lý → tải lại bảng (Drawer đang mở giữ nguyên chữ đang gõ)
  useTinHieu(["phan_hoi"], taiLaiBang);

  /** Có bản mới của 1 phản hồi → cập nhật Drawer + dòng trong bảng ngay (không F5). */
  function capNhatPhanHoi(moi: Feedback) {
    setDangMo((cu) => (cu && cu.id === moi.id ? moi : cu));
    setKetQua((cu) => cu && { ...cu, danhSach: cu.danhSach.map((dong) => (dong.id === moi.id ? moi : dong)) });
    // Dòng không còn khớp bộ lọc đang xem (vd. đang lọc "Mới" mà vừa chuyển sang "Đã xử lý") → tải lại bảng
    if ((boLoc.status && moi.status !== boLoc.status) || (boLoc.type && moi.type !== boLoc.type)) taiLaiBang();
  }

  const cot: TableColumnsType<Feedback> = [
    {
      title: "Tiêu đề",
      dataIndex: "title",
      ellipsis: { showTitle: false },
      render: (tieuDe: string, phanHoi) => (
        <Flex vertical gap={4} style={{ minWidth: 0 }}>
          <Tooltip title={tieuDe} placement="topLeft">
            <Typography.Link
              strong
              ellipsis
              onClick={() => setDangMo(phanHoi)}
              style={{ display: "block", maxWidth: "100%" }}
            >
              {tieuDe}
            </Typography.Link>
          </Tooltip>
          <span>
            <Tag variant="filled" style={{ fontSize: 12 }}>
              {NHAN_LOAI_PHAN_HOI[phanHoi.type]}
            </Tag>
          </span>
        </Flex>
      ),
    },
    {
      title: "Người gửi",
      key: "nguoi-gui",
      width: 220,
      ellipsis: true,
      render: (_, phanHoi) => (
        <Flex vertical style={{ minWidth: 0 }}>
          <Typography.Text ellipsis>{phanHoi.user_full_name || "—"}</Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 13 }}>
            {phanHoi.user_email}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Bài liên quan",
      key: "bai",
      width: 200,
      ellipsis: true,
      render: (_, phanHoi) => <LinkBaiLienQuan phanHoi={phanHoi} />,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 120,
      render: (trangThai: TrangThaiPhanHoi) => <TagTrangThaiPhanHoi trangThai={trangThai} />,
    },
    {
      title: "Trả lời",
      dataIndex: "admin_reply",
      width: 120,
      render: (traLoi: string | null) => (traLoi ? "Đã trả lời" : chuXam("Chưa trả lời")),
    },
    { title: "Ngày gửi", dataIndex: "created_at", width: 150, render: (ngay: string) => chuXam(hienNgayGio(ngay)) },
  ];

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Quản lý phản hồi"
        soLuong={ketQua?.tong}
        moTa="Xem, trả lời và xử lý phản hồi từ sinh viên"
        hanhDong={
          <Button icon={<ReloadOutlined />} onClick={taiLaiBang} loading={dangTai}>
            Tải lại
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: 0 } }}>
        <BoLocPhanHoi giaTri={boLoc} onDoi={(moi) => doiUrl({ status: moi.status, type: moi.type }, false)} />
      </Card>
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<Feedback>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={ketQua?.danhSach ?? []}
          columns={cot}
          locale={{ emptyText: "Không có phản hồi phù hợp" }}
          scroll={{ x: 1000 }}
          pagination={{
            current: trang,
            pageSize: soDong,
            total: ketQua?.tong ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (tong) => `${tong} phản hồi`,
          }}
          onChange={(phanTrang) => {
            const soDongMoi = phanTrang.pageSize ?? soDong;
            // Đổi số dòng → về trang 1; đổi trang → giữ số dòng. Bộ lọc luôn giữ nguyên.
            doiUrl({ page: soDongMoi === soDong ? (phanTrang.current ?? 1) : 1, limit: soDongMoi }, true);
          }}
        />
      </Card>
      <ChiTietPhanHoi
        phanHoi={dangMo}
        thongBao={thongBao}
        onDong={() => setDangMo(null)}
        onCapNhat={capNhatPhanHoi}
        onTaiLaiBang={taiLaiBang}
      />
    </>
  );
}

/** useSearchParams cần Suspense khi build (Next 16) — bọc ngay ở đây để page.tsx vẫn 1 dòng. */
export default function TrangPhanHoi() {
  return (
    <Suspense fallback={<Spin style={{ display: "block", margin: "48px auto" }} />}>
      <NoiDungTrangPhanHoi />
    </Suspense>
  );
}
