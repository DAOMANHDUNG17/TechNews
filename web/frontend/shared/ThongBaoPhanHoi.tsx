"use client";

// Thông báo cho Admin (W-UI2) = phản hồi trạng thái "Mới" của sinh viên + số bình luận bị tự ẩn vì có từ cấm (GĐ2-LOC).
// Chỉ đọc API có sẵn GET /api/admin/feedback?status=new (W21-BE) và GET /api/admin/comments?auto_hidden=true, không polling.
// Thời gian thực: có phản hồi mới / vừa được xử lý, có bình luận bài mới (có thể bị tự ẩn) → tự tải lại (tin-hieu.ts).
//   - usePhanHoiMoi(): tải danh sách + tổng số phản hồi Mới, số bình luận bị tự ẩn mà Admin chưa đổi tay.
//   - ChuongThongBao: nút chuông trên header (KhungAdmin), bấm → Popover 5 phản hồi mới nhất.
//   - KhoiThongBao: thẻ "Thông báo" trên trang Thống kê (3 phản hồi mới nhất).

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge, Button, Divider, Empty, Flex, Popover, Skeleton, Tag, Tooltip, Typography, theme } from "antd";
import { BellOutlined, CommentOutlined, MessageOutlined } from "@ant-design/icons";
import { goiApiDanhSach } from "@/frontend/shared/goi-api";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { hienNgayGio, NHAN_LOAI_PHAN_HOI, NHAN_TRANG_THAI_PHAN_HOI } from "@/frontend/shared/dinh-dang";
import { MAU } from "@/frontend/shared/giao-dien";
import type { Feedback } from "@/shared/kieu-du-lieu";

const URL_PHAN_HOI_MOI = "/admin/phan-hoi?status=new";
const URL_BINH_LUAN_TU_AN = "/admin/binh-luan?auto_hidden=true";
const SO_DONG_TOI_DA = 5;

export type PhanHoiMoi = {
  ds: Feedback[];
  tong: number;
  /** Số bình luận bị tự ẩn; không tải được thì 0 (không hiện dòng bình luận). */
  binhLuanTuAn: number;
  dangTai: boolean;
  /** true khi lần tải phản hồi gần nhất bị lỗi (mất mạng, 500...). */
  loi: boolean;
  taiLai: () => void;
};

/**
 * Tải tối đa 5 phản hồi "Mới" (mới nhất trước) + tổng số, cùng lúc với số bình luận bị tự ẩn.
 * 2 lời gọi độc lập: 1 cái lỗi thì phần kia vẫn hiện. Lỗi không bật message, chỉ đặt `loi`.
 */
export function usePhanHoiMoi(): PhanHoiMoi {
  const [ds, setDs] = useState<Feedback[]>([]);
  const [tong, setTong] = useState(0);
  const [binhLuanTuAn, setBinhLuanTuAn] = useState(0);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState(false);
  // Chỉ nhận kết quả của lần tải mới nhất (bấm nhanh nhiều lần không bị kết quả cũ đè lên)
  const lanTai = useRef(0);

  const taiLai = useCallback(() => {
    const lan = ++lanTai.current;
    void Promise.resolve()
      .then(() => {
        setDangTai(true);
        // allSettled không bao giờ ném lỗi: mỗi phần tự báo thành công / thất bại
        return Promise.allSettled([
          goiApiDanhSach<Feedback>(`/api/admin/feedback?status=new&limit=${SO_DONG_TOI_DA}`),
          goiApiDanhSach<unknown>("/api/admin/comments?auto_hidden=true&limit=1"), // chỉ cần meta.total
        ]);
      })
      .then(([phanHoi, tuAn]) => {
        if (lan !== lanTai.current) return;
        const coPhanHoi = phanHoi.status === "fulfilled";
        setDs(coPhanHoi ? phanHoi.value.data : []);
        setTong(coPhanHoi ? phanHoi.value.meta.total : 0);
        setLoi(!coPhanHoi);
        setBinhLuanTuAn(tuAn.status === "fulfilled" ? tuAn.value.meta.total : 0);
        setDangTai(false);
      });
  }, []);

  // Chuông chỉ đếm bình luận của bài viết (bình luận video xem ở trang Video ngắn)
  useTinHieu(["phan_hoi", "binh_luan"], taiLai, (duLieu, suKien) => suKien === "phan_hoi" || duLieu.loai === "bai");

  return { ds, tong, binhLuanTuAn, dangTai, loi, taiLai };
}

/** Khung 1 dòng: icon trong ô vuông + nội dung, cả dòng là link. */
function KhungDong({ href, icon, onChon, children }: { href: string; icon: ReactNode; onChon?: () => void; children: ReactNode }) {
  const { token } = theme.useToken();
  const [reChuot, setReChuot] = useState(false);
  return (
    <Link
      href={href}
      onClick={onChon}
      onMouseEnter={() => setReChuot(true)}
      onMouseLeave={() => setReChuot(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "8px 10px",
        borderRadius: 10,
        color: token.colorText,
        background: reChuot ? MAU.chinhRatNhat : "transparent",
      }}
    >
      <span
        style={{
          width: 32,
          height: 32,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          background: MAU.chinhNhat,
          color: token.colorPrimary,
        }}
      >
        {icon}
      </span>
      {children}
    </Link>
  );
}

/** Dòng "n bình luận bị tự ẩn" (trên cùng). Bấm → trang Bình luận lọc Bị tự ẩn. Không có thì không hiện. */
function DongBinhLuanTuAn({ so, onChon }: { so: number; onChon?: () => void }) {
  if (so === 0) return null;
  return (
    <KhungDong href={URL_BINH_LUAN_TU_AN} icon={<CommentOutlined />} onChon={onChon}>
      <Typography.Text strong>{so} bình luận bị tự ẩn</Typography.Text>
    </KhungDong>
  );
}

/** 1 dòng thông báo: icon, tiêu đề, "loại · email · ngày gửi", Tag "Mới". Bấm → trang Phản hồi lọc Mới. */
export function DongThongBao({ phanHoi, onChon }: { phanHoi: Feedback; onChon?: () => void }) {
  const trangThai = NHAN_TRANG_THAI_PHAN_HOI[phanHoi.status];
  return (
    <KhungDong href={URL_PHAN_HOI_MOI} icon={<MessageOutlined />} onChon={onChon}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <Typography.Text strong ellipsis style={{ display: "block" }}>
          {phanHoi.title}
        </Typography.Text>
        <Typography.Text type="secondary" ellipsis style={{ display: "block", fontSize: 12 }}>
          {NHAN_LOAI_PHAN_HOI[phanHoi.type]} · {phanHoi.user_email ?? "—"} · {hienNgayGio(phanHoi.created_at)}
        </Typography.Text>
      </span>
      <Tag color={trangThai.mau} style={{ marginInlineEnd: 0 }}>
        {trangThai.nhan}
      </Tag>
    </KhungDong>
  );
}

/** Nút chuông trên header: Badge = số phản hồi Mới + bình luận bị tự ẩn; tải lại khi đổi trang và mỗi lần mở Popover. */
export function ChuongThongBao() {
  const duongDan = usePathname();
  const { ds, tong, binhLuanTuAn, dangTai, loi, taiLai } = usePhanHoiMoi();
  const [mo, setMo] = useState(false);

  useEffect(() => {
    taiLai();
  }, [duongDan, taiLai]);

  function doiMo(moMoi: boolean) {
    setMo(moMoi);
    if (moMoi) taiLai();
  }

  const noiDung = (
    <div style={{ width: 340 }}>
      <Flex justify="space-between" align="baseline" style={{ padding: "4px 10px 8px" }}>
        <Typography.Text strong style={{ fontSize: 15 }}>
          Thông báo
        </Typography.Text>
        {!loi && <Typography.Text type="secondary">{tong} phản hồi mới</Typography.Text>}
      </Flex>
      <DongBinhLuanTuAn so={binhLuanTuAn} onChon={() => setMo(false)} />
      {loi ? (
        <Typography.Text type="secondary" style={{ display: "block", padding: "8px 10px" }}>
          Không tải được thông báo
        </Typography.Text>
      ) : dangTai && ds.length === 0 ? (
        <div style={{ padding: "4px 10px" }}>
          <Skeleton active title={false} paragraph={{ rows: 3 }} />
        </div>
      ) : ds.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có phản hồi mới" />
      ) : (
        ds.map((ph) => <DongThongBao key={ph.id} phanHoi={ph} onChon={() => setMo(false)} />)
      )}
      <Divider style={{ margin: "8px 0" }} />
      <Flex justify="center">
        <Link href={URL_PHAN_HOI_MOI} onClick={() => setMo(false)}>
          Xem tất cả phản hồi
        </Link>
      </Flex>
    </div>
  );

  return (
    <Popover content={noiDung} trigger="click" placement="bottomRight" open={mo} onOpenChange={doiMo} arrow={false}>
      <span>
        <Tooltip title="Thông báo" open={mo ? false : undefined}>
          <Badge count={tong + binhLuanTuAn} overflowCount={99} size="small" offset={[-4, 4]}>
            <NutIcon icon={<BellOutlined />} nhan="Thông báo" />
          </Badge>
        </Tooltip>
      </span>
    </Popover>
  );
}

/** Nút icon vuông 40×40 bo 10px (chuông, Đăng xuất trên header). */
export function NutIcon({ icon, nhan, onClick }: { icon: React.ReactNode; nhan: string; onClick?: () => void }) {
  const { token } = theme.useToken();
  return (
    <Button
      aria-label={nhan}
      icon={icon}
      onClick={onClick}
      style={{
        width: 40,
        height: 40,
        borderRadius: 10,
        fontSize: 18,
        color: token.colorTextSecondary,
        borderColor: MAU.vien,
      }}
    />
  );
}

/** Thẻ "Thông báo" trên trang Thống kê: dòng bình luận bị tự ẩn + tối đa 3 phản hồi Mới; dữ liệu do trang truyền xuống (nút Làm mới tải lại). */
export function KhoiThongBao({ phanHoiMoi }: { phanHoiMoi: PhanHoiMoi }) {
  const { ds, tong, binhLuanTuAn, dangTai, loi, taiLai } = phanHoiMoi;
  const tongThongBao = tong + binhLuanTuAn;
  return (
    <Flex vertical style={{ height: "100%" }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
        <Flex align="center" gap={8}>
          <Typography.Text strong style={{ fontSize: 16 }}>
            Thông báo
          </Typography.Text>
          {(!loi || tongThongBao > 0) && <Badge count={tongThongBao} overflowCount={99} showZero color={MAU.chinh} />}
        </Flex>
        <Link href={URL_PHAN_HOI_MOI}>Xem tất cả</Link>
      </Flex>
      <div style={{ marginInline: -10 }}>
        <DongBinhLuanTuAn so={binhLuanTuAn} />
      </div>
      {loi ? (
        <Flex align="center" gap={8} style={{ padding: "8px 0" }}>
          <Typography.Text type="secondary">Không tải được thông báo</Typography.Text>
          <Button size="small" onClick={taiLai}>
            Thử lại
          </Button>
        </Flex>
      ) : dangTai && ds.length === 0 ? (
        <Skeleton active title={false} paragraph={{ rows: 3 }} />
      ) : ds.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có phản hồi mới" style={{ margin: "8px 0" }} />
      ) : (
        <Flex vertical style={{ marginInline: -10 }}>
          {ds.slice(0, 3).map((ph) => (
            <DongThongBao key={ph.id} phanHoi={ph} />
          ))}
        </Flex>
      )}
    </Flex>
  );
}
