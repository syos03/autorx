import type { Metadata } from 'next';
import { Outfit, Inter } from 'next/font/google';
import './globals.css';
import HeaderNav from '@/components/HeaderNav';
import FloatingContact from '@/components/FloatingContact';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-outfit',
});

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'A&K Car Care - Hệ thống Giám sát & Bảo dưỡng Xe thông minh AutoRx',
  description: 'Trung tâm giám sát thông số động cơ thời gian thực và nhắc lịch bảo dưỡng ô tô thông minh bằng Gemini AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${outfit.variable} ${inter.variable}`}>
      <body className="antialiased min-h-screen bg-[#07080a] text-slate-100 flex flex-col font-sans">
        
        {/* Top Info Bar */}
        <div className="w-full bg-[#030405] border-b border-slate-900/60 py-2 px-4 md:px-8 text-xs font-semibold text-slate-400 select-none">
          <div className="max-w-7xl mx-auto flex justify-end items-center">
            <div className="flex items-center space-x-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
              <span className="text-[#e5a900] animate-pulse">★</span>
              <span>TRUNG TÂM BẢO DƯỠNG & CHĂM SÓC XE CHUYÊN NGHIỆP</span>
            </div>
          </div>
        </div>

        {/* Premium Dashboard Header */}
        <header className="sticky top-0 z-50 w-full px-4 py-3 md:px-8 bg-[#090b0e]/90 border-b border-slate-900 backdrop-blur-md transition-all duration-300">
          <HeaderNav />
        </header>

        {/* Main Application Container */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col justify-start">
          {children}
        </main>

        {/* Premium Footer */}
        <footer className="w-full py-8 text-center border-t border-slate-900 bg-[#040507] mt-16 text-slate-500 text-xs">
          <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center space-x-3">
              <div className="w-7 h-7 rounded-full bg-slate-950 border border-[#e5a900] flex items-center justify-center text-[#e5a900] font-black text-xs">
                AK
              </div>
              <div className="text-left">
                <span className="font-extrabold text-slate-300 tracking-wider block text-xs">A&K CAR CARE SYSTEM</span>
                <span className="text-[9px] text-slate-600 block">TRUNG TÂM CHĂM SÓC XE HƠI CHUYÊN NGHIỆP</span>
              </div>
            </div>
            
            <div className="flex flex-col md:items-end text-center md:text-right gap-1">
              <p className="leading-relaxed">
                © {new Date().getFullYear()} A&K Car Care. Dự án Giám Sát Hành Trình & Nhắc Lịch Bảo Dưỡng Ô Tô Thông Minh.
              </p>
              <p className="text-[10px] text-slate-600 font-medium">
                Địa chỉ gara: TP. Hồ Chí Minh
              </p>
            </div>
          </div>
        </footer>

        <FloatingContact />
      </body>
    </html>
  );
}
