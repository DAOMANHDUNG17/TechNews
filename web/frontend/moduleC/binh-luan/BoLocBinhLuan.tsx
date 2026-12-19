"use client";

// Thanh lọc của trang Bình luận (GĐ2-BL-FE). Không tự gọi API: chỉ báo bộ lọc mới cho trang (onDoi),
// trang ghi lên URL rồi tải lại bảng.

import { useState } from "react";
import { Button, Flex, Input, Select, Tag } from "antd";
import { ClearOutlined } from "@ant-design/icons";
import type { TrangThaiBinhLuan } from "@/frontend/moduleC/binh-luan/kieu";
import { NHAN_TRANG_THAI_BINH_LUAN } from "@/frontend/moduleC/binh-luan/nhan";

/** "all" = Tất cả: ghi lên URL nhưng không gửi cho API. */
export const TAT_CA = "all";

/** Bộ lọc đang chọn — trùng tên tham số URL. q, article_id: null = không lọc. */
export type GiaTriBoLocBinhLuan = {
  /** TrangThaiBinhLuan hoặc TAT_CA (URL sửa tay sai thì giữ nguyên để API báo lỗi). */
  status: string;
  q: string | null;
  article_id: string | null;
};

/** Mở trang không có tham số → Chờ duyệt (việc Admin cần làm trước). */
export const BO_LOC_MAC_DINH: GiaTriBoLocBinhLuan = { status: "pending", q: null, article_id: null };

const LUA_CHON_TRANG_THAI = [
  { value: TAT_CA, label: "Tất cả trạng thái" },
  ...(Object.keys(NHAN_TRANG_THAI_BINH_LUAN) as TrangThaiBinhLuan[]).map((trangThai) => ({
    value: trangThai as string,
    label: NHAN_TRANG_THAI_BINH_LUAN[trangThai].nhan,
  })),
];

type Props = {
  giaTri: GiaTriBoLocBinhLuan;
  /** Tên bài đang lọc (chỉ dùng khi có article_id). */
  tenBai: string;
  onDoi: (giaTriMoi: GiaTriBoLocBinhLuan) => void;
};

export default function BoLocBinhLuan({ giaTri, tenBai, onDoi }: Props) {
  // Ô tìm giữ chữ đang gõ; chỉ báo lên trang khi Enter / bấm kính lúp (không gọi API mỗi phím).
  const [tuKhoa, setTuKhoa] = useState(giaTri.q ?? "");
  // URL đổi từ bên ngoài (Xóa bộ lọc, Back) → cập nhật lại ô tìm (cách React khuyên, không dùng effect)
  const [qTruoc, setQTruoc] = useState(giaTri.q);
  if (giaTri.q !== qTruoc) {
    setQTruoc(giaTri.q);
    setTuKhoa(giaTri.q ?? "");
  }

  return (
    <Flex wrap gap={8} align="center" style={{ padding: "16px 20px" }}>
      <Input.Search
        placeholder="Tìm trong nội dung"
        allowClear
        maxLength={100}
        value={tuKhoa}
        onChange={(e) => setTuKhoa(e.target.value)}
        // Enter, bấm kính lúp, hoặc bấm nút xóa (×) → tìm lại
        onSearch={(chu) => onDoi({ ...giaTri, q: chu.trim() || null })}
        style={{ width: 300 }}
      />
      <Select<string>
        aria-label="Trạng thái"
        options={LUA_CHON_TRANG_THAI}
        value={giaTri.status}
        onChange={(status) => onDoi({ ...giaTri, status })}
        style={{ width: 180 }}
      />
      <Button
        icon={<ClearOutlined />}
        onClick={() => {
          setTuKhoa(""); // chữ đang gõ dở (chưa tìm) không nằm trên URL nên phải xóa ở đây
          onDoi(BO_LOC_MAC_DINH);
        }}
      >
        Xóa bộ lọc
      </Button>
      {giaTri.article_id && (
        <Tag closable onClose={() => onDoi({ ...giaTri, article_id: null })} style={{ maxWidth: 420 }}>
          <span
            title={tenBai}
            style={{
              display: "inline-block",
              maxWidth: 380,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              verticalAlign: "bottom",
            }}
          >
            Bài: {tenBai}
          </span>
        </Tag>
      )}
    </Flex>
  );
}
