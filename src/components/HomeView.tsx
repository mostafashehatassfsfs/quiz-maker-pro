import React, { useState } from "react";
import { FolderPlus, BookOpen, Layers, X, Plus } from "lucide-react";
import { Category, Subcategory, Quiz } from "../types";

interface HomeViewProps {
  categories: Category[];
  subcategories: Subcategory[];
  quizzes: Quiz[];
  onAddCategory: (name: string, icon?: string, color?: string) => Promise<void>;
  onCategoryClick: (id: string) => void;
  onNavigateToImport: () => void;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
}

const PRESET_ICONS = ["📚", "🧬", "🧪", "🧮", "⚖️", "🌍", "💻", "🎨", "📁", "✏️"];
const PRESET_COLORS = [
  "bg-blue-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-emerald-500",
  "bg-rose-500",
  "bg-amber-500",
  "bg-sky-500",
  "bg-teal-500",
];

export default function HomeView({
  categories,
  subcategories,
  quizzes,
  onAddCategory,
  onCategoryClick,
  onNavigateToImport,
  isModalOpen,
  setIsModalOpen,
}: HomeViewProps) {
  const [newCatName, setNewCatName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("📚");
  const [selectedColor, setSelectedColor] = useState("bg-blue-500");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSaving(true);
    try {
      await onAddCategory(newCatName.trim(), selectedIcon, selectedColor);
      setNewCatName("");
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" id="home-view" dir="rtl">
      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100">المواد والأقسام الدراسية</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-1">تصفح المواد، والصفوف الفرعية، والامتحانات</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-100 dark:shadow-none transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>إضافة مادة / تصنيف جديد</span>
        </button>
      </div>

      {/* Grid of Categories */}
      {categories.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs">
          <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-5 text-2xl">
            📚
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">ابدأ بإنشاء مادة دراسية أولى</h3>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 leading-relaxed font-semibold">
            مثل: "اللغة العربية"، "الفيزياء"، أو "التاريخ". بداخل كل مادة، يمكنك تقسيم الامتحانات لمستويات فرعية.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="mt-6 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
          >
            إضافة أول مادة دراسية
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => {
            const catSubs = subcategories.filter((s) => s.category_id === cat.id);
            const catQuizzes = quizzes.filter((q) => q.category_id === cat.id);

            return (
              <div
                key={cat.id}
                onClick={() => onCategoryClick(cat.id)}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900 hover:shadow-lg dark:hover:shadow-none rounded-2xl p-6 transition-all duration-300 cursor-pointer flex flex-col justify-between h-48 group shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl group-hover:scale-110 transition-transform">{cat.icon || "📁"}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">مادة دراسية</span>
                  </div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                    {cat.name}
                  </h3>
                </div>

                <div className="flex items-center gap-4 text-xs font-bold text-slate-500 dark:text-slate-400 border-t border-slate-50 dark:border-slate-800 pt-3">
                  <span className="flex items-center gap-1">
                    <Layers size={13} />
                    {catSubs.length} أقسام فرعية
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen size={13} />
                    {catQuizzes.length} امتحانات
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">إضافة مادة أو تصنيف جديد</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">اسم المادة / التصنيف *</label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="مثال: الرياضيات، العلوم، الإنجليزي"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-sm focus:outline-hidden focus:border-indigo-500"
                  required
                />
              </div>

              {/* Icon presets */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">أيقونة المادة</label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setSelectedIcon(icon)}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg border transition-all cursor-pointer ${
                        selectedIcon === icon
                          ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color presets */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">لون المادة</label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`w-7 h-7 rounded-full border-2 transition-all cursor-pointer ${color} ${
                        selectedColor === color ? "border-slate-900 dark:border-white scale-110" : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? "جاري الحفظ..." : "إضافة المادة"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
