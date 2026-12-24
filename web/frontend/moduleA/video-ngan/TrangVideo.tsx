"use client";

// Trang /admin/video (VIDEO-FE): Admin dán link YouTube Shorts, sửa tiêu đề, ẩn/hiện, xóa video ngắn.
// Gọi API /api/admin/videos qua goiApi (chỉ Admin, backend/moduleA/video-ngan). Máy chủ chỉ giữ mã video.
// Bấm số ở cột Bình luận → Drawer bình luận của video đó (BinhLuanVideo.tsx, VIDEO-FE2).

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Form, Image, Input, message, Popconfirm, Switch, Table, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import type { AdminShortVideo } from "@/shared/kieu-du-lieu";
import BinhLuanVideo from "@/frontend/moduleA/video-ngan/BinhLuanVideo";

const CHU_THICH =
  "Dán link video YouTube, App sẽ phát bằng trình phát của YouTube và tự ghi tên kênh. " +
  "Không tải video của người khác về đăng lại.";

/** Khớp giới hạn của API (short_videos.title 1–200 ký tự). */
const TIEU_DE_TOI_DA = 200;

type DuLieuForm = { url?: string; title?: string };

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

/** Ảnh bìa YouTube tạo sẵn cho mọi video (không cần key). */
function anhBia(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

function linkVideo(youtubeId: string): string {
  return `https://www.youtube.com/shorts/${youtubeId}`;
}

export default function TrangVideo() {
  const [thongBao, contextHolder] = message.useMessage();
  const [form] = Form.useForm<DuLieuForm>();
  const [danhSach, setDanhSach] = useState<AdminShortVideo[]>([]);
  const [dangTai, setDangTai] = useState(true);
  /** Câu lỗi khi tải danh sách thất bại (hiện Alert + Thử lại). */
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const [dangThem, setDangThem] = useState(false);
  /** id các video đang đổi Hiển thị (Switch quay loading, khóa bấm tiếp). */
  const [dangDoiHien, setDangDoiHien] = useState<number[]>([]);
  /** Video đang mở Drawer bình luận; null = đóng. */
  const [videoBinhLuan, setVideoBinhLuan] = useState<AdminShortVideo | null>(null);

  /** Gọi API danh sách; chỉ setState SAU khi có kết quả (dùng được cả trong effect). */
  const napDanhSach = useCallback(
    () =>
      goiApi<AdminShortVideo[]>("GET", "/api/admin/videos")
        .then((ds) => {
          setDanhSach(ds); // API đã sắp mới nhất trước
          setLoiTai(null);
        })
        .catch((loi) => setLoiTai(cauLoi(loi)))
        .finally(() => setDangTai(false)),
    [],
  );

  function taiDanhSach() {
    setDangTai(true);
    void napDanhSach();
  }

  useEffect(() => {
    void napDanhSach();
  }, [napDanhSach]);

  // Thời gian thực: có người tim / bình luận video → tải lại ngầm để số Tim, Bình luận đúng (không hiện vòng xoay)
  useTinHieu(["tim", "binh_luan"], () => void napDanhSach(), (duLieu) => duLieu.loai === "video");

  /** Thay 1 dòng bằng bản API vừa trả (sau PATCH), không phải tải lại cả bảng. */
  function capNhatDong(moi: AdminShortVideo) {
    setDanhSach((ds) => ds.map((v) => (v.id === moi.id ? moi : v)));
  }

  /** Nút "Thêm video" hoặc Enter. Lỗi 400 / 409 hiện dưới ô link, giữ chữ đang gõ; 502 / lỗi khác → thông báo. */
  async function them({ url, title }: DuLieuForm) {
    setDangThem(true);
    try {
      const tieuDe = title?.trim();
      const moi = await goiApi<AdminShortVideo>("POST", "/api/admin/videos", {
        url: url?.trim() ?? "",
        ...(tieuDe ? { title: tieuDe } : {}),
      });
      form.resetFields();
      thongBao.success(`Đã thêm video "${moi.title}"`);
      taiDanhSach();
    } catch (loi) {
      if (loi instanceof LoiApi && (loi.maHttp === 400 || loi.maHttp === 409)) {
        form.setFields([{ name: "url", errors: [loi.message] }]);
      } else {
        thongBao.error(cauLoi(loi));
      }
    } finally {
      setDangThem(false);
    }
  }

  /** Sửa tiêu đề tại chỗ. Rỗng hoặc không đổi → không gọi API. */
  async function suaTieuDe(video: AdminShortVideo, chuoi: string) {
    const tieuDe = chuoi.normalize("NFC").trim();
    if (!tieuDe || tieuDe === video.title) return;
    try {
      capNhatDong(await goiApi<AdminShortVideo>("PATCH", `/api/admin/videos/${video.id}`, { title: tieuDe }));
      thongBao.success("Đã lưu tiêu đề");
    } catch (loi) {
      thongBao.error(cauLoi(loi));
      if (loi instanceof LoiApi && loi.maHttp === 404) taiDanhSach();
    }
  }

  async function doiHienThi(video: AdminShortVideo, hien: boolean) {
    setDangDoiHien((ds) => [...ds, video.id]);
    try {
      capNhatDong(await goiApi<AdminShortVideo>("PATCH", `/api/admin/videos/${video.id}`, { is_visible: hien }));
      thongBao.success(hien ? "Video đã hiện trên App" : "Đã ẩn video khỏi App");
    } catch (loi) {
      thongBao.error(cauLoi(loi));
      if (loi instanceof LoiApi && loi.maHttp === 404) taiDanhSach();
    } finally {
      setDangDoiHien((ds) => ds.filter((id) => id !== video.id));
    }
  }

  async function xoa(video: AdminShortVideo) {
    try {
      await goiApi<null>("DELETE", `/api/admin/videos/${video.id}`);
      thongBao.success(`Đã xóa video "${video.title}"`);
    } catch (loi) {
      thongBao.error(cauLoi(loi));
    }
    taiDanhSach(); // xóa xong hoặc Admin khác vừa xóa → tải lại cho đúng database
  }

  const cot: TableColumnsType<AdminShortVideo> = [
    {
      title: "Ảnh",
      dataIndex: "youtube_id",
      width: 120,
      render: (youtubeId: string, video) => (
        <a href={linkVideo(youtubeId)} target="_blank" rel="noopener noreferrer" title="Mở video trên YouTube">
          <Image
            src={anhBia(youtubeId)}
            alt={video.title}
            height={72}
            width={96}
            preview={false}
            style={{ objectFit: "cover", borderRadius: 6 }}
          />
        </a>
      ),
    },
    {
      title: "Tiêu đề",
      dataIndex: "title",
      render: (tieuDe: string, video) => (
        <Typography.Text
          editable={{
            onChange: (moi) => void suaTieuDe(video, moi),
            maxLength: TIEU_DE_TOI_DA,
            tooltip: "Sửa tiêu đề",
          }}
          style={{ margin: 0 }}
        >
          {tieuDe}
        </Typography.Text>
      ),
    },
    { title: "Kênh", dataIndex: "channel_name", width: 180 },
    { title: "Tim", dataIndex: "like_count", width: 80, align: "right" },
    {
      title: "Bình luận",
      dataIndex: "comment_count",
      width: 100,
      align: "right",
      // Số = bình luận đang hiện; vẫn bấm được khi là 0 vì có thể có bình luận đang bị ẩn
      render: (so: number, video) => (
        <Button
          type="link"
          size="small"
          style={{ padding: 0 }}
          aria-label={`Xem bình luận của video ${video.title}`}
          onClick={() => setVideoBinhLuan(video)}
        >
          {so}
        </Button>
      ),
    },
    {
      title: "Hiển thị",
      dataIndex: "is_visible",
      width: 110,
      render: (hien: boolean, video) => (
        <Switch
          checked={hien}
          loading={dangDoiHien.includes(video.id)}
          checkedChildren="Hiện"
          unCheckedChildren="Ẩn"
          aria-label={`Hiển thị video ${video.title}`}
          onChange={(moi) => void doiHienThi(video, moi)}
        />
      ),
    },
    { title: "Ngày thêm", dataIndex: "created_at", width: 170, render: (luc: string) => hienNgayGio(luc) },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 100,
      render: (_, video) => (
        <Popconfirm
          title="Xóa video này?"
          description="Tim và bình luận của video cũng bị xóa."
          okText="Xóa"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={() => xoa(video)}
        >
          <Button type="text" size="small" danger icon={<DeleteOutlined />}>
            Xóa
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Video ngắn"
        soLuong={dangTai || loiTai ? undefined : danhSach.length}
        hanhDong={
          <Button icon={<ReloadOutlined />} onClick={taiDanhSach} disabled={dangTai}>
            Tải lại
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: "16px 20px" } }}>
        <Form form={form} layout="inline" onFinish={them} style={{ rowGap: 8 }}>
          <Form.Item
            name="url"
            style={{ width: 380 }}
            rules={[{ required: true, whitespace: true, message: "Vui lòng dán link YouTube Shorts" }]}
          >
            <Input placeholder="Link YouTube Shorts" aria-label="Link YouTube Shorts" allowClear />
          </Form.Item>
          <Form.Item name="title" style={{ width: 340 }}>
            <Input
              placeholder="Tiêu đề (để trống = lấy từ YouTube)"
              aria-label="Tiêu đề"
              maxLength={TIEU_DE_TOI_DA}
              allowClear
            />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={dangThem}>
              Thêm video
            </Button>
          </Form.Item>
        </Form>
        <Typography.Paragraph type="secondary" style={{ margin: "12px 0 0", fontSize: 13 }}>
          {CHU_THICH}
        </Typography.Paragraph>
      </Card>
      {loiTai && !dangTai && (
        <Alert
          type="error"
          showIcon
          title="Không tải được danh sách video"
          description={loiTai}
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" danger onClick={taiDanhSach}>
              Thử lại
            </Button>
          }
        />
      )}
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<AdminShortVideo>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={danhSach}
          columns={cot}
          locale={{ emptyText: "Chưa có video nào" }}
          scroll={{ x: 1000 }}
          pagination={{ defaultPageSize: 20, hideOnSinglePage: true, showTotal: (tong) => `${tong} video` }}
        />
      </Card>
      <BinhLuanVideo
        video={videoBinhLuan}
        onDong={() => {
          setVideoBinhLuan(null);
          taiDanhSach(); // Admin vừa Ẩn / Hiện lại → cột Bình luận đếm lại cho đúng
        }}
      />
    </>
  );
}
