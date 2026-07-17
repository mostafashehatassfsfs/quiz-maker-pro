import React, { useMemo, useState } from "react";
import { ArrowRight, Sparkles, FileJson, PencilLine, Scan, Plus, Trash2, Check, AlertTriangle, Image, Loader2 } from "lucide-react";
import { Category, Subcategory } from "../../types";
import { useAuth } from "../../context/AuthContext";
import OcrUploadZone from "../ai/OcrUploadZone";

interface CreateQuizHubProps {
  categories: Category[];
  subcategories: Subcategory[];
  onCreateQuiz: (quizData: {
    title: string;
    category_id: string;
    subcategory_id: string | null;
    duration_minutes: number;
    questions: any[];
  }) => Promise<void>;
  onBackToHome: () => void;
}

type Mode = "ai" | "json" | "manual" | "ocr";

interface ManualQuestionState {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  image_url: string;
  image_prompt: string;
}

const defaultQuestion = (): ManualQuestionState => ({
  question_text: "",
  options: ["", "", "", ""],
  correct_index: 0,
  explanation: "",
  image_url: "",
  image_prompt: "",
});

function GenerateImagePromptButton({ questionText, onPromptGenerated }: { questionText: string; onPromptGenerated: (prompt: string) => void }) {
  const [loading, setLoading] = useState(false);
  const handleGenerate = async () => {
    if (!questionText.trim()) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("quiz_teacher_token");
      const res = await fetch("/api/ai/generate-image-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question_text: questionText }),
      });
      const data = await res.json();
      if (data.prompt) onPromptGenerated(data.prompt);
    } catch {}
    finally { setLoading(false); }
  };
  return (
    <button type="button" onClick={handleGenerate} disabled={loading || !questionText.trim()}
      className="px-3 py-2.5 rounded-xl bg-purple-100 text-purple-700 text-[10px] font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0 hover:bg-purple-200">
      {loading ? <Loader2 size={12} className="animate-spin" /> : <Image size={12} />}
      توليد وصف
    </button>
  );
}

export default function CreateQuizHub({ categories, subcategories, onCreateQuiz, onBackToHome }: CreateQuizHubProps) {
  const { teacherUser } = useAuth();
  const [mode, setMode] = useState<Mode>("ai");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [questionCount, setQuestionCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [generatedQuiz, setGeneratedQuiz] = useState<any | null>(null);

  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [selectedCatId, setSelectedCatId] = useState(categories[0]?.id || "");
  const [selectedSubId, setSelectedSubId] = useState("");
  const [duration, setDuration] = useState(15);
  const [saving, setSaving] = useState(false);
  const [ocrQuizData, setOcrQuizData] = useState<{ title: string; questions: any[] } | null>(null);

  const [manualTitle, setManualTitle] = useState("");
  const [manualDuration, setManualDuration] = useState(15);
  const [manualQuestions, setManualQuestions] = useState<ManualQuestionState[]>([defaultQuestion()]);
  const [manualError, setManualError] = useState<string | null>(null);

  const filteredSubs = useMemo(() => subcategories.filter((s) => s.category_id === selectedCatId), [selectedCatId, subcategories]);

  const updateQuestion = (index: number, patch: Partial<ManualQuestionState>) => {
    setManualQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const addQuestion = () => setManualQuestions((prev) => [...prev, defaultQuestion()]);
  const removeQuestion = (index: number) => setManualQuestions((prev) => prev.filter((_, i) => i !== index));

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setAiLoading(true);
    setAiError(null);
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
      if (!res.ok) throw new Error(data.error || "فشل توليد الاختبار");
      setGeneratedQuiz(data);
      if (!selectedCatId && categories.length) {
        setSelectedCatId(categories[0].id);
      }
    } catch (err: any) {
      setAiError(err.message || "فشل توليد الاختبار");
    } finally {
      setAiLoading(false);
    }
  };

  const handleParseJson = () => {
    setJsonError(null);
    try {
      if (!jsonText.trim()) throw new Error("يرجى إدخال JSON صالح أولاً");
      const parsed = JSON.parse(jsonText);
      if (!parsed.title || !Array.isArray(parsed.questions)) {
        throw new Error("يجب أن يحتوي الكائن على title ومصفوفة questions");
      }
      setGeneratedQuiz(parsed);
      setMode("json");
    } catch (err: any) {
      setJsonError(err.message || "فشل تحليل JSON");
    }
  };

  const handleSave = async (quizObj: any) => {
    if (categories.length > 0 && !selectedCatId) {
      setAiError("يرجى اختيار مادة دراسية أولاً");
      return;
    }
    setSaving(true);
    try {
      await onCreateQuiz({
        title: quizObj.title || "اختبار جديد",
        category_id: selectedCatId || "",
        subcategory_id: selectedSubId || null,
        duration_minutes: Number(quizObj.duration_minutes || duration || 15),
        questions: quizObj.questions || [],
      });
      onBackToHome();
    } catch (err: any) {
      setAiError(err.message || "فشل حفظ الاختبار");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveManual = async () => {
    setManualError(null);
    const cleaned = manualQuestions.filter((q) => q.question_text.trim());
    if (!manualTitle.trim() || cleaned.length === 0) {
      setManualError("أدخل عنوانًا للاختبار وأضف سؤالاً واحداً على الأقل");
      return;
    }
    await handleSave({
      title: manualTitle.trim(),
          questions: cleaned.map((q) => ({
            question_text: q.question_text.trim(),
            options: q.options.map((o) => o.trim()).filter(Boolean),
            correct_index: q.correct_index,
            explanation: q.explanation.trim(),
            image_url: q.image_url?.trim() || "",
            image_prompt: q.image_prompt?.trim() || "",
          })),
      duration_minutes: manualDuration,
    });
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button onClick={onBackToHome} className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer">
          <ArrowRight size={16} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">إنشاء اختبار جديد</h2>
          <p className="text-slate-500 text-xs font-bold mt-1">ادخل من الذكاء الاصطناعي أو الاستيراد أو الإنشاء اليدوي في مكان واحد</p>
        </div>
      </div>

      {(aiError || jsonError || manualError) && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs flex items-center gap-2 font-semibold">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{aiError || jsonError || manualError}</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { key: "ai", label: "توليد بالذكاء", icon: <Sparkles size={15} /> },
          { key: "ocr", label: "مسح ضوئي (صور)", icon: <Scan size={15} /> },
          { key: "json", label: "استيراد JSON/Excel", icon: <FileJson size={15} /> },
          { key: "manual", label: "إنشاء يدوي", icon: <PencilLine size={15} /> },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setMode(item.key as Mode)}
            className={`rounded-2xl border px-4 py-3 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer ${mode === item.key ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600"}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500">المادة الدراسية</label>
              <select value={selectedCatId} onChange={(e) => { setSelectedCatId(e.target.value); setSelectedSubId(""); }} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                <option value="">-- اختر مادة --</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
          {categories.length > 0 && selectedCatId && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500">الصف / المستوى الفرعي</label>
              <select value={selectedSubId} onChange={(e) => setSelectedSubId(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold" disabled={!selectedCatId}>
                <option value="">-- غير محدد --</option>
                {filteredSubs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500">المدة بالدقائق</label>
            <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
        </div>

        {mode === "ai" && (
          <form onSubmit={handleGenerateAI} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">موضوع أو عنوان الاختبار</label>
              <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={3} className="w-full p-3 rounded-xl border border-slate-200 text-xs" placeholder="مثال: قوانين نيوتن أو قواعد اللغة العربية" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">مستوى الصعوبة</label>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs">
                  <option value="سهل">سهل</option>
                  <option value="متوسط">متوسط</option>
                  <option value="صعب">صعب</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">عدد الأسئلة</label>
                <select value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs">
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={aiLoading} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              <Sparkles size={15} />
              <span>{aiLoading ? "جاري التوليد..." : "توليد اختبار بالذكاء"}</span>
            </button>
            {generatedQuiz && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-800">معاينة: {generatedQuiz.title}</h3>
                  <button type="button" onClick={() => handleSave(generatedQuiz)} disabled={saving} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2">
                    <Check size={14} />
                    <span>{saving ? "جاري الحفظ..." : "حفظ الاختبار"}</span>
                  </button>
                </div>
                {generatedQuiz.questions?.map((q: any, idx: number) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-800">{q.question_text}</p>
                      <GenerateImagePromptButton questionText={q.question_text} onPromptGenerated={(p) => {
                        if (!generatedQuiz.questions[idx].image_prompt) {
                          generatedQuiz.questions[idx].image_prompt = p;
                          setGeneratedQuiz({ ...generatedQuiz });
                        }
                      }} />
                    </div>
                    <p className="mt-1">الإجابة الصحيحة: {q.options?.[q.correct_index] || "-"}</p>
                    {q.image_url && <p className="mt-1 text-indigo-500">📷 {q.image_url}</p>}
                    {q.image_prompt && <p className="mt-1 text-purple-500 text-[9px]">🖼 {q.image_prompt}</p>}
                  </div>
                ))}
              </div>
            )}
          </form>
        )}

        {mode === "json" && (
          <div className="space-y-4">
            <textarea value={jsonText} onChange={(e) => setJsonText(e.target.value)} rows={10} className="w-full p-3 rounded-xl border border-slate-200 text-xs" placeholder='{"title":"اختبار","questions":[...]}' />
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleParseJson} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">تحليل البيانات</button>
              {generatedQuiz && (
                <button type="button" onClick={() => handleSave(generatedQuiz)} disabled={saving} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2">
                  <Check size={14} />
                  <span>{saving ? "جاري الحفظ..." : "حفظ الاختبار"}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {mode === "manual" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">عنوان الاختبار</label>
              <input value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" placeholder="اختبار قصير في..." />
            </div>
            <div className="space-y-3">
              {manualQuestions.map((q, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold text-slate-700">السؤال {idx + 1}</h4>
                    {manualQuestions.length > 1 && (
                      <button type="button" onClick={() => removeQuestion(idx)} className="p-2 rounded-lg text-rose-500 hover:bg-rose-50">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <input value={q.question_text} onChange={(e) => updateQuestion(idx, { question_text: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" placeholder="نص السؤال" />
                  {q.options.map((opt, optIdx) => (
                    <input
                      key={optIdx}
                      value={opt}
                      onChange={(e) => {
                        const nextOptions = [...q.options];
                        nextOptions[optIdx] = e.target.value;
                        updateQuestion(idx, { options: nextOptions });
                      }}
                      className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                      placeholder={`الخيار ${optIdx + 1}`}
                    />
                  ))}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select value={q.correct_index} onChange={(e) => updateQuestion(idx, { correct_index: Number(e.target.value) })} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs">
                      {q.options.map((_, optIdx) => <option key={optIdx} value={optIdx}>الخيار {optIdx + 1}</option>)}
                    </select>
                    <input value={q.explanation} onChange={(e) => updateQuestion(idx, { explanation: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" placeholder="شرح الإجابة" />
                  </div>
                  <details className="border border-slate-100 rounded-xl p-3">
                    <summary className="text-[10px] font-bold text-slate-500 cursor-pointer select-none">الصورة والوصف (اختياري)</summary>
                    <div className="mt-3 space-y-2">
                      <input value={q.image_url || ""} onChange={(e) => updateQuestion(idx, { image_url: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" placeholder="رابط الصورة (URL)" />
                      <div className="flex gap-2 items-start">
                        <textarea value={q.image_prompt || ""} onChange={(e) => updateQuestion(idx, { image_prompt: e.target.value })} rows={2} className="flex-1 p-2.5 rounded-xl border border-slate-200 text-xs resize-none" placeholder="وصف الصورة المطلوبة (للتوليد بالذكاء)" />
                        <GenerateImagePromptButton questionText={q.question_text} onPromptGenerated={(p) => updateQuestion(idx, { image_prompt: p })} />
                      </div>
                    </div>
                  </details>
                </div>
              ))}
            </div>
            <button type="button" onClick={addQuestion} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold">
              <Plus size={14} />
              <span>إضافة سؤال جديد</span>
            </button>
            <button type="button" onClick={handleSaveManual} disabled={saving} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              <Check size={15} />
              <span>{saving ? "جاري الحفظ..." : "حفظ الاختبار اليدوي"}</span>
            </button>
          </div>
        )}

        {mode === "ocr" && (
          <div className="space-y-4">
            <OcrUploadZone onOcrComplete={(data) => setOcrQuizData(data)} />
            {ocrQuizData && ocrQuizData.questions?.length > 0 && (
              <button
                type="button"
                onClick={() => handleSave(ocrQuizData)}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Check size={15} />
                <span>{saving ? "جاري الحفظ..." : "حفظ الاختبار"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
