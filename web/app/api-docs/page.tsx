import { notFound } from "next/navigation";
import { connection } from "next/server";
import TrangApiDocs from "@/frontend/shared/TrangApiDocs";

// /api-docs chỉ bật khi dev, hoặc production có BAT_API_DOCS=true (giống backend/shared/openapi/bat-tat.ts).
// connection() → đọc biến môi trường lúc có request, không phải lúc build.
export default async function Page() {
  await connection();
  if (process.env.NODE_ENV === "production" && process.env.BAT_API_DOCS !== "true") notFound();
  return <TrangApiDocs />;
}
