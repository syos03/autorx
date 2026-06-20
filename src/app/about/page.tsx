'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function AboutPage() {
  return (
    <div className="space-y-16 py-4">
      {/* 1. Hero Banner */}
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
              VỀ CHÚNG TÔI <br />
              <span className="text-[#e5a900]">A&K CAR CARE</span>
            </h1>

            <p className="text-xs md:text-sm text-slate-400 max-w-xl leading-relaxed font-medium">
              AutoRx là hệ thống tiên phong tích hợp trí tuệ nhân tạo (AI) và công nghệ IoT để mang đến giải pháp giám sát và bảo dưỡng xe hơi thông minh toàn diện. Được phát triển bởi đội ngũ kỹ sư tâm huyết tại A&K Car Care, AutoRx giúp số hóa quy trình chăm sóc xe, mang lại sự an tâm tuyệt đối trên mọi hành trình.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-7 py-3 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl font-bold uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] text-center shadow-[0_4px_15px_rgba(229,169,0,0.2)] text-xs cursor-pointer"
              >
                Trải nghiệm Giám Sát →
              </Link>
            </div>
          </div>

          {/* Right Column: Hero Banner Image */}
          <div className="lg:col-span-5 w-full flex justify-center">
            <div className="relative w-full aspect-square max-w-[400px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
              <Image
                src="/about_hero.png"
                alt="AutoRx Futuristic Garage"
                fill
                priority
                className="object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sứ Mệnh, Tầm Nhìn, Giá Trị Cốt Lõi */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          {
            title: 'SỬ MỆNH',
            icon: '🎯',
            desc: 'Cung cấp giải pháp giám sát thời gian thực chính xác nhất, giúp tài xế phát hiện sớm các lỗi kỹ thuật và sự cố tiềm ẩn của động cơ qua kết nối OBD-II trước khi chúng trở nên nghiêm trọng.'
          },
          {
            title: 'TẦM NHÌN',
            icon: '👁️',
            desc: 'Trở thành nền tảng IoT hỗ trợ AI hàng đầu cho xe ô tô cá nhân tại Việt Nam, mang đến công nghệ chuẩn đoán thông minh ngang tầm các trung tâm bảo dưỡng cao cấp ngay trên chiếc điện thoại của bạn.'
          },
          {
            title: 'GIÁ TRỊ CỐT LÕI',
            icon: '💎',
            desc: 'Chính xác trong dữ liệu, Thông minh trong giải pháp bằng AI, và Tận tâm trong từng lời khuyên hướng dẫn nhằm bảo vệ tối đa chiếc xe và sự an toàn của khách hàng.'
          }
        ].map((item, idx) => (
          <div key={idx} className="bg-slate-950/60 border border-slate-900 p-8 rounded-3xl hover:border-[#e5a900]/30 transition-all duration-300 relative group">
            <div className="text-4xl mb-4 bg-slate-900 w-14 h-14 rounded-2xl flex items-center justify-center border border-slate-800 group-hover:border-[#e5a900]/35 transition-colors">
              {item.icon}
            </div>
            <h3 className="text-base font-extrabold text-slate-200 uppercase tracking-wider mb-3">{item.title}</h3>
            <p className="text-xs text-slate-450 leading-relaxed font-medium">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* 3. Đội ngũ phát triển & Công nghệ */}
      <section className="bg-slate-950/80 border border-slate-900 rounded-3xl p-8 max-w-5xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-1 justify-center">
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-2.5 h-2.5 bg-[#e5a900] rotate-45"></span>
            <span className="w-1.5 h-1.5 bg-[#e5a900] rotate-45"></span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black uppercase text-center tracking-tight text-slate-200">
            HỆ SINH THÁI CÔNG NGHỆ
          </h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">
            Tận dụng sức mạnh công nghệ đột phá của thời đại mới
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#e5a900] uppercase tracking-wider">HỖ TRỢ TRÍ TUỆ NHÂN TẠO AI</h3>
            <p className="text-xs text-slate-450 leading-relaxed">
              Tích hợp **Google Gemini API** thế hệ mới nhằm hỗ trợ phân tích và chẩn đoán tức thì. Khi cảm biến ghi nhận lỗi nhiệt độ, điện áp bình ắc quy hoặc bất kỳ mã lỗi OBD-II nào, AI sẽ phân tích ngữ cảnh cụ thể và sinh ra lời khuyên sửa chữa bằng tiếng Việt rõ ràng, dễ hiểu cho chủ xe.
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-[#e5a900] uppercase tracking-wider">MÔ PHỎNG SỐ 3D (DIGITAL TWIN)</h3>
            <p className="text-xs text-slate-450 leading-relaxed">
              Sử dụng công nghệ mô phỏng **Three.js / WebGL** tiên tiến để trực quan hóa trạng thái xe. Người dùng có thể xoay, phóng to mô hình 3D và trực tiếp quan sát vị trí của các cảm biến đang hoạt động, giúp trải nghiệm chẩn đoán trở nên trực quan và dễ tiếp cận hơn bao giờ hết.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
