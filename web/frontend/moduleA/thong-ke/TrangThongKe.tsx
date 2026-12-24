"use client";

// Trang /admin — Bảng điều khiển (A04, A09 — W12): trang đầu tiên Admin thấy sau khi đăng nhập.
// Số liệu từ GET /api/admin/stats (W11). Mỗi thẻ / tên danh mục là link sang trang chi tiết đã lọc sẵn
// (chỉ bằng URL, không import code module khác). Không thêm thư viện biểu đồ.
// Khung W-UI2 (kiểu S-Link): hàng 1 = thẻ chào + thẻ Thông báo (phản hồi Mới); hàng 2 = 6 thẻ số liệu nhỏ;
// hàng 3 = bảng số bài theo danh mục; hàng 4 = 2 thẻ tương tác (KhoiTuongTac, GĐ2). Dũng chốt: bỏ mọi tỉ lệ %.

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, Col, Flex, message, Row, Skeleton, Table, Typography, theme } from "antd";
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
import { DauMuc } from "@/frontend/shared/TieuDeTrang";
import { KhoiThongBao, usePhanHoiMoi } from "@/frontend/shared/ThongBaoPhanHoi";
import { useTinHieu } from "@/frontend/shared/tin-hieu";
import { MAU } from "@/frontend/shared/giao-dien";
import type { AdminStats } from "@/shared/kieu-du-lieu";
import KhoiTuongTac from "@/frontend/moduleA/thong-ke/KhoiTuongTac";
import TheThongKe from "@/frontend/moduleA/thong-ke/TheThongKe";

type DongDanhMuc = AdminStats["articles_by_category"][number];

const LOI_MAC_DINH = "Không tải được số liệu thống kê. Kiểm tra kết nối rồi thử lại.";

/** Lưới thẻ nhỏ: ≥1200px cả 6 trên 1 hàng, vừa 3, hẹp 2. */
const COT_THE = { xs: 12, md: 8, xl: 4 } as const;

function cauLoi(loi: unknown): string {
  return loi instanceof LoiApi ? loi.message : LOI_MAC_DINH;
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
  const phanHoiMoi = usePhanHoiMoi();
  const taiThongBao = phanHoiMoi.taiLai;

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
    taiThongBao();
  }, [taiSoLieu, taiThongBao]);

  // Thời gian thực: có bình luận, tim, phản hồi mới → tải lại ngầm số liệu + thẻ Tương tác (khối Thông báo tự nghe riêng)
  useTinHieu(["binh_luan", "tim", "phan_hoi"], () => void taiSoLieu());

  /** Làm mới: tải lại cả số liệu và khối Thông báo. */
  function lamMoi() {
    setDangTai(true);
    void taiSoLieu();
    taiThongBao();
  }

  const tenAdmin = admin?.full_name?.trim() || admin?.email || "Admin";

  // Hàng 1: thẻ chào gọn + thẻ Thông báo (cao bằng nhau)
  const hangChao = (
    <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
      <Col xs={24} lg={14}>
        <Card
          variant="borderless"
          style={{
            height: "100%",
            overflow: "hidden",
            background: `linear-gradient(120deg, ${MAU.chinhNhat} 0%, ${MAU.chinhRatNhat} 55%, ${MAU.trang} 100%)`,
          }}
          styles={{ body: { padding: "22px 26px", position: "relative", height: "100%" } }}
        >
          {/* Sọc chéo trang trí ở góc trái */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: "0 auto 0 0",
              width: 150,
              background: `repeating-linear-gradient(135deg, ${MAU.socTrangTri} 0 2px, transparent 2px 11px)`,
              maskImage: "linear-gradient(90deg, black 0%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(90deg, black 0%, transparent 100%)",
              pointerEvents: "none",
            }}
          />
          <Flex vertical gap={4} style={{ position: "relative" }}>
            <Typography.Text style={{ fontSize: 24, fontWeight: 700, color: token.colorPrimary, lineHeight: 1.3 }}>
              Xin chào, {tenAdmin}
            </Typography.Text>
            <Typography.Title level={1} style={{ margin: 0, fontSize: 16, fontWeight: 600, color: token.colorPrimary }}>
              Bảng điều khiển
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {capNhatLuc ? `Số liệu cập nhật lúc ${gioHienTai(capNhatLuc)}` : "Đang tải số liệu…"}
            </Typography.Text>
          </Flex>
        </Card>
      </Col>
      <Col xs={24} lg={10}>
        <Card variant="borderless" style={{ height: "100%" }} styles={{ body: { padding: "16px 20px", height: "100%" } }}>
          <KhoiThongBao phanHoiMoi={phanHoiMoi} />
        </Card>
      </Col>
    </Row>
  );

  const dauSoLieu = (
    <DauMuc
      tieuDe="Số liệu"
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
        {hangChao}
        {dauSoLieu}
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

  const cotDanhMuc: TableColumnsType<DongDanhMuc> = [
    {
      title: "Danh mục",
      dataIndex: "category_name",
      render: (ten: string, dong) => <Link href={`/admin/bai-viet?category_id=${dong.category_id}`}>{ten}</Link>,
    },
    {
      title: "Số bài",
      dataIndex: "count",
      width: 120,
      align: "right",
      render: (so: number) => <Typography.Text strong>{so}</Typography.Text>,
    },
  ];

  return (
    <>
      {contextHolder}
      {hangChao}
      {dauSoLieu}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col {...COT_THE}>
          <TheThongKe nhan="Tổng bài viết" giaTri={thongKe.total_articles} icon={<FileTextOutlined />} href="/admin/bai-viet" />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Đã xuất bản"
            giaTri={thongKe.published_articles}
            icon={<CheckCircleOutlined />}
            href="/admin/bai-viet?status=published"
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe nhan="Bản nháp" giaTri={thongKe.draft_articles} icon={<EditOutlined />} href="/admin/bai-viet?status=draft" />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Đã ẩn"
            giaTri={thongKe.hidden_articles}
            icon={<EyeInvisibleOutlined />}
            href="/admin/bai-viet?status=hidden"
          />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe nhan="Danh mục" giaTri={thongKe.total_categories} icon={<AppstoreOutlined />} href="/admin/danh-muc" />
        </Col>
        <Col {...COT_THE}>
          <TheThongKe
            nhan="Phản hồi chưa xử lý"
            giaTri={thongKe.open_feedback}
            icon={<MessageOutlined />}
            href="/admin/phan-hoi?status=new"
            goiY="Gồm Mới và Đang xử lý"
          />
        </Col>
      </Row>

      <DauMuc tieuDe="Số bài theo danh mục" soLuong={thongKe.articles_by_category.length} />
      <Card variant="borderless" styles={{ body: { padding: 8 } }}>
        <Table<DongDanhMuc>
          rowKey="category_id"
          size="middle"
          pagination={false}
          dataSource={thongKe.articles_by_category}
          columns={cotDanhMuc}
          locale={{ emptyText: "Chưa có danh mục" }}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <Typography.Text strong>Tổng số bài (mỗi bài tính 1 lần)</Typography.Text>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Typography.Text strong>{thongKe.total_articles}</Typography.Text>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          )}
        />
      </Card>
      <KhoiTuongTac capNhatLuc={capNhatLuc} />
    </>
  );
}

/** Skeleton cùng bố cục (6 thẻ nhỏ + bảng) — lần tải đầu không nháy số 0. */
function KhungDangTai() {
  return (
    <div aria-busy="true">
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <Col key={i} {...COT_THE}>
            <Card variant="borderless" styles={{ body: { padding: "14px 16px" } }}>
              <Flex gap={12} align="center">
                <Skeleton.Avatar active shape="square" size={40} />
                <Skeleton active title={false} paragraph={{ rows: 2, width: ["80%", "40%"] }} style={{ flex: 1 }} />
              </Flex>
            </Card>
          </Col>
        ))}
      </Row>
      <DauMuc tieuDe="Số bài theo danh mục" />
      <Card variant="borderless">
        <Skeleton active title={false} paragraph={{ rows: 7 }} />
      </Card>
    </div>
  );
}
