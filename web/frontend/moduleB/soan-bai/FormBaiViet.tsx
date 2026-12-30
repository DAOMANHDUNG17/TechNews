"use client";

// Form soạn/sửa bài (B04, W16). Trang (TrangSoanBai) giữ form và gọi API; file này chỉ vẽ các ô.
// Kiểm tra phía Web giống API W15 (backend/moduleB/quan-ly-bai/kiem-tra.ts) để lỗi hiện ngay dưới ô;
// API vẫn kiểm tra lại. Khi nháp chỉ bắt buộc Tiêu đề + Danh mục; 4 ô "cần có để xuất bản" do W17 kiểm tra.

import { useRef, type ReactNode } from "react";
import { Card, Col, Flex, Form, Input, Row, Select, Typography, type FormInstance } from "antd";
import type { Category } from "@/shared/kieu-du-lieu";
import { DauMuc } from "@/frontend/shared/TieuDeTrang";
import OTaiAnh from "@/frontend/moduleB/soan-bai/OTaiAnh";

/** Giá trị trong form: ô chữ luôn là chuỗi (có thể rỗng), danh mục chính là số hoặc chưa chọn. */
export type DuLieuFormBai = {
  title: string;
  category_id: number | undefined;
  /** Danh mục phụ, không gồm danh mục chính. */
  extra_category_ids: number[];
  image_url: string;
  summary: string;
  content: string;
  student_note: string;
  source_name: string;
  source_url: string;
};

export const FORM_TRONG: DuLieuFormBai = {
  title: "",
  category_id: undefined,
  extra_category_ids: [],
  image_url: "",
  summary: "",
  content: "",
  student_note: "",
  source_name: "",
  source_url: "",
};

/** Giống CHECK articles_title_len / articles_summary_len và API W15. */
const TIEU_DE_TOI_DA = 200;
const MO_TA_TOI_DA = 500;

/** Đếm ký tự như database (theo code point — emoji tính 1). */
function demKyTu(chuoi: string): number {
  return Array.from(chuoi).length;
}

async function kiemTraTieuDe(_: unknown, giaTri: string | undefined) {
  const tieuDe = (giaTri ?? "").normalize("NFC").trim();
  if (!tieuDe) throw new Error("Vui lòng nhập tiêu đề");
  if (demKyTu(tieuDe) > TIEU_DE_TOI_DA) throw new Error(`Tiêu đề tối đa ${TIEU_DE_TOI_DA} ký tự`);
}

async function kiemTraMoTa(_: unknown, giaTri: string | undefined) {
  const moTa = (giaTri ?? "").normalize("NFC").trim();
  if (demKyTu(moTa) > MO_TA_TOI_DA) throw new Error(`Mô tả ngắn tối đa ${MO_TA_TOI_DA} ký tự`);
}

/** Link không bắt buộc: rỗng → đạt; có thì phải bắt đầu https:// và đọc được bằng new URL(). */
function kiemTraLink(tenO: string) {
  return async (_: unknown, giaTri: string | undefined) => {
    const link = (giaTri ?? "").trim();
    if (!link) return;
    if (!link.startsWith("https://")) throw new Error(`${tenO} phải bắt đầu bằng https://`);
    try {
      new URL(link);
    } catch {
      throw new Error(`${tenO} không hợp lệ`);
    }
  };
}

/** Bỏ dấu để tìm danh mục: gõ "bao mat" vẫn ra "Bảo mật". */
function boDau(chuoi: string): string {
  return chuoi.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
}

/** Nhãn ô cần có để xuất bản (BR03): thêm chữ nhỏ màu xám. */
function nhanXuatBan(ten: string) {
  return (
    <span>
      {ten}{" "}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        (cần có để xuất bản)
      </Typography.Text>
    </span>
  );
}

type Props = {
  form: FormInstance<DuLieuFormBai>;
  /** Giá trị ban đầu (bài mới: FORM_TRONG; sửa: dữ liệu bài). Chỉ dùng lúc Form được vẽ lần đầu. */
  giaTriDau: DuLieuFormBai;
  /** Danh mục từ GET /api/admin/categories (gồm cả danh mục ẩn — BR06). */
  danhMuc: Category[];
  dangTaiDanhMuc: boolean;
  /** Đang gọi API lưu → khóa form. */
  dangLuu: boolean;
  onLuu: (giaTri: DuLieuFormBai) => void;
  /** Mỗi lần người dùng gõ/chọn — trang dùng để biết còn thay đổi chưa lưu. */
  onDoi: () => void;
  /** (W-UI) Khối đặt trên cùng cột phải, vd. Card "Thông tin bài" của trang. Không có → bỏ qua. */
  khoiThongTin?: ReactNode;
  /** Khối đặt dưới Card "Nội dung bài" ở cột trái, vd. "Hiểu nhanh" của trang Sửa. Không có → bỏ qua. */
  khoiDuoiNoiDung?: ReactNode;
};

/**
 * Bố cục 2 cột (màn ≥ lg chia 16/8, màn nhỏ xếp dọc), vẫn là 1 Form duy nhất:
 *   trái  = Card "Nội dung bài" (Tiêu đề, Mô tả ngắn, Nội dung giới thiệu, Dành cho sinh viên CNTT) + khoiDuoiNoiDung
 *   phải  = khoiThongTin + Card "Phân loại & ảnh" (Danh mục chính, Danh mục phụ, Ảnh bài viết) + Card "Nguồn".
 */
export default function FormBaiViet({
  form,
  giaTriDau,
  danhMuc,
  dangTaiDanhMuc,
  dangLuu,
  onLuu,
  onDoi,
  khoiThongTin,
  khoiDuoiNoiDung,
}: Props) {
  const dangTaiAnh = useRef(false);
  const maDanhMucChinh = Form.useWatch("category_id", form);

  const oChonDanhMuc = {
    loading: dangTaiDanhMuc,
    showSearch: {
      filterOption: (chuGo: string, luaChon?: { label: string }) => boDau(luaChon?.label ?? "").includes(boDau(chuGo)),
    },
  };
  const luaChonDanhMuc = danhMuc.map((d) => ({
    value: d.id,
    label: d.is_visible === false ? `${d.name} (ẩn)` : d.name,
  }));

  async function kiemTraAnh(quyTac: unknown, giaTri: string | undefined) {
    if (dangTaiAnh.current) throw new Error("Ảnh đang tải lên, vui lòng đợi xong rồi lưu");
    await kiemTraLink("Link ảnh")(quyTac, giaTri);
  }

  return (
    <Form<DuLieuFormBai>
      form={form}
      layout="vertical"
      initialValues={giaTriDau}
      onFinish={onLuu}
      onValuesChange={onDoi}
      disabled={dangLuu}
      scrollToFirstError
    >
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={16}>
          {/* W-UI2: tiêu đề khối lớn đặt ngoài thẻ; các thẻ nhỏ cột phải giữ tiêu đề trong thẻ */}
          <DauMuc tieuDe="Nội dung bài" />
          <Card variant="borderless">
            <Form.Item label="Tiêu đề" name="title" required rules={[{ validator: kiemTraTieuDe }]}>
              <Input
                size="large"
                placeholder="Tiêu đề bài viết"
                count={{ show: true, max: TIEU_DE_TOI_DA, strategy: demKyTu }}
              />
            </Form.Item>

            <Form.Item label={nhanXuatBan("Mô tả ngắn")} name="summary" rules={[{ validator: kiemTraMoTa }]}>
              <Input.TextArea
                placeholder="Tóm tắt 1–3 câu"
                autoSize={{ minRows: 3, maxRows: 6 }}
                count={{ show: true, max: MO_TA_TOI_DA, strategy: demKyTu }}
              />
            </Form.Item>

            <Form.Item label={nhanXuatBan("Nội dung giới thiệu")} name="content">
              <Input.TextArea placeholder="Nội dung giới thiệu bài viết" autoSize={{ minRows: 10, maxRows: 28 }} />
            </Form.Item>

            <Form.Item
              label="Dành cho sinh viên CNTT"
              name="student_note"
              extra="Không bắt buộc"
              style={{ marginBottom: 0 }}
            >
              <Input.TextArea placeholder="Ghi chú, gợi ý đọc thêm cho sinh viên" autoSize={{ minRows: 3, maxRows: 8 }} />
            </Form.Item>
          </Card>
          {khoiDuoiNoiDung && <div style={{ marginTop: 20 }}>{khoiDuoiNoiDung}</div>}
        </Col>

        <Col xs={24} lg={8}>
          <Flex vertical gap={20}>
            {khoiThongTin}

            <Card variant="borderless" title="Phân loại & ảnh">
              <Form.Item
                label="Danh mục chính"
                name="category_id"
                rules={[{ required: true, message: "Vui lòng chọn danh mục" }]}
              >
                <Select
                  {...oChonDanhMuc}
                  placeholder="Chọn danh mục"
                  options={luaChonDanhMuc}
                  // Danh mục phụ vừa được chọn làm chính → bỏ khỏi danh sách phụ
                  onChange={(id: number) =>
                    form.setFieldValue(
                      "extra_category_ids",
                      (form.getFieldValue("extra_category_ids") as number[]).filter((phu) => phu !== id),
                    )
                  }
                />
              </Form.Item>

              <Form.Item
                label="Danh mục phụ"
                name="extra_category_ids"
                extra="Không bắt buộc, chọn được nhiều. Bài sẽ hiện ở mọi danh mục đã chọn."
              >
                <Select<number[], { value: number; label: string }>
                  {...oChonDanhMuc}
                  mode="multiple"
                  allowClear
                  placeholder="Chọn thêm danh mục liên quan"
                  options={luaChonDanhMuc.filter((d) => d.value !== maDanhMucChinh)}
                />
              </Form.Item>

              <Form.Item
                label="Ảnh bài viết"
                name="image_url"
                rules={[{ validator: kiemTraAnh }]}
                style={{ marginBottom: 0 }}
              >
                <OTaiAnh onDangTai={(dangTai) => (dangTaiAnh.current = dangTai)} />
              </Form.Item>
            </Card>

            <Card variant="borderless" title="Nguồn">
              <Form.Item label={nhanXuatBan("Tên nguồn")} name="source_name">
                <Input placeholder="vd. Tạp chí ABC" />
              </Form.Item>

              <Form.Item
                label={nhanXuatBan("Link nguồn")}
                name="source_url"
                rules={[{ validator: kiemTraLink("Link nguồn") }]}
                style={{ marginBottom: 0 }}
              >
                <Input placeholder="https://..." allowClear />
              </Form.Item>
            </Card>
          </Flex>
        </Col>
      </Row>
    </Form>
  );
}
