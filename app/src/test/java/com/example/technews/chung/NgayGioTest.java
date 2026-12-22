package com.example.technews.chung;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

// Kiểm thử đổi ngày giờ ISO của API sang giờ Việt Nam
public class NgayGioTest {

    @Test
    public void phanLeGiay6ChuSo_muiGioCong() {
        assertEquals("03/12/2026 14:50", NgayGio.hienThi("2026-12-03T07:50:05.413561+00:00"));
    }

    @Test
    public void khongCoPhanLeGiay() {
        assertEquals("03/12/2026 14:50", NgayGio.hienThi("2026-12-03T07:50:05+00:00"));
    }

    @Test
    public void phanLeGiay1ChuSo_duoiZ() {
        assertEquals("03/12/2026 14:50", NgayGio.hienThi("2026-12-03T07:50:05.4Z"));
    }

    @Test
    public void nullTraChuoiRong() {
        assertEquals("", NgayGio.hienThi(null));
    }

    @Test
    public void chuoiRacTraChuoiRong() {
        assertEquals("", NgayGio.hienThi("abc"));
        assertEquals("", NgayGio.hienThi("2026-13-45T99:99:99Z"));
    }
}
