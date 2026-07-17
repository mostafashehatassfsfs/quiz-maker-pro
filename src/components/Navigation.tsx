import React, { useState, useRef, useEffect } from "react";
import {
  Moon,
  Sun,
  Trash2,
  LogOut,
  Users,
  History,
  Sparkles,
  Inbox,
  ShieldCheck,
  Globe,
  Search,
  ChevronDown,
  Brain,
  GraduationCap,
} from "lucide-react";
import QuizMakerLogo from "./shared/QuizMakerLogo";
import { useI18n } from "../context/I18nContext";
import { useTheme } from "../context/ThemeContext";

interface NavigationProps {
  currentMainTab: "create-quiz" | "sources" | "students" | "results" | "subscriptions" | "admin-portal" | "ai-environment" | "student-preview" | "classes";
  onTabChange: (tab: any) => void;
  lastActivityDate?: string;
  onAddCategory: () => void;
  user: any;
  onLogin: (email: any, pass: any) => Promise<void>;
  onLogout: () => Promise<void>;
  onWipeData: () => Promise<void>;
  isAdmin?: boolean;
}

export default function Navigation({
  currentMainTab,
  onTabChange,
  user,
  onLogout,
  onWipeData,
  isAdmin,
}: NavigationProps) {
  const { t, lang, setLang, dir } = useI18n();
  const { darkMode, toggleDarkMode } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const isSelected = (tab: string) => currentMainTab === tab;

  const btnClass = (tab: string) =>
    `flex flex-col items-center justify-center flex-1 py-1 text-[10px] font-bold transition-all duration-200 cursor-pointer ${
      isSelected(tab) ? "text-indigo-600 dark:text-indigo-400 scale-105" : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
    }`;

  const displayName = user?.email?.split("@")[0] || t("nav.profile");
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <>
      {/* Top Nav */}
      <header className="sticky top-0 z-50 glass-nav">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-2 sm:pb-3">
          <div className="rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/60 dark:shadow-slate-900/40 border border-white/30 dark:border-white/5 px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-3">
            {/* Left: Logo + Title */}
            <div className="flex items-center gap-3 shrink-0">
              <QuizMakerLogo size={28} />
              <div className="hidden sm:block">
                <h1 className="text-sm font-extrabold text-slate-800 dark:text-white tracking-tight">{t("dashboard.title")}</h1>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">{t("dashboard.subtitle")}</p>
              </div>
            </div>

            {/* Center: Search (desktop) */}
            <div className="hidden md:flex flex-1 max-w-xs mx-auto relative">
              <Search size={13} className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 transition-colors duration-300 ${searchFocused ? "text-indigo-500" : "text-slate-400"}`} />
              <input
                type="text"
                placeholder={t("nav.search") || "بحث..."}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                className={`w-full h-9 bg-slate-100 dark:bg-slate-800/60 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-transparent focus:border-indigo-300 dark:focus:border-indigo-600 transition-all duration-300 soft-focus ${dir === "rtl" ? "pr-9 pl-3" : "pl-9 pr-3"}`}
              />
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Language */}
              <button
                onClick={() => setLang(lang === "ar" ? "en" : "ar")}
                className="nav-btn w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                title={lang === "ar" ? "English" : "العربية"}
              >
                <Globe size={15} />
              </button>

              {/* Premium Theme Toggle */}
              <button
                onClick={toggleDarkMode}
                className="theme-toggle group"
                title={darkMode ? t("dashboard.theme") + ": Light" : t("dashboard.theme") + ": Dark"}
                aria-label="Toggle theme"
              >
                <span className="theme-toggle-icon" style={{ left: 7, opacity: darkMode ? 0 : 1, transform: `translateY(-50%) scale(${darkMode ? 0.5 : 1})` }}>
                  <Sun size={10} color="#f59e0b" />
                </span>
                <span className="theme-toggle-icon" style={{ right: 7, opacity: darkMode ? 1 : 0, transform: `translateY(-50%) scale(${darkMode ? 1 : 0.5})` }}>
                  <Moon size={10} color="#c4b5fd" />
                </span>
                <span className="theme-toggle-knob">
                  {darkMode ? <Moon size={7} color="#6366f1" /> : <Sun size={7} color="#f59e0b" />}
                </span>
              </button>

              {/* Wipe Data */}
              <button
                onClick={onWipeData}
                className="nav-btn w-9 h-9 rounded-xl flex items-center justify-center text-rose-400 hover:text-rose-600 dark:text-rose-400/70 dark:hover:text-rose-400 cursor-pointer"
                title={t("nav.wipe") || "مسح البيانات"}
              >
                <Trash2 size={14} />
              </button>

              {/* Logout */}
              <button
                onClick={onLogout}
                className="hidden sm:flex nav-btn h-9 px-3 rounded-xl items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <LogOut size={14} />
                <span>{t("nav.logout")}</span>
              </button>

              {/* Profile */}
              <div ref={profileRef} className="relative">
                <button
                  onClick={() => setProfileOpen((p) => !p)}
                  className={`flex items-center gap-2 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors duration-200 cursor-pointer ${dir === "rtl" ? "pl-1 pr-2.5" : "pr-1 pl-2.5"}`}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-[11px] font-extrabold shadow-sm shadow-indigo-200 dark:shadow-indigo-900/30">
                    {avatarLetter}
                  </div>
                  <span className="hidden sm:block text-xs font-bold text-slate-700 dark:text-slate-200 max-w-20 truncate">{displayName}</span>
                  <ChevronDown
                    size={12}
                    className={`text-slate-400 transition-transform duration-200 ${profileOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {profileOpen && (
                  <div className={`absolute top-full mt-2 w-56 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-700/50 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 p-2 animate-slide-down z-50 ${dir === "rtl" ? "left-0 sm:left-auto sm:right-0" : "right-0 sm:right-auto sm:left-0"}`}>
                    <div className="px-3 py-2 flex items-center gap-3 border-b border-slate-100 dark:border-slate-700/50 mb-1">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-sm font-extrabold">
                        {avatarLetter}
                      </div>
                      <div className={`${dir === "rtl" ? "text-right" : "text-left"}`}>
                        <p className="text-xs font-extrabold text-slate-800 dark:text-white">{displayName}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500">{user?.email || ""}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => { setProfileOpen(false); onWipeData(); }}
                      className={`w-full ${dir === "rtl" ? "text-right" : "text-left"} px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <Trash2 size={13} />
                      <span>{t("nav.wipeData") || "مسح جميع البيانات"}</span>
                    </button>
                    <button
                      onClick={() => { setProfileOpen(false); onLogout(); }}
                      className={`w-full ${dir === "rtl" ? "text-right" : "text-left"} px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors flex items-center gap-2 cursor-pointer`}
                    >
                      <LogOut size={13} />
                      <span>{t("nav.logout")}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Bottom Mobile Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 glass-nav sm:hidden">
        <div className="max-w-7xl mx-auto px-3 pb-3 pt-1">
          <div className="rounded-2xl border border-white/30 dark:border-white/5 shadow-lg shadow-slate-200/60 dark:shadow-slate-900/40 h-16 flex items-center justify-around px-1">
          <button onClick={() => onTabChange("classes")} className={btnClass("classes")}>
            <GraduationCap size={18} />
            <span>الصفوف</span>
          </button>
          <button onClick={() => onTabChange("create-quiz")} className={btnClass("create-quiz")}>
            <Sparkles size={18} />
            <span>{t("nav.create")}</span>
          </button>
          <button onClick={() => onTabChange("sources")} className={btnClass("sources")}>
            <Inbox size={18} />
            <span>المصادر</span>
          </button>
          <button onClick={() => onTabChange("students")} className={btnClass("students")}>
            <Users size={18} />
            <span>{t("nav.students")}</span>
          </button>
          <button onClick={() => onTabChange("results")} className={btnClass("results")}>
            <History size={18} />
            <span>النتائج</span>
          </button>
          <button onClick={() => onTabChange("ai-environment")} className={btnClass("ai-environment")}>
            <Brain size={18} className="text-purple-500" />
            <span className="text-[9px]">AI</span>
          </button>
          {isAdmin && (
            <button onClick={() => onTabChange("admin-portal")} className={btnClass("admin-portal")}>
              <ShieldCheck size={18} className="text-rose-500" />
              <span className="text-rose-500">{t("nav.admin")}</span>
            </button>
          )}
          </div>
        </div>
      </nav>
    </>
  );
}