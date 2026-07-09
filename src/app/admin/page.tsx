'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface VehicleWithCounts {
  id: string;
  licensePlate: string;
  modelName: string;
  currentTotalKm: number;
  status: string;
  _count: { telemetries: number; maintenances: number };
  maintenances: MaintenanceItem[];
}

interface MaintenanceItem {
  id: string;
  itemType: string;
  lastServiceKm: number;
  intervalKm: number;
  status: string;
}

interface TelemetryLog {
  id: string;
  vehicleId: string;
  timestamp: string;
  speed: number;
  engineTemp: number;
  batteryVoltage: number;
  isAbnormal: boolean;
  vehicle: { licensePlate: string; modelName: string };
}

interface Stats {
  totalVehicles: number;
  totalTelemetry: number;
  warningVehicles: number;
  criticalVehicles: number;
  overdueMaintenances: number;
  upcomingMaintenances: number;
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [vehicles, setVehicles] = useState<VehicleWithCounts[]>([]);
  const [telemetries, setTelemetries] = useState<TelemetryLog[]>([]);
  const [telemetryTotal, setTelemetryTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Add vehicle form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({ licensePlate: '', modelName: '', currentTotalKm: '' });
  const [addLoading, setAddLoading] = useState(false);

  // Edit vehicle state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ licensePlate: '', modelName: '', currentTotalKm: '' });
  const [editLoading, setEditLoading] = useState(false);

  // Active section
  const [activeSection, setActiveSection] = useState<'vehicles' | 'telemetry' | 'maintenance'>('vehicles');

  const fetchAll = useCallback(async () => {
    try {
      const [statsRes, vehiclesRes, telemetryRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/vehicles'),
        fetch('/api/admin/telemetry?take=50'),
      ]);
      const [statsData, vehiclesData, telemetryData] = await Promise.all([
        statsRes.json(),
        vehiclesRes.json(),
        telemetryRes.json(),
      ]);
      setStats(statsData);
      setVehicles(vehiclesData.vehicles || []);
      setTelemetries(telemetryData.telemetries || []);
      setTelemetryTotal(telemetryData.total || 0);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Add vehicle
  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.licensePlate.trim() || !addForm.modelName.trim()) return;
    setAddLoading(true);
    try {
      const res = await fetch('/api/admin/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licensePlate: addForm.licensePlate.trim(),
          modelName: addForm.modelName.trim(),
          currentTotalKm: Number(addForm.currentTotalKm) || 0,
        }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
      } else {
        setAddForm({ licensePlate: '', modelName: '', currentTotalKm: '' });
        setShowAddForm(false);
        fetchAll();
      }
    } finally {
      setAddLoading(false);
    }
  };

  // Edit vehicle
  const handleStartEdit = (v: VehicleWithCounts) => {
    setEditingId(v.id);
    setEditForm({
      licensePlate: v.licensePlate,
      modelName: v.modelName,
      currentTotalKm: String(v.currentTotalKm),
    });
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    setEditLoading(true);
    try {
      const res = await fetch(`/api/admin/vehicles/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licensePlate: editForm.licensePlate.trim(),
          modelName: editForm.modelName.trim(),
          currentTotalKm: Number(editForm.currentTotalKm) || 0,
        }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
      } else {
        setEditingId(null);
        fetchAll();
      }
    } finally {
      setEditLoading(false);
    }
  };

  // Delete vehicle
  const handleDeleteVehicle = async (id: string, plate: string) => {
    if (!confirm(`Bạn chắc chắn muốn xóa xe ${plate}?\n\nToàn bộ dữ liệu telemetry và bảo dưỡng liên quan cũng sẽ bị xóa.`)) return;
    try {
      await fetch(`/api/admin/vehicles/${id}`, { method: 'DELETE' });
      fetchAll();
    } catch (err) {
      console.error(err);
    }
  };

  // Clear telemetry logs
  const handleClearTelemetry = async () => {
    if (!confirm('Xóa TOÀN BỘ lịch sử telemetry?\n\nHành động này không thể hoàn tác.')) return;
    try {
      await fetch('/api/admin/telemetry', { method: 'DELETE' });
      fetchAll();
    } catch (err) {
      console.error(err);
    }
  };

  // Reset maintenance
  const handleResetMaintenance = async (maintenanceId: string) => {
    try {
      await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maintenanceId }),
      });
      fetchAll();
    } catch (err) {
      console.error(err);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      NORMAL: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      WARNING: 'bg-[#e5a900]/15 text-[#e5a900] border-[#e5a900]/30',
      CRITICAL: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      PENDING: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
      UPCOMING: 'bg-[#e5a900]/15 text-[#e5a900] border-[#e5a900]/30',
      OVERDUE: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${map[status] || map.PENDING}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-slate-900 border-t-[#e5a900] animate-spin"></div>
        <span className="text-slate-400 font-bold text-sm tracking-widest uppercase">Đang tải bảng quản trị...</span>
      </div>
    );
  }

  // Flatten all maintenances from all vehicles
  const allMaintenances = vehicles.flatMap(v =>
    v.maintenances.map(m => ({ ...m, vehiclePlate: v.licensePlate, vehicleName: v.modelName, vehicleKm: v.currentTotalKm }))
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#e5a900] to-[#c99300] flex items-center justify-center shadow-[0_4px_12px_rgba(229,169,0,0.3)]">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <span className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest">BẢNG ĐIỀU KHIỂN QUẢN TRỊ</span>
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight uppercase">Quản Trị Hệ Thống</h1>
        </div>
        <span className="text-[9px] bg-black text-[#e5a900] border border-[#e5a900]/35 px-3 py-1 rounded-lg font-black select-none uppercase tracking-wider">Admin Panel</span>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Tổng Xe Đăng Ký',
              value: stats.totalVehicles,
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                  <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.3 1 12.1 1 13v3c0 .6.4 1 1 1h2" />
                  <circle cx="7" cy="17" r="2" />
                  <circle cx="17" cy="17" r="2" />
                </svg>
              ),
              color: 'from-blue-400 to-blue-600',
              shadow: 'rgba(59,130,246,0.3)',
            },
            {
              label: 'Bản Ghi Telemetry',
              value: stats.totalTelemetry,
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              ),
              color: 'from-violet-400 to-violet-600',
              shadow: 'rgba(139,92,246,0.3)',
            },
            {
              label: 'Xe Cảnh Báo / Nguy Hiểm',
              value: `${stats.warningVehicles} / ${stats.criticalVehicles}`,
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              ),
              color: 'from-[#e5a900] to-[#c48000]',
              shadow: 'rgba(229,169,0,0.3)',
            },
            {
              label: 'Bảo Dưỡng Quá Hạn',
              value: stats.overdueMaintenances,
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              ),
              color: 'from-rose-400 to-rose-600',
              shadow: 'rgba(239,68,68,0.3)',
            },
          ].map((card, idx) => (
            <div key={idx} className="bg-[#0d1017]/80 border border-slate-900 rounded-2xl p-5 hover:border-slate-800 transition-all duration-300 backdrop-blur-md">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white shadow-[0_4px_12px_${card.shadow}]`}>
                  {card.icon}
                </div>
              </div>
              <div className="text-2xl font-black text-slate-100 tracking-tight">{card.value}</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">{card.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex space-x-2 bg-[#0d1017]/80 border border-slate-900 rounded-xl p-1.5 w-fit">
        {([
          { key: 'vehicles', label: 'Quản lý Xe', icon: '🚗' },
          { key: 'telemetry', label: 'Lịch sử Telemetry', icon: '📊' },
          { key: 'maintenance', label: 'Bảo dưỡng', icon: '🔧' },
        ] as const).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveSection(tab.key)}
            className={`px-4 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
              activeSection === tab.key
                ? 'bg-[#e5a900] text-black shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Vehicles Section */}
      {activeSection === 'vehicles' && (
        <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 backdrop-blur-md">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-300">Danh Sách Xe</h2>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-4 py-2 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-[0_4px_12px_rgba(229,169,0,0.2)]"
            >
              {showAddForm ? '✕ Đóng' : '＋ Thêm Xe'}
            </button>
          </div>

          {/* Add Form */}
          {showAddForm && (
            <form onSubmit={handleAddVehicle} className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5 bg-black/40 border border-slate-900 rounded-2xl p-4">
              <input
                type="text"
                placeholder="Biển số (vd: 30A-123.45)"
                value={addForm.licensePlate}
                onChange={(e) => setAddForm(f => ({ ...f, licensePlate: e.target.value }))}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#e5a900]/50 transition-colors"
                required
              />
              <input
                type="text"
                placeholder="Tên dòng xe (vd: Honda City)"
                value={addForm.modelName}
                onChange={(e) => setAddForm(f => ({ ...f, modelName: e.target.value }))}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#e5a900]/50 transition-colors"
                required
              />
              <input
                type="number"
                placeholder="Số km ODO hiện tại"
                value={addForm.currentTotalKm}
                onChange={(e) => setAddForm(f => ({ ...f, currentTotalKm: e.target.value }))}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-[#e5a900]/50 transition-colors"
              />
              <button
                type="submit"
                disabled={addLoading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl px-4 py-2.5 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
              >
                {addLoading ? 'Đang lưu...' : 'Lưu xe mới'}
              </button>
            </form>
          )}

          {/* Vehicles Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-900">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-black/60 border-b border-slate-900">
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Biển Số</th>
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Dòng Xe</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">ODO (km)</th>
                  <th className="text-center px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Trạng Thái</th>
                  <th className="text-center px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Telemetry</th>
                  <th className="text-center px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Bảo Dưỡng</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-600 text-xs">
                      Chưa có xe nào trong hệ thống. Nhấn &quot;Thêm Xe&quot; để bắt đầu.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v.id} className="border-b border-slate-900/50 hover:bg-slate-950/50 transition-colors">
                      <td className="px-4 py-3">
                        {editingId === v.id ? (
                          <input
                            value={editForm.licensePlate}
                            onChange={(e) => setEditForm(f => ({ ...f, licensePlate: e.target.value }))}
                            className="bg-slate-950 border border-[#e5a900]/40 rounded-lg px-2 py-1 text-xs text-slate-200 w-28 focus:outline-none"
                          />
                        ) : (
                          <span className="font-mono font-bold text-[#e5a900]">{v.licensePlate}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {editingId === v.id ? (
                          <input
                            value={editForm.modelName}
                            onChange={(e) => setEditForm(f => ({ ...f, modelName: e.target.value }))}
                            className="bg-slate-950 border border-[#e5a900]/40 rounded-lg px-2 py-1 text-xs text-slate-200 w-28 focus:outline-none"
                          />
                        ) : (
                          <span className="font-semibold text-slate-300">{v.modelName}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {editingId === v.id ? (
                          <input
                            type="number"
                            value={editForm.currentTotalKm}
                            onChange={(e) => setEditForm(f => ({ ...f, currentTotalKm: e.target.value }))}
                            className="bg-slate-950 border border-[#e5a900]/40 rounded-lg px-2 py-1 text-xs text-slate-200 w-24 text-right focus:outline-none"
                          />
                        ) : (
                          <span className="font-mono text-slate-400">{v.currentTotalKm.toFixed(1)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">{statusBadge(v.status)}</td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">{v._count.telemetries}</td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">{v._count.maintenances}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {editingId === v.id ? (
                            <>
                              <button
                                onClick={handleSaveEdit}
                                disabled={editLoading}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer disabled:opacity-50"
                              >
                                {editLoading ? '...' : 'Lưu'}
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleStartEdit(v)}
                                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-[#e5a900] border border-[#e5a900]/25 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                              >
                                Sửa
                              </button>
                              <button
                                onClick={() => handleDeleteVehicle(v.id, v.licensePlate)}
                                className="px-3 py-1 bg-slate-900 hover:bg-rose-950 text-rose-400 border border-rose-500/25 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                              >
                                Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Telemetry Section */}
      {activeSection === 'telemetry' && (
        <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 backdrop-blur-md">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-300">Lịch Sử Telemetry</h2>
              <p className="text-[10px] text-slate-600 font-medium mt-0.5">
                Hiển thị {telemetries.length} / {telemetryTotal} bản ghi gần nhất
              </p>
            </div>
            <button
              onClick={handleClearTelemetry}
              disabled={telemetryTotal === 0}
              className="px-4 py-2 bg-rose-950/50 hover:bg-rose-900/50 text-rose-400 border border-rose-500/25 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
            >
              🗑️ Xóa toàn bộ logs
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-900">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-black/60 border-b border-slate-900">
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Thời Gian</th>
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Xe</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Tốc Độ</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Nhiệt Độ</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Điện Áp</th>
                  <th className="text-center px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Trạng Thái</th>
                </tr>
              </thead>
              <tbody>
                {telemetries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-600 text-xs">
                      Chưa có dữ liệu telemetry nào.
                    </td>
                  </tr>
                ) : (
                  telemetries.map((t) => (
                    <tr
                      key={t.id}
                      className={`border-b border-slate-900/50 transition-colors ${
                        t.isAbnormal
                          ? 'bg-rose-950/10 hover:bg-rose-950/20 border-l-2 border-l-rose-500'
                          : 'hover:bg-slate-950/50'
                      }`}
                    >
                      <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                        {new Date(t.timestamp).toLocaleString('vi-VN', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit', second: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-[#e5a900] text-[11px]">{t.vehicle.licensePlate}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300">{t.speed.toFixed(0)} <span className="text-slate-600">km/h</span></td>
                      <td className={`px-4 py-3 text-right font-mono ${t.engineTemp > 105 ? 'text-rose-400 font-bold' : t.engineTemp > 98 ? 'text-[#e5a900]' : 'text-slate-300'}`}>
                        {t.engineTemp.toFixed(1)} <span className="text-slate-600">°C</span>
                      </td>
                      <td className={`px-4 py-3 text-right font-mono ${t.batteryVoltage < 11.5 ? 'text-rose-400 font-bold' : t.batteryVoltage < 11.8 ? 'text-[#e5a900]' : 'text-slate-300'}`}>
                        {t.batteryVoltage.toFixed(1)} <span className="text-slate-600">V</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {t.isAbnormal ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border bg-rose-500/15 text-rose-400 border-rose-500/30">
                            BẤT THƯỜNG
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                            BÌNH THƯỜNG
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Maintenance Section */}
      {activeSection === 'maintenance' && (
        <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 backdrop-blur-md">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-300">Quản Lý Bảo Dưỡng</h2>
            <span className="text-[10px] text-slate-600 font-bold">{allMaintenances.length} hạng mục</span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-900">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-black/60 border-b border-slate-900">
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Xe</th>
                  <th className="text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Hạng Mục</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Lần Cuối (km)</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Chu Kỳ (km)</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Km Còn Lại</th>
                  <th className="text-center px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Trạng Thái</th>
                  <th className="text-right px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wider">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {allMaintenances.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-600 text-xs">
                      Chưa có hạng mục bảo dưỡng nào.
                    </td>
                  </tr>
                ) : (
                  allMaintenances.map((m) => {
                    const kmDriven = m.vehicleKm - m.lastServiceKm;
                    const kmRemaining = m.intervalKm - kmDriven;
                    return (
                      <tr key={m.id} className="border-b border-slate-900/50 hover:bg-slate-950/50 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-[#e5a900] text-[11px]">{m.vehiclePlate}</span>
                          <span className="text-slate-600 text-[10px] ml-1.5">{m.vehicleName}</span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-300">{m.itemType}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-500">{m.lastServiceKm.toFixed(0)}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-500">{m.intervalKm.toFixed(0)}</td>
                        <td className={`px-4 py-3 text-right font-mono font-bold ${kmRemaining <= 0 ? 'text-rose-400' : kmRemaining <= 500 ? 'text-[#e5a900]' : 'text-emerald-400'}`}>
                          {kmRemaining.toFixed(0)}
                        </td>
                        <td className="px-4 py-3 text-center">{statusBadge(m.status)}</td>
                        <td className="px-4 py-3 text-right">
                          {m.status !== 'PENDING' && (
                            <button
                              onClick={() => handleResetMaintenance(m.id)}
                              className="px-3 py-1 bg-emerald-950/50 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-500/25 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                            >
                              ✓ Đã hoàn thành
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
