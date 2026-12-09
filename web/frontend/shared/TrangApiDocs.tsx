"use client";

import { useEffect, useRef, useState } from "react";

// Trang /api-docs: Swagger UI đọc tài liệu từ GET /api/openapi.json.
// Chỉ dùng khi phát triển; không nằm trong khung Admin, không cần đăng nhập.
// JS + CSS của Swagger chỉ nạp khi mở trang này (trong useEffect) nên không ảnh hưởng /admin.

export default function TrangApiDocs() {
  const khungSwagger = useRef<HTMLDivElement>(null);
  const [loi, setLoi] = useState<string | null>(null);

  useEffect(() => {
    let daRoiTrang = false;

    async function napSwagger() {
      await import("swagger-ui-dist/swagger-ui.css");
      const { SwaggerUIBundle } = await import("swagger-ui-dist");
      if (daRoiTrang || !khungSwagger.current) return;
      SwaggerUIBundle({
        domNode: khungSwagger.current,
        url: "/api/openapi.json",
        persistAuthorization: true, // giữ token đã Authorize khi F5
        docExpansion: "list",
      });
    }

    napSwagger().catch(() => setLoi("Không tải được Swagger UI. Kiểm tra npm run dev và tải lại trang."));
    return () => {
      daRoiTrang = true;
    };
  }, []);

  return (
    <div style={{ background: "#fff", minHeight: "100vh", fontFamily: "sans-serif" }}>
      <h1 style={{ margin: 0, padding: "16px 20px", fontSize: 20, borderBottom: "1px solid #eee" }}>
        TechNews 2 – Tài liệu API (chỉ dùng khi phát triển)
      </h1>
      {loi && <p style={{ padding: "0 20px", color: "#cf1322" }}>{loi}</p>}
      <div ref={khungSwagger} />
    </div>
  );
}
