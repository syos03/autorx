'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface Vehicle {
  id: string;
  licensePlate: string;
  modelName: string;
  currentTotalKm: number;
  status: string;
}

export default function SimulatorPage() {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [speed, setSpeed] = useState<number>(60);
  const [engineTemp, setEngineTemp] = useState<number>(90);
  const [batteryVoltage, setBatteryVoltage] = useState<number>(14.0);
  const [incrementKm, setIncrementKm] = useState<number>(10);
  const [loading, setLoading] = useState<boolean>(false);
  const [logMessages, setLogMessages] = useState<string[]>([]);

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString('vi-VN');
    setLogMessages((prev) => [`[${time}] ${msg}`, ...prev.slice(0, 14)]);
  };

  const fetchVehicleInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/telemetry');
      const data = await res.json();
      if (data.vehicle) {
        setVehicle(data.vehicle);
      }
    } catch {
      addLog('Lỗi tải thông tin xe.');
    }
  }, []);

  // Fetch current vehicle info on mount
  useEffect(() => {
    fetchVehicleInfo();
  }, [fetchVehicleInfo]);

  // Submit telemetry data
  const handleSendTelemetry = async (manualInc?: number) => {
    setLoading(true);
    const incValue = manualInc !== undefined ? manualInc : incrementKm;
    
    try {
      const payload = {
        speed: Number(speed),
        engineTemp: Number(engineTemp),
        batteryVoltage: Number(batteryVoltage),
        incrementKm: Number(incValue),
      };

      addLog(`[MQTT] Đang publish: Tốc độ ${payload.speed}km/h, Nhiệt độ ${payload.engineTemp}°C, Điện áp ${payload.batteryVoltage}V, +${payload.incrementKm}km → autorx/telemetry`);

      // Publish telemetry to AWS IoT Core via MQTT (server-side)
      const mqttResponse = await fetch('/api/telemetry/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const mqttData = await mqttResponse.json();
      if (!mqttData.success) {
        addLog(`[MQTT] Publish thất bại: ${mqttData.error}`);
        setLoading(false);
        return;
      }
      addLog(`[MQTT] Publish thành công → topic: ${mqttData.topic}`);

      // Fetch updated vehicle state from DynamoDB after IoT message processed
      const getResponse = await fetch('/api/telemetry');
      const data = await getResponse.json();
      if (data.vehicle) {
        setVehicle(data.vehicle);
        addLog(`Trạng thái xe: ${data.vehicle.status}, Tổng ODO: ${data.vehicle.currentTotalKm.toFixed(1)} km`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      addLog(`[MQTT] Lỗi: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  // Preset scenarios
  const applyPreset = (type: 'normal' | 'overheat' | 'low_battery' | 'add_km') => {
    if (type === 'normal') {
      setSpeed(60);
      setEngineTemp(90);
      setBatteryVoltage(14.0);
      addLog('Đã áp dụng Kịch bản 1: Hoạt động bình thường');
    } else if (type === 'overheat') {
      setSpeed(80);
      setEngineTemp(108);
      setBatteryVoltage(13.8);
      addLog('Đã áp dụng Kịch bản 2: Giả lập thủng két nước (Quá nhiệt)');
    } else if (type === 'low_battery') {
      setSpeed(0);
      setEngineTemp(45);
      setBatteryVoltage(11.2);
      addLog('Đã áp dụng kịch bản sự cố: Ắc quy yếu (Sụt áp)');
    } else if (type === 'add_km') {
      handleSendTelemetry(4600);
      addLog('Đã áp dụng kịch bản: Chạy đường trường (+4600km)');
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <span className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest">Hành trình bảo dưỡng</span>
        <h1 className="text-3xl font-black uppercase tracking-tight text-slate-100 mt-1">
          BỘ GIẢ LẬP THÔNG SỐ CẢM BIẾN (SIMULATOR)
        </h1>
        <p className="text-slate-400 text-xs font-medium">
          Giả lập truyền dữ liệu OBD-II trực tiếp lên hệ thống để kiểm thử chẩn đoán và nhắc nhở.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left/Middle Column: Controls */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Preset Buttons */}
          <div className="bg-[#0d1017]/85 border border-slate-900 rounded-3xl p-6 space-y-4 shadow-lg backdrop-blur-md">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">Kịch Bản Giả Lập Nhanh</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                onClick={() => applyPreset('normal')}
                className="py-2.5 px-4 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-450 border border-emerald-500/30 hover:border-emerald-500/50 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                🟢 Bình thường
              </button>
              <button
                onClick={() => applyPreset('overheat')}
                className="py-2.5 px-4 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border border-rose-500/30 hover:border-rose-500/50 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                🔴 Quá nhiệt máy
              </button>
              <button
                onClick={() => applyPreset('low_battery')}
                className="py-2.5 px-4 bg-amber-500/10 hover:bg-amber-500/20 text-[#e5a900] border border-[#e5a900]/30 hover:border-[#e5a900]/50 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                🟡 Ắc quy yếu
              </button>
              <button
                onClick={() => applyPreset('add_km')}
                className="py-2.5 px-4 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/30 hover:border-purple-500/50 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                ⚡ +4600 km ODO
              </button>
            </div>
          </div>

          {/* Sliders Form */}
          <div className="bg-[#0d1017]/85 border border-slate-900 rounded-3xl p-6 space-y-6 shadow-lg backdrop-blur-md">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">Điều Chỉnh Thông Số Chi Tiết</h2>
            
            {/* Speed Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <label className="text-slate-400">Vận tốc cảm biến</label>
                <span className="text-[#e5a900] font-black">{speed} km/h</span>
              </div>
              <input
                type="range"
                min="0"
                max="200"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-[#e5a900]"
              />
            </div>

            {/* Engine Temp Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <label className="text-slate-400">Nhiệt độ động cơ</label>
                <span className={`${engineTemp > 105 ? 'text-rose-500 font-black animate-pulse' : engineTemp > 98 ? 'text-[#e5a900] font-bold' : 'text-emerald-455'}`}>
                  {engineTemp} °C
                </span>
              </div>
              <input
                type="range"
                min="30"
                max="150"
                value={engineTemp}
                onChange={(e) => setEngineTemp(Number(e.target.value))}
                className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-[#e5a900]"
              />
            </div>

            {/* Battery Voltage Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <label className="text-slate-400">Điện áp ắc quy</label>
                <span className={`${batteryVoltage < 11.5 ? 'text-rose-500 font-black animate-pulse' : batteryVoltage < 11.8 ? 'text-[#e5a900] font-bold' : 'text-emerald-455'}`}>
                  {batteryVoltage.toFixed(1)} V
                </span>
              </div>
              <input
                type="range"
                min="9"
                max="16"
                step="0.1"
                value={batteryVoltage}
                onChange={(e) => setBatteryVoltage(Number(e.target.value))}
                className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-[#e5a900]"
              />
            </div>

            {/* Odometer Increment Input */}
            <div className="space-y-2">
              <label className="block text-slate-400 text-xs font-bold uppercase tracking-wider">Khoảng cách đi thêm (Km hành trình)</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={incrementKm}
                  onChange={(e) => setIncrementKm(Number(e.target.value))}
                  className="flex-1 bg-black border border-slate-900 focus:border-[#e5a900]/65 rounded-xl px-4 py-3 text-xs text-slate-200 outline-none transition-colors"
                  placeholder="Nhập số km di chuyển thêm..."
                />
                <button
                  type="button"
                  onClick={() => handleSendTelemetry(10)}
                  className="px-3.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  +10km
                </button>
                <button
                  type="button"
                  onClick={() => handleSendTelemetry(100)}
                  className="px-3.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  +100km
                </button>
                <button
                  type="button"
                  onClick={() => handleSendTelemetry(4600)}
                  className="px-3.5 bg-slate-900 border border-[#e5a900]/25 hover:border-[#e5a900]/60 rounded-xl text-[10px] text-[#e5a900] font-bold uppercase tracking-wider cursor-pointer"
                >
                  +4.6K km
                </button>
              </div>
            </div>

            <button
              onClick={() => handleSendTelemetry()}
              disabled={loading}
              className="w-full py-4 bg-[#e5a900] hover:bg-[#c99300] disabled:bg-slate-900 disabled:text-slate-600 text-black rounded-xl font-black uppercase tracking-wider text-xs shadow-md transition-all duration-300 hover:scale-[1.01] cursor-pointer"
            >
              {loading ? 'Đang publish MQTT lên IoT Core...' : 'PUBLISH TELEMETRY → AWS IoT Core (MQTT)'}
            </button>

          </div>

        </div>

        {/* Right Column: Vehicle Info & Live Logs */}
        <div className="space-y-6">
          
          {/* Vehicle current status summary */}
          <div className="bg-[#0d1017]/85 border border-slate-900 rounded-3xl p-6 space-y-4 shadow-lg backdrop-blur-md">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-200">Trạng Thái Xe Trong Hệ Thống</h2>
            
            {vehicle ? (
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs border-b border-slate-900 pb-2">
                  <span className="text-slate-500 font-medium">Mẫu xe</span>
                  <span className="text-slate-300 font-bold">{vehicle.modelName}</span>
                </div>
                <div className="flex justify-between items-center text-xs border-b border-slate-900 pb-2">
                  <span className="text-slate-500 font-medium">Biển số</span>
                  <span className="text-slate-300 font-semibold">{vehicle.licensePlate}</span>
                </div>
                <div className="flex justify-between items-center text-xs border-b border-slate-900 pb-2">
                  <span className="text-slate-500 font-medium">Tổng ODO</span>
                  <span className="text-[#e5a900] font-black">{vehicle.currentTotalKm.toFixed(1)} km</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Trạng thái</span>
                  <span className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-wider ${
                    vehicle.status === 'CRITICAL' ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20 animate-pulse' :
                    vehicle.status === 'WARNING' ? 'bg-[#e5a900]/10 text-[#e5a900] border border-[#e5a900]/20' :
                    'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                  }`}>
                    {vehicle.status === 'CRITICAL' ? '⚠️ CRITICAL (Bất thường)' :
                     vehicle.status === 'WARNING' ? '⚠️ WARNING (Cảnh báo)' :
                     '🟢 NORMAL (An toàn)'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500 text-xs font-semibold uppercase tracking-widest">
                Đang nạp thông tin...
              </div>
            )}
          </div>

          {/* Console Log Panel */}
          <div className="bg-slate-950 border border-slate-900/60 rounded-3xl p-6 space-y-3 shadow-inner h-[280px] flex flex-col justify-start">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Nhật Ký Đường Truyền (Logs)</h2>
              <button 
                onClick={() => setLogMessages([])} 
                className="text-[9px] text-[#e5a900] hover:text-[#c99300] font-black uppercase tracking-wider cursor-pointer"
              >
                Xóa
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 text-[11px] font-mono select-none">
              {logMessages.length > 0 ? (
                logMessages.map((log, index) => {
                  let color = 'text-slate-450';
                  if (log.includes('Gửi thành công!')) color = 'text-emerald-400 font-semibold';
                  if (log.includes('Lỗi') || log.includes('thất bại')) color = 'text-rose-400';
                  if (log.includes('Kịch Bản') || log.includes('áp dụng')) color = 'text-[#e5a900]';

                  return (
                    <div key={index} className={`${color} leading-relaxed break-words`}>
                      {log}
                    </div>
                  );
                })
              ) : (
                <div className="text-slate-650 italic text-[10px]">Hệ thống sẵn sàng. Vui lòng gửi dữ liệu telemetry.</div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
