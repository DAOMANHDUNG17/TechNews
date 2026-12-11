"use client";

// Trang /admin/danh-muc (A05, W08): xem, thêm, sửa, ẩn/hiện, xóa danh mục.
// Gọi API W07 qua goiApi; mọi thay đổi cập nhật bảng ngay bằng data API trả về (không cần F5).

import { useCallback, useEffect, useState } from "react";
import { Button, Card, message, Popconfirm, Space, Switch, Table, Tooltip, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import type { Category } from "@/shared/kieu-du-lieu";
import FormDanhMuc, { type MoTaFormDanhMuc } from "@/frontend/moduleA/danh-muc/FormDanhMuc";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";

const LOI_CHUNG = "Có lỗi xảy ra, vui lòng thử lại";
const LOI_CON_BAI = "Danh mục đang có bài viết, hãy ẩn thay vì xóa";

/** Sắp như API: sort_order tăng, rồi tên. */
function sapXep(danhSach: Category[]): Category[] {
  return [...danhSach].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "vi"));
}

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : LOI_CHUNG;
}

export default function TrangDanhMuc() {
  const [thongBao, contextHolder] = message.useMessage();
  const [danhSach, setDanhSach] = useState<Category[]>([]);
  const [dangTai, setDangTai] = useState(true);
  const [moTaForm, setMoTaForm] = useState<MoTaFormDanhMuc>(null);
  /** id các dòng đang gọi PATCH is_visible (Switch hiện loading). */
  const [dangDoiHien, setDangDoiHien] = useState<number[]>([]);

  /** Gọi API danh sách; chỉ setState SAU khi có kết quả (dùng được cả trong effect). */
  const napDanhSach = useCallback(
    () =>
      goiApi<Category[]>("GET", "/api/admin/categories")
        .then(setDanhSach)
        .catch((loi) => {
          thongBao.error(cauLoi(loi));
        })
        .finally(() => setDangTai(false)),
    [thongBao],
  );

  /** Nút "Tải lại" và khi dữ liệu lệch (404/409): hiện loading rồi tải. */
  function taiDanhSach() {
    setDangTai(true);
    void napDanhSach();
  }

  // Tải lần đầu khi mở trang (dangTai khởi tạo = true)
  useEffect(() => {
    void napDanhSach();
  }, [napDanhSach]);

  /** Thay 1 dòng bằng dữ liệu API trả về (hoặc thêm nếu chưa có), rồi sắp lại. */
  function capNhatDong(danhMuc: Category) {
    setDanhSach((cu) => sapXep([...cu.filter((d) => d.id !== danhMuc.id), danhMuc]));
  }

  /** Lỗi 404 (người khác vừa xóa) / 409 (vừa có bài) → tải lại để bảng đúng với database. */
  function taiLaiNeuLechDuLieu(loi: unknown) {
    if (loi instanceof LoiApi && (loi.maHttp === 404 || loi.maHttp === 409)) taiDanhSach();
  }

  async function doiHienThi(danhMuc: Category, hien: boolean) {
    setDangDoiHien((cu) => [...cu, danhMuc.id]);
    try {
      const moi = await goiApi<Category>("PATCH", `/api/admin/categories/${danhMuc.id}`, { is_visible: hien });
      capNhatDong(moi);
      thongBao.success(hien ? "Đã hiện danh mục" : "Đã ẩn danh mục");
    } catch (loi) {
      // Switch vẫn giữ trạng thái cũ vì bảng chỉ đổi khi API thành công
      thongBao.error(cauLoi(loi));
      taiLaiNeuLechDuLieu(loi);
    } finally {
      setDangDoiHien((cu) => cu.filter((id) => id !== danhMuc.id));
    }
  }

  async function xoa(danhMuc: Category) {
    try {
      await goiApi<null>("DELETE", `/api/admin/categories/${danhMuc.id}`);
      setDanhSach((cu) => cu.filter((d) => d.id !== danhMuc.id));
      thongBao.success("Đã xóa danh mục");
    } catch (loi) {
      thongBao.error(cauLoi(loi)); // vd. 409 "Danh mục đang có bài viết, hãy ẩn thay vì xóa"
      taiLaiNeuLechDuLieu(loi);
    }
  }

  const cot: TableColumnsType<Category> = [
    { title: "Mã", dataIndex: "code", width: 150, render: (ma: string) => <Typography.Text code>{ma}</Typography.Text> },
    { title: "Tên", dataIndex: "name", width: 200, render: (ten: string) => <Typography.Text strong>{ten}</Typography.Text> },
    {
      title: "Mô tả",
      dataIndex: "description",
      ellipsis: { showTitle: true },
      render: (moTa: string | null) => moTa || <Typography.Text type="secondary">—</Typography.Text>,
    },
    { title: "Thứ tự", dataIndex: "sort_order", width: 90, align: "right" },
    { title: "Số bài", dataIndex: "article_count", width: 90, align: "right", render: (so?: number) => so ?? 0 },
    {
      title: "Hiển thị",
      dataIndex: "is_visible",
      width: 100,
      render: (hien: boolean, danhMuc) => (
        <Switch
          checked={hien}
          checkedChildren="Hiện"
          unCheckedChildren="Ẩn"
          loading={dangDoiHien.includes(danhMuc.id)}
          onChange={(giaTri) => void doiHienThi(danhMuc, giaTri)}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 170,
      render: (_, danhMuc) => {
        const conBai = (danhMuc.article_count ?? 0) > 0;
        return (
          <Space size={4}>
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => setMoTaForm({ cheDo: "sua", danhMuc })}>
              Sửa
            </Button>
            {conBai ? (
              // BR07: còn bài (kể cả nháp/ẩn) thì không xóa được
              <Tooltip title={LOI_CON_BAI}>
                <Button type="text" size="small" danger icon={<DeleteOutlined />} disabled>
                  Xóa
                </Button>
              </Tooltip>
            ) : (
              <Popconfirm
                title={`Xóa danh mục «${danhMuc.name}»?`}
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
                onConfirm={() => xoa(danhMuc)}
              >
                <Button type="text" size="small" danger icon={<DeleteOutlined />}>
                  Xóa
                </Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Quản lý danh mục"
        soLuong={dangTai ? undefined : danhSach.length}
        moTa="Nhóm bài theo chủ đề; danh mục ẩn không hiện trên app"
        hanhDong={
          <>
            <Button icon={<ReloadOutlined />} onClick={taiDanhSach} disabled={dangTai}>
              Tải lại
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setMoTaForm({ cheDo: "them" })}>
              Thêm danh mục
            </Button>
          </>
        }
      />
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<Category>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={danhSach}
          columns={cot}
          pagination={false}
          scroll={{ x: 960 }}
        />
      </Card>
      <FormDanhMuc
        moTa={moTaForm}
        thongBao={thongBao}
        onDong={() => setMoTaForm(null)}
        onXong={(danhMuc) => {
          capNhatDong(danhMuc);
          setMoTaForm(null);
        }}
      />
    </>
  );
}
