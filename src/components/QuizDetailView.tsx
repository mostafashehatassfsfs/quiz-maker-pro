import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Play,
  Trash2,
  Calendar,
  Award,
  RotateCcw,
  AlertTriangle,
  BookOpen,
  Clock,
  HelpCircle,
  Users2,
  Link2,
  Copy,
  Check,
  Loader2,
  TrendingUp,
} from "lucide-react";
import { Category, Subcategory, Quiz, QuizAttempt } from "../types";
import { useAuth } from "../context/AuthContext";
import { updateQuizAssignedClasses, setQuizPublicSharing } from "../lib/db";

interface QuizDetailViewProps {
  quiz: Quiz;
  category: Category;
  subcategory: Subcategory | null;
  attempts: QuizAttempt[];
  onStartExam: () => void;
  onDeleteQuiz: (id: string) => Promise<void>;
  onBack: () => void;
  onViewAnalytics?: () => void;
}

interface ClassItem {
  id: string;
  name: string;
}

export default function QuizDetailView({
  quiz,
  category,
  subcategory,
  attempts,
  onStartExam,
  onDeleteQuiz,
  onBack,
  onViewAnalytics,
}: QuizDetailViewProps) {
  const { teacherUser } = useAuth();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const quizAttempts = attempts.filter((att) => att.quiz_id === quiz.id);

  // Internal sharing state
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>(quiz.assigned_class_ids || []);
  const [classesLoading, setClassesLoading] = useState(true);
  const [savingShare, setSavingShare] = useState(false);

  // External sharing state
  const [publicEnabled, setPublicEnabled] = useState(quiz.public_share_enabled);
  const [publicToken, setPublicToken] = useState<string | null>(quiz.public_share_token);
  const [savingPublic, setSavingPublic] = useState(false);
  const [copied, setCopied] = useState(false);

  async function authedFetch(url: string) {
    const token = await teacherUser?.getIdToken();
    return fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  }

  useEffect(() => {
    async function loadClasses() {
      setClassesLoading(true);
      try {
        const res = await authedFetch("/api/teacher/classes");
        setClasses(await res.json());
      } catch (e) {
        console.error("Error loading classes for sharing", e);
      } finally {
        setClassesLoading(false);
      }
    }
    if (teacherUser) loadClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherUser]);

  const toggleClass = (classId: string) => {
    setAssignedClassIds((prev) => (prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]));
  };

  const handleSaveSharing = async () => {
    setSavingShare(true);
    try {
      await updateQuizAssignedClasses(quiz.id, assignedClassIds);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingShare(false);
    }
  };

  const handleTogglePublic = async () => {
    setSavingPublic(true);
    try {
      const nextEnabled = !publicEnabled;
      const token = await setQuizPublicSharing(quiz.id, nextEnabled, publicToken);
      setPublicEnabled(nextEnabled);
      setPublicToken(token);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingPublic(false);
    }
  };

  const publicLink = publicToken ? `${window.location.origin}/exam/${publicToken}` : "";
  const quizLinkWithAuth = publicToken ? `${window.location.origin}/q/${publicToken}` : "";

  const [copiedType, setCopiedType] = useState<"public" | "auth" | null>(null);

  const copyLink = (type: "public" | "auth") => {
    const link = type === "auth" ? quizLinkWithAuth : publicLink;
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const attemptCount = quizAttempts.length;

  let bestAttempt: QuizAttempt | null = null;
  let lastAttempt: QuizAttempt | null = null;

  if (attemptCount > 0) {
    const sortedByDate = [...quizAttempts].sort(
      (a, b) => new Date(b.date_taken).getTime() - new Date(a.date_taken).getTime()
    );
    lastAttempt = sortedByDate[0];
    const sortedByScore = [...quizAttempts].sort((a, b) => b.percentage - a.percentage);
    bestAttempt = sortedByScore[0];
  }

  const handleDeleteSubmit = async () => {
    setIsLoading(true);
    try {
      await onDeleteQuiz(quiz.id);
      setIsDeleteModalOpen(false);
      onBack();
    } catch (err) {
      alert("حدث خطأ أثناء حذف الاختبار");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDateArabic = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6" id="quiz-detail-view" dir="rtl">
      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
        <span className="hover:text-slate-800 cursor-pointer" onClick={onBack}>
          الرئيسية
        </span>
        <span>←</span>
        <span className="hover:text-slate-800 cursor-pointer" onClick={onBack}>
          {category.name}
        </span>
        {subcategory && (
          <>
            <span>←</span>
            <span className="hover:text-slate-800 cursor-pointer" onClick={onBack}>
              {subcategory.name}
            </span>
          </>
        )}
        <span>←</span>
        <span className="text-slate-800 truncate max-w-[200px]" dir="auto">
          {quiz.title}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2">
            <h2 dir="auto" className="text-xl sm:text-2xl font-extrabold text-slate-800 leading-tight">
              {quiz.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 font-semibold">
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700">{category.name}</span>
              {subcategory && <span className="px-2.5 py-1 rounded-md bg-slate-50 text-slate-600">{subcategory.name}</span>}
            </div>
          </div>

          <button
            id="quiz-btn-delete"
            onClick={() => setIsDeleteModalOpen(true)}
            className="self-end sm:self-start flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-250 hover:bg-rose-50 text-rose-600 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>مسح الامتحان</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0">
              <HelpCircle size={20} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold">عدد الأسئلة</p>
              <p className="text-sm font-bold text-slate-800">{quiz.questions.length} أسئلة</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold">المدة المتاحة</p>
              <p className="text-sm font-bold text-slate-800">{quiz.duration_minutes} دقيقة</p>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0">
              <RotateCcw size={20} />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-bold">المحاولات المسجّلة</p>
              <p className="text-sm font-bold text-slate-800">{attemptCount} محاولات</p>
            </div>
          </div>
        </div>

        {attemptCount > 0 && lastAttempt && bestAttempt && (
          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Award size={14} className="text-indigo-600" />
              <span>ملخص المحاولات المسجّلة</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-150 flex items-start gap-3 shadow-xs">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 text-base font-bold">
                  🏆
                </div>
                <div className="space-y-0.5 overflow-hidden">
                  <p className="text-[10px] text-slate-400 font-bold">أفضل نتيجة</p>
                  <p className="text-sm font-bold text-slate-800">
                    {bestAttempt.percentage.toFixed(0)}%{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      ({bestAttempt.score} من {bestAttempt.total_questions})
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400 truncate font-semibold">
                    {bestAttempt.student_name ? `${bestAttempt.student_name} — ` : ""}
                    {formatDateArabic(bestAttempt.date_taken)}
                  </p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-150 flex items-start gap-3 shadow-xs">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Calendar size={18} />
                </div>
                <div className="space-y-0.5 overflow-hidden">
                  <p className="text-[10px] text-slate-400 font-bold">آخر محاولة</p>
                  <p className="text-sm font-bold text-slate-800">
                    {lastAttempt.percentage.toFixed(0)}%{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      ({lastAttempt.score} من {lastAttempt.total_questions})
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-400 truncate font-semibold">
                    {lastAttempt.student_name ? `${lastAttempt.student_name} — ` : ""}
                    {formatDateArabic(lastAttempt.date_taken)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            id="quiz-btn-start"
            onClick={onStartExam}
            className="flex-1 flex items-center justify-center gap-2.5 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-lg shadow-indigo-100 transition-all cursor-pointer"
          >
            <Play size={18} className="fill-white" />
            <span>ابدأ تجربة الامتحان بنفسك الآن</span>
          </button>
          {onViewAnalytics && quizAttempts.length > 0 && (
            <button
              onClick={onViewAnalytics}
              className="py-4 px-6 rounded-xl border border-violet-200 hover:bg-violet-50 text-violet-700 font-bold text-sm transition-colors cursor-pointer flex items-center gap-2"
            >
              <TrendingUp size={16} />
              <span>تحليل النتائج</span>
            </button>
          )}
          <button
            id="quiz-btn-cancel"
            onClick={onBack}
            className="py-4 px-6 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
          >
            العودة للتصنيف
          </button>
        </div>
      </div>

      {/* Internal sharing: publish to classes */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
          <Users2 size={16} className="text-indigo-500" />
          <span>مشاركة داخلية — نشر لمجموعات طلابك</span>
        </h3>
        <p className="text-[11px] text-slate-400 font-semibold">
          اختر المجموعات التي سيظهر لها هذا الامتحان تلقائياً في داشبورد الطلاب.
        </p>

        {classesLoading ? (
          <Loader2 className="animate-spin text-indigo-600" size={20} />
        ) : classes.length === 0 ? (
          <p className="text-xs text-slate-400">أنشئ مجموعة أولاً من تبويب "الصفوف والطلاب"</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {classes.map((c) => (
              <button
                key={c.id}
                onClick={() => toggleClass(c.id)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  assignedClassIds.includes(c.id)
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={handleSaveSharing}
          disabled={savingShare || classesLoading}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {savingShare ? "جاري الحفظ..." : "حفظ المشاركة الداخلية"}
        </button>
      </div>

      {/* External sharing: public link */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
            <Link2 size={16} className="text-indigo-500" />
            <span>مشاركة خارجية — رابط الامتحان</span>
          </h3>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={publicEnabled} onChange={handleTogglePublic} disabled={savingPublic} className="sr-only peer" />
            <div className="w-10 h-5 bg-slate-200 rounded-full peer peer-checked:bg-indigo-600 after:content-[''] after:absolute after:top-0.5 after:right-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:-translate-x-full" />
          </label>
        </div>

        {publicEnabled && quizLinkWithAuth && (
          <div className="space-y-3">
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-2">
              <p className="text-xs font-bold text-indigo-700">رابط الامتحان للمعالين (يطلب رقم الطالب وكلمة المرور)</p>
              <p className="text-[10px] text-indigo-600 font-semibold">الطلاب يدخلون بالبريد أو ID وكلمة المرور التي أعطاهم إياها المعلم. يُسمح بمحاولة واحدة فقط.</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-white border border-indigo-200 rounded-lg px-3 py-2 text-xs truncate" dir="ltr">
                  {quizLinkWithAuth}
                </code>
                <button onClick={() => copyLink("auth")} className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-xs">
                  {copiedType === "auth" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          </div>
        )}

        {publicEnabled && publicLink && (
          <div className="space-y-2">
            <p className="text-[10px] text-slate-400 font-semibold">رابط عام (بدون تسجيل دخول — للتجربة فقط)</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs truncate" dir="ltr">
                {publicLink}
              </code>
              <button onClick={() => copyLink("public")} className="p-2 rounded-lg bg-slate-600 hover:bg-slate-700 text-white cursor-pointer shadow-xs">
                {copiedType === "public" ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        )}
      </div>

      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" dir="rtl">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-rose-50 border-b border-rose-150 px-6 py-4 flex items-center gap-2 text-rose-800">
              <AlertTriangle className="text-rose-600 shrink-0" size={20} />
              <h3 className="font-bold text-base">مسح الامتحان بالكامل</h3>
            </div>

            <div className="p-6 space-y-4 text-right">
              <p className="text-slate-600 text-sm leading-relaxed">
                هل أنت متأكد من رغبتك في حذف امتحان <strong className="text-slate-900 font-bold">"{quiz.title}"</strong> بشكل نهائي؟
              </p>

              <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-800 font-semibold space-y-1">
                <p>⚠️ انتبه: هذا الامتحان بأسئلته سيختفي تماماً.</p>
                <p>لكن المحاولات والنتائج التاريخية للطلاب ستظل محفوظة في صفحة "سجل المحاولات".</p>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  onClick={handleDeleteSubmit}
                  disabled={isLoading}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition-colors cursor-pointer disabled:bg-slate-300"
                >
                  {isLoading ? "جاري المسح..." : "امسح الامتحان"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
