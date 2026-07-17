import React, { useState } from "react";
import { Sparkles, Loader2, ArrowRight, HelpCircle, Check, X, AlertTriangle } from "lucide-react";
import { Category, Subcategory } from "../types";
import { useAuth } from "../context/AuthContext";

interface AiGenerateViewProps {
  categories: Category[];
  subcategories: Subcategory[];
  onSaveGeneratedQuiz: (quizData: {
    title: string;
    category_id: string;
    subcategory_id: string | null;
    duration_minutes: number;
    questions: any[];
  }) => Promise<void>;
  onBackToHome: () => void;
}

export default function AiGenerateView({
  categories,
  subcategories,
  onSaveGeneratedQuiz,
  onBackToHome,
}: AiGenerateViewProps) {
  const { teacherUser } = useAuth();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [questionCount, setQuestionCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preview state
  const [generatedQuiz, setGeneratedQuiz] = useState<{
    title: string;
    questions: {
      question_text: string;
      options: string[];
      correct_index: number;
      explanation?: string;
    }[];
  } | null>(null);

  const [selectedCatId, setSelectedCatId] = useState("");
  const [selectedSubId, setSelectedSubId] = useState("");
  const [duration, setDuration] = useState(15);
  const [saving, setSaving] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setError(null);
    setGeneratedQuiz(null);

    try {
      const token = await teacherUser?.getIdToken();
      const res = await fetch("/api/ai/generate-quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ topic, difficulty, questionCount }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "فشل توليد الاختبار");
      }

      setGeneratedQuiz(data);
      if (categories.length > 0) {
        setSelectedCatId(categories[0].id);
      }
    } catch (err: any) {
      setError(err.message || "فشل توليد الاختبار بواسطة الذكاء الاصطناعي");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!generatedQuiz || !selectedCatId) {
      setError("يرجى اختيار مادة دراسية أولاً");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSaveGeneratedQuiz({
        title: generatedQuiz.title,
        category_id: selectedCatId,
        subcategory_id: selectedSubId ? selectedSubId : null,
        duration_minutes: Number(duration),
        questions: generatedQuiz.questions,
      });
      onBackToHome();
    } catch (err: any) {
      setError(err.message || "فشل حفظ الاختبار");
    } finally {
      setSaving(false);
    }
  };

  const filteredSubs = subcategories.filter((s) => s.category_id === selectedCatId);

  return (
    <div className="space-y-6" id="ai-generate-view" dir="rtl">
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button
          onClick={onBackToHome}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="text-indigo-600" size={20} />
            <span>التوليد الذكي للامتحانات (Gemini 2.5)</span>
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-1">
            أنشئ اختبارات تفصيلية متكاملة بأسئلتها وشرح إجاباتها بضغطة زر واحدة بالذكاء الاصطناعي
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-750 text-xs flex items-center gap-2 font-semibold">
          <AlertTriangle size={16} className="shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {!generatedQuiz ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs max-w-2xl mx-auto">
          <form onSubmit={handleGenerate} className="space-y-5 text-right">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">موضوع أو عنوان الاختبار الدراسي *</label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="أدخل درساً أو فصلاً محدداً، مثل: 'درس إن وأخواتها للصف السادس الابتدائي'، أو 'فصل قوانين الحركة لنيوتن في الفيزياء'"
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">مستوى الصعوبة</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs cursor-pointer focus:outline-hidden"
                >
                  <option value="سهل">سهل وبسيط</option>
                  <option value="متوسط">متوسط / طبيعي</option>
                  <option value="صعب">صعب لتحدي الطلاب</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">عدد الأسئلة المطلوبة</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs cursor-pointer focus:outline-hidden"
                >
                  <option value={3}>3 أسئلة</option>
                  <option value={5}>5 أسئلة (موصى به)</option>
                  <option value={10}>10 أسئلة</option>
                  <option value={15}>15 سؤالاً</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={15} />
                  <span>جاري توليد الأسئلة والشروحات بالذكاء الاصطناعي...</span>
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  <span>توليد الاختبار الآن</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* Preview & Save screen */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs text-right">
            <h3 className="text-sm font-extrabold text-slate-800">
              تم التوليد بنجاح! معاينة اختبار: "{generatedQuiz.title}"
            </h3>

            {/* Set categorization */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-150">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500">المادة الدراسية الرئيسية</label>
                <select
                  value={selectedCatId}
                  onChange={(e) => {
                    setSelectedCatId(e.target.value);
                    setSelectedSubId("");
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs cursor-pointer focus:outline-hidden"
                >
                  <option value="">-- اختر مادة --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500">الصف / المستوى الفرعي (اختياري)</label>
                <select
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs cursor-pointer focus:outline-hidden"
                  disabled={!selectedCatId}
                >
                  <option value="">-- غير محدد --</option>
                  {filteredSubs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500">المدة المسموحة بالدقائق</label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-hidden"
                />
              </div>
            </div>

            {/* Questions preview loop */}
            <div className="space-y-4">
              {generatedQuiz.questions.map((q, idx) => {
                return (
                  <div key={idx} className="p-5 border border-slate-200 rounded-2xl space-y-3">
                    <h4 className="text-xs font-bold text-indigo-600">السؤال {idx + 1}</h4>
                    <p className="font-extrabold text-slate-800 text-sm leading-relaxed">{q.question_text}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5">
                      {q.options.map((opt, oIdx) => {
                        const isCorrect = oIdx === q.correct_index;
                        return (
                          <div
                            key={oIdx}
                            className={`px-3 py-2 border rounded-xl text-xs font-semibold flex items-center justify-between ${
                              isCorrect
                                ? "border-emerald-500 bg-emerald-50/50 text-emerald-950 font-bold"
                                : "border-slate-200 text-slate-600"
                            }`}
                          >
                            <span>{opt}</span>
                            {isCorrect && <Check size={13} className="text-emerald-600" />}
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <p className="text-[11px] text-slate-500 leading-relaxed font-semibold bg-slate-50 p-3 rounded-xl mt-1">
                        💡 {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Action Save/Cancel */}
            <div className="flex gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={handleSave}
                disabled={saving || !selectedCatId}
                className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {saving ? "جاري الحفظ والجدولة..." : "حفظ وجدولة الامتحان لطلابك ✅"}
              </button>
              <button
                onClick={() => setGeneratedQuiz(null)}
                className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                توليد من جديد 🔄
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
