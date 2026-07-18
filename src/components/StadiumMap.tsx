import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Sector, SafetyAlert } from "../types";
import { Users, ShieldAlert, Flame, Compass, MapPin, Sparkles, Accessibility } from "lucide-react";
import { motion } from "motion/react";

interface StadiumMapProps {
  sectors: Sector[];
  activeAlerts: SafetyAlert[];
  selectedSectorId: string | null;
  onSelectSector: (sectorId: string) => void;
  staffMode?: boolean;
}

// Coordinates
const gateCoords: Record<string, [number, number]> = {
  A: [250, 35],
  B: [365, 80],
  C: [425, 200],
  D: [365, 320],
  E: [250, 365],
  F: [135, 320],
  G: [75, 200],
  H: [135, 80]
};

const sectorCoords: Record<string, [number, number]> = {
  S1: [250, 95],
  S2: [250, 140],
  S3: [315, 200],
  S4: [340, 200],
  S5: [250, 285],
  S6: [145, 200]
};

const gates = [
  { id: "A", x: 250, y: 35 },
  { id: "B", x: 365, y: 80 },
  { id: "C", x: 425, y: 200 },
  { id: "D", x: 365, y: 320 },
  { id: "E", x: 250, y: 365 },
  { id: "F", x: 135, y: 320 },
  { id: "G", x: 75, y: 200 },
  { id: "H", x: 135, y: 80 }
];

// Polar Curved Path Generation
const getPathPoints = (gId: string, sId: string) => {
  const start = gateCoords[gId] || [135, 320];
  const end = sectorCoords[sId] || [250, 285];
  const pts: [number, number][] = [start];

  const angleStart = Math.atan2(start[1] - 200, start[0] - 250);
  const angleEnd = Math.atan2(end[1] - 200, end[0] - 250);
  let delta = angleEnd - angleStart;
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;

  const rIntermediate = 142;
  pts.push([
    250 + rIntermediate * Math.cos(angleStart + delta * 0.33),
    200 + rIntermediate * Math.sin(angleStart + delta * 0.33)
  ]);
  pts.push([
    250 + rIntermediate * Math.cos(angleStart + delta * 0.66),
    200 + rIntermediate * Math.sin(angleStart + delta * 0.66)
  ]);
  pts.push(end);
  return pts;
};

// Helper for rendering annular sector (Circular Rings)
const getAnnularSectorPath = (
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngleDegrees: number,
  endAngleDegrees: number
) => {
  const toRadians = (deg: number) => (deg * Math.PI) / 180;
  const startAngleRad = toRadians(startAngleDegrees);
  const endAngleRad = toRadians(endAngleDegrees);

  const x1_inner = cx + rInner * Math.cos(startAngleRad);
  const y1_inner = cy + rInner * Math.sin(startAngleRad);
  const x2_inner = cx + rInner * Math.cos(endAngleRad);
  const y2_inner = cy + rInner * Math.sin(endAngleRad);

  const x1_outer = cx + rOuter * Math.cos(startAngleRad);
  const y1_outer = cy + rOuter * Math.sin(startAngleRad);
  const x2_outer = cx + rOuter * Math.cos(endAngleRad);
  const y2_outer = cy + rOuter * Math.sin(endAngleRad);

  const largeArcFlag = Math.abs(endAngleDegrees - startAngleDegrees) > 180 ? 1 : 0;

  return `
    M ${x1_inner} ${y1_inner}
    A ${rInner} ${rInner} 0 ${largeArcFlag} 1 ${x2_inner} ${y2_inner}
    L ${x2_outer} ${y2_outer}
    A ${rOuter} ${rOuter} 0 ${largeArcFlag} 0 ${x1_outer} ${y1_outer}
    Z
  `;
};

export default function StadiumMap({
  sectors,
  activeAlerts,
  selectedSectorId,
  onSelectSector,
  staffMode = false
}: StadiumMapProps) {
  // State for Navigation Panel
  const [startGate, setStartGate] = useState<string>("F");
  const [stepFree, setStepFree] = useState<boolean>(false);
  const [activeDest, setActiveDest] = useState<string>("food");
  const [selectedSection, setSelectedSection] = useState<string>("112");

  // Sync selected sector with section select
  useEffect(() => {
    if (selectedSectorId) {
      const mapping: Record<string, string> = {
        S1: "101",
        S2: "201",
        S3: "VIP-1",
        S4: "103",
        S5: "112",
        S6: "125"
      };
      if (mapping[selectedSectorId]) {
        setSelectedSection(mapping[selectedSectorId]);
      }
    }
  }, [selectedSectorId]);

  const currentSectorId = selectedSectorId || "S5";

  // Memoized path and routing calculations
  const { pathD, calculatedDistance, calculatedTime } = useMemo(() => {
    const points = getPathPoints(startGate, currentSectorId);
    const d = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");

    const startPoint = gateCoords[startGate] || [135, 320];
    const endPoint = sectorCoords[currentSectorId] || [250, 285];
    const distPixels = Math.sqrt((startPoint[0] - endPoint[0]) ** 2 + (startPoint[1] - endPoint[1]) ** 2);
    let dist = Math.round(distPixels * 1.5);
    if (dist < 50) dist = 50;
    let time = (dist / 72);
    if (stepFree) {
      time += 1.2;
      dist += 30;
    }
    return { pathD: d, calculatedDistance: dist, calculatedTime: time };
  }, [startGate, currentSectorId, stepFree]);

  const isCrowdedRoute = useMemo(() => {
    return sectors.some(s => s.crowdDensity === "High" || s.crowdDensity === "Critical");
  }, [sectors]);

  // Sector Color Mapping
  const getSectorStyle = useCallback((sec: Sector | undefined) => {
    if (!sec) return { fill: "#065f46", stroke: "rgba(255,255,255,0.15)", strokeWidth: "1" };
    const isSelected = selectedSectorId === sec.id;
    const stroke = isSelected ? "#38bdf8" : "rgba(255,255,255,0.15)";
    const strokeWidth = isSelected ? "2.5" : "1";

    if (sec.status === "Evacuate") {
      return { fill: "#7f1d1d", stroke: "#ef4444", strokeWidth: isSelected ? "3" : "1.5", className: "animate-pulse" };
    }

    switch (sec.crowdDensity) {
      case "Critical":
        return { fill: "#7f1d1d", stroke: "#ef4444", strokeWidth };
      case "High":
        return { fill: "#b45309", stroke: "#f97316", strokeWidth };
      case "Medium":
        return { fill: "#a16207", stroke: "#eab308", strokeWidth };
      case "Low":
      default:
        return { fill: "#065f46", stroke: "#34d399", strokeWidth };
    }
  }, [selectedSectorId]);

  // Shared SVG Map Render
  const renderSvgMap = () => (
    <svg viewBox="0 0 500 400" className="w-full max-w-[440px] h-auto drop-shadow-2xl">
      {/* BACKGROUND PITCH (Football Field) */}
      <rect x="195" y="165" width="110" height="70" rx="4" fill="#0c4a30" stroke="#10b981" strokeWidth="1" />
      <line x1="250" y1="165" x2="250" y2="235" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="250" cy="200" r="14" fill="none" stroke="#10b981" strokeWidth="1" />
      <rect x="195" y="180" width="12" height="40" fill="none" stroke="#10b981" strokeWidth="1" />
      <rect x="293" y="180" width="12" height="40" fill="none" stroke="#10b981" strokeWidth="1" />
      <text x="250" y="204" textAnchor="middle" fill="#10b981" opacity="0.25" fontSize="8" fontFamily="monospace" fontWeight="bold">
        FIFA 2026
      </text>

      {/* --- SECTORS (ANNULAR WEDGES) --- */}
      {/* North S1 (Inner Top) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 1"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S1")}
        d={getAnnularSectorPath(250, 200, 80, 115, 232, 308)}
        {...getSectorStyle(sectors[0])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S1")}
      />
      {/* North S2 (Outer Top) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 2"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S2")}
        d={getAnnularSectorPath(250, 200, 122, 160, 232, 308)}
        {...getSectorStyle(sectors[1])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S2")}
      />

      {/* East S3 (Inner Right) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 3"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S3")}
        d={getAnnularSectorPath(250, 200, 80, 115, -38, 38)}
        {...getSectorStyle(sectors[2])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S3")}
      />
      {/* East S4 (Outer Right) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 4"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S4")}
        d={getAnnularSectorPath(250, 200, 122, 160, -38, 38)}
        {...getSectorStyle(sectors[3])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S4")}
      />

      {/* South S5 (Inner Bottom) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 5"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S5")}
        d={getAnnularSectorPath(250, 200, 80, 115, 52, 128)}
        {...getSectorStyle(sectors[4])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S5")}
      />
      {/* South S5 (Outer Bottom) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 5 Outer"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S5")}
        d={getAnnularSectorPath(250, 200, 122, 160, 52, 128)}
        {...getSectorStyle(sectors[4])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S5")}
      />

      {/* West S6 (Inner Left) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 6"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S6")}
        d={getAnnularSectorPath(250, 200, 80, 115, 142, 218)}
        {...getSectorStyle(sectors[5])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S6")}
      />
      {/* West S6 (Outer Left) */}
      <path
        role="button"
        tabIndex={0}
        aria-label="Select Sector 6 Outer"
        onKeyDown={(e) => e.key === "Enter" && onSelectSector("S6")}
        d={getAnnularSectorPath(250, 200, 122, 160, 142, 218)}
        {...getSectorStyle(sectors[5])}
        className="cursor-pointer transition-all duration-300 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        onClick={() => onSelectSector("S6")}
      />

      {/* BEACONS / SAFETY ALERTS */}
      {activeAlerts.map((alert) => {
        if (alert.status !== "Active") return null;
        const coords: Record<string, [number, number]> = {
          S1: [250, 95], S2: [250, 140], S3: [315, 200], S4: [340, 200], S5: [250, 285], S6: [145, 200]
        };
        const pt = coords[alert.sectorId];
        if (!pt) return null;

        const isCritical = alert.severity === "Critical";
        const isWarning = alert.severity === "Warning";
        const color = isCritical ? "#ef4444" : isWarning ? "#f59e0b" : "#3b82f6";
        const textColorClass = isCritical ? "text-red-400" : isWarning ? "text-amber-400" : "text-blue-400";
        const bgClass = isCritical ? "bg-red-950/80" : isWarning ? "bg-amber-950/80" : "bg-blue-950/80";

        return (
          <g key={alert.id} className="pointer-events-none transition-all z-50">
            <circle cx={pt[0]} cy={pt[1]} r="16" fill="none" stroke={color} strokeWidth="2" className="animate-ping" style={{ transformOrigin: `${pt[0]}px ${pt[1]}px` }} />
            <circle cx={pt[0]} cy={pt[1]} r="7" fill={color} stroke="#05070a" strokeWidth="2" />
            
            <foreignObject x={pt[0] - 70} y={pt[1] + 10} width="140" height="60" className="overflow-visible pointer-events-none">
              <div className={`p-1.5 rounded border border-white/20 shadow-xl backdrop-blur-md text-center ${bgClass}`}>
                <div className={`font-bold text-[9px] uppercase tracking-wider ${textColorClass} mb-0.5 flex items-center justify-center gap-1`}>
                  {isCritical ? <Flame className="h-2.5 w-2.5" /> : isWarning ? <ShieldAlert className="h-2.5 w-2.5" /> : <div className="h-2.5 w-2.5 rounded-full bg-blue-400/20 flex items-center justify-center"><div className="h-1.5 w-1.5 rounded-full bg-blue-400" /></div>}
                  {alert.severity} ISSUE
                </div>
                <div className="text-[8.5px] text-white/95 leading-tight line-clamp-2">
                  {alert.message}
                </div>
              </div>
            </foreignObject>
          </g>
        );
      })}

      {/* NAVIGATION ACTIVE GLOW PATH */}
      {!staffMode && selectedSectorId && (
        <g className="pointer-events-none">
          <path d={pathD} fill="none" stroke="rgba(34, 211, 238, 0.3)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD} fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* NAVIGATION TARGET PIN */}
      {!staffMode && selectedSectorId && (() => {
        const coords: Record<string, [number, number]> = {
          S1: [250, 95], S2: [250, 140], S3: [315, 200], S4: [340, 200], S5: [250, 285], S6: [145, 200]
        };
        const pt = coords[selectedSectorId];
        if (!pt) return null;
        return (
          <g className="pointer-events-none">
            <circle cx={pt[0]} cy={pt[1]} r="11" fill="none" stroke="#eab308" strokeWidth="1.5" className="animate-ping" style={{ transformOrigin: `${pt[0]}px ${pt[1]}px` }} />
            <circle cx={pt[0]} cy={pt[1]} r="5" fill="#eab308" stroke="#f97316" strokeWidth="1.5" />
          </g>
        );
      })()}

      {/* WEDGES OCCUPANCY LABELS */}
      {[
        { x: 250, y: 100, secId: "S1" },
        { x: 350, y: 200, secId: "S3" },
        { x: 250, y: 300, secId: "S5" },
        { x: 150, y: 200, secId: "S6" }
      ].map(lbl => {
        const sec = sectors.find(s => s.id === lbl.secId);
        if (!sec) return null;
        const pct = Math.round((sec.occupancy / sec.capacity) * 100);
        return (
          <g key={lbl.secId} className="pointer-events-none">
            <rect x={lbl.x - 16} y={lbl.y - 9} width="32" height="18" rx="4" fill="#070b15" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" />
            <text x={lbl.x} y={lbl.y + 4} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold" fontFamily="monospace">
              {pct}%
            </text>
          </g>
        );
      })}

      {/* GATES LABELS / BUTTONS */}
      {gates.map((g) => {
        const isActive = !staffMode && startGate === g.id;
        return (
          <g key={g.id} className="cursor-pointer group" onClick={() => !staffMode && setStartGate(g.id)}>
            {isActive ? (
              <g>
                <circle cx={g.x} cy={g.y} r="14" fill="rgba(34, 211, 238, 0.2)" stroke="#22d3ee" strokeWidth="2" />
                <circle cx={g.x} cy={g.y} r="7" fill="#070b15" stroke="#22d3ee" strokeWidth="2" />
                <circle cx={g.x} cy={g.y} r="2.5" fill="#22d3ee" />
              </g>
            ) : (
              <g>
                <rect x={g.x - 9} y={g.y - 9} width="18" height="18" rx="4" fill="#0a0d14" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="1" className="transition-colors group-hover:stroke-white/40" />
                <text x={g.x} y={g.y + 3.5} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold" fontFamily="monospace" className="select-none transition-colors group-hover:fill-white">
                  {g.id}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );

  const renderLegend = () => (
    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono bg-[#05070a] p-2 rounded-lg border border-white/10 mt-2">
      <span className="text-slate-100 font-bold">CROWD LEVEL:</span>
      <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /><span className="text-slate-100">0-39%</span></div>
      <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-500" /><span className="text-slate-100">40-59%</span></div>
      <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" /><span className="text-slate-100">60-79%</span></div>
      <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" /><span className="text-slate-100">80-89%</span></div>
      <div className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-800" /><span className="text-slate-100">90%+</span></div>
    </div>
  );

  const renderDetailsBox = () => {
    if (!selectedSectorId) {
      return (
        <div className="bg-[#05070a] border border-white/10 rounded-lg p-3 text-center text-xs text-slate-100 italic mt-4">
          💡 Select any sector block on the map above to view occupancy rates, available facilities, and real-time security telemetry.
        </div>
      );
    }
    const sec = sectors.find(s => s.id === selectedSectorId);
    if (!sec) return null;
    const alert = activeAlerts.find(a => a.sectorId === selectedSectorId && a.status === "Active");
    return (
      <div className={`p-4 rounded-lg border text-xs mt-4 transition-all ${alert ? "bg-red-950/20 border-red-900/60" : "bg-[#05070a] border-white/10"}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-white text-sm">{sec.name}</span>
              <span className="text-[9px] bg-[#0a0d14] text-slate-100 px-1.5 py-0.5 rounded font-mono font-semibold uppercase">{sec.id}</span>
            </div>
            <p className="text-[11px] text-slate-100 mt-1 flex items-center gap-1 font-mono">
              <Users className="h-3.5 w-3.5 text-slate-100" />
              <span>Occupancy: {sec.occupancy.toLocaleString()} / {sec.capacity.toLocaleString()}</span>
              <span className="text-slate-100">({Math.round((sec.occupancy / sec.capacity) * 100)}%)</span>
            </p>
          </div>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${sec.crowdDensity === "Critical" ? "bg-rose-950 text-rose-400" : sec.crowdDensity === "High" ? "bg-orange-950 text-orange-400" : sec.crowdDensity === "Medium" ? "bg-yellow-950 text-yellow-400" : "bg-emerald-950 text-emerald-400"}`}>
            {sec.crowdDensity}
          </span>
        </div>

        {alert && (
          <div className="mt-2.5 p-2 bg-red-950/40 border border-red-900 rounded flex items-start gap-2 text-[11px]">
            <ShieldAlert className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-red-400 uppercase mr-1">Alert:</span>
              <span>{alert.message}</span>
            </div>
          </div>
        )}

        {/* Smart Rerouting Notice */}
        {(sec.crowdDensity === "High" || sec.crowdDensity === "Critical") && !alert && (
          <div className="mt-2.5 p-2 bg-blue-950/40 border border-blue-900/60 rounded flex items-start gap-2 text-[11px]">
            <Compass className="h-4 w-4 text-blue-200 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-blue-200 uppercase mr-1">Smart Rerouting:</span>
              <span className="text-blue-100">This sector is bottlenecked. Please use alternate routes via {sec.id === 'S1' || sec.id === 'S8' ? 'East Gates' : 'North Gates'} for faster entry.</span>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-slate-100 font-bold mb-1">Facilities Available</span>
            <div className="flex flex-wrap gap-1">
              {sec.facilitiesAvailable.map(f => (
                <span key={f} className="bg-[#0a0d14] border border-white/10 text-slate-100 px-1.5 py-0.5 rounded text-[9px]">{f}</span>
              ))}
            </div>
          </div>
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-slate-100 font-bold mb-1">Evacuation Pathway</span>
            <div className="flex flex-wrap gap-1">
              {sec.emergencyExits.map(ex => (
                <span key={ex} className="bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 px-1.5 py-0.5 rounded text-[9px] font-mono flex items-center gap-0.5"><Flame className="h-2.5 w-2.5" />{ex}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Staff Mode View: Full width single map column
  if (staffMode) {
    return (
      <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-full">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Compass className="h-5 w-5 text-blue-400 animate-spin-slow" />
              <span>Interactive Grounds & Occupancy Map</span>
            </h2>
            <p className="text-xs text-slate-100 mt-0.5">Click any stadium zone to inspect crowd density and security telemetry.</p>
          </div>
          {renderLegend()}
        </div>

        <div className="relative flex-1 min-h-[300px] flex items-center justify-center bg-[#05070a] rounded-lg border border-white/10 overflow-hidden p-4">
          <div className="absolute top-3 right-3 text-[10px] font-mono text-slate-100 flex flex-col items-center">
            <span className="font-bold text-white mb-0.5">N ▲</span>
            <span>Pitch Orientation</span>
          </div>
          {renderSvgMap()}
          <div className="absolute bottom-3 left-3 bg-[#0a0d14]/90 border border-white/10 px-2 py-1 rounded flex items-center gap-1.5 text-[10px] font-mono text-slate-100">
            <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            <span>Real-time Map Stream Active</span>
          </div>
        </div>

        {renderDetailsBox()}
      </div>
    );
  }

  // Fan Mode View: Elegant 2-column sidebar layout
  return (
    <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Navigation Panel (Left Column) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div>
            <span className="sr-only">Interactive Grounds & Occupancy Map</span>
            <h1 className="text-2xl font-black text-white tracking-tight">Find your way</h1>
            <p className="text-xs text-slate-100 mt-1 leading-relaxed">
              Congestion-aware routes to seats, food, restrooms and services.
            </p>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-100 uppercase tracking-wider mb-1.5">Where are you now?</label>
            <select
              value={startGate}
              onChange={(e) => setStartGate(e.target.value)}
              className="w-full bg-[#05070a] border border-white/15 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              {gates.map(g => (
                <option key={g.id} value={g.id}>Gate {g.id}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 bg-[#05070a] border border-white/5 p-2.5 rounded-lg">
            <button
              onClick={() => setStepFree(!stepFree)}
              className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${stepFree ? "bg-emerald-500" : "bg-slate-700"}`}
            >
              <div className={`bg-white w-4 h-4 rounded-full shadow transition-all transform ${stepFree ? "translate-x-4" : ""}`} />
            </button>
            <div className="flex-1">
              <span className="text-[11px] font-bold text-white flex items-center gap-1">
                ♿ Step-free route
              </span>
              <p className="text-[10px] text-slate-100 leading-tight">
                Avoids stairs; prefers elevators. Usually slightly slower.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-100 uppercase tracking-wider mb-1.5">Destination</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "restroom", label: "Nearest restroom", sectorId: "S6" },
                { id: "food", label: "Nearest food stand", sectorId: "S5" },
                { id: "firstaid", label: "Nearest first aid", sectorId: "S1" },
                { id: "prayer", label: "Prayer room", sectorId: "S6" }
              ].map(dest => {
                const isSelected = activeDest === dest.id;
                return (
                  <button
                    key={dest.id}
                    onClick={() => {
                      setActiveDest(dest.id);
                      onSelectSector(dest.sectorId);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${isSelected ? "bg-[#0d2d1f]/40 border-emerald-500/80 text-emerald-400" : "bg-[#05070a] border-white/10 text-slate-100 hover:text-white"}`}
                  >
                    {dest.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-100 uppercase tracking-wider mb-1.5">Find my seat</label>
            <select
              value={selectedSection}
              onChange={(e) => {
                const secVal = e.target.value;
                setSelectedSection(secVal);
                const mapping: Record<string, string> = {
                  "101": "S1", "102": "S1", "201": "S2", "202": "S2", "VIP-1": "S3", "103": "S4", "104": "S4", "112": "S5", "113": "S5", "125": "S6", "126": "S6"
                };
                const targetSector = mapping[secVal];
                if (targetSector) {
                  onSelectSector(targetSector);
                  setActiveDest("");
                }
              }}
              className="w-full bg-[#05070a] border border-white/15 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="">-- Select Section --</option>
              <option value="101">Section 101 (North Lower)</option>
              <option value="102">Section 102 (North Lower)</option>
              <option value="201">Section 201 (North Upper)</option>
              <option value="202">Section 202 (North Upper)</option>
              <option value="VIP-1">Section VIP 1 (East VIP)</option>
              <option value="103">Section 103 (East GA)</option>
              <option value="104">Section 104 (East GA)</option>
              <option value="112">Section 112 (South Stand)</option>
              <option value="113">Section 113 (South Stand)</option>
              <option value="125">Section 125 (West Family)</option>
              <option value="126">Section 126 (West Family)</option>
            </select>
          </div>

          {/* Dynamic Directions List */}
          <div className="mt-2 border-t border-white/10 pt-3 flex-1 flex flex-col justify-end">
            <span className="block text-[10px] font-bold text-slate-100 uppercase tracking-wider mb-1.5">Step-by-step directions</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-emerald-400">{calculatedDistance} m</span>
              <span className="text-xs text-slate-100">•</span>
              <span className="text-xs text-emerald-400 font-bold">about {calculatedTime.toFixed(1)} min</span>
            </div>
            {isCrowdedRoute && (
              <p className="text-[10px] text-amber-400 font-semibold mt-0.5">
                ⚠️ Route adjusted around crowded areas
              </p>
            )}

            <div className="space-y-2.5 mt-3">
              <div className="flex items-start gap-2 text-xs">
                <div className="w-4 h-4 rounded-full bg-slate-800 flex items-center justify-center text-[9px] text-slate-100 font-bold">1</div>
                <div>
                  <p className="text-white font-medium">Start at Gate {startGate}</p>
                  <p className="text-[10px] text-slate-100">Go through the security turnstile</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <div className="w-4 h-4 rounded-full bg-slate-800 flex items-center justify-center text-[9px] text-slate-100 font-bold">2</div>
                <div>
                  <p className="text-white font-medium">
                    {stepFree ? "Proceed on the step-free accessibility ramp" : "Take the escalator up to the concourse"}
                  </p>
                  <p className="text-[10px] text-slate-100">Follow the cyan illuminated path</p>
                </div>
              </div>
              {selectedSectorId && (
                <div className="flex items-start gap-2 text-xs">
                  <div className="w-4 h-4 rounded-full bg-slate-800 flex items-center justify-center text-[9px] text-slate-100 font-bold">3</div>
                  <div>
                    <p className="text-white font-medium">Reach {sectors.find(s => s.id === selectedSectorId)?.name || "Target Section"}</p>
                    <p className="text-[10px] text-slate-100">Your destination is straight ahead</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Circular Interactive Map (Right Column) */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-100 uppercase tracking-widest font-bold">Stadium Layout View</span>
            <div className="text-[10px] font-mono text-slate-100 flex items-center gap-1">
              <span className="font-bold text-white">N ▲</span> Pitch Orientation
            </div>
          </div>

          <div className="relative flex items-center justify-center bg-[#05070a] rounded-xl border border-white/10 p-4 mt-2">
            {renderSvgMap()}
            <div className="absolute bottom-2.5 left-2.5 bg-[#0a0d14]/90 border border-white/5 px-2 py-0.5 rounded text-[9px] font-mono text-slate-100 flex items-center gap-1 select-none">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span>Tap a gate to change starting point</span>
            </div>
          </div>

          {renderLegend()}
          {renderDetailsBox()}
        </div>
      </div>
    </div>
  );
}
