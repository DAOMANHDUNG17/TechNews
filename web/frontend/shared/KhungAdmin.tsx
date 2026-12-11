"use client";

// Khung chung của mọi trang /admin/*: menu trái + header (tên Admin, Đăng xuất) + nội dung.
// Muốn thêm mục menu → báo Dũng (mỗi người chỉ sửa page.tsx của mình, không sửa khung).
// Giao diện (W-UI): menu trái trắng, header trắng có breadcrumb, nội dung trang nằm trong khối trắng bo góc.

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Breadcrumb, Button, Flex, Layout, Menu, Typography, theme } from "antd";
import {
  AppstoreOutlined,
  BarChartOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MessageOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { useNguoiDungAdmin } from "@/frontend/shared/BaoVeAdmin";
import { goiApi, xoaToken } from "@/frontend/shared/goi-api";
import { LogoTechNews } from "@/frontend/shared/TieuDeTrang";

const { Sider, Header, Content } = Layout;

/** Mục menu: key = URL của trang. */
const CAC_MUC_MENU = [
  { url: "/admin", nhan: "Thống kê", icon: <BarChartOutlined /> },
  { url: "/admin/danh-muc", nhan: "Danh mục", icon: <AppstoreOutlined /> },
  { url: "/admin/bai-viet", nhan: "Bài viết", icon: <FileTextOutlined /> },
  { url: "/admin/phan-hoi", nhan: "Phản hồi", icon: <MessageOutlined /> },
  { url: "/admin/tai-khoan", nhan: "Tài khoản", icon: <TeamOutlined /> },
];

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
      <Sider
        theme="light"
        collapsible
        collapsed={thuGon}
        onCollapse={setThuGon}
        width={232}
        style={{ borderRight: `1px solid ${token.colorBorderSecondary}` }}
      >
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 16px",
            overflow: "hidden",
          }}
        >
          <LogoTechNews chiIcon={thuGon} />
        </div>
        <Menu
          theme="light"
          mode="inline"
          selectedKeys={[urlMuc]}
          style={{ borderInlineEnd: "none", padding: "0 8px" }}
          items={CAC_MUC_MENU.map((m) => ({
            key: m.url,
            icon: m.icon,
            label: <Link href={m.url}>{m.nhan}</Link>,
          }))}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Breadcrumb items={duongBreadcrumb} />
          <Flex align="center" gap={16} style={{ lineHeight: "normal", flexShrink: 0 }}>
            <Flex align="center" gap={8}>
              <Avatar style={{ background: token.colorPrimary, flexShrink: 0 }}>
                {tenAdmin.trim().charAt(0).toUpperCase() || "A"}
              </Avatar>
              <Typography.Text strong ellipsis style={{ maxWidth: 220 }}>
                {tenAdmin}
              </Typography.Text>
            </Flex>
            <Button icon={<LogoutOutlined />} onClick={dangXuat}>
              Đăng xuất
            </Button>
          </Flex>
        </Header>
        <Content style={{ padding: 24, minWidth: 0, background: token.colorBgLayout }}>
          {/* Mọi trang nằm trong khối trắng bo góc (trang không cần tự bọc) */}
          <div
            style={{
              background: token.colorBgContainer,
              borderRadius: token.borderRadiusLG,
              padding: 24,
              minWidth: 0,
            }}
          >
            {children}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
