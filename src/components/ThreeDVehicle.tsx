'use client';

import React, { useRef, useEffect, useState } from 'react';

// 3D Point Interface
interface Point3D {
  x: number;
  y: number;
  z: number;
}

// 3D Cyber Truck Model Vertices
const carVertices: Point3D[] = [
  // Chassis bottom frame
  { x: -110, y: 15, z: -35 }, // 0: Front Left bumper
  { x: -110, y: 15, z: 35 },  // 1: Front Right bumper
  { x: 110, y: 15, z: 35 },   // 2: Rear Right bumper
  { x: 110, y: 15, z: -35 },  // 3: Rear Left bumper

  // Cabin Base/Beltline
  { x: -80, y: -5, z: -35 },  // 4: Front Left hood base
  { x: -80, y: -5, z: 35 },   // 5: Front Right hood base
  { x: 95, y: -5, z: 35 },    // 6: Rear Right deck
  { x: 95, y: -5, z: -35 },   // 7: Rear Left deck

  // Roof / Apex
  { x: 5, y: -45, z: -25 },   // 8: Left Apex
  { x: 5, y: -45, z: 25 },    // 9: Right Apex
  { x: 75, y: -20, z: 28 },   // 10: Rear Right roof slope
  { x: 75, y: -20, z: -28 },  // 11: Rear Left roof slope
];

// Lines connecting the vertices
const carEdges = [
  // Bottom frame
  [0, 1], [1, 2], [2, 3], [3, 0],
  // Beltline
  [4, 5], [5, 6], [6, 7], [7, 4],
  // Verticals
  [0, 4], [1, 5], [2, 6], [3, 7],
  // Windshield & Hood
  [4, 8], [5, 9],
  // Front Bumper Slope
  [0, 4], [1, 5],
  // Roof apex
  [8, 9],
  // Rear slope
  [8, 11], [9, 10], [10, 11], [8, 4], [9, 5],
  // Tailgate
  [6, 10], [7, 11],
  // Connecting apex to rear deck corners
  [10, 6], [11, 7]
];

// Wheel Centers
const wheelCenters = [
  { x: -65, y: 15, z: -37, name: 'FL' },
  { x: -65, y: 15, z: 37, name: 'FR' },
  { x: 65, y: 15, z: 37, name: 'RR' },
  { x: 65, y: 15, z: 37, name: 'RL' }
];

interface ThreeDVehicleProps {
  speed?: number;
  engineTemp?: number;
  batteryVoltage?: number;
}

export default function ThreeDVehicle({ speed = 60, engineTemp = 90, batteryVoltage = 14.0 }: ThreeDVehicleProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeSensor, setActiveSensor] = useState<string | null>(null);

  // Rotation angles in radians
  const angleYRef = useRef<number>(-0.6); // Auto rot start Y
  const angleXRef = useRef<number>(0.2);  // Auto rot start X

  // Drag state
  const isDraggingRef = useRef<boolean>(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  // Animation settings
  const speedRef = useRef<number>(speed);
  const gridOffsetRef = useRef<number>(0);
  const wheelSpinRef = useRef<number>(0);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Determine warning/critical statuses
  const tempStatus = engineTemp > 105 ? 'CRITICAL' : engineTemp > 98 ? 'WARNING' : 'NORMAL';
  const voltStatus = batteryVoltage < 11.5 ? 'CRITICAL' : batteryVoltage < 11.8 ? 'WARNING' : 'NORMAL';
  const speedStatus = speed > 120 ? 'WARNING' : 'NORMAL';

  const tempColor = tempStatus === 'CRITICAL' ? '#ef4444' : tempStatus === 'WARNING' ? '#e5a900' : '#10b981';
  const voltColor = voltStatus === 'CRITICAL' ? '#ef4444' : voltStatus === 'WARNING' ? '#e5a900' : '#10b981';
  const speedColor = speedStatus === 'WARNING' ? '#ef4444' : '#10b981';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const resizeCanvas = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      canvas.width = (rect?.width || 500) * window.devicePixelRatio;
      canvas.height = 350 * window.devicePixelRatio;
      canvas.style.width = '100%';
      canvas.style.height = '350px';
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;
      const centerX = width / 2;
      const centerY = height / 2 + 10;
      const perspective = 300;

      // Update automatic animations (if not dragging)
      if (!isDraggingRef.current) {
        angleYRef.current += 0.005; // Slow rotation
      }

      gridOffsetRef.current = (gridOffsetRef.current + speedRef.current * 0.05) % 40;
      wheelSpinRef.current = (wheelSpinRef.current + speedRef.current * 0.003) % (Math.PI * 2);

      const cosY = Math.cos(angleYRef.current);
      const sinY = Math.sin(angleYRef.current);
      const cosX = Math.cos(angleXRef.current);
      const sinX = Math.sin(angleXRef.current);

      const project = (point: Point3D) => {
        const x1 = point.x * cosY - point.z * sinY;
        const z1 = point.x * sinY + point.z * cosY;

        const y2 = point.y * cosX - z1 * sinX;
        const z2 = point.y * sinX + z1 * cosX;

        const cameraDistance = 250;
        const finalZ = z2 + cameraDistance;

        const scale = perspective / Math.max(1, finalZ);
        const px = centerX + x1 * scale;
        const py = centerY + y2 * scale;

        return { x: px, y: py, depth: finalZ, visible: finalZ > 10 };
      };

      // Draw Grid / Ground
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
      ctx.lineWidth = 1;
      const gridZStart = -150;
      const gridZEnd = 250;
      const gridZStep = 40;

      for (let z = gridZStart - gridOffsetRef.current; z < gridZEnd; z += gridZStep) {
        const p1 = project({ x: -200, y: 35, z });
        const p2 = project({ x: 200, y: 35, z });
        if (p1.visible && p2.visible) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      for (let x = -200; x <= 200; x += 50) {
        const p1 = project({ x, y: 35, z: gridZStart });
        const p2 = project({ x, y: 35, z: gridZEnd });
        if (p1.visible && p2.visible) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      const projectedVertices = carVertices.map(project);

      // Determine wireframe pulse color based on overall status
      let strokeColor = 'rgba(229, 169, 0, 0.45)'; // default gold
      if (tempStatus === 'CRITICAL' || voltStatus === 'CRITICAL') {
        const isFlash = Math.floor(Date.now() / 250) % 2 === 0;
        strokeColor = isFlash ? 'rgba(239, 68, 68, 0.85)' : 'rgba(239, 68, 68, 0.2)';
      } else if (tempStatus === 'WARNING' || voltStatus === 'WARNING') {
        const isFlash = Math.floor(Date.now() / 400) % 2 === 0;
        strokeColor = isFlash ? 'rgba(229, 169, 0, 0.7)' : 'rgba(229, 169, 0, 0.25)';
      }

      // Draw Car Edges
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = strokeColor;
      carEdges.forEach(([start, end]) => {
        const p1 = projectedVertices[start];
        const p2 = projectedVertices[end];
        if (p1.visible && p2.visible) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      });

      // Draw Wheels
      ctx.lineWidth = 1;
      wheelCenters.forEach((center) => {
        const r = 16;
        const width = 8;
        const outerZOffset = center.z > 0 ? width : -width;
        const segments = 8;

        const projectedOuterPoints: { x: number; y: number }[] = [];
        const projectedInnerPoints: { x: number; y: number }[] = [];

        for (let i = 0; i < segments; i++) {
          const theta = (i * Math.PI * 2) / segments + wheelSpinRef.current;
          const wx = center.x + r * Math.cos(theta);
          const wy = center.y + r * Math.sin(theta);

          const outerP = project({ x: wx, y: wy, z: center.z + outerZOffset });
          projectedOuterPoints.push(outerP);

          const innerP = project({ x: wx, y: wy, z: center.z - outerZOffset });
          projectedInnerPoints.push(innerP);
        }

        // Draw Outer Circle
        ctx.strokeStyle = (tempStatus === 'CRITICAL' || voltStatus === 'CRITICAL') ? 'rgba(239, 68, 68, 0.65)' : 'rgba(229, 169, 0, 0.6)';
        ctx.beginPath();
        ctx.moveTo(projectedOuterPoints[0].x, projectedOuterPoints[0].y);
        for (let i = 1; i < segments; i++) {
          ctx.lineTo(projectedOuterPoints[i].x, projectedOuterPoints[i].y);
        }
        ctx.closePath();
        ctx.stroke();

        // Draw Inner Circle
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
        ctx.beginPath();
        ctx.moveTo(projectedInnerPoints[0].x, projectedInnerPoints[0].y);
        for (let i = 1; i < segments; i++) {
          ctx.lineTo(projectedInnerPoints[i].x, projectedInnerPoints[i].y);
        }
        ctx.closePath();
        ctx.stroke();

        // Draw Spokes
        ctx.strokeStyle = (tempStatus === 'CRITICAL' || voltStatus === 'CRITICAL') ? 'rgba(239, 68, 68, 0.25)' : 'rgba(229, 169, 0, 0.25)';
        for (let i = 0; i < segments; i++) {
          ctx.beginPath();
          ctx.moveTo(projectedOuterPoints[i].x, projectedOuterPoints[i].y);
          ctx.lineTo(projectedInnerPoints[i].x, projectedInnerPoints[i].y);
          ctx.stroke();
        }
      });

      // Active dynamic sensors list
      const activeSensorsList = [
        { id: 'temp', label: `Động cơ: ${engineTemp.toFixed(0)}°C`, x: -90, y: -2, z: 0, color: tempColor },
        { id: 'voltage', label: `Ắc quy: ${batteryVoltage.toFixed(1)}V`, x: -50, y: -10, z: -20, color: voltColor },
        { id: 'speed', label: `Tốc độ: ${speed.toFixed(0)} km/h`, x: 20, y: -25, z: 0, color: speedColor }
      ];

      // Draw Glowing Sensor Nodes
      activeSensorsList.forEach((sensor) => {
        const p = project(sensor);
        if (p.visible) {
          const isActive = activeSensor === sensor.id;
          const nodeRadius = isActive ? 8 : 5;
          const pulseScale = 1 + 0.35 * Math.sin(Date.now() * 0.008);

          // Inner glow aura
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, nodeRadius * 4 * pulseScale);
          grad.addColorStop(0, sensor.color);
          grad.addColorStop(0.35, `${sensor.color}44`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, nodeRadius * 4 * pulseScale, 0, Math.PI * 2);
          ctx.fill();

          // Core node point
          ctx.fillStyle = isActive ? '#ffffff' : sensor.color;
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, nodeRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Floating label
          ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'left';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 4;
          ctx.fillText(`• ${sensor.label}`, p.x + 10, p.y - 2);
          ctx.shadowBlur = 0;
        }
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [activeSensor, tempStatus, voltStatus, tempColor, voltColor, speedColor, engineTemp, batteryVoltage, speed]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = {
      x: e.clientX,
      y: e.clientY
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;

    angleYRef.current += deltaX * 0.01;
    angleXRef.current = Math.max(-0.5, Math.min(0.6, angleXRef.current + deltaY * 0.01));

    previousMousePositionRef.current = {
      x: e.clientX,
      y: e.clientY
    };
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  return (
    <div ref={containerRef} className="relative w-full border border-slate-900 bg-slate-950/80 rounded-3xl p-6 shadow-xl overflow-hidden group">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        className="w-full h-[350px] cursor-grab active:cursor-grabbing block"
      />

      <div className="absolute top-4 left-4 pointer-events-none select-none">
        <span className="text-[9px] font-black text-[#e5a900] bg-black px-2 py-0.5 rounded border border-[#e5a900]/30 tracking-widest uppercase">
          Digital Twin Active
        </span>
        <div className="text-[10px] text-slate-500 font-mono mt-1">X-Pitch: {angleXRef.current.toFixed(2)} | Y-Yaw: {angleYRef.current.toFixed(2)}</div>
      </div>

      <div className="absolute top-4 right-4 text-right pointer-events-none select-none">
        <span className="text-[9px] text-slate-500 font-bold block uppercase tracking-wide">3D Twin</span>
        <span className="text-[8px] text-slate-650 font-semibold block">Kéo chuột để xoay mô hình</span>
      </div>

      {/* Interactive Node HUD Detail Display */}
      <div className="mt-4 pt-4 border-t border-slate-900 grid grid-cols-3 gap-2">
        {[
          { id: 'temp', label: `Nhiệt độ`, spec: `${engineTemp.toFixed(0)}°C`, color: tempColor },
          { id: 'voltage', label: `Điện áp`, spec: `${batteryVoltage.toFixed(1)}V`, color: voltColor },
          { id: 'speed', label: `Vận tốc`, spec: `${speed.toFixed(0)}km/h`, color: speedColor }
        ].map((sensor) => (
          <button
            key={sensor.id}
            onClick={() => setActiveSensor(activeSensor === sensor.id ? null : sensor.id)}
            className={`px-3 py-2.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider text-left transition-all duration-300 ${activeSensor === sensor.id
                ? 'bg-slate-900 text-white border-[#e5a900] shadow-[0_0_12px_rgba(229,169,0,0.18)]'
                : 'bg-black/55 text-slate-450 border-slate-900 hover:border-slate-800'
              }`}
          >
            <span className="block" style={{ color: sensor.color }}>
              ● {sensor.label}
            </span>
            <span className="text-[8px] text-slate-600 font-medium normal-case block mt-0.5 leading-normal">
              {sensor.spec}
            </span>
          </button>
        ))}
      </div>

      {/* Expanded sensor descriptions if clicked */}
      {activeSensor && (
        <div className="mt-3.5 bg-black/80 border border-slate-900 p-3.5 rounded-2xl animate-fade-in">
          {(() => {
            const currentSensor = [
              { id: 'temp', label: 'Nhiệt Độ Động Cơ', color: tempColor, desc: tempStatus === 'CRITICAL' ? 'CẢNH BÁO NGUY HIỂM: Động cơ quá nhiệt (>105°C)!' : tempStatus === 'WARNING' ? 'Cảnh báo: Nhiệt độ động cơ cao.' : 'Nhiệt độ lốc máy hoạt động bình thường.' },
              { id: 'voltage', label: 'Điện Áp Bình', color: voltColor, desc: voltStatus === 'CRITICAL' ? 'CẢNH BÁO NGUY HIỂM: Ắc quy yếu bình (<11.5V)!' : voltStatus === 'WARNING' ? 'Cảnh báo: Điện áp bình thấp.' : 'Điện áp ắc quy bình thường.' },
              { id: 'speed', label: 'Vận Tốc Vận Hành', color: speedColor, desc: speedStatus === 'WARNING' ? 'Cảnh báo: Xe đang vượt quá tốc độ cho phép.' : 'Vận tốc xe hiện tại.' }
            ].find(s => s.id === activeSensor);
            if (!currentSensor) return null;
            return (
              <div className="space-y-1">
                <h4 className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: currentSensor.color }}>
                  {currentSensor.label}
                </h4>
                <p className="text-[10px] text-slate-400 font-medium leading-relaxed mt-0.5">{currentSensor.desc}</p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
