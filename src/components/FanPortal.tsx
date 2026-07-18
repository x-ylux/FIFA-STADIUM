import React, { useState, useRef, useEffect, useCallback } from "react";
import { Sector, Transport, SafetyAlert, UserSession } from "../types";
import { Send, Sparkles, Train, AlertTriangle, Key, ArrowRight, CheckCircle2, Languages, HelpCircle, Pocket, RefreshCw, Eye } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { encryptData } from "../lib/encryption";
import StadiumMap from "./StadiumMap";
import DOMPurify from "dompurify";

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

const translations = {
  English: {
    welcome: "👋 Welcome to FIFA 2026 Smart Fan Portal. I am your Generative AI assistant, grounded with real-time stadium occupancy, transport delays, and active safety alerts. How can I help you navigate the tournament grounds today?",
    title: "MetLife Stadium World Cup 2026",
    subtitle: "Fan Portal Node",
    hello: "Hello",
    identity: "Identity verified",
    liveTransports: "Live Transportation & Shuttle Wait Times",
    transportsDesc: "Real-time terminal congestion statistics for MetLife Stadium hubs.",
    updatedLive: "Updated live",
    minsWait: "mins wait",
    capacity: "Capacity:",
    availability: "Availability",
    assistant: "Multilingual GenAI Assistant",
    assistantDesc: "FIFA 2026 Ground Operations Intelligence.",
    typeMsg: "Type a message...",
    send: "Send",
    ticketWallet: "Digital Ticket Wallet (Secure NFC simulation)",
    ticketDesc: "This cryptographic payload is signed by the client and ready to be beamed to Staff Command Nodes for zero-knowledge validation.",
    holder: "Holder Name",
    gate: "Gate ID",
    vip: "VIP Access",
    payload: "Encrypted Payload",
    beam: "Beam Payload to Staff Network",
    beamed: "Beamed Successfully!",
    srMode: "Screen Reader Mode",
    stepFree: "Step-free routing preferred",
    rerouting: "Smart Rerouting Active"
  },
  Spanish: {
    welcome: "👋 Bienvenido al Portal Inteligente para Aficionados de la FIFA 2026. Soy tu asistente de IA Generativa, equipado con información en tiempo real sobre la ocupación del estadio, retrasos en el transporte y alertas de seguridad. ¿Cómo puedo ayudarte hoy?",
    title: "Estadio MetLife Copa Mundial 2026",
    subtitle: "Nodo del Portal de Aficionados",
    hello: "Hola",
    identity: "Identidad verificada",
    liveTransports: "Tiempos de Espera de Transporte y Lanzaderas en Vivo",
    transportsDesc: "Estadísticas de congestión de terminales en tiempo real para los centros del Estadio MetLife.",
    updatedLive: "Actualizado en vivo",
    minsWait: "mins espera",
    capacity: "Capacidad:",
    availability: "Disponibilidad",
    assistant: "Asistente de IA Generativa Multilingüe",
    assistantDesc: "Inteligencia de Operaciones Terrestres de la FIFA 2026.",
    typeMsg: "Escribe un mensaje...",
    send: "Enviar",
    ticketWallet: "Billetera de Boletos Digital (simulación NFC segura)",
    ticketDesc: "Esta carga criptográfica está firmada por el cliente y lista para transmitirse a los Nodos de Comando del Personal para validación de conocimiento cero.",
    holder: "Nombre del Titular",
    gate: "ID de Puerta",
    vip: "Acceso VIP",
    payload: "Carga Encriptada",
    beam: "Transmitir Carga a la Red del Personal",
    beamed: "¡Transmitido con Éxito!",
    srMode: "Modo Lector de Pantalla",
    stepFree: "Preferencia de ruta sin escalones",
    rerouting: "Redireccionamiento Inteligente Activo"
  },
  French: {
    welcome: "👋 Bienvenue sur le Portail Intelligent des Fans de la FIFA 2026. Je suis votre assistant IA générative, doté d'informations en temps réel sur l'occupation du stade, les retards de transport et les alertes de sécurité. Comment puis-je vous aider aujourd'hui ?",
    title: "Stade MetLife Coupe du Monde 2026",
    subtitle: "Nœud du Portail des Fans",
    hello: "Bonjour",
    identity: "Identité vérifiée",
    liveTransports: "Temps d'Attente des Transports et Navettes en Direct",
    transportsDesc: "Statistiques de congestion des terminaux en temps réel pour les pôles du stade MetLife.",
    updatedLive: "Mis à jour en direct",
    minsWait: "mins d'attente",
    capacity: "Capacité :",
    availability: "Disponibilité",
    assistant: "Assistant IA Générative Multilingue",
    assistantDesc: "Intelligence des Opérations au Sol de la FIFA 2026.",
    typeMsg: "Tapez un message...",
    send: "Envoyer",
    ticketWallet: "Portefeuille de Billets Numérique (simulation NFC sécurisée)",
    ticketDesc: "Cette charge cryptographique est signée par le client et prête à être transmise aux Nœuds de Commande du Personnel pour une validation à connaissance nulle.",
    holder: "Nom du Détenteur",
    gate: "ID de la Porte",
    vip: "Accès VIP",
    payload: "Charge Chiffrée",
    beam: "Transmettre la Charge au Réseau du Personnel",
    beamed: "Transmis avec Succès !",
    srMode: "Mode Lecteur d'Écran",
    stepFree: "Routage sans marche préféré",
    rerouting: "Routage Intelligent Actif"
  },
  Arabic: {
    welcome: "👋 مرحبًا بك في بوابة المشجعين الذكية لـ FIFA 2026. أنا مساعد الذكاء الاصطناعي الخاص بك، مزود بمعلومات في الوقت الفعلي حول إشغال الملعب وتأخيرات النقل وتنبيهات السلامة. كيف يمكنني مساعدتك اليوم؟",
    title: "ملعب ميتلايف كأس العالم 2026",
    subtitle: "عقدة بوابة المشجعين",
    hello: "مرحبًا",
    identity: "تم التحقق من الهوية",
    liveTransports: "أوقات انتظار النقل المباشر والمكوكات",
    transportsDesc: "إحصاءات ازدحام المحطات في الوقت الفعلي لمحاور ملعب ميتلايف.",
    updatedLive: "تم التحديث مباشرة",
    minsWait: "دقائق انتظار",
    capacity: "السعة:",
    availability: "التوفر",
    assistant: "مساعد الذكاء الاصطناعي متعدد اللغات",
    assistantDesc: "استخبارات العمليات الأرضية لـ FIFA 2026.",
    typeMsg: "اكتب رسالة...",
    send: "إرسال",
    ticketWallet: "محفظة التذاكر الرقمية (محاكاة NFC آمنة)",
    ticketDesc: "تم توقيع هذه الحمولة المشفرة من قبل العميل وجاهزة للإرسال إلى عقد قيادة الموظفين للتحقق من المعرفة الصفرية.",
    holder: "اسم الحامل",
    gate: "معرف البوابة",
    vip: "وصول كبار الشخصيات",
    payload: "حمولة مشفرة",
    beam: "نقل الحمولة إلى شبكة الموظفين",
    beamed: "تم النقل بنجاح!",
    srMode: "وضع قارئ الشاشة",
    stepFree: "يفضل التوجيه بدون سلالم",
    rerouting: "التوجيه الذكي نشط"
  },
  German: {
    welcome: "👋 Willkommen im FIFA 2026 Smart Fan Portal. Ich bin Ihr KI-Assistent, ausgestattet mit Echtzeitinformationen zur Stadionauslastung, Transportverzögerungen und Sicherheitswarnungen. Wie kann ich Ihnen heute helfen?",
    title: "MetLife Stadion Weltmeisterschaft 2026",
    subtitle: "Fan-Portal-Knoten",
    hello: "Hallo",
    identity: "Identität verifiziert",
    liveTransports: "Live-Transport- und Shuttle-Wartezeiten",
    transportsDesc: "Echtzeit-Terminal-Überlastungsstatistiken für MetLife Stadium-Hubs.",
    updatedLive: "Live aktualisiert",
    minsWait: "Minuten Wartezeit",
    capacity: "Kapazität:",
    availability: "Verfügbarkeit",
    assistant: "Mehrsprachiger KI-Assistent",
    assistantDesc: "FIFA 2026 Bodenoperationsintelligenz.",
    typeMsg: "Nachricht eingeben...",
    send: "Senden",
    ticketWallet: "Digitale Ticket-Geldbörse (sichere NFC-Simulation)",
    ticketDesc: "Diese kryptografische Nutzlast ist vom Client signiert und bereit zur Übertragung an die Mitarbeiter-Kommando-Knoten zur Zero-Knowledge-Validierung.",
    holder: "Name des Inhabers",
    gate: "Tor-ID",
    vip: "VIP-Zugang",
    payload: "Verschlüsselte Nutzlast",
    beam: "Nutzlast an Mitarbeiter-Netzwerk übertragen",
    beamed: "Erfolgreich übertragen!",
    srMode: "Screenreader-Modus",
    stepFree: "Stufenloses Routing bevorzugt",
    rerouting: "Smart Rerouting Aktiv"
  },
  Japanese: {
    welcome: "👋 FIFA 2026 スマートファンポータルへようこそ。私はリアルタイムのスタジアムの混雑状況、交通機関の遅延、安全警告を把握している生成AIアシスタントです。本日はどのようなご用件でしょうか？",
    title: "メットライフ・スタジアム ワールドカップ 2026",
    subtitle: "ファンポータルノード",
    hello: "こんにちは",
    identity: "本人確認完了",
    liveTransports: "ライブ交通・シャトル待ち時間",
    transportsDesc: "メットライフ・スタジアムハブのリアルタイムターミナル混雑統計。",
    updatedLive: "ライブ更新",
    minsWait: "分待ち",
    capacity: "定員:",
    availability: "空き状況",
    assistant: "多言語生成AIアシスタント",
    assistantDesc: "FIFA 2026 グラウンドオペレーションインテリジェンス。",
    typeMsg: "メッセージを入力...",
    send: "送信",
    ticketWallet: "デジタルチケットウォレット（セキュアNFCシミュレーション）",
    ticketDesc: "この暗号化ペイロードはクライアントによって署名されており、ゼロ知識検証のためにスタッフコマンドノードに送信する準備ができています。",
    holder: "名義人",
    gate: "ゲートID",
    vip: "VIPアクセス",
    payload: "暗号化ペイロード",
    beam: "スタッフネットワークへペイロードを送信",
    beamed: "送信成功！",
    srMode: "スクリーンリーダーモード",
    stepFree: "階段なしのルートを優先",
    rerouting: "スマートルート変更がアクティブ"
  }
} as const;

type Language = keyof typeof translations;

export default function FanPortal({
  sectors,
  transports,
  activeAlerts,
  session,
  onSelectSector,
  selectedSectorId,
  onBeamTicketToStaff
}: FanPortalProps) {
  const [chatInput, setChatInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("English");
  const t = translations[selectedLanguage];
  const [screenReaderMode, setScreenReaderMode] = useState(false);
  
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "m1",
      sender: "system",
      text: t.welcome,
      timestamp: new Date()
    }
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [ticketId, setTicketId] = useState("TKT-2026-F9872");
  const [holderName, setHolderName] = useState(session.operatorName);
  const [gateId, setGateId] = useState("NORTH-GATE-A");
  const [isVip, setIsVip] = useState(false);
  const [encryptedPayload, setEncryptedPayload] = useState("");
  const [beamedSuccess, setBeamedSuccess] = useState(false);

  useEffect(() => {
    setChatHistory([{
      id: "m1",
      sender: "system",
      text: t.welcome,
      timestamp: new Date()
    }]);
  }, [selectedLanguage, t.welcome]);

  const regenerateTicketPayload = useCallback(() => {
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
  }, [ticketId, holderName, gateId, isVip]);

  useEffect(() => {
    regenerateTicketPayload();
  }, [regenerateTicketPayload]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isAiLoading]);

  const handleBeamTicket = () => {
    onBeamTicketToStaff(encryptedPayload);
    setBeamedSuccess(true);
    setTimeout(() => setBeamedSuccess(false), 3000);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitizedInput = DOMPurify.sanitize(chatInput.trim());
    if (!sanitizedInput) return;

    const userMsg: ChatMessage = {
      id: "u" + Date.now(),
      sender: "user",
      text: sanitizedInput,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    const originalInput = sanitizedInput;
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
        text: data.success ? DOMPurify.sanitize(data.text) : `⚠️ Assistant Node connection error: ${data.error || "Please try again later."}`,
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
    <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${screenReaderMode ? 'contrast-125' : ''}`}>
      {/* ACCESSIBILITY & SOS CONTROLS */}
      <section aria-label="Emergency and Accessibility Controls" className="lg:col-span-12 flex flex-wrap items-center justify-between gap-3 mb-[-10px]">
        <button 
          onClick={() => alert("SOS Emergency Triggered! Broadcasting coordinates to Staff Command...")}
          className="bg-red-600 hover:bg-red-500 text-white font-bold px-4 py-1.5 rounded-lg text-xs flex items-center gap-2 border border-red-500 shadow-[0_0_15px_rgba(220,38,38,0.5)] animate-pulse focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-slate-950"
          aria-label="Trigger SOS Emergency"
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          SOS EMERGENCY
        </button>

        <label className="flex items-center gap-1.5 cursor-pointer bg-[#0a0d14] border border-white/10 px-3 py-1.5 rounded-lg text-[10px] text-slate-100 font-mono hover:bg-slate-900 transition-colors">
          <input 
            type="checkbox"
            aria-label={t.srMode}
            checked={screenReaderMode}
            onChange={(e) => setScreenReaderMode(e.target.checked)}
            className="accent-blue-500 focus:ring-2 focus:ring-blue-500 h-3.5 w-3.5"
          />
          <Eye className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
          {t.srMode}
        </label>
      </section>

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
        <section aria-labelledby="transport-heading" className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
            <div>
              <h3 id="transport-heading" className="text-md font-bold text-white flex items-center gap-2">
                <Train className="h-5 w-5 text-blue-400" aria-hidden="true" />
                <span>{t.liveTransports}</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">{t.transportsDesc}</p>
            </div>
            <span className="text-[10px] bg-[#05070a] border border-white/10 text-slate-300 font-mono py-1 px-2 rounded" aria-live="polite">
              {t.updatedLive}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transports.map((tr) => (
              <article key={tr.id} aria-label={`${tr.type} ${tr.line} status`} className="bg-[#05070a] border border-white/5 rounded-lg p-3.5 flex flex-col justify-between hover:bg-slate-900/50 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono bg-[#0a0d14] text-slate-100 px-2 py-0.5 rounded border border-white/10 uppercase font-semibold">
                      {tr.type}
                    </span>
                    <h4 className="text-sm font-semibold text-white mt-1.5 leading-tight">{tr.line}</h4>
                  </div>
                  <div className="text-right">
                    <span className={`text-2xl font-black font-mono tracking-tight ${
                      tr.waitTime <= 5 ? "text-emerald-400" :
                      tr.waitTime <= 15 ? "text-amber-400" :
                      "text-rose-400"
                    }`}>
                      {tr.waitTime}
                    </span>
                    <span className="text-[10px] text-slate-300 block font-mono">{t.minsWait}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-slate-300">{t.capacity}</span>
                  <span className={`font-mono font-bold ${
                    tr.availability === "High" ? "text-emerald-400" :
                    tr.availability === "Moderate" ? "text-amber-400" :
                    "text-rose-400"
                  }`}>
                    {tr.availability} {t.availability}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1.5 italic font-sans leading-snug">{tr.statusText}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* RIGHT: MULTILINGUAL CHAT & TICKET WALLET */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* MULTILINGUAL ASSISTANT */}
        <section aria-labelledby="assistant-heading" className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg flex flex-col h-[480px]">
          <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-3">
            <div>
              <h3 id="assistant-heading" className="text-md font-bold text-white flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>{t.assistant}</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">{t.assistantDesc}</p>
            </div>
            
            {/* Language Selector */}
            <div className="flex items-center gap-1.5 bg-[#05070a] px-2 py-1 rounded border border-white/10 hover:border-slate-600 focus-within:ring-2 focus-within:ring-blue-500">
              <Languages className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <select
                aria-label="Select Language"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as Language)}
                className="bg-transparent text-slate-300 text-xs font-mono focus:outline-none cursor-pointer border-none p-0 pr-1"
              >
                <option value="English">EN - English</option>
                <option value="Spanish">ES - Español</option>
                <option value="French">FR - Français</option>
                <option value="Arabic">AR - العربية</option>
                <option value="German">DE - Deutsch</option>
                <option value="Japanese">JA - 日本語</option>
              </select>
            </div>
          </div>

          {/* Chat Logs */}
          <div 
            aria-live="polite"
            dir={selectedLanguage === 'Arabic' ? 'rtl' : 'ltr'} 
            className="flex-1 overflow-y-auto space-y-3 p-3 bg-[#05070a] rounded-lg border border-white/5 mb-3 text-xs"
          >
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
                      ? "bg-[#0a0d14] border border-white/10 text-slate-100 font-sans"
                      : "bg-[#0a0d14] border border-white/10 text-slate-100 rounded-bl-none font-sans"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
                <span className="text-[9px] text-slate-300 font-mono mt-1">
                  {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  <span className="sr-only"> ({msg.sender === 'user' ? 'You' : msg.sender === 'ai' ? 'AI' : 'System'})</span>
                </span>
              </div>
            ))}
            {isAiLoading && (
              <div className="flex items-center gap-2 text-slate-300 italic" aria-label="AI is typing...">
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce delay-100" />
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce delay-200" />
                <span aria-hidden="true">Gemini is generating dynamic translation and directions...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick suggestions */}
          <div className="flex flex-wrap gap-1.5 mb-3" aria-label="Quick questions">
            <button
              type="button"
              onClick={() => handleSuggestion("Where is the closest first aid station?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              First Aid?
            </button>
            <button
              type="button"
              onClick={() => handleSuggestion("Are there any active crowd alerts?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              Crowd Alerts?
            </button>
            <button
              type="button"
              onClick={() => handleSuggestion("Which shuttle route has the shortest wait?")}
              className="px-2 py-1 bg-[#05070a] border border-white/10 rounded-full text-[10px] text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              Shortest transit wait?
            </button>
          </div>

          {/* Chat Form */}
          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              aria-label={t.typeMsg}
              dir={selectedLanguage === 'Arabic' ? 'rtl' : 'ltr'}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`${t.typeMsg} ${selectedLanguage}...`}
              className="flex-1 bg-[#05070a] border border-white/10 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="submit"
              aria-label={t.send}
              disabled={isAiLoading || !chatInput.trim()}
              className="bg-blue-600 hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-[#0a0d14] disabled:bg-[#0a0d14] disabled:opacity-50 text-white rounded-lg px-3.5 flex items-center justify-center transition cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>

        {/* E2EE DIGITAL TICKET WALLET */}
        <section aria-labelledby="wallet-heading" className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-3">
            <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg" aria-hidden="true">
              <Pocket className="h-5 w-5" />
            </div>
            <div>
              <h3 id="wallet-heading" className="text-md font-bold text-white leading-none">{t.ticketWallet}</h3>
              <p className="text-xs text-slate-300 mt-1">{t.ticketDesc}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ticketId" className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">Ticket Reference</label>
                <input
                  id="ticketId"
                  type="text"
                  value={ticketId}
                  onChange={(e) => setTicketId(DOMPurify.sanitize(e.target.value))}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label htmlFor="holderName" className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">{t.holder}</label>
                <input
                  id="holderName"
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(DOMPurify.sanitize(e.target.value))}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="gateId" className="block text-[10px] font-mono text-slate-300 uppercase font-bold mb-1">Entrance Gate Code</label>
                <select
                  id="gateId"
                  value={gateId}
                  onChange={(e) => setGateId(DOMPurify.sanitize(e.target.value))}
                  className="w-full bg-[#05070a] border border-white/10 rounded px-2 py-1.5 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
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
                  className="accent-blue-500 h-4 w-4 rounded bg-[#05070a] border-white/10 cursor-pointer focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="isVip" className="text-xs text-slate-300 select-none cursor-pointer">
                  {t.vip}
                </label>
              </div>
            </div>

            {/* Cryptographic payload block */}
            <div className="bg-[#05070a] rounded-lg p-3 border border-white/5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-300 font-bold uppercase flex items-center gap-1">
                  <Key className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  <span>{t.payload}</span>
                </span>
                <button
                  type="button"
                  onClick={regenerateTicketPayload}
                  className="text-[10px] text-blue-400 hover:text-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded flex items-center gap-1 font-mono cursor-pointer"
                  aria-label="Refresh Cipher"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Refresh Cipher</span>
                </button>
              </div>
              
              <div className="bg-[#0a0d14] rounded p-2 border border-white/10">
                <p className="text-[10px] font-mono text-slate-100 break-all leading-relaxed max-h-[48px] overflow-y-auto" aria-label="Encrypted Data Payload">
                  {encryptedPayload}
                </p>
              </div>
            </div>

            <button
              onClick={handleBeamTicket}
              aria-label={t.beam}
              className={`w-full font-medium rounded-lg py-2.5 text-xs transition-all flex items-center justify-center gap-2 border cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0a0d14] ${
                beamedSuccess 
                  ? "bg-blue-950/20 border-blue-500 text-blue-200 shadow-md shadow-blue-500/5 focus:ring-blue-500"
                  : "bg-blue-600 border-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/10 focus:ring-blue-500"
              }`}
            >
              {beamedSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.beamed}</span>
                </>
              ) : (
                <>
                  <span>{t.beam}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </section>

      </div>
    </div>
  );
}
