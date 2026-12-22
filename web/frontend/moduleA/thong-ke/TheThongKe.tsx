"use client";

// 1 thẻ số liệu NHỎ GỌN trên trang Thống kê (A04, W12; khung W-UI2). Cả thẻ là 1 Link (Tab + Enter mở được).
// Trái: icon trong ô vuông bo 10px nền hồng nhạt; phải: nhãn xám 13px, số tổng 24px/700. Màu theo theme.

import type { ReactNode } from "react";
import Link from "next/link";
import { Card, Flex, Tooltip, Typography, theme } from "antd";
import { MAU } from "@/frontend/shared/giao-dien";

type Props = {
  nhan: string;
  giaTri: number;
  icon: ReactNode;
  /** Trang mở khi bấm thẻ. */
  href: string;
  /** Gợi ý khi rê chuột lên thẻ (vd. "Gồm Mới và Đang xử lý"). */
  goiY?: string;
};

export default function TheThongKe({ nhan, giaTri, icon, href, goiY }: Props) {
  const { token } = theme.useToken();
  const the = (
    <Link href={href} aria-label={`${nhan}: ${giaTri}`} style={{ display: "block", height: "100%" }}>
      <Card variant="borderless" hoverable style={{ height: "100%" }} styles={{ body: { padding: "14px 16px" } }}>
        <Flex gap={12} align="center">
          <Flex
            align="center"
            justify="center"
            style={{
              width: 40,
              height: 40,
              flex: "none",
              borderRadius: 10,
              background: MAU.chinhNhat,
              color: token.colorPrimary,
              fontSize: 18,
            }}
          >
            {icon}
          </Flex>
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text type="secondary" style={{ fontSize: 13, lineHeight: "18px" }}>
              {nhan}
            </Typography.Text>
            <Typography.Text style={{ fontSize: 24, fontWeight: 700, lineHeight: "30px" }}>{giaTri}</Typography.Text>
          </Flex>
        </Flex>
      </Card>
    </Link>
  );
  return goiY ? <Tooltip title={goiY}>{the}</Tooltip> : the;
}
