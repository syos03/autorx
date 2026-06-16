'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Gauge from '@/components/Gauge';
import MiniChart from '@/components/MiniChart';
import RadarMap from '@/components/RadarMap';
import ThreeDVehicle from '@/components/ThreeDVehicle';

// Custom Lightweight Markdown Parser to render tables, lists (with nesting), bold text, and headers beautifully in the chat bubbles
function MarkdownText({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  
  let currentTableRows: string[][] = [];
  let currentListItems: Array<{ level: number; content: string }> = [];

  const flushTable = (key: number) => {
    if (currentTableRows.length > 0) {
      blocks.push(
        <div key={`table-${key}`} className="overflow-x-auto my-2 border border-slate-900 rounded-xl bg-black/40">
          <table className="w-full text-[11px] text-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-900 text-[#e5a900] font-black uppercase text-[10px] tracking-wider">
                {currentTableRows[0].map((cell, idx) => (
                  <th key={idx} className="px-3 py-2 text-left font-black border-r border-slate-900/50">{renderInlineStyles(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {currentTableRows.slice(1).map((row, rowIdx) => (
                <tr key={rowIdx} className="border-b border-slate-900/30 hover:bg-slate-900/20 transition-colors">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-3 py-1.5 border-r border-slate-900/30">{renderInlineStyles(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      currentTableRows = [];
    }
  };

  const flushList = (key: number) => {
    if (currentListItems.length > 0) {
      blocks.push(
        <ul key={`list-${key}`} className="space-y-1.5 my-2">
          {currentListItems.map((item, idx) => {
            const paddingLeft = `${item.level * 14}px`;
            return (
              <li 
                key={idx} 
                style={{ paddingLeft }} 
                className="text-slate-300 text-xs font-medium flex items-start"
              >
                <span className="text-[#e5a900] mr-2 select-none shrink-0">•</span>
                <span className="flex-1 leading-relaxed">{renderInlineStyles(item.content)}</span>
              </li>
            );
          })}
        </ul>
      );
      currentListItems = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) {
      flushTable(i);
      flushList(i);
      continue;
    }

    // Check if it's a table row
    if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) {
      flushList(i);
      if (trimmedLine.includes('---')) {
        continue;
      }
      const cells = trimmedLine
        .split('|')
        .map(c => c.trim())
        .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      
      currentTableRows.push(cells);
      continue;
    }

    // Check if it's a list item
    const isListItem = trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ') || trimmedLine.startsWith('• ') || /^\d+\.\s/.test(trimmedLine);
    if (isListItem) {
      flushTable(i);
      // Determine nesting level based on leading spaces (2 spaces = 1 level)
      const leadingSpaces = rawLine.match(/^\s*/)?.[0].length || 0;
      const level = Math.floor(leadingSpaces / 2);
      
      // Clean list bullet/number cleanly without leaving dots
      const cleanItem = trimmedLine.replace(/^([-*•+]\s*|\d+\.\s*)/, '');
      currentListItems.push({ level, content: cleanItem });
      continue;
    }

    // It's a standard text paragraph
    flushTable(i);
    flushList(i);

    if (trimmedLine.startsWith('###')) {
      blocks.push(<h4 key={i} className="text-xs font-black uppercase text-[#e5a900] tracking-wider mt-3 mb-1">{renderInlineStyles(trimmedLine.replace(/^###\s*/, ''))}</h4>);
    } else if (trimmedLine.startsWith('##')) {
      blocks.push(<h3 key={i} className="text-xs font-black uppercase text-[#e5a900] tracking-wider mt-4 mb-1.5">{renderInlineStyles(trimmedLine.replace(/^##\s*/, ''))}</h3>);
    } else if (trimmedLine.startsWith('#')) {
      blocks.push(<h2 key={i} className="text-sm font-black uppercase text-[#e5a900] tracking-wider mt-4 mb-2">{renderInlineStyles(trimmedLine.replace(/^#\s*/, ''))}</h2>);
    } else {
      blocks.push(<p key={i} className="text-xs text-slate-300 leading-relaxed font-medium my-1">{renderInlineStyles(trimmedLine)}</p>);
    }
  }

  // Flush remaining blocks
  flushTable(lines.length);
  flushList(lines.length);

  return <div className="space-y-1">{blocks}</div>;
}

// Helper to render bold text **bold**
function renderInlineStyles(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-extrabold text-[#e5a900] tracking-wide">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}


interface Vehicle {
  id: string;
  licensePlate: string;
  modelName: string;
  currentTotalKm: number;
  status: string;
}

interface Maintenance {
  id: string;
  itemType: string;
  lastServiceKm: number;
  intervalKm: number;
  status: string;
}

interface TelemetryPoint {
  value: number;
  timestamp: string;
}

interface Telemetry {
  id: string;
  vehicleId: string;
  timestamp: string;
  speed: number;
  engineTemp: number;
  batteryVoltage: number;
  isAbnormal: boolean;
}

export default function DashboardPage() {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [latestTelemetry, setLatestTelemetry] = useState<Telemetry | null>(null);
  const [tempHistory, setTempHistory] = useState<TelemetryPoint[]>([]);
  const [voltHistory, setVoltHistory] = useState<TelemetryPoint[]>([]);
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [resettingId, setResettingId] = useState<string | null>(null);

  // AI Voice Assistant State & Speech Synthesis
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(false);
  const [detectedVoiceName, setDetectedVoiceName] = useState<string | null>(null);
  const [isFptActive, setIsFptActive] = useState<boolean>(false);
  const lastSpokenTextRef = useRef<string>('');
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const isVoiceEnabledRef = useRef<boolean>(false);

  // Sync state to ref to avoid stale closures in async callbacks
  useEffect(() => {
    isVoiceEnabledRef.current = isVoiceEnabled;
  }, [isVoiceEnabled]);

  // Interactive AI Copilot State
  const [activeTab, setActiveTab] = useState<'auto' | 'chat'>('auto');
  const [rightPanelTab, setRightPanelTab] = useState<'radar' | 'twin'>('twin');
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: 'Xin chào! Tôi là Trợ lý AI AutoRx. Bạn có cần tôi kiểm tra gì hay tư vấn về lịch bảo dưỡng xe không?' }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // Check if FPT.AI API is configured on mount
  useEffect(() => {
    fetch('/api/ttsCheck')
      .then(res => res.json())
      .then(data => {
        if (data.active) {
          setIsFptActive(true);
        }
      })
      .catch(() => {});
  }, []);

  // Trigger Chrome and other browsers to load speech synthesis voices asynchronously on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const checkVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        const viVoices = voices.filter(v =>
          v.lang.toLowerCase().includes('vi') ||
          v.lang.toLowerCase().includes('vn')
        );
        // Sort voices to match the prioritization logic in speakAdvice
        viVoices.sort((a, b) => {
          const nameA = a.name.toLowerCase();
          const nameB = b.name.toLowerCase();
          const getScore = (name: string) => {
            if (name.includes('hoaimy')) return 4;
            if (name.includes('namminh')) return 3;
            if (name.includes('google')) return 2;
            if (name.includes('an')) return 1;
            return 0;
          };
          return getScore(nameB) - getScore(nameA);
        });
        if (viVoices.length > 0) {
          setDetectedVoiceName(viVoices[0].name);
        } else {
          setDetectedVoiceName(null);
        }
      };

      // Initial check
      checkVoices();

      // Chrome requires calling getVoices once to trigger the voiceschanged event
      window.speechSynthesis.getVoices();
      const handleVoicesChanged = () => {
        checkVoices();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }
  }, []);

  const speakAdvice = useCallback(async (text: string, force = false) => {
    if (typeof window !== 'undefined') {
      // If voice is disabled and not forced, abort
      if (!isVoiceEnabledRef.current && !force) return;

      // If forced, automatically enable voice globally
      if (force && !isVoiceEnabledRef.current) {
        setIsVoiceEnabled(true);
        isVoiceEnabledRef.current = true;
      }

      // Unlocks browser's audio context synchronously inside the user-gesture call stack
      let audio = currentAudioRef.current;
      if (!audio) {
        audio = new Audio();
        currentAudioRef.current = audio;
      }
      
      // Load a tiny silent clip to register the user interaction on the audio element
      audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA';
      audio.play().catch(() => {});

      const fallbackToWebSpeech = (txt: string) => {
        // Double check voice status before speaking
        if (!isVoiceEnabledRef.current) return;

        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const voices = window.speechSynthesis.getVoices();
          const viVoices = voices.filter(v =>
            v.lang.toLowerCase().includes('vi') ||
            v.lang.toLowerCase().includes('vn')
          );

          // Prioritize natural sounding online voices (HoaiMy -> NamMinh -> Google -> local Windows)
          viVoices.sort((a, b) => {
            const nameA = a.name.toLowerCase();
            const nameB = b.name.toLowerCase();
            const getScore = (name: string) => {
              if (name.includes('hoaimy')) return 4;
              if (name.includes('namminh')) return 3;
              if (name.includes('google')) return 2;
              if (name.includes('an')) return 1;
              return 0;
            };
            return getScore(nameB) - getScore(nameA);
          });

          const viVoice = viVoices[0];
          const utterance = new SpeechSynthesisUtterance(txt);
          utterance.lang = 'vi-VN';
          if (viVoice) {
            console.log('Selected browser Vietnamese voice:', viVoice.name);
            utterance.voice = viVoice;
          } else {
            console.warn('No local vi-VN voice found, using default browser voice.');
          }
          utterance.rate = 0.95;
          utterance.pitch = 1.05;
          window.speechSynthesis.speak(utterance);
        }
      };

      // 1. Try to use FPT.AI TTS Proxy API first
      try {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        const data = await response.json();

        // Check again after async fetch resolves
        if (!isVoiceEnabledRef.current || currentAudioRef.current !== audio) {
          return;
        }

        if (data.url) {
          console.log('Using FPT.AI TTS voice...');
          
          audio.src = data.url;
          audio.play().catch(err => {
            console.warn("FPT.AI Audio playback failed or blocked, falling back:", err);
            // Check once more before fallback speech
            if (isVoiceEnabledRef.current && currentAudioRef.current === audio) {
              fallbackToWebSpeech(text);
            }
          });
          return;
        }
      } catch (err) {
        console.warn("FPT.AI TTS API failed, falling back to Web Speech Synthesis:", err);
      }

      // 2. Fallback to Web Speech Synthesis
      fallbackToWebSpeech(text);
    }
  }, []);

  const handleSendChatMessage = async (text: string) => {
    if (!text.trim() || chatLoading) return;

    // Synchronously warm up audio context during user click gesture to avoid browser block
    if (isVoiceEnabledRef.current) {
      let audio = currentAudioRef.current;
      if (!audio) {
        audio = new Audio();
        currentAudioRef.current = audio;
      }
      audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA';
      audio.play().catch(() => {});
    }

    // Add user message
    const updatedMessages = [...chatMessages, { role: 'user' as const, text }];
    setChatMessages(updatedMessages);
    setChatLoading(true);
    setChatInput('');

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          question: text,
          history: updatedMessages
        })
      });
      const data = await res.json();

      if (data.answer) {
        setChatMessages(prev => [...prev, { role: 'assistant', text: data.answer }]);
        if (isVoiceEnabledRef.current) {
          speakAdvice(data.answer);
        }
      } else {
        setChatMessages(prev => [...prev, { role: 'assistant', text: 'Có lỗi xảy ra khi kết nối trợ lý AI.' }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'assistant', text: 'Lỗi kết nối mạng.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleQuickChipClick = (text: string) => {
    // Synchronously warm up audio context during user click gesture to avoid browser block
    if (isVoiceEnabledRef.current) {
      let audio = currentAudioRef.current;
      if (!audio) {
        audio = new Audio();
        currentAudioRef.current = audio;
      }
      audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA';
      audio.play().catch(() => {});
    }
    handleSendChatMessage(text);
  };

  const handleToggleVoice = () => {
    const nextState = !isVoiceEnabled;
    setIsVoiceEnabled(nextState);
    isVoiceEnabledRef.current = nextState; // Sync ref immediately
    
    if (!nextState) {
      // 1. Cancel browser Web Speech Synthesis
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      // 2. Pause and clear active FPT.AI Audio player
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = '';
        currentAudioRef.current = null;
      }
      // 3. Reset last spoken text to enable starting fresh
      lastSpokenTextRef.current = '';
    }
  };

  // Speak AI diagnostic warnings automatically when active
  useEffect(() => {
    if (isVoiceEnabled && vehicle && vehicle.status !== 'NORMAL' && aiAdvice) {
      const textToSpeak = aiAdvice.replace(/['"“”]/g, '');
      if (textToSpeak !== lastSpokenTextRef.current) {
        speakAdvice(textToSpeak);
        lastSpokenTextRef.current = textToSpeak;
      }
    } else if (vehicle && vehicle.status === 'NORMAL') {
      lastSpokenTextRef.current = '';
    }
  }, [aiAdvice, vehicle, isVoiceEnabled, speakAdvice]);

  // Memoized fetch function
  const fetchDashboardData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);

      // Fetch maintenance and telemetry data concurrently (eliminates network waterfall)
      const [maintenanceRes, telemetryRes] = await Promise.all([
        fetch('/api/maintenance'),
        fetch('/api/telemetry')
      ]);

      const [maintenanceData, telemetryData] = await Promise.all([
        maintenanceRes.json(),
        telemetryRes.json()
      ]);

      if (maintenanceData.vehicle) {
        setVehicle(maintenanceData.vehicle);
        setMaintenances(maintenanceData.maintenances);
        setLatestTelemetry(maintenanceData.latestTelemetry);
        setAiAdvice(maintenanceData.aiAdvice);
      }

      if (telemetryData.telemetries) {
        const history = telemetryData.telemetries as Telemetry[];
        setTempHistory(history.map(t => ({ value: t.engineTemp, timestamp: t.timestamp })));
        setVoltHistory(history.map(t => ({ value: t.batteryVoltage, timestamp: t.timestamp })));
      }
    } catch (error) {
      console.error('Lỗi nạp dữ liệu dashboard:', error);
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  // Poll data every 3 seconds to reflect simulator actions immediately
  useEffect(() => {
    fetchDashboardData(true);
    const interval = setInterval(() => {
      fetchDashboardData(false);
    }, 3000);

    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  // Handle service reset click
  const handleCompleteService = async (id: string) => {
    setResettingId(id);
    try {
      const res = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maintenanceId: id }),
      });
      const data = await res.json();
      if (data.success) {
        // Refresh immediately
        fetchDashboardData(false);
      } else {
        alert(`Lỗi: ${data.error}`);
      }
    } finally {
      setResettingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-slate-900 border-t-[#e5a900] animate-spin"></div>
        <span className="text-slate-400 font-bold text-sm tracking-widest uppercase">Đang nạp thông số giám sát...</span>
      </div>
    );
  }


  if (!vehicle) {
    return (
      <div className="text-center py-20 bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-8 max-w-lg mx-auto backdrop-blur-md">
        <h2 className="text-xl font-black uppercase text-[#e5a900] mb-2">Chưa có thông tin xe</h2>
        <p className="text-slate-500 text-xs mb-6">
          Vui lòng mở trang bộ giả lập (Simulator) để bắt đầu khởi chạy dữ liệu xe lần đầu tiên.
        </p>
        <Link
          href="/simulator"
          className="inline-block px-6 py-3 bg-[#e5a900] hover:bg-[#c99300] text-black rounded-xl font-bold uppercase tracking-wider transition-all text-xs"
        >
          Mở Bộ Giả Lập
        </Link>
      </div>
    );
  }

  // Calculate percentage of km driven since last service
  const getProgressInfo = (lastServiceKm: number, intervalKm: number) => {
    const kmDriven = vehicle.currentTotalKm - lastServiceKm;
    const percentage = Math.min(100, Math.max(0, (kmDriven / intervalKm) * 100));
    const kmRemaining = intervalKm - kmDriven;

    let barColor = 'bg-emerald-500';
    let labelColor = 'text-emerald-450';

    if (kmRemaining <= 0) {
      barColor = 'bg-rose-500 animate-pulse';
      labelColor = 'text-rose-450 font-bold';
    } else if (kmRemaining <= 500) {
      barColor = 'bg-[#e5a900]';
      labelColor = 'text-[#e5a900] font-bold';
    }

    return { percentage, kmRemaining, barColor, labelColor };
  };

  return (
    <div className="space-y-8">
      {/* Top Banner & Vehicle Identification */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg backdrop-blur-md">
        <div>
          <span className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest">Hồ sơ xe giám sát</span>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2 mt-0.5">
            {vehicle.modelName}
            <span className="text-xs font-mono font-bold bg-black px-2.5 py-1 rounded-lg border border-[#e5a900]/25 text-[#e5a900] select-none">
              {vehicle.licensePlate}
            </span>
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Tổng hành trình ODO: <strong className="text-[#e5a900]">{vehicle.currentTotalKm.toFixed(1)} km</strong>
          </p>
        </div>

        {/* Global Alarm Panel */}
        <div className={`w-full md:w-auto px-6 py-4 rounded-2xl flex items-center justify-between gap-4 border transition-all duration-500 ${vehicle.status === 'CRITICAL' ? 'bg-rose-950/20 border-rose-500/50 animate-pulse-red text-rose-400' :
            vehicle.status === 'WARNING' ? 'bg-[#e5a900]/10 border-[#e5a900]/50 text-[#e5a900] animate-pulse-gold' :
              'bg-emerald-950/20 border-emerald-500/30 text-emerald-450'
          }`}>
          <div className="flex items-center space-x-3.5">
            {vehicle.status === 'CRITICAL' ? (
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-rose-600 border border-rose-300/20 text-white shadow-[0_4px_12px_rgba(239,68,68,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]">
                  <path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
            ) : vehicle.status === 'WARNING' ? (
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#f5af19] to-[#e18e00] border border-yellow-300/20 text-black shadow-[0_4px_12px_rgba(229,169,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
            ) : (
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 border border-emerald-300/20 text-white shadow-[0_4px_12px_rgba(16,185,129,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)] shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 filter drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
            )}
            <div className="flex flex-col">
              <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Hệ thống xe</span>
              <span className="font-extrabold text-xs uppercase tracking-wide">
                {vehicle.status === 'CRITICAL' ? 'NGUY HIỂM - CẦN XỬ LÝ KHẨN CẤP' :
                  vehicle.status === 'WARNING' ? 'CẢNH BÁO BẤT THƯỜNG' :
                    'ĐANG HOẠT ĐỘNG AN TOÀN'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Gauges Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <Gauge
          value={latestTelemetry ? latestTelemetry.engineTemp : 90}
          min={30}
          max={150}
          label="Nhiệt Độ Máy"
          unit="°C"
          type="temp"
        />
        <Gauge
          value={latestTelemetry ? latestTelemetry.batteryVoltage : 14.0}
          min={9}
          max={16}
          label="Điện Áp Bình"
          unit="V"
          type="voltage"
        />
        <Gauge
          value={latestTelemetry ? latestTelemetry.speed : 0}
          min={0}
          max={200}
          label="Vận Tốc Xe"
          unit="km/h"
          type="speed"
        />
      </div>

      {/* 2-column Grid: Diagnostic OBD Box (Left) & Radar GPS Map (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gemini AI Diagnostic Advice Box */}
        <div className="lg:col-span-7 bg-[#0d1017]/80 border border-[#e5a900]/15 rounded-3xl p-6 shadow-lg hover:border-[#e5a900]/30 backdrop-blur-md transition-all duration-300 flex flex-col justify-between min-h-[500px]">
          {/* Tab Headers */}
          <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
            <div className="flex space-x-3">
              <button
                onClick={() => setActiveTab('auto')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${activeTab === 'auto'
                    ? 'bg-[#e5a900] text-black font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                📊 Chẩn đoán tự động
              </button>
              <button
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${activeTab === 'chat'
                    ? 'bg-[#e5a900] text-black font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                💬 Hỏi Trợ Lý AI
              </button>
            </div>
            <span className="text-[9px] bg-black text-[#e5a900] border border-[#e5a900]/35 px-2 py-0.5 rounded font-black select-none">CO-PILOT</span>
          </div>

          {/* Tab Contents */}
          <div className="flex-1 flex flex-col justify-between">
            {activeTab === 'auto' ? (
              // Auto Diagnosis Tab
              <div className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-black border border-[#e5a900]/25 flex items-center justify-center text-[#e5a900] text-2xl select-none shrink-0">
                    ⚙️
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mt-1">Hệ Thống Tự Động Chẩn Đoán</h3>
                    <p className="text-slate-300 text-xs leading-relaxed font-medium">
                      &quot;{aiAdvice}&quot;
                    </p>
                  </div>
                </div>

                {/* Voice toggle in Auto Diagnosis */}
                <div className="flex flex-col gap-3 bg-black/45 border border-slate-900 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wide block">Đọc to cảnh báo bằng giọng nói</span>
                      <span className="text-[10px] text-slate-355 font-bold block">
                        {isVoiceEnabled 
                          ? `🔊 Đang bật ${isFptActive ? '(FPT.AI Ban Mai)' : (detectedVoiceName ? `(${detectedVoiceName})` : '(Giọng đọc mặc định)')}` 
                          : '🔇 Đang tắt'}
                      </span>
                    </div>
                    <button
                      onClick={handleToggleVoice}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${isVoiceEnabled
                          ? 'bg-[#e5a900] hover:bg-[#c99300] text-black shadow-md'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-450 border border-slate-850'
                        }`}
                    >
                      {isVoiceEnabled ? 'Tắt Trợ Lý' : 'Bật Trợ Lý'}
                    </button>
                  </div>

                  {!isFptActive && !detectedVoiceName && (
                    <div className="text-[10px] text-[#e5a900]/90 bg-[#e5a900]/10 border border-[#e5a900]/25 rounded-xl px-3 py-2.5 leading-relaxed">
                      💡 <strong>Lưu ý:</strong> Không tìm thấy giọng đọc tiếng Việt chuẩn trong trình duyệt. Vui lòng truy cập bằng trình duyệt <strong>Microsoft Edge</strong> (có sẵn giọng HoaiMy/NamMinh rất tự nhiên) hoặc cài đặt gói ngôn ngữ tiếng Việt (Vietnamese Speech) trong cài đặt Windows.
                    </div>
                  )}

                  {isFptActive && (
                    <div className="text-[10px] text-emerald-450/95 bg-emerald-950/20 border border-emerald-500/20 rounded-xl px-3 py-2 leading-relaxed">
                      ⚡ <strong>Đang sử dụng:</strong> Giọng đọc đám mây chất lượng cao từ <strong>FPT.AI</strong> (Giọng Ban Mai ngọt ngào, mượt mà).
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // AI Chat Assistant Tab
              <div className="flex flex-col h-full justify-between space-y-4 flex-1">
                {/* Scrollable message window */}
                <div className="flex-1 overflow-y-auto max-h-[330px] space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-850">
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex items-start gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'assistant' && (
                        <button
                          onClick={() => speakAdvice(msg.text, true)}
                          type="button"
                          className="mt-0.5 p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-900 hover:border-[#e5a900]/30 text-slate-400 hover:text-[#e5a900] transition-colors cursor-pointer shrink-0"
                          title="Đọc tin nhắn này bằng FPT.AI"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          </svg>
                        </button>
                      )}
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs font-medium ${msg.role === 'user'
                          ? 'bg-[#e5a900] text-black rounded-tr-none'
                          : 'bg-slate-950/80 border border-slate-900 text-slate-300 rounded-tl-none'
                        }`}>
                        {msg.role === 'user' ? (
                          msg.text
                        ) : (
                          <MarkdownText text={msg.text} />
                        )}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-950/80 border border-slate-900 text-slate-400 rounded-2xl rounded-tl-none px-3.5 py-2 text-xs flex items-center space-x-2">
                        <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Chips Row */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => handleQuickChipClick('Kiểm tra sức khỏe động cơ')}
                    disabled={chatLoading}
                    className="px-2.5 py-1 bg-black hover:bg-slate-900 border border-slate-900 hover:border-[#e5a900]/30 rounded-lg text-[9px] font-bold text-slate-400 hover:text-slate-200 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🌡️ Kiểm tra động cơ
                  </button>
                  <button
                    onClick={() => handleQuickChipClick('Kiểm tra tình trạng ắc quy')}
                    disabled={chatLoading}
                    className="px-2.5 py-1 bg-black hover:bg-slate-900 border border-slate-900 hover:border-[#e5a900]/30 rounded-lg text-[9px] font-bold text-slate-400 hover:text-slate-200 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🔋 Kiểm tra ắc quy
                  </button>
                  <button
                    onClick={() => handleQuickChipClick('Tôi sắp phải bảo dưỡng những gì?')}
                    disabled={chatLoading}
                    className="px-2.5 py-1 bg-black hover:bg-slate-900 border border-slate-900 hover:border-[#e5a900]/30 rounded-lg text-[9px] font-bold text-slate-400 hover:text-slate-200 transition-all cursor-pointer disabled:opacity-50"
                  >
                    🔧 Lịch bảo dưỡng tới
                  </button>
                </div>

                {/* Message input */}
                <div className="flex gap-2">
                  <button
                    onClick={handleToggleVoice}
                    type="button"
                    title={isVoiceEnabled ? "Tắt đọc giọng nói" : "Bật đọc giọng nói"}
                    className={`px-3.5 rounded-xl border transition-all duration-300 flex items-center justify-center cursor-pointer shrink-0 ${isVoiceEnabled
                      ? 'bg-[#e5a900]/10 border-[#e5a900]/40 text-[#e5a900] shadow-[0_0_10px_rgba(229,169,0,0.1)]'
                      : 'bg-slate-900 border-slate-900 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {isVoiceEnabled ? (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 animate-pulse">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="22" y1="9" x2="16" y2="15" />
                        <line x1="16" y1="9" x2="22" y2="15" />
                      </svg>
                    )}
                  </button>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendChatMessage(chatInput);
                    }}
                    placeholder={chatLoading ? "Trợ lý đang suy nghĩ..." : "Hỏi AI: thay nhớt ở mấy km?..."}
                    disabled={chatLoading}
                    className="flex-1 bg-black border border-slate-900 focus:border-[#e5a900]/50 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 outline-none transition-all disabled:opacity-50"
                  />
                  <button
                    onClick={() => handleSendChatMessage(chatInput)}
                    disabled={chatLoading || !chatInput.trim()}
                    className="px-4 py-2.5 bg-[#e5a900] hover:bg-[#c99300] disabled:bg-slate-900 text-black disabled:text-slate-600 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                  >
                    Gửi
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column Component: Radar Map or 3D Twin */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div className="flex justify-between items-center bg-[#0d1017]/85 border border-slate-900 rounded-2xl p-2.5 mb-3.5 shadow-sm">
            <span className="text-[9px] text-[#e5a900] font-black uppercase tracking-widest pl-2">Giao diện phụ</span>
            <div className="flex space-x-2">
              <button
                onClick={() => setRightPanelTab('twin')}
                className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${rightPanelTab === 'twin'
                    ? 'bg-[#e5a900] text-black font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                🚗 3D Twin
              </button>
              <button
                onClick={() => setRightPanelTab('radar')}
                className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${rightPanelTab === 'radar'
                    ? 'bg-[#e5a900] text-black font-extrabold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                📡 Bản đồ Radar
              </button>
            </div>
          </div>

          {rightPanelTab === 'twin' ? (
            <ThreeDVehicle
              speed={latestTelemetry ? latestTelemetry.speed : 0}
              engineTemp={latestTelemetry ? latestTelemetry.engineTemp : 90}
              batteryVoltage={latestTelemetry ? latestTelemetry.batteryVoltage : 14.0}
            />
          ) : (
            <RadarMap
              speed={latestTelemetry ? latestTelemetry.speed : 0}
              licensePlate={vehicle.licensePlate}
            />
          )}
        </div>

      </div>

      {/* History Area Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MiniChart
          data={tempHistory}
          label="Lịch sử nhiệt độ động cơ"
          unit="°C"
          color="orange"
        />
        <MiniChart
          data={voltHistory}
          label="Lịch sử điện áp bình ắc quy"
          unit="V"
          color="red"
        />
      </div>

      {/* Maintenance Progress Section */}
      <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 space-y-6 shadow-lg backdrop-blur-md">
        <div>
          <h2 className="text-base font-extrabold uppercase tracking-tight text-slate-100">Danh Mục Bảo Dưỡng Xe Định Kỳ</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Dựa trên chu kỳ ODO di chuyển từ lần bảo dưỡng gần nhất để đưa ra nhắc nhở chuẩn xác.
          </p>
        </div>

        <div className="space-y-4">
          {maintenances.map((item) => {
            const { percentage, kmRemaining, barColor, labelColor } = getProgressInfo(item.lastServiceKm, item.intervalKm);

            return (
              <div key={item.id} className="space-y-2.5 bg-slate-950/65 border border-slate-900 hover:border-[#e5a900]/25 p-5 rounded-2xl transition-all duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="font-extrabold text-slate-200 text-xs flex items-center gap-2 uppercase tracking-wide">
                      {item.itemType}
                      <span className="text-[9px] font-bold bg-black text-[#e5a900] border border-[#e5a900]/20 px-2 py-0.5 rounded">
                        Chu kỳ {item.intervalKm} km
                      </span>
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Bảo dưỡng gần nhất: {item.lastServiceKm.toFixed(0)} km | Khoảng cách hiện tại: {(vehicle.currentTotalKm - item.lastServiceKm).toFixed(0)} km
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 self-end sm:self-center">
                    <span className={`text-[10px] uppercase font-bold tracking-wider ${labelColor}`}>
                      {kmRemaining <= 0 ? `QUÁ HẠN: ${Math.abs(kmRemaining).toFixed(0)} km` :
                        kmRemaining <= 500 ? `SẮP ĐẾN HẠN: còn ${kmRemaining.toFixed(0)} km` :
                          `Còn lại: ${kmRemaining.toFixed(0)} km`}
                    </span>

                    {/* Reset Button */}
                    <button
                      onClick={() => handleCompleteService(item.id)}
                      disabled={resettingId === item.id}
                      className="px-4 py-2 bg-black hover:bg-[#e5a900] border border-[#e5a900]/30 hover:border-[#e5a900] text-[#e5a900] hover:text-black rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {resettingId === item.id ? (
                        <span className="w-3.5 h-3.5 border-2 border-slate-800 border-t-slate-400 rounded-full animate-spin"></span>
                      ) : (
                        <span>🔧 Đã bảo dưỡng</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Progress Bar Container */}
                <div className="relative w-full h-2 bg-slate-900 border border-slate-850 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${barColor}`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>

                {/* Percentage readout */}
                <div className="flex justify-between text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                  <span>Hành trình: {percentage.toFixed(0)}%</span>
                  <span>Mốc bảo dưỡng: {item.intervalKm} km</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

