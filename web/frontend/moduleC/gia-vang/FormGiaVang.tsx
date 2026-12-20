"use client";

// Modal + Form dùng chung cho Thêm và Sửa loại vàng (GĐ2-GV-FE, BR22).
// Kiểm tra ngay trên form với CÙNG câu lỗi như API (backend/moduleC/gia-vang/kiem-tra.ts) để không gửi
// request sai; API vẫn kiểm tra lại (trùng tên, trùng mã nguồn chỉ API biết → hiện lỗi dưới ô đó).
// Sửa: chỉ gửi các ô đã đổi; không đổi gì → đóng hộp thoại, không gọi API.

import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Modal, Select, Switch, type message } from "antd";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import {
  GIA_TOI_DA,
  MA_NGUON,
  NHAN_DON_VI,
  TEN_TOI_DA,
  type DonViVang,
  type GoldPriceAdmin,
} from "@/frontend/moduleC/gia-vang/kieu";

/** Đối tượng thông báo trả về từ message.useMessage(). */
export type ThongBao = ReturnType<typeof message.useMessage>[0];

/** null = đóng Modal. */
export type MoTaFormGiaVang = { cheDo: "them" } | { cheDo: "sua"; giaVang: GoldPriceAdmin } | null;

type DuLieuForm = {
  name: string;
  unit: DonViVang;
  /** "" = nhập tay (gửi API là null). */
  source_code: string;
  buy_price: number | null;
  sell_price: number | null;
  sort_order: number | null;
  is_visible: boolean;
};

type TenO = keyof DuLieuForm;

const LOI_GIA_BAN_NHO_HON = "Giá bán phải lớn hơn hoặc bằng giá mua";

/** Hiện số có dấu chấm ngăn cách hàng nghìn trong ô nhập: 10050000 → "10.050.000". */
const dinhDangO = (giaTri: string | number | undefined) =>
  giaTri === undefined || giaTri === "" ? "" : String(giaTri).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/**
 * Đọc lại số từ ô nhập: bỏ dấu chấm (và mọi ký tự không phải số / dấu trừ).
 * Trả chuỗi (không đổi sang Number): ô trống phải là "" → giá trị null, không được thành 0.
 */
const docO = (chuoi: string | undefined) => (chuoi ?? "").replace(/[^\d-]/g, "");

async function kiemTraTen(_: unknown, giaTri: string | undefined) {
  const ten = (giaTri ?? "").normalize("NFC").trim();
  if (!ten) throw new Error("Vui lòng nhập tên loại vàng");
  if (Array.from(ten).length > TEN_TOI_DA) throw new Error(`Tên loại vàng tối đa ${TEN_TOI_DA} ký tự`);
}

/** Giá: số nguyên > 0 và ≤ 1 tỷ (câu giống API). */
function kiemTraGia(nhan: string) {
  return async (_: unknown, giaTri: number | null | undefined) => {
    if (typeof giaTri !== "number" || !Number.isInteger(giaTri) || giaTri <= 0) {
      throw new Error(`${nhan} phải là số nguyên lớn hơn 0`);
    }
    if (giaTri > GIA_TOI_DA) throw new Error(`${nhan} tối đa 1.000.000.000 đồng`);
  };
}

async function kiemTraThuTu(_: unknown, giaTri: number | null | undefined) {
  if (typeof giaTri !== "number" || !Number.isInteger(giaTri) || giaTri < 0) {
    throw new Error("Thứ tự hiển thị phải là số nguyên từ 0 trở lên");
  }
}

/**
 * Câu lỗi 400 của API → ô tương ứng (API nối nhiều câu bằng ". ").
 * Câu không nhận ra → trả về để hiện thông báo chung.
 */
function chiaLoiTheoO(thongBao: string): { theoO: Partial<Record<TenO, string[]>>; conLai: string[] } {
  const theoO: Partial<Record<TenO, string[]>> = {};
  const conLai: string[] = [];
  for (const cau of thongBao.split(". ")) {
    const o: TenO | null = cau.startsWith("Giá mua")
      ? "buy_price"
      : cau.startsWith("Giá bán")
        ? "sell_price" // gồm cả "Giá bán phải lớn hơn hoặc bằng giá mua"
        : cau.includes("tên loại vàng") || cau.startsWith("Tên loại vàng")
          ? "name"
          : cau.startsWith("Đơn vị")
            ? "unit"
            : cau.startsWith("Thứ tự")
              ? "sort_order"
              : cau.startsWith("Mã nguồn")
                ? "source_code"
                : null;
    if (o) (theoO[o] ??= []).push(cau);
    else conLai.push(cau);
  }
  return { theoO, conLai };
}

type Props = {
  moTa: MoTaFormGiaVang;
  /** Thêm/sửa xong (hoặc dữ liệu đã lệch, vd. 404) → trang đóng hộp thoại và tải lại bảng. */
  onXong: () => void;
  onDong: () => void;
  /** message.useMessage() của trang (1 contextHolder chung). */
  thongBao: ThongBao;
};

export default function FormGiaVang({ moTa, onXong, onDong, thongBao }: Props) {
  const [form] = Form.useForm<DuLieuForm>();
  const [dangLuu, setDangLuu] = useState(false);
  const laSua = moTa?.cheDo === "sua";
  const maNguon = Form.useWatch("source_code", form);

  // Mỗi lần mở: xóa dữ liệu lần trước rồi điền giá trị mới (Thêm → mặc định; Sửa → dữ liệu loại vàng)
  useEffect(() => {
    if (!moTa) return;
    form.resetFields();
    if (moTa.cheDo === "sua") {
      const { name, unit, source_code, buy_price, sell_price, sort_order, is_visible } = moTa.giaVang;
      form.setFieldsValue({ name, unit, source_code: source_code ?? "", buy_price, sell_price, sort_order, is_visible });
    }
  }, [moTa, form]);

  async function luu(giaTri: DuLieuForm) {
    if (!moTa) return;
    const moi = {
      name: giaTri.name.normalize("NFC").trim(),
      unit: giaTri.unit,
      source_code: giaTri.source_code || null,
      buy_price: giaTri.buy_price as number,
      sell_price: giaTri.sell_price as number,
      sort_order: giaTri.sort_order ?? 0,
    };

    // Sửa: chỉ gửi ô đã đổi so với dữ liệu đang có
    let thayDoi: Partial<typeof moi> = {};
    if (moTa.cheDo === "sua") {
      const cu = moTa.giaVang;
      thayDoi = Object.fromEntries(
        (Object.keys(moi) as (keyof typeof moi)[]).filter((k) => moi[k] !== cu[k]).map((k) => [k, moi[k]]),
      );
      if (Object.keys(thayDoi).length === 0) {
        onDong(); // không đổi gì → không gọi API
        return;
      }
    }

    setDangLuu(true);
    try {
      if (moTa.cheDo === "them") {
        await goiApi<GoldPriceAdmin>("POST", "/api/admin/gold-prices", { ...moi, is_visible: giaTri.is_visible });
        thongBao.success("Đã thêm loại vàng");
      } else {
        await goiApi<GoldPriceAdmin>("PATCH", `/api/admin/gold-prices/${moTa.giaVang.id}`, thayDoi);
        thongBao.success("Đã lưu thay đổi");
      }
      onXong();
    } catch (loi) {
      if (!(loi instanceof LoiApi)) {
        thongBao.error("Có lỗi xảy ra, vui lòng thử lại");
      } else if (loi.maHttp === 409) {
        // Trùng tên hoặc trùng mã nguồn → lỗi dưới ô đó, giữ hộp thoại để sửa
        form.setFields([{ name: loi.message.startsWith("Mã nguồn") ? "source_code" : "name", errors: [loi.message] }]);
      } else if (loi.maHttp === 404) {
        thongBao.error("Loại vàng không còn tồn tại");
        onXong(); // người khác vừa xóa → đóng hộp thoại, tải lại bảng
      } else if (loi.maHttp === 400) {
        const { theoO, conLai } = chiaLoiTheoO(loi.message);
        form.setFields(Object.entries(theoO).map(([o, cacCau]) => ({ name: o as TenO, errors: cacCau })));
        if (conLai.length > 0) thongBao.error(conLai.join(". "));
      } else {
        thongBao.error(loi.message);
      }
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <Modal
      title={laSua ? "Sửa loại vàng" : "Thêm loại vàng"}
      open={moTa !== null}
      onOk={() => form.submit()}
      onCancel={onDong}
      okText="Lưu"
      cancelText="Hủy"
      confirmLoading={dangLuu}
      width={520}
      mask={{ closable: !dangLuu }}
      closable={!dangLuu}
      cancelButtonProps={{ disabled: dangLuu }}
      // Luôn render Form (kể cả khi đóng) để resetFields/setFieldsValue dùng được ngay khi mở
      forceRender
    >
      <Form<DuLieuForm>
        form={form}
        layout="vertical"
        onFinish={luu}
        disabled={dangLuu}
        initialValues={{
          name: "",
          unit: "luong",
          source_code: "",
          buy_price: null,
          sell_price: null,
          sort_order: 0,
          is_visible: true,
        }}
      >
        <Form.Item label="Tên" name="name" rules={[{ validator: kiemTraTen }]}>
          <Input placeholder="vd. Vàng miếng SJC 1 lượng" maxLength={110} />
        </Form.Item>
        <Form.Item label="Đơn vị" name="unit">
          <Select
            options={(Object.keys(NHAN_DON_VI) as DonViVang[]).map((dv) => ({ value: dv, label: NHAN_DON_VI[dv] }))}
          />
        </Form.Item>
        <Form.Item
          label="Mã nguồn (tự động)"
          name="source_code"
          extra={maNguon ? "Giá sẽ bị ghi đè ở lần cập nhật tự động tiếp theo" : undefined}
        >
          <Select
            options={[
              { value: "", label: "Không (nhập tay)" },
              ...MA_NGUON.map(({ ma, ten }) => ({ value: ma, label: `${ma} · ${ten}` })),
            ]}
          />
        </Form.Item>
        <Form.Item label="Giá mua" name="buy_price" rules={[{ validator: kiemTraGia("Giá mua") }]}>
          {/* Không đặt min/max để ô không tự sửa số sai — lỗi hiện dưới ô theo câu của API */}
          <InputNumber
            precision={0}
            formatter={dinhDangO}
            parser={docO}
            suffix="₫"
            placeholder="vd. 150.500.000"
            style={{ width: "100%" }}
          />
        </Form.Item>
        <Form.Item
          label="Giá bán"
          name="sell_price"
          dependencies={["buy_price"]}
          rules={[
            { validator: kiemTraGia("Giá bán") },
            ({ getFieldValue }) => ({
              async validator(_, giaBan: number | null | undefined) {
                const giaMua = getFieldValue("buy_price");
                if (typeof giaBan === "number" && typeof giaMua === "number" && giaBan < giaMua) {
                  throw new Error(LOI_GIA_BAN_NHO_HON);
                }
              },
            }),
          ]}
        >
          <InputNumber
            precision={0}
            formatter={dinhDangO}
            parser={docO}
            suffix="₫"
            placeholder="vd. 152.300.000"
            style={{ width: "100%" }}
          />
        </Form.Item>
        <Form.Item label="Thứ tự hiển thị" name="sort_order" rules={[{ validator: kiemTraThuTu }]} extra="Số nhỏ hiện trước">
          <InputNumber<number> precision={0} style={{ width: "100%" }} />
        </Form.Item>
        {!laSua && (
          <Form.Item label="Hiển thị trên App" name="is_visible" valuePropName="checked">
            <Switch checkedChildren="Hiện" unCheckedChildren="Ẩn" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}
