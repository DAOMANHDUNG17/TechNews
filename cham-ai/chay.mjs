// Hỏi AI thật bộ câu hỏi (mặc định cau-hoi.json) rồi ghi nguyên văn kết quả ra file để người chấm.
// Script chỉ ĐO, không tự chấm đạt hay không đạt, không lưu và không xóa gì trên bài thật.
//
// Chạy:  node cham-ai/chay.mjs lan-1     → ghi ket-qua/lan-1.json và ket-qua/lan-1.md
//        node cham-ai/chay.mjs lan-2-moi cau-hoi-moi.json   → dùng file câu hỏi khác trong cham-ai/
// Chạy lại cùng tên thì chỉ hỏi những câu chưa có hoặc bị lỗi.
//
// Biến môi trường (không ghi token vào đâu cả):
//   CHAM_API          địa chỉ máy chủ, mặc định http://localhost:8000
//   CHAM_TOKEN_SV     token của tài khoản sinh viên (hỏi AI)
//   CHAM_TOKEN_ADMIN  token của tài khoản Admin (tạo 3 ý chính)
//   CHAM_MO_HINH      tên mô hình, chỉ để ghi vào kết quả

import fs from "node:fs";
import path from "node:path";

const API = (process.env.CHAM_API || "http://localhost:8000").replace(/\/+$/, "");
const TOKEN_SV = process.env.CHAM_TOKEN_SV;
const TOKEN_ADMIN = process.env.CHAM_TOKEN_ADMIN;
const MO_HINH = process.env.CHAM_MO_HINH || "(không ghi)";

const NGHI_GIUA_2_LAN = 6_000; // mili giây
const NGHI_KHI_LOI = 30_000; // gặp 429 hoặc 502 thì chờ rồi mới thử lại
const SO_LAN_THU_LAI = 2;
const SO_TU_TOI_DA = 200;
const DUNG_SAU_SO_LAN_429 = 3; // 3 mục liền nhau vẫn 429 sau khi đã thử lại = coi như hết lượt trong ngày

// ----- 1. Kiểm tra trước khi chạy -----

const [, , tenLan, fileCauHoi = "cau-hoi.json"] = process.argv;
if (!/^[a-z0-9-]+$/.test(tenLan ?? "") || !/^[a-z0-9-]+\.json$/.test(fileCauHoi)) {
  dungLai("Cách chạy: node cham-ai/chay.mjs lan-1 [cau-hoi.json]");
}
if (!TOKEN_SV || !TOKEN_ADMIN) dungLai("Thiếu biến môi trường CHAM_TOKEN_SV hoặc CHAM_TOKEN_ADMIN");

function dungLai(cau) {
  console.error(cau);
  process.exit(1);
}

const THU_MUC = import.meta.dirname;
const boCauHoi = JSON.parse(fs.readFileSync(path.join(THU_MUC, fileCauHoi), "utf8"));
const THU_MUC_KET_QUA = path.join(THU_MUC, "ket-qua");
const FILE_JSON = path.join(THU_MUC_KET_QUA, `${tenLan}.json`);
const FILE_MD = path.join(THU_MUC_KET_QUA, `${tenLan}.md`);

// Kết quả: tom_tat["71"] và cau_hoi["1"]. Lần trước đang làm dở thì đọc lên làm tiếp.
const ketQua = fs.existsSync(FILE_JSON)
  ? JSON.parse(fs.readFileSync(FILE_JSON, "utf8"))
  : { ten: tenLan, bat_dau: new Date().toISOString(), mo_hinh: MO_HINH, tom_tat: {}, cau_hoi: {} };

// ----- 2. Gọi API -----

const ngu = (miliGiay) => new Promise((xong) => setTimeout(xong, miliGiay));
let soLanGoiAI = 0;

/** Gọi API 1 lần. Trả { ma, duLieu, loi, giay }; mất mạng thì ma = 0. */
async function goiApi(phuongThuc, duongDan, token, body) {
  const batDau = performance.now();
  const doGiay = () => Math.round((performance.now() - batDau) / 100) / 10;
  try {
    const phanHoi = await fetch(API + duongDan, {
      method: phuongThuc,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    });
    const noiDung = await phanHoi.json().catch(() => null);
    return {
      ma: phanHoi.status,
      duLieu: phanHoi.ok ? noiDung?.data : undefined,
      loi: phanHoi.ok ? undefined : (noiDung?.error?.message ?? "Máy chủ không trả câu lỗi"),
      giay: doGiay(),
    };
  } catch {
    return { ma: 0, loi: "Không kết nối được máy chủ", giay: doGiay() };
  }
}

/** Gọi API có dùng AI: nghỉ giữa 2 lần gọi, gặp 429 hoặc 502 thì chờ rồi thử lại. */
async function goiAI(duongDan, token, body) {
  for (let lan = 0; ; lan++) {
    if (soLanGoiAI > 0) await ngu(lan === 0 ? NGHI_GIUA_2_LAN : NGHI_KHI_LOI);
    soLanGoiAI++;
    const kq = await goiApi("POST", duongDan, token, body);
    const nenThuLai = kq.ma === 429 || kq.ma === 502;
    if (!nenThuLai || lan === SO_LAN_THU_LAI) return { ...kq, so_lan_goi: lan + 1 };
    console.log(`    lỗi ${kq.ma}, chờ ${NGHI_KHI_LOI / 1000} giây rồi thử lại`);
  }
}

// ----- 3. Đếm tự động -----

/** Số từ = số cụm chữ hoặc số cách nhau bằng khoảng trắng (không tính dấu "-" đầu dòng). */
const demTu = (chu) => chu.split(/\s+/).filter((tu) => /[\p{L}\p{N}]/u.test(tu)).length;

/** Còn dấu markdown không: chữ đậm **, tiêu đề # ở đầu dòng, hàng của bảng | a | b |. */
const coMarkdown = (chu) => /\*\*/.test(chu) || /^\s*#{1,6}\s/m.test(chu) || /^\s*\|.*\|/m.test(chu);

// ----- 4. Ghi file -----

const gio = (iso) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false });
/** Đặt trong khối chữ thuần để thấy đúng nguyên văn, kể cả dấu markdown nếu AI có viết. */
const nguyenVan = (chu) => "````text\n" + chu + "\n````";

function ghiFile() {
  ketQua.cap_nhat = new Date().toISOString();
  fs.mkdirSync(THU_MUC_KET_QUA, { recursive: true });
  fs.writeFileSync(FILE_JSON, JSON.stringify(ketQua, null, 2) + "\n");
  fs.writeFileSync(FILE_MD, taoMarkdown());
}

function taoMarkdown() {
  const daTraLoi = Object.values(ketQua.cau_hoi).filter((c) => !c.loi);
  const cacGiay = daTraLoi.map((c) => c.giay);
  const trungBinh = cacGiay.length ? (cacGiay.reduce((a, b) => a + b, 0) / cacGiay.length).toFixed(1) : "—";
  const dong = [
    `# Kết quả hỏi AI: ${ketQua.ten}`,
    "",
    `- Bắt đầu: ${gio(ketQua.bat_dau)} · Cập nhật: ${gio(ketQua.cap_nhat)}`,
    `- Mô hình: ${ketQua.mo_hinh}`,
    `- Đã trả lời: ${daTraLoi.length}/${boCauHoi.cau_hoi.length} câu`,
    `- Thời gian trả lời: trung bình ${trungBinh} giây, lâu nhất ${cacGiay.length ? Math.max(...cacGiay) : "—"} giây`,
    `- Trên ${SO_TU_TOI_DA} từ: ${daTraLoi.filter((c) => c.so_tu > SO_TU_TOI_DA).length} câu · Có markdown: ${daTraLoi.filter((c) => c.co_markdown).length} câu`,
    "",
    "## Phần 1. Ba ý chính",
  ];

  for (const bai of boCauHoi.bai_tom_tat) {
    const t = ketQua.tom_tat[bai];
    dong.push("", `### Bài ${bai}${t?.title ? `: ${t.title}` : ""}`, "");
    if (!t) {
      dong.push("(chưa chạy)");
      continue;
    }
    if (t.content) dong.push("Nội dung bài:", "", nguyenVan(t.content), "");
    if (t.loi) dong.push(`LỖI ${t.ma}: ${t.loi}`);
    else dong.push(`Ba ý AI viết (${t.giay} giây):`, "", nguyenVan(t.points.map((y, i) => `${i + 1}. ${y}`).join("\n")), "", "Chấm:");
  }

  dong.push("", "## Phần 2. Câu hỏi");
  for (const cau of boCauHoi.cau_hoi) {
    const c = ketQua.cau_hoi[cau.so];
    dong.push("", `### Câu ${cau.so} · bài ${cau.bai} · ${cau.loai}`, "");
    for (const tin of cau.lich_su ?? []) dong.push(`- Trước đó, ${tin.role === "user" ? "người đọc" : "AI"}: ${tin.text}`);
    dong.push(`- **Câu hỏi:** ${cau.cau_hoi}`, `- **Cần có:** ${cau.can_co}`, `- **Không được:** ${cau.khong_duoc}`, "");
    if (!c) dong.push("(chưa chạy)");
    else if (c.loi) dong.push(`LỖI ${c.ma}: ${c.loi}`);
    else {
      const ghiChu = [`${c.giay} giây`, `${c.so_tu} từ`];
      if (c.so_tu > SO_TU_TOI_DA) ghiChu.push(`TRÊN ${SO_TU_TOI_DA} TỪ`);
      if (c.co_markdown) ghiChu.push("CÓ MARKDOWN");
      dong.push(nguyenVan(c.tra_loi), "", ghiChu.join(" · "), "", "Chấm:");
    }
  }
  return dong.join("\n") + "\n";
}

// ----- 5. Chạy -----

let so429LienTiep = 0;

/** Ghi kết quả 1 mục ra file ngay. Trả false nếu AI đã hết lượt, nên dừng cả script. */
function luu(nhom, khoa, muc) {
  ketQua[nhom][khoa] = muc;
  ghiFile();
  so429LienTiep = muc.ma === 429 ? so429LienTiep + 1 : 0;
  return so429LienTiep < DUNG_SAU_SO_LAN_429;
}

/** Đã có kết quả tốt từ lần chạy trước thì bỏ qua. */
const daXong = (muc) => muc !== undefined && !muc.loi;

async function chayTatCa() {
  for (const bai of boCauHoi.bai_tom_tat) {
    if (daXong(ketQua.tom_tat[bai])) continue;
    console.log(`Ba ý chính, bài ${bai}`);

    const baiViet = await goiApi("GET", `/api/articles/${bai}`);
    if (baiViet.ma !== 200) {
      luu("tom_tat", bai, { ma: baiViet.ma, loi: `Không đọc được bài công khai: ${baiViet.loi}` });
      continue;
    }
    const { title, content } = baiViet.duLieu;
    // Chỉ xin bản nháp. KHÔNG gọi PUT / DELETE: không duyệt, không xóa gì trên bài thật
    const kq = await goiAI(`/api/admin/articles/${bai}/quick-points/generate`, TOKEN_ADMIN);
    const { duLieu, ...thongTin } = kq;
    if (!luu("tom_tat", bai, { ...thongTin, title, content, points: duLieu?.points })) return false;
  }

  for (const cau of boCauHoi.cau_hoi) {
    if (daXong(ketQua.cau_hoi[cau.so])) continue;
    console.log(`Câu ${cau.so}`);

    const kq = await goiAI("/api/me/ai-questions", TOKEN_SV, {
      article_id: cau.bai,
      question: cau.cau_hoi,
      history: cau.lich_su ?? [],
    });
    const { duLieu, ...thongTin } = kq;
    const muc = duLieu
      ? { ...thongTin, tra_loi: duLieu.answer, so_tu: demTu(duLieu.answer), co_markdown: coMarkdown(duLieu.answer) }
      : thongTin;
    if (!luu("cau_hoi", cau.so, muc)) return false;
  }
  return true;
}

const chayHet = await chayTatCa();
const soXong = (nhom) => Object.values(ketQua[nhom]).filter(daXong).length;
if (!chayHet) console.log("AI báo hết lượt nhiều lần liền nhau: dừng, giữ kết quả đã có. Chạy lại lệnh này để làm tiếp.");
console.log(`Đã gọi AI ${soLanGoiAI} lần. Ba ý: ${soXong("tom_tat")}/${boCauHoi.bai_tom_tat.length} bài. Câu hỏi: ${soXong("cau_hoi")}/${boCauHoi.cau_hoi.length} câu.`);
