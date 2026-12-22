import "server-only";

// Dữ liệu cố định của Thời tiết (BR19): danh sách thành phố và câu mô tả mã thời tiết WMO.
// Thêm thành phố chỉ cần thêm 1 dòng vào THANH_PHO (giữ thứ tự hiển thị trên App).

export type ThanhPho = { code: string; name: string; viDo: number; kinhDo: number };

/** 6 thành phố được chọn, mặc định Hà Nội (phần tử đầu). */
export const THANH_PHO: ThanhPho[] = [
  { code: "ha-noi", name: "Hà Nội", viDo: 21.0285, kinhDo: 105.8542 },
  { code: "hai-phong", name: "Hải Phòng", viDo: 20.8449, kinhDo: 106.6881 },
  { code: "hue", name: "Huế", viDo: 16.4637, kinhDo: 107.5909 },
  { code: "da-nang", name: "Đà Nẵng", viDo: 16.0544, kinhDo: 108.2022 },
  { code: "ho-chi-minh", name: "TP. Hồ Chí Minh", viDo: 10.8231, kinhDo: 106.6297 },
  { code: "can-tho", name: "Cần Thơ", viDo: 10.0452, kinhDo: 105.7469 },
];

export const MA_THANH_PHO_MAC_DINH = "ha-noi";

/** Mã thời tiết WMO (Open-Meteo trả về) → câu tiếng Việt. */
const MO_TA_WMO: Record<number, string> = {
  0: "Trời quang",
  1: "Ít mây",
  2: "Có mây",
  3: "Nhiều mây",
  45: "Sương mù",
  48: "Sương mù",
  51: "Mưa phùn",
  53: "Mưa phùn",
  55: "Mưa phùn",
  56: "Mưa phùn lạnh",
  57: "Mưa phùn lạnh",
  61: "Mưa nhỏ",
  63: "Mưa vừa",
  65: "Mưa to",
  66: "Mưa lạnh",
  67: "Mưa lạnh",
  71: "Có tuyết",
  73: "Có tuyết",
  75: "Có tuyết",
  77: "Có tuyết",
  80: "Mưa rào",
  81: "Mưa rào",
  82: "Mưa rào mạnh",
  85: "Mưa tuyết",
  86: "Mưa tuyết",
  95: "Dông",
  96: "Dông kèm mưa đá",
  99: "Dông kèm mưa đá",
};

export function moTaThoiTiet(ma: number): string {
  return MO_TA_WMO[ma] ?? "Không rõ";
}
