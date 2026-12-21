"use client";

// Trang /admin/tu-cam (GĐ2-LOC-FE): xem, thêm, xóa từ cấm dùng để tự ẩn bình luận.
// Gọi API /api/admin/banned-words qua goiApi (chỉ Admin). Thêm/xóa từ không đổi bình luận đã có.

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Form, Input, message, Popconfirm, Table, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";

/** Khớp API /api/admin/banned-words (backend/moduleC/tu-cam, Swagger Module C). */
type TuCam = {
  id: number;
  word: string;
  /** null = từ mẫu có sẵn, không do Admin nào thêm. */
  created_by_name: string | null;
  created_at: string;
};

const CHU_THICH =
  "Bình luận mới chứa từ trong danh sách sẽ tự ẩn. So theo nguyên từ, không phân biệt hoa thường và dấu. " +
  "Thêm/xóa từ không ảnh hưởng bình luận đã có.";

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
}

export default function TrangTuCam() {
  const [thongBao, contextHolder] = message.useMessage();
  const [form] = Form.useForm<{ word: string }>();
  const [danhSach, setDanhSach] = useState<TuCam[]>([]);
  const [dangTai, setDangTai] = useState(true);
  /** Câu lỗi khi tải danh sách thất bại (hiện Alert + Thử lại). */
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const [dangThem, setDangThem] = useState(false);

  /** Gọi API danh sách; chỉ setState SAU khi có kết quả (dùng được cả trong effect). */
  const napDanhSach = useCallback(
    () =>
      goiApi<TuCam[]>("GET", "/api/admin/banned-words")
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

  /** Nút "Thêm từ cấm" hoặc Enter. Lỗi 400 / 409 hiện dưới ô nhập, giữ chữ đang gõ để sửa. */
  async function them({ word }: { word?: string }) {
    setDangThem(true);
    try {
      const moi = await goiApi<TuCam>("POST", "/api/admin/banned-words", { word: word ?? "" });
      form.resetFields();
      thongBao.success(`Đã thêm từ cấm "${moi.word}"`);
      taiDanhSach();
    } catch (loi) {
      if (loi instanceof LoiApi && loi.maHttp === 409) {
        form.setFields([{ name: "word", errors: ["Từ này đã có trong danh sách"] }]);
      } else if (loi instanceof LoiApi && loi.maHttp === 400) {
        form.setFields([{ name: "word", errors: [loi.message] }]);
      } else {
        thongBao.error(cauLoi(loi));
      }
    } finally {
      setDangThem(false);
    }
  }

  async function xoa(tuCam: TuCam) {
    try {
      await goiApi<null>("DELETE", `/api/admin/banned-words/${tuCam.id}`);
      thongBao.success(`Đã xóa từ cấm "${tuCam.word}"`);
    } catch (loi) {
      thongBao.error(cauLoi(loi));
    }
    taiDanhSach(); // xóa xong hoặc Admin khác vừa xóa → tải lại cho đúng database
  }

  const cot: TableColumnsType<TuCam> = [
    { title: "Từ cấm", dataIndex: "word", render: (tu: string) => <Typography.Text strong>{tu}</Typography.Text> },
    { title: "Người thêm", dataIndex: "created_by_name", width: 220, render: (ten: string | null) => ten ?? "—" },
    { title: "Ngày thêm", dataIndex: "created_at", width: 180, render: (luc: string) => hienNgayGio(luc) },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 120,
      render: (_, tuCam) => (
        <Popconfirm
          title={`Xóa từ cấm "${tuCam.word}"?`}
          description="Bình luận đã bị ẩn vì từ này vẫn giữ nguyên."
          okText="Xóa"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={() => xoa(tuCam)}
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
        tieuDe="Từ cấm"
        soLuong={dangTai || loiTai ? undefined : danhSach.length}
        moTa={CHU_THICH}
        hanhDong={
          <Button icon={<ReloadOutlined />} onClick={taiDanhSach} disabled={dangTai}>
            Tải lại
          </Button>
        }
      />
      <Card variant="borderless" style={{ marginBottom: 20 }} styles={{ body: { padding: "16px 20px" } }}>
        <Form form={form} layout="inline" onFinish={them}>
          <Form.Item name="word" style={{ width: 360 }}>
            <Input placeholder="Nhập từ hoặc cụm từ, vd. lừa đảo" aria-label="Từ cấm mới" maxLength={60} allowClear />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={dangThem}>
              Thêm từ cấm
            </Button>
          </Form.Item>
        </Form>
      </Card>
      {loiTai && !dangTai && (
        <Alert
          type="error"
          showIcon
          title="Không tải được danh sách từ cấm"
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
        <Table<TuCam>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={danhSach}
          columns={cot}
          locale={{ emptyText: "Chưa có từ cấm nào" }}
          scroll={{ x: 720 }}
          pagination={{ defaultPageSize: 20, hideOnSinglePage: true, showTotal: (tong) => `${tong} từ cấm` }}
        />
      </Card>
    </>
  );
}
