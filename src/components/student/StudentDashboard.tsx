import React, { useEffect, useState } from "react";
import {
  LogOut, User as UserIcon, BookOpen, Trophy, Clock, Play,
  Loader2, Award, BarChart3, FileText, MessageSquare, Bell, X, ChevronLeft
} from "lucide-react";
import { useAuth, getStudentToken } from "../../context/AuthContext";
import StudentExamView from "./StudentExamView";
import StudentResultsView from "./StudentResultsView";
import LeaderboardCard from "../shared/LeaderboardCard";
import SmartForum from "./SmartForum";
import StudentProfileEditor from "./StudentProfileEditor";
import QuizMakerLogo from "../shared/QuizMakerLogo";

interface QuizSummary {
  id: string;
  title: string;
  duration_minutes: number;
  question_count: number;
  category_name: string;
  subcategory_name: string | null;
  already_attempted: boolean;
  best_percentage: number | null;
  class_name: string | null;
  assigned_sections: string[];
}

interface LeaderboardEntry {
  id: string;
  student_name: string;
  photo_url?: string | null;
  achievement_text?: string | null;
  score_label?: string | null;
}

interface AttemptSummary {
  id: string;
  quiz_title: string;
  score: number;
  total_questions: number;
  percentage: number;
  date_taken: string;
}

type StudentTab = "exams" | "results" | "forum" | "profile";
type ViewState =
  | { mode: "dashboard"; tab?: StudentTab }
  | { mode: "exam"; quizId: string }
  | { mode: "results"; result: any }
  | { mode: "my-results" }
  | { mode: "forum" };

export default function StudentDashboard({ previewToken }: { previewToken?: string }) {
  const authContext = useAuth();
  const student = previewToken ? null : authContext.student;
  const logoutStudent = previewToken ? () => {} : authContext.logoutStudent;
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewState>({ mode: "dashboard" });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [previewStudentName, setPreviewStudentName] = useState("");
  const [className, setClassName] = useState("");
  const [classSections, setClassSections] = useState<{ id: string; name: string }[]>([]);
  const [activeSectionFilter, setActiveSectionFilter] = useState<string | null>(null);

  const getToken = () => previewToken || getStudentToken();

  useEffect(() => {
    if (previewToken) {
      fetch("/api/student/me", { headers: { Authorization: `Bearer ${previewToken}` } })
        .then((r) => r.json()).then((d) => { setPreviewStudentName(d.name || ""); setClassName(d.class_name || ""); setClassSections(d.sections || []); }).catch(() => {});
    }
  }, [previewToken]);

  async function loadDashboard() {
    setLoading(true);
    try {
      const token = getToken();
      const [quizzesRes, leaderboardRes, attemptsRes, meRes] = await Promise.all([
        fetch("/api/student/quizzes", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/student/leaderboard", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/student/attempts", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/student/me", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (quizzesRes.ok) setQuizzes(await quizzesRes.json());
      if (leaderboardRes.ok) setLeaderboard(await leaderboardRes.json());
      if (attemptsRes.ok) {
        const attemptsData = await attemptsRes.json();
        setAttempts(attemptsData.map((a: any) => ({
          id: a.id,
          quiz_title: a.quiz_title,
          score: a.score,
          total_questions: a.total_questions,
          percentage: a.percentage,
          date_taken: a.date_taken,
        })));
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setClassName(me.class_name || "");
        setClassSections(me.sections || []);
      }

      const notifsRes = await fetch("/api/student/notifications?unseen=true", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (notifsRes.ok) setNotifications(await notifsRes.json());
    } catch (e) {
      console.error("Error fetching dashboard data", e);
    } finally {
      setLoading(false);
    }
  }

  const markNotificationSeen = async (notifId: string) => {
    try {
      await fetch(`/api/student/notifications/${notifId}/seen`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    } catch {}
  };

  useEffect(() => { loadDashboard(); }, []);

  if (!student && !previewToken) return null;

  if (view.mode === "exam") {
    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4" dir="rtl">
        <StudentExamView
          quizId={view.quizId}
          onFinished={(result) => setView({ mode: "results", result })}
          onCancel={() => setView({ mode: "dashboard" })}
          previewToken={previewToken}
        />
      </div>
    );
  }

  if (view.mode === "results") {
    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4" dir="rtl">
        <StudentResultsView
          result={view.result}
          onBack={() => {
            setView({ mode: "dashboard" });
            loadDashboard();
          }}
        />
      </div>
    );
  }

  if (view.mode === "forum") {
    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4" dir="rtl">
        <div className="max-w-3xl mx-auto">
          <SmartForum studentId={student?.id || "preview"} classId={student?.class_id} previewToken={previewToken} />
        </div>
      </div>
    );
  }

  if (view.mode === "my-results") {
    return (
      <div className="min-h-screen bg-slate-50" dir="rtl">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setView({ mode: "dashboard" })} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ← الرجوع
              </button>
              <h1 className="text-sm font-extrabold text-slate-800">نتائجي</h1>
            </div>
            <button onClick={logoutStudent} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-100 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer">
              <LogOut size={14} />
              <span>خروج</span>
            </button>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-4">
          {attempts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
              <FileText size={32} className="mx-auto text-slate-300 mb-3" />
              <p className="text-xs text-slate-400 font-semibold">لم تقم بحل أي امتحان بعد</p>
            </div>
          ) : (
            attempts.map((att) => {
              const color = att.percentage >= 85 ? "emerald" : att.percentage >= 50 ? "amber" : "rose";
              return (
                <div key={att.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-xs">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800" dir="auto">{att.quiz_title}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-1">
                      {new Date(att.date_taken).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-center">
                      <p className="text-xs text-slate-500 font-semibold">{att.score}/{att.total_questions}</p>
                    </div>
                    <div className={`px-3 py-1.5 rounded-xl text-xs font-extrabold bg-${color}-50 text-${color}-700 border border-${color}-100`}>
                      {att.percentage.toFixed(0)}%
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </main>
      </div>
    );
  }

  const attemptedCount = quizzes.filter((q) => q.already_attempted).length;
  const avgScore = attempts.length > 0
    ? (att => att.reduce((sum, a) => sum + a.percentage, 0) / att.length)(attempts)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <QuizMakerLogo size={36} showText={false} />
            <div>
              <h1 className="text-sm font-extrabold text-slate-800">أهلاً، {student?.name || previewStudentName || "طالب"}</h1>
               <p className="text-[10px] text-slate-400 font-bold">{previewToken ? "معاينة (بورتال الطالب)" : "لوحة تحكم الطالب"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer">
                <Bell size={16} />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute left-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-96 overflow-y-auto">
                  <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">الإشعارات</span>
                    <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                      <X size={14} />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-[10px] text-slate-400">لا توجد إشعارات جديدة</div>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-3 hover:bg-slate-50 cursor-pointer" onClick={() => markNotificationSeen(n.id)}>
                          <div className="flex items-center gap-2">
                            {n.type === "exam-reminder" ? <Clock size={12} className="text-amber-500" /> : <Bell size={12} className="text-indigo-500" />}
                            <span className="text-[11px] font-bold text-slate-800">{n.title}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={logoutStudent}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-100 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
            >
              <LogOut size={14} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center gap-4 shadow-xs">
          <div className="w-14 h-14 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <UserIcon size={26} />
          </div>
          <div>
            <h2 className="font-extrabold text-slate-800">{student?.name || previewStudentName}</h2>
            <p className="text-xs text-slate-500 font-semibold">{student?.email || ""}</p>
            {className && <p className="text-[10px] text-indigo-500 font-bold mt-0.5">{className}</p>}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center shadow-xs">
            <p className="text-2xl font-extrabold text-indigo-600">{quizzes.length}</p>
            <p className="text-[10px] text-slate-500 font-bold">امتحان متاح</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center shadow-xs">
            <p className="text-2xl font-extrabold text-emerald-600">{attemptedCount}</p>
            <p className="text-[10px] text-slate-500 font-bold">تم الحل</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center shadow-xs">
            <p className="text-2xl font-extrabold text-amber-600">{avgScore > 0 ? `${avgScore.toFixed(0)}%` : "-"}</p>
            <p className="text-[10px] text-slate-500 font-bold">متوسط الدرجات</p>
          </div>
        </div>

        {/* Student Tab Navigation */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          {[
            { id: "exams" as StudentTab, label: "الامتحانات", icon: <BookOpen size={14} /> },
            { id: "results" as StudentTab, label: "نتائجي", icon: <BarChart3 size={14} /> },
            { id: "forum" as StudentTab, label: "المنتدى", icon: <MessageSquare size={14} /> },
            { id: "profile" as StudentTab, label: "الملف", icon: <UserIcon size={14} /> },
          ].map((tab) => {
            const active = view.mode === "dashboard" && (view.tab || "exams") === tab.id;
            return (
              <button key={tab.id} onClick={() => setView({ mode: "dashboard", tab: tab.id })}
                className={`px-3 py-1.5 rounded-t-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border-b-2 ${
                  active ? "border-indigo-600 text-indigo-700 bg-indigo-50/50" : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                }`}>
                {tab.icon} {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {(!view.tab || view.tab === "exams") && (
          <div className="space-y-4">
            {/* Section filter pills */}
            {classSections.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <button onClick={() => setActiveSectionFilter(null)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer transition-all ${activeSectionFilter === null ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                  الكل
                </button>
                {classSections.map((sec) => (
                  <button key={sec.id} onClick={() => setActiveSectionFilter(sec.id)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer transition-all ${activeSectionFilter === sec.id ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                    شعبة {sec.name}
                  </button>
                ))}
              </div>
            )}
            {loading ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-indigo-600" size={28} /></div>
            ) : (
              <>
                {quizzes.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
                    <BookOpen size={28} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-xs text-slate-400 font-semibold">لم يتم نشر أي امتحان بعد</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {quizzes
                      .filter((q) => {
                        if (activeSectionFilter === null) return true;
                        return q.assigned_sections.includes(activeSectionFilter) || q.assigned_sections.includes("__class__");
                      })
                      .map((q) => (
                      <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-wrap gap-1">
                            {q.class_name && <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">{q.class_name}</span>}
                            {q.assigned_sections.filter((s) => s !== "__class__").map((s) => {
                              const sec = classSections.find((cs) => cs.id === s);
                              return sec ? <span key={s} className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 text-[9px] font-bold">شعبة {sec.name}</span> : null;
                            })}
                          </div>
                          {q.already_attempted && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                              <Award size={10} />أفضل نتيجة {q.best_percentage?.toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <h4 dir="auto" className="font-bold text-slate-800 text-sm">{q.title}</h4>
                        <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-3">
                          <span className="flex items-center gap-1"><Clock size={12} />{q.duration_minutes} دقيقة</span>
                          <span>{q.question_count} أسئلة</span>
                        </p>
                        <button onClick={() => setView({ mode: "exam", quizId: q.id })}
                          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
                          <Play size={13} className="fill-white" />
                          <span>{q.already_attempted ? "إعادة المحاولة" : "ابدأ الامتحان"}</span>
                        </button>
                      </div>
                    ))}
                    {quizzes.filter((q) => {
                      if (activeSectionFilter === null) return true;
                      return q.assigned_sections.includes(activeSectionFilter) || q.assigned_sections.includes("__class__");
                    }).length === 0 && (
                      <div className="sm:col-span-2 bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
                        <BookOpen size={28} className="mx-auto text-slate-300 mb-2" />
                        <p className="text-xs text-slate-400 font-semibold">لا توجد امتحانات لهذه الشعبة</p>
                      </div>
                    )}
                  </div>
                )}
                {leaderboard.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                      <Trophy size={16} className="text-amber-500" />
                      <span>لوحة الأوائل</span>
                    </h3>
                    {leaderboard.map((entry, index) => (
                      <LeaderboardCard key={entry.id} rank={index + 1} studentName={entry.student_name}
                        photoUrl={entry.photo_url} achievementText={entry.achievement_text} scoreLabel={entry.score_label} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {view.tab === "results" && (
          <div className="space-y-3">
            {attempts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-xs">
                <BarChart3 size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs text-slate-400 font-semibold">لم تقم بحل أي امتحان بعد</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-500">{attempts.length} محاولة</p>
                  <button onClick={() => setView({ mode: "my-results" })}
                    className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer">عرض الكل</button>
                </div>
                <div className="space-y-2">
                  {attempts.slice(0, 10).map((att) => {
                    const color = att.percentage >= 85 ? "emerald" : att.percentage >= 50 ? "amber" : "rose";
                    return (
                      <div key={att.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-xs">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{att.quiz_title}</p>
                          <p className="text-[9px] text-slate-400">{new Date(att.date_taken).toLocaleDateString("ar-EG")}</p>
                        </div>
                        <div className={`px-3 py-1 rounded-xl text-xs font-extrabold bg-${color}-50 text-${color}-700`}>{att.percentage.toFixed(0)}%</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {view.tab === "forum" && (
          <SmartForum studentId={student?.id || "preview"} classId={student?.class_id} previewToken={previewToken} />
        )}

        {view.tab === "profile" && (
          <StudentProfileEditor onBack={() => setView({ mode: "dashboard" })} previewToken={previewToken} />
        )}
      </main>
    </div>
  );
}
