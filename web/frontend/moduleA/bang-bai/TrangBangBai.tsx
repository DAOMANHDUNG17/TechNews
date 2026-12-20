"use client";

// Trang /admin/bai-viet (A06, W10): bảng bài viết + bộ lọc + phân trang phía máy chủ.
// Bộ lọc và trang giữ trên URL (?q&category_id&status&page&limit — trùng tên tham số API) để F5
// hoặc bấm Back từ trang Sửa vẫn đúng chỗ. Mỗi lần URL đổi → gọi lại GET /api/admin/articles.

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, message, Spin, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import { goiApi, goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio, NHAN_TRANG_THAI_BAI } from "@/frontend/shared/dinh-dang";
import type { AdminArticle, Category, TrangThaiBai } from "@/shared/kieu-du-lieu";
import BoLocBai, { type GiaTriBoLoc } from "@/frontend/moduleA/bang-bai/BoLocBai";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";

/** Các khóa trên URL = tham số của GET /api/admin/articles. */
const CAC_KHOA = ["q", "category_id", "status", "page", "limit"] as const;
type KhoaUrl = (typeof CAC_KHOA)[number];

const TRANG_MAC_DINH = 1;
const SO_DONG_MAC_DINH = 20;

/** Kết quả đã tải cho 1 chuỗi tham số (khoa). Đang tải = khoa khác URL hiện tại. */
type KetQuaTai = { khoa: string; danhSach: AdminArticle[]; tong: number };

/** Lấy đúng 5 tham số trên URL, bỏ tham số rỗng → chuỗi "status=draft&page=2" (dùng làm khóa + gọi API). */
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

function laTrangThai(giaTri: string | null): giaTri is TrangThaiBai {
  return giaTri !== null && giaTri in NHAN_TRANG_THAI_BAI;
}

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

/** Ngày giờ chữ xám nhỏ. */
function oNgayGio(ngay: string | null) {
  return (
    <Typography.Text type="secondary" style={{ fontSize: 13 }}>
      {hienNgayGio(ngay)}
    </Typography.Text>
  );
}

const COT: TableColumnsType<AdminArticle> = [
  {
    title: "Tiêu đề",
    dataIndex: "title",
    ellipsis: { showTitle: false },
    render: (tieuDe: string, bai) => (
      <Tooltip title={tieuDe} placement="topLeft">
        <Link href={`/admin/bai-viet/${bai.id}`} style={{ fontWeight: 600 }}>
          {tieuDe}
        </Link>
      </Tooltip>
    ),
  },
  {
    title: "Danh mục",
    dataIndex: "category_name",
    width: 190,
    render: (ten: string, { extra_categories: phu }) => (
      <>
        {ten}
        {phu.length > 0 && (
          <Tooltip title={`Danh mục phụ: ${phu.map((d) => d.name).join(", ")}`}>
            <Tag style={{ marginInlineStart: 6, marginInlineEnd: 0 }}>+{phu.length}</Tag>
          </Tooltip>
        )}
      </>
    ),
  },
  {
    title: "Trạng thái",
    dataIndex: "status",
    width: 130,
    render: (trangThai: TrangThaiBai) => (
      <Tag color={NHAN_TRANG_THAI_BAI[trangThai].mau}>{NHAN_TRANG_THAI_BAI[trangThai].nhan}</Tag>
    ),
  },
  { title: "Ngày xuất bản", dataIndex: "published_at", width: 150, render: oNgayGio },
  { title: "Cập nhật lúc", dataIndex: "updated_at", width: 150, render: oNgayGio },
  {
    title: "Thao tác",
    key: "thao-tac",
    width: 100,
    render: (_, bai) => (
      <Link href={`/admin/bai-viet/${bai.id}`}>
        <EditOutlined /> Sửa
      </Link>
    ),
  },
];

function NoiDungBangBai() {
  const router = useRouter();
  const duongDan = usePathname();
  const thamSoUrl = useSearchParams();
  const [thongBao, contextHolder] = message.useMessage();

  const khoa = locThamSo(thamSoUrl);
  const trang = docSo(thamSoUrl.get("page"), TRANG_MAC_DINH);
  const soDong = docSo(thamSoUrl.get("limit"), SO_DONG_MAC_DINH);
  const trangThaiUrl = thamSoUrl.get("status");
  const danhMucUrl = docSo(thamSoUrl.get("category_id"), 0);
  const boLoc: GiaTriBoLoc = {
    q: thamSoUrl.get("q")?.trim() || null,
    category_id: danhMucUrl || null,
    status: laTrangThai(trangThaiUrl) ? trangThaiUrl : null,
  };

  const [ketQua, setKetQua] = useState<KetQuaTai | null>(null);
  const [danhMuc, setDanhMuc] = useState<Category[]>([]);
  const khoaMoiNhat = useRef<string | null>(null);
  const daTaiDanhMuc = useRef(false);
  const dangTai = ketQua?.khoa !== khoa;

  // Danh mục cho bộ lọc: tải 1 lần khi mở trang (ref chặn lần gọi lặp của StrictMode khi dev)
  useEffect(() => {
    if (daTaiDanhMuc.current) return;
    daTaiDanhMuc.current = true;
    goiApi<Category[]>("GET", "/api/admin/categories")
      .then(setDanhMuc)
      .catch((loi) => {
        thongBao.error(cauLoi(loi));
      });
  }, [thongBao]);

  // URL đổi → tải bảng. Kết quả về muộn của URL cũ bị bỏ qua (bấm nhanh không làm bảng nhảy lùi).
  useEffect(() => {
    if (khoaMoiNhat.current === khoa) return; // cùng URL (StrictMode gọi lặp) → không gọi lại
    khoaMoiNhat.current = khoa;
    goiApiDanhSach<AdminArticle>(`/api/admin/articles${khoa ? `?${khoa}` : ""}`)
      .then(({ data, meta }) => {
        if (khoaMoiNhat.current === khoa) setKetQua({ khoa, danhSach: data, tong: meta.total });
      })
      .catch((loi) => {
        if (khoaMoiNhat.current !== khoa) return;
        thongBao.error(cauLoi(loi)); // vd. URL sửa tay ?status=abc → 400 câu tiếng Việt từ API
        setKetQua({ khoa, danhSach: [], tong: 0 });
      });
  }, [khoa, thongBao]);

  /** Ghi tham số mới lên URL. giuTrang = false → về trang 1 (đổi bộ lọc). */
  function doiUrl(thayDoi: Partial<Record<KhoaUrl, string | number | null>>, giuTrang: boolean) {
    const moi = new URLSearchParams(locThamSo(thamSoUrl));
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

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Quản lý bài viết"
        soLuong={ketQua?.tong}
        moTa="Tìm, lọc và mở bài để sửa"
        hanhDong={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push("/admin/bai-viet/moi")}>
            Viết bài mới
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: 0 } }}>
        <BoLocBai
          giaTri={boLoc}
          danhMuc={danhMuc}
          onDoi={(moi) => doiUrl({ q: moi.q, category_id: moi.category_id, status: moi.status }, false)}
        />
      </Card>
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<AdminArticle>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={ketQua?.danhSach ?? []}
          columns={COT}
          locale={{ emptyText: "Không có bài viết phù hợp" }}
          scroll={{ x: 900 }}
          pagination={{
            current: trang,
            pageSize: soDong,
            total: ketQua?.tong ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (tong) => `${tong} bài`,
          }}
          onChange={(phanTrang) => {
            const soDongMoi = phanTrang.pageSize ?? soDong;
            // Đổi số dòng → về trang 1; đổi trang → giữ số dòng. Bộ lọc luôn giữ nguyên.
            doiUrl({ page: soDongMoi === soDong ? (phanTrang.current ?? 1) : 1, limit: soDongMoi }, true);
          }}
        />
      </Card>
    </>
  );
}

/** useSearchParams cần Suspense khi build (Next 16) — bọc ngay ở đây để page.tsx vẫn 1 dòng. */
export default function TrangBangBai() {
  return (
    <Suspense fallback={<Spin style={{ display: "block", margin: "48px auto" }} />}>
      <NoiDungBangBai />
    </Suspense>
  );
}
