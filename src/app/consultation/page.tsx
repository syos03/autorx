'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';

// Custom Lightweight Markdown Parser to render tables, lists, bold text, and headers beautifully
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
      const leadingSpaces = rawLine.match(/^\s*/)?.[0].length || 0;
      const level = Math.floor(leadingSpaces / 2);
      const cleanItem = trimmedLine.replace(/^([-*•+]\s*|\d+\.\s*)/, '');
      currentListItems.push({ level, content: cleanItem });
      continue;
    }

    // Standard text paragraph
    flushTable(i);
    flushList(i);

    if (trimmedLine.startsWith('###')) {
      blocks.push(<h4 key={i} className="text-xs font-black uppercase text-[#e5a900] tracking-wider mt-3 mb-1">{renderInlineStyles(trimmedLine.replace(/^###\s*/, ''))}</h4>);
    } else if (trimmedLine.startsWith('##')) {
      blocks.push(<h3 key={i} className="text-xs font-black uppercase text-[#e5a900] tracking-wider mt-4 mb-1.5">{renderInlineStyles(trimmedLine.replace(/^##\s*/, ''))}</h3>);
    } else if (trimmedLine.startsWith('#')) {
      blocks.push(<h2 key={i} className="text-sm font-black uppercase text-[#e5a900] tracking-wider mt-4 mb-2">{renderInlineStyles(trimmedLine.replace(/^#\s*/, ''))}</h2>);
    } else {
      blocks.push(<p key={i} className="text-xs text-slate-350 leading-relaxed font-medium my-1">{renderInlineStyles(trimmedLine)}</p>);
    }
  }

  flushTable(lines.length);
  flushList(lines.length);

  return <div className="space-y-1">{blocks}</div>;
}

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

export default function ConsultationPage() {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loadingVehicle, setLoadingVehicle] = useState<boolean>(true);
  
  // Chat state
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { 
      role: 'assistant', 
      text: 'Xin chào! Tôi là **AutoRx AI** — Chuyên gia kỹ thuật và Tư vấn dịch vụ trưởng của **A&K Car Care**.\n\nTôi có thể hỗ trợ bạn chẩn đoán các lỗi kỹ thuật xe qua mã lỗi **OBD-II**, giải thích các hiện tượng lạ (vô lăng rung, khói đen, hao xăng), lên lịch bảo dưỡng hoặc tư vấn chi phí phụ tùng. Hãy đặt câu hỏi cho tôi bên dưới!'
    }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Audio / Speech state
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(false);
  const [isFptActive, setIsFptActive] = useState<boolean>(false);
  const [detectedVoiceName, setDetectedVoiceName] = useState<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const isVoiceEnabledRef = useRef<boolean>(false);

  useEffect(() => {
    isVoiceEnabledRef.current = isVoiceEnabled;
  }, [isVoiceEnabled]);

  // Load vehicle context and check FPT TTS on mount
  useEffect(() => {
    // 1. Check vehicle info
    fetch('/api/maintenance')
      .then(res => res.json())
      .then(data => {
        if (data.vehicle) {
          setVehicle(data.vehicle);
        }
      })
      .catch(err => console.error('Error fetching vehicle context:', err))
      .finally(() => setLoadingVehicle(false));

    // 2. Check FPT.AI TTS proxy
    fetch('/api/ttsCheck')
      .then(res => res.json())
      .then(data => {
        if (data.active) {
          setIsFptActive(true);
        }
      })
      .catch(() => {});
  }, []);

  // Web Speech Synthesis voices setup
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const checkVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        const viVoices = voices.filter(v =>
          v.lang.toLowerCase().includes('vi') ||
          v.lang.toLowerCase().includes('vn')
        );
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
        }
      };

      checkVoices();
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener('voiceschanged', checkVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', checkVoices);
    }
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  const speakAdvice = useCallback(async (text: string, force = false) => {
    if (typeof window !== 'undefined') {
      if (!isVoiceEnabledRef.current && !force) return;

      if (force && !isVoiceEnabledRef.current) {
        setIsVoiceEnabled(true);
        isVoiceEnabledRef.current = true;
      }

      let audio = currentAudioRef.current;
      if (!audio) {
        audio = new Audio();
        currentAudioRef.current = audio;
      }
      
      // Unlock browser audio context
      audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA';
      audio.play().catch(() => {});

      const cleanText = text.replace(/[*#]/g, '').trim();

      const fallbackToWebSpeech = (txt: string) => {
        if (!isVoiceEnabledRef.current) return;
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const voices = window.speechSynthesis.getVoices();
          const viVoices = voices.filter(v =>
            v.lang.toLowerCase().includes('vi') ||
            v.lang.toLowerCase().includes('vn')
          );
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
          if (viVoice) utterance.voice = viVoice;
          utterance.rate = 0.95;
          utterance.pitch = 1.05;
          window.speechSynthesis.speak(utterance);
        }
      };

      try {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleanText }),
        });
        const data = await response.json();

        if (!isVoiceEnabledRef.current || currentAudioRef.current !== audio) return;

        if (data.url) {
          audio.src = data.url;
          audio.play().catch(err => {
            console.warn("FPT.AI Audio playback failed, falling back:", err);
            if (isVoiceEnabledRef.current && currentAudioRef.current === audio) {
              fallbackToWebSpeech(cleanText);
            }
          });
          return;
        }
      } catch (err) {
        console.warn("FPT.AI TTS proxy error, falling back:", err);
      }

      fallbackToWebSpeech(cleanText);
    }
  }, []);

  const handleSendChatMessage = async (text: string) => {
    if (!text.trim() || chatLoading) return;

    // Warm up audio context
    if (isVoiceEnabledRef.current) {
      let audio = currentAudioRef.current;
      if (!audio) {
        audio = new Audio();
        currentAudioRef.current = audio;
      }
      audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAAA';
      audio.play().catch(() => {});
    }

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
        setChatMessages(prev => [...prev, { role: 'assistant', text: 'Có lỗi xảy ra khi nhận phản hồi từ chuyên gia AI.' }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'assistant', text: 'Lỗi kết nối mạng đến máy chủ.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleToggleVoice = () => {
    const nextState = !isVoiceEnabled;
    setIsVoiceEnabled(nextState);
    isVoiceEnabledRef.current = nextState;
    
    if (!nextState) {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = '';
        currentAudioRef.current = null;
      }
    }
  };

  const handleQuickQuestion = (text: string) => {
    handleSendChatMessage(text);
  };

  const presetQuestions = [
    { text: 'Kiểm tra mã lỗi OBD-II P0171', icon: '🔍' },
    { text: 'Tại sao phanh xe lại bị rung vô lăng?', icon: '🛑' },
    { text: 'Khi nào nên thay nhớt CVT cho Honda City?', icon: '⚙️' },
    { text: 'Lỗi cá vàng Check Engine trên Mazda 3?', icon: '🐠' },
    { text: 'Cách xử lý động cơ bị quá nhiệt trên 105°C?', icon: '🔥' },
    { text: 'Bảng giá ước lượng bảo dưỡng ô tô tại VN?', icon: '💰' }
  ];

  return (
    <div className="space-y-6 py-4">
      {/* Page Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg backdrop-blur-md">
        <div>
          <span className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest">A&K CAR CARE DIGITAL ADVISOR</span>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2 mt-0.5">
            TƯ VẤN KỸ THUẬT Ô TÔ AI
          </h1>
          <p className="text-xs text-slate-450 font-medium mt-1">
            Được huấn luyện dựa trên kinh nghiệm bảo dưỡng thực tế tại Việt Nam
          </p>
        </div>

        {/* Voice System Control Panel */}
        <div className="flex items-center space-x-3 bg-black/45 border border-slate-900 rounded-2xl p-3 shrink-0">
          <div className="flex flex-col text-right">
            <span className="text-[9px] text-slate-505 font-black uppercase tracking-wider">Giọng nói trợ lý</span>
            <span className="text-[10px] text-[#e5a900] font-bold">
              {isVoiceEnabled ? (isFptActive ? 'FPT.AI Đám Mây' : 'Giọng Trình Duyệt') : 'Đang Tắt'}
            </span>
          </div>
          <button
            onClick={handleToggleVoice}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 cursor-pointer border ${isVoiceEnabled 
              ? 'bg-[#e5a900] text-black border-[#e5a900] shadow-[0_2px_10px_rgba(229,169,0,0.25)]' 
              : 'bg-slate-950 text-slate-400 border-slate-900 hover:border-slate-800'}`}
            title={isVoiceEnabled ? 'Tắt đọc âm thanh' : 'Bật đọc âm thanh'}
          >
            {isVoiceEnabled ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Side: Advisor Profile & System Status */}
        <div className="lg:col-span-4 flex flex-col space-y-6">
          {/* Advisor Profile Card */}
          <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg flex flex-col items-center text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-slate-950 border-4 border-[#e5a900]/40 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(229,169,0,0.15)] relative">
              🤖
              <span className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-950 absolute bottom-0.5 right-1 animate-pulse"></span>
            </div>
            <div>
              <h2 className="text-base font-black text-slate-150 uppercase tracking-wide">AutoRx AI</h2>
              <p className="text-[10px] text-[#e5a900] font-black uppercase tracking-widest mt-0.5">Tư Vấn Dịch Vụ Trưởng</p>
              <p className="text-[9px] text-slate-500 font-extrabold uppercase mt-0.5">A&K Car Care System</p>
            </div>
            
            <div className="border-t border-slate-900/85 pt-4 w-full text-left space-y-3">
              <div>
                <span className="text-[9px] text-slate-500 font-black uppercase tracking-wider block">Chuyên môn chẩn đoán</span>
                <p className="text-xs text-slate-400 font-semibold mt-0.5 leading-relaxed">
                  Quét lỗi OBD-II, xử lý động cơ quá nhiệt, điện áp ắc quy, kiểm tra tiếng gầm và hao mòn phanh xe hơi.
                </p>
              </div>
              
              {loadingVehicle ? (
                <div className="h-10 bg-slate-950 animate-pulse rounded-xl"></div>
              ) : vehicle ? (
                <div className="bg-black/45 border border-[#e5a900]/10 rounded-xl p-3">
                  <span className="text-[9px] text-[#e5a900] font-black uppercase tracking-wider block">Xe đang kết nối giám sát</span>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-slate-350 font-extrabold">{vehicle.modelName}</span>
                    <span className="text-[10px] font-mono font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                      {vehicle.licensePlate}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-1">
                    Hệ thống sẽ tự động gửi dữ liệu xe hiện tại để AI hỗ trợ chẩn đoán chính xác hơn.
                  </span>
                </div>
              ) : (
                <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-3">
                  <span className="text-[9px] text-slate-500 font-black uppercase tracking-wider block">Xe đang kết nối</span>
                  <span className="text-xs text-slate-500 italic block mt-1">Chưa kết nối dữ liệu giả lập.</span>
                </div>
              )}
            </div>
          </div>

          {/* Preset Questions Selector */}
          <div className="bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg space-y-3 flex-1">
            <h3 className="text-xs font-black text-slate-300 uppercase tracking-wider">CÂU HỎI THƯỜNG GẶP</h3>
            <div className="flex flex-col gap-2">
              {presetQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickQuestion(q.text)}
                  disabled={chatLoading}
                  className="w-full text-left p-3 bg-black/40 hover:bg-slate-900 border border-slate-900 hover:border-[#e5a900]/30 rounded-xl text-[11px] font-bold text-slate-400 hover:text-slate-100 transition-all duration-200 cursor-pointer flex items-center space-x-2.5 disabled:opacity-50 disabled:cursor-not-allowed group"
                >
                  <span className="text-base group-hover:scale-110 transition-transform">{q.icon}</span>
                  <span className="flex-1 truncate">{q.text}</span>
                  <span className="text-[#e5a900] opacity-0 group-hover:opacity-100 transition-opacity text-xs">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Chat Window */}
        <div className="lg:col-span-8 bg-[#0d1017]/80 border border-slate-900 rounded-3xl p-6 shadow-lg flex flex-col justify-between min-h-[600px] backdrop-blur-md">
          {/* Header Info */}
          <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-xs font-black text-slate-350 uppercase tracking-wider">PHIÊN THẢO LUẬN TRỰC TUYẾN</span>
            </div>
            <button
              onClick={() => {
                setChatMessages([
                  { 
                    role: 'assistant', 
                    text: 'Lịch sử thảo luận đã được đặt lại. Tôi có thể giúp gì cho bạn?'
                  }
                ]);
              }}
              className="text-[10px] text-rose-450 hover:text-rose-400 font-bold uppercase transition-colors cursor-pointer"
            >
              Xóa Lịch Sử
            </button>
          </div>

          {/* Chat Messages Log */}
          <div className="flex-1 overflow-y-auto max-h-[460px] space-y-4 pr-1 scrollbar-thin scrollbar-thumb-slate-850 mb-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => speakAdvice(msg.text, true)}
                    type="button"
                    className="mt-1 p-2 rounded-lg bg-slate-900/60 hover:bg-slate-800 border border-slate-900 hover:border-[#e5a900]/30 text-slate-400 hover:text-[#e5a900] transition-colors cursor-pointer shrink-0"
                    title="Đọc câu trả lời này"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    </svg>
                  </button>
                )}
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs font-medium leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#e5a900] text-black rounded-tr-none shadow-md'
                    : 'bg-slate-950/80 border border-slate-900 text-slate-200 rounded-tl-none'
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
              <div className="flex justify-start items-center space-x-2 pl-1">
                <div className="bg-slate-950/80 border border-slate-900 rounded-2xl rounded-tl-none px-4 py-3 text-xs flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 bg-[#e5a900] rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider animate-pulse">AutoRx AI đang phân tích...</span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Form input field */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChatMessage(chatInput);
            }}
            className="flex items-center space-x-2 bg-slate-950 border border-slate-900 focus-within:border-[#e5a900]/40 rounded-2xl p-1.5 transition-colors"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={chatLoading}
              placeholder="Hỏi về mã lỗi xe, chẩn đoán triệu chứng, giá phụ tùng..."
              className="flex-1 bg-transparent px-3 py-2 text-xs text-slate-100 placeholder-slate-650 outline-none"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              className="bg-[#e5a900] hover:bg-[#c99300] disabled:bg-slate-900 text-black disabled:text-slate-600 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-[0_2px_8px_rgba(229,169,0,0.15)] flex items-center space-x-1 shrink-0"
            >
              <span>Gửi</span>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
