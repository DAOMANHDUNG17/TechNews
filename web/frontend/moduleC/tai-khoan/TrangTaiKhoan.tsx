"use client";

// Trang /admin/tai-khoan (C06, W22-FE): bảng tài khoản + bộ lọc + khóa / mở khóa.
// Bộ lọc và trang giữ trên URL (?q&role&status&page&limit — trùng tên tham số API) để F5 vẫn đúng chỗ.
// Không có nút đổi vai trò (BR11), không có nút xóa. Khóa chỉ đổi trạng thái, dữ liệu cũ giữ nguyên (BR12).
// Ẩn / mờ nút chỉ để tiện dùng; chốt chặn thật là API — luôn hiện câu lỗi API trả về.

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, Button, Card, Flex, message, Popconfirm, Spin, Table, Tag, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { LockOutlined, ReloadOutlined, UnlockOutlined } from "@ant-design/icons";
import { goiApi, goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import { useNguoiDungAdmin } from "@/frontend/shared/BaoVeAdmin";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import type { Profile, TrangThaiTaiKhoan, VaiTro } from "@/shared/kieu-du-lieu";
import BoLocTaiKhoan, { type GiaTriBoLocTaiKhoan } from "@/frontend/moduleC/tai-khoan/BoLocTaiKhoan";
import { NHAN_TRANG_THAI_TAI_KHOAN, NHAN_VAI_TRO } from "@/frontend/moduleC/tai-khoan/nhan";

/** Các khóa trên URL = tham số của GET /api/admin/users. */
const CAC_KHOA = ["q", "role", "status", "page", "limit"] as const;
type KhoaUrl = (typeof CAC_KHOA)[number];

const TRANG_MAC_DINH = 1;
const SO_DONG_MAC_DINH = 20;

/** Kết quả đã tải cho 1 khóa (tham số + lần tải). Đang tải = khóa khác khóa hiện tại. */
type KetQuaTai = { khoa: string; danhSach: Profile[]; tong: number };

/** Lấy đúng 5 tham số trên URL, bỏ tham số rỗng → chuỗi "role=admin&page=2" (dùng gọi API). */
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

function laVaiTro(giaTri: string | null): giaTri is VaiTro {
  return giaTri !== null && giaTri in NHAN_VAI_TRO;
}

function laTrangThai(giaTri: string | null): giaTri is TrangThaiTaiKhoan {
  return giaTri !== null && giaTri in NHAN_TRANG_THAI_TAI_KHOAN;
}

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

/** Chữ cái đầu của họ tên (hoặc email) cho Avatar. */
function chuCaiDau(taiKhoan: Profile): string {
  return (taiKhoan.full_name?.trim() || taiKhoan.email).charAt(0).toUpperCase();
}

function NoiDungTrangTaiKhoan() {
  const router = useRouter();
  const duongDan = usePathname();
  const thamSoUrl = useSearchParams();
  const adminDangDung = useNguoiDungAdmin();
  const [thongBao, contextHolder] = message.useMessage();

  const thamSoApi = locThamSo(thamSoUrl);
  const trang = docSo(thamSoUrl.get("page"), TRANG_MAC_DINH);
  const soDong = docSo(thamSoUrl.get("limit"), SO_DONG_MAC_DINH);
  const vaiTroUrl = thamSoUrl.get("role");
  const trangThaiUrl = thamSoUrl.get("status");
  const boLoc: GiaTriBoLocTaiKhoan = {
    q: thamSoUrl.get("q")?.trim() || null,
    role: laVaiTro(vaiTroUrl) ? vaiTroUrl : null,
    status: laTrangThai(trangThaiUrl) ? trangThaiUrl : null,
  };

  // Tải lại (nút Tải lại, sau khi khóa / lỗi 404, 409) = tăng soLanTai → khóa đổi → effect gọi lại API
  const [soLanTai, setSoLanTai] = useState(0);
  const khoa = `${thamSoApi}#${soLanTai}`;
  const [ketQua, setKetQua] = useState<KetQuaTai | null>(null);
  /** id tài khoản đang gọi PATCH (nút loading). */
  const [dangDoi, setDangDoi] = useState<string | null>(null);
  const khoaMoiNhat = useRef<string | null>(null);
  const dangTai = ketQua?.khoa !== khoa;

  // Khóa đổi → tải bảng. Kết quả về muộn của khóa cũ bị bỏ qua (bấm nhanh không làm bảng nhảy lùi).
  useEffect(() => {
    if (khoaMoiNhat.current === khoa) return; // StrictMode gọi lặp → không gọi lại
    khoaMoiNhat.current = khoa;
    goiApiDanhSach<Profile>(`/api/admin/users${thamSoApi ? `?${thamSoApi}` : ""}`)
      .then(({ data, meta }) => {
        if (khoaMoiNhat.current === khoa) setKetQua({ khoa, danhSach: data, tong: meta.total });
      })
      .catch((loi) => {
        if (khoaMoiNhat.current !== khoa) return;
        // vd. URL sửa tay ?role=abc → 400 câu tiếng Việt từ API; bảng rỗng, trang không vỡ
        thongBao.error(cauLoi(loi));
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

  async function doiTrangThai(taiKhoan: Profile, trangThaiMoi: TrangThaiTaiKhoan) {
    setDangDoi(taiKhoan.id);
    try {
      const moi = await goiApi<Profile>("PATCH", `/api/admin/users/${taiKhoan.id}/status`, { status: trangThaiMoi });
      thongBao.success(moi.status === "locked" ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản");
      // Đổi ngay dòng trong bảng bằng dữ liệu API trả về (không F5)
      setKetQua((cu) => cu && { ...cu, danhSach: cu.danhSach.map((dong) => (dong.id === moi.id ? moi : dong)) });
      // Dòng không còn khớp bộ lọc trạng thái đang xem → tải lại bảng
      if (boLoc.status && moi.status !== boLoc.status) taiLaiBang();
    } catch (loi) {
      thongBao.error(cauLoi(loi));
      if (loi instanceof LoiApi && (loi.maHttp === 404 || loi.maHttp === 409)) taiLaiBang();
    } finally {
      setDangDoi(null);
    }
  }

  const cot: TableColumnsType<Profile> = [
    {
      title: "Họ tên",
      dataIndex: "full_name",
      ellipsis: true,
      render: (hoTen: string, taiKhoan) => (
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
          <Avatar size="small">{chuCaiDau(taiKhoan)}</Avatar>
          <Typography.Text strong ellipsis>
            {hoTen?.trim() || "—"}
          </Typography.Text>
          {taiKhoan.id === adminDangDung?.id && <Tag color="processing">Bạn</Tag>}
        </Flex>
      ),
    },
    { title: "Email", dataIndex: "email", width: 260, ellipsis: true },
    {
      title: "Vai trò",
      dataIndex: "role",
      width: 140,
      render: (vaiTro: VaiTro) => <Tag color={NHAN_VAI_TRO[vaiTro].mau}>{NHAN_VAI_TRO[vaiTro].nhan}</Tag>,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 120,
      render: (trangThai: TrangThaiTaiKhoan) => (
        <Tag color={NHAN_TRANG_THAI_TAI_KHOAN[trangThai].mau}>{NHAN_TRANG_THAI_TAI_KHOAN[trangThai].nhan}</Tag>
      ),
    },
    {
      title: "Ngày tạo",
      dataIndex: "created_at",
      width: 150,
      render: (ngay: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {hienNgayGio(ngay)}
        </Typography.Text>
      ),
    },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 130,
      render: (_, taiKhoan) => {
        if (taiKhoan.status === "locked") {
          return (
            <Popconfirm
              title={`Mở khóa tài khoản «${taiKhoan.email}»?`}
              okText="Mở khóa"
              cancelText="Hủy"
              onConfirm={() => doiTrangThai(taiKhoan, "active")}
            >
              <Button size="small" icon={<UnlockOutlined />} loading={dangDoi === taiKhoan.id}>
                Mở khóa
              </Button>
            </Popconfirm>
          );
        }
        if (taiKhoan.id === adminDangDung?.id) {
          return (
            <Tooltip title="Không thể tự khóa tài khoản của chính mình">
              <Button size="small" danger icon={<LockOutlined />} disabled>
                Khóa
              </Button>
            </Tooltip>
          );
        }
        return (
          <Popconfirm
            title={`Khóa tài khoản «${taiKhoan.email}»?`}
            description="Người này sẽ không đăng nhập được App và Web cho tới khi được mở khóa."
            okText="Khóa"
            okButtonProps={{ danger: true }}
            cancelText="Hủy"
            onConfirm={() => doiTrangThai(taiKhoan, "locked")}
          >
            <Button size="small" danger icon={<LockOutlined />} loading={dangDoi === taiKhoan.id}>
              Khóa
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Quản lý tài khoản"
        soLuong={ketQua?.tong}
        moTa="Xem tài khoản và khóa / mở khóa. Tài khoản bị khóa không đăng nhập được, dữ liệu cũ vẫn giữ."
        hanhDong={
          <Button icon={<ReloadOutlined />} onClick={taiLaiBang} loading={dangTai}>
            Tải lại
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: 0 } }}>
        <BoLocTaiKhoan
          giaTri={boLoc}
          onDoi={(moi) => doiUrl({ q: moi.q, role: moi.role, status: moi.status }, false)}
        />
      </Card>
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<Profile>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={ketQua?.danhSach ?? []}
          columns={cot}
          locale={{ emptyText: "Không có tài khoản phù hợp" }}
          scroll={{ x: 1000 }}
          pagination={{
            current: trang,
            pageSize: soDong,
            total: ketQua?.tong ?? 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (tong) => `${tong} tài khoản`,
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
export default function TrangTaiKhoan() {
  return (
    <Suspense fallback={<Spin style={{ display: "block", margin: "48px auto" }} />}>
      <NoiDungTrangTaiKhoan />
    </Suspense>
  );
}
