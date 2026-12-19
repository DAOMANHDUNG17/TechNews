"use client";

// Drawer "Lịch sử giá – <tên>" (GĐ2-GV-FE): bảng phân trang 10 dòng, mới nhất trước,
// gọi GET /api/admin/gold-prices/:id/history?page&limit.
// Chênh lệch của 1 dòng = giá dòng đó − giá dòng ngay sau nó (cũ hơn). Dòng cuối trang cần dòng đầu
// của trang sau, nên khi còn trang sau thì gọi thêm 1 request lấy đúng 1 dòng đó:
//   ?page=<trang × 10 + 1>&limit=1   (limit = 1 → page thứ n chính là dòng thứ n).
// Dòng cũ nhất (không có dòng sau) ghi "Giá ban đầu".

import { useEffect, useState } from "react";
import { Alert, Button, Drawer, Table, Typography, theme } from "antd";
import type { TableColumnsType } from "antd";
import { goiApiDanhSach, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio } from "@/frontend/shared/dinh-dang";
import { hienChenhLech, hienTien, type GoldPriceAdmin, type GoldPriceHistory } from "@/frontend/moduleC/gia-vang/kieu";

const SO_DONG = 10;

type DongLichSu = GoldPriceHistory & {
  /** Dòng ngay sau (cũ hơn); null = giá ban đầu. */
  truoc: { buy_price: number; sell_price: number } | null;
};

/** Kết quả đã tải cho 1 khóa "<id>-<trang>" (khóa khác khóa đang xem = đang tải). */
type KetQua = { khoa: string; dong: DongLichSu[]; tong: number; loi: string | null };

/** Tải 1 trang lịch sử + (nếu còn trang sau) dòng đầu trang sau, rồi tính chênh lệch từng dòng. */
async function taiTrangLichSu(id: number, soTrang: number): Promise<{ dong: DongLichSu[]; tong: number }> {
  const { data, meta } = await goiApiDanhSach<GoldPriceHistory>(
    `/api/admin/gold-prices/${id}/history?page=${soTrang}&limit=${SO_DONG}`,
  );
  let dongSauTrang: GoldPriceHistory | null = null;
  if (meta.total > soTrang * SO_DONG) {
    // limit = 1 → trang thứ n là đúng dòng thứ n; dòng thứ (soTrang × 10 + 1) là dòng đầu trang sau
    const sau = await goiApiDanhSach<GoldPriceHistory>(
      `/api/admin/gold-prices/${id}/history?page=${soTrang * SO_DONG + 1}&limit=1`,
    );
    dongSauTrang = sau.data[0] ?? null;
  }
  const dong = data.map((d, i) => {
    const sau = i + 1 < data.length ? data[i + 1] : dongSauTrang;
    return { ...d, truoc: sau ? { buy_price: sau.buy_price, sell_price: sau.sell_price } : null };
  });
  return { dong, tong: meta.total };
}

type Props = {
  /** null = đóng Drawer. */
  giaVang: GoldPriceAdmin | null;
  onDong: () => void;
};

export default function LichSuGiaVang({ giaVang, onDong }: Props) {
  const { token } = theme.useToken();
  const [trang, setTrang] = useState(1);
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  /** Tăng khi bấm Thử lại, và mỗi lần đóng Drawer → lần mở sau luôn tải lại (không dùng kết quả cũ). */
  const [lanThu, setLanThu] = useState(0);

  const khoa = giaVang ? `${giaVang.id}-${trang}-${lanThu}` : null;
  const dangTai = khoa !== null && ketQua?.khoa !== khoa;

  useEffect(() => {
    if (!giaVang || !khoa) return;
    // setState chỉ trong .then/.catch (sau khi có kết quả), không gọi đồng bộ trong effect
    taiTrangLichSu(giaVang.id, trang)
      .then(({ dong, tong }) => setKetQua({ khoa, dong, tong, loi: null }))
      .catch((loi) => {
        const cau = loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại";
        setKetQua({ khoa, dong: [], tong: 0, loi: cau });
      });
  }, [giaVang, trang, khoa]);

  /** Chênh lệch có màu: tăng xanh, giảm đỏ, không đổi xám (màu lấy từ theme). */
  function oChenhLech(moi: number, cu: number) {
    const chenh = moi - cu;
    const mau = chenh > 0 ? token.colorSuccess : chenh < 0 ? token.colorError : token.colorTextTertiary;
    return <span style={{ color: mau, fontVariantNumeric: "tabular-nums" }}>{hienChenhLech(chenh)}</span>;
  }

  const cot: TableColumnsType<DongLichSu> = [
    { title: "Thời điểm", dataIndex: "recorded_at", width: 150, render: (t: string) => hienNgayGio(t) },
    { title: "Giá mua", dataIndex: "buy_price", align: "right", render: (g: number) => hienTien(g) },
    { title: "Giá bán", dataIndex: "sell_price", align: "right", render: (g: number) => hienTien(g) },
    {
      title: "Chênh lệch (mua / bán)",
      key: "chenh-lech",
      align: "right",
      render: (_, d) =>
        d.truoc ? (
          <>
            {oChenhLech(d.buy_price, d.truoc.buy_price)}
            <Typography.Text type="secondary"> / </Typography.Text>
            {oChenhLech(d.sell_price, d.truoc.sell_price)}
          </>
        ) : (
          <Typography.Text type="secondary">Giá ban đầu</Typography.Text>
        ),
    },
    {
      title: "Người ghi",
      dataIndex: "recorded_by_name",
      render: (ten: string | null) => ten || <Typography.Text type="secondary">—</Typography.Text>,
    },
  ];

  const hienTai = ketQua && ketQua.khoa === khoa ? ketQua : null;

  return (
    <Drawer
      title={giaVang ? `Lịch sử giá – ${giaVang.name}` : "Lịch sử giá"}
      open={giaVang !== null}
      onClose={onDong}
      size={760}
      afterOpenChange={(mo) => {
        if (!mo) {
          setTrang(1); // lần mở sau bắt đầu lại từ trang 1
          setLanThu((n) => n + 1); // và tải lại dữ liệu mới (giá có thể vừa đổi)
        }
      }}
    >
      {hienTai?.loi ? (
        <Alert
          type="error"
          showIcon
          title="Không tải được lịch sử giá"
          description={hienTai.loi}
          action={
            <Button size="small" danger onClick={() => setLanThu((n) => n + 1)}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <Table<DongLichSu>
          rowKey="id"
          size="middle"
          loading={dangTai}
          dataSource={hienTai?.dong ?? []}
          columns={cot}
          pagination={{
            current: trang,
            pageSize: SO_DONG,
            total: hienTai?.tong ?? ketQua?.tong ?? 0,
            showSizeChanger: false,
            hideOnSinglePage: true,
            onChange: setTrang,
          }}
        />
      )}
    </Drawer>
  );
}
