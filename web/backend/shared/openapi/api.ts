import "server-only";
import { connection } from "next/server";
import { traVeLoi, xuLyLoiKhongLuongTruoc } from "@/backend/shared/phan-hoi";
import { apiDocsDangBat } from "@/backend/shared/openapi/bat-tat";
import { taoTaiLieuOpenApi } from "@/backend/shared/openapi/tong-hop";

/**
 * GET /api/openapi.json — tài liệu OpenAPI 3 cho trang /api-docs (Swagger UI).
 * Trả THẲNG tài liệu, không bọc { data }: Swagger UI và các công cụ OpenAPI (Redocly…)
 * đọc file này theo chuẩn OpenAPI, không hiểu khuôn { data } của dự án.
 */
export async function GET(): Promise<Response> {
  await connection(); // đọc BAT_API_DOCS lúc có request, không phải lúc build
  if (!apiDocsDangBat()) {
    return traVeLoi(404, "NOT_FOUND", "Không tìm thấy dữ liệu");
  }
  try {
    return Response.json(taoTaiLieuOpenApi());
  } catch (loi) {
    return xuLyLoiKhongLuongTruoc(loi); // vd. "Trùng mô tả API: GET /api/..." in ra terminal
  }
}
