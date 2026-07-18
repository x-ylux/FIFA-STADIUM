import React, { useState, useEffect } from "react";
import { Sector, Transport, SafetyAlert, AuditLog, UserSession, UserRole } from "./types";
import AuthMFA from "./components/AuthMFA";
import FanPortal from "./components/FanPortal";
import StaffDashboard from "./components/StaffDashboard";
import { LogOut, LayoutDashboard, Compass, Lock, Activity, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<"fan" | "staff">("fan");

  // Global Sync States
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [transports, setTransports] = useState<Transport[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<SafetyAlert[]>([]);
  const [ticketStats, setTicketStats] = useState({
    totalScanned: 0,
    successful: 0,
    failed: 0,
    vipCheckedIn: 0
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Inter-panel beamed ticket payload
  const [beamedPayload, setBeamedPayload] = useState<string>("");

  // Role prompt warning modal when Fan tries to visit Staff Workspace
  const [showClearanceModal, setShowClearanceModal] = useState(false);

  // Poll server for latest stadium telemetry (every 5 seconds)
  const fetchStadiumTelemetry = async () => {
    try {
      const res = await fetch("/api/stadium/status");
      const data = await res.json();
      setSectors(data.sectors);
      setTransports(data.transports);
      setActiveAlerts(data.safetyAlerts);
      setTicketStats(data.ticketValidationStats);
    } catch (err) {
      console.error("Telemetry synchronization failed:", err);
    }
  };

  // Fetch audit logs
  const fetchAuditLogs = async () => {
    try {
      const res = await fetch("/api/audit/export");
      const data = await res.json();
      setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error("Audit log sync failed:", err);
    }
  };

  useEffect(() => {
    fetchStadiumTelemetry();
    fetchAuditLogs();

    const eventSource = new EventSource("/api/stream");
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setSectors(data.sectors);
        setTransports(data.transports);
        setActiveAlerts(data.safetyAlerts);
        setTicketStats(data.ticketValidationStats);
      } catch (err) {
        console.error("Error parsing stream data:", err);
      }
    };

    return () => eventSource.close();
  }, []);

  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    // Auto route based on role
    if (newSession.role === "Fan") {
      setActiveTab("fan");
    } else {
      setActiveTab("staff");
    }
    // Refresh audit logs on login
    fetchAuditLogs();
  };

  const handleRaiseAlert = async (alertData: { severity: "Info" | "Warning" | "Critical"; sectorId: string; message: string }) => {
    if (!session) return;
    try {
      const res = await fetch("/api/stadium/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...alertData,
          role: session.role,
          operator: session.operatorId
        })
      });
      if (res.ok) {
        await fetchStadiumTelemetry();
        await fetchAuditLogs();
      }
    } catch (err) {
      console.error("Failed to post alert:", err);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    if (!session) return;
    try {
      const res = await fetch("/api/stadium/alert/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alertId,
          role: session.role,
          operator: session.operatorId
        })
      });
      if (res.ok) {
        await fetchStadiumTelemetry();
        await fetchAuditLogs();
      }
    } catch (err) {
      console.error("Failed to resolve alert:", err);
    }
  };

  const handleValidateTicket = async (encryptedPayload: string) => {
    try {
      const res = await fetch("/api/ticket/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encryptedPayload })
      });
      const data = await res.json();
      // Reset beamed state once scanned
      setBeamedPayload("");
      // Refresh counts & logs
      await fetchStadiumTelemetry();
      await fetchAuditLogs();
      return data;
    } catch (err) {
      console.error("Validation error:", err);
      throw err;
    }
  };

  const handleSyncOfflineLogs = async (offlineScans: any[]) => {
    // Merge offline scans as mock validated ticket counts
    setTicketStats(prev => ({
      ...prev,
      totalScanned: prev.totalScanned + offlineScans.length,
      successful: prev.successful + offlineScans.length
    }));
    // Re-pull to fetch updated state
    await fetchStadiumTelemetry();
    await fetchAuditLogs();
  };

  const handleTabChange = (tab: "fan" | "staff") => {
    if (tab === "staff" && session?.role === "Fan") {
      setShowClearanceModal(true);
    } else {
      setActiveTab(tab);
    }
  };

  const handleLogout = () => {
    setSession(null);
    setBeamedPayload("");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white pb-12">
      
      {/* 1. BRANDING HERO BAR */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 px-4 py-3 md:px-8 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          {/* Logo element */}
          <div className="h-9 w-9 bg-emerald-600 rounded-lg flex items-center justify-center font-bold text-white text-lg shadow-md shadow-emerald-600/10 border border-emerald-500/20">
            F
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide leading-tight">FIFA World Cup 2026™</h1>
            <p className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest leading-none">Stadium Operations & Fan Hub</p>
          </div>
        </div>

        {session && (
          <div className="flex items-center gap-2.5 md:gap-4">
            {/* View selectors */}
            <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex items-center">
              <button
                onClick={() => handleTabChange("fan")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === "fan"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Fan Portal</span>
              </button>
              
              <button
                onClick={() => handleTabChange("staff")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 relative ${
                  activeTab === "staff"
                    ? "bg-slate-900 border border-slate-800 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {session.role === "Fan" ? (
                  <Lock className="h-3.5 w-3.5 text-slate-300" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5" />
                )}
                <span>Staff Command</span>
                {beamedPayload && session.role !== "Fan" && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-emerald-400 rounded-full animate-ping" />
                )}
              </button>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-2 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 rounded-lg text-slate-300 hover:text-rose-400 transition"
              title="Logout session"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      {/* 2. BODY CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-6">
        
        {!session ? (
          <AuthMFA onLoginSuccess={handleLoginSuccess} />
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "fan" ? (
              <motion.div
                key="fan"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <FanPortal
                  sectors={sectors}
                  transports={transports}
                  activeAlerts={activeAlerts}
                  session={session}
                  onSelectSector={(id) => setSectors(prev => prev)} // handle through dynamic SVG clicks
                  selectedSectorId={null}
                  onBeamTicketToStaff={(payload) => setBeamedPayload(payload)}
                />
              </motion.div>
            ) : (
              <motion.div
                key="staff"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <StaffDashboard
                  sectors={sectors}
                  transports={transports}
                  activeAlerts={activeAlerts}
                  auditLogs={auditLogs}
                  ticketStats={ticketStats}
                  session={session}
                  onSelectSector={() => {}}
                  selectedSectorId={null}
                  onRaiseAlert={handleRaiseAlert}
                  onResolveAlert={handleResolveAlert}
                  onValidateTicket={handleValidateTicket}
                  beamedPayload={beamedPayload}
                  onSyncOfflineLogs={handleSyncOfflineLogs}
                  onRoleOverride={setSession}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* 3. ACCESS DENIED MODAL FOR FANS */}
      <AnimatePresence>
        {showClearanceModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl relative"
            >
              <div className="text-center">
                <div className="inline-flex items-center justify-center p-3 bg-red-500/10 text-red-400 rounded-full mb-3.5 border border-red-500/20">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-white leading-tight">MFA Security Clearance Required</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  The Administrative Command Console is restricted to validated event coordinators, security chiefs, and staff operatives.
                </p>
                
                <p className="text-[11px] text-slate-300 mt-3 font-mono bg-slate-950 p-2.5 rounded border border-slate-850">
                  💡 Hint: To experience the admin dashboards, logout using the exit button in the header, and log back in as "Security Chief", "Transit Lead", or "Volunteer"!
                </p>

                <div className="mt-5 flex gap-2">
                  <button
                    onClick={() => setShowClearanceModal(false)}
                    className="w-full bg-slate-950 hover:bg-slate-850 text-slate-300 font-semibold py-2 rounded text-xs border border-slate-800"
                  >
                    Close Window
                  </button>
                  <button
                    onClick={() => {
                      setShowClearanceModal(false);
                      handleLogout();
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded text-xs shadow shadow-emerald-600/10"
                  >
                    Log In as Staff
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
