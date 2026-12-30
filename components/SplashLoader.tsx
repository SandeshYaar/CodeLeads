import React, { useEffect, useState } from 'react';

interface SplashLoaderProps {
  onFinish: () => void;
  durationMs?: number;
}

/**
 * Simple, wave-animated splash screen displayed on app startup.
 */
export const SplashLoader: React.FC<SplashLoaderProps> = ({
  onFinish,
  durationMs = 1800
}) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadingOut(true), Math.max(400, durationMs - 350));
    const doneTimer = setTimeout(onFinish, durationMs);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f8fafc] overflow-hidden select-none transition-opacity duration-350 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes waveSlideSlow {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes waveSlideFast {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        @keyframes waveFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .animate-wave-slow {
          animation: waveSlideSlow 7s linear infinite;
        }
        .animate-wave-fast {
          animation: waveSlideFast 5s linear infinite;
        }
        .animate-float {
          animation: waveFloat 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* Center Brand */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 animate-float">
        <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-xl shadow-blue-600/25 mb-5 bg-white border border-slate-200/80 flex items-center justify-center">
          <img
            src="./logo.png"
            alt="Leading1"
            className="w-full h-full object-cover"
          />
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
          Leading1 <span className="text-blue-600">by SandeshYaar</span>
        </h1>

        {/* Minimal 3-bar wave equalizer */}
        <div className="mt-6 flex items-center gap-1.5" aria-hidden="true">
          <span className="w-1.5 h-3 rounded-full bg-blue-600 animate-pulse" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-5 rounded-full bg-blue-500 animate-pulse" style={{ animationDelay: '180ms' }} />
          <span className="w-1.5 h-3 rounded-full bg-blue-400 animate-pulse" style={{ animationDelay: '360ms' }} />
        </div>
      </div>

      {/* Layered Flowing Wave Patterns at Bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-44 sm:h-52 pointer-events-none overflow-hidden">
        {/* Back Wave */}
        <svg
          className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-slow opacity-20"
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
        >
          <path
            fill="#2563eb"
            d="M0,128 C180,190 360,60 540,120 C720,180 900,70 1080,128 C1260,186 1350,110 1440,128 L1440,220 L0,220 Z"
          />
        </svg>

        {/* Middle Wave */}
        <svg
          className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-fast opacity-30"
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
        >
          <path
            fill="#3b82f6"
            d="M0,150 C200,90 400,200 600,145 C800,90 1000,195 1200,145 C1320,115 1380,140 1440,150 L1440,220 L0,220 Z"
          />
        </svg>

        {/* Front Wave */}
        <svg
          className="absolute bottom-0 left-0 w-[200%] h-full animate-wave-slow opacity-45"
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
        >
          <path
            fill="#60a5fa"
            d="M0,175 C240,130 480,210 720,170 C960,130 1200,205 1440,175 L1440,220 L0,220 Z"
          />
        </svg>
      </div>
    </div>
  );
};
