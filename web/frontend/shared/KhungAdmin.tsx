"use client";

// Khung chung của mọi trang /admin/*: menu trái + header (tên Admin, Đăng xuất) + nội dung.
// Muốn thêm mục menu → báo Dũng (mỗi người chỉ sửa page.tsx của mình, không sửa khung).
// Giao diện (W-UI2, kiểu S-Link): header trắng ngang hết màn ở trên cùng (logo · chuông · Admin · Đăng xuất),
// menu trái chia nhóm, nút tròn ở mép để thu gọn; nội dung nằm trên nền xám, breadcrumb ở đầu vùng nội dung.
// Mỗi trang tự chia khối bằng Card (không còn khối trắng bọc cả trang).

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Breadcrumb, Button, Flex, Layout, Menu, Tooltip, Typography, theme } from "antd";
import type { MenuProps } from "antd";
import {
  AppstoreOutlined,
  BarChartOutlined,
  CommentOutlined,
  FileTextOutlined,
  GoldOutlined,
  LeftOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlayCircleOutlined,
  RightOutlined,
  StopOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useNguoiDungAdmin } from "@/frontend/shared/BaoVeAdmin";
import { goiApi, xoaToken } from "@/frontend/shared/goi-api";
import { LogoTechNews } from "@/frontend/shared/TieuDeTrang";
import { BONG_THE, MAU } from "@/frontend/shared/giao-dien";
import { ChuongThongBao, NutIcon } from "@/frontend/shared/ThongBaoPhanHoi";

const CAO_HEADER = 68;

const { Sider, Header, Content } = Layout;

/** Mục menu: key = URL của trang; nhom = nhãn nhóm (chữ hoa nhỏ) trên menu. */
const CAC_MUC_MENU = [
  { url: "/admin", nhan: "Thống kê", icon: <BarChartOutlined />, nhom: "Tổng quan" },
  { url: "/admin/danh-muc", nhan: "Danh mục", icon: <AppstoreOutlined />, nhom: "Nội dung" },
  { url: "/admin/bai-viet", nhan: "Bài viết", icon: <FileTextOutlined />, nhom: "Nội dung" },
  { url: "/admin/video", nhan: "Video ngắn", icon: <PlayCircleOutlined />, nhom: "Nội dung" },
  { url: "/admin/phan-hoi", nhan: "Phản hồi", icon: <MessageOutlined />, nhom: "Người dùng" },
  { url: "/admin/binh-luan", nhan: "Bình luận", icon: <CommentOutlined />, nhom: "Người dùng" },
  { url: "/admin/tu-cam", nhan: "Từ cấm", icon: <StopOutlined />, nhom: "Người dùng" },
  { url: "/admin/tai-khoan", nhan: "Tài khoản", icon: <TeamOutlined />, nhom: "Người dùng" },
  { url: "/admin/gia-vang", nhan: "Giá vàng", icon: <GoldOutlined />, nhom: "Tiện ích" },
];

/** Mục menu theo nhóm; menu thu gọn thì bỏ nhóm (ẩn nhãn nhóm, chỉ còn icon). */
function taoMucMenu(thuGon: boolean): MenuProps["items"] {
  const mucDon = (m: (typeof CAC_MUC_MENU)[number]) => ({
    key: m.url,
    icon: m.icon,
    label: <Link href={m.url}>{m.nhan}</Link>,
  });
  if (thuGon) return CAC_MUC_MENU.map(mucDon);
  const cacNhom = [...new Set(CAC_MUC_MENU.map((m) => m.nhom))];
  return cacNhom.map((nhom) => ({
    type: "group" as const,
    key: nhom,
    label: (
      <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" }}>{nhom}</span>
    ),
    children: CAC_MUC_MENU.filter((m) => m.nhom === nhom).map(mucDon),
  }));
}

/** Mục đang mở: trùng URL, hoặc là trang con (vd. /admin/bai-viet/5 → Bài viết). "/admin" chỉ khớp đúng chính nó. */
function timMucDangMo(duongDan: string): string {
  const muc = CAC_MUC_MENU.find(
    (m) => duongDan === m.url || (m.url !== "/admin" && duongDan.startsWith(`${m.url}/`)),
  );
  return muc?.url ?? "/admin";
}

/** Tên trang con trong breadcrumb (sau tên mục menu). */
function tenTrangCon(duongDan: string, urlMuc: string): string | null {
  if (duongDan === urlMuc) return null;
  if (urlMuc === "/admin/bai-viet") return duongDan === "/admin/bai-viet/moi" ? "Viết bài mới" : "Sửa bài";
  return "Chi tiết";
}

export default function KhungAdmin({ children }: { children: ReactNode }) {
  const duongDan = usePathname();
  const router = useRouter();
  const { token } = theme.useToken();
  const [thuGon, setThuGon] = useState(false);
  // Tên Admin lấy từ BaoVeAdmin (đã gọi /api/me 1 lần), không tự gọi lại API
  const nguoiDung = useNguoiDungAdmin();
  const tenAdmin = nguoiDung ? nguoiDung.full_name || nguoiDung.email : "Admin";
  const urlMuc = timMucDangMo(duongDan);
  const tenMuc = CAC_MUC_MENU.find((m) => m.url === urlMuc)?.nhan ?? "Thống kê";
  const trangCon = tenTrangCon(duongDan, urlMuc);
  // Breadcrumb: Bảng điều khiển / <mục> [/ <trang con>]; mục có trang con thì là link về trang mục
  const duongBreadcrumb = [
    { title: <Link href="/admin">Bảng điều khiển</Link> },
    { title: trangCon ? <Link href={urlMuc}>{tenMuc}</Link> : tenMuc },
    ...(trangCon ? [{ title: trangCon }] : []),
  ];

  async function dangXuat() {
    // Hủy phiên trên máy chủ (refresh_token không dùng lại được). Lỗi (mất mạng, token đã hết hạn)
    // thì bỏ qua: phía Web vẫn xóa token và về trang Đăng nhập.
    try {
      await goiApi<null>("POST", "/api/auth/logout");
    } catch {
      // bỏ qua
    }
    xoaToken();
    router.replace("/login");
  }

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          height: CAO_HEADER,
          lineHeight: "normal",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          paddingInline: 24,
          borderBottom: `1px solid ${MAU.vien}`,
        }}
      >
        <Link href="/admin" aria-label="Về Bảng điều khiển">
          <LogoTechNews coChu={20} />
        </Link>
        <Flex align="center" gap={12} style={{ flexShrink: 0, minWidth: 0 }}>
          <ChuongThongBao />
          <Flex align="center" gap={10} style={{ minWidth: 0 }}>
            <Avatar size={38} style={{ background: token.colorPrimary, flexShrink: 0 }}>
              {tenAdmin.trim().charAt(0).toUpperCase() || "A"}
            </Avatar>
            <Typography.Text strong ellipsis style={{ maxWidth: 200 }}>
              {tenAdmin}
            </Typography.Text>
          </Flex>
          <Tooltip title="Đăng xuất">
            <span>
              <NutIcon icon={<LogoutOutlined />} nhan="Đăng xuất" onClick={dangXuat} />
            </span>
          </Tooltip>
        </Flex>
      </Header>
      <Layout>
        <Sider
          theme="light"
          collapsible
          collapsed={thuGon}
          trigger={null}
          width={248}
          style={{
            position: "sticky",
            top: CAO_HEADER,
            height: `calc(100vh - ${CAO_HEADER}px)`,
            borderRight: `1px solid ${MAU.vien}`,
            zIndex: 10,
          }}
        >
          <div style={{ height: "100%", overflowY: "auto", overflowX: "hidden", paddingTop: 12 }}>
            <Menu
              theme="light"
              mode="inline"
              selectedKeys={[urlMuc]}
              style={{ borderInlineEnd: "none", padding: "0 12px" }}
              items={taoMucMenu(thuGon)}
            />
          </div>
          {/* Nút tròn nhỏ đè lên mép phải menu, gần đáy: thu gọn / mở menu */}
          <Tooltip title={thuGon ? "Mở rộng menu" : "Thu gọn menu"} placement="right">
            <Button
              shape="circle"
              size="small"
              aria-label={thuGon ? "Mở rộng menu" : "Thu gọn menu"}
              icon={thuGon ? <RightOutlined /> : <LeftOutlined />}
              onClick={() => setThuGon(!thuGon)}
              style={{
                position: "absolute",
                right: -13,
                bottom: 32,
                width: 26,
                minWidth: 26,
                height: 26,
                fontSize: 11,
                color: token.colorTextSecondary,
                borderColor: MAU.vien,
                boxShadow: BONG_THE,
              }}
            />
          </Tooltip>
        </Sider>
        <Content style={{ padding: "20px 28px 28px", minWidth: 0, background: token.colorBgLayout }}>
          <Breadcrumb items={duongBreadcrumb} style={{ fontSize: 13, marginBottom: 12 }} />
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
