import React, { useEffect, useRef, useState } from "react";
import { Clock, ChevronLeft, ChevronRight, Loader2, AlertCircle, CheckCircle2, Check, X, AlertTriangle } from "lucide-react";

interface ExamQuestion {
  question_text: string;
  options: string[];
  image_url?: string;
}
interface ExamData {
  id: string;
  title: string;
  duration_minutes: number;
  questions: ExamQuestion[];
}

export default function PublicQuizTakePage({ token }: { token: string }) {
  const [stage, setStage] = useState<"name" | "exam" | "result">("name");
  const [name, setName] = useState("");
  const [quiz, setQuiz] = useState<ExamData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [visited, setVisited] = useState<Set<number>>(new Set());
  const [startTime, setStartTime] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [skippedWarning, setSkippedWarning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleStart = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/quizzes/${token}/start`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setQuiz(data);
      setAnswers(Array(data.questions.length).fill(null));
      setVisited(new Set([0]));
      setTimeRemaining(data.duration_minutes * 60);
      setStartTime(Date.now());
      setStage("exam");
    } catch (err: any) {
      setError(err.message || "تعذر تحميل الامتحان");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (stage !== "exam" || !quiz) return;
    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, quiz]);

  const handleSubmit = async (auto: boolean) => {
    if (!quiz || submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    setSkippedWarning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const timeSpent = Math.min(quiz.duration_minutes * 60, Math.floor((Date.now() - startTime) / 1000));
      const res = await fetch(`/api/public/quizzes/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "زائر (رابط خارجي)", answers, time_taken_seconds: timeSpent, auto_submitted: auto }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      setStage("result");
    } catch (err: any) {
      setError(err.message || "فشل تسليم الامتحان");
      setSubmitting(false);
    }
  };

  const goTo = (idx: number) => {
    setCurrentIndex(idx);
    setVisited((prev) => new Set(prev).add(idx));
  };

  const handleConfirmClick = () => {
    if (!quiz) return;
    const skipped = quiz.questions.filter((_, i) => answers[i] === null).length;
    if (skipped > 0) {
      setSkippedWarning(true);
    } else {
      setConfirmOpen(true);
    }
  };

  const getSquareColor = (idx: number) => {
    if (idx === currentIndex) return "ring-2 ring-indigo-500 bg-indigo-600 text-white shadow-sm";
    if (answers[idx] !== null) return "bg-emerald-500 text-white";
    if (visited.has(idx)) return "bg-rose-400 text-white";
    return "bg-slate-100 text-slate-500 border border-slate-200";
  };

  if (stage === "name") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4" dir="rtl">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-2xl shadow-md">
            🎓
          </div>
          <h1 className="text-xl font-extrabold text-slate-800">امتحان مشارك عبر لينك خارجي</h1>
          <p className="text-xs text-slate-500 font-semibold">بمجرد إدخال اسمك والبدء، سيبدأ التوقيت فوراً</p>
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2 text-right">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اكتب اسمك (اختياري)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-center"
          />
          <button
            onClick={handleStart}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading && <Loader2 className="animate-spin" size={16} />}
            <span>ابدأ الامتحان الآن</span>
          </button>
        </div>
      </div>
    );
  }

  if (stage === "result" && result) {
    const colorClass =
      result.percentage >= 85
        ? "text-emerald-600 bg-emerald-50 border-emerald-100"
        : result.percentage >= 50
        ? "text-amber-600 bg-amber-50 border-amber-100"
        : "text-rose-600 bg-rose-50 border-rose-100";
    return (
      <div className="min-h-screen bg-slate-50 py-8 px-4" dir="rtl">
        <div className="max-w-3xl mx-auto space-y-5 animate-in fade-in duration-300">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-between shadow-xs">
            <div>
              <h2 className="font-extrabold text-slate-800 text-base sm:text-lg" dir="auto">
                {result.quiz_title}
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                حصلت على {result.score} من {result.total_questions} إجابة صحيحة
              </p>
            </div>
            <div className={`px-4 py-2 rounded-xl border font-extrabold text-lg ${colorClass}`}>
              {result.percentage.toFixed(0)}%
            </div>
          </div>
          <div className="space-y-3">
            {result.answers.map((ans: any, idx: number) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <p className="text-xs font-bold text-slate-400">السؤال {idx + 1}</p>
                <h4 dir="auto" className="font-bold text-slate-800 text-sm">
                  {ans.question_text}
                </h4>
                <div className="space-y-2">
                  {ans.options.map((opt: string, oIdx: number) => {
                    const isCorrect = oIdx === ans.correct_index;
                    const isSelected = oIdx === ans.selected_index;
                    let style = "border-slate-150";
                    if (isCorrect) style = "border-emerald-500 bg-emerald-50 text-emerald-950";
                    else if (isSelected) style = "border-rose-500 bg-rose-50 text-rose-950";
                    return (
                      <div
                        key={oIdx}
                        dir="auto"
                        className={`border rounded-xl p-3 text-xs font-semibold flex items-center justify-between ${style}`}
                      >
                        <span>{opt}</span>
                        {isCorrect && <Check size={14} className="text-emerald-600" />}
                        {!isCorrect && isSelected && <X size={14} className="text-rose-600" />}
                      </div>
                    );
                  })}
                </div>
                {ans.explanation && (
                  <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-900 font-semibold leading-relaxed">
                    {ans.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!quiz) return null;
  const q = quiz.questions[currentIndex];
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const answeredCount = answers.filter((a) => a !== null).length;
  const skippedCount = quiz.questions.length - answeredCount;

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4" dir="rtl">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Timer bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between sticky top-2 z-20 shadow-md">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm">
            <Clock size={16} className="text-slate-400" />
            <span>{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</span>
          </div>
          <h2 className="text-sm font-bold text-slate-700 truncate max-w-[40%]" dir="auto">
            {quiz.title}
          </h2>
          <button
            onClick={handleConfirmClick}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-md"
          >
            تسليم
          </button>
        </div>

        {/* Question number grid */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold text-slate-500">أسئلة الاختبار</span>
            <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> تمت</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-400 inline-block" /> تم التخطي</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" /> لم تُقرأ</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2" style={{ direction: "ltr" }}>
            {quiz.questions.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goTo(idx)}
                className={`w-10 h-10 rounded-xl text-sm font-extrabold transition-all duration-150 cursor-pointer ${getSquareColor(idx)}`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Question panel */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
          <p className="text-xs font-bold text-indigo-600">
            السؤال {currentIndex + 1} من {quiz.questions.length}
          </p>
          <h3 dir="auto" className="text-base font-extrabold text-slate-800 leading-relaxed">
            {q.question_text}
          </h3>
          {q.image_url && (
            <div className="rounded-xl overflow-hidden border border-slate-150 max-h-56 flex items-center justify-center bg-slate-50">
              <img src={q.image_url} alt="" className="max-h-56 object-contain" referrerPolicy="no-referrer" />
            </div>
          )}
          <div className="space-y-2.5">
            {q.options.map((opt, idx) => (
              <div
                key={idx}
                onClick={() => {
                  const next = [...answers];
                  next[currentIndex] = idx;
                  setAnswers(next);
                }}
                className={`border rounded-xl p-3.5 cursor-pointer text-sm font-semibold transition-colors ${
                  answers[currentIndex] === idx
                    ? "border-indigo-600 bg-indigo-50/40 text-indigo-900"
                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
                dir="auto"
              >
                {opt}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              disabled={currentIndex === 0}
              onClick={() => goTo(currentIndex - 1)}
              className="flex items-center gap-1 text-xs font-bold text-slate-600 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight size={16} />
              <span>السابق</span>
            </button>
            <button
              disabled={currentIndex === quiz.questions.length - 1}
              onClick={() => goTo(currentIndex + 1)}
              className="flex items-center gap-1 text-xs font-bold text-slate-600 disabled:opacity-30 cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Skipped questions warning */}
      {skippedWarning && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 text-center">
            <AlertTriangle className="mx-auto text-amber-500" size={36} />
            <h3 className="font-bold text-slate-800">لديك {skippedCount} أسئلة لم تُجب عليها</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              هل ترغب في الرجوع وحلّها أم تريد تسليم الاختبار كما هو؟
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setSkippedWarning(false)}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                الرجوع وحلّها
              </button>
              <button
                onClick={() => { setSkippedWarning(false); setConfirmOpen(true); }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                تسليم كما هو
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final confirmation */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 text-center">
            <CheckCircle2 className="mx-auto text-indigo-600" size={28} />
            <p className="text-sm text-slate-700 font-semibold">
              أجبت على {answeredCount} من {quiz.questions.length}. متأكد من التسليم؟
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "جاري التسليم..." : "نعم، سلّم"}
              </button>
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
