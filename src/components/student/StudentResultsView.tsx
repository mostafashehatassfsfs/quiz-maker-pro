import React from "react";
import { ArrowRight, Check, X } from "lucide-react";

export default function StudentResultsView({ result, onBack }: { result: any; onBack: () => void }) {
  const colorClass =
    result.percentage >= 85
      ? "text-emerald-600 bg-emerald-50 border-emerald-100"
      : result.percentage >= 50
      ? "text-amber-600 bg-amber-50 border-amber-100"
      : "text-rose-600 bg-rose-50 border-rose-100";

  return (
    <div className="max-w-3xl mx-auto space-y-5" dir="rtl">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer hover:text-indigo-600 transition-colors">
        <ArrowRight size={16} />
        <span>الرجوع للداشبورد</span>
      </button>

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
          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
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
  );
}
