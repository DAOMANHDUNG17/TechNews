"use client";

// Trang /login của Website Admin (C04). Dùng chung API POST /api/auth/login với App Android;
// tài khoản không phải admin thì báo lỗi và KHÔNG lưu token (design.md mục 2).

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Form, Input } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { goiApi, layToken, LoiApi, luuToken, xoaToken } from "@/frontend/shared/goi-api";
import type { KetQuaDangNhap, Profile } from "@/shared/kieu-du-lieu";

type DuLieuForm = { email: string; password: string };

export default function TrangDangNhap() {
  const router = useRouter();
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

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f5f5",
        padding: 16,
      }}
    >
      <Card title="Đăng nhập quản trị TechNews" style={{ width: "100%", maxWidth: 400 }}>
        <Form<DuLieuForm>
          layout="vertical"
          onFinish={dangNhap}
          onValuesChange={() => setLoi(null)}
          requiredMark={false}
          disabled={dangGui}
        >
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Vui lòng nhập email" },
              { type: "email", message: "Email không đúng định dạng" },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="admin@technews.test" autoComplete="username" autoFocus />
          </Form.Item>
          <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, message: "Vui lòng nhập mật khẩu" }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          {loi && <Alert type="error" showIcon title={loi}style={{ marginBottom: 16 }} />}
          <Button type="primary" htmlType="submit" block loading={dangGui}>
            Đăng nhập
          </Button>
        </Form>
      </Card>
    </div>
  );
}
