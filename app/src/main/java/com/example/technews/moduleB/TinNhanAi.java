package com.example.technews.moduleB;

// 1 tin nhắn trong khung chat hỏi AI. Cũng là 1 phần tử của history gửi lên API nên tên trường giống JSON.
public class TinNhanAi {

    public static final String NGUOI_DOC = "user";
    public static final String AI = "ai";

    public String role;
    public String text;

    public TinNhanAi(String vaiTro, String chu) {
        this.role = vaiTro;
        this.text = chu;
    }

    // Tin của người đọc nằm bên phải, tin của AI nằm bên trái
    public boolean laNguoiDoc() {
        return NGUOI_DOC.equals(role);
    }
}
