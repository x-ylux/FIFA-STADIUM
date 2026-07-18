import React, { useState, useEffect, Suspense, useCallback, useMemo } from "react";
import { Sector, Transport, SafetyAlert, AuditLog, UserSession, UserRole } from "./types";
import { LogOut, LayoutDashboard, Compass, Lock, Activity, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Lazy load heavy components for better efficiency
const AuthMFA = React.lazy(() => import("./components/AuthMFA"));
const FanPortal = React.lazy(() => import("./components/FanPortal"));
const StaffDashboard = React.lazy(() => import("./components/StaffDashboard"));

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
  const fetchStadiumTelemetry = useCallback(async () => {
    try {
      const res = await fetch("/api/stadium/status");
      if (!res.ok) throw new Error("Network response was not ok");
      const data = await res.json();
      setSectors(data.sectors);
      setTransports(data.transports);
      setActiveAlerts(data.safetyAlerts);
      setTicketStats(data.ticketValidationStats);
    } catch (err) {
      console.error("Telemetry synchronization failed:", err);
    }
  }, []);

  // Fetch audit logs
  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/audit/export");
      if (!res.ok) throw new Error("Network response was not ok");
      const data = await res.json();
      setAuditLogs(data.auditLogs);
    } catch (err) {
      console.error("Audit log sync failed:", err);
    }
  }, []);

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
  }, [fetchStadiumTelemetry, fetchAuditLogs]);

  const handleLoginSuccess = useCallback((newSession: UserSession) => {
    setSession(newSession);
    // Auto route based on role
    if (newSession.role === "Fan") {
      setActiveTab("fan");
    } else {
      setActiveTab("staff");
    }
    // Refresh audit logs on login
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const handleRaiseAlert = useCallback(async (alertData: { severity: "Info" | "Warning" | "Critical"; sectorId: string; message: string }) => {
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
  }, [session, fetchStadiumTelemetry, fetchAuditLogs]);

  const handleResolveAlert = useCallback(async (alertId: string) => {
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
  }, [session, fetchStadiumTelemetry, fetchAuditLogs]);

  const handleValidateTicket = useCallback(async (encryptedPayload: string) => {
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
  }, [fetchStadiumTelemetry, fetchAuditLogs]);

  const handleSyncOfflineLogs = useCallback(async (offlineScans: any[]) => {
    // Merge offline scans as mock validated ticket counts
    setTicketStats(prev => ({
      ...prev,
      totalScanned: prev.totalScanned + offlineScans.length,
      successful: prev.successful + offlineScans.length
    }));
    // Re-pull to fetch updated state
    await fetchStadiumTelemetry();
    await fetchAuditLogs();
  }, [fetchStadiumTelemetry, fetchAuditLogs]);

  const handleTabChange = useCallback((tab: "fan" | "staff") => {
    if (tab === "staff" && session?.role === "Fan") {
      setShowClearanceModal(true);
    } else {
      setActiveTab(tab);
    }
  }, [session]);

  const handleLogout = useCallback(() => {
    setSession(null);
    setBeamedPayload("");
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white pb-12">
      
      {/* 1. BRANDING HERO BAR */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40 px-4 py-3 md:px-8 flex items-center justify-between shadow-md" role="banner" aria-label="Main Application Header">
        <div className="flex items-center gap-3">
          {/* Logo element */}
          <div className="h-9 w-9 bg-emerald-600 rounded-lg flex items-center justify-center font-bold text-white text-lg shadow-md shadow-emerald-600/10 border border-emerald-500/20" aria-hidden="true">
            F
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide leading-tight">FIFA World Cup 2026™</h1>
            <p className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest leading-none">Stadium Operations & Fan Hub</p>
          </div>
        </div>

        {session && (
          <nav className="flex items-center gap-2.5 md:gap-4" aria-label="Main Navigation">
            {/* View selectors */}
            <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex items-center" role="tablist">
              <button
                role="tab"
                aria-selected={activeTab === "fan"}
                aria-controls="fan-panel"
                id="fan-tab"
                onClick={() => handleTabChange("fan")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === "fan"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                }`}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fan Portal</span>
              </button>
              
              <button
                role="tab"
                aria-selected={activeTab === "staff"}
                aria-controls="staff-panel"
                id="staff-tab"
                onClick={() => handleTabChange("staff")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 relative ${
                  activeTab === "staff"
                    ? "bg-slate-900 border border-slate-800 text-white"
                    : "text-slate-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                }`}
              >
                {session.role === "Fan" ? (
                  <Lock className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Staff Command</span>
                {beamedPayload && session.role !== "Fan" && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-emerald-400 rounded-full animate-ping" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="p-2 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-900 rounded-lg text-slate-300 hover:text-rose-400 transition focus:outline-none focus:ring-2 focus:ring-rose-500"
              title="Logout session"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        )}
      </header>

      {/* 2. BODY CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 mt-6" role="main">
        <Suspense fallback={<div className="flex items-center justify-center h-64 text-slate-400"><RefreshCw className="h-8 w-8 animate-spin" aria-label="Loading..." /></div>}>
          {!session ? (
            <AuthMFA onLoginSuccess={handleLoginSuccess} />
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === "fan" ? (
                <motion.div
                  key="fan"
                  role="tabpanel"
                  id="fan-panel"
                  aria-labelledby="fan-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <FanPortal
                    sectors={sectors}
                    transports={transports}
                    activeAlerts={activeAlerts}
                    session={session!}
                    onSelectSector={() => {}}
                    selectedSectorId={null}
                    onBeamTicketToStaff={setBeamedPayload}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="staff"
                  role="tabpanel"
                  id="staff-panel"
                  aria-labelledby="staff-tab"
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
                    session={session!}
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
        </Suspense>
      </main>

      {/* 3. ACCESS DENIED MODAL FOR FANS */}
      <AnimatePresence>
        {showClearanceModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clearance-modal-title"
            aria-describedby="clearance-modal-desc"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl relative"
            >
              <div className="text-center">
                <div className="inline-flex items-center justify-center p-3 bg-red-500/10 text-red-400 rounded-full mb-3.5 border border-red-500/20" aria-hidden="true">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 id="clearance-modal-title" className="text-lg font-bold text-white leading-tight">MFA Security Clearance Required</h3>
                <p id="clearance-modal-desc" className="text-xs text-slate-300 mt-2 leading-relaxed">
                  The Administrative Command Console is restricted to validated event coordinators, security chiefs, and staff operatives.
                </p>
                
                <p className="text-[11px] text-slate-300 mt-3 font-mono bg-slate-950 p-2.5 rounded border border-slate-850">
                  💡 Hint: To experience the admin dashboards, logout using the exit button in the header, and log back in as "Security Chief", "Transit Lead", or "Volunteer"!
                </p>

                <div className="mt-5 flex gap-2">
                  <button
                    onClick={() => setShowClearanceModal(false)}
                    className="w-full bg-slate-950 hover:bg-slate-850 text-slate-300 font-semibold py-2 rounded text-xs border border-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    Close Window
                  </button>
                  <button
                    onClick={() => {
                      setShowClearanceModal(false);
                      handleLogout();
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 rounded text-xs shadow shadow-emerald-600/10 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
