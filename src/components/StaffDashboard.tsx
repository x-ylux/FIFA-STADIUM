import React, { useState, useEffect } from "react";
import { Sector, Transport, SafetyAlert, AuditLog, UserSession, SystemHealth } from "../types";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line } from "recharts";
import { 
  ShieldAlert, Radio, Shield, Key, Eye, HelpCircle, AlertCircle, CheckCircle, Camera,
  Download, Database, Server, Cpu, Activity, Wifi, WifiOff, Users, ArrowRight, Bot, Send
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { decryptData } from "../lib/encryption";
import StadiumMap from "./StadiumMap";
import WebcamCrowdDetection from "./WebcamCrowdDetection";

interface StaffDashboardProps {
  sectors: Sector[];
  transports: Transport[];
  activeAlerts: SafetyAlert[];
  auditLogs: AuditLog[];
  ticketStats: {
    totalScanned: number;
    successful: number;
    failed: number;
    vipCheckedIn: number;
  };
  session: UserSession;
  onSelectSector: (sectorId: string) => void;
  selectedSectorId: string | null;
  onRaiseAlert: (alert: { severity: "Info" | "Warning" | "Critical"; sectorId: string; message: string }) => void;
  onResolveAlert: (alertId: string) => void;
  onValidateTicket: (payload: string) => Promise<any>;
  beamedPayload: string;
  onSyncOfflineLogs: (logs: any[]) => void;
  onRoleOverride: (session: UserSession) => void;
}

interface PerformanceTick {
  time: string;
  throughput: number;
  latency: number;
  errorRate: number;
  cpuUsage: number;
  connections: number;
}

export default function StaffDashboard({
  sectors,
  transports,
  activeAlerts,
  auditLogs,
  ticketStats,
  session,
  onSelectSector,
  selectedSectorId,
  onRaiseAlert,
  onResolveAlert,
  onValidateTicket,
  beamedPayload,
  onSyncOfflineLogs,
  onRoleOverride
}: StaffDashboardProps) {

  // Local state for alert form
  const [alertSeverity, setAlertSeverity] = useState<"Info" | "Warning" | "Critical">("Warning");
  const [alertMessage, setAlertMessage] = useState("");
  const [formSector, setFormSector] = useState("S1");
  const [alertError, setAlertError] = useState("");
  const [alertSuccess, setAlertSuccess] = useState("");

  // Scan simulator
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanLoading, setScanLoading] = useState(false);

  // Ops Copilot
  const [copilotInput, setCopilotInput] = useState("");
  const [copilotResponse, setCopilotResponse] = useState<string | null>(null);
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);

  const handleCopilotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!copilotInput.trim()) return;

    setIsCopilotLoading(true);
    try {
      const res = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: copilotInput,
          selectedLanguage: "English",
          context: "You are the Ops Copilot for FIFA 2026. The user is a Staff Command operator asking about stadium operations, bottlenecks, or telemetry. Provide brief, actionable answers with mitigation steps."
        })
      });
      const data = await res.json();
      setCopilotResponse(data.reply);
      setCopilotInput("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsCopilotLoading(false);
    }
  };

  // Offline mode state
  const [isOffline, setIsOffline] = useState(false);
  const [queuedScans, setQueuedScans] = useState<any[]>([]);

  // Decrypted log visualizer map (stores logId -> decryptedText)
  const [decryptedLogTexts, setDecryptedLogTexts] = useState<Record<string, string>>({});

  // System Health state & charts data buffer
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    throughput: 1450,
    latency: 24,
    errorRate: 0.045,
    uptime: 120,
    connectionCount: 520,
    cpuUsage: 22.5,
    nodeStatus: "HEALTHY",
    apiVersions: { auth: "OAuth2.0-MFA", gateway: "E2EE-gRPC" }
  });
  const [chartHistory, setChartHistory] = useState<PerformanceTick[]>([]);

  // GenAI Assistant state
  const [aiQuery, setAiQuery] = useState("");
  const [aiResponse, setAiResponse] = useState("Based on current sensor data, I am analyzing crowd dynamics, transit optimizations, and safety protocols. How can I assist you with stadium operations?");
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim() || isAiLoading) return;
    
    setIsAiLoading(true);
    const query = aiQuery;
    setAiQuery("");
    
    try {
      const response = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          selectedLanguage: "English",
          context: {
            role: session.role,
            userName: session.operatorName
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setAiResponse(data.text);
      } else {
        setAiResponse(`Error: ${data.error}`);
      }
    } catch (err) {
      setAiResponse("Network error communicating with GenAI.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // Enforce validation scan from beamed ticket state
  useEffect(() => {
    if (beamedPayload) {
      setScanInput(beamedPayload);
    }
  }, [beamedPayload]);

  // Fetch System Health & Append to chart history periodically
  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).IS_TEST_ENV) {
      return;
    }
    const fetchHealth = async () => {
      try {
        const res = await fetch("/api/system/health");
        const data = await res.json();
        setSystemHealth(data);

        // Add tick
        const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        setChartHistory(prev => {
          const next = [...prev, {
            time: nowStr,
            throughput: data.throughput,
            latency: data.latency,
            errorRate: data.errorRate * 100, // as percentage
            cpuUsage: data.cpuUsage,
            connections: data.connectionCount
          }];
          if (next.length > 8) {
            next.shift();
          }
          return next;
        });
      } catch (err) {
        console.error("Failed fetching health telemetry:", err);
      }
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 4000);
    return () => clearInterval(interval);
  }, []);

  // Sync queued offline logs when going back online
  const toggleOfflineMode = () => {
    if (isOffline) {
      // Reconnecting! Sync queued logs
      setIsOffline(false);
      if (queuedScans.length > 0) {
        onSyncOfflineLogs(queuedScans);
        // Dispatch to backend to generate audit entry
        setQueuedScans([]);
      }
    } else {
      setIsOffline(true);
    }
  };

  const handleRaiseAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertMessage.trim()) {
      setAlertError("Please supply a safety warning message.");
      return;
    }

    // Role Enforcement check
    if (session.role !== "Security Chief" && alertSeverity === "Critical") {
      setAlertError("🚨 Action Denied: Only the Security Chief has clearance to issue Critical Evacuation orders.");
      return;
    }

    setAlertError("");
    onRaiseAlert({
      severity: alertSeverity,
      sectorId: formSector,
      message: alertMessage
    });

    setAlertMessage("");
    setAlertSuccess(`Success: ${alertSeverity} alert dispatched for sector ${formSector}.`);
    setTimeout(() => setAlertSuccess(""), 4000);
  };

  const handleManualScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;

    setScanLoading(true);
    setScanResult(null);

    // Simulated network latencies
    setTimeout(async () => {
      if (isOffline) {
        // Enqueue ticket offline
        const simulatedOfflineResult = {
          success: true,
          offlineQueued: true,
          decryptedTicket: {
            ticketId: "TKT-OFFLINE-" + Math.floor(Math.random() * 9000),
            holderName: "Offline Synced Bearer",
            isVip: false,
            gateId: "OFFLINE_G_1"
          },
          message: "✓ Ticket captured and encrypted into secure local queue buffer."
        };
        setQueuedScans(prev => [...prev, simulatedOfflineResult]);
        setScanResult(simulatedOfflineResult);
        setScanLoading(false);
        return;
      }

      try {
        const resData = await onValidateTicket(scanInput);
        setScanResult(resData);
      } catch (err) {
        setScanResult({ success: false, error: "Validation request timed out or corrupted socket." });
      } finally {
        setScanLoading(false);
      }
    }, 800);
  };

  const handleExportAuditLogs = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(auditLogs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `FIFA_WORLD_CUP_2026_COMPLIANCE_AUDIT_LOGS.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const toggleDecryptLog = (logId: string, hexPayload: string) => {
    if (decryptedLogTexts[logId]) {
      // Hide
      setDecryptedLogTexts(prev => {
        const copy = { ...prev };
        delete copy[logId];
        return copy;
      });
    } else {
      // Decrypt using E2EE symmetric decoder
      const decrypted = decryptData(hexPayload);
      setDecryptedLogTexts(prev => ({
        ...prev,
        [logId]: decrypted
      }));
    }
  };

  // Determine permissions based on Role-Based Access Control
  const getRoleBadgeColor = (r: UserSession["role"]) => {
    switch (r) {
      case "Security Chief": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "Transit Lead": return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "Volunteer": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      default: return "bg-slate-800 text-slate-300 border-slate-700";
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. OPERATIONS HEADER STATUS BAR */}
      <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#05070a] flex items-center justify-center border border-white/10">
            <Shield className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white font-mono">STAFF_OPERATOR: {session.operatorName}</h2>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${getRoleBadgeColor(session.role)}`}>
                {session.role} Clearance
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">MetLife Stadium Node Security Tunnel Node_31</p>
          </div>
        </div>

        {/* Sync Controls */}
        <div className="flex items-center gap-3">
          {/* Cloud Sync */}
          <button 
            onClick={toggleOfflineMode}
            className={`px-3 py-2 text-xs font-mono font-bold rounded-lg border transition-all flex items-center gap-2 cursor-pointer ${
              isOffline 
                ? "bg-amber-950/20 border-amber-900 text-amber-400"
                : "bg-blue-950/20 border-blue-900 text-blue-200"
            }`}
          >
            {isOffline ? (
              <>
                <WifiOff className="h-4 w-4 text-amber-400 animate-pulse" />
                <span>OFFLINE (Local Queue Active)</span>
              </>
            ) : (
              <>
                <Wifi className="h-4 w-4 text-blue-200 animate-pulse" />
                <span>ONLINE (Cloud Sync Connected)</span>
              </>
            )}
          </button>
          
          {queuedScans.length > 0 && (
            <span className="text-xs text-amber-400 bg-amber-950/40 border border-amber-900 px-2 py-1 rounded font-mono font-semibold animate-pulse">
              {queuedScans.length} queued
            </span>
          )}
        </div>
      </div>

      {/* 2. CORE TELEMETRY METRIC WIDGETS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-4 shadow-md">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">Total Scanned Tickets</span>
          <p className="text-2xl font-black font-mono text-white mt-1">{(ticketStats.totalScanned + queuedScans.length).toLocaleString()}</p>
          <div className="mt-2 text-[10px] text-blue-200 font-mono">
            Uptime Session checkins
          </div>
        </div>
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-4 shadow-md">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">Validation Succeeded</span>
          <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{ticketStats.successful.toLocaleString()}</p>
          <div className="mt-2 text-[10px] text-slate-300 font-mono">
            {Math.round((ticketStats.successful / (ticketStats.totalScanned || 1)) * 100)}% Pass Ratio
          </div>
        </div>
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-4 shadow-md">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">Validations Denied</span>
          <p className="text-2xl font-black font-mono text-rose-400 mt-1">{ticketStats.failed.toLocaleString()}</p>
          <div className="mt-2 text-[10px] text-rose-400 font-mono flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            <span>Fraud/Signature alert flags</span>
          </div>
        </div>
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-4 shadow-md">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300 font-bold">VIP Hospitality Seats</span>
          <p className="text-2xl font-black font-mono text-cyan-400 mt-1">{ticketStats.vipCheckedIn.toLocaleString()}</p>
          <div className="mt-2 text-[10px] text-slate-300 font-mono">
            Checked in lounge suites
          </div>
        </div>
      </div>

      {/* 3. MAP AND DISPATCH CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* MAP */}
        <div className="lg:col-span-7">
          <StadiumMap
            sectors={sectors}
            activeAlerts={activeAlerts}
            selectedSectorId={selectedSectorId}
            onSelectSector={onSelectSector}
            staffMode={true}
          />
        </div>

        {/* CONTROLS */}
        <div className="lg:col-span-5 flex flex-col gap-6">

          {/* OPS COPILOT */}
          <div className="bg-[#0a0d14] border border-blue-900/40 rounded-xl p-5 shadow-lg flex flex-col h-[300px]">
            <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="text-md font-bold text-white flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-blue-400" />
                  <span>Ops Copilot (AI Triage)</span>
                </h3>
                <p className="text-[10px] text-slate-300 mt-0.5">Ask "which gates are over 80%?" for mitigations.</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#05070a] rounded border border-white/5 p-3 mb-3 text-xs space-y-3">
              {copilotResponse ? (
                <div className="bg-[#0a0d14] border border-blue-900/60 text-blue-100 p-2 rounded">
                  <p className="whitespace-pre-wrap">{copilotResponse}</p>
                </div>
              ) : (
                <p className="text-slate-300 italic text-center mt-10">AI Copilot standing by. Ask about bottlenecks or safety telemetry.</p>
              )}
            </div>

            <form onSubmit={handleCopilotSubmit} className="flex gap-2">
              <input
                type="text"
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                placeholder="Ask Ops Copilot..."
                className="flex-1 bg-[#05070a] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isCopilotLoading || !copilotInput.trim()}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-[#0a0d14] text-white rounded px-3 flex items-center justify-center transition"
              >
                {isCopilotLoading ? <Activity className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          </div>
          
          {/* SECURE INCIDENT DISPATCH */}
          <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
            <h3 className="text-md font-bold text-white flex items-center gap-2 mb-3 border-b border-white/10 pb-3">
              <ShieldAlert className="h-5 w-5 text-orange-400" />
              <span>Real-time Safety Alert Dispatch</span>
            </h3>

            <form onSubmit={handleRaiseAlert} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">Severity Tier</label>
                  <select
                    value={alertSeverity}
                    onChange={(e) => setAlertSeverity(e.target.value as any)}
                    className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="Info">Info (General Update)</option>
                    <option value="Warning">Warning (Bottleneck/Delays)</option>
                    <option value="Critical">Critical (Evacuation Order)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">Sector Target</label>
                  <select
                    value={formSector}
                    onChange={(e) => setFormSector(e.target.value)}
                    className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-orange-500 cursor-pointer"
                  >
                    {sectors.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">Operational Instructions / Alerts Message</label>
                <textarea
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  placeholder="e.g. Crowd congestion detected at East Gate 3. Redirecting traffic flow..."
                  className="w-full h-16 bg-[#05070a] border border-white/10 rounded p-2.5 text-xs text-white focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              {alertError && <p className="text-red-400 text-[11px] font-mono">{alertError}</p>}
              {alertSuccess && <p className="text-emerald-400 text-[11px] font-mono">{alertSuccess}</p>}

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded py-2 transition cursor-pointer"
              >
                Broadcast Active Incident Alert
              </button>
            </form>

            {/* List Active Alerts to Resolve */}
            <div className="mt-4 pt-4 border-t border-white/10">
              <span className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-2">Active Alarms In Field</span>
              {activeAlerts.filter(a => a.status === "Active").length === 0 ? (
                <p className="text-xs text-emerald-400 italic font-mono flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>All Clear. No active alarms inside the venue.</span>
                </p>
              ) : (
                <div className="space-y-2 max-h-[110px] overflow-y-auto">
                  {activeAlerts.filter(a => a.status === "Active").map(a => (
                    <div key={a.id} className="bg-[#05070a] p-2.5 rounded border border-white/5 flex items-center justify-between text-xs">
                      <div>
                        <span className={`inline-block text-[9px] font-mono px-1 py-0.5 rounded font-bold uppercase mr-1.5 ${
                          a.severity === "Critical" ? "bg-red-950 text-red-400" : "bg-amber-950 text-amber-400"
                        }`}>
                          {a.severity}
                        </span>
                        <span className="font-semibold text-white mr-1 font-mono">{a.sectorId}</span>
                        <p className="text-slate-300 text-[11px] mt-1 leading-snug">{a.message}</p>
                      </div>
                      <button
                        onClick={() => onResolveAlert(a.id)}
                        className="text-[10px] text-emerald-400 hover:text-emerald-300 font-mono bg-emerald-950/20 border border-emerald-900/40 px-2 py-1 rounded hover:bg-emerald-950/50 cursor-pointer"
                      >
                        Resolve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* E2EE GATE SCANNER DECODER */}
          <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
            <h3 className="text-md font-bold text-white flex items-center gap-2 mb-3 border-b border-white/10 pb-3">
              <Key className="h-5 w-5 text-blue-400 animate-pulse" />
              <span>E2EE ticket verification scanner</span>
            </h3>

            <form onSubmit={handleManualScanSubmit} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-mono text-slate-300 uppercase font-bold">Input Encrypted Hex Payload</label>
                  {beamedPayload && (
                    <span className="text-[10px] text-blue-400 font-mono font-bold animate-pulse">
                      ⚡ Beam Payload Loaded
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Paste hexadecimal stream from fan portal ticket..."
                  className="w-full bg-[#05070a] border border-white/10 rounded p-2 text-xs text-white font-mono placeholder-slate-700 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={scanLoading || !scanInput.trim()}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-[#0a0d14] text-white font-medium rounded py-2 text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{scanLoading ? "Decrypting Cryptographic Signature..." : "Decrypt & Validate Gate Ticket"}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </form>

            {/* Scan Results Panel */}
            {scanResult && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className={`mt-4 p-3 rounded-lg border text-xs leading-relaxed ${
                  scanResult.success 
                    ? "bg-emerald-950/10 border-emerald-900 text-emerald-300"
                    : "bg-red-950/10 border-red-900 text-red-300"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-2 font-mono font-bold uppercase">
                  {scanResult.success ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                      <span>Decryption validated securely</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-red-400" />
                      <span>Signature Validation Failed</span>
                    </>
                  )}
                </div>

                <p className="font-mono text-[11px] text-slate-300">{scanResult.message || scanResult.error}</p>

                {scanResult.success && scanResult.decryptedTicket && (
                  <div className="mt-2.5 pt-2 border-t border-emerald-900/40 text-[11px] font-mono text-slate-300 space-y-1">
                    <div><span className="text-emerald-400 font-bold">Ticket ID:</span> {scanResult.decryptedTicket.ticketId}</div>
                    <div><span className="text-emerald-400 font-bold">Holder:</span> {scanResult.decryptedTicket.holderName}</div>
                    <div><span className="text-emerald-400 font-bold">Gate Allowed:</span> {scanResult.decryptedTicket.gateId}</div>
                    <div><span className="text-emerald-400 font-bold">VIP Status:</span> {scanResult.decryptedTicket.isVip ? "PREMIUM VIP SUITE" : "General Stand Admission"}</div>
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* GENAI ASSISTANT */}
          <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <span className="text-blue-400">✨</span>
                <span>Operations GenAI Assistant</span>
              </h3>
              <div className="flex items-center gap-1.5 text-[9px] bg-[#05070a] px-2 py-1 rounded text-blue-200 font-mono border border-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-300 animate-pulse"></span>
                Live Context
              </div>
            </div>
            
            <div className="bg-[#05070a] border border-white/10 rounded-lg p-3 mb-3 h-[120px] overflow-y-auto custom-scrollbar">
              <div className="text-[11px] text-slate-300 font-sans leading-relaxed">
                {isAiLoading ? (
                  <span className="text-slate-300 italic animate-pulse">Synthesizing telemetry data and operations heuristics...</span>
                ) : (
                  <span className="italic">"{aiResponse}"</span>
                )}
              </div>
            </div>
            
            <form onSubmit={handleAiSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Type operational query..."
                disabled={isAiLoading}
                className="flex-1 bg-[#05070a] border border-white/10 px-3 py-2 rounded text-[11px] text-slate-300 uppercase tracking-wide focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <button 
                type="submit"
                disabled={isAiLoading || !aiQuery.trim()}
                className="w-8 h-8 flex items-center justify-center bg-blue-600 hover:bg-blue-500 disabled:bg-[#0a0d14] rounded text-white transition cursor-pointer"
              >
                <span className="text-[12px]">✨</span>
              </button>
            </form>
          </div>

        </div>
      </div>

      {/* WEBCAM CROWD DETECTION */}
      <WebcamCrowdDetection />

      {/* SUSTAINABILITY METRICS */}
      <div className="bg-[#0a0d14] border border-emerald-900/40 rounded-xl p-5 shadow-lg mb-6">
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <span className="text-emerald-400">🌱</span>
              <span>Live Sustainability & ESG Telemetry</span>
            </h3>
            <p className="text-xs text-slate-100 mt-0.5">Real-time waste diversion, renewable energy usage, and CO₂ savings tracking.</p>
          </div>
          <span className="text-[9px] bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 font-mono py-1 px-2 rounded">
            Target: Net Zero
          </span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#05070a] border border-white/5 rounded-lg p-4 flex flex-col justify-center">
             <span className="text-[10px] font-mono text-slate-100 uppercase tracking-wider block mb-1">Waste Diversion Rate</span>
             <div className="flex items-end gap-2">
               <span className="text-3xl font-black text-emerald-400">86.4</span>
               <span className="text-xs text-slate-100 mb-1">%</span>
             </div>
             <p className="text-[10px] text-slate-100 mt-2">Compost & Recycling vs Landfill.</p>
          </div>
          <div className="bg-[#05070a] border border-white/5 rounded-lg p-4 flex flex-col justify-center">
             <span className="text-[10px] font-mono text-slate-100 uppercase tracking-wider block mb-1">Renewable Energy Grid</span>
             <div className="flex items-end gap-2">
               <span className="text-3xl font-black text-blue-400">92.1</span>
               <span className="text-xs text-slate-100 mb-1">%</span>
             </div>
             <p className="text-[10px] text-slate-100 mt-2">Solar & Wind sources active.</p>
          </div>
          <div className="bg-[#05070a] border border-white/5 rounded-lg p-4 flex flex-col justify-center">
             <span className="text-[10px] font-mono text-slate-100 uppercase tracking-wider block mb-1">CO₂ Offset (Session)</span>
             <div className="flex items-end gap-2">
               <span className="text-3xl font-black text-white">42.5</span>
               <span className="text-xs text-slate-100 mb-1">tons</span>
             </div>
             <p className="text-[10px] text-slate-100 mt-2">Emissions saved via smart transit.</p>
          </div>
        </div>
      </div>

      {/* 4. REAL-TIME SYSTEM HEALTH TRACKER (Recharts charts plotting 6 parameters) */}
      <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-400" />
              <span>Live Operations Node System Health Telemetry</span>
            </h3>
            <p className="text-xs text-slate-100 mt-0.5">Plotting the 6 core system performance metrics of our secure telemetry gateway node.</p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono">
            <div className="bg-[#05070a] border border-white/10 px-2 py-1 rounded">
              <span className="text-slate-100 block uppercase font-bold">Latency</span>
              <span className="text-blue-400 font-black">{systemHealth.latency}ms</span>
            </div>
            <div className="bg-[#05070a] border border-white/10 px-2 py-1 rounded">
              <span className="text-slate-100 block uppercase font-bold">Throughput</span>
              <span className="text-blue-400 font-black">{systemHealth.throughput} r/s</span>
            </div>
            <div className="bg-[#05070a] border border-white/10 px-2 py-1 rounded">
              <span className="text-slate-100 block uppercase font-bold">CPU Load</span>
              <span className="text-blue-400 font-black">{systemHealth.cpuUsage}%</span>
            </div>
          </div>
        </div>

        {/* 6 Metric Panels Details */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 mb-4 text-center">
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">1. Throughput</span>
            <span className="text-sm font-black text-white font-mono">{systemHealth.throughput} /s</span>
          </div>
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">2. Latency</span>
            <span className="text-sm font-black text-white font-mono">{systemHealth.latency} ms</span>
          </div>
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">3. Error Rate</span>
            <span className="text-sm font-black text-white font-mono">{(systemHealth.errorRate * 100).toFixed(3)} %</span>
          </div>
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">4. Uptime</span>
            <span className="text-sm font-black text-white font-mono">{systemHealth.uptime} s</span>
          </div>
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">5. Connections</span>
            <span className="text-sm font-black text-white font-mono">{systemHealth.connectionCount}</span>
          </div>
          <div className="bg-[#05070a] border border-white/5 p-2 rounded">
            <span className="text-[9px] text-slate-100 block font-mono uppercase font-semibold">6. CPU Load</span>
            <span className="text-sm font-black text-white font-mono">{systemHealth.cpuUsage} %</span>
          </div>
        </div>

        {/* RECHARTS PLOT */}
        <div className="h-44 w-full bg-[#05070a] rounded-lg border border-white/5 p-2">
          {chartHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-100 italic text-xs">
              Initializing telemetry stream metrics...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                <XAxis dataKey="time" stroke="#cbd5e1" fontSize={9} fontFamily="monospace" />
                <YAxis stroke="#cbd5e1" fontSize={9} fontFamily="monospace" />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#05070a", borderColor: "rgba(255,255,255,0.1)", color: "#f8fafc" }}
                  labelStyle={{ fontFamily: "monospace", fontSize: "10px" }}
                />
                <Area type="monotone" name="CPU usage (%)" dataKey="cpuUsage" stroke="#10b981" strokeWidth={1.5} fillOpacity={1} fill="url(#colorCpu)" />
                <Area type="monotone" name="Latency (ms)" dataKey="latency" stroke="#2563eb" strokeWidth={1.5} fillOpacity={1} fill="url(#colorLatency)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 5. AUDIT COMPLIANCE LOG TABLE */}
      <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-400" />
              <span>Decrypted Audit Logs Compliance Register</span>
            </h3>
            <p className="text-xs text-slate-100 mt-0.5">Integrity-signed compliance events with real-time E2EE ciphertext diagnostics.</p>
          </div>

          <button
            onClick={handleExportAuditLogs}
            className="bg-[#05070a] hover:bg-[#0a0d14] text-slate-100 border border-white/10 hover:border-white/20 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export Audit Register (JSON)</span>
          </button>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto rounded-lg border border-white/15 bg-[#05070a]">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#0a0d14] text-slate-100 border-b border-white/10">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Event Descriptor</th>
                <th className="p-3">Operator / Authority</th>
                <th className="p-3">Hex Ciphertext (Transmitted E2EE)</th>
                <th className="p-3">Integrity Signature</th>
                <th className="p-3 text-right">Plaintext Decrypt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0a0d14] text-slate-200">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#0a0d14]/40">
                  <td className="p-3 whitespace-nowrap text-slate-200">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="p-3 font-semibold text-white">
                    {log.event}
                    <span className="block text-[10px] text-slate-200 font-normal mt-0.5 font-sans leading-relaxed">{log.details}</span>
                  </td>
                  <td className="p-3">
                    <span className="font-semibold text-slate-200">{log.operator}</span>
                    <span className="block text-[10px] text-slate-200 font-bold uppercase">{log.role}</span>
                  </td>
                  <td className="p-3 font-mono max-w-[140px] truncate text-slate-200" title={log.encryptedPayload}>
                    {log.encryptedPayload}
                  </td>
                  <td className="p-3 text-blue-200 font-bold">
                    sha2026_{log.integrityHash}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex flex-col items-end gap-1.5">
                      <button
                        onClick={() => toggleDecryptLog(log.id, log.encryptedPayload)}
                        className="text-[10px] bg-[#0a0d14] border border-white/10 text-slate-200 hover:text-white px-2 py-1 rounded cursor-pointer"
                      >
                        {decryptedLogTexts[log.id] ? "Hide Plaintext" : "Decrypt E2EE"}
                      </button>
                      
                      {decryptedLogTexts[log.id] && (
                        <span className="block text-[10px] bg-blue-950/20 border border-blue-900/60 text-blue-200 px-2 py-1 rounded max-w-[200px] break-all text-left animate-fade-in">
                          {decryptedLogTexts[log.id]}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
