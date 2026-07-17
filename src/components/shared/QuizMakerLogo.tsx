import React from "react";

interface LogoProps {
  size?: number;
  showText?: boolean;
  className?: string;
}

export default function QuizMakerLogo({ size = 40, showText = true, className = "" }: LogoProps) {
  const iconSize = size;
  const fontSize = Math.round(size * 0.55);

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <svg width={iconSize} height={iconSize} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="19" fill="white" stroke="#E5E7EB" strokeWidth="1" />
        <circle cx="20" cy="20" r="15" fill="#2563EB" />
        <text x="20" y="24" textAnchor="middle" fill="white" fontSize="18" fontWeight="800" fontFamily="system-ui">Q</text>
        <path d="M26 12L30 8L32 10L28 14Z" fill="#0F172A" />
        <path d="M30 8L33 5L35 7L32 10Z" fill="#2563EB" />
      </svg>
      {showText && (
        <span dir="ltr" style={{ fontSize: `${fontSize}px`, unicodeBidi: "plaintext" }}>
          <span className="font-extrabold text-[#2563EB]">Quiz</span>
          <span className="font-bold text-[#2563EB]">Maker</span>
        </span>
      )}
    </div>
  );
}