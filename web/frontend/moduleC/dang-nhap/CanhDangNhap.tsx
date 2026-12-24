"use client";

// Cảnh 3D phía sau khung đăng nhập: 3 lớp ảnh SVG (nền, giữa, trước) trong public/anh/dang-nhap/.
// Rê chuột trên dải ảnh thì các lớp lệch nhau (lớp trước lệch nhiều nhất) để tạo chiều sâu.
// Chỉ là ảnh trang trí: aria-hidden, không nhận chuột. Bỏ lệch khi máy bật "giảm chuyển động" hoặc màn cảm ứng.

import { useEffect, useRef } from "react";
import kieu from "./dang-nhap.module.css";

const CAC_LOP = [
  { lop: kieu.lopNen, anh: "", tep: "/anh/dang-nhap/canh-nen.svg" },
  { lop: kieu.lopGiua, anh: kieu.anhGiua, tep: "/anh/dang-nhap/canh-giua.svg" },
  { lop: kieu.lopTruoc, anh: kieu.anhTruoc, tep: "/anh/dang-nhap/canh-truoc.svg" },
];

export default function CanhDangNhap() {
  const canhRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canh = canhRef.current;
    const vung = canh?.parentElement;
    if (!canh || !vung) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let khungHinh = 0;
    const datLech = (lx: number, ly: number) => {
      cancelAnimationFrame(khungHinh);
      khungHinh = requestAnimationFrame(() => {
        canh.style.setProperty("--lx", lx.toFixed(3));
        canh.style.setProperty("--ly", ly.toFixed(3));
      });
    };
    const diChuyen = (e: PointerEvent) => {
      const hop = vung.getBoundingClientRect();
      datLech(((e.clientX - hop.left) / hop.width - 0.5) * 2, ((e.clientY - hop.top) / hop.height - 0.5) * 2);
    };
    const roiKhoi = () => datLech(0, 0);

    vung.addEventListener("pointermove", diChuyen);
    vung.addEventListener("pointerleave", roiKhoi);
    return () => {
      cancelAnimationFrame(khungHinh);
      vung.removeEventListener("pointermove", diChuyen);
      vung.removeEventListener("pointerleave", roiKhoi);
    };
  }, []);

  return (
    <div ref={canhRef} className={kieu.canh} aria-hidden="true">
      {CAC_LOP.map(({ lop, anh, tep }) => (
        <div key={tep} className={`${kieu.lop} ${lop}`}>
          <div className={`${kieu.anh} ${anh}`} style={{ backgroundImage: `url(${tep})` }} />
        </div>
      ))}
    </div>
  );
}
