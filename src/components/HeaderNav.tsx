'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function HeaderNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => {
        if (!res.ok) return { user: null };
        return res.json();
      })
      .then(data => {
        if (data.user) setUser(data.user);
        else setUser(null);
      })
      .catch(() => setUser(null));
  }, [pathname]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setShowDropdown(false);
    router.push('/login');
    router.refresh();
  };

  const isActive = (path: string) =>
    pathname === path
      ? 'text-[#e5a900] bg-slate-900/70'
      : 'text-slate-400 hover:text-[#e5a900] hover:bg-slate-900/50';

  return (
    <div className="max-w-7xl mx-auto flex items-center justify-between">
      {/* Logo */}
      <Link href="/" className="flex items-center space-x-2.5 group">
        <div className="w-10 h-10 rounded-full bg-slate-950 border-2 border-[#e5a900] flex items-center justify-center text-[#e5a900] font-black text-base tracking-tighter group-hover:scale-105 transition-transform duration-300 shadow-[0_0_12px_rgba(229,169,0,0.25)]">
          AK
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-extrabold tracking-wider text-slate-150 uppercase">
            Auto<span className="text-[#e5a900]">Rx</span>
          </span>
          <span className="text-[9px] text-[#e5a900] uppercase tracking-widest font-black">
            A&K CAR CARE
          </span>
        </div>
      </Link>

      {/* Navigation Links */}
      <nav className="flex items-center space-x-1 bg-slate-950/80 p-1 rounded-xl border border-slate-900">
        <Link
          href="/"
          className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/')}`}
        >
          Trang Chủ
        </Link>
        <Link
          href="/about"
          className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/about')}`}
        >
          Về Chúng Tôi
        </Link>
        <Link
          href="/consultation"
          className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/consultation')}`}
        >
          Tư Vấn AI
        </Link>
        <Link
          href="/news"
          className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/news')}`}
        >
          Tin Tức
        </Link>
        {user && (
          <>
            <Link
              href="/dashboard"
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/dashboard')}`}
            >
              Giám Sát
            </Link>
            <Link
              href="/simulator"
              className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/simulator')}`}
            >
              Giả Lập
            </Link>
            {user.role === 'ADMIN' && (
              <Link
                href="/admin"
                className={`px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-250 ${isActive('/admin')}`}
              >
                Quản Trị
              </Link>
            )}
          </>
        )}
      </nav>

      {/* User / Auth */}
      <div className="hidden md:flex items-center">
        {user ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center space-x-2.5 bg-slate-950/90 px-4 py-2 rounded-xl border border-slate-900 hover:border-slate-800 transition-all cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#e5a900] to-[#c48000] flex items-center justify-center text-black text-[10px] font-black shadow-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[11px] text-slate-300 font-bold leading-none">{user.name}</span>
                <span className="text-[9px] text-slate-600 font-semibold uppercase tracking-wider leading-none mt-0.5">
                  {user.role === 'ADMIN' ? '⚡ ADMIN' : 'USER'}
                </span>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-slate-600">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {/* Dropdown */}
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-[#0d1017] border border-slate-900 rounded-xl shadow-2xl overflow-hidden z-50">
                <Link
                  href="/profile"
                  onClick={() => setShowDropdown(false)}
                  className="block px-4 py-3 border-b border-slate-900 hover:bg-slate-900/40 transition-colors group cursor-pointer"
                >
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-extrabold text-slate-200 group-hover:text-[#e5a900] transition-colors">{user.name}</p>
                    <span className="text-[8px] font-black uppercase text-[#e5a900] tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">Xem hồ sơ →</span>
                  </div>
                  <p className="text-[10px] text-slate-500 group-hover:text-slate-400 mt-0.5 transition-colors">{user.email}</p>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-xs text-rose-400 hover:bg-rose-950/20 font-bold transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <Link
              href="/login"
              className="px-4 py-2 bg-slate-950/90 border border-slate-900 rounded-xl text-[11px] font-bold text-slate-400 hover:text-[#e5a900] hover:border-slate-800 transition-all uppercase tracking-wider"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl text-[11px] font-bold transition-all uppercase tracking-wider shadow-[0_2px_10px_rgba(229,169,0,0.2)]"
            >
              Đăng ký
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
