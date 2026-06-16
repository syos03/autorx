'use client';

import React from 'react';

interface GaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit: string;
  type: 'temp' | 'voltage' | 'speed';
}

export default function Gauge({ value, min, max, label, unit, type }: GaugeProps) {
  // Constrain value within min and max
  const clampedValue = Math.max(min, Math.min(max, value));
  const percentage = ((clampedValue - min) / (max - min)) * 100;
  
  // Circumference of semi-circle (r=80) is PI * 80 ≈ 251.3
  const strokeLength = 251.3;
  const strokeOffset = strokeLength - (percentage / 100) * strokeLength;

  // Determine status and colors
  let gradientId = 'gauge-normal';
  let textColor = 'text-emerald-400';
  let cardBorder = 'border-slate-800';

  if (type === 'temp') {
    if (value > 105) {
      gradientId = 'gauge-critical';
      textColor = 'text-rose-500 animate-pulse';
      cardBorder = 'border-rose-500/60';
    } else if (value > 98) {
      gradientId = 'gauge-warning';
      textColor = 'text-amber-500';
      cardBorder = 'border-amber-500/50';
    }
  } else if (type === 'voltage') {
    if (value < 11.5) {
      gradientId = 'gauge-critical';
      textColor = 'text-rose-500 animate-pulse';
      cardBorder = 'border-rose-500/60';
    } else if (value < 11.8) {
      gradientId = 'gauge-warning';
      textColor = 'text-amber-500';
      cardBorder = 'border-amber-500/50';
    }
  } else if (type === 'speed') {
    if (value > 120) {
      gradientId = 'gauge-critical';
      textColor = 'text-rose-500 animate-pulse';
      cardBorder = 'border-rose-500/60';
    } else if (value > 80) {
      gradientId = 'gauge-warning';
      textColor = 'text-[#e5a900] font-bold';
      cardBorder = 'border-[#e5a900]/50 animate-pulse-gold';
    } else {
      gradientId = 'gauge-normal-speed';
      textColor = 'text-[#e5a900]';
      cardBorder = 'border-slate-900';
    }
  }

  return (
    <div className={`flex flex-col items-center bg-[#0d1017]/80 backdrop-blur-md border ${cardBorder} rounded-3xl p-6 transition-all duration-300 hover:scale-[1.02] w-full max-w-[220px] shadow-lg`}>
      <span className="text-slate-400 font-bold text-xs tracking-wider uppercase mb-2">{label}</span>
      
      <div className="relative w-full h-[120px] flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-0" viewBox="0 0 200 120">
          <defs>
            {/* Gradients definition */}
            <linearGradient id="gauge-normal" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            
            <linearGradient id="gauge-normal-speed" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e5a900" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            
            <linearGradient id="gauge-warning" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            
            <linearGradient id="gauge-critical" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>

          {/* Background Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#1e293b"
            strokeWidth="14"
            strokeLinecap="round"
          />

          {/* Active Value Arc */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={strokeLength}
            strokeDashoffset={strokeOffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Floating Value Display */}
        <div className="absolute bottom-2 flex flex-col items-center">
          <span className={`text-3xl font-extrabold tracking-tight ${textColor}`}>
            {value.toFixed(type === 'voltage' ? 1 : 0)}
          </span>
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{unit}</span>
        </div>
      </div>
    </div>
  );
}
