"use client";

// Drawer "Bình luận: <tiêu đề video>" (VIDEO-FE2) — mở từ cột Bình luận của trang /admin/video.
// GET /api/admin/videos/:id/comments?page&limit (20 dòng/trang, phân trang phía máy chủ), mọi trạng thái.
// Nút Ẩn / Hiện lại: PATCH /api/admin/video-comments/:id/status (backend/moduleA/tuong-tac-video).
// Bình luận có từ cấm do database tự ẩn → Tag cam "Tự ẩn · <từ>". Admin không sửa nội dung bình luận.
// Viết theo khuôn moduleC/binh-luan/TrangBinhLuan.tsx và moduleC/gia-vang/LichSuGiaVang.tsx (không import moduleC).

import { useEffect, useState } from "react";
import { Alert, Button, Drawer, Flex, message, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { EyeInvisibleOutlined, EyeOutlined } from "@ant-design/icons";
import { goiApi, goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import type { AdminShortVideo, AdminShortVideoComment } from "@/shared/kieu-du-lieu";

const SO_DONG = 20;

type TrangThai = AdminShortVideoComment["status"];

/** mau = màu có sẵn của Tag Ant Design (không ghi mã màu). */
const NHAN_TRANG_THAI: Record<TrangThai, { nhan: string; mau: string }> = {
  approved: { nhan: "Đang hiện", mau: "success" },
  hidden: { nhan: "Đã ẩn", mau: "default" },
};

/** Kết quả đã tải cho 1 khóa "<id video>-<trang>-<lần tải>" (khóa khác khóa đang xem = đang tải). */
type KetQua = { khoa: string; danhSach: AdminShortVideoComment[]; tong: number; loi: string | null };

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

type Props = {
  /** null = đóng Drawer. */
  video: AdminShortVideo | null;
  /** Đóng Drawer; trang Video tải lại bảng để cột Bình luận đúng. */
  onDong: () => void;
};

export default function BinhLuanVideo({ video, onDong }: Props) {
  const [thongBao, contextHolder] = message.useMessage();
  const [trang, setTrang] = useState(1);
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  /** Tăng khi Thử lại, khi đổi trạng thái lỗi 404/409, và mỗi lần đóng Drawer → lần mở sau luôn tải mới. */
  const [lanTai, setLanTai] = useState(0);
  /** Bình luận đang gọi PATCH (nút quay loading, khóa các nút khác). */
  const [dangDoi, setDangDoi] = useState<number | null>(null);

  const khoa = video ? `${video.id}-${trang}-${lanTai}` : null;
  const dangTai = khoa !== null && ketQua?.khoa !== khoa;
  // Chỉ dùng kết quả của đúng khóa đang xem → đổi sang video khác không thoáng thấy bình luận của video trước
  const hienTai = ketQua && ketQua.khoa === khoa ? ketQua : null;
  /** Tổng của lần tải trước CÙNG video (đang chuyển trang) → thanh phân trang không biến mất lúc tải. */
  const tongCu = video && ketQua?.khoa.startsWith(`${video.id}-`) ? ketQua.tong : 0;

  useEffect(() => {
    if (!video || !khoa) return;
    let conDung = true;
    // setState chỉ trong .then/.catch (sau khi có kết quả), không gọi đồng bộ trong effect
    goiApiDanhSach<AdminShortVideoComment>(`/api/admin/videos/${video.id}/comments?page=${trang}&limit=${SO_DONG}`)
      .then(({ data, meta }) => {
        if (!conDung) return;
        // Trang đang xem không còn dòng nào (bình luận bị xóa theo tài khoản) → lùi về trang cuối còn dữ liệu
        if (data.length === 0 && meta.total > 0 && trang > 1) {
          setTrang(Math.ceil(meta.total / SO_DONG));
          return;
        }
        setKetQua({ khoa, danhSach: data, tong: meta.total, loi: null });
      })
      .catch((loi) => {
        if (conDung) setKetQua({ khoa, danhSach: [], tong: 0, loi: cauLoi(loi) });
      });
    return () => {
      conDung = false;
    };
  }, [video, trang, khoa]);

  // Thời gian thực: có bình luận mới / Admin khác vừa Ẩn, Hiện lại ở video đang mở → tải lại NGẦM trang đang xem.
  // Giữ nguyên khóa nên bảng không chớp trống như lúc đổi trang; đang tải / đang lỗi thì để luồng thường lo.
  useTinHieu(
    ["binh_luan"],
    () => {
      if (!video || !khoa || !hienTai) return;
      const khoaLuc = khoa;
      goiApiDanhSach<AdminShortVideoComment>(`/api/admin/videos/${video.id}/comments?page=${trang}&limit=${SO_DONG}`)
        .then(({ data, meta }) => {
          if (data.length === 0 && meta.total > 0 && trang > 1) {
            setTrang(Math.ceil(meta.total / SO_DONG));
            return;
          }
          setKetQua((kq) => (kq && kq.khoa === khoaLuc ? { khoa: khoaLuc, danhSach: data, tong: meta.total, loi: null } : kq));
        })
        .catch(() => {}); // lỗi khi tải ngầm → giữ bảng đang có
    },
    (duLieu) => duLieu.loai === "video" && duLieu.ma === video?.id,
  );

  /** Ẩn / Hiện lại. Thành công → thay dòng bằng bản API trả; 404 / 409 → báo câu của API rồi tải lại Drawer. */
  async function doiTrangThai(binhLuan: AdminShortVideoComment, trangThai: TrangThai) {
    setDangDoi(binhLuan.id);
    try {
      const moi = await goiApi<AdminShortVideoComment>("PATCH", `/api/admin/video-comments/${binhLuan.id}/status`, {
        status: trangThai,
      });
      setKetQua((kq) => (kq ? { ...kq, danhSach: kq.danhSach.map((b) => (b.id === moi.id ? moi : b)) } : kq));
      thongBao.success(trangThai === "hidden" ? "Đã ẩn bình luận" : "Đã hiện lại bình luận");
    } catch (loi) {
      thongBao.error(cauLoi(loi));
      if (loi instanceof LoiApi && (loi.maHttp === 404 || loi.maHttp === 409)) setLanTai((n) => n + 1);
    } finally {
      setDangDoi(null);
    }
  }

  const cot: TableColumnsType<AdminShortVideoComment> = [
    {
      title: "Người viết",
      key: "nguoi-viet",
      width: 170,
      ellipsis: true,
      render: (_, binhLuan) => (
        <Flex vertical style={{ minWidth: 0 }}>
          <Typography.Text ellipsis>{binhLuan.user_full_name.trim() || "Người dùng"}</Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
            {binhLuan.user_email}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: "Nội dung",
      dataIndex: "content",
      // Chữ thường: React tự escape, không dùng dangerouslySetInnerHTML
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
      title: "Gửi lúc",
      dataIndex: "created_at",
      width: 120,
      render: (luc: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {hienNgayGio(luc)}
        </Typography.Text>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 150,
      render: (trangThai: TrangThai, binhLuan) => (
        <Flex vertical gap={4} align="flex-start">
          <Tag color={NHAN_TRANG_THAI[trangThai].mau}>{NHAN_TRANG_THAI[trangThai].nhan}</Tag>
          {binhLuan.auto_hidden && (
            <Tag color="orange" style={{ maxWidth: "100%", whiteSpace: "normal", overflowWrap: "anywhere" }}>
              Tự ẩn · {binhLuan.blocked_word}
            </Tag>
          )}
        </Flex>
      ),
    },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 110,
      render: (_, binhLuan) => {
        const an = binhLuan.status === "approved";
        const dangGoi = dangDoi === binhLuan.id;
        return (
          <Button
            size="small"
            danger={an}
            icon={an ? <EyeInvisibleOutlined /> : <EyeOutlined />}
            loading={dangGoi}
            disabled={dangDoi !== null && !dangGoi}
            onClick={() => void doiTrangThai(binhLuan, an ? "hidden" : "approved")}
          >
            {an ? "Ẩn" : "Hiện lại"}
          </Button>
        );
      },
    },
  ];

  return (
    <Drawer
      title={video ? `Bình luận: ${video.title}` : "Bình luận"}
      open={video !== null}
      onClose={onDong}
      size={860}
      afterOpenChange={(mo) => {
        if (!mo) {
          setTrang(1); // lần mở sau bắt đầu lại từ trang 1
          setLanTai((n) => n + 1); // và tải lại dữ liệu mới (App có thể vừa gửi bình luận)
        }
      }}
    >
      {contextHolder}
      {hienTai?.loi ? (
        <Alert
          type="error"
          showIcon
          title="Không tải được bình luận"
          description={hienTai.loi}
          action={
            <Button size="small" danger onClick={() => setLanTai((n) => n + 1)}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <Table<AdminShortVideoComment>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={hienTai?.danhSach ?? []}
          columns={cot}
          tableLayout="fixed"
          locale={{ emptyText: dangTai ? " " : "Video này chưa có bình luận" }}
          scroll={{ x: 760 }}
          pagination={{
            current: trang,
            pageSize: SO_DONG,
            total: hienTai?.tong ?? tongCu,
            showSizeChanger: false,
            hideOnSinglePage: true,
            showTotal: (tong) => `${tong} bình luận`,
            onChange: setTrang,
          }}
        />
      )}
    </Drawer>
  );
}
