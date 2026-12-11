"use client";

// Trang /admin — Bảng điều khiển (A04, A09 — W12): trang đầu tiên Admin thấy sau khi đăng nhập.
// Số liệu từ GET /api/admin/stats (W11). Mỗi thẻ / tên danh mục là link sang trang chi tiết đã lọc sẵn
// (chỉ bằng URL, không import code module khác). Không thêm thư viện biểu đồ.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, Col, Flex, message, Progress, Row, Skeleton, Table, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import {
  AppstoreOutlined,
  CheckCircleOutlined,
  EditOutlined,
  EyeInvisibleOutlined,
  FileTextOutlined,
  MessageOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { useNguoiDungAdmin } from "@/frontend/shared/BaoVeAdmin";
import TieuDeTrang from "@/frontend/shared/TieuDeTrang";
import type { AdminStats } from "@/shared/kieu-du-lieu";
import TheThongKe from "@/frontend/moduleA/thong-ke/TheThongKe";

type DongDanhMuc = AdminStats["articles_by_category"][number];

const LOI_MAC_DINH = "Không tải được số liệu thống kê. Kiểm tra kết nối rồi thử lại.";

/** Lưới thẻ: màn rộng 3 / hàng, vừa 2, hẹp 1. */
const COT_THE = { xs: 24, sm: 12, xl: 8 } as const;

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : LOI_MAC_DINH;
}

/** Phần trăm làm tròn; tổng = 0 → null (không hiện %). */
function tiLe(so: number, tong: number): number | null {
  return tong > 0 ? Math.round((so / tong) * 100) : null;
}

/** Giờ:phút:giây hôm nay — để thấy đổi ngay sau khi bấm Làm mới. */
function gioHienTai(ngay: Date): string {
  return ngay.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

export default function TrangThongKe() {
  const { token } = theme.useToken();
  const admin = useNguoiDungAdmin();
  const [thongBao, contextHolder] = message.useMessage();

  const [thongKe, setThongKe] = useState<AdminStats | null>(null);
  const [capNhatLuc, setCapNhatLuc] = useState<Date | null>(null);
  /** Lỗi khi CHƯA có số liệu nào → hiện Alert thay cho trang. */
  const [loi, setLoi] = useState<string | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const daTaiLanDau = useRef(false);

  /** Đã từng tải được số liệu chưa (đọc trong callback, không cần làm deps). */
  const coSoLieu = useRef(false);

  /** Gọi API. Có số cũ mà lỗi → giữ số cũ + message.error; chưa có số → Alert. */
  const taiSoLieu = useCallback(
    () =>
      goiApi<AdminStats>("GET", "/api/admin/stats")
        .then((duLieu) => {
          coSoLieu.current = true;
          setThongKe(duLieu);
          setCapNhatLuc(new Date());
          setLoi(null);
        })
        .catch((loiApi) => {
          if (coSoLieu.current) thongBao.error(cauLoi(loiApi));
          else setLoi(cauLoi(loiApi));
        })
        .finally(() => setDangTai(false)),
    [thongBao],
  );

  // Tải 1 lần khi mở trang (ref chặn lần gọi lặp của StrictMode khi dev)
  useEffect(() => {
    if (daTaiLanDau.current) return;
    daTaiLanDau.current = true;
    void taiSoLieu();
  }, [taiSoLieu]);

  function lamMoi() {
    setDangTai(true);
    void taiSoLieu();
  }

  const tenAdmin = admin?.full_name?.trim() || admin?.email || "Admin";
  const moTa = `Xin chào, ${tenAdmin}${capNhatLuc ? ` · Số liệu cập nhật lúc ${gioHienTai(capNhatLuc)}` : ""}`;

  const dauTrang = (
    <TieuDeTrang
      tieuDe="Bảng điều khiển"
      moTa={moTa}
      hanhDong={
        <Button icon={<ReloadOutlined />} onClick={lamMoi} loading={dangTai}>
          Làm mới
        </Button>
      }
    />
  );

  // Chưa có số liệu: đang tải → Skeleton đúng bố cục (không nháy số 0); lỗi → Alert + Thử lại
  if (!thongKe) {
    return (
      <>
        {contextHolder}
        {dauTrang}
        {loi && !dangTai ? (
          <Alert
            type="error"
            showIcon
            title="Không tải được số liệu"
            description={loi}
            action={
              <Button size="small" danger onClick={lamMoi}>
                Thử lại
              </Button>
            }
          />
        ) : (
          <KhungDangTai />
        )}
      </>
    );
  }

  const tong = thongKe.total_articles;
  const phanTram = (so: number) => {
    const pt = tiLe(so, tong);
    return pt === null ? undefined : `${pt}% tổng số bài`;
  };
  const conPhanHoi = thongKe.open_feedback > 0;

  const cotDanhMuc: TableColumnsType<DongDanhMuc> = [
    {
      title: "Danh mục",
      dataIndex: "category_name",
      render: (ten: string, dong) => <Link href={`/admin/bai-viet?category_id=${dong.category_id}`}>{ten}</Link>,
    },
    { title: "Số bài", dataIndex: "count", width: 100, align: "right" },
    {
      title: "Tỉ lệ",
      key: "ti-le",
      width: "45%",
      render: (_, dong) => (
        <Progress
          percent={tiLe(dong.count, tong) ?? 0}
          size="small"
          format={(pt) => <span style={{ fontSize: 12 }}>{pt}%</span>}
        />
      ),
    },
  ];

  return (
    <>
      {contextHolder}
      {dauTrang}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Tổng bài viết"
            giaTri={tong}
            icon={<FileTextOutlined />}
            mauNhan={token.colorPrimary}
            nenNhat={token.colorPrimaryBg}
            href="/admin/bai-viet"
            dongPhu="Mọi trạng thái"
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Đã xuất bản"
            giaTri={thongKe.published_articles}
            icon={<CheckCircleOutlined />}
            mauNhan={token.colorSuccess}
            nenNhat={token.colorSuccessBg}
            href="/admin/bai-viet?status=published"
            dongPhu={phanTram(thongKe.published_articles)}
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Bản nháp"
            giaTri={thongKe.draft_articles}
            icon={<EditOutlined />}
            mauNhan={token.colorTextSecondary}
            nenNhat={token.colorFillSecondary}
            href="/admin/bai-viet?status=draft"
            dongPhu={phanTram(thongKe.draft_articles)}
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Đã ẩn"
            giaTri={thongKe.hidden_articles}
            icon={<EyeInvisibleOutlined />}
            mauNhan={token.colorWarning}
            nenNhat={token.colorWarningBg}
            href="/admin/bai-viet?status=hidden"
            dongPhu={phanTram(thongKe.hidden_articles)}
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Danh mục"
            giaTri={thongKe.total_categories}
            icon={<AppstoreOutlined />}
            mauNhan={token.colorInfo}
            nenNhat={token.colorInfoBg}
            href="/admin/danh-muc"
            dongPhu="Gồm cả danh mục đang ẩn"
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Phản hồi chưa xử lý"
            giaTri={thongKe.open_feedback}
            icon={<MessageOutlined />}
            mauNhan={conPhanHoi ? token.colorWarning : token.colorTextSecondary}
            nenNhat={conPhanHoi ? token.colorWarningBg : token.colorFillSecondary}
            href="/admin/phan-hoi?status=new"
            nhanManh={conPhanHoi}
            dongPhu={conPhanHoi ? "Gồm Mới và Đang xử lý · Xem phản hồi mới →" : "Không có phản hồi cần xử lý"}
          />
        </Col>
      </Row>

      <Card title="Số bài theo danh mục">
        <Table<DongDanhMuc>
          rowKey="category_id"
          size="small"
          pagination={false}
          dataSource={thongKe.articles_by_category}
          columns={cotDanhMuc}
          locale={{ emptyText: "Chưa có danh mục" }}
          summary={(dong) => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <Typography.Text strong>Tổng</Typography.Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Typography.Text strong>{dong.reduce((t, d) => t + d.count, 0)}</Typography.Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2} />
            </Table.Summary.Row>
          )}
        />
      </Card>
    </>
  );
}

/** Skeleton cùng bố cục trang (6 thẻ + bảng) — lần tải đầu không nháy số 0. */
function KhungDangTai() {
  return (
    <div aria-busy="true">
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <Col key={i} {...COT_THE}>
            <Card styles={{ body: { padding: 20 } }}>
              <Flex gap={16} align="center">
                <Skeleton.Avatar active size={48} />
                <Skeleton active title={false} paragraph={{ rows: 2, width: ["60%", "40%"] }} style={{ flex: 1 }} />
              </Flex>
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="Số bài theo danh mục">
        <Skeleton active title={false} paragraph={{ rows: 7 }} />
      </Card>
    </div>
  );
}
