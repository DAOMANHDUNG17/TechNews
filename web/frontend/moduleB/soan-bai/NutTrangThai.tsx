"use client";

// Nút đổi trạng thái bài trên trang Sửa (B06, W17-FE): Xuất bản / Ẩn bài / Hiện lại / Đưa về nháp.
// Chỉ hiện nút hợp lệ với trạng thái hiện tại (BR02). Ẩn nút chỉ để tiện dùng — API vẫn kiểm tra lại (BR17).
// Gọi POST /api/admin/articles/:id/status (W17-BE). published_at do máy chủ đặt/giữ (BR04).

import { useState, type ReactNode } from "react";
import { Button, Popconfirm, Tooltip, type message } from "antd";
import { CloudUploadOutlined, EyeInvisibleOutlined, EyeOutlined, RollbackOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import type { AdminArticle, TrangThaiBai } from "@/shared/kieu-du-lieu";
import type { DuLieuFormBai } from "@/frontend/moduleB/soan-bai/FormBaiViet";

/** Đối tượng thông báo trả về từ message.useMessage() của trang. */
export type ThongBao = ReturnType<typeof message.useMessage>[0];

/** Tiền tố cố định của lỗi 400 thiếu trường (W17-BE): "Chưa đủ thông tin để xuất bản: Mô tả ngắn, Link nguồn". */
const TIEN_TO_THIEU_TRUONG = "Chưa đủ thông tin để xuất bản:";

/** Nhãn trong câu lỗi của API → tên ô trong form (để tô đỏ đúng ô thiếu). */
export const TEN_O_THEO_NHAN: Record<string, keyof DuLieuFormBai> = {
  "Mô tả ngắn": "summary",
  "Nội dung giới thiệu": "content",
  "Tên nguồn": "source_name",
  "Link nguồn": "source_url",
};

type MoTaNut = {
  trangThaiMoi: TrangThaiBai;
  nhan: string;
  icon: ReactNode;
  cauHoi: string;
  daXong: string;
  /** "primary" = màu chính (mận); "danger" = đỏ cam; không có = nút thường. */
  kieu?: "primary" | "danger";
};

const NUT: Record<string, MoTaNut> = {
  xuatBan: {
    trangThaiMoi: "published",
    nhan: "Xuất bản",
    icon: <CloudUploadOutlined />,
    cauHoi: "Xuất bản bài này? Bài sẽ hiện trên App.",
    daXong: "Đã xuất bản",
    kieu: "primary",
  },
  an: {
    trangThaiMoi: "hidden",
    nhan: "Ẩn bài",
    icon: <EyeInvisibleOutlined />,
    cauHoi: "Ẩn bài này? Bài sẽ biến khỏi App (không bị xóa).",
    daXong: "Đã ẩn bài",
    kieu: "danger",
  },
  hienLai: {
    trangThaiMoi: "published",
    nhan: "Hiện lại",
    icon: <EyeOutlined />,
    cauHoi: "Hiện lại bài này trên App?",
    daXong: "Đã hiện lại bài",
    kieu: "primary",
  },
  veNhap: {
    trangThaiMoi: "draft",
    nhan: "Đưa về nháp",
    icon: <RollbackOutlined />,
    cauHoi: "Đưa bài về nháp để sửa lại?",
    daXong: "Đã đưa bài về nháp",
  },
};

/** BR02: trạng thái hiện tại → các nút được hiện. */
const NUT_THEO_TRANG_THAI: Record<TrangThaiBai, MoTaNut[]> = {
  draft: [NUT.xuatBan],
  published: [NUT.an],
  hidden: [NUT.hienLai, NUT.veNhap],
};

type Props = {
  bai: AdminArticle;
  /** Form còn thay đổi chưa lưu → khóa nút (tránh xuất bản nội dung cũ trong database). */
  daDoi: boolean;
  /** Đổi trạng thái xong (hoặc tải lại sau lỗi 409/404) → trang cập nhật Tag, ngày giờ, nút. */
  onDaDoi: (baiMoi: AdminArticle) => void;
  /** 400 thiếu trường khi xuất bản → nhãn các ô thiếu (theo thứ tự API trả). */
  onThieuTruong: (cacNhan: string[]) => void;
  thongBao: ThongBao;
};

export default function NutTrangThai({ bai, daDoi, onDaDoi, onThieuTruong, thongBao }: Props) {
  /** Nhãn nút đang gọi API (nút đó loading, nút còn lại khóa). */
  const [dangGoi, setDangGoi] = useState<string | null>(null);

  async function doiTrangThai(nut: MoTaNut) {
    setDangGoi(nut.nhan);
    try {
      const baiMoi = await goiApi<AdminArticle>("POST", `/api/admin/articles/${bai.id}/status`, {
        status: nut.trangThaiMoi,
      });
      onDaDoi(baiMoi);
      thongBao.success(nut.daXong);
    } catch (loi) {
      thongBao.error(loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại");
      if (!(loi instanceof LoiApi)) return;
      if (loi.maHttp === 400 && loi.message.startsWith(TIEN_TO_THIEU_TRUONG)) {
        const cacNhan = loi.message
          .slice(TIEN_TO_THIEU_TRUONG.length)
          .split(",")
          .map((nhan) => nhan.trim())
          .filter(Boolean);
        onThieuTruong(cacNhan);
        return;
      }
      if (loi.maHttp === 409 || loi.maHttp === 404) {
        // Người khác vừa đổi / danh mục ẩn / bài không còn: tải lại để Tag và nút khớp database
        try {
          onDaDoi(await goiApi<AdminArticle>("GET", `/api/admin/articles/${bai.id}`));
        } catch {
          // bỏ qua: đã báo lỗi ở trên
        }
      }
    } finally {
      setDangGoi(null);
    }
  }

  return (
    <>
      {NUT_THEO_TRANG_THAI[bai.status].map((nut) => {
        const khoa = daDoi || (dangGoi !== null && dangGoi !== nut.nhan);
        const nutBam = (
          <Button
            type={nut.kieu === "primary" ? "primary" : "default"}
            danger={nut.kieu === "danger"}
            icon={nut.icon}
            loading={dangGoi === nut.nhan}
            disabled={khoa}
          >
            {nut.nhan}
          </Button>
        );
        if (daDoi) {
          // Nút bị khóa không nhận chuột → bọc span để Tooltip vẫn hiện
          return (
            <Tooltip key={nut.nhan} title="Hãy lưu thay đổi trước khi đổi trạng thái">
              <span style={{ display: "inline-block", cursor: "not-allowed" }}>{nutBam}</span>
            </Tooltip>
          );
        }
        return (
          <Popconfirm
            key={nut.nhan}
            title={nut.cauHoi}
            okText="Đồng ý"
            cancelText="Hủy"
            okButtonProps={{ danger: nut.kieu === "danger" }}
            disabled={khoa}
            onConfirm={() => doiTrangThai(nut)}
          >
            {nutBam}
          </Popconfirm>
        );
      })}
    </>
  );
}
