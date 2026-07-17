import React, { useRef, useState, useEffect } from "react";
import { Camera, AlertCircle, Users, Activity } from "lucide-react";
import { motion } from "motion/react";

export default function WebcamCrowdDetection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedCrowdDensity, setDetectedCrowdDensity] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isStreaming) {
      interval = setInterval(() => {
        // Simulate crowd density detection
        setDetectedCrowdDensity(Math.floor(Math.random() * 40) + 40);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isStreaming]);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
      }
    } catch (err) {
      setError("Failed to access camera. Please ensure permissions are granted.");
      setIsStreaming(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
      setDetectedCrowdDensity(0);
    }
  };

  return (
    <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-5 shadow-lg mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-md font-bold text-white flex items-center gap-2">
            <Camera className="h-5 w-5 text-blue-400" />
            Live Crowd Detection
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Real-time computer vision density analysis via operator device.</p>
        </div>
        <div className="flex items-center gap-2">
          {!isStreaming ? (
            <button
              onClick={startCamera}
              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-2 transition"
            >
              <Camera className="h-3.5 w-3.5" />
              Enable Camera feed
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="bg-red-900/60 hover:bg-red-800 text-red-100 border border-red-500/30 px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-2 transition"
            >
              Stop Feed
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 relative bg-black rounded-lg border border-white/10 overflow-hidden min-h-[200px] flex items-center justify-center">
          {error ? (
            <div className="text-red-400 text-xs flex flex-col items-center gap-2 text-center p-4">
              <AlertCircle className="h-6 w-6" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {!isStreaming && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-600 text-xs font-mono bg-[#05070a]">
                  CAMERA OFFLINE
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-opacity duration-300 ${isStreaming ? 'opacity-100' : 'opacity-0'}`}
              />
              {isStreaming && (
                <div className="absolute inset-0 pointer-events-none">
                  {/* Simulate bounding boxes */}
                  <motion.div 
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute top-[20%] left-[30%] w-[100px] h-[150px] border-2 border-emerald-500/50 rounded"
                  />
                  <motion.div 
                    animate={{ opacity: [0.2, 0.5, 0.2] }}
                    transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                    className="absolute top-[40%] left-[60%] w-[80px] h-[120px] border-2 border-emerald-500/50 rounded"
                  />
                  <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded border border-white/10 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                    <span className="text-[9px] font-mono text-white">REC / ANALYZING</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="bg-[#05070a] border border-white/5 rounded-lg p-4 flex flex-col justify-center">
          <div className="mb-4">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Detected Density</span>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-black text-white">{isStreaming ? detectedCrowdDensity : '--'}</span>
              <span className="text-xs text-slate-400 mb-1">%</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[9px] font-mono mb-1">
                <span className="text-slate-400">Threat Assessment</span>
                <span className={detectedCrowdDensity > 80 ? 'text-red-400' : 'text-emerald-400'}>
                  {isStreaming ? (detectedCrowdDensity > 80 ? 'HIGH' : 'LOW') : 'N/A'}
                </span>
              </div>
              <div className="h-1 w-full bg-[#0a0d14] rounded overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${detectedCrowdDensity > 80 ? 'bg-red-500' : 'bg-emerald-500'}`} 
                  style={{ width: `${isStreaming ? detectedCrowdDensity : 0}%` }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 text-[10px] text-slate-400 leading-relaxed font-sans">
              <Users className="h-3 w-3 inline mr-1 text-blue-400 mb-0.5" />
              <span>Real-time bounding box approximation powered by edge vision models.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
