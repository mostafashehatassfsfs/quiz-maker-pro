import React, { useState } from "react";
import { ArrowRight, Trash2, Calendar, Search, Trash, Eye, Award } from "lucide-react";
import { QuizAttempt } from "../types";

interface HistoryViewProps {
  attempts: QuizAttempt[];
  onViewAttemptDetails: (attempt: QuizAttempt) => void;
  onDeleteAttempt: (id: string) => Promise<void>;
  onBackToHome: () => void;
}

export default function HistoryView({
  attempts,
  onViewAttemptDetails,
  onDeleteAttempt,
  onBackToHome,
}: HistoryViewProps) {
  const [search, setSearch] = useState("");

  const filtered = attempts.filter((att) => {
    const s = search.toLowerCase();
    const title = (att.quiz_title || "").toLowerCase();
    const student = (att.student_name || "").toLowerCase();
    return title.includes(s) || student.includes(s);
  });

  const formatDateArabic = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return dateStr;
    }
  };

  const scoreColor = (p: number) => {
    if (p >= 85) return "text-emerald-600 bg-emerald-50";
    if (p >= 50) return "text-amber-600 bg-amber-50";
    return "text-rose-600 bg-rose-50";
  };

  return (
    <div className="space-y-6" id="history-view" dir="rtl">
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button
          onClick={onBackToHome}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">سجل المحاولات التاريخي</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-1">
            مراجعة كاملة لنتائج الطلاب ومستواهم والدرجات الحاصلين عليها
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <Search className="text-slate-400" size={18} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="البحث باسم الطالب أو عنوان الاختبار..."
          className="flex-1 bg-transparent border-0 text-slate-800 text-xs font-semibold focus:outline-hidden"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 text-[10px] font-bold">
                <th className="px-6 py-3.5">الطالب</th>
                <th className="px-6 py-3.5">الامتحان</th>
                <th className="px-6 py-3.5">التاريخ</th>
                <th className="px-6 py-3.5 text-center">الدرجة</th>
                <th className="px-6 py-3.5 text-center">النسبة</th>
                <th className="px-6 py-3.5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((att) => {
                return (
                  <tr key={att.id} className="hover:bg-slate-50/50 text-xs text-slate-700 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800">
                      {att.student_name || <span className="text-slate-400 font-semibold italic">غير معروف / زائر</span>}
                    </td>
                    <td className="px-6 py-4 font-extrabold text-indigo-650" dir="auto">
                      {att.quiz_title}
                    </td>
                    <td className="px-6 py-4 text-[10px] text-slate-400 font-semibold">
                      {formatDateArabic(att.date_taken)}
                    </td>
                    <td className="px-6 py-4 text-center font-bold">
                      {att.score} / {att.total_questions}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${scoreColor(att.percentage)}`}>
                        {att.percentage.toFixed(0)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onViewAttemptDetails(att)}
                          className="p-1.5 rounded-lg border border-slate-200 text-indigo-600 hover:bg-indigo-50 cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                          title="عرض تفاصيل الأجوبة"
                        >
                          <Eye size={12} />
                          <span>التفاصيل</span>
                        </button>
                        <button
                          onClick={async () => {
                            if (window.confirm("هل تريد حذف هذه المحاولة نهائياً من السجل التاريخي؟")) {
                              await onDeleteAttempt(att.id);
                            }
                          }}
                          className="p-1.5 rounded-lg border border-rose-100 text-rose-500 hover:bg-rose-50 cursor-pointer"
                          title="مسح من السجل"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-12 text-center text-slate-400 text-xs font-semibold">
              لا توجد أي محاولات مسجلة تطابق بحثك حالياً.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
