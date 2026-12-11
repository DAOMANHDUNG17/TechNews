"use client";

// 1 thẻ số liệu trên trang Thống kê (A04, W12). Cả thẻ là 1 Link (Tab + Enter mở được) tới trang chi tiết.
// Màu nhấn truyền vào là màu lấy từ theme token (không ghi mã màu ở đây).

import type { ReactNode } from "react";
import Link from "next/link";
import { Card, Flex, Statistic, Typography } from "antd";

type Props = {
  nhan: string;
  giaTri: number;
  icon: ReactNode;
  /** Màu nhấn (icon, số khi nhấn mạnh) — vd. token.colorPrimary. */
  mauNhan: string;
  /** Nền nhạt cùng tông cho ô tròn chứa icon — vd. token.colorPrimaryBg. */
  nenNhat: string;
  /** Trang mở khi bấm thẻ. */
  href: string;
  /** Dòng chữ nhỏ dưới số (tỉ lệ, gợi ý...). */
  dongPhu?: ReactNode;
  /** true → số tô màu nhấn (vd. còn phản hồi cần xử lý). */
  nhanManh?: boolean;
};

export default function TheThongKe({ nhan, giaTri, icon, mauNhan, nenNhat, href, dongPhu, nhanManh }: Props) {
  return (
    <Link href={href} aria-label={`${nhan}: ${giaTri}`} style={{ display: "block", height: "100%" }}>
      <Card hoverable style={{ height: "100%" }} styles={{ body: { padding: 20 } }}>
        <Flex gap={16} align="flex-start">
          <Flex
            align="center"
            justify="center"
            style={{ width: 48, height: 48, flex: "none", borderRadius: "50%", background: nenNhat, color: mauNhan, fontSize: 22 }}
          >
            {icon}
          </Flex>
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text type="secondary">{nhan}</Typography.Text>
            <Statistic value={giaTri} styles={{ content: { fontSize: 30, fontWeight: 600, color: nhanManh ? mauNhan : undefined } }} />
            {dongPhu && (
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {dongPhu}
              </Typography.Text>
            )}
          </Flex>
        </Flex>
      </Card>
    </Link>
  );
}
