import React, { useState } from "react";
import { Trophy, User as UserIcon } from "lucide-react";

interface LeaderboardCardProps {
  key?: React.Key;
  rank: number;
  studentName: string;
  photoUrl?: string | null;
  achievementText?: string | null;
  scoreLabel?: string | null;
  actions?: React.ReactNode;
}

const RANK_STYLES: Record<number, { badge: string; ring: string }> = {
  1: { badge: "bg-amber-400 text-amber-950", ring: "ring-2 ring-amber-300" },
  2: { badge: "bg-slate-300 text-slate-800", ring: "ring-2 ring-slate-200" },
  3: { badge: "bg-orange-300 text-orange-950", ring: "ring-2 ring-orange-200" },
};

function getBaseUrl() {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

export default function LeaderboardCard({
  rank,
  studentName,
  photoUrl,
  achievementText,
  scoreLabel,
  actions,
}: LeaderboardCardProps) {
  const [imgError, setImgError] = useState(false);
  const rankStyle = RANK_STYLES[rank] || { badge: "bg-indigo-100 text-indigo-700", ring: "" };

  const resolvedUrl = photoUrl?.startsWith("/uploads/")
    ? `${getBaseUrl()}${photoUrl}`
    : photoUrl || "";

  const showImage = resolvedUrl && !imgError;

  return (
    <div
      className={`w-full bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex items-center gap-5 shadow-xs ${rankStyle.ring}`}
      dir="rtl"
    >
      <div className="relative shrink-0">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-slate-100 flex items-center justify-center">
          {showImage ? (
            <img
              src={resolvedUrl}
              alt={studentName}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onError={() => setImgError(true)}
            />
          ) : (
            <UserIcon className="text-slate-300" size={36} />
          )}
        </div>
        <span
          className={`absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shadow-xs ${rankStyle.badge}`}
        >
          {rank}
        </span>
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          {rank <= 3 && <Trophy size={16} className="text-amber-500 shrink-0" />}
          <h3 dir="auto" className="font-extrabold text-slate-800 text-base sm:text-lg truncate">
            {studentName}
          </h3>
        </div>
        {scoreLabel && (
          <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
            {scoreLabel}
          </span>
        )}
        {achievementText && (
          <p dir="auto" className="text-xs sm:text-sm text-slate-500 font-semibold leading-relaxed">
            {achievementText}
          </p>
        )}
      </div>

      {actions && <div className="shrink-0 flex items-center gap-1.5">{actions}</div>}
    </div>
  );
}