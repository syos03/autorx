'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        setError('Lỗi hệ thống. Vui lòng thử lại.');
        return;
      }

      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else {
        // Redirect based on role
        if (data.user.role === 'ADMIN') {
          router.push('/admin');
        } else {
          router.push('/dashboard');
        }
        router.refresh();
      }
    } catch {
      setError('Lỗi kết nối mạng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#e5a900] to-[#c48000] shadow-[0_8px_30px_rgba(229,169,0,0.3)] mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-100">Đăng Nhập</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Đăng nhập vào hệ thống AutoRx</p>
        </div>

        {/* Form Card */}
        <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl px-4 py-3 text-xs text-rose-400 font-bold">
                {error}
              </div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Email</label>
              <input
                type="email"
                placeholder="your@email.com"
                value={form.email}
                onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#e5a900]/50 focus:shadow-[0_0_0_3px_rgba(229,169,0,0.1)] transition-all"
                required
                autoFocus
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Mật khẩu</label>
              <input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#e5a900]/50 focus:shadow-[0_0_0_3px_rgba(229,169,0,0.1)] transition-all"
                required
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl font-black uppercase tracking-wider text-xs transition-all duration-300 cursor-pointer shadow-[0_4px_15px_rgba(229,169,0,0.25)] hover:shadow-[0_6px_20px_rgba(229,169,0,0.35)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center space-x-2">
                  <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                  <span>Đang đăng nhập...</span>
                </span>
              ) : (
                'Đăng Nhập'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-slate-900"></div>
            <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">hoặc</span>
            <div className="flex-1 h-px bg-slate-900"></div>
          </div>

          {/* Register Link */}
          <div className="text-center">
            <p className="text-xs text-slate-500 font-medium">
              Chưa có tài khoản?{' '}
              <Link href="/register" className="text-[#e5a900] font-bold hover:underline transition-colors">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-5">
          <Link href="/" className="text-[10px] text-slate-600 hover:text-slate-400 font-bold uppercase tracking-wider transition-colors">
            ← Quay về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
