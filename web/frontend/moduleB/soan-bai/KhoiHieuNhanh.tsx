"use client";

// Khối "Hiểu nhanh" trên trang Sửa bài: AI viết nháp 3 ý chính, Admin sửa rồi "Duyệt và lưu" thì App mới hiện.
// Gọi /api/admin/articles/:id/quick-points (GET, PUT, DELETE) và .../generate (POST, không lưu).
// 3 ô ở đây KHÔNG thuộc form bài viết (không có Form.Item name) nên không bật "• Chưa lưu" của bài.

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Flex, Form, Input, Popconfirm, Spin, Tag, Typography } from "antd";
import { CheckOutlined, DeleteOutlined, RobotOutlined } from "@ant-design/icons";
import { goiApi, LoiApi } from "@/frontend/shared/goi-api";
import { DauMuc } from "@/frontend/shared/TieuDeTrang";
import type { ThongBao } from "@/frontend/moduleB/soan-bai/NutTrangThai";
import type { AdminArticle, QuickPoints } from "@/shared/kieu-du-lieu";

/** Giống API: mỗi ý 1–200 ký tự sau khi cắt khoảng trắng 2 đầu. */
const DO_DAI_Y_TOI_DA = 200;

const demKyTu = (chu: string) => Array.from(chu).length;
const chuanHoa = (chu: string) => chu.normalize("NFC").trim();
const cauLoi = (loi: unknown) => (loi instanceof LoiApi ? loi.message : "Có lỗi xảy ra, vui lòng thử lại");

/** Câu lỗi dưới ô; ý hợp lệ → null. */
function loiCuaY(y: string): string | null {
  const doDai = demKyTu(chuanHoa(y));
  if (doDai === 0) return "Ý này đang trống";
  return doDai > DO_DAI_Y_TOI_DA ? `Mỗi ý tối đa ${DO_DAI_Y_TOI_DA} ký tự` : null;
}

type DuLieu = {
  /** Bản đang có trên máy chủ (đã duyệt); chưa có → null. */
  daDuyet: QuickPoints | null;
  /** Chữ trong 3 ô; chưa có ý nào → null. */
  cacY: string[] | null;
};

/** 3 ô có chữ khác bản trên máy chủ không. */
function coChuChuaLuu({ daDuyet, cacY }: DuLieu): boolean {
  if (!cacY) return false;
  return !daDuyet || cacY.some((y, viTri) => chuanHoa(y) !== daDuyet.points[viTri]);
}

/** Tag và dòng giải thích của khối. */
function moTaTrangThai(duLieu: DuLieu, dangGoiAI: boolean, baiDangXuatBan: boolean) {
  const { daDuyet, cacY } = duLieu;
  if (dangGoiAI) {
    return { mau: "gold", nhan: "Đang viết nháp", giaiThich: "AI đang đọc bài, có thể mất tới nửa phút." };
  }
  if (!cacY) {
    return { mau: "default", nhan: "Chưa có", giaiThich: "Bấm nút để AI viết nháp 3 ý chính từ nội dung bài." };
  }
  if (!daDuyet) {
    return {
      mau: "gold",
      nhan: "Bản nháp, chưa duyệt",
      giaiThich: "App chưa hiện bản này. Bạn đọc, sửa rồi bấm Duyệt và lưu.",
    };
  }
  if (daDuyet.is_outdated) {
    return {
      mau: "orange",
      nhan: "Bài đã sửa, cần duyệt lại",
      giaiThich: "App đã tạm ẩn Hiểu nhanh vì bài thay đổi. Kiểm tra lại 3 ý rồi duyệt, hoặc tạo lại bằng AI.",
    };
  }
  if (coChuChuaLuu(duLieu)) {
    return {
      mau: "gold",
      nhan: "Đang sửa, chưa lưu",
      giaiThich: "App vẫn hiện bản đã duyệt trước đó tới khi bạn bấm Duyệt và lưu.",
    };
  }
  return baiDangXuatBan
    ? { mau: "green", nhan: "Đã duyệt, đang hiện trên App", giaiThich: "Người đọc đang thấy đúng 3 ý bên dưới." }
    : { mau: "green", nhan: "Đã duyệt", giaiThich: "3 ý sẽ hiện khi bài được xuất bản." };
}

type Props = {
  /** Bài đã lưu. Trang thay object này sau mỗi lần lưu / đổi trạng thái → khối tải lại is_outdated. */
  bai: AdminArticle;
  /** Bài còn thay đổi chưa lưu → khóa tạo và duyệt, vì AI đọc bài đã lưu trong database. */
  daDoi: boolean;
  dangLuu: boolean;
  /** Báo cho trang biết 3 ô có chữ chưa lưu, để cảnh báo khi rời trang. */
  onChuaLuu: (chuaLuu: boolean) => void;
  thongBao: ThongBao;
};

export default function KhoiHieuNhanh({ bai, daDoi, dangLuu, onChuaLuu, thongBao }: Props) {
  /** null = chưa tải được lần nào. */
  const [duLieu, setDuLieu] = useState<DuLieu | null>(null);
  const [loiTai, setLoiTai] = useState<string | null>(null);
  /** Bài mà lần tải gần nhất đã xong; khác bài hiện tại = đang tải. */
  const [baiDaTai, setBaiDaTai] = useState<AdminArticle | null>(null);
  const [dangGoi, setDangGoi] = useState<"ai" | "duyet" | "go" | null>(null);

  const duongDan = `/api/admin/articles/${bai.id}/quick-points`;
  const dangTai = baiDaTai !== bai;
  const chuaLuu = duLieu !== null && coChuChuaLuu(duLieu);

  // Tải lúc mở trang và mỗi khi bài đổi. Chữ Admin chưa lưu trong 3 ô được giữ nguyên, chỉ cập nhật trạng thái.
  useEffect(() => {
    if (!dangTai) return;
    let boQua = false; // bài lại đổi trong lúc chờ → bỏ kết quả cũ
    goiApi<QuickPoints | null>("GET", duongDan)
      .then((moi) => {
        if (boQua) return;
        setDuLieu((cu) => ({
          daDuyet: moi,
          cacY: cu && coChuChuaLuu(cu) ? cu.cacY : (moi?.points ?? null),
        }));
        setLoiTai(null);
      })
      .catch((loi) => {
        if (!boQua) setLoiTai(cauLoi(loi));
      })
      .finally(() => {
        if (!boQua) setBaiDaTai(bai);
      });
    return () => {
      boQua = true;
    };
  }, [bai, dangTai, duongDan]);

  useEffect(() => {
    onChuaLuu(chuaLuu);
  }, [chuaLuu, onChuaLuu]);

  /** Chạy 1 thao tác gọi API: khóa khối trong lúc chờ, lỗi thì báo và giữ nguyên chữ trong 3 ô. */
  const chay = useCallback(
    async (ten: "ai" | "duyet" | "go", viec: () => Promise<void>) => {
      setDangGoi(ten);
      try {
        await viec();
      } catch (loi) {
        thongBao.error(cauLoi(loi));
      } finally {
        setDangGoi(null);
      }
    },
    [thongBao],
  );

  const taoBangAI = () =>
    chay("ai", async () => {
      const { points } = await goiApi<{ points: string[] }>("POST", `${duongDan}/generate`);
      setDuLieu((cu) => ({ daDuyet: cu?.daDuyet ?? null, cacY: points }));
    });

  const duyet = () =>
    chay("duyet", async () => {
      const daDuyet = await goiApi<QuickPoints>("PUT", duongDan, { points: duLieu?.cacY });
      setDuLieu({ daDuyet, cacY: daDuyet.points });
      thongBao.success(bai.status === "published" ? "Đã duyệt, App sẽ hiện 3 ý này" : "Đã duyệt");
    });

  const goKhoiApp = () =>
    chay("go", async () => {
      await goiApi<null>("DELETE", duongDan);
      setDuLieu({ daDuyet: null, cacY: null });
      thongBao.success("Đã gỡ Hiểu nhanh");
    });

  function suaY(viTri: number, chu: string) {
    setDuLieu((cu) => cu && { ...cu, cacY: cu.cacY?.map((y, i) => (i === viTri ? chu : y)) ?? null });
  }

  const cacY = duLieu?.cacY ?? null;
  const khoaChung = dangGoi !== null || dangTai || loiTai !== null || dangLuu;
  const khoaTaoVaDuyet = khoaChung || daDoi;
  const hopLe = cacY !== null && cacY.every((y) => loiCuaY(y) === null);
  const canDuyet = chuaLuu || duLieu?.daDuyet?.is_outdated === true;
  const trangThai = duLieu && moTaTrangThai(duLieu, dangGoi === "ai", bai.status === "published");

  return (
    <section aria-label="Hiểu nhanh">
      <DauMuc
        tieuDe={
          <Flex align="center" gap={10} wrap>
            Hiểu nhanh
            {trangThai && !loiTai && (
              <Tag color={trangThai.mau} style={{ fontWeight: "normal" }}>
                {trangThai.nhan}
              </Tag>
            )}
          </Flex>
        }
        hanhDong={
          <Popconfirm
            title="Thay 3 ý đang có bằng bản AI viết mới?"
            description="App chưa đổi cho tới khi bạn duyệt."
            okText="Đồng ý"
            cancelText="Hủy"
            disabled={khoaTaoVaDuyet || !cacY}
            onConfirm={() => void taoBangAI()}
          >
            <Button
              htmlType="button"
              icon={<RobotOutlined />}
              loading={dangGoi === "ai"}
              disabled={khoaTaoVaDuyet}
              onClick={cacY ? undefined : () => void taoBangAI()}
            >
              {cacY ? "Tạo lại bằng AI" : "Tạo bằng AI"}
            </Button>
          </Popconfirm>
        }
      />
      <Card variant="borderless">
        <Flex vertical gap={16}>
          {loiTai && (
            <Alert
              type="error"
              showIcon
              title={loiTai}
              action={
                <Button htmlType="button" size="small" loading={dangTai} onClick={() => setBaiDaTai(null)}>
                  Thử lại
                </Button>
              }
            />
          )}
          {!duLieu && !loiTai && <Spin />}
          {trangThai && !loiTai && <Typography.Text type="secondary">{trangThai.giaiThich}</Typography.Text>}
          {(daDoi || dangLuu) && (
            <Typography.Text type="warning">
              Bạn vừa sửa bài. Bấm Lưu ở đầu trang trước khi tạo hoặc duyệt Hiểu nhanh.
            </Typography.Text>
          )}

          {cacY && (
            <div>
              {cacY.map((y, viTri) => {
                const loi = loiCuaY(y);
                const maO = `hieu-nhanh-y-${viTri + 1}`;
                return (
                  <Form.Item
                    key={maO}
                    label={`Ý ${viTri + 1}`}
                    htmlFor={maO}
                    validateStatus={loi ? "error" : undefined}
                    help={loi}
                  >
                    <Input.TextArea
                      id={maO}
                      value={y}
                      onChange={(suKien) => suaY(viTri, suKien.target.value)}
                      disabled={dangGoi !== null || dangLuu}
                      autoSize={{ minRows: 2, maxRows: 4 }}
                      count={{ show: true, max: DO_DAI_Y_TOI_DA, strategy: demKyTu }}
                    />
                  </Form.Item>
                );
              })}
              <Flex gap={8} wrap style={{ marginTop: 8 }}>
                <Button
                  htmlType="button"
                  type="primary"
                  icon={<CheckOutlined />}
                  loading={dangGoi === "duyet"}
                  disabled={khoaTaoVaDuyet || !hopLe || !canDuyet}
                  onClick={() => void duyet()}
                >
                  Duyệt và lưu
                </Button>
                {duLieu?.daDuyet && (
                  <Popconfirm
                    title="Gỡ 3 ý chính của bài này?"
                    description="App sẽ không hiện Hiểu nhanh nữa."
                    okText="Gỡ"
                    cancelText="Hủy"
                    okButtonProps={{ danger: true }}
                    disabled={khoaChung}
                    onConfirm={() => void goKhoiApp()}
                  >
                    <Button
                      htmlType="button"
                      danger
                      icon={<DeleteOutlined />}
                      loading={dangGoi === "go"}
                      disabled={khoaChung}
                    >
                      Gỡ khỏi App
                    </Button>
                  </Popconfirm>
                )}
              </Flex>
            </div>
          )}
        </Flex>
      </Card>
    </section>
  );
}
