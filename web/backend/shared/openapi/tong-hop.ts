import "server-only";
import { duongDanChung, TAG_CHUNG, thongTinChung, type MoTaDuongDan } from "@/backend/shared/openapi/chung";
// Ngoại lệ duy nhất: shared import module, vì tài liệu Swagger phải gộp mô tả của cả 3 module vào 1 file.
import { duongDanModuleA, TAG_MODULE_A } from "@/backend/moduleA/openapi";
import { duongDanModuleB, TAG_MODULE_B } from "@/backend/moduleB/openapi";
import { duongDanModuleC, TAG_MODULE_C } from "@/backend/moduleC/openapi";

/**
 * Gộp nhiều nhóm đường dẫn thành 1. Cùng path + cùng method khai báo 2 lần → ném lỗi
 * "Trùng mô tả API: GET /api/..." (thường do 2 module cùng mô tả 1 API).
 */
function gopDuongDan(...cacNhom: MoTaDuongDan[]): MoTaDuongDan {
  const ketQua: MoTaDuongDan = {};
  for (const nhom of cacNhom) {
    for (const [duongDan, cacPhuongThuc] of Object.entries(nhom)) {
      const daCo = (ketQua[duongDan] ??= {});
      for (const [phuongThuc, moTa] of Object.entries(cacPhuongThuc)) {
        const ten = phuongThuc as keyof typeof daCo;
        if (daCo[ten]) {
          throw new Error(`Trùng mô tả API: ${phuongThuc.toUpperCase()} ${duongDan}`);
        }
        daCo[ten] = moTa;
      }
    }
  }
  return ketQua;
}

/** Tạo toàn bộ tài liệu OpenAPI 3 (chung + module A, B, C). */
export function taoTaiLieuOpenApi() {
  return {
    ...thongTinChung,
    tags: [
      { name: TAG_CHUNG, description: "API dùng chung (kiểm tra hệ thống)" },
      { name: TAG_MODULE_A, description: "Tin tức công khai, danh mục, bảng bài Admin, thống kê" },
      { name: TAG_MODULE_B, description: "Chi tiết bài, soạn/sửa bài, trạng thái bài, bài đã lưu" },
      { name: TAG_MODULE_C, description: "Đăng nhập, tài khoản, phản hồi, quản lý tài khoản" },
    ],
    paths: gopDuongDan(duongDanChung, duongDanModuleA, duongDanModuleB, duongDanModuleC),
  };
}
