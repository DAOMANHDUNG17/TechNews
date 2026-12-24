"use client";

// Trang /admin/binh-luan (GĐ2-BL-FE, R24): bảng bình luận của người dùng App + bộ lọc + Ẩn / Hiện lại.
// GĐ2-LOC: bình luận mới hiện ngay, có từ cấm thì tự ẩn (Tag "Tự ẩn · <từ>"); Admin bỏ ẩn nếu lọc nhầm.
// Bộ lọc và trang giữ trên URL (?status&auto_hidden&q&article_id&page&limit) để F5 vẫn đúng chỗ và chuông Thông báo
// dẫn thẳng tới ?auto_hidden=true. URL đổi → gọi lại GET /api/admin/comments.
// Không có status trên URL = tất cả (không gửi status cho API).
// Admin không sửa nội dung bình luận (BR31).

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Alert, Button, Card, Flex, message, Spin, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import {
  CheckOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  FilterOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { goiApi, goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import type { AdminArticle } from "@/shared/kieu-du-lieu";
import BoLocBinhLuan, {
  BO_LOC_MAC_DINH,
  TAT_CA,
  type GiaTriBoLocBinhLuan,
} from "@/frontend/moduleC/binh-luan/BoLocBinhLuan";
import type { BinhLuanAdmin, TrangThaiBinhLuan } from "@/frontend/moduleC/binh-luan/kieu";
import { NHAN_TRANG_THAI_BINH_LUAN } from "@/frontend/moduleC/binh-luan/nhan";

const CAC_KHOA = ["status", "auto_hidden", "q", "article_id", "page", "limit"] as const;
type KhoaUrl = (typeof CAC_KHOA)[number];

const TRANG_MAC_DINH = 1;
const SO_DONG_MAC_DINH = 20;

/** Kết quả đã tải cho 1 khóa (tham số + lần tải). Đang tải = khóa khác khóa hiện tại. */
type KetQuaTai = { khoa: string; danhSach: BinhLuanAdmin[]; tong: number; loi: string | null };

/** Trạng thái mới mà Admin chọn được (không quay lại Chờ duyệt — BR30). */
type TrangThaiMoi = Exclude<TrangThaiBinhLuan, "pending">;

/** Lấy đúng các tham số của trang trên URL, bỏ tham số rỗng. */
function locThamSo(thamSo: URLSearchParams): URLSearchParams {
  const ketQua = new URLSearchParams();
  for (const khoa of CAC_KHOA) {
    const giaTri = thamSo.get(khoa)?.trim();
    if (giaTri) ketQua.set(khoa, giaTri);
  }
  return ketQua;
}

/** Số nguyên dương trên URL; không có / sai → mặc định (API sẽ báo 400 nếu sai). */
function docSo(giaTri: string | null, macDinh: number): number {
  const so = Number(giaTri);
  return Number.isInteger(so) && so > 0 ? so : macDinh;
}

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

/** Tên bài đang lọc theo ?article_id (bảng có thể rỗng nên không lấy từ bảng được). */
function useTenBai(maBai: string | null): string {
  const [daTai, setDaTai] = useState<{ maBai: string; ten: string } | null>(null);
  useEffect(() => {
    if (!maBai || !/^\d+$/.test(maBai)) return;
    let conDung = true;
    goiApi<AdminArticle>("GET", `/api/admin/articles/${maBai}`)
      .then((bai) => conDung && setDaTai({ maBai, ten: bai.title }))
      .catch(() => {}); // không lấy được tên → hiện mã bài
    return () => {
      conDung = false;
    };
  }, [maBai]);
  return daTai && daTai.maBai === maBai ? daTai.ten : `số ${maBai}`;
}

function NoiDungTrangBinhLuan() {
  const router = useRouter();
  const duongDan = usePathname();
  const thamSoUrl = useSearchParams();
  const [thongBao, contextHolder] = message.useMessage();

  const thamSo = locThamSo(thamSoUrl);
  const chuoiUrl = thamSo.toString();
  const trang = docSo(thamSo.get("page"), TRANG_MAC_DINH);
  const soDong = docSo(thamSo.get("limit"), SO_DONG_MAC_DINH);
  const boLoc: GiaTriBoLocBinhLuan = {
    status: thamSo.get("status") ?? BO_LOC_MAC_DINH.status,
    auto_hidden: thamSo.get("auto_hidden"),
    q: thamSo.get("q"),
    article_id: thamSo.get("article_id"),
  };
  const tenBai = useTenBai(boLoc.article_id);

  // Tham số gửi API = tham số URL, riêng status: trống hoặc all → không gửi
  const thamSoGui = new URLSearchParams(thamSo);
  if (boLoc.status === TAT_CA) thamSoGui.delete("status");
  const thamSoApi = thamSoGui.toString();

  // Tải lại (nút Tải lại, sau khi Duyệt / Ẩn) = tăng soLanTai → khóa đổi → effect gọi lại API
  const [soLanTai, setSoLanTai] = useState(0);
  const khoa = `${chuoiUrl}#${soLanTai}`;
  const [ketQua, setKetQua] = useState<KetQuaTai | null>(null);
  const khoaMoiNhat = useRef<string | null>(null);
  const dangTai = ketQua?.khoa !== khoa;
  /** Nút đang gọi PATCH. */
  const [dangDoi, setDangDoi] = useState<{ id: number; trangThai: TrangThaiMoi } | null>(null);

  // Khóa đổi → tải bảng. Kết quả về muộn của khóa cũ bị bỏ qua (bấm nhanh không làm bảng nhảy lùi).
  useEffect(() => {
    if (khoaMoiNhat.current === khoa) return; // StrictMode gọi lặp → không gọi lại
    khoaMoiNhat.current = khoa;
    goiApiDanhSach<BinhLuanAdmin>(`/api/admin/comments?${thamSoApi}`)
      .then(({ data, meta }) => {
        if (khoaMoiNhat.current !== khoa) return;
        // Duyệt hết dòng cuối của trang cuối → trang này không còn: lùi về trang cuối còn dữ liệu
        if (data.length === 0 && meta.total > 0) {
          const moi = new URLSearchParams(chuoiUrl);
          const trangCuoi = Math.ceil(meta.total / meta.limit);
          if (trangCuoi === TRANG_MAC_DINH) moi.delete("page");
          else moi.set("page", String(trangCuoi));
          router.replace(`${duongDan}?${moi}`, { scroll: false });
          return;
        }
        setKetQua({ khoa, danhSach: data, tong: meta.total, loi: null });
      })
      .catch((loi) => {
        if (khoaMoiNhat.current === khoa) setKetQua({ khoa, danhSach: [], tong: 0, loi: cauLoi(loi) });
      });
  }, [khoa, thamSoApi, chuoiUrl, duongDan, router]);

  /** Ghi tham số mới lên URL. giuTrang = false → về trang 1 (đổi bộ lọc). */
  function doiUrl(thayDoi: Partial<Record<KhoaUrl, string | number | null>>, giuTrang: boolean) {
    const moi = new URLSearchParams(chuoiUrl);
    if (!giuTrang) moi.delete("page");
    for (const [ten, giaTri] of Object.entries(thayDoi)) {
      if (giaTri === null || giaTri === "") moi.delete(ten);
      else moi.set(ten, String(giaTri));
    }
    // Giá trị mặc định không cần ghi lên URL
    if (moi.get("status") === BO_LOC_MAC_DINH.status) moi.delete("status");
    if (moi.get("page") === String(TRANG_MAC_DINH)) moi.delete("page");
    if (moi.get("limit") === String(SO_DONG_MAC_DINH)) moi.delete("limit");
    const chuoi = moi.toString();
    router.push(chuoi ? `${duongDan}?${chuoi}` : duongDan, { scroll: false });
  }

  const taiLaiBang = () => setSoLanTai((n) => n + 1);

  // Thời gian thực: có bình luận bài mới / Admin khác vừa Duyệt, Ẩn → tải lại trang đang xem (giữ bộ lọc, số trang)
  useTinHieu(["binh_luan"], taiLaiBang, (duLieu) => {
    if (duLieu.loai !== "bai") return false;
    return !boLoc.article_id || String(duLieu.ma) === boLoc.article_id;
  });

  /** Duyệt / Ẩn / Hiện lại. Lỗi (vd. 409: Admin khác vừa đổi) → hiện câu của API rồi cũng tải lại bảng. */
  async function doiTrangThai(binhLuan: BinhLuanAdmin, trangThai: TrangThaiMoi) {
    setDangDoi({ id: binhLuan.id, trangThai });
    try {
      await goiApi<BinhLuanAdmin>("PATCH", `/api/admin/comments/${binhLuan.id}/status`, { status: trangThai });
      if (trangThai === "hidden") thongBao.success("Đã ẩn bình luận");
      else thongBao.success(binhLuan.status === "hidden" ? "Đã hiện lại bình luận" : "Đã duyệt bình luận");
    } catch (loi) {
      thongBao.error(cauLoi(loi));
    } finally {
      setDangDoi(null);
      taiLaiBang();
    }
  }

  function nutDoi(binhLuan: BinhLuanAdmin, trangThai: TrangThaiMoi, nhan: string, icon: React.ReactNode) {
    const dangGoi = dangDoi?.id === binhLuan.id && dangDoi.trangThai === trangThai;
    return (
      <Button
        size="small"
        type={nhan === "Duyệt" ? "primary" : "default"}
        danger={trangThai === "hidden"}
        icon={icon}
        loading={dangGoi}
        disabled={dangDoi !== null && !dangGoi}
        onClick={() => void doiTrangThai(binhLuan, trangThai)}
      >
        {nhan}
      </Button>
    );
  }

  const cot: TableColumnsType<BinhLuanAdmin> = [
    {
      title: "Nội dung",
      dataIndex: "content",
      render: (noiDung: string) => (
        <Typography.Paragraph
          style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
          ellipsis={{ rows: 3, expandable: "collapsible", symbol: (daMo) => (daMo ? "Thu gọn" : "Xem thêm") }}
        >
          {noiDung}
        </Typography.Paragraph>
      ),
    },
    {
      title: "Người viết",
      key: "nguoi-viet",
      width: 190,
      ellipsis: true,
      render: (_, binhLuan) => (
        <Flex vertical style={{ minWidth: 0 }}>
          <Typography.Text ellipsis>{binhLuan.user_full_name.trim() || "Người dùng"}</Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 13 }}>
            {binhLuan.user_email}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Bài",
      key: "bai",
      width: 200,
      render: (_, binhLuan) => (
        <Flex align="center" gap={4} style={{ minWidth: 0 }}>
          <Link
            href={`/admin/bai-viet/${binhLuan.article_id}`}
            title={binhLuan.article_title}
            style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          >
            {binhLuan.article_title}
          </Link>
          <Tooltip title="Lọc theo bài này">
            <Button
              type="text"
              size="small"
              aria-label="Lọc theo bài này"
              icon={<FilterOutlined />}
              onClick={() => doiUrl({ article_id: binhLuan.article_id }, false)}
            />
          </Tooltip>
        </Flex>
      ),
    },
    {
      title: "Gửi lúc",
      dataIndex: "created_at",
      width: 130,
      render: (ngay: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {hienNgayGio(ngay)}
        </Typography.Text>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 190,
      render: (trangThai: TrangThaiBinhLuan, binhLuan) => (
        <Flex vertical gap={4} align="flex-start">
          <Tag color={NHAN_TRANG_THAI_BINH_LUAN[trangThai].mau}>{NHAN_TRANG_THAI_BINH_LUAN[trangThai].nhan}</Tag>
          {binhLuan.auto_hidden && (
            <Tag color="orange" style={{ maxWidth: "100%", whiteSpace: "normal", overflowWrap: "anywhere" }}>
              Tự ẩn · {binhLuan.blocked_word}
            </Tag>
          )}
          {binhLuan.reviewed_by_name && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              bởi {binhLuan.reviewed_by_name} · {hienNgayGio(binhLuan.reviewed_at)}
            </Typography.Text>
          )}
        </Flex>
      ),
    },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 165,
      render: (_, binhLuan) => (
        <Flex gap={8}>
          {binhLuan.status === "pending" && nutDoi(binhLuan, "approved", "Duyệt", <CheckOutlined />)}
          {binhLuan.status !== "hidden" && nutDoi(binhLuan, "hidden", "Ẩn", <EyeInvisibleOutlined />)}
          {binhLuan.status === "hidden" && nutDoi(binhLuan, "approved", "Hiện lại", <EyeOutlined />)}
        </Flex>
      ),
    },
  ];

  const loiTai = dangTai ? null : ketQua.loi;

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Bình luận"
        soLuong={ketQua && !ketQua.loi ? ketQua.tong : undefined}
        moTa="Bình luận mới hiện ngay trên App; bình luận có từ cấm thì tự ẩn. Admin không sửa nội dung, chỉ Ẩn hoặc Hiện lại."
        hanhDong={
          <Button icon={<ReloadOutlined />} onClick={taiLaiBang} loading={dangTai}>
            Tải lại
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: 0 } }}>
        <BoLocBinhLuan giaTri={boLoc} tenBai={tenBai} onDoi={(moi) => doiUrl(moi, false)} />
      </Card>
      {loiTai && (
        <Alert
          type="error"
          showIcon
          title="Không tải được danh sách bình luận"
          description={loiTai}
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" danger onClick={taiLaiBang}>
              Thử lại
            </Button>
          }
        />
      )}
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<BinhLuanAdmin>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={ketQua?.danhSach ?? []}
          columns={cot}
          tableLayout="fixed"
          locale={{
            emptyText: boLoc.auto_hidden ? "Không có bình luận nào bị tự ẩn" : "Không có bình luận nào",
          }}
          scroll={{ x: 1080 }}
          pagination={{
            current: trang,
            pageSize: soDong,
            total: ketQua?.tong ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (tong) => `${tong} bình luận`,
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
export default function TrangBinhLuan() {
  return (
    <Suspense fallback={<Spin style={{ display: "block", margin: "48px auto" }} />}>
      <NoiDungTrangBinhLuan />
    </Suspense>
  );
}
