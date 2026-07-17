import React, { useState, useEffect } from "react";
import { Sparkles, Loader2, AlertCircle, CheckCircle, Settings, FileText, Image, ChevronDown, ChevronUp, Plus, Trash2, Copy, ExternalLink, Layers, ImageIcon } from "lucide-react";
import { Category, Subcategory } from "../../types";

interface Source {
  id: string;
  name: string;
  type: string;
  created_at: string;
}

interface ExamConfig {
  title: string;
  difficulty: string;
  question_count: number;
  time_limit_minutes: number;
  question_types: string;
}

interface Question {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  needs_image: boolean;
  image_prompt: string;
  image_url: string;
}

interface ExamResult {
  title: string;
  difficulty: string;
  question_count: number;
  time_limit_minutes: number;
  questions: Question[];
  image_prompts: { question_index: number; question_text: string; prompt: string }[];
}

interface AiSourceExamGeneratorProps {
  categories: Category[];
  subcategories: Subcategory[];
  onGenerateQuiz: (quizData: {
    title: string;
    category_id: string;
    subcategory_id: string | null;
    duration_minutes: number;
    questions: any[];
  }) => Promise<void>;
}

const DIFFICULTIES = ["سهل", "متوسط", "صعب", "سهل جداً", "صعب جداً"];
const QUESTION_COUNTS = [5, 10, 15, 20, 25, 30, 40, 50];
const QUESTION_TYPES = ["اختيار من متعدد", "اختيار من متعدد + صح وخطأ", "متنوع"];

function defaultExamConfig(index: number): ExamConfig {
  return {
    title: `امتحان ${index + 1}`,
    difficulty: "متوسط",
    question_count: 10,
    time_limit_minutes: 30,
    question_types: "اختيار من متعدد",
  };
}

export default function AiSourceExamGenerator({
  categories,
  subcategories,
  onGenerateQuiz,
}: AiSourceExamGeneratorProps) {
  const [sources, setSources] = useState<Source[]>([]);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Multi-exam config
  const [examConfigs, setExamConfigs] = useState<ExamConfig[]>([defaultExamConfig(0)]);
  const [generateImagePrompts, setGenerateImagePrompts] = useState(true);

  // Save target
  const [selectedCatId, setSelectedCatId] = useState(categories[0]?.id || "");
  const [selectedSubId, setSelectedSubId] = useState("");

  // Results
  const [results, setResults] = useState<ExamResult[]>([]);
  const [activeExamIndex, setActiveExamIndex] = useState(0);
  const [showImagePrompts, setShowImagePrompts] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem("quiz_teacher_token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/teacher/sources", { headers: getHeaders() });
        if (res.ok) setSources(await res.json());
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const filteredSubs = subcategories.filter((s) => s.category_id === selectedCatId);

  const toggleSource = (id: string) => {
    setSelectedSourceIds((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]);
  };

  const selectAll = () => setSelectedSourceIds(sources.map((s) => s.id));

  const updateExamConfig = (index: number, patch: Partial<ExamConfig>) => {
    setExamConfigs((prev) => prev.map((c, i) => i === index ? { ...c, ...patch } : c));
  };

  const addExam = () => {
    setExamConfigs((prev) => [...prev, defaultExamConfig(prev.length)]);
  };

  const removeExam = (index: number) => {
    setExamConfigs((prev) => prev.filter((_, i) => i !== index));
    if (activeExamIndex >= index && activeExamIndex > 0) {
      setActiveExamIndex((prev) => prev - 1);
    }
  };

  const handleGenerate = async () => {
    if (selectedSourceIds.length === 0) {
      setError("يجب اختيار مصدر واحد على الأقل");
      return;
    }
    setGenerating(true);
    setError(null);
    setResults([]);
    try {
      const token = localStorage.getItem("quiz_teacher_token");
      const res = await fetch("/api/ai/generate-from-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          source_ids: selectedSourceIds,
          exams: examConfigs,
          generate_image_prompts: generateImagePrompts,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل توليد الاختبارات");
      setResults(data.exams || []);
      setActiveExamIndex(0);
      setSuccess(`تم توليد ${data.exams?.length || 0} اختبار بنجاح!`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || "حدث خطأ");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveExam = async (exam: ExamResult) => {
    if (!selectedCatId) {
      setError("يرجى اختيار مادة دراسية أولاً");
      return;
    }
    try {
      await onGenerateQuiz({
        title: exam.title,
        category_id: selectedCatId,
        subcategory_id: selectedSubId || null,
        duration_minutes: exam.time_limit_minutes,
        questions: exam.questions,
      });
      setSuccess(`تم حفظ "${exam.title}" بنجاح`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "خطأ في الحفظ");
    }
  };

  const handleSaveAllExams = async () => {
    for (const exam of results) {
      await handleSaveExam(exam);
    }
  };

  const handleUpdateQuestionImageUrl = (examIndex: number, qIndex: number, url: string) => {
    setResults((prev) => {
      const copy = [...prev];
      if (copy[examIndex]?.questions[qIndex]) {
        copy[examIndex].questions[qIndex].image_url = url;
      }
      return copy;
    });
  };

  const allImagePrompts = results.flatMap((exam, ei) =>
    (exam.image_prompts || []).map((ip) => ({ ...ip, exam_index: ei, exam_title: exam.title }))
  );

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-violet-600" size={28} /></div>;
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
          <Sparkles size={20} className="text-amber-600" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">توليد امتحانات من المصادر</h2>
          <p className="text-xs text-slate-500 font-semibold">تحكم كامل: عدد الامتحانات، المستوى، عدد الأسئلة، وصف الصور</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle size={14} /><span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle size={14} /><span>{success}</span>
        </div>
      )}

      {/* Source Selection */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700">اختر المصادر ({selectedSourceIds.length} محدد)</h3>
          <button onClick={selectAll} className="text-xs text-violet-600 font-bold cursor-pointer hover:underline">تحديد الكل</button>
        </div>
        {sources.length === 0 ? (
          <p className="text-xs text-slate-400 font-semibold text-center py-6">لا توجد مصادر بعد. أضف مصادر من قسم "مصادر التعلم" أولاً</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sources.map((source) => (
              <div key={source.id} onClick={() => toggleSource(source.id)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedSourceIds.includes(source.id) ? "border-violet-500 bg-violet-50/50" : "border-slate-200 hover:border-slate-300"}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedSourceIds.includes(source.id) ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                    {source.type === "image" ? <Image size={14} /> : <FileText size={14} />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">{source.name}</p>
                    <p className="text-[10px] text-slate-400">{source.type === "image" ? "صورة" : source.type === "pdf" ? "PDF" : "نص"}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exam Configurations */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings size={16} className="text-slate-500" />
            <h3 className="text-sm font-bold text-slate-700">إعدادات الامتحانات ({examConfigs.length})</h3>
          </div>
          <button onClick={addExam} className="px-3 py-1.5 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-700 text-xs font-bold cursor-pointer flex items-center gap-1">
            <Plus size={12} /> إضافة امتحان
          </button>
        </div>

        {/* Global options */}
        <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
            <input type="checkbox" checked={generateImagePrompts} onChange={(e) => setGenerateImagePrompts(e.target.checked)} className="rounded" />
            توليد أوصاف للصور تلقائياً
          </label>
        </div>

        {/* Per-exam configs */}
        <div className="space-y-3">
          {examConfigs.map((cfg, ei) => (
            <div key={ei} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-violet-700">الامتحان {ei + 1}</span>
                {examConfigs.length > 1 && (
                  <button onClick={() => removeExam(ei)} className="text-rose-500 hover:text-rose-700 cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500">عنوان الامتحان</label>
                  <input value={cfg.title} onChange={(e) => updateExamConfig(ei, { title: e.target.value })}
                    placeholder="عنوان الامتحان"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/20 bg-white" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500">المستوى</label>
                  <select value={cfg.difficulty} onChange={(e) => updateExamConfig(ei, { difficulty: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20">
                    {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500">عدد الأسئلة</label>
                  <select value={cfg.question_count} onChange={(e) => updateExamConfig(ei, { question_count: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20">
                    {QUESTION_COUNTS.map((c) => <option key={c} value={c}>{c} سؤال</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500">نوع الأسئلة</label>
                  <select value={cfg.question_types} onChange={(e) => updateExamConfig(ei, { question_types: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20">
                    {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500">المدة (دقيقة)</label>
                  <input type="number" value={cfg.time_limit_minutes} onChange={(e) => updateExamConfig(ei, { time_limit_minutes: Math.max(1, Number(e.target.value)) })}
                    min={1} max={180}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Category + Generate */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500">المادة (لحفظ الامتحان)</label>
            <select value={selectedCatId} onChange={(e) => { setSelectedCatId(e.target.value); setSelectedSubId(""); }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">الوحدة (اختياري)</label>
            <select value={selectedSubId} onChange={(e) => setSelectedSubId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20">
              <option value="">بدون</option>
              {filteredSubs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <button onClick={handleGenerate} disabled={generating || selectedSourceIds.length === 0}
          className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
          {generating ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
          {generating ? `جاري توليد ${examConfigs.length} امتحان...` : `توليد ${examConfigs.length} امتحان بالذكاء الاصطناعي`}
        </button>
      </div>

      {/* Image Prompts Gallery */}
      {allImagePrompts.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-2xl p-6 space-y-4 shadow-xs">
          <button onClick={() => setShowImagePrompts(!showImagePrompts)}
            className="flex items-center justify-between w-full cursor-pointer">
            <div className="flex items-center gap-2">
              <ImageIcon size={16} className="text-amber-600" />
              <h3 className="text-sm font-bold text-slate-700">برومبتات الصور ({allImagePrompts.length})</h3>
            </div>
            {showImagePrompts ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showImagePrompts && (
            <div className="space-y-3">
              {allImagePrompts.map((ip, idx) => (
                <div key={idx} className="p-4 bg-amber-50 rounded-xl border border-amber-100 space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-amber-700">السؤال من "{ip.exam_title}"</p>
                      <p className="text-xs text-slate-700 mt-1">{ip.question_text}</p>
                      <div className="mt-2 p-3 bg-white rounded-lg border border-amber-100">
                        <p className="text-[10px] font-bold text-amber-600 mb-1">برومبت الصورة:</p>
                        <p className="text-xs text-slate-600">{ip.prompt}</p>
                      </div>
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(ip.prompt)}
                      className="p-2 rounded-lg hover:bg-amber-100 text-amber-600 cursor-pointer shrink-0" title="نسخ البرومبت">
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-4">
          {/* Exam tabs */}
          <div className="flex flex-wrap gap-2">
            {results.map((exam, ei) => (
              <button key={ei} onClick={() => setActiveExamIndex(ei)}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${activeExamIndex === ei ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                {exam.title} ({exam.questions.length} س)
              </button>
            ))}
          </div>

          {/* Active exam */}
          {results[activeExamIndex] && (() => {
            const exam = results[activeExamIndex];
            return (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">{exam.title}</h3>
                    <p className="text-[10px] text-slate-500">
                      {exam.difficulty} · {exam.questions.length} أسئلة · {exam.time_limit_minutes} دقيقة
                      {exam.image_prompts?.length > 0 && ` · ${exam.image_prompts.length} برومبت صورة`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleSaveExam(exam)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1">
                      <CheckCircle size={12} /> حفظ هذا
                    </button>
                    {results.length > 1 && (
                      <button onClick={handleSaveAllExams}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1">
                        <Layers size={12} /> حفظ الكل
                      </button>
                    )}
                  </div>
                </div>

                {/* Questions */}
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {exam.questions.map((q, qi) => (
                    <div key={qi} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                      <p className="text-[10px] font-bold text-violet-600">السؤال {qi + 1}</p>
                      <p className="text-xs font-bold text-slate-800" dir="auto">{q.question_text}</p>

                      {q.options?.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((opt, oi) => (
                            <p key={oi} className={`text-[11px] px-2 py-1 rounded-lg ${oi === q.correct_index ? "bg-emerald-100 text-emerald-800 font-bold" : "bg-slate-100 text-slate-600"}`}>
                              {String.fromCharCode(1569 + oi)}. {opt}
                            </p>
                          ))}
                        </div>
                      )}

                      {/* Image Prompt Badge */}
                      {q.needs_image && q.image_prompt && (
                        <div className="p-2 bg-amber-50 rounded-lg border border-amber-100">
                          <p className="text-[9px] font-bold text-amber-700">🖼 برومبت صورة:</p>
                          <p className="text-[10px] text-slate-600 mt-0.5">{q.image_prompt}</p>
                        </div>
                      )}

                      {/* Image URL Input */}
                      <div className="flex gap-2 items-center">
                        <Image size={12} className="text-slate-400 shrink-0" />
                        <input value={q.image_url || ""} onChange={(e) => handleUpdateQuestionImageUrl(activeExamIndex, qi, e.target.value)}
                          placeholder="رابط صورة للسؤال (اختياري)"
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] focus:outline-none focus:ring-2 focus:ring-violet-500/20 bg-white" />
                        {q.image_url && (
                          <a href={q.image_url} target="_blank" rel="noopener noreferrer"
                            className="text-indigo-600 hover:text-indigo-800 cursor-pointer">
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
