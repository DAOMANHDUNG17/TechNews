"use client";

// Xem trước bài (B05, W16): Drawer bố cục giống màn chi tiết bài trên App Android.
// Dữ liệu là chữ đang gõ trong form (chưa cần lưu). Hiện bằng chữ thường — React tự thoát ký tự,
// KHÔNG dùng dangerouslySetInnerHTML (gõ <b>x</b> sẽ hiện nguyên chữ).

import type { ReactNode } from "react";
import { Drawer, Flex, Image, Tag, Typography } from "antd";
import type { Category } from "@/shared/kieu-du-lieu";
import type { DuLieuFormBai } from "@/frontend/moduleB/soan-bai/FormBaiViet";

const CHUA_NHAP = <Typography.Text type="secondary">(chưa nhập)</Typography.Text>;

/** Chữ đã cắt khoảng trắng; rỗng → null. */
function chu(giaTri: string | undefined): string | null {
  const ketQua = (giaTri ?? "").trim();
  return ketQua === "" ? null : ketQua;
}

type Props = {
  /** null = đóng Drawer. */
  baiXem: DuLieuFormBai | null;
  danhMuc: Category[];
  onDong: () => void;
};

export default function XemTruocBai({ baiXem, danhMuc, onDong }: Props) {
  const anh = chu(baiXem?.image_url);
  const tenDanhMuc = danhMuc.find((d) => d.id === baiXem?.category_id)?.name ?? null;
  const tieuDe = chu(baiXem?.title);
  const moTa = chu(baiXem?.summary);
  const noiDung = chu(baiXem?.content);
  const ghiChu = chu(baiXem?.student_note);
  const tenNguon = chu(baiXem?.source_name);
  const linkNguon = chu(baiXem?.source_url);
  // Chỉ tạo link khi đúng https:// (không để link kiểu javascript: chạy được)
  const linkHopLe = linkNguon?.startsWith("https://") ? linkNguon : null;

  let nguon: ReactNode = CHUA_NHAP;
  if (linkHopLe) {
    nguon = (
      <Typography.Link href={linkHopLe} target="_blank" rel="noopener noreferrer">
        {tenNguon ?? linkHopLe}
      </Typography.Link>
    );
  } else if (tenNguon) {
    nguon = tenNguon;
  }

  return (
    <Drawer title="Xem trước" size={480} open={baiXem !== null} onClose={onDong} destroyOnHidden>
      <Flex vertical gap={12}>
        {anh && <Image src={anh} alt="Ảnh bài viết" style={{ width: "100%", borderRadius: 8 }} />}
        <div>{tenDanhMuc ? <Tag color="blue">{tenDanhMuc}</Tag> : CHUA_NHAP}</div>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {tieuDe ?? CHUA_NHAP}
        </Typography.Title>
        <Typography.Paragraph strong style={{ margin: 0, whiteSpace: "pre-wrap" }}>
          {moTa ?? CHUA_NHAP}
        </Typography.Paragraph>
        <Typography.Paragraph style={{ margin: 0, whiteSpace: "pre-wrap" }}>{noiDung ?? CHUA_NHAP}</Typography.Paragraph>
        {ghiChu && (
          <div style={{ background: "#e6f4ff", border: "1px solid #91caff", borderRadius: 8, padding: 12 }}>
            <Typography.Text strong>Dành cho sinh viên CNTT</Typography.Text>
            <Typography.Paragraph style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{ghiChu}</Typography.Paragraph>
          </div>
        )}
        <Typography.Text>Nguồn: {nguon}</Typography.Text>
      </Flex>
    </Drawer>
  );
}
