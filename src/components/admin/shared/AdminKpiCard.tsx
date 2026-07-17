import React from "react";
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react";

interface AdminKpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  color?: "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";
  loading?: boolean;
}

const colorMap = {
  indigo: "bg-indigo-50 border-indigo-100 text-indigo-700",
  emerald: "bg-emerald-50 border-emerald-100 text-emerald-700",
  amber: "bg-amber-50 border-amber-100 text-amber-700",
  rose: "bg-rose-50 border-rose-100 text-rose-700",
  sky: "bg-sky-50 border-sky-100 text-sky-700",
  violet: "bg-violet-50 border-violet-100 text-violet-700",
};

const iconColorMap = {
  indigo: "text-indigo-500",
  emerald: "text-emerald-500",
  amber: "text-amber-500",
  rose: "text-rose-500",
  sky: "text-sky-500",
  violet: "text-violet-500",
};

export default function AdminKpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  color = "indigo",
  loading = false,
}: AdminKpiCardProps) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendColor = trend === "up" ? "text-emerald-600" : trend === "down" ? "text-rose-600" : "text-slate-400";

  return (
    <div className={`rounded-2xl p-5 border shadow-xs ${colorMap[color]}`}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-extrabold opacity-70">{title}</p>
        {Icon && <Icon size={16} className={iconColorMap[color]} />}
      </div>
      {loading ? (
        <div className="mt-3 h-8 w-20 bg-current opacity-10 rounded animate-pulse" />
      ) : (
        <p className="mt-3 text-2xl font-extrabold">{value}</p>
      )}
      <div className="flex items-center gap-2 mt-1">
        {subtitle && <p className="text-[11px] opacity-60">{subtitle}</p>}
        {trend && (
          <span className={`flex items-center gap-0.5 text-[10px] font-bold ${trendColor}`}>
            <TrendIcon size={10} />
            {trendLabel || ""}
          </span>
        )}
      </div>
    </div>
  );
}