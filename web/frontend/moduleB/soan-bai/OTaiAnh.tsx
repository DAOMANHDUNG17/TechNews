"use client";

// Ô ảnh bài viết: chọn hoặc kéo thả 1 ảnh từ máy → tải lên → giá trị ô là link ảnh (image_url).
// Dùng trong Form.Item (nhận value/onChange). Bài cũ có link ảnh ngoài vẫn hiện bình thường.

import { useState } from "react";
import { Button, Flex, Image, Spin, Typography, Upload, theme } from "antd";
import { DeleteOutlined, InboxOutlined, SwapOutlined } from "@ant-design/icons";
import { goiApi } from "@/frontend/shared/goi-api";
import { MAU } from "@/frontend/shared/giao-dien";
import { nenAnh } from "@/frontend/moduleB/soan-bai/nen-anh";

/** Ảnh xám thay thế khi ảnh hỏng. */
const ANH_LOI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="135"><rect width="100%" height="100%" fill="' + MAU.nenTrang + '"/>' +
      '<text x="50%" y="50%" fill="' + MAU.chuXamDam + '" font-family="sans-serif" font-size="14" text-anchor="middle" dominant-baseline="middle">Không tải được ảnh</text></svg>',
  );

type Props = {
  /** Form.Item tự truyền. */
  id?: string;
  value?: string;
  onChange?: (link: string) => void;
  /** Báo cho form biết đang tải để chặn Lưu giữa chừng (bài sẽ bị lưu thiếu ảnh). */
  onDangTai: (dangTai: boolean) => void;
};

export default function OTaiAnh({ id, value, onChange, onDangTai }: Props) {
  const { token } = theme.useToken();
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const linkAnh = (value ?? "").trim();

  async function taiLen(file: File) {
    setLoi(null);
    setDangTai(true);
    onDangTai(true);
    try {
      const duLieu = new FormData();
      duLieu.append("file", await nenAnh(file), "anh");
      const { url } = await goiApi<{ url: string }>("POST", "/api/admin/article-images", duLieu);
      onDangTai(false); // trước onChange: onChange làm form kiểm tra lại ô này
      onChange?.(url);
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không tải được ảnh lên, vui lòng thử lại");
    } finally {
      onDangTai(false);
      setDangTai(false);
    }
  }

  const thuocTinhChon = {
    accept: "image/*",
    showUploadList: false,
    disabled: dangTai || undefined, // undefined → theo trạng thái khóa của Form khi đang lưu
    beforeUpload: (file: File) => {
      void taiLen(file);
      return false; // tự tải bằng goiApi, không để antd gửi
    },
  };

  return (
    <div id={id}>
      <Spin spinning={dangTai} description="Đang tải ảnh lên...">
        {linkAnh ? (
          <>
            <Image
              src={linkAnh}
              width="100%"
              alt="Ảnh bài viết"
              fallback={ANH_LOI}
              style={{ borderRadius: token.borderRadiusLG, objectFit: "cover", maxHeight: 220 }}
            />
            <Flex gap={8} style={{ marginTop: 12 }}>
              <Upload {...thuocTinhChon}>
                <Button icon={<SwapOutlined />}>Đổi ảnh</Button>
              </Upload>
              <Button icon={<DeleteOutlined />} onClick={() => onChange?.("")}>
                Xóa ảnh
              </Button>
            </Flex>
          </>
        ) : (
          <Upload.Dragger {...thuocTinhChon}>
            <InboxOutlined style={{ fontSize: 32, color: token.colorPrimary }} />
            <div style={{ marginTop: 8 }}>Bấm để chọn ảnh hoặc kéo ảnh vào đây</div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              JPG, PNG, WebP, GIF... ảnh lớn được tự thu nhỏ
            </Typography.Text>
          </Upload.Dragger>
        )}
      </Spin>
      {loi && (
        <Typography.Text type="danger" role="alert" style={{ display: "block", marginTop: 8 }}>
          {loi}
        </Typography.Text>
      )}
    </div>
  );
}
