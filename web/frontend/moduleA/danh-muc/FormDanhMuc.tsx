"use client";

// Modal + Form dùng chung cho Thêm và Sửa danh mục (A05, W08).
// Kiểm tra phía Web giống API W07 để báo sớm tại ô; API vẫn kiểm tra lại (trùng mã/tên chỉ API biết).

import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Modal, type message } from "antd";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import type { Category } from "@/shared/kieu-du-lieu";

/** Đối tượng thông báo trả về từ message.useMessage(). */
export type ThongBao = ReturnType<typeof message.useMessage>[0];

/** null = đóng Modal. */
export type MoTaFormDanhMuc = { cheDo: "them" } | { cheDo: "sua"; danhMuc: Category } | null;

type DuLieuForm = {
  code: string;
  name: string;
  description: string;
  sort_order: number;
};

/** Giống CHECK categories_code_format của database và API W07. */
const MAU_MA = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DO_DAI_TOI_DA = 50;

/** Mã: bắt buộc, ≤ 50, đúng mẫu (so trên giá trị đã cắt khoảng trắng 2 đầu, như API). */
async function kiemTraMa(_: unknown, giaTri: string | undefined) {
  const ma = (giaTri ?? "").trim();
  if (!ma) throw new Error("Vui lòng nhập mã danh mục");
  if (ma.length > DO_DAI_TOI_DA) throw new Error(`Mã danh mục tối đa ${DO_DAI_TOI_DA} ký tự`);
  if (!MAU_MA.test(ma)) throw new Error("Mã chỉ gồm chữ thường không dấu, số và dấu gạch ngang");
}

/** Tên: không rỗng, không chỉ khoảng trắng, ≤ 50 ký tự (đếm như database). */
async function kiemTraTen(_: unknown, giaTri: string | undefined) {
  const ten = (giaTri ?? "").normalize("NFC").trim();
  if (!ten) throw new Error("Vui lòng nhập tên danh mục");
  if (Array.from(ten).length > DO_DAI_TOI_DA) throw new Error(`Tên danh mục tối đa ${DO_DAI_TOI_DA} ký tự`);
}

type Props = {
  moTa: MoTaFormDanhMuc;
  /** API trả về danh mục sau khi thêm/sửa — trang tự cập nhật bảng. */
  onXong: (danhMuc: Category) => void;
  onDong: () => void;
  /** message.useMessage() của trang (1 contextHolder chung). */
  thongBao: ThongBao;
};

export default function FormDanhMuc({ moTa, onXong, onDong, thongBao }: Props) {
  const [form] = Form.useForm<DuLieuForm>();
  const [dangLuu, setDangLuu] = useState(false);
  const laSua = moTa?.cheDo === "sua";

  // Mỗi lần mở: xóa dữ liệu lần trước rồi điền giá trị mới (Thêm → trống; Sửa → dữ liệu danh mục)
  useEffect(() => {
    if (!moTa) return;
    form.resetFields();
    if (moTa.cheDo === "sua") {
      const { code, name, description, sort_order } = moTa.danhMuc;
      form.setFieldsValue({ code, name, description: description ?? "", sort_order });
    }
  }, [moTa, form]);

  async function luu(giaTri: DuLieuForm) {
    if (!moTa) return;
    const name = giaTri.name.normalize("NFC").trim();
    const description = (giaTri.description ?? "").trim() || null; // mô tả rỗng → null
    const sort_order = giaTri.sort_order ?? 0;
    setDangLuu(true);
    try {
      const ketQua =
        moTa.cheDo === "them"
          ? await goiApi<Category>("POST", "/api/admin/categories", {
              code: giaTri.code.trim(),
              name,
              description,
              sort_order,
            })
          : // Sửa: KHÔNG gửi code (API trả 400 nếu có)
            await goiApi<Category>("PATCH", `/api/admin/categories/${moTa.danhMuc.id}`, {
              name,
              description,
              sort_order,
            });
      thongBao.success(moTa.cheDo === "them" ? "Đã thêm danh mục" : "Đã cập nhật danh mục");
      onXong(ketQua);
    } catch (loi) {
      // 409 trùng mã/tên, 400, 404, mất mạng: hiện câu tiếng Việt từ API, giữ Modal để sửa tiếp
      thongBao.error(loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <Modal
      title={laSua ? "Sửa danh mục" : "Thêm danh mục"}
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
        initialValues={{ code: "", name: "", description: "", sort_order: 0 }}
      >
        <Form.Item
          label="Mã"
          name="code"
          rules={laSua ? [] : [{ validator: kiemTraMa }]}
          extra={laSua ? "Không đổi được mã danh mục" : "Chữ thường, số, gạch ngang (vd. lap-trinh); không đổi được sau khi tạo"}
        >
          <Input disabled={laSua} placeholder="vd. lap-trinh" maxLength={60} />
        </Form.Item>
        <Form.Item label="Tên" name="name" rules={[{ validator: kiemTraTen }]}>
          <Input placeholder="vd. Lập trình" maxLength={60} />
        </Form.Item>
        <Form.Item label="Mô tả" name="description">
          <Input.TextArea placeholder="Không bắt buộc" autoSize={{ minRows: 2, maxRows: 6 }} />
        </Form.Item>
        <Form.Item
          label="Thứ tự"
          name="sort_order"
          rules={[
            { required: true, message: "Vui lòng nhập thứ tự" },
            { type: "integer", min: 0, message: "Thứ tự phải là số nguyên từ 0 trở lên" },
          ]}
          extra="Số nhỏ hiện trước"
        >
          <InputNumber min={0} precision={0} style={{ width: "100%" }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
