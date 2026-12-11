import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { THEME_TECHNEWS } from "@/frontend/shared/giao-dien";
import "./globals.css";

export const metadata: Metadata = {
  title: "TechNews · Quản trị",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>
        <AntdRegistry>
          <ConfigProvider locale={viVN} theme={THEME_TECHNEWS}>{children}</ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
