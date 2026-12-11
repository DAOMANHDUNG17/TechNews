package com.example.technews;

import android.content.Intent;
import android.os.Bundle;

import androidx.appcompat.app.AppCompatActivity;

import com.example.technews.moduleA.TrangChuActivity;

// Màn mở đầu (launcher): chuyển thẳng sang Trang chủ rồi đóng
public class MainActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        startActivity(new Intent(this, TrangChuActivity.class));
        finish();
    }
}
