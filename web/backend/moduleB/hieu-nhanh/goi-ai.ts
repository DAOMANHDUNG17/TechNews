import "server-only";

// Nơi DUY NHẤT gọi AI. File này không biết gì về bài viết hay 3 ý chính, khung chat hỏi AI dùng lại được.
// Gọi theo chuẩn "chat/completions" của OpenAI nên đổi nhà cung cấp / mô hình riêng chỉ cần đổi biến môi trường:
//   AI_BASE_URL, AI_MODEL, AI_API_KEY              bắt buộc
//   AI_MODEL_DU_PHONG, AI_REASONING_EFFORT         tùy chọn
// Biến được đọc trong hàm (không đọc lúc nạp file) để npm run build không cần .env.
// Log chỉ có mã HTTP và câu lỗi của nhà cung cấp; KHÔNG ghi key, header hay nội dung gửi đi.

/** Tổng thời gian chờ, tính chung cho cả lần gọi lại. */
const THOI_GIAN_CHO_MS = 25_000;
/** Có mô hình dự phòng thì chỉ chờ mô hình chính tới mức này, để còn thời gian cho dự phòng. */
const CHO_MO_HINH_CHINH_MS = 10_000;
/** Nghỉ trước khi gọi lại cùng mô hình. */
const NGHI_TRUOC_KHI_GOI_LAI_MS = 1000;
const DO_DAI_CAU_LOI = 300;
/** Mã tự đặt khi không có phản hồi HTTP: mất kết nối hoặc quá thời gian. */
const KHONG_CO_PHAN_HOI = 0;

export type LoaiLoiAI = "thieu_cau_hinh" | "het_luot" | "qua_tai" | "loi";

export class LoiAI extends Error {
  readonly loai: LoaiLoiAI;
  constructor(loai: LoaiLoiAI) {
    super(`Lỗi AI: ${loai}`);
    this.name = "LoiAI";
    this.loai = loai;
  }
}

export type TinNhanAI = { vaiTro: "nguoi_dung" | "ai"; chu: string };

export type YeuCauAI = {
  /** Lời dặn (tin nhắn system). */
  loiDan: string;
  tinNhan: TinNhanAI[];
  /** Bắt AI trả JSON theo khuôn (JSON Schema). Nơi gọi vẫn phải tự kiểm tra kết quả. */
  khuonJson?: { ten: string; khuon: Record<string, unknown> };
};

type CauHinh = { diaChi: string; key: string; moHinh: string; moHinhDuPhong: string; mucSuyNghi: string };

function docCauHinh(): CauHinh {
  const doc = (ten: string) => process.env[ten]?.trim() ?? "";
  const thieu = ["AI_BASE_URL", "AI_MODEL", "AI_API_KEY"].filter((ten) => !doc(ten));
  if (thieu.length > 0) {
    console.error(`[AI] Thiếu biến môi trường: ${thieu.join(", ")}`);
    throw new LoiAI("thieu_cau_hinh");
  }
  return {
    diaChi: doc("AI_BASE_URL").replace(/\/+$/, ""),
    key: doc("AI_API_KEY"),
    moHinh: doc("AI_MODEL"),
    moHinhDuPhong: doc("AI_MODEL_DU_PHONG"),
    mucSuyNghi: doc("AI_REASONING_EFFORT"),
  };
}

/** Lấy câu lỗi trong { error: { message } } (Gemini bọc thêm 1 mảng); không đọc được thì lấy nguyên văn. */
function rutGonCauLoi(than: string, key: string): string {
  let cau = than;
  try {
    const json = JSON.parse(than);
    const thongBao = (Array.isArray(json) ? json[0] : json)?.error?.message;
    if (typeof thongBao === "string") cau = thongBao;
  } catch {
    // Không phải JSON → giữ nguyên văn
  }
  // Có nhà cung cấp nhắc lại key trong câu lỗi → che trước khi ghi log
  return cau.replaceAll(key, "***").slice(0, DO_DAI_CAU_LOI);
}

/** Câu trả lời hợp lệ: có chữ và AI đã viết xong (finish_reason = stop). */
function docCauTraLoi(than: string): string {
  let luaChon: { finish_reason?: unknown; message?: { content?: unknown } } | undefined;
  try {
    luaChon = JSON.parse(than)?.choices?.[0];
  } catch {
    console.error("[AI] Phản hồi không phải JSON");
    throw new LoiAI("loi");
  }
  const chu = luaChon?.message?.content;
  if (luaChon?.finish_reason !== "stop" || typeof chu !== "string" || !chu.trim()) {
    console.error(`[AI] Phản hồi rỗng hoặc chưa viết xong (finish_reason: ${String(luaChon?.finish_reason)})`);
    throw new LoiAI("loi");
  }
  return chu.trim();
}

/** Gọi AI, trả câu trả lời (đã trim). Mọi trường hợp không có câu trả lời dùng được → ném LoiAI. */
export async function goiAI({ loiDan, tinNhan, khuonJson }: YeuCauAI): Promise<string> {
  const { diaChi, key, moHinh, moHinhDuPhong, mucSuyNghi } = docCauHinh();
  const hetTongThoiGian = AbortSignal.timeout(THOI_GIAN_CHO_MS);

  // Không gửi max_tokens: mô hình có bước suy nghĩ dễ bị cắt giữa chừng
  const noiDungChung = {
    messages: [
      { role: "system", content: loiDan },
      ...tinNhan.map((tin) => ({ role: tin.vaiTro === "ai" ? "assistant" : "user", content: tin.chu })),
    ],
    ...(mucSuyNghi && { reasoning_effort: mucSuyNghi }),
    ...(khuonJson && {
      response_format: {
        type: "json_schema",
        json_schema: { name: khuonJson.ten, strict: true, schema: khuonJson.khuon },
      },
    }),
  };

  const goiMotLan = async (model: string, tinHieuDung: AbortSignal): Promise<{ maHttp: number; than: string }> => {
    try {
      const phanHoi = await fetch(`${diaChi}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, ...noiDungChung }),
        cache: "no-store",
        signal: tinHieuDung,
      });
      const than = await phanHoi.text();
      if (!phanHoi.ok) console.error(`[AI] HTTP ${phanHoi.status}: ${rutGonCauLoi(than, key)}`);
      return { maHttp: phanHoi.status, than };
    } catch (loi) {
      // Mất mạng hoặc quá thời gian. Chỉ ghi tên lỗi: câu lỗi của fetch có thể chứa header
      console.error(`[AI] Không gọi được: ${loi instanceof Error ? loi.name : "không rõ"}`);
      return { maHttp: KHONG_CO_PHAN_HOI, than: "" };
    }
  };

  let ketQua: { maHttp: number; than: string };
  if (moHinhDuPhong) {
    // Mô hình chính bị treo, mất kết nối, hết lượt (429) hoặc quá tải (503)
    // → gọi dự phòng đúng 1 lần, trong phần thời gian còn lại
    const hetGioMoHinhChinh = AbortSignal.timeout(CHO_MO_HINH_CHINH_MS);
    ketQua = await goiMotLan(moHinh, AbortSignal.any([hetTongThoiGian, hetGioMoHinhChinh]));
    if ([KHONG_CO_PHAN_HOI, 429, 503].includes(ketQua.maHttp)) {
      ketQua = await goiMotLan(moHinhDuPhong, hetTongThoiGian);
    }
  } else {
    // Không có dự phòng: chỉ gọi lại khi quá tải (503). Hết lượt thì gọi lại cũng vô ích.
    ketQua = await goiMotLan(moHinh, hetTongThoiGian);
    if (ketQua.maHttp === 503) {
      await new Promise((xong) => setTimeout(xong, NGHI_TRUOC_KHI_GOI_LAI_MS));
      ketQua = await goiMotLan(moHinh, hetTongThoiGian);
    }
  }

  if (ketQua.maHttp === 429) throw new LoiAI("het_luot");
  if (ketQua.maHttp === 503) throw new LoiAI("qua_tai");
  if (ketQua.maHttp < 200 || ketQua.maHttp > 299) throw new LoiAI("loi");
  return docCauTraLoi(ketQua.than);
}
