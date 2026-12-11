// Giao diện Website Admin (W-UI): tông mận dịu – trắng (bản A Dũng chọn).
// ĐÂY LÀ CHỖ DUY NHẤT khai báo màu. Trang trong module không tự ghi mã màu:
// dùng theme.useToken() (vd. token.colorPrimary) hoặc MAU dưới đây nếu thật cần.
// THEME_TECHNEWS là object thường (không dùng algorithm/hàm) vì app/layout.tsx là Server Component.

import type { ThemeConfig } from "antd";

export const MAU = {
  /** Màu chính (mận dịu): nút chính, link, số liệu, mục menu đang chọn. */
  chinh: "#9D3B56",
  /** Hồng rất nhạt: nền mục menu đang chọn, khối nhấn nhẹ. */
  chinhNhat: "#F6E9ED",
  /** Hồng nhạt hơn nữa: nền khi rê chuột lên mục menu. */
  chinhRatNhat: "#FBF4F6",
  /** Nền vùng nội dung (xám hồng rất nhạt). */
  nenTrang: "#F7F5F6",
  /** Trắng: menu trái, header, khối nội dung. */
  trang: "#FFFFFF",
  /** Đỏ cam: nút nguy hiểm (Xóa, Ẩn bài) — khác hẳn màu chính để không bấm nhầm. */
  nguyHiem: "#D4380D",
  /** Chữ xám đậm trên nền trắng (nút thu gọn menu). */
  chuXamDam: "rgba(0, 0, 0, 0.65)",
  /** Viền rất nhạt: header, menu trái (W-UI2). */
  vien: "#EFE7EA",
  /** Chữ nhãn nhóm menu (TỔNG QUAN, NỘI DUNG...). */
  chuNhom: "#A59BA0",
  /** Sọc chéo trang trí trên thẻ chào (màu chính, mờ ~13%). */
  socTrangTri: "rgba(157, 59, 86, 0.13)",
} as const;

/** Bóng nhẹ của thẻ trắng (kiểu S-Link, W-UI2). */
export const BONG_THE = "0 1px 2px rgba(60,20,35,0.04), 0 4px 16px rgba(60,20,35,0.06)";

export const THEME_TECHNEWS: ThemeConfig = {
  token: {
    colorPrimary: MAU.chinh,
    colorLink: MAU.chinh,
    colorError: MAU.nguyHiem,
    colorBgLayout: MAU.nenTrang,
    borderRadius: 8,
    borderRadiusLG: 14,
  },
  components: {
    Layout: {
      siderBg: MAU.trang,
      lightSiderBg: MAU.trang,
      triggerBg: MAU.trang,
      lightTriggerBg: MAU.trang,
      triggerColor: MAU.chuXamDam,
      lightTriggerColor: MAU.chuXamDam,
      headerBg: MAU.trang,
      headerPadding: "0 24px",
    },
    Menu: {
      itemBg: "transparent",
      itemSelectedBg: MAU.chinhNhat,
      itemSelectedColor: MAU.chinh,
      itemHoverBg: MAU.chinhRatNhat,
      itemActiveBg: MAU.chinhNhat,
      itemHeight: 46,
      itemBorderRadius: 10,
      iconSize: 17,
      fontSize: 15,
      groupTitleColor: MAU.chuNhom,
    },
    Card: {
      boxShadowTertiary: BONG_THE,
    },
    Table: {
      headerBg: MAU.chinhRatNhat,
      headerSplitColor: "transparent",
    },
  },
};
