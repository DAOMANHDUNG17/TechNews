package com.example.technews.moduleB;

import java.util.List;

// Dữ liệu gửi lên khi hỏi AI (POST /api/me/ai-questions). Tên trường giống JSON của API.
public class YeuCauHoiAi {
    public long article_id;
    public String question;
    public List<TinNhanAi> history;

    // lichSu = vài tin gần nhất trước câu đang hỏi, để AI hiểu câu hỏi nối tiếp
    public YeuCauHoiAi(long maBai, String cauHoi, List<TinNhanAi> lichSu) {
        this.article_id = maBai;
        this.question = cauHoi;
        this.history = lichSu;
    }
}
