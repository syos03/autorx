'use client';

import React from 'react';

interface ChartPoint {
  value: number;
  timestamp: string;
}

interface MiniChartProps {
  data: ChartPoint[];
  label: string;
  unit: string;
  color: 'cyan' | 'orange' | 'emerald' | 'red';
}

export default function MiniChart({ data, label, unit, color }: MiniChartProps) {
  const width = 500;
  const height = 150;
  const paddingLeft = 45;
  const paddingRight = 15;
  const paddingTop = 20;
  const paddingBottom = 25;

  // If there's no data or too few points, show a loading placeholder
  if (!data || data.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 h-[220px] w-full text-slate-500">
        <span className="animate-pulse text-sm">Đang tải lịch sử thông số...</span>
      </div>
    );
  }

  // Find min and max values to scale the Y axis
  const values = data.map((d) => d.value);
  let maxVal = Math.max(...values);
  let minVal = Math.min(...values);

  // Buffer range so chart line doesn't touch the absolute top or bottom
  const diff = maxVal - minVal;
  if (diff === 0) {
    maxVal += 5;
    minVal -= 5;
  } else {
    maxVal += diff * 0.15;
    minVal -= diff * 0.15;
  }

  // Generate X and Y coordinates
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const points = data.map((point, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const y =
      height -
      paddingBottom -
      ((point.value - minVal) / (maxVal - minVal)) * chartHeight;
    return { x, y, value: point.value, rawTime: point.timestamp };
  });

  // Construct SVG Path string for the line
  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  // Construct SVG Path string for the filled gradient area under the line
  const areaPath = `
    ${linePath} 
    L ${points[points.length - 1].x.toFixed(1)} ${(height - paddingBottom).toFixed(1)} 
    L ${points[0].x.toFixed(1)} ${(height - paddingBottom).toFixed(1)} 
    Z
  `;

  // Colors config based on selection
  const colorMap = {
    red: {
      stroke: '#e5a900', // gold
      gradientStart: 'rgba(229, 169, 0, 0.2)',
      gradientStop: 'rgba(229, 169, 0, 0)',
    },
    cyan: {
      stroke: '#0ea5e9', // sky-500
      gradientStart: 'rgba(14, 165, 233, 0.15)',
      gradientStop: 'rgba(14, 165, 233, 0)',
    },
    orange: {
      stroke: '#f59e0b', // amber-500
      gradientStart: 'rgba(245, 158, 11, 0.15)',
      gradientStop: 'rgba(245, 158, 11, 0)',
    },
    emerald: {
      stroke: '#10b981', // emerald-500
      gradientStart: 'rgba(16, 185, 129, 0.15)',
      gradientStop: 'rgba(16, 185, 129, 0)',
    },
  };

  const currentColors = colorMap[color] || colorMap.cyan;

  // Formatter for bottom time labels (show hours:minutes:seconds)
  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '';
    }
  };

  // Intermediate grid lines
  const gridLinesY = [
    minVal + (maxVal - minVal) * 0.25,
    minVal + (maxVal - minVal) * 0.5,
    minVal + (maxVal - minVal) * 0.75,
  ];

  return (
    <div className="flex flex-col bg-[#0d1017]/80 backdrop-blur-md border border-slate-900 rounded-3xl p-5 w-full hover:border-[#e5a900]/30 transition-all duration-300 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 font-semibold text-sm tracking-wide uppercase">{label}</span>
        <div className="flex items-center space-x-3 text-xs text-slate-500 font-medium">
          <span>Min: <strong className="text-slate-300">{minVal.toFixed(unit === 'V' ? 1 : 0)}{unit}</strong></span>
          <span>•</span>
          <span>Max: <strong className="text-slate-300">{maxVal.toFixed(unit === 'V' ? 1 : 0)}{unit}</strong></span>
        </div>
      </div>

      <div className="relative w-full h-[150px]">
        <svg className="w-full h-full overflow-visible" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={currentColors.stroke} stopOpacity="0.25" />
              <stop offset="100%" stopColor={currentColors.stroke} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {gridLinesY.map((yVal, idx) => {
            const y =
              height -
              paddingBottom -
              ((yVal - minVal) / (maxVal - minVal)) * chartHeight;
            return (
              <line
                key={idx}
                x1={paddingLeft}
                y1={y}
                x2={width - paddingRight}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Base bottom axis line */}
          <line
            x1={paddingLeft}
            y1={height - paddingBottom}
            x2={width - paddingRight}
            y2={height - paddingBottom}
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Left Y Axis line */}
          <line
            x1={paddingLeft}
            y1={paddingTop}
            x2={paddingLeft}
            y2={height - paddingBottom}
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Fill Area Chart */}
          <path d={areaPath} fill={`url(#gradient-${color})`} />

          {/* Stroke Chart Line */}
          <path
            d={linePath}
            fill="none"
            stroke={currentColors.stroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all duration-300"
          />

          {/* Data points markers */}
          {points.map((p, idx) => (
            <circle
              key={idx}
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="#0f172a"
              stroke={currentColors.stroke}
              strokeWidth="2"
              className="hover:r-5 hover:stroke-white transition-all cursor-pointer"
            >
              <title>{`${p.value.toFixed(1)}${unit} @ ${formatTime(p.rawTime)}`}</title>
            </circle>
          ))}

          {/* Y-Axis Value Indicators */}
          <text
            x={paddingLeft - 10}
            y={paddingTop + 4}
            fill="#64748b"
            fontSize="10"
            fontWeight="bold"
            textAnchor="end"
          >
            {maxVal.toFixed(unit === 'V' ? 1 : 0)}
          </text>
          <text
            x={paddingLeft - 10}
            y={height - paddingBottom + 3}
            fill="#64748b"
            fontSize="10"
            fontWeight="bold"
            textAnchor="end"
          >
            {minVal.toFixed(unit === 'V' ? 1 : 0)}
          </text>

          {/* X-Axis Time indicators (first and last points) */}
          <text
            x={points[0].x}
            y={height - 8}
            fill="#64748b"
            fontSize="9"
            fontWeight="semibold"
            textAnchor="start"
          >
            {formatTime(points[0].rawTime)}
          </text>
          <text
            x={points[points.length - 1].x}
            y={height - 8}
            fill="#64748b"
            fontSize="9"
            fontWeight="semibold"
            textAnchor="end"
          >
            {formatTime(points[points.length - 1].rawTime)}
          </text>
        </svg>
      </div>
    </div>
  );
}
