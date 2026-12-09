"use client";

// Khung chung của mọi trang /admin/*: menu trái + header (tên Admin, Đăng xuất) + nội dung.
// Muốn thêm mục menu → báo Dũng (mỗi người chỉ sửa page.tsx của mình, không sửa khung).

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button, Layout, Menu, Space, Typography, theme } from "antd";
import {
  AppstoreOutlined,
  BarChartOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MessageOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { goiApi, LoiApi, xoaToken } from "@/frontend/shared/goi-api";
import type { Profile } from "@/shared/kieu-du-lieu";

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

export default function KhungAdmin({ children }: { children: ReactNode }) {
  const duongDan = usePathname();
  const router = useRouter();
  const { token } = theme.useToken();
  const [thuGon, setThuGon] = useState(false);
  const [tenAdmin, setTenAdmin] = useState("");

  useEffect(() => {
    goiApi<Profile>("GET", "/api/me")
      .then((toi) => setTenAdmin(toi.full_name || toi.email))
      .catch((loi) => {
        // 401: goiApi đã tự chuyển /login. Lỗi khác: hiện "Admin", không báo lỗi.
        if (!(loi instanceof LoiApi && loi.maHttp === 401)) setTenAdmin("Admin");
      });
  }, []);

  function dangXuat() {
    // TODO W19: gọi goiApi("POST", "/api/auth/logout") trước khi xóa token
    xoaToken();
    router.replace("/login");
  }

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider collapsible collapsed={thuGon} onCollapse={setThuGon} width={210}>
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontWeight: 600,
            fontSize: thuGon ? 16 : 18,
            whiteSpace: "nowrap",
          }}
        >
          {thuGon ? "TN" : "TechNews Admin"}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[timMucDangMo(duongDan)]}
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
            background: token.colorBgContainer,
            padding: "0 24px",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
          <Space size="middle">
            <Space size="small">
              <UserOutlined />
              <Typography.Text strong>{tenAdmin}</Typography.Text>
            </Space>
            <Button icon={<LogoutOutlined />} onClick={dangXuat}>
              Đăng xuất
            </Button>
          </Space>
        </Header>
        <Content style={{ margin: 24, minWidth: 0 }}>{children}</Content>
      </Layout>
    </Layout>
  );
}
