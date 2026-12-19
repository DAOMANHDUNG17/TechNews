"use client";

// 2 thẻ Thống kê tương tác trên trang /admin (GĐ2-BL-FE, R25): "Đọc nhiều 7 ngày qua" và "Được thích nhiều nhất".
// Tự gọi GET /api/admin/stats/interactions; lỗi chỉ hiện trong thẻ, không ảnh hưởng phần còn lại của trang.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, Col, Row, Skeleton, Table, Typography } from "antd";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { DauMuc } from "@/frontend/shared/TieuDeTrang";

/** Phần trang này dùng của GET /api/admin/stats/interactions (mỗi danh sách tối đa 5 bài, API đã sắp sẵn). */
type ThongKeTuongTac = {
  top_read_7d: { article_id: number; title: string; reader_count: number }[];
  top_liked: { article_id: number; title: string; like_count: number }[];
};

type DongTop = { article_id: number; title: string; so: number };

type KetQuaTai = { khoa: string; duLieu: ThongKeTuongTac | null; loi: string | null };

/** capNhatLuc: lúc trang tải xong số liệu; đổi (bấm Làm mới) → tải lại cả 2 thẻ. */
export default function KhoiTuongTac({ capNhatLuc }: { capNhatLuc: Date | null }) {
  const [lanThu, setLanThu] = useState(0);
  const khoa = `${capNhatLuc?.getTime()}#${lanThu}`;
  const [ketQua, setKetQua] = useState<KetQuaTai | null>(null);
  const khoaMoiNhat = useRef<string | null>(null);

  useEffect(() => {
    if (khoaMoiNhat.current === khoa) return; // StrictMode gọi lặp → không gọi lại
    khoaMoiNhat.current = khoa;
    goiApi<ThongKeTuongTac>("GET", "/api/admin/stats/interactions")
      .then((duLieu) => {
        if (khoaMoiNhat.current === khoa) setKetQua({ khoa, duLieu, loi: null });
      })
      .catch((loi) => {
        if (khoaMoiNhat.current !== khoa) return;
        setKetQua({ khoa, duLieu: null, loi: loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại" });
      });
  }, [khoa]);

  const chung = {
    loi: ketQua?.loi ?? null,
    dangTai: ketQua?.khoa !== khoa,
    onThuLai: () => setLanThu((n) => n + 1),
  };
  const duLieu = ketQua?.duLieu;

  return (
    <Row gutter={[20, 24]} style={{ marginTop: 24 }}>
      <Col xs={24} lg={12}>
        <TheTop
          {...chung}
          tieuDe="Đọc nhiều 7 ngày qua"
          tenCot="Người đọc"
          ds={duLieu?.top_read_7d.map((b) => ({ ...b, so: b.reader_count }))}
        />
      </Col>
      <Col xs={24} lg={12}>
        <TheTop
          {...chung}
          tieuDe="Được thích nhiều nhất"
          tenCot="Lượt thích"
          ds={duLieu?.top_liked.map((b) => ({ ...b, so: b.like_count }))}
        />
      </Col>
    </Row>
  );
}

type PropsTheTop = {
  tieuDe: string;
  tenCot: string;
  /** undefined = chưa có dữ liệu (đang tải lần đầu hoặc lỗi). */
  ds: DongTop[] | undefined;
  dangTai: boolean;
  loi: string | null;
  onThuLai: () => void;
};

function TheTop({ tieuDe, tenCot, ds, dangTai, loi, onThuLai }: PropsTheTop) {
  return (
    <>
      <DauMuc tieuDe={tieuDe} />
      <Card variant="borderless" styles={{ body: { padding: ds ? 8 : 20 } }}>
        {ds ? (
          <Table<DongTop>
            rowKey="article_id"
            size="middle"
            pagination={false}
            loading={dangTai}
            dataSource={ds}
            tableLayout="fixed"
            locale={{ emptyText: "Chưa có dữ liệu" }}
            columns={[
              { title: "#", key: "hang", width: 48, render: (_, __, i) => i + 1 },
              {
                title: "Bài",
                dataIndex: "title",
                ellipsis: true,
                render: (ten: string, dong) => <Link href={`/admin/bai-viet/${dong.article_id}`}>{ten}</Link>,
              },
              {
                title: tenCot,
                dataIndex: "so",
                width: 110,
                align: "right",
                render: (so: number) => <Typography.Text strong>{so}</Typography.Text>,
              },
            ]}
          />
        ) : loi && !dangTai ? (
          <Alert
            type="error"
            showIcon
            title={loi}
            action={
              <Button size="small" danger onClick={onThuLai}>
                Thử lại
              </Button>
            }
          />
        ) : (
          <Skeleton active title={false} paragraph={{ rows: 5 }} />
        )}
      </Card>
    </>
  );
}
