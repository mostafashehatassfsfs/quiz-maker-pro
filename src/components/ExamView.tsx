import React, { useState, useEffect, useRef } from "react";
import { Clock, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle } from "lucide-react";
import { Quiz, Category, Subcategory } from "../types";

interface ExamViewProps {
  quiz: Quiz;
  category: Category;
  subcategory: Subcategory | null;
  onSubmitExam: (answers: (number | null)[], timeSpentSeconds: number, autoSubmitted: boolean) => Promise<void>;
  onCancelExam: () => void;
}

export default function ExamView({
  quiz,
  category,
  subcategory,
  onSubmitExam,
  onCancelExam,
}: ExamViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(quiz.questions.length).fill(null));
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));
  const [timeRemaining, setTimeRemaining] = useState(quiz.duration_minutes * 60);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [skippedWarning, setSkippedWarning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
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
  }, []);

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    setSkippedWarning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    const timeSpentSeconds = Math.min(
      quiz.duration_minutes * 60,
      Math.floor((Date.now() - startTimeRef.current) / 1000)
    );
    try {
      await onSubmitExam(answers, timeSpentSeconds, auto);
    } catch (e) {
      console.error(e);
      setSubmitting(false);
    }
  };

  const goTo = (idx: number) => {
    setCurrentIndex(idx);
    setVisited((prev) => new Set(prev).add(idx));
  };

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const currentQuestion = quiz.questions[currentIndex];
  const answeredCount = answers.filter((a) => a !== null).length;
  const skippedCount = quiz.questions.length - answeredCount;

  const getSquareColor = (idx: number) => {
    if (idx === currentIndex) return "ring-2 ring-indigo-500 bg-indigo-600 text-white shadow-sm";
    if (answers[idx] !== null) return "bg-emerald-500 text-white";
    if (visited.has(idx)) return "bg-rose-400 text-white";
    return "bg-slate-100 text-slate-500 border border-slate-200";
  };

  const handleConfirmClick = () => {
    const skipped = quiz.questions.filter((_, i) => answers[i] === null).length;
    if (skipped > 0) {
      setSkippedWarning(true);
    } else {
      setConfirmOpen(true);
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Timer bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between sticky top-[84px] sm:top-[104px] z-20 shadow-sm">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm text-slate-700">
          <Clock size={16} className="text-slate-400" />
          <span>{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</span>
        </div>
        <div className="text-right">
          <h2 className="text-sm font-bold text-slate-800 line-clamp-1">{quiz.title}</h2>
          <p className="text-[10px] text-slate-400 font-bold">{category.name}</p>
        </div>
        <button
          onClick={handleConfirmClick}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-xs"
        >
          إنهاء وتسليم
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

      {/* Main Question Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex justify-between items-center text-xs font-bold">
          <span className="text-indigo-600">السؤال {currentIndex + 1} من {quiz.questions.length}</span>
          <span className="text-slate-400">تمت الإجابة على {answeredCount} أسئلة</span>
        </div>

        <h3 dir="auto" className="text-base sm:text-lg font-extrabold text-slate-800 leading-relaxed">
          {currentQuestion.question_text}
        </h3>

        {currentQuestion.image_url && (
          <div className="rounded-xl overflow-hidden border border-slate-150 max-h-64 flex items-center justify-center bg-slate-50">
            <img src={currentQuestion.image_url} alt="" className="max-h-64 object-contain" referrerPolicy="no-referrer" />
          </div>
        )}

        <div className="space-y-3 pt-2">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = answers[currentIndex] === idx;
            return (
              <div
                key={idx}
                onClick={() => {
                  const copy = [...answers];
                  copy[currentIndex] = idx;
                  setAnswers(copy);
                }}
                className={`border rounded-xl p-4 cursor-pointer text-sm font-semibold transition-colors flex items-center gap-3 ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/40 text-indigo-900"
                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
                dir="auto"
              >
                <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs text-slate-500 font-bold shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{option}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-5 border-t border-slate-100">
          <button
            disabled={currentIndex === 0}
            onClick={() => goTo(currentIndex - 1)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight size={15} />
            <span>السابق</span>
          </button>

          <button
            disabled={currentIndex === quiz.questions.length - 1}
            onClick={() => goTo(currentIndex + 1)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft size={15} />
          </button>
        </div>
      </div>

      {/* Skipped questions warning */}
      {skippedWarning && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 text-center animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <AlertTriangle className="mx-auto text-amber-500" size={36} />
            <h3 className="font-bold text-slate-800">لديك {skippedCount} أسئلة لم تُجب عليها</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              هل ترغب في الرجوع وحلّها أم تريد تسليم الاختبار كما هو؟
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setSkippedWarning(false)}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                الرجوع وحلّها
              </button>
              <button
                onClick={() => { setSkippedWarning(false); setConfirmOpen(true); }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                تسليم كما هو
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Final confirmation */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 text-center animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <CheckCircle2 className="mx-auto text-indigo-600" size={32} />
            <h3 className="font-bold text-slate-800">إنهاء وتسليم الاختبار؟</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              لقد أجبت على {answeredCount} من {quiz.questions.length} أسئلة. هل أنت متأكد من رغبتك في تسليم الحل ورؤية النتيجة الآن؟
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => handleSubmit(false)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "جاري التسليم..." : "نعم، تسليم الاختبار"}
              </button>
              <button
                onClick={() => setConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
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