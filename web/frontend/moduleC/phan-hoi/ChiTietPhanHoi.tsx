"use client";

// Drawer chi tiết + xử lý 1 phản hồi (C05, C09 — W21-FE). Mở từ bảng ở TrangPhanHoi.
// Nội dung sinh viên gửi chỉ đọc (BR15). Form: Lời trả lời + Trạng thái (chỉ các bước BR14 cho phép).
// Lưu: chỉ gửi trường đã đổi, cả 2 trong 1 lần PATCH. Chốt chặn thật là API — luôn hiện câu lỗi API.
// Hiện chữ bằng React (tự thoát ký tự), không dùng dangerouslySetInnerHTML.

import { useState } from "react";
import { Button, Descriptions, Drawer, Flex, Form, Input, Modal, Select, Tag, Typography, theme, type FormInstance, type message } from "antd";
import { ExportOutlined, SaveOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { hienNgayGio, NHAN_LOAI_PHAN_HOI, NHAN_TRANG_THAI_PHAN_HOI } from "@/frontend/shared/dinh-dang";
import type { Feedback, TrangThaiPhanHoi } from "@/shared/kieu-du-lieu";

export type ThongBao = ReturnType<typeof message.useMessage>[0];

/** Trạng thái được chọn khi đang ở trạng thái X (gồm chính X) — BR14. */
const CO_THE_CHON: Record<TrangThaiPhanHoi, TrangThaiPhanHoi[]> = {
  new: ["new", "in_progress", "resolved"],
  in_progress: ["in_progress", "resolved"],
  resolved: ["resolved"],
};

const DO_DAI_TRA_LOI_TOI_DA = 2000;

type DuLieuForm = { admin_reply: string; status: TrangThaiPhanHoi };

export function TagTrangThaiPhanHoi({ trangThai }: { trangThai: TrangThaiPhanHoi }) {
  const nhan = NHAN_TRANG_THAI_PHAN_HOI[trangThai];
  return <Tag color={nhan.mau}>{nhan.nhan}</Tag>;
}

/** Tên bài liên quan → link trang Sửa bài (tab mới); không gắn bài → "—". */
export function LinkBaiLienQuan({ phanHoi }: { phanHoi: Feedback }) {
  if (phanHoi.article_id === null) return <>—</>;
  return (
    <a href={`/admin/bai-viet/${phanHoi.article_id}`} target="_blank" rel="noopener noreferrer">
      {phanHoi.article_title ?? `Bài #${phanHoi.article_id}`} <ExportOutlined style={{ fontSize: 12 }} />
    </a>
  );
}

type Props = {
  /** null = đóng Drawer. */
  phanHoi: Feedback | null;
  thongBao: ThongBao;
  onDong: () => void;
  /** Có bản mới của phản hồi (sau khi lưu, hoặc tải lại vì 409). */
  onCapNhat: (phanHoiMoi: Feedback) => void;
  /** Database khác với bảng đang hiện (404/409) → trang tải lại bảng. */
  onTaiLaiBang: () => void;
};

export default function ChiTietPhanHoi({ phanHoi, thongBao, onDong, onCapNhat, onTaiLaiBang }: Props) {
  const [modal, contextHolder] = Modal.useModal();
  // Form ở cấp Drawer để biết còn thay đổi chưa lưu khi bấm đóng (nút X / bấm nền)
  const [form] = Form.useForm<DuLieuForm>();
  const traLoiDangGo = Form.useWatch("admin_reply", form);
  const trangThaiDangChon = Form.useWatch("status", form);
  const daDoi =
    phanHoi !== null &&
    ((traLoiDangGo !== undefined && traLoiDangGo !== (phanHoi.admin_reply ?? "")) ||
      (trangThaiDangChon !== undefined && trangThaiDangChon !== phanHoi.status));

  function dong() {
    if (!daDoi) return onDong();
    modal.confirm({
      title: "Bỏ thay đổi chưa lưu?",
      content: "Lời trả lời / trạng thái vừa chọn sẽ không được lưu.",
      okText: "Bỏ thay đổi",
      cancelText: "Ở lại",
      okButtonProps: { danger: true },
      onOk: onDong,
    });
  }
  return (
    <>
      {contextHolder}
      <Drawer
        title="Chi tiết phản hồi"
        size={560}
        open={phanHoi !== null}
        onClose={dong}
        destroyOnHidden
      >
        {phanHoi && (
          // key = id: mở phản hồi khác → form mới với giá trị đầu của phản hồi đó
          <NoiDung
            key={phanHoi.id}
            phanHoi={phanHoi}
            thongBao={thongBao}
            form={form}
            daDoi={daDoi}
            onDong={onDong}
            onCapNhat={onCapNhat}
            onTaiLaiBang={onTaiLaiBang}
          />
        )}
      </Drawer>
    </>
  );
}

type PropsNoiDung = Omit<Props, "phanHoi"> & {
  phanHoi: Feedback;
  form: FormInstance<DuLieuForm>;
  daDoi: boolean;
};

function NoiDung({ phanHoi, form, daDoi, thongBao, onDong, onCapNhat, onTaiLaiBang }: PropsNoiDung) {
  const { token } = theme.useToken();
  const [dangLuu, setDangLuu] = useState(false);
  const traLoiGoc = phanHoi.admin_reply ?? "";

  async function taiLaiChiTiet() {
    try {
      const moi = await goiApi<Feedback>("GET", `/api/admin/feedback/${phanHoi.id}`);
      onCapNhat(moi);
      // Giữ chữ đang gõ; chỉ đưa ô Trạng thái về trạng thái thật trong database
      form.setFieldsValue({ status: moi.status });
    } catch (loi) {
      if (loi instanceof LoiApi && loi.maHttp === 404) onDong();
    }
  }

  async function luu(giaTri: DuLieuForm) {
    const body: { admin_reply?: string; status?: TrangThaiPhanHoi } = {};
    const traLoi = (giaTri.admin_reply ?? "").trim();
    if (traLoi !== traLoiGoc) body.admin_reply = traLoi;
    if (giaTri.status !== phanHoi.status) body.status = giaTri.status;
    if (Object.keys(body).length === 0) {
      // Chỉ thêm khoảng trắng 2 đầu → không có gì thật sự đổi
      form.setFieldsValue({ admin_reply: traLoiGoc });
      return;
    }

    setDangLuu(true);
    try {
      const moi = await goiApi<Feedback>("PATCH", `/api/admin/feedback/${phanHoi.id}`, body);
      thongBao.success("Đã lưu phản hồi");
      onCapNhat(moi);
      form.setFieldsValue({ admin_reply: moi.admin_reply ?? "", status: moi.status });
    } catch (loi) {
      thongBao.error(loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại");
      // 404 / 409: database đã khác (vd. Admin khác vừa đổi trạng thái) → tải lại cho khớp
      if (loi instanceof LoiApi && (loi.maHttp === 404 || loi.maHttp === 409)) {
        onTaiLaiBang();
        await taiLaiChiTiet();
      }
    } finally {
      setDangLuu(false);
    }
  }

  const khoiNoiDung = {
    whiteSpace: "pre-wrap" as const,
    wordBreak: "break-word" as const,
    padding: 12,
    background: token.colorFillQuaternary,
    borderRadius: token.borderRadiusLG,
    margin: 0,
  };

  return (
    <Flex vertical gap={20}>
      <Descriptions
        column={1}
        size="small"
        bordered
        styles={{ label: { width: 140 } }}
        items={[
          { key: "loai", label: "Loại", children: NHAN_LOAI_PHAN_HOI[phanHoi.type] },
          { key: "trang-thai", label: "Trạng thái", children: <TagTrangThaiPhanHoi trangThai={phanHoi.status} /> },
          {
            key: "nguoi-gui",
            label: "Người gửi",
            children: (
              <Flex vertical>
                <span>{phanHoi.user_full_name || "—"}</span>
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  {phanHoi.user_email}
                </Typography.Text>
              </Flex>
            ),
          },
          { key: "bai", label: "Bài liên quan", children: <LinkBaiLienQuan phanHoi={phanHoi} /> },
          { key: "ngay-gui", label: "Ngày gửi", children: hienNgayGio(phanHoi.created_at) },
          { key: "cap-nhat", label: "Cập nhật lúc", children: hienNgayGio(phanHoi.updated_at) },
        ]}
      />

      <div>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          {phanHoi.title}
        </Typography.Title>
        <Typography.Paragraph style={khoiNoiDung}>{phanHoi.content}</Typography.Paragraph>
      </div>

      <div>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          Trả lời của Admin
        </Typography.Title>
        {phanHoi.admin_reply ? (
          <>
            <Typography.Paragraph
              style={{ ...khoiNoiDung, background: token.colorPrimaryBg, borderLeft: `3px solid ${token.colorPrimary}` }}
            >
              {phanHoi.admin_reply}
            </Typography.Paragraph>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              Trả lời lúc {hienNgayGio(phanHoi.replied_at)}
            </Typography.Text>
          </>
        ) : (
          <Typography.Text type="secondary">Chưa trả lời</Typography.Text>
        )}
      </div>

      <Form<DuLieuForm>
        form={form}
        layout="vertical"
        disabled={dangLuu}
        // Đóng Drawer → bỏ giá trị cũ khỏi form, mở phản hồi khác lấy đúng giá trị đầu của nó
        preserve={false}
        initialValues={{ admin_reply: traLoiGoc, status: phanHoi.status }}
        onFinish={luu}
      >
        <Form.Item
          name="admin_reply"
          label="Lời trả lời"
          rules={[
            {
              // Đã đổi mà rỗng / toàn khoảng trắng → báo ngay, không gửi request
              validator: (_, giaTri: string | undefined) =>
                (giaTri ?? "") !== traLoiGoc && (giaTri ?? "").trim() === ""
                  ? Promise.reject(new Error("Lời trả lời không được để trống"))
                  : Promise.resolve(),
            },
          ]}
        >
          <Input.TextArea
            rows={5}
            maxLength={DO_DAI_TRA_LOI_TOI_DA}
            showCount
            placeholder="Nhập lời trả lời cho sinh viên"
          />
        </Form.Item>
        <Form.Item name="status" label="Trạng thái" extra="Chỉ chọn được các bước tiếp theo hợp lệ (Mới → Đang xử lý → Đã xử lý).">
          <Select<TrangThaiPhanHoi>
            options={CO_THE_CHON[phanHoi.status].map((trangThai) => ({
              value: trangThai,
              label: NHAN_TRANG_THAI_PHAN_HOI[trangThai].nhan,
            }))}
            style={{ width: 220 }}
          />
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={dangLuu} disabled={!daDoi}>
          Lưu
        </Button>
      </Form>
    </Flex>
  );
}

