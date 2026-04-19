import React, { useState, useEffect, useRef, useCallback } from "react";

interface WorkTimerProps {
  projectId: number;
  onSubmitHours: (projectId: number, hours: number, proofImages: string[]) => void;
  loading: boolean;
}

type TimerState = "idle" | "running" | "paused";

export default function WorkTimer({ projectId, onSubmitHours, loading }: WorkTimerProps) {
  const [elapsed, setElapsed] = useState(0); // seconds
  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [proofImages, setProofImages] = useState<string[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Persist timer state in localStorage
  const storageKey = `timer_${projectId}`;

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      const data = JSON.parse(saved);
      setElapsed(data.elapsed || 0);
      if (data.state === "running" && data.startedAt) {
        // Resume from where we left off
        const extraSeconds = Math.floor((Date.now() - data.startedAt) / 1000);
        setElapsed((data.elapsed || 0) + extraSeconds);
        setTimerState("running");
      } else if (data.state === "paused") {
        setTimerState("paused");
      }
      if (data.proofImages) setProofImages(data.proofImages);
    }
  }, [storageKey]);

  const saveState = useCallback((state: TimerState, elapsedVal: number, proofs: string[]) => {
    localStorage.setItem(storageKey, JSON.stringify({
      elapsed: elapsedVal,
      state,
      startedAt: state === "running" ? Date.now() : null,
      proofImages: proofs,
    }));
  }, [storageKey]);

  useEffect(() => {
    if (timerState === "running") {
      intervalRef.current = setInterval(() => {
        setElapsed(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerState]);

  // Auto-save every 5 seconds when running
  useEffect(() => {
    if (timerState === "running") {
      const saveTick = setInterval(() => {
        saveState("running", elapsed, proofImages);
      }, 5000);
      return () => clearInterval(saveTick);
    }
  }, [timerState, elapsed, proofImages, saveState]);

  const handleStart = () => {
    setTimerState("running");
    saveState("running", elapsed, proofImages);
  };

  const handlePause = () => {
    setTimerState("paused");
    saveState("paused", elapsed, proofImages);
  };

  const handleResume = () => {
    setTimerState("running");
    saveState("running", elapsed, proofImages);
  };

  const handleStop = () => {
    const hours = Math.max(1, Math.round(elapsed / 3600));
    onSubmitHours(projectId, hours, proofImages);
    // Reset
    setTimerState("idle");
    setElapsed(0);
    setProofImages([]);
    localStorage.removeItem(storageKey);
  };

  const handleDiscard = () => {
    setTimerState("idle");
    setElapsed(0);
    setProofImages([]);
    localStorage.removeItem(storageKey);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setProofImages(prev => {
          const updated = [...prev, result];
          saveState(timerState, elapsed, updated);
          return updated;
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = ""; // reset input
  };

  const removeImage = (idx: number) => {
    setProofImages(prev => {
      const updated = prev.filter((_, i) => i !== idx);
      saveState(timerState, elapsed, updated);
      return updated;
    });
  };

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const hoursEstimate = (elapsed / 3600).toFixed(2);

  return (
    <div className="p-5 rounded-xl bg-indigo-500/5 border border-indigo-500/20 space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Work Timer</div>
        {timerState === "running" && (
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[10px] uppercase text-red-400 font-bold">Recording</span>
          </span>
        )}
        {timerState === "paused" && (
          <span className="text-[10px] uppercase text-amber-400 font-bold">Paused</span>
        )}
      </div>

      {/* Timer Display */}
      <div className="text-center py-4">
        <div className="font-mono text-5xl font-bold tracking-wider" style={{
          background: timerState === "running" 
            ? "linear-gradient(135deg, #818cf8, #34d399)" 
            : "linear-gradient(135deg, #94a3b8, #64748b)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          {formatTime(elapsed)}
        </div>
        <div className="text-xs text-slate-500 mt-2">{hoursEstimate} hours elapsed</div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 justify-center">
        {timerState === "idle" && (
          <button
            onClick={handleStart}
            className="px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
          >
            <span>▶</span> Start Working
          </button>
        )}
        {timerState === "running" && (
          <>
            <button
              onClick={handlePause}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
            >
              <span>⏸</span> Pause
            </button>
            <button
              onClick={handleStop}
              disabled={loading || elapsed < 60}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-sm font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <span>⏹</span> Stop & Submit
            </button>
          </>
        )}
        {timerState === "paused" && (
          <>
            <button
              onClick={handleResume}
              className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
            >
              <span>▶</span> Resume
            </button>
            <button
              onClick={handleStop}
              disabled={loading || elapsed < 60}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-sm font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <span>⏹</span> Stop & Submit
            </button>
            <button
              onClick={handleDiscard}
              className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm font-bold rounded-lg transition-colors"
            >
              Discard
            </button>
          </>
        )}
      </div>

      {elapsed < 60 && timerState !== "idle" && (
        <p className="text-[10px] text-slate-500 text-center">Minimum 1 minute to submit</p>
      )}

      {/* Proof Upload */}
      {timerState !== "idle" && (
        <div className="space-y-3 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-400 uppercase">Proof of Work</div>
            <label className="cursor-pointer px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs text-slate-300 hover:bg-white/10 transition-colors">
              📎 Attach Screenshot
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
          
          {proofImages.length === 0 ? (
            <p className="text-[10px] text-slate-500">No screenshots attached yet. Add proof to build trust!</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {proofImages.map((img, idx) => (
                <div key={idx} className="relative group rounded-lg overflow-hidden border border-white/10">
                  <img src={img} alt={`Proof ${idx + 1}`} className="w-full h-20 object-cover" />
                  <button
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ✕
                  </button>
                  <div className="absolute bottom-0 inset-x-0 bg-black/60 text-[8px] text-center py-0.5 text-slate-300">
                    Proof #{idx + 1}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
