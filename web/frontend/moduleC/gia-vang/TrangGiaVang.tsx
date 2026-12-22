"use client";

// Trang /admin/gia-vang (GĐ2-GV-FE, BR22): xem, thêm, sửa, ẩn/hiện, xóa loại vàng và xem lịch sử giá.
// Gọi API /api/admin/gold-prices qua goiApi (chỉ Admin). Bố cục giống trang Danh mục (frontend/moduleA/danh-muc).
// Mỗi lần đổi giá, database tự ghi 1 dòng lịch sử — trang không tự ghi gì thêm.
// GĐ2-GVTD: loại có mã nguồn được máy chủ tự lấy giá từ vang.today; nút "Cập nhật giá ngay" gọi POST .../sync.

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, message, Popconfirm, Space, Switch, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { DeleteOutlined, EditOutlined, HistoryOutlined, PlusOutlined, ReloadOutlined, SyncOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import FormGiaVang, { type MoTaFormGiaVang } from "@/frontend/moduleC/gia-vang/FormGiaVang";
import LichSuGiaVang from "@/frontend/moduleC/gia-vang/LichSuGiaVang";
import { hienTien, NHAN_DON_VI, type GoldPriceAdmin, type KetQuaDongBo } from "@/frontend/moduleC/gia-vang/kieu";

const LOI_CHUNG = "Có lỗi xảy ra, vui lòng thử lại";
const LOI_KHONG_CON = "Loại vàng không còn tồn tại";
const LOI_NGUON = "Chưa lấy được giá từ nguồn, thử lại sau";

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : LOI_CHUNG;
}

export default function TrangGiaVang() {
  const [thongBao, contextHolder] = message.useMessage();
  const [danhSach, setDanhSach] = useState<GoldPriceAdmin[]>([]);
  const [dangTai, setDangTai] = useState(true);
  /** Câu lỗi khi tải danh sách thất bại (hiện Alert + Thử lại). */
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const [moTaForm, setMoTaForm] = useState<MoTaFormGiaVang>(null);
  const [xemLichSu, setXemLichSu] = useState<GoldPriceAdmin | null>(null);
  /** id các dòng đang gọi PATCH is_visible (Switch hiện loading). */
  const [dangDoiHien, setDangDoiHien] = useState<number[]>([]);
  /** Đang gọi POST /sync (nút "Cập nhật giá ngay" quay). */
  const [dangDongBo, setDangDongBo] = useState(false);

  /** Gọi API danh sách; chỉ setState SAU khi có kết quả (dùng được cả trong effect). */
  const napDanhSach = useCallback(
    () =>
      goiApi<GoldPriceAdmin[]>("GET", "/api/admin/gold-prices")
        .then((ds) => {
          setDanhSach(ds); // giữ nguyên thứ tự API trả (sort_order rồi id)
          setLoiTai(null);
        })
        .catch((loi) => setLoiTai(cauLoi(loi)))
        .finally(() => setDangTai(false)),
    [],
  );

  /** Nút "Tải lại", Thử lại, và sau mỗi lần thêm/sửa/xóa: hiện loading rồi tải. */
  function taiDanhSach() {
    setDangTai(true);
    void napDanhSach();
  }

  // Tải lần đầu khi mở trang (dangTai khởi tạo = true)
  useEffect(() => {
    void napDanhSach();
  }, [napDanhSach]);

  /** Lấy giá mới từ vang.today ngay, xong thì tải lại bảng. */
  async function capNhatNgay() {
    setDangDongBo(true);
    try {
      const kq = await goiApi<KetQuaDongBo>("POST", "/api/admin/gold-prices/sync");
      const cau = `Đã cập nhật ${kq.so_cap_nhat} loại, ${kq.so_khong_doi} loại không đổi`;
      if (kq.ma_khong_thay.length > 0) thongBao.warning(`${cau}. Không tìm thấy mã: ${kq.ma_khong_thay.join(", ")}`);
      else thongBao.success(cau);
      taiDanhSach();
    } catch (loi) {
      thongBao.error(loi instanceof LoiApi && loi.maHttp === 502 ? LOI_NGUON : cauLoi(loi));
    } finally {
      setDangDongBo(false);
    }
  }

  async function doiHienThi(giaVang: GoldPriceAdmin, hien: boolean) {
    setDangDoiHien((cu) => [...cu, giaVang.id]);
    try {
      const moi = await goiApi<GoldPriceAdmin>("PATCH", `/api/admin/gold-prices/${giaVang.id}`, { is_visible: hien });
      setDanhSach((cu) => cu.map((d) => (d.id === moi.id ? moi : d)));
      thongBao.success(hien ? "Đã hiện loại vàng trên App" : "Đã ẩn loại vàng khỏi App");
    } catch (loi) {
      // Switch vẫn giữ trạng thái cũ vì bảng chỉ đổi khi API thành công
      if (loi instanceof LoiApi && loi.maHttp === 404) {
        thongBao.error(LOI_KHONG_CON);
        taiDanhSach();
      } else {
        thongBao.error(cauLoi(loi));
      }
    } finally {
      setDangDoiHien((cu) => cu.filter((id) => id !== giaVang.id));
    }
  }

  async function xoa(giaVang: GoldPriceAdmin) {
    try {
      await goiApi<null>("DELETE", `/api/admin/gold-prices/${giaVang.id}`);
      thongBao.success("Đã xóa loại vàng");
    } catch (loi) {
      thongBao.error(loi instanceof LoiApi && loi.maHttp === 404 ? LOI_KHONG_CON : cauLoi(loi));
    }
    taiDanhSach(); // xóa xong hoặc dữ liệu đã lệch → tải lại cho đúng database
  }

  const cot: TableColumnsType<GoldPriceAdmin> = [
    { title: "Tên", dataIndex: "name", render: (ten: string) => <Typography.Text strong>{ten}</Typography.Text> },
    { title: "Đơn vị", dataIndex: "unit", width: 75, render: (dv: GoldPriceAdmin["unit"]) => NHAN_DON_VI[dv] ?? dv },
    {
      title: "Nguồn",
      dataIndex: "source_code",
      width: 165,
      render: (ma: string | null) => (ma ? <Tag color="green">Tự động · {ma}</Tag> : <Tag>Nhập tay</Tag>),
    },
    { title: "Giá mua", dataIndex: "buy_price", width: 125, align: "right", render: (g: number) => hienTien(g) },
    { title: "Giá bán", dataIndex: "sell_price", width: 125, align: "right", render: (g: number) => hienTien(g) },
    {
      title: "Hiển thị",
      dataIndex: "is_visible",
      width: 90,
      render: (hien: boolean, giaVang) => (
        <Switch
          checked={hien}
          checkedChildren="Hiện"
          unCheckedChildren="Ẩn"
          loading={dangDoiHien.includes(giaVang.id)}
          onChange={(giaTri) => void doiHienThi(giaVang, giaTri)}
        />
      ),
    },
    {
      title: "Cập nhật",
      dataIndex: "updated_at",
      width: 140,
      render: (luc: string, giaVang) => (
        <>
          <div>{hienNgayGio(luc)}</div>
          {giaVang.updated_by_name && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {giaVang.updated_by_name}
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      title: "Thao tác",
      key: "thao-tac",
      width: 240,
      render: (_, giaVang) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => setMoTaForm({ cheDo: "sua", giaVang })}>
            Sửa
          </Button>
          <Button type="text" size="small" icon={<HistoryOutlined />} onClick={() => setXemLichSu(giaVang)}>
            Lịch sử
          </Button>
          <Popconfirm
            title={`Xóa loại vàng "${giaVang.name}"?`}
            description="Lịch sử giá của loại này cũng bị xóa."
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
            onConfirm={() => xoa(giaVang)}
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      {contextHolder}
      <TieuDeTrang
        tieuDe="Giá vàng"
        soLuong={dangTai || loiTai ? undefined : danhSach.length}
        moTa={
          <>
            Giá vàng hiển thị trên tab Tiện ích của App. Mỗi lần đổi giá được tự lưu vào lịch sử.
            <br />
            <small>
              Loại có mã nguồn tự cập nhật từ vang.today (tối đa 15 phút/lần). Giá chỉ mang tính tham khảo.
            </small>
          </>
        }
        hanhDong={
          <>
            <Button icon={<ReloadOutlined />} onClick={taiDanhSach} disabled={dangTai}>
              Tải lại
            </Button>
            <Button icon={<SyncOutlined />} onClick={() => void capNhatNgay()} loading={dangDongBo}>
              Cập nhật giá ngay
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setMoTaForm({ cheDo: "them" })}>
              Thêm loại vàng
            </Button>
          </>
        }
      />
      {loiTai && !dangTai && (
        <Alert
          type="error"
          showIcon
          title="Không tải được danh sách giá vàng"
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
        <Table<GoldPriceAdmin>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={danhSach}
          columns={cot}
          pagination={false}
          scroll={{ x: 1080 }}
        />
      </Card>
      <FormGiaVang
        moTa={moTaForm}
        thongBao={thongBao}
        onDong={() => setMoTaForm(null)}
        onXong={() => {
          setMoTaForm(null);
          taiDanhSach();
        }}
      />
      <LichSuGiaVang giaVang={xemLichSu} onDong={() => setXemLichSu(null)} />
    </>
  );
}
