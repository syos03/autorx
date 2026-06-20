'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form fields state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    // Fetch profile data on mount
    fetch('/api/auth/profile')
      .then(async (res) => {
        if (res.status === 401) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (data.user) {
          setName(data.user.name || '');
          setPhone(data.user.phone || '');
          setEmail(data.user.email || '');
          setAddress(data.user.address || '');
          setNote(data.user.note || '');
        }
      })
      .catch((err) => {
        console.error('Error fetching profile:', err);
        setMessage({ type: 'error', text: 'Không thể tải thông tin cá nhân.' });
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setMessage(null);

    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Họ tên là trường bắt buộc.' });
      setUpdating(false);
      return;
    }
    if (!phone.trim()) {
      setMessage({ type: 'error', text: 'Di động là trường bắt buộc.' });
      setUpdating(false);
      return;
    }
    if (!address.trim()) {
      setMessage({ type: 'error', text: 'Địa chỉ là trường bắt buộc.' });
      setUpdating(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          note: note.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: 'success', text: 'Cập nhật thông tin khách hàng thành công!' });
      } else {
        setMessage({ type: 'error', text: data.error || 'Cập nhật thất bại.' });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Lỗi kết nối máy chủ.' });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#e5a900]/20 border-t-[#e5a900] rounded-full animate-spin"></div>
          <span className="text-xs font-black text-slate-500 uppercase tracking-widest animate-pulse">Đang tải thông tin...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-2xl bg-[#262424] border border-[#3d3838] rounded-2xl shadow-2xl p-8 md:p-10 relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-[#8f3636]/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-[#e5a900]/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* Form Title */}
        <h2 className="text-lg font-black text-slate-100 uppercase tracking-widest text-center border-b border-[#3d3838] pb-4 mb-8">
          THÔNG TIN KHÁCH HÀNG
        </h2>

        {message && (
          <div className={`mb-6 p-4 rounded-xl border text-xs font-bold transition-all ${
            message.type === 'success' 
              ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-400' 
              : 'bg-rose-950/40 border-rose-900/60 text-rose-450'
          }`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Họ tên */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
            <label className="text-xs font-extrabold text-slate-300 tracking-wide md:col-span-1">
              Họ tên *
            </label>
            <div className="md:col-span-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Họ và tên"
                className="w-full bg-transparent border-b border-[#3d3838] focus:border-[#e5a900] pb-2 text-xs font-semibold text-slate-200 outline-none transition-colors placeholder-slate-600"
                required
              />
            </div>
          </div>

          {/* Di động */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
            <label className="text-xs font-extrabold text-slate-300 tracking-wide md:col-span-1">
              Di động *
            </label>
            <div className="md:col-span-3">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Số điện thoại"
                className="w-full bg-transparent border-b border-[#3d3838] focus:border-[#e5a900] pb-2 text-xs font-semibold text-slate-200 outline-none transition-colors placeholder-slate-600"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
            <label className="text-xs font-extrabold text-slate-300 tracking-wide md:col-span-1">
              Email
            </label>
            <div className="md:col-span-3">
              <input
                type="email"
                value={email}
                disabled
                placeholder="Thư điện tử"
                className="w-full bg-transparent border-b border-[#3d3838]/60 pb-2 text-xs font-semibold text-slate-500 cursor-not-allowed outline-none placeholder-slate-700"
              />
              <span className="text-[9px] text-slate-600 block mt-1">Email tài khoản không thể sửa đổi.</span>
            </div>
          </div>

          {/* Địa chỉ */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
            <label className="text-xs font-extrabold text-slate-300 tracking-wide md:col-span-1">
              Địa chỉ *
            </label>
            <div className="md:col-span-3">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Địa chỉ"
                className="w-full bg-transparent border-b border-[#3d3838] focus:border-[#e5a900] pb-2 text-xs font-semibold text-slate-200 outline-none transition-colors placeholder-slate-600"
                required
              />
            </div>
          </div>

          {/* Ghi chú */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-start pt-1">
            <label className="text-xs font-extrabold text-slate-300 tracking-wide md:col-span-1 pt-1">
              Ghi chú
            </label>
            <div className="md:col-span-3">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nội dung"
                rows={3}
                className="w-full bg-transparent border border-[#3d3838] focus:border-[#e5a900] rounded-xl p-3 text-xs font-semibold text-slate-200 outline-none transition-colors placeholder-slate-600 resize-none"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={updating}
              className="w-full bg-[#8f3636] hover:bg-[#a63f3f] disabled:bg-[#4d2d2d] text-white py-3.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-[0_4px_20px_rgba(143,54,54,0.3)] cursor-pointer flex items-center justify-center space-x-2"
            >
              {updating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  <span>ĐANG CẬP NHẬT...</span>
                </>
              ) : (
                <span>ĐĂNG KÝ</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
