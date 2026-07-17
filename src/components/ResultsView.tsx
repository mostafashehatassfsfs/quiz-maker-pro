import React from "react";
import { ArrowRight, Check, X, Award, AlertCircle, Clock, BookOpen } from "lucide-react";
import { QuizAttempt } from "../types";

interface ResultsViewProps {
  attempt: QuizAttempt;
  quizExists: boolean;
  onBackToQuiz: () => void;
  onBackToHome: () => void;
}

export default function ResultsView({
  attempt,
  quizExists,
  onBackToQuiz,
  onBackToHome,
}: ResultsViewProps) {
  const percentage = attempt.percentage;

  const colorClass =
    percentage >= 85
      ? "text-emerald-600 bg-emerald-50 border-emerald-100"
      : percentage >= 50
      ? "text-amber-600 bg-amber-50 border-amber-100"
      : "text-rose-600 bg-rose-50 border-rose-100";

  const bannerText =
    percentage >= 85
      ? "ممتاز! أداء استثنائي جداً"
      : percentage >= 50
      ? "عمل جيد! تحتاج لبعض المراجعة الإضافية"
      : "للأسف لم تتجاوز الاختبار، ركز للمرة القادمة";

  const bannerEmoji = percentage >= 85 ? "🏆" : percentage >= 50 ? "⭐️" : "📚";

  const timeMinutes = Math.floor(attempt.time_taken_seconds / 60);
  const timeSeconds = attempt.time_taken_seconds % 60;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header Back triggers */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBackToHome}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-bold transition-colors cursor-pointer"
        >
          <ArrowRight size={15} />
          <span>الرئيسية</span>
        </button>
        {quizExists && (
          <button
            onClick={onBackToQuiz}
            className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
          >
            العودة لصفحة تفاصيل الاختبار
          </button>
        )}
      </div>

      {/* Scorecard Hero Banner */}
      <div className={`border rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs ${colorClass}`}>
        <div className="text-center sm:text-right space-y-2">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="text-2xl">{bannerEmoji}</span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">{bannerText}</h2>
          </div>
          <p className="text-xs text-slate-600 font-semibold leading-relaxed">
            تم تسجيل هذه المحاولة بتاريخ {new Date(attempt.date_taken).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <span className="text-3xl sm:text-4xl font-black text-slate-800">{percentage.toFixed(0)}%</span>
          <span className="text-[10px] text-slate-500 font-extrabold uppercase mt-1">النتيجة الإجمالية</span>
        </div>
      </div>

      {/* Detailed Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg">
            📝
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold">الدرجة</p>
            <p className="text-sm font-extrabold text-slate-800">{attempt.score} من {attempt.total_questions}</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center text-lg">
            ⏱️
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold">الوقت المستغرق</p>
            <p className="text-sm font-extrabold text-slate-800">
              {timeMinutes}د و {timeSeconds}ث
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center text-lg">
            🏷️
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold">حالة التسليم</p>
            <p className="text-sm font-extrabold text-slate-800">
              {attempt.auto_submitted ? "تلقائي (انتهاء الوقت)" : "يدوي من الطالب"}
            </p>
          </div>
        </div>
      </div>

      {/* Questions review List */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <BookOpen size={14} />
          <span>مراجعة الأسئلة وتفاصيل الحل</span>
        </h3>

        <div className="space-y-4">
          {attempt.answers.map((ans, idx) => {
            return (
              <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600">السؤال {idx + 1}</span>
                  {ans.is_correct ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                      <Check size={12} /> إجابة صحيحة
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[10px] font-bold flex items-center gap-1">
                      <X size={12} /> إجابة خاطئة
                    </span>
                  )}
                </div>

                <h4 dir="auto" className="font-extrabold text-slate-800 text-sm sm:text-base leading-relaxed">
                  {ans.question_text}
                </h4>

                {ans.image_url && (
                  <div className="rounded-xl overflow-hidden border border-slate-150 max-h-48 flex items-center justify-center bg-slate-50">
                    <img src={ans.image_url} alt="" className="max-h-48 object-contain" referrerPolicy="no-referrer" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {ans.options.map((option, oIdx) => {
                    const isCorrect = oIdx === ans.correct_index;
                    const isSelected = oIdx === ans.selected_index;

                    let optionStyle = "border-slate-200 text-slate-700";
                    if (isCorrect) {
                      optionStyle = "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold";
                    } else if (isSelected) {
                      optionStyle = "border-rose-400 bg-rose-50/70 text-rose-950";
                    }

                    return (
                      <div
                        key={oIdx}
                        className={`border rounded-xl p-3 text-xs font-semibold flex items-center justify-between ${optionStyle}`}
                        dir="auto"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-bold">
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span>{option}</span>
                        </div>

                        {isCorrect && <Check size={14} className="text-emerald-600 shrink-0" />}
                        {!isCorrect && isSelected && <X size={14} className="text-rose-600 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {ans.explanation && (
                  <div className="bg-indigo-50/40 border border-indigo-100/70 rounded-2xl p-4 text-xs text-indigo-950 leading-relaxed font-semibold">
                    <div className="font-extrabold text-indigo-900 mb-1">💡 شرح الإجابة:</div>
                    <p dir="auto">{ans.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
