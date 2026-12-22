"use client";

import Link from "next/link";
import { Button, Result } from "antd";
import { ToolOutlined } from "@ant-design/icons";
import { MAU } from "@/frontend/shared/giao-dien";

// Trang tạm cho các mục chưa làm. Khi module làm xong trang thật, sửa 1 dòng trong app/.../page.tsx.
export default function TrangDangXayDung({ tieuDe }: { tieuDe: string }) {
  return (
    <Result
      icon={<ToolOutlined style={{ color: MAU.chinh }} />}
      title={`Trang ${tieuDe} đang xây dựng`}
      subTitle="Chức năng này sẽ được bổ sung trong các task tiếp theo."
      extra={
        <Link href="/admin/bai-viet">
          <Button>Về Bài viết</Button>
        </Link>
      }
    />
  );
}
