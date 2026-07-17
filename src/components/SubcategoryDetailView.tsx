import React, { useState } from "react";
import { ArrowRight, Trash2, Edit, Plus, BookOpen, Settings2 } from "lucide-react";
import { Category, Subcategory, Quiz } from "../types";

interface SubcategoryDetailViewProps {
  category: Category;
  subcategory: Subcategory;
  quizzes: Quiz[];
  onEditSubcategory: (id: string, name: string) => Promise<void>;
  onDeleteSubcategory: (id: string) => Promise<void>;
  onQuizClick: (quizId: string) => void;
  onBack: () => void;
  onAddQuizClick: () => void;
}

export default function SubcategoryDetailView({
  category,
  subcategory,
  quizzes,
  onEditSubcategory,
  onDeleteSubcategory,
  onQuizClick,
  onBack,
  onAddQuizClick,
}: SubcategoryDetailViewProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(subcategory.name);

  const subQuizzes = quizzes.filter((q) => q.subcategory_id === subcategory.id);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onEditSubcategory(subcategory.id, editName.trim());
    setIsEditOpen(false);
  };

  const handleDelete = async () => {
    if (window.confirm("هل أنت متأكد من رغبتك في حذف هذا الصف الفرعي بالكامل؟ سيتم حذف جميع الاختبارات المندرجة تحته أيضاً.")) {
      await onDeleteSubcategory(subcategory.id);
      onBack();
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowRight size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400">
                {category.name}
              </span>
              <span className="text-slate-400 dark:text-slate-600">/</span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-100">{subcategory.name}</h2>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-0.5">الصف أو المستوى الفرعي</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsEditOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            <Edit size={14} />
            <span>تعديل الاسم</span>
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 size={14} />
            <span>حذف</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
            <BookOpen size={16} className="text-indigo-500" />
            <span>الاختبارات المتوفرة ({subQuizzesCount(quizzes, subcategory.id)})</span>
          </h3>
          <button
            onClick={onAddQuizClick}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} />
            <span>إضافة اختبار جديد</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {quizzes
            .filter((q) => q.subcategory_id === subcategory.id)
            .map((quiz) => (
              <div
                key={quiz.id}
                onClick={() => onQuizClick(quiz.id)}
                className="py-4 flex items-center justify-between hover:bg-slate-50/50 px-2 rounded-xl transition-colors cursor-pointer"
              >
                <div>
                  <h4 dir="auto" className="text-sm font-bold text-slate-800">
                    {quiz.title}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-bold mt-1">
                    {quiz.questions.length} أسئلة · {quiz.duration_minutes} دقيقة
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-400">عرض ←</span>
              </div>
            ))}
          {quizzes.filter((q) => q.subcategory_id === subcategory.id).length === 0 && (
            <p className="text-xs text-slate-400 py-6 text-center font-semibold">
              لا توجد اختبارات مضافة في هذا التصنيف الفرعي بعد.
            </p>
          )}
        </div>
      </div>

      {isEditOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">تعديل الصف الفرعي</h3>
              <button
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">اسم الصف الفرعي</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm"
                  required
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function subQuizzesCount(quizzes: Quiz[], subId: string) {
  return quizzes.filter((q) => q.subcategory_id === subId).length;
}

const X = ({ size }: { size: number }) => <Settings2 size={size} />;
