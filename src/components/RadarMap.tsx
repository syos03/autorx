'use client';

import React, { useRef, useEffect, useState } from 'react';

interface RadarMapProps {
  speed: number;
  licensePlate: string;
}

export default function RadarMap({ speed, licensePlate }: RadarMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [coords, setCoords] = useState({ lat: 10.7626, lng: 106.6602 }); // Simulated HCMC coordinates
  const [heading, setHeading] = useState(0);

  // Keep track of vehicle travel index (angle)
  const travelAngleRef = useRef<number>(0);
  const radarSweepAngleRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = Date.now();

    // Set canvas dimensions
    canvas.width = 320;
    canvas.height = 200;

    // Center point of the radar grid
    const cx = 160;
    const cy = 100;
    const radius = 80;

    // Define track coordinates (complex racetrack loop centered at cx, cy)
    const getTrackPoint = (angle: number) => {
      // Custom track shape
      const rx = radius * 0.9 * (1 + 0.15 * Math.cos(3 * angle));
      const ry = radius * 0.65 * (1 + 0.1 * Math.sin(2 * angle));
      
      const x = cx + rx * Math.cos(angle);
      const y = cy + ry * Math.sin(angle);
      return { x, y };
    };

    // Pre-calculate track path for rendering
    const trackPoints: { x: number; y: number }[] = [];
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const theta = (i * Math.PI * 2) / steps;
      trackPoints.push(getTrackPoint(theta));
    }

    const render = () => {
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Update position along track based on speed
      // Speed in km/h translated to angular speed factor
      const speedFactor = speed * 0.005; 
      travelAngleRef.current = (travelAngleRef.current + speedFactor * dt) % (Math.PI * 2);

      // Update radar sweep rotation (constant speed)
      radarSweepAngleRef.current = (radarSweepAngleRef.current + 1.8 * dt) % (Math.PI * 2);

      // Draw loop
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw Radar Background Grids
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1;

      // Concentric circles
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.35, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshairs lines
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - radius * 1.1, cy);
      ctx.lineTo(cx + radius * 1.1, cy);
      ctx.moveTo(cx, cy - radius * 1.1);
      ctx.lineTo(cx, cy + radius * 1.1);
      ctx.stroke();

      // 2. Draw Racetrack Road (Digital Map Outline)
      ctx.strokeStyle = 'rgba(229, 169, 0, 0.18)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(trackPoints[0].x, trackPoints[0].y);
      for (let i = 1; i <= steps; i++) {
        ctx.lineTo(trackPoints[i].x, trackPoints[i].y);
      }
      ctx.stroke();

      // Inner glowing core road line
      ctx.strokeStyle = 'rgba(229, 169, 0, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw Checkpoints
      const checkPoints = [
        { label: 'Gara A&K', angle: 0 },
        { label: 'Trạm kiểm định', angle: Math.PI * 0.6 },
        { label: 'Trạm sạc', angle: Math.PI * 1.3 }
      ];

      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      checkPoints.forEach((cp) => {
        const pt = getTrackPoint(cp.angle);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(cp.label, pt.x, pt.y - 5);
      });

      // 3. Draw Radar Sweep (Rotating slice glow)
      const sweepX = cx + radius * 1.1 * Math.cos(radarSweepAngleRef.current);
      const sweepY = cy + radius * 1.1 * Math.sin(radarSweepAngleRef.current);
      
      const radarGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.1);
      radarGrad.addColorStop(0, 'rgba(229, 169, 0, 0.08)');
      radarGrad.addColorStop(0.7, 'rgba(229, 169, 0, 0.03)');
      radarGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = radarGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(
        cx,
        cy,
        radius * 1.1,
        radarSweepAngleRef.current - 0.2,
        radarSweepAngleRef.current,
        false
      );
      ctx.closePath();
      ctx.fill();

      // Sweeping edge line
      ctx.strokeStyle = 'rgba(229, 169, 0, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sweepX, sweepY);
      ctx.stroke();

      // 4. Calculate Vehicle Marker placement and orientation
      const vehiclePos = getTrackPoint(travelAngleRef.current);
      
      // Calculate tangent heading angle for orienting the vehicle pointer
      const nextPos = getTrackPoint(travelAngleRef.current + 0.01);
      const currentHeading = Math.atan2(nextPos.y - vehiclePos.y, nextPos.x - vehiclePos.x);

      // Emit small trails behind car if it is moving
      if (speed > 0) {
        ctx.fillStyle = 'rgba(229, 169, 0, 0.25)';
        for (let i = 1; i <= 3; i++) {
          const trailAngle = travelAngleRef.current - i * 0.06;
          const trailPos = getTrackPoint(trailAngle);
          ctx.beginPath();
          ctx.arc(trailPos.x, trailPos.y, 3 - i * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Vehicle Marker (glowing pointer)
      ctx.save();
      ctx.translate(vehiclePos.x, vehiclePos.y);
      ctx.rotate(currentHeading);

      // Pulse glow aura
      const pulseRadius = 5 + 3 * Math.sin(now * 0.01);
      const markerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, pulseRadius * 2);
      markerGrad.addColorStop(0, 'rgba(229, 169, 0, 0.65)');
      markerGrad.addColorStop(1, 'rgba(229, 169, 0, 0)');
      ctx.fillStyle = markerGrad;
      ctx.beginPath();
      ctx.arc(0, 0, pulseRadius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Core arrow symbol
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e5a900';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // 5. Update Latitude and Longitude readouts (simulated around HCMC)
      // Base: Lat 10.7626, Lng 106.6602
      // Rotate coordinates in circle offset proportional to track travel
      const latOffset = 0.0055 * Math.sin(travelAngleRef.current);
      const lngOffset = 0.0095 * Math.cos(travelAngleRef.current);
      
      setCoords({
        lat: 10.7626 + latOffset,
        lng: 106.6602 + lngOffset
      });

      // Heading in degrees (0 to 359)
      let headingDegrees = Math.round((currentHeading * 180) / Math.PI);
      if (headingDegrees < 0) headingDegrees += 360;
      setHeading(headingDegrees);

      animId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animId);
  }, [speed]);

  return (
    <div className="flex flex-col bg-[#0d1017]/80 backdrop-blur-md border border-slate-900 rounded-3xl p-5 w-full hover:border-[#e5a900]/30 transition-all duration-300 shadow-lg">
      <div className="flex items-center justify-between mb-3 border-b border-slate-900 pb-2">
        <div>
          <span className="text-[9px] text-[#e5a900] font-black uppercase tracking-widest block">HUD Navigation</span>
          <h3 className="text-slate-200 font-extrabold text-xs uppercase tracking-wider">
            Bản đồ Giám sát Hành trình
          </h3>
        </div>
        <span className="text-[8px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 px-2 py-0.5 rounded font-black select-none animate-pulse">
          GPS CONNECTED
        </span>
      </div>

      {/* Radar Map Canvas Wrapper */}
      <div className="relative flex justify-center items-center bg-black/45 rounded-2xl border border-slate-950 overflow-hidden">
        <canvas ref={canvasRef} className="block max-w-full" />
        
        {/* Floating digital dashboard specs */}
        <div className="absolute bottom-2 left-3 pointer-events-none select-none font-mono text-[8px] text-slate-500 space-y-0.5 leading-none">
          <div>LAT: <span className="text-slate-350">{coords.lat.toFixed(6)}° N</span></div>
          <div>LNG: <span className="text-slate-350">{coords.lng.toFixed(6)}° E</span></div>
        </div>

        <div className="absolute bottom-2 right-3 pointer-events-none select-none font-mono text-[8px] text-slate-500 text-right space-y-0.5 leading-none">
          <div>HDG: <span className="text-slate-350">{heading}°</span></div>
          <div>SPD: <span className="text-[#e5a900] font-bold">{speed.toFixed(0)} km/h</span></div>
        </div>
      </div>
    </div>
  );
}
