import React, { useState, useRef, useEffect } from "react";
import { Sector, Transport, SafetyAlert, UserSession } from "../types";
import { Send, Sparkles, Train, AlertTriangle, Key, ArrowRight, CheckCircle2, Languages, HelpCircle, Pocket, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { encryptData } from "../lib/encryption";
import StadiumMap from "./StadiumMap";

interface FanPortalProps {
  sectors: Sector[];
  transports: Transport[];
  activeAlerts: SafetyAlert[];
  session: UserSession;
  onSelectSector: (sectorId: string) => void;
  selectedSectorId: string | null;
  onBeamTicketToStaff: (encryptedPayload: string) => void;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai" | "system";
  text: string;
  timestamp: Date;
}

export default function FanPortal({
  sectors,
  transports,
  activeAlerts,
  session,
  onSelectSector,
  selectedSectorId,
  onBeamTicketToStaff
}: FanPortalProps) {
  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "m1",
      sender: "system",
      text: "👋 Welcome to FIFA 2026 Smart Fan Portal. I am your Generative AI assistant, grounded with real-time stadium occupancy, transport delays, and active safety alerts. How can I help you navigate the tournament grounds today?",
      timestamp: new Date()
    }
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Ticket Generator State
  const [ticketId, setTicketId] = useState("TKT-2026-F9872");
  const [holderName, setHolderName] = useState(session.operatorName);
  const [gateId, setGateId] = useState("NORTH-GATE-A");
  const [isVip, setIsVip] = useState(false);
  const [encryptedPayload, setEncryptedPayload] = useState("");
  const [beamedSuccess, setBeamedSuccess] = useState(false);

  useEffect(() => {
    // Generate initial ticket payload
    regenerateTicketPayload();
  }, [ticketId, holderName, gateId, isVip]);

  useEffect(() => {
    // Scroll chat to bottom
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isAiLoading]);

  const regenerateTicketPayload = () => {
    const ticketObj = {
      tournament: "FIFA2026",
      ticketId,
      holderName,
      gateId,
      isVip,
      generatedAt: new Date().toISOString()
    };
    const ciphertext = encryptData(JSON.stringify(ticketObj));
    setEncryptedPayload(ciphertext);
    setBeamedSuccess(false);
  };

  const handleBeamTicket = () => {
    onBeamTicketToStaff(encryptedPayload);
    setBeamedSuccess(true);
    setTimeout(() => setBeamedSuccess(false), 3000);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: "u" + Date.now(),
      sender: "user",
      text: chatInput,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    const originalInput = chatInput;
    setChatInput("");
    setIsAiLoading(true);

    try {
      const response = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: originalInput,
          selectedLanguage,
          context: {
            selectedSectorId,
            userName: session.operatorName
          }
        })
      });

      const data = await response.json();
      
      const aiMsg: ChatMessage = {
        id: "ai" + Date.now(),
        sender: "ai",
        text: data.success ? data.text : `⚠️ Assistant Node connection error: ${data.error || "Please try again later."}`,
        timestamp: new Date()
      };

      setChatHistory(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [
        ...prev,
        {
          id: "err" + Date.now(),
          sender: "system",
          text: "⚠️ Failed to establish communication with the server-side GenAI module. Ensure you are connected to the network or verify your secrets.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Suggestion chips
  const handleSuggestion = (prompt: string) => {
    setChatInput(prompt);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT: MAP & TRANSPORT PANELS */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Grounds Map */}
        <StadiumMap
          sectors={sectors}
          activeAlerts={activeAlerts}
          selectedSectorId={selectedSectorId}
          onSelectSector={onSelectSector}
        />

        {/* Live Transport wait times */}
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-md font-bold text-white flex items-center gap-2">
                <Train className="h-5 w-5 text-blue-400" />
                <span>Live Transportation & Shuttle Wait Times</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Real-time terminal congestion statistics for MetLife Stadium hubs.</p>
            </div>
            <span className="text-[10px] bg-[#05070a] border border-white/10 text-slate-400 font-mono py-1 px-2 rounded">
              Updated live
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transports.map((t) => (
              <div key={t.id} className="bg-[#05070a] border border-white/5 rounded-lg p-3.5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono bg-[#0a0d14] text-slate-300 px-2 py-0.5 rounded border border-white/10 uppercase font-semibold">
                      {t.type}
                    </span>
                    <h4 className="text-sm font-semibold text-white mt-1.5 leading-tight">{t.line}</h4>
                  </div>
                  <div className="text-right">
                    <span className={`text-2xl font-black font-mono tracking-tight ${
                      t.waitTime <= 5 ? "text-emerald-400" :
                      t.waitTime <= 15 ? "text-amber-400" :
                      "text-rose-400"
                    }`}>
                      {t.waitTime}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-mono">mins wait</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Capacity:</span>
                  <span className={`font-mono font-bold ${
                    t.availability === "High" ? "text-emerald-400" :
                    t.availability === "Moderate" ? "text-amber-400" :
                    "text-rose-400"
                  }`}>
                    {t.availability} Availability
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 italic font-sans leading-snug">{t.statusText}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT: MULTILINGUAL CHAT & TICKET WALLET */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* MULTILINGUAL ASSISTANT */}
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-[480px]">
          <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="text-md font-bold text-white flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span>Multilingual GenAI Assistant</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">FIFA 2026 Ground Operations Intelligence.</p>
            </div>
            
            {/* Language Selector */}
            <div className="flex items-center gap-1.5 bg-[#05070a] px-2 py-1 rounded border border-white/10">
              <Languages className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="bg-transparent text-slate-300 text-xs font-mono focus:outline-none cursor-pointer border-none p-0 pr-1"
              >
                <option value="English">EN - English</option>
                <option value="Spanish">ES - Español</option>
                <option value="French">FR - Français</option>
                <option value="German">DE - Deutsch</option>
                <option value="Arabic">AR - العربية</option>
                <option value="Japanese">JA - 日本語</option>
              </select>
            </div>
          </div>

          {/* Chat Logs */}
          <div className="flex-1 overflow-y-auto space-y-3 p-3 bg-[#05070a] rounded-lg border border-white/5 mb-3 text-xs">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${
                  msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"
                }`}
              >
                <div
                  className={`p-3 rounded-lg leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-blue-600 text-white rounded-br-none font-sans"
                      : msg.sender === "system"
                      ? "bg-[#0a0d14] border border-white/10 text-slate-300 font-sans"
                      : "bg-[#0a0d14] border border-white/10 text-slate-200 rounded-bl-none font-sans"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
                <span className="text-[9px] text-slate-500 font-mono mt-1">
                  {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
            {isAiLoading && (
              <div className="flex items-center gap-2 text-slate-500 italic">
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce delay-100" />
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce delay-200" />
                <span>Gemini is generating dynamic translation and directions...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick suggestions */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            <button
              onClick={() => handleSuggestion("Where is the closest first aid station?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-400 hover:text-white hover:border-white/20 transition cursor-pointer"
            >
              First Aid?
            </button>
            <button
              onClick={() => handleSuggestion("Are there any active crowd alerts?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-400 hover:text-white hover:border-white/20 transition cursor-pointer"
            >
              Crowd Alerts?
            </button>
            <button
              onClick={() => handleSuggestion("Which shuttle route has the shortest wait?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-400 hover:text-white hover:border-white/20 transition cursor-pointer"
            >
              Shortest transit wait?
            </button>
          </div>

          {/* Chat Form */}
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask in ${selectedLanguage}...`}
              className="flex-1 bg-[#05070a] border border-white/10 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={isAiLoading || !chatInput.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-[#0a0d14] text-white rounded-lg px-3.5 flex items-center justify-center transition cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* E2EE DIGITAL TICKET WALLET */}
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-3">
            <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg">
              <Pocket className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-md font-bold text-white leading-none">My Secure E2EE Digital Ticket Wallet</h3>
              <p className="text-xs text-slate-400 mt-1">Symmetric-encrypted validation token for ticket validation scans.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase font-bold mb-1">Ticket Reference</label>
                <input
                  type="text"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase font-bold mb-1">Holder Name</label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase font-bold mb-1">Entrance Gate Code</label>
                <select
                  value={gateId}
                  onChange={(e) => setGateId(e.target.value)}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2 py-1.5 text-xs text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="NORTH-GATE-A">North Gate A (Lower)</option>
                  <option value="EAST-GATE-C">East Gate C (GA)</option>
                  <option value="VIP-ENTRANCE">East VIP Entrance</option>
                  <option value="WEST-GATE-ADA">West Gate ADA (Family)</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mt-4 pl-1">
                <input
                  type="checkbox"
                  id="isVip"
                  checked={isVip}
                  onChange={(e) => setIsVip(e.target.checked)}
                  className="accent-blue-500 h-4 w-4 rounded bg-[#05070a] border-white/10 cursor-pointer"
                />
                <label htmlFor="isVip" className="text-xs text-slate-300 select-none cursor-pointer">
                  VIP Club Suite Access
                </label>
              </div>
            </div>

            {/* Cryptographic payload block */}
            <div className="bg-[#05070a] rounded-lg p-3 border border-white/5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-500 font-bold uppercase flex items-center gap-1">
                  <Key className="h-3.5 w-3.5 text-blue-400" />
                  <span>Transmitted Hex Ciphertext:</span>
                </span>
                <button
                  onClick={regenerateTicketPayload}
                  className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-mono cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Refresh Cipher</span>
                </button>
              </div>
              
              <div className="bg-[#0a0d14] rounded p-2 border border-white/10">
                <p className="text-[10px] font-mono text-slate-400 break-all leading-relaxed max-h-[48px] overflow-y-auto">
                  {encryptedPayload}
                </p>
              </div>
            </div>

            <button
              onClick={handleBeamTicket}
              className={`w-full font-medium rounded-lg py-2.5 text-xs transition-all flex items-center justify-center gap-2 border cursor-pointer ${
                beamedSuccess 
                  ? "bg-blue-950/20 border-blue-500 text-blue-400 shadow-md shadow-blue-500/5"
                  : "bg-blue-600 border-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/10"
              }`}
            >
              {beamedSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Beamed to Gate Scanner! Switch to Staff Dashboard.</span>
                </>
              ) : (
                <>
                  <span>Beam Encrypted Ticket to Staff Gate Scanner</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
