import { Result } from "antd";

// Trang tạm cho các mục chưa làm. Khi module làm xong trang thật, sửa 1 dòng trong app/.../page.tsx.
export default function TrangDangXayDung({ tieuDe }: { tieuDe: string }) {
  return (
    <Result
      status="info"
      title={`Trang ${tieuDe} đang xây dựng`}
      subTitle="Chức năng này sẽ được bổ sung trong các task tiếp theo."
    />
  );
}
