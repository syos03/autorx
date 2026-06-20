'use client';

import React, { useState, useEffect } from 'react';

export default function FloatingContact() {
  const [showScroll, setShowScroll] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScroll(true);
      } else {
        setShowScroll(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* CSS Styles for the classic pulsing phone button */}
      <style jsx global>{`
        @keyframes phone-ring-ripple {
          0% {
            transform: scale(0.9);
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
          100% {
            transform: scale(1.8);
            opacity: 0;
          }
        }
        @keyframes phone-shake {
          0%, 100% { transform: rotate(0) scale(1); }
          15% { transform: rotate(-15deg) scale(1.05); }
          30% { transform: rotate(15deg) scale(1.05); }
          45% { transform: rotate(-10deg) scale(1.03); }
          60% { transform: rotate(10deg) scale(1.03); }
          75% { transform: rotate(-5deg) scale(1.01); }
          85% { transform: rotate(5deg) scale(1.01); }
        }
        .phone-ripple-1 {
          animation: phone-ring-ripple 1.8s infinite ease-in-out;
        }
        .phone-ripple-2 {
          animation: phone-ring-ripple 1.8s infinite ease-in-out;
          animation-delay: 0.6s;
        }
        .phone-icon-shake {
          animation: phone-shake 1.5s infinite ease-in-out;
        }
      `}</style>

      {/* 1. PULSING PHONE PILL - BOTTOM LEFT */}
      <div className="fixed left-6 bottom-6 z-50 flex items-center">
        <a
          href="#"
          onClick={(e) => e.preventDefault()}
          className="flex items-center bg-[#d31c1c] hover:bg-[#b21414] text-white rounded-full p-1.5 pr-5 shadow-[0_4px_20px_rgba(211,28,28,0.4)] transition-all duration-300 hover:scale-[1.03] group relative select-none"
        >
          {/* Pulsing Ripple Rings */}
          <div className="absolute inset-0 rounded-full border-2 border-[#d31c1c] phone-ripple-1 pointer-events-none"></div>
          <div className="absolute inset-0 rounded-full border-2 border-[#d31c1c] phone-ripple-2 pointer-events-none"></div>

          {/* White Circular Icon Container */}
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#d31c1c] shadow-md relative z-10 shrink-0 phone-icon-shake">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5"
            >
              <path fillRule="evenodd" d="M1.5 4.5a3 3 0 0 1 3-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 0 1-.694 1.955l-1.293.97c1.358 2.735 3.57 4.947 6.306 6.306l.97-1.293a1.875 1.875 0 0 1 1.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 0 1-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5Z" clipRule="evenodd" />
            </svg>
          </div>

          {/* Phone Number Text */}
          <span className="ml-3 text-sm font-black tracking-wider uppercase">
            0816617204
          </span>
        </a>
      </div>

      {/* 2. FLOATING CONTROLS (ZALO & BACK TO TOP) - BOTTOM RIGHT */}
      <div className="fixed right-6 bottom-6 z-50 flex flex-col items-end space-y-3.5">
        
        {/* Zalo Button */}
        <a
          href="#"
          onClick={(e) => e.preventDefault()}
          className="w-12 h-12 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 flex items-center justify-center shadow-[0_4px_15px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(26,115,232,0.3)] transition-all duration-300 hover:scale-110 cursor-pointer overflow-hidden group"
          title="Liên hệ qua Zalo"
        >
          {/* Zalo Styled Logo */}
          <div className="flex flex-col items-center justify-center text-center">
            <span className="text-[12px] font-black tracking-tighter text-[#0068ff] group-hover:scale-105 transition-transform leading-none">
              Zalo
            </span>
            <span className="text-[7px] font-extrabold text-[#0068ff] tracking-widest leading-none mt-0.5">
              CHAT
            </span>
          </div>
        </a>

        {/* Back to Top Button */}
        {showScroll && (
          <button
            onClick={scrollToTop}
            className="bg-[#0b0e14]/90 border border-slate-800 hover:border-[#e5a900]/40 text-slate-350 hover:text-[#e5a900] px-3.5 py-2.5 rounded-xl flex items-center space-x-2 transition-all duration-300 text-[10px] font-black uppercase tracking-wider shadow-xl hover:scale-[1.04] cursor-pointer"
            title="Quay về đầu trang"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="3.5"
              stroke="currentColor"
              className="w-3.5 h-3.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
            </svg>
            <span>Về đầu trang</span>
          </button>
        )}
      </div>
    </>
  );
}
