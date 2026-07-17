import React, { useState } from "react";
import { ArrowRight, Trash2, Edit, Plus, FolderOpen, BookOpen, Settings2 } from "lucide-react";
import { Category, Subcategory, Quiz } from "../types";

interface CategoryDetailViewProps {
  category: Category;
  subcategories: Subcategory[];
  quizzes: Quiz[];
  onAddSubcategory: (categoryId: string, name: string) => Promise<void>;
  onEditCategory: (id: string, name: string, icon?: string, color?: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onSubcategoryClick: (subId: string) => void;
  onQuizClick: (quizId: string) => void;
  onBack: () => void;
  onAddQuizClick: () => void;
}

export default function CategoryDetailView({
  category,
  subcategories,
  quizzes,
  onAddSubcategory,
  onEditCategory,
  onDeleteCategory,
  onSubcategoryClick,
  onQuizClick,
  onBack,
  onAddQuizClick,
}: CategoryDetailViewProps) {
  const [subName, setSubName] = useState("");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState(category.name);
  const [editIcon, setEditIcon] = useState(category.icon || "📚");
  const [editColor, setEditColor] = useState(category.color || "bg-blue-500");

  const catSubs = subcategories.filter((s) => s.category_id === category.id);
  const catQuizzes = quizzes.filter((q) => q.category_id === category.id && !q.subcategory_id);

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    await onAddSubcategory(category.id, subName.trim());
    setSubName("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onEditCategory(category.id, editName, editIcon, editColor);
    setIsEditOpen(false);
  };

  const handleDelete = async () => {
    if (window.confirm("هل أنت متأكد من رغبتك في حذف هذا القسم بالكامل؟ سيتم حذف جميع الاختبارات والصفوف الفرعية المتعلقة به.")) {
      await onDeleteCategory(category.id);
      onBack();
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Navigation and Actions bar */}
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
              <span className="text-xl">{category.icon || "📁"}</span>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 dark:text-slate-100">{category.name}</h2>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-0.5">قسم المواد والصفوف الفرعية</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsEditOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer"
          >
            <Edit size={14} />
            <span>تعديل المادة</span>
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-100 text-rose-600 hover:bg-rose-50 dark:border-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/20 text-xs font-bold cursor-pointer"
          >
            <Trash2 size={14} />
            <span>حذف المادة</span>
          </button>
        </div>
      </div>

      {/* Grid: Subcategories & Quizzes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Subcategories (left pane) */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <FolderOpen size={14} />
              <span>الأقسام أو الصفوف الفرعية ({catSubs.length})</span>
            </h3>

            <div className="space-y-2">
              {catSubs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => onSubcategoryClick(sub.id)}
                  className="w-full text-right px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 text-xs font-bold transition-all cursor-pointer flex justify-between items-center group"
                >
                  <span className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{sub.name}</span>
                  <span className="text-[10px] text-slate-400 group-hover:translate-x-1 transition-transform">←</span>
                </button>
              ))}
              {catSubs.length === 0 && (
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold py-2">لا يوجد صفوف فرعية في هذه المادة بعد</p>
              )}
            </div>

            <form onSubmit={handleAddSub} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="مثال: الصف الأول، المستوى 1"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs focus:outline-hidden focus:border-indigo-500"
                required
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                إضافة
              </button>
            </form>
          </div>
        </div>

        {/* Quizzes list (right pane) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <BookOpen size={14} />
                <span>الامتحانات العامة في هذا القسم ({catQuizzes.length})</span>
              </h3>
              <button
                onClick={onAddQuizClick}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1"
              >
                <Plus size={13} />
                <span>إنشاء اختبار جديد</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {catQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  onClick={() => onQuizClick(quiz.id)}
                  className="py-3 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-800/20 px-2 rounded-xl transition-all cursor-pointer group"
                >
                  <div className="text-right space-y-1">
                    <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {quiz.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-bold">
                      {quiz.questions.length} أسئلة · {quiz.duration_minutes} دقيقة
                    </p>
                  </div>
                  <span className="text-slate-400 text-xs font-bold group-hover:translate-x-1 transition-transform">تفاصيل ←</span>
                </div>
              ))}
              {catQuizzes.length === 0 && (
                <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs font-semibold">
                  لا يوجد امتحانات مباشرة غير مصنفة لصفوف فرعية. اضغط على زر "إنشاء اختبار جديد" بالذكاء الاصطناعي أو الاستيراد لإضافته!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Category Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">تعديل المادة</h3>
              <button
                onClick={() => setIsEditOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">اسم المادة</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm focus:outline-hidden focus:border-indigo-500"
                  required
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  حفظ التعديلات
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm cursor-pointer"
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

const X = ({ size }: { size: number }) => <Settings2 size={size} />;
