'use client';

import React, { useState } from 'react';
import Image from 'next/image';

interface Article {
  id: number;
  title: string;
  category: string;
  date: string;
  author: string;
  summary: string;
  readTime: string;
  image?: string;
  glowColor: string;
}

export default function NewsPage() {

  const featuredArticle: Article = {
    id: 1,
    title: 'Xu Hướng Chẩn Đoán Lỗi Ô Tô Bằng Trí Tuệ Nhân Tạo AI Năm 2026',
    category: 'CÔNG NGHỆ MỚI',
    date: '20 Tháng 6, 2026',
    author: 'Ban Biên Tập AutoRx',
    readTime: '6 phút đọc',
    summary: 'Khám phá sự chuyển dịch từ chẩn đoán thủ công tại xưởng sang phân tích tiên lượng thời gian thực bằng mô hình ngôn ngữ lớn (LLM) kết hợp cùng cảm biến IoT thông minh trên xe hơi.',
    glowColor: 'from-[#e5a900]/20 to-transparent'
  };

  const articles: Article[] = [
    {
      id: 2,
      title: 'Cẩm nang xử lý khi nhiệt độ nước làm mát động cơ vượt quá 105°C',
      category: 'CẨM NANG KỸ THUẬT',
      date: '18 Tháng 6, 2026',
      author: 'Kỹ sư Minh Đức',
      readTime: '4 phút đọc',
      summary: 'Hướng dẫn chi tiết cho tài xế các bước hạ nhiệt khẩn cấp, kiểm tra két nước và cảm biến nhiệt độ để tránh nguy cơ thổi gioăng mặt máy hư hỏng nặng.',
      glowColor: 'from-rose-500/10 to-transparent'
    },
    {
      id: 3,
      title: 'Tại sao điện áp ắc quy sụt xuống dưới 11.8V và cách chẩn đoán sớm',
      category: 'HỆ THỐNG ĐIỆN OTO',
      date: '15 Tháng 6, 2026',
      author: 'Chuyên gia A&K',
      readTime: '5 phút đọc',
      summary: 'Phân tích các nguyên nhân gây rò rỉ dòng điện, máy phát điện (dynamo) gặp sự cố sạc hoặc bản cực ắc quy bị chai gây mất nguồn đề nổ.',
      glowColor: 'from-blue-500/10 to-transparent'
    },
    {
      id: 4,
      title: 'Nhớt CVT và chu kỳ bảo dưỡng hộp số vô cấp trên các dòng xe đô thị',
      category: 'BẢO DƯỠNG ĐỊNH KỲ',
      date: '10 Tháng 6, 2026',
      author: 'Cố vấn Dịch Vụ',
      readTime: '4 phút đọc',
      summary: 'Tầm quan trọng của việc thay thế nhớt hộp số vô cấp CVT định kỳ mỗi 40,000 km trên các dòng Honda City, Toyota Vios và Hyundai Accent hoạt động tại khí hậu Việt Nam.',
      glowColor: 'from-[#e5a900]/10 to-transparent'
    }
  ];



  return (
    <div className="space-y-10 py-4">
      {/* Header Title */}
      <div>
        <span className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest">AutoRx Knowledge Base</span>
        <h1 className="text-2xl font-black text-slate-100 tracking-tight mt-0.5 uppercase">
          Tin Tức & Cẩm Nang Kỹ Thuật
        </h1>
        <p className="text-xs text-slate-400 font-medium mt-1">
          Cập nhật xu hướng công nghệ ô tô, cẩm nang chăm sóc xe và hướng dẫn xử lý sự cố từ chuyên gia
        </p>
      </div>

      {/* Featured Article - Large Hero Banner Card */}
      <div className="relative group rounded-3xl overflow-hidden border border-slate-900 bg-[#0d1017]/80 shadow-2xl flex flex-col lg:flex-row items-stretch min-h-[400px]">
        {/* Banner Image Container */}
        <div className="lg:w-1/2 relative min-h-[250px] overflow-hidden">
          <Image
            src="/news_hero.png"
            alt={featuredArticle.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0d1017] via-[#0d1017]/60 to-transparent"></div>
        </div>

        {/* Text Details */}
        <div className="lg:w-1/2 p-8 md:p-10 flex flex-col justify-between relative z-10">
          <div className="space-y-4">
            <span className="inline-block bg-[#e5a900]/10 border border-[#e5a900]/30 text-[#e5a900] text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md">
              {featuredArticle.category}
            </span>
            <h2 className="text-lg md:text-xl font-black text-slate-100 tracking-tight group-hover:text-[#e5a900] transition-colors leading-tight">
              {featuredArticle.title}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              {featuredArticle.summary}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-900/80 pt-6 mt-6">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-300 font-bold">{featuredArticle.author}</span>
              <span className="text-[9px] text-slate-500 font-semibold mt-0.5">{featuredArticle.date}</span>
            </div>
            <button className="text-[10px] font-black uppercase tracking-wider text-[#e5a900] group-hover:underline flex items-center gap-1 cursor-pointer">
              <span>Đọc tiếp</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>

      {/* News Grid Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articles.map((art) => (
          <div
            key={art.id}
            className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg flex flex-col justify-between hover:border-slate-800 transition-all duration-300 relative group overflow-hidden"
          >
            {/* Subtle category border glow */}
            <div className={`absolute inset-0 bg-gradient-to-br ${art.glowColor} opacity-40 pointer-events-none`}></div>

            <div className="space-y-3 relative z-10">
              <span className="text-[9px] text-[#e5a900] font-black uppercase tracking-widest block">
                {art.category}
              </span>
              <h3 className="text-sm font-black text-slate-200 tracking-tight group-hover:text-[#e5a900] transition-colors leading-snug">
                {art.title}
              </h3>
              <p className="text-xs text-slate-450 leading-relaxed font-medium line-clamp-3">
                {art.summary}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-slate-900/50 pt-4 mt-5 relative z-10">
              <span className="text-[9px] text-slate-500 font-bold">{art.date}</span>
              <button className="text-[10px] font-black uppercase tracking-wider text-[#e5a900] flex items-center gap-1 cursor-pointer">
                <span>Chi tiết</span>
                <span>→</span>
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
