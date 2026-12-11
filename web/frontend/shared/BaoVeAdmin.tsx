"use client";

// Chặn trang /admin/*: chỉ Admin đang hoạt động mới xem được.
// Ghi chú bảo mật: chặn ở trang Web chỉ để tiện dùng (không hiện giao diện cho người không có quyền);
// chốt chặn thật là yeuCauAdmin ở API (BR17) — mọi API Admin tự kiểm tra token và role.

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Flex, Result, Spin } from "antd";
import { goiApi, layToken, LoiApi, xoaToken } from "@/frontend/shared/goi-api";
import type { Profile } from "@/shared/kieu-du-lieu";
import { MAU } from "@/frontend/shared/giao-dien";
import { LogoTechNews } from "@/frontend/shared/TieuDeTrang";

const NguoiDungAdminContext = createContext<Profile | null>(null);

/** Profile của Admin đang đăng nhập (do BaoVeAdmin đọc 1 lần từ /api/me). Ngoài BaoVeAdmin → null. */
export function useNguoiDungAdmin(): Profile | null {
  return useContext(NguoiDungAdminContext);
}

type TrangThai = "dang-kiem-tra" | "loi-may-chu" | Profile;

export default function BaoVeAdmin({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [trangThai, setTrangThai] = useState<TrangThai>("dang-kiem-tra");
  // Chỉ kiểm tra 1 lần khi khung Admin được mở (dev chạy useEffect 2 lần → tránh gọi /api/me 2 lần)
  const daKiemTra = useRef(false);

  const veTrangDangNhap = useCallback(() => {
    xoaToken();
    router.replace("/login");
  }, [router]);

  const kiemTra = useCallback(async () => {
    if (!layToken()) {
      router.replace("/login");
      return;
    }
    try {
      const toi = await goiApi<Profile>("GET", "/api/me");
      if (toi.role === "admin" && toi.status === "active") setTrangThai(toi);
      else veTrangDangNhap(); // không phải Admin
    } catch (loi) {
      if (loi instanceof LoiApi && loi.maHttp === 401) return; // goiApi đã xóa token, chuyển /login
      if (loi instanceof LoiApi && loi.maHttp === 403) {
        veTrangDangNhap(); // ACCOUNT_LOCKED: tài khoản bị khóa (BR12)
        return;
      }
      setTrangThai("loi-may-chu"); // mất mạng / 500: không chuyển trang, cho bấm Thử lại
    }
  }, [router, veTrangDangNhap]);

  useEffect(() => {
    if (daKiemTra.current) return;
    daKiemTra.current = true;
    void kiemTra();
  }, [kiemTra]);

  function thuLai() {
    setTrangThai("dang-kiem-tra");
    void kiemTra();
  }

  if (trangThai === "dang-kiem-tra") {
    // Chưa hiện nội dung Admin cho tới khi biết chắc là Admin (không "nháy" trang rồi mới đá ra)
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100vh", background: MAU.nenTrang, padding: 16 }}>
        {/* Thẻ trắng không viền, bo 14, bóng nhẹ (theme Card — W-UI2) */}
        <Card variant="borderless" styles={{ body: { padding: "36px 48px" } }}>
          <Flex vertical align="center" gap={24}>
            <LogoTechNews coChu={22} />
            <Spin size="large" />
          </Flex>
        </Card>
      </Flex>
    );
  }
  if (trangThai === "loi-may-chu") {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100vh", background: MAU.nenTrang, padding: 16 }}>
        <Card variant="borderless">
          <Result
            status="error"
            title="Không kết nối được máy chủ"
            subTitle="Kiểm tra kết nối mạng hoặc máy chủ, rồi thử lại."
            extra={
              <Button type="primary" onClick={thuLai}>
                Thử lại
              </Button>
            }
          />
        </Card>
      </Flex>
    );
  }
  return <NguoiDungAdminContext.Provider value={trangThai}>{children}</NguoiDungAdminContext.Provider>;
}
