"use client";

// Trang /login của Website Admin (C04). Dùng chung API POST /api/auth/login với App Android;
// tài khoản không phải admin thì báo lỗi và KHÔNG lưu token (design.md mục 2).
// Giao diện: đầu trang trắng, dải ảnh 3D (CanhDangNhap) có khung đăng nhập đè lên, chân trang.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Form, Input, Popover, theme } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { goiApi, layToken, LoiApi, luuToken, xoaToken } from "@/frontend/shared/goi-api";
import type { KetQuaDangNhap, Profile } from "@/shared/kieu-du-lieu";
import { MAU } from "@/frontend/shared/giao-dien";
import { LogoTechNews } from "@/frontend/shared/TieuDeTrang";
import CanhDangNhap from "./CanhDangNhap";
import kieu from "./dang-nhap.module.css";

type DuLieuForm = { email: string; password: string };

/** Link tải APK bản mới nhất (GitHub Release, giống README). */
const LINK_TAI_APK = "https://github.com/DAOMANHDUNG17/TechNews/releases/latest/download/TechNews.apk";

export default function TrangDangNhap() {
  const router = useRouter();
  const { token } = theme.useToken();
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const daKiemTra = useRef(false);

  // Đã đăng nhập Admin rồi → vào thẳng /admin, không bắt đăng nhập lại.
  useEffect(() => {
    if (daKiemTra.current || !layToken()) return;
    daKiemTra.current = true;
    goiApi<Profile>("GET", "/api/me")
      .then((toi) => {
        if (toi.role === "admin" && toi.status === "active") router.replace("/admin");
        else xoaToken();
      })
      .catch((loiApi) => {
        // 401: goiApi đã xóa token (đang ở /login nên không chuyển trang). 403 khóa: xóa token.
        // Mất mạng: giữ nguyên, người dùng vẫn đăng nhập lại được.
        if (loiApi instanceof LoiApi && loiApi.maHttp === 403) xoaToken();
      });
  }, [router]);

  async function dangNhap({ email, password }: DuLieuForm) {
    setDangGui(true);
    setLoi(null);
    try {
      const ketQua = await goiApi<KetQuaDangNhap>("POST", "/api/auth/login", { email, password });
      if (ketQua.user.role !== "admin") {
        setLoi("Tài khoản không có quyền quản trị"); // không lưu token
        return;
      }
      luuToken(ketQua.access_token);
      router.replace("/admin");
    } catch (loiApi) {
      // 400 / 401 / 403 ACCOUNT_LOCKED / 500 / mất mạng: hiện câu tiếng Việt từ goiApi
      setLoi(loiApi instanceof LoiApi ? loiApi.message : "Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setDangGui(false);
    }
  }

  // Màu và phông theme cho dang-nhap.module.css (file CSS không tự ghi mã màu)
  const bienMau = {
    "--phong-chu": token.fontFamily,
    "--mau-chinh": token.colorPrimary,
    "--mau-chu": token.colorText,
    "--mau-chu-phu": token.colorTextSecondary,
    "--mau-trang": MAU.trang,
    "--mau-nen": MAU.nenTrang,
    "--mau-vien": MAU.vien,
  } as CSSProperties;

  return (
    <div className={kieu.trang} style={bienMau}>
      {/* Đầu trang: logo | tiêu đề, bên phải "Bạn cần giúp đỡ?" */}
      <header className={kieu.dauTrang}>
        <div className={kieu.dauTrangTrong}>
          <LogoTechNews coChu={22} />
          <span className={kieu.vach} />
          <span className={kieu.tieuDeDau}>Đăng nhập quản trị</span>
          <Popover
            trigger="click"
            placement="bottomRight"
            title="Bạn cần giúp đỡ?"
            content={
              <p className={kieu.noiDungGiupDo}>
                Tài khoản quản trị do nhóm trưởng cấp. Nếu quên mật khẩu hoặc tài khoản bị khóa, hãy liên hệ nhóm
                trưởng.
              </p>
            }
          >
            <button type="button" className={kieu.giupDo}>
              Bạn cần giúp đỡ?
            </button>
          </Popover>
        </div>
      </header>

      {/* Dải ảnh 3D, khung đăng nhập đè lên bên trái */}
      <main className={kieu.vungAnh}>
        <CanhDangNhap />
        <div className={kieu.khungTrong}>
          <section className={kieu.theDangNhap} aria-labelledby="tieu-de-dang-nhap">
            <h1 id="tieu-de-dang-nhap" className={kieu.tieuDeThe}>
              Đăng nhập
            </h1>
            <p className={kieu.moTaThe}>Dành cho tài khoản quản trị TechNews</p>
            <Form<DuLieuForm>
              layout="vertical"
              size="large"
              onFinish={dangNhap}
              onValuesChange={() => setLoi(null)}
              requiredMark={false}
              disabled={dangGui}
            >
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: "Vui lòng nhập email" },
                  { type: "email", message: "Email không đúng định dạng" },
                ]}
              >
                <Input prefix={<MailOutlined />} placeholder="Email" aria-label="Email" autoComplete="username" autoFocus />
              </Form.Item>
              <Form.Item name="password" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}>
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="Mật khẩu"
                  aria-label="Mật khẩu"
                  autoComplete="current-password"
                />
              </Form.Item>
              {loi && <Alert type="error" showIcon title={loi} style={{ marginBottom: 16 }} />}
              <Button type="primary" htmlType="submit" block loading={dangGui} className={kieu.nutDangNhap}>
                Đăng nhập
              </Button>
            </Form>
            <p className={kieu.ghiChuThe}>Chưa có tài khoản? Liên hệ quản trị viên để được cấp.</p>
          </section>
        </div>
      </main>

      {/* Chân trang */}
      <footer className={kieu.chanTrang}>
        <div className={kieu.chanTrangTrong}>
          <nav className={kieu.lienKet} aria-label="Liên kết">
            <Link href="/api-docs">Tài liệu API</Link>
            <a href={LINK_TAI_APK} target="_blank" rel="noopener noreferrer">
              Tải App Android
            </a>
          </nav>
          <div className={kieu.banQuyen}>© 2026 TechNews · Bài tập lớn Lập trình ứng dụng di động</div>
        </div>
      </footer>
    </div>
  );
}
