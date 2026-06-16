'use client';

import React from 'react';
import Link from 'next/link';
import ThreeDVehicle from '@/components/ThreeDVehicle';

export default function HomePage() {
  return (
    <div className="space-y-20 py-4">
      {/* 1. Hero Section with 3D Digital Twin model */}
      <section className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-900 shadow-2xl p-6 md:p-10">
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 opacity-15 pointer-events-none select-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] rotate-12 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(229,169,0,0.12),rgba(0,0,0,0))]"></div>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Hero Text */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center space-x-2 bg-black/85 border border-[#e5a900]/40 rounded-full px-4 py-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-[#e5a900] animate-ping"></span>
              <span className="text-[9px] text-[#e5a900] font-black uppercase tracking-widest">HỆ THỐNG GIÁM SÁT THÔNG MINH AUTORX</span>
            </div>

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight leading-none uppercase text-slate-100">
              GIÁM SÁT XE <br />
              <span className="text-[#e5a900]">THỜI GIAN THỰC</span>
            </h1>

            <p className="text-xs md:text-sm text-slate-400 max-w-xl leading-relaxed font-medium">
              Giải pháp chẩn đoán thông số vận hành ô tô qua cổng OBD-II tích hợp công nghệ AI. Tự động thu thập dữ liệu, phát hiện sớm sự cố quá nhiệt động cơ, sụt điện bình ắc quy và đề xuất hướng xử lý tức thì bằng Gemini AI.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-7 py-3 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl font-bold uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] text-center shadow-[0_4px_15px_rgba(229,169,0,0.2)] text-xs cursor-pointer"
              >
                Mở Màn Hình Giám Sát →
              </Link>
              <Link
                href="/simulator"
                className="w-full sm:w-auto px-7 py-3 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-350 rounded-xl font-bold uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] text-center text-xs cursor-pointer"
              >
                Bộ Giả Lập Cảm Biến
              </Link>
            </div>
          </div>

          {/* Right Column: 3D Interactive Vehicle Canvas */}
          <div className="lg:col-span-5 w-full">
            <ThreeDVehicle />
          </div>
        </div>
      </section>

      {/* 2. Key Features Section */}
      <section className="space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1 justify-center">
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-2.5 h-2.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black uppercase text-center tracking-tight">
            TÍNH NĂNG CỐT LÕI CỦA HỆ THỐNG
          </h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">
            Tự động — Chính xác — Trực quan
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {[
            {
              icon: '📊',
              title: 'GIÁM SÁT THỜI GIAN THỰC',
              desc: 'Theo dõi trực quan các thông số vận hành thiết yếu của xe bao gồm tốc độ di chuyển, nhiệt độ động cơ và điện áp bình ắc quy thông qua hệ thống đồng hồ đo sinh động.',
            },
            {
              icon: '🤖',
              title: 'CHẨN ĐOÁN LỖI BẰNG GEMINI AI',
              desc: 'Tích hợp trí tuệ nhân tạo Gemini AI để tự động phân tích dữ liệu lỗi từ cổng OBD-II, đưa ra chẩn đoán nguyên nhân và lời khuyên xử lý sự cố ngay tức thì cho tài xế.',
            },
            {
              icon: '📈',
              title: 'ĐỒ THỊ LỊCH SỬ VẬN HÀNH',
              desc: 'Lưu trữ logs cảm biến và trực quan hóa dưới dạng đồ thị tuyến tính. Dễ dàng theo dõi xu hướng thay đổi nhiệt độ hoặc điện áp bình để phát hiện sớm các nguy cơ hư hỏng.',
            },
          ].map((feat, idx) => (
            <div key={idx} className="bg-slate-950/60 border border-slate-900/80 p-6.5 rounded-2xl hover:border-[#e5a900]/30 transition-all duration-300 group">
              <div className="text-3xl mb-4 bg-slate-900 w-12 h-12 rounded-xl flex items-center justify-center border border-slate-800 group-hover:border-[#e5a900]/35 transition-colors">
                {feat.icon}
              </div>
              <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider mb-2">{feat.title}</h3>
              <p className="text-xs text-slate-450 leading-relaxed font-medium">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. System Architecture Flow */}
      <section className="space-y-10">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1 justify-center">
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-2.5 h-2.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black uppercase text-center tracking-tight">
            LUỒNG DỮ LIỆU & KIẾN TRÚC
          </h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">
            Cách thức hệ thống xử lý thông số cảm biến
          </p>
        </div>

        <div className="bg-slate-950/80 border border-slate-900 rounded-3xl p-6 md:p-8 max-w-5xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {[
              { step: '01', name: 'THU THẬP', desc: 'Bộ giả lập Simulator gửi thông số OBD-II qua API POST.' },
              { step: '02', name: 'LƯU TRỮ LOGS', desc: 'Backend ghi nhận dữ liệu cảm biến vào cơ sở dữ liệu SQLite thông qua Prisma.' },
              { step: '03', name: 'CHẨN ĐOÁN AI', desc: 'Gemini AI quét dữ liệu lỗi và sinh lời khuyên chẩn đoán sự cố.' },
              { step: '04', name: 'HIỂN THỊ UI', desc: 'Dashboard tự động cập nhật biểu đồ và đồng hồ đo sau mỗi 3 giây.' },
            ].map((flow, idx) => (
              <div key={idx} className="bg-black/50 border border-slate-900/60 p-5 rounded-2xl relative group hover:border-[#e5a900]/25 transition-colors">
                <span className="text-[10px] font-black text-[#e5a900] bg-[#e5a900]/10 px-2 py-0.5 rounded border border-[#e5a900]/20 absolute top-4 right-4">
                  {flow.step}
                </span>
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mt-2 mb-1.5">{flow.name}</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">{flow.desc}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-900/80 pt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs text-slate-500 font-semibold uppercase tracking-wider">
            <span className="flex items-center gap-1.5"><strong className="text-[#e5a900]">Next.js 15</strong> App Router</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><strong className="text-[#e5a900]">TypeScript</strong> Type-Safe</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><strong className="text-[#e5a900]">SQLite & Prisma</strong> local DB</span>
            <span>•</span>
            <span className="flex items-center gap-1.5"><strong className="text-[#e5a900]">Google Gemini AI</strong> API</span>
          </div>
        </div>
      </section>
    </div>
  );
}
