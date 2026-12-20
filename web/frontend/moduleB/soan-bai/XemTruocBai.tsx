"use client";

// Xem trước bài (B05, W16): Drawer bố cục giống màn chi tiết bài trên App Android.
// Dữ liệu là chữ đang gõ trong form (chưa cần lưu). Hiện bằng chữ thường — React tự thoát ký tự,
// KHÔNG dùng dangerouslySetInnerHTML (gõ <b>x</b> sẽ hiện nguyên chữ).

import type { ReactNode } from "react";
import { Divider, Drawer, Flex, Image, Tag, Typography, theme } from "antd";
import { BulbOutlined } from "@ant-design/icons";
import { MAU } from "@/frontend/shared/giao-dien";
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
  const { token } = theme.useToken();
  const anh = chu(baiXem?.image_url);
  // Danh mục chính đứng đầu; như App: danh mục phụ đang ẩn thì không hiện
  const cacDanhMuc = [
    ...danhMuc.filter((d) => d.id === baiXem?.category_id),
    ...danhMuc.filter((d) => d.is_visible !== false && baiXem?.extra_category_ids.includes(d.id)),
  ];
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
    <Drawer title="Xem trước" size={560} open={baiXem !== null} onClose={onDong} destroyOnHidden>
      <Flex vertical gap={16}>
        {anh && (
          <Image
            src={anh}
            alt="Ảnh bài viết"
            width="100%"
            style={{ borderRadius: token.borderRadiusLG, objectFit: "cover", maxHeight: 300 }}
          />
        )}
        <Flex wrap gap={8}>
          {cacDanhMuc.length === 0 && CHUA_NHAP}
          {cacDanhMuc.map((d) => (
            <Tag
              key={d.id}
              variant="filled"
              style={{ margin: 0, background: token.colorPrimaryBg, color: token.colorPrimary, fontWeight: 500 }}
            >
              {d.name}
            </Tag>
          ))}
        </Flex>
        <Typography.Title level={3} style={{ margin: 0, lineHeight: 1.35 }}>
          {tieuDe ?? CHUA_NHAP}
        </Typography.Title>
        <div
          style={{
            background: MAU.chinhNhat,
            borderLeft: `3px solid ${token.colorPrimary}`,
            borderRadius: token.borderRadius,
            padding: "10px 14px",
          }}
        >
          <Typography.Paragraph strong style={{ margin: 0, whiteSpace: "pre-wrap" }}>
            {moTa ?? CHUA_NHAP}
          </Typography.Paragraph>
        </div>
        <Typography.Paragraph style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.8 }}>
          {noiDung ?? CHUA_NHAP}
        </Typography.Paragraph>
        {ghiChu && (
          <div
            style={{
              background: token.colorFillQuaternary,
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: token.borderRadiusLG,
              padding: 14,
            }}
          >
            <Typography.Text strong style={{ color: token.colorPrimary }}>
              <BulbOutlined /> Dành cho sinh viên CNTT
            </Typography.Text>
            <Typography.Paragraph style={{ margin: "6px 0 0", whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
              {ghiChu}
            </Typography.Paragraph>
          </div>
        )}
        <div>
          <Divider style={{ margin: "4px 0 12px" }} />
          <Typography.Text type="secondary">Nguồn: </Typography.Text>
          <Typography.Text>{nguon}</Typography.Text>
        </div>
      </Flex>
    </Drawer>
  );
}
