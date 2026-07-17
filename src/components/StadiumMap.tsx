import React from "react";
import { Sector, SafetyAlert } from "../types";
import { Users, ShieldAlert, CheckCircle, Flame, Compass, MapPin, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface StadiumMapProps {
  sectors: Sector[];
  activeAlerts: SafetyAlert[];
  selectedSectorId: string | null;
  onSelectSector: (sectorId: string) => void;
  staffMode?: boolean;
}

export default function StadiumMap({
  sectors,
  activeAlerts,
  selectedSectorId,
  onSelectSector,
  staffMode = false
}: StadiumMapProps) {

  // Map sector ID to color classes
  const getDensityColor = (density: Sector["crowdDensity"], status: Sector["status"]) => {
    if (status === "Evacuate") return "fill-red-600/80 stroke-red-500 animate-pulse";
    if (status === "Alert") return "fill-amber-600/80 stroke-amber-500 animate-pulse";
    
    switch (density) {
      case "Critical": return "fill-rose-500/70 stroke-rose-400";
      case "High": return "fill-orange-500/70 stroke-orange-400";
      case "Medium": return "fill-yellow-500/70 stroke-yellow-400";
      case "Low": return "fill-emerald-500/70 stroke-emerald-400";
      default: return "fill-slate-800/70 stroke-slate-600";
    }
  };

  const getBorderColor = (id: string) => {
    return selectedSectorId === id ? "stroke-white stroke-[3px]" : "stroke-slate-800 stroke-[1.5px]";
  };

  // Find if a sector has active safety alerts
  const getSectorAlert = (sectorId: string) => {
    return activeAlerts.find(a => a.sectorId === sectorId && a.status === "Active");
  };

  return (
    <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Compass className="h-5 w-5 text-blue-400 animate-spin-slow" />
            <span>Interactive Grounds & Occupancy Map</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Click any stadium zone to inspect crowd density and security telemetry.</p>
        </div>
        
        {/* Map Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono bg-[#05070a] p-2 rounded-lg border border-white/10">
          <span className="text-slate-500 mr-1 uppercase font-bold text-[10px]">Density:</span>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-slate-400">Low (&lt;40%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-yellow-500" />
            <span className="text-slate-400">Med</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            <span className="text-slate-400">High</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span className="text-slate-400">Critical</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
            <span className="text-red-400 font-bold">ALERT</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas Map */}
      <div className="relative flex-1 min-h-[300px] flex items-center justify-center bg-[#05070a] rounded-lg border border-white/10 overflow-hidden p-4">
        {/* Compass & North Indicator */}
        <div className="absolute top-3 right-3 text-[10px] font-mono text-slate-500 flex flex-col items-center">
          <span className="font-bold text-white mb-0.5">N ▲</span>
          <span>Pitch Orientation</span>
        </div>

        {/* Stadium Layout Vector */}
        <svg viewBox="0 0 500 400" className="w-full max-w-[460px] h-auto drop-shadow-2xl">
          {/* DEFINES FOR GLOW EFFECTS */}
          <defs>
            <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* BACKGROUND PITCH (Football Field) */}
          <rect x="150" y="120" width="200" height="160" rx="6" fill="#1b4332" stroke="#40916c" strokeWidth="2" opacity="0.85" />
          {/* Field Lines */}
          <line x1="250" y1="120" x2="250" y2="280" stroke="#40916c" strokeWidth="1.5" strokeDasharray="4" />
          <circle cx="250" cy="200" r="30" fill="none" stroke="#40916c" strokeWidth="1.5" />
          <rect x="150" y="170" width="25" height="60" fill="none" stroke="#40916c" strokeWidth="1.5" />
          <rect x="325" y="170" width="25" height="60" fill="none" stroke="#40916c" strokeWidth="1.5" />
          
          <text x="250" y="204" textAnchor="middle" fill="#52b788" fontSize="11" fontFamily="sans-serif" fontWeight="bold" letterSpacing="1">
            FIFA 2026
          </text>

          {/* --- STADIUM STANDS / SECTORS --- */}
          {/* S1: North Stand Lower (Top Wing) */}
          <path
            d="M 120,90 L 380,90 L 350,110 L 150,110 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[0].crowdDensity, sectors[0].status)} ${getBorderColor("S1")}`}
            onClick={() => onSelectSector("S1")}
          />
          <text x="250" y="103" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" className="pointer-events-none font-mono">
            S1 - NORTH LOWER
          </text>

          {/* S2: North Stand Upper (Top-most Outer) */}
          <path
            d="M 90,60 L 410,60 L 380,85 L 120,85 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[1].crowdDensity, sectors[1].status)} ${getBorderColor("S2")}`}
            onClick={() => onSelectSector("S2")}
          />
          <text x="250" y="74" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" className="pointer-events-none font-mono">
            S2 - NORTH UPPER
          </text>

          {/* S3: East Stand VIP & Suites (Right Wing) */}
          <path
            d="M 355,120 L 385,100 L 425,140 L 425,260 L 385,300 L 355,280 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[2].crowdDensity, sectors[2].status)} ${getBorderColor("S3")}`}
            onClick={() => onSelectSector("S3")}
          />
          <text x="390" y="200" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" transform="rotate(90, 390, 200)" className="pointer-events-none font-mono">
            S3 - EAST VIP
          </text>

          {/* S4: East Stand General (Right Outer Wing) */}
          <path
            d="M 390,95 L 430,135 L 430,265 L 390,305 L 405,320 L 455,270 L 455,130 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[3].crowdDensity, sectors[3].status)} ${getBorderColor("S4")}`}
            onClick={() => onSelectSector("S4")}
          />
          <text x="428" y="200" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" transform="rotate(90, 428, 200)" className="pointer-events-none font-mono">
            S4 - EAST GA
          </text>

          {/* S5: South Stand Active (Bottom Wing) */}
          <path
            d="M 120,310 L 150,290 L 350,290 L 380,310 L 410,340 L 90,340 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[4].crowdDensity, sectors[4].status)} ${getBorderColor("S5")}`}
            onClick={() => onSelectSector("S5")}
          />
          <text x="250" y="325" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" className="pointer-events-none font-mono">
            S5 - SOUTH ACTIVE
          </text>

          {/* S6: West Stand ADA & Family (Left Wing) */}
          <path
            d="M 145,120 L 145,280 L 115,300 L 75,260 L 75,140 L 115,100 Z"
            className={`cursor-pointer transition-all duration-300 hover:brightness-125 ${getDensityColor(sectors[5].crowdDensity, sectors[5].status)} ${getBorderColor("S6")}`}
            onClick={() => onSelectSector("S6")}
          />
          <text x="110" y="200" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold" transform="rotate(-90, 110, 200)" className="pointer-events-none font-mono">
            S6 - WEST FAMILY
          </text>

          {/* --- GLOWING INCIDENT OVERLAYS (Safety alert beacons) --- */}
          {activeAlerts.map((alert) => {
            if (alert.status !== "Active") return null;
            // Place indicator beacon based on sector
            let cx = 250, cy = 200;
            if (alert.sectorId === "S1") { cx = 250; cy = 100; }
            else if (alert.sectorId === "S2") { cx = 250; cy = 72; }
            else if (alert.sectorId === "S3") { cx = 390; cy = 200; }
            else if (alert.sectorId === "S4") { cx = 422; cy = 200; }
            else if (alert.sectorId === "S5") { cx = 250; cy = 315; }
            else if (alert.sectorId === "S6") { cx = 110; cy = 200; }

            return (
              <g key={alert.id} className="pointer-events-none">
                <circle cx={cx} cy={cy} r="14" fill="none" stroke="#ef4444" strokeWidth="2" className="animate-ping" style={{ transformOrigin: `${cx}px ${cy}px` }} />
                <circle cx={cx} cy={cy} r="6" fill="#ef4444" className="shadow-lg" />
              </g>
            );
          })}

          {/* EMERGENCY EXITS INDICATORS (Green Exit Markers) */}
          {/* North Gates */}
          <g transform="translate(250, 42)" className="pointer-events-none">
            <rect x="-24" y="-8" width="48" height="14" rx="3" fill="#10b981" opacity="0.9" />
            <text x="0" y="2" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold" fontFamily="sans-serif">EXIT N1/N2</text>
          </g>
          {/* East Gates */}
          <g transform="translate(470, 200)" className="pointer-events-none">
            <rect x="-24" y="-8" width="48" height="14" rx="3" fill="#10b981" opacity="0.9" />
            <text x="0" y="2" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold" fontFamily="sans-serif">EXIT E1-3</text>
          </g>
          {/* South Gates */}
          <g transform="translate(250, 355)" className="pointer-events-none">
            <rect x="-24" y="-8" width="48" height="14" rx="3" fill="#10b981" opacity="0.9" />
            <text x="0" y="2" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold" fontFamily="sans-serif">EXIT S1/S2</text>
          </g>
          {/* West Gates */}
          <g transform="translate(30, 200)" className="pointer-events-none">
            <rect x="-24" y="-8" width="48" height="14" rx="3" fill="#10b981" opacity="0.9" />
            <text x="0" y="2" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold" fontFamily="sans-serif">EXIT W1-ADA</text>
          </g>
        </svg>

        {/* Live Broadcast / Simulated Sync indicator */}
        <div className="absolute bottom-3 left-3 bg-[#0a0d14]/90 border border-white/10 px-2 py-1 rounded flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
          <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          <span>Real-time Map Stream Active</span>
        </div>
      </div>

      {/* Selected Sector Details Box */}
      <div className="mt-4">
        {selectedSectorId ? (() => {
          const sec = sectors.find(s => s.id === selectedSectorId);
          if (!sec) return null;
          const alert = getSectorAlert(selectedSectorId);
          return (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3.5 rounded-lg border text-sm transition-all ${
                alert 
                  ? "bg-red-950/20 border-red-900/60 text-red-100" 
                  : "bg-[#05070a] border-white/10 text-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-white text-base font-sans">{sec.name}</span>
                    <span className="text-[10px] bg-[#0a0d14] text-slate-300 px-1.5 py-0.5 rounded font-mono font-semibold uppercase">{sec.id}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1 font-mono">
                    <Users className="h-3.5 w-3.5" />
                    <span>Occupancy: {sec.occupancy.toLocaleString()} / {sec.capacity.toLocaleString()} seats</span>
                    <span className="text-slate-500">({Math.round((sec.occupancy / sec.capacity) * 100)}%)</span>
                  </p>
                </div>
                
                <div className="text-right">
                  <span className={`inline-block text-xs font-mono px-2 py-1 rounded font-bold uppercase tracking-wider ${
                    sec.crowdDensity === "Critical" ? "bg-rose-950 text-rose-400 border border-rose-800" :
                    sec.crowdDensity === "High" ? "bg-orange-950 text-orange-400 border border-orange-800" :
                    sec.crowdDensity === "Medium" ? "bg-yellow-950 text-yellow-400 border border-yellow-800" :
                    "bg-emerald-950 text-emerald-400 border border-emerald-800"
                  }`}>
                    Density: {sec.crowdDensity}
                  </span>
                </div>
              </div>

              {/* Warnings */}
              {alert && (
                <div className="mt-3 p-2 bg-red-950/40 border border-red-900 rounded flex items-start gap-2 text-xs">
                  <ShieldAlert className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-red-400 uppercase tracking-wide mr-1 font-mono">Active Alert:</span>
                    <span>{alert.message}</span>
                  </div>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-mono mb-1 font-bold">Facilities Available:</span>
                  <div className="flex flex-wrap gap-1">
                    {sec.facilitiesAvailable.map(f => (
                      <span key={f} className="bg-[#0a0d14] border border-white/10 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-mono mb-1 font-bold">Evacuation Pathways:</span>
                  <div className="flex flex-wrap gap-1">
                    {sec.emergencyExits.map(ex => (
                      <span key={ex} className="bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 px-1.5 py-0.5 rounded text-[10px] font-mono flex items-center gap-1">
                        <Flame className="h-3 w-3" />
                        <span>{ex}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })() : (
          <div className="bg-[#05070a] border border-white/10 rounded-lg p-4 text-center text-xs text-slate-400 italic">
            💡 Select any sector block on the map above to view occupancy rates, available facilities, and real-time security telemetry.
          </div>
        )}
      </div>
    </div>
  );
}
