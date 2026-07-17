import React, { useState } from "react";
import { ShieldCheck, Mail, Smartphone, KeyRound, ArrowRight, UserCheck, Lock, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UserRole, UserSession } from "../types";

interface AuthMFAProps {
  onLoginSuccess: (session: UserSession) => void;
}

export default function AuthMFA({ onLoginSuccess }: AuthMFAProps) {
  const [role, setRole] = useState<UserRole>("Fan");
  const [operatorName, setOperatorName] = useState("");
  const [mfaMethod, setMfaMethod] = useState<"App" | "SMS" | "Email">("App");
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [mfaSentHint, setMfaSentHint] = useState("");

  const handleSendOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!operatorName.trim()) {
      setError("Please enter your name or credentials.");
      return;
    }
    setError("");

    if (role === "Fan") {
      // Fans don't require MFA verification, bypass immediately
      onLoginSuccess({
        role: "Fan",
        operatorName: operatorName.trim(),
        operatorId: "FAN_" + Math.floor(Math.random() * 1000),
        mfaVerified: false
      });
      return;
    }

    setIsSendingCode(true);
    setTimeout(() => {
      setIsSendingCode(false);
      setStep("otp");
      const target = mfaMethod === "SMS" ? "SMS to your phone" : mfaMethod === "Email" ? "your registered email" : "your authenticator app";
      setMfaSentHint(`A secure 6-digit passcode has been generated and sent to ${target}. Enter any 6-digit code to complete verification (simulation code: 202600).`);
    }, 1000);
  };

  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length < 6) {
      setError("Verification code must be 6 digits.");
      return;
    }
    
    // Accept any 6 digit code for simulation ease, but highlight correct security protocol
    onLoginSuccess({
      role,
      operatorName: operatorName.trim(),
      operatorId: `${role.toUpperCase().replace(" ", "_")}_${Math.floor(Math.random() * 900 + 100)}`,
      mfaVerified: true
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-[#0a0d14] border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-6 md:p-8"
        id="auth-container"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center p-3 bg-blue-500/10 text-blue-400 rounded-full mb-3 border border-blue-500/20">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">MetLife Stadium NYC/NJ</h1>
          <p className="text-xs text-blue-300 font-mono mt-1 uppercase tracking-widest leading-none">FIFA World Cup 2026 Gateways</p>
        </div>

        <AnimatePresence mode="wait">
          {step === "credentials" ? (
            <motion.form 
              key="creds"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleSendOTP}
              className="space-y-5"
            >
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">Assign Access Role</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Fan", "Security Chief", "Transit Lead", "Volunteer"] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-2 px-3 text-sm font-medium rounded-lg border transition-all text-left flex items-center justify-between ${
                        role === r
                          ? "bg-blue-500/20 border-blue-500 text-white shadow-lg shadow-blue-500/5"
                          : "bg-[#05070a] border-white/5 hover:border-white/10 text-slate-400"
                      }`}
                    >
                      <span>{r}</span>
                      {role === r && <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {role === "Fan" 
                    ? "✓ Quick access to interactive stadium map, live wait times, and Smart AI assistant." 
                    : "🔒 Security Clearance Required. Multi-factor authentication is enforced."}
                </p>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5" htmlFor="operatorName">
                  {role === "Fan" ? "Your Display Name" : "Credential Operator ID"}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <UserCheck className="h-4 w-4" />
                  </span>
                  <input
                    id="operatorName"
                    type="text"
                    required
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    placeholder={role === "Fan" ? "e.g., Emily Carter" : "e.g., OFFICER_M_ALVAREZ"}
                    className="w-full bg-[#05070a] border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              {role !== "Fan" && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-3 pt-1 border-t border-white/10"
                >
                  <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">MFA Verification Protocol</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setMfaMethod("App")}
                      className={`py-2 px-1 text-xs font-medium rounded-lg border transition-all flex flex-col items-center gap-1.5 ${
                        mfaMethod === "App"
                          ? "bg-blue-500/10 border-blue-500 text-white"
                          : "bg-[#05070a] border-white/10 text-slate-400"
                      }`}
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>Auth App</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMfaMethod("SMS")}
                      className={`py-2 px-1 text-xs font-medium rounded-lg border transition-all flex flex-col items-center gap-1.5 ${
                        mfaMethod === "SMS"
                          ? "bg-blue-500/10 border-blue-500 text-white"
                          : "bg-[#05070a] border-white/10 text-slate-400"
                      }`}
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>SMS OTP</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMfaMethod("Email")}
                      className={`py-2 px-1 text-xs font-medium rounded-lg border transition-all flex flex-col items-center gap-1.5 ${
                        mfaMethod === "Email"
                          ? "bg-blue-500/10 border-blue-500 text-white"
                          : "bg-[#05070a] border-white/10 text-slate-400"
                      }`}
                    >
                      <Mail className="h-4 w-4" />
                      <span>Email OTP</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {error && <p className="text-red-400 text-xs font-mono">{error}</p>}

              <button
                type="submit"
                disabled={isSendingCode}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-[#0a0d14] text-white font-medium rounded-lg py-3 px-4 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
              >
                <span>{isSendingCode ? "Establishing Handshake..." : role === "Fan" ? "Enter Portal" : "Send Multi-Factor OTP"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.form>
          ) : (
            <motion.form 
              key="otp"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onSubmit={handleVerifyOTP}
              className="space-y-5"
            >
              <div className="bg-[#05070a] p-4 border border-white/10 rounded-lg">
                <div className="flex gap-2.5 items-start">
                  <Lock className="h-4 w-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-slate-300 font-mono leading-relaxed">{mfaSentHint}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5" htmlFor="otpCode">
                  Enter 6-Digit MFA Verification Code
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <KeyRound className="h-4 w-4" />
                  </span>
                  <input
                    id="otpCode"
                    type="text"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="202600"
                    className="w-full bg-[#05070a] border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-base font-mono tracking-widest text-white text-center focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
                  />
                </div>
              </div>

              {error && <p className="text-red-400 text-xs font-mono">{error}</p>}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep("credentials")}
                  className="w-1/3 bg-[#05070a] hover:bg-[#0a0d14] text-slate-400 font-medium rounded-lg py-2.5 border border-white/10 transition-all text-xs"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg py-2.5 transition-all flex items-center justify-center gap-1 text-sm shadow-lg shadow-blue-600/15"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Verify Identity</span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
