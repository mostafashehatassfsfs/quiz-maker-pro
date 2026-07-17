import React, { useEffect, useState } from "react";
import { Download, Upload, ArrowRight, AlertCircle, CheckCircle, Sparkles, Table, FileText, Loader2, CheckSquare, Square } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface Category {
  id: string;
  name: string;
}

interface Subcategory {
  id: string;
  name: string;
  category_id: string;
}

interface ClassItem {
  id: string;
  name: string;
}

interface ImportViewProps {
  onImportQuiz: (quizData: any) => Promise<void>;
  onBackToHome: () => void;
}

type ImportTab = "json" | "ai" | "excel";

export default function ImportView({ onImportQuiz, onBackToHome }: ImportViewProps) {
  const { teacherUser } = useAuth();
  const [activeTab, setActiveTab] = useState<ImportTab>("json");

  // Input States
  const [jsonText, setJsonText] = useState("");
  const [aiText, setAiText] = useState("");
  const [excelText, setExcelText] = useState("");

  // Targets
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState("");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);

  // UI Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewQuiz, setPreviewQuiz] = useState<any | null>(null);

  async function authedFetch(url: string, options: RequestInit = {}) {
    const token = await teacherUser?.getIdToken();
    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
  }

  // Load Categories, Subcategories, and Classes on Mount
  useEffect(() => {
    async function loadMeta() {
      try {
        const [catRes, subRes, classRes] = await Promise.all([
          authedFetch("/api/categories"),
          authedFetch("/api/subcategories"),
          authedFetch("/api/teacher/classes")
        ]);
        const catData = await catRes.json();
        const subData = await subRes.json();
        const classData = await classRes.json();

        setCategories(catData);
        setSubcategories(subData);
        setClasses(classData);

        if (catData.length > 0) {
          setSelectedCategoryId(catData[0].id);
        }
      } catch (err) {
        console.error("Failed to load metadata for import", err);
      }
    }
    if (teacherUser) {
      loadMeta();
    }
  }, [teacherUser]);

  // Handle Category selection change to filter subcategories
  const filteredSubcategories = subcategories.filter(
    (s) => s.category_id === selectedCategoryId
  );

  useEffect(() => {
    if (filteredSubcategories.length > 0) {
      setSelectedSubcategoryId(filteredSubcategories[0].id);
    } else {
      setSelectedSubcategoryId("");
    }
  }, [selectedCategoryId, subcategories]);

  // Toggling class assignments
  const toggleClassSelect = (classId: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  // Convert Excel / Paste Rows Client-side
  const parseExcelPastedText = () => {
    setError(null);
    setPreviewQuiz(null);

    if (!excelText.trim()) {
      setError("الرجاء إدخال بيانات منسقة من إكسيل أولاً");
      return;
    }

    try {
      const rows = excelText.split("\n").map((r) => r.trim()).filter(Boolean);
      const parsedQuestions: any[] = [];

      for (let i = 0; i < rows.length; i++) {
        // Support tab-separated or comma-separated rows
        let cells = rows[i].split("\t");
        if (cells.length < 6) {
          cells = rows[i].split(",");
        }

        if (cells.length >= 6) {
          const questionText = cells[0].trim();
          const options = [cells[1].trim(), cells[2].trim(), cells[3].trim(), cells[4].trim()];
          let correctIndex = parseInt(cells[5].trim());

          if (isNaN(correctIndex) || correctIndex < 0 || correctIndex > 3) {
            // fallback: check letters A, B, C, D or أ, ب, ج, د
            const marker = cells[5].trim().toLowerCase();
            if (marker === "a" || marker === "أ" || marker === "1") correctIndex = 0;
            else if (marker === "b" || marker === "ب" || marker === "2") correctIndex = 1;
            else if (marker === "c" || marker === "ج" || marker === "3") correctIndex = 2;
            else if (marker === "d" || marker === "د" || marker === "4") correctIndex = 3;
            else correctIndex = 0; // fallback
          }

          const explanation = cells[6] ? cells[6].trim() : "إجابة صحيحة";
          const imageUrl = cells[7] ? cells[7].trim() : "";

          parsedQuestions.push({
            question_text: questionText,
            options,
            correct_index: correctIndex,
            explanation,
            image_url: imageUrl
          });
        }
      }

      if (parsedQuestions.length === 0) {
        throw new Error("لم يتم العثور على أسطر صالحة. تأكد أن كل سطر يحتوي على الأقل على السؤال، 4 خيارات، ورقم الإجابة الصحيحة.");
      }

      setPreviewQuiz({
        title: "امتحان مستورد من إكسيل " + new Date().toLocaleDateString("ar-EG"),
        questions: parsedQuestions
      });
      setSuccess("تم تحليل بيانات إكسيل بنجاح! راجع محاذاة الأسئلة بالأسفل ثم اضغط حفظ النهائي.");
    } catch (err: any) {
      setError(err.message || "فشل تحليل بيانات جدول البيانات");
    }
  };

  // Convert Raw text with AI using Gemini API
  const parseRawTextWithAI = async () => {
    setError(null);
    setSuccess(null);
    setPreviewQuiz(null);

    if (!aiText.trim()) {
      setError("الرجاء كتابة أو لصق الأسئلة أولاً");
      return;
    }

    setLoading(true);
    try {
      const res = await authedFetch("/api/ai/parse-raw-questions", {
        method: "POST",
        body: JSON.stringify({ raw_text: aiText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setPreviewQuiz(data);
      setSuccess("تم تحليل الأسئلة والروابط بالذكاء الاصطناعي بنجاح! راجع محاذاة الأسئلة بالأسفل ثم اضغط حفظ النهائي.");
    } catch (err: any) {
      setError(err.message || "فشل تحليل الأسئلة بالذكاء الاصطناعي. يرجى مراجعة الصياغة.");
    } finally {
      setLoading(false);
    }
  };

  // Parse JSON
  const handleParseJSON = () => {
    setError(null);
    setSuccess(null);
    setPreviewQuiz(null);

    try {
      if (!jsonText.trim()) {
        throw new Error("يرجى إدخال كود JSON صالح أولاً");
      }

      const parsed = JSON.parse(jsonText);

      // Validate schema minimally
      if (!parsed.title || !Array.isArray(parsed.questions)) {
        throw new Error("بنية غير صالحة: يجب أن يحتوي كائن الـ JSON على 'title' ومصفوفة 'questions'");
      }

      for (let i = 0; i < parsed.questions.length; i++) {
        const q = parsed.questions[i];
        if (!q.question_text || !Array.isArray(q.options) || typeof q.correct_index !== "number") {
          throw new Error(`خطأ في السؤال ${i + 1}: يجب توفير question_text ومصفوفة options و correct_index`);
        }
      }

      setPreviewQuiz(parsed);
      setSuccess("تم قراءة كود الـ JSON بنجاح! راجع محاذاة الأسئلة بالأسفل ثم اضغط حفظ النهائي.");
    } catch (err: any) {
      setError(err.message || "خطأ في قراءة وتحليل ملف الـ JSON");
    }
  };

  // Handle Save Quiz Final Action
  const handleSaveImportedQuiz = async () => {
    if (!previewQuiz) {
      setError("لا يوجد امتحان جاهز للحفظ. قم بتحليل البيانات أولاً.");
      return;
    }
    if (!selectedCategoryId) {
      setError("يرجى اختيار القسم الرئيسي أو المادة الدراسية أولاً");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const finalData = {
        title: previewQuiz.title,
        category_id: selectedCategoryId,
        subcategory_id: selectedSubcategoryId || null,
        questions: previewQuiz.questions,
        assigned_class_ids: selectedClassIds,
        duration_minutes: 15
      };

      await onImportQuiz(finalData);
      setSuccess("تم استيراد وحفظ الامتحان بنجاح! تم نشره للمجموعات المحددة.");
      setPreviewQuiz(null);
      setJsonText("");
      setAiText("");
      setExcelText("");
      setSelectedClassIds([]);
    } catch (err: any) {
      setError(err.message || "فشل حفظ الامتحان في السيرفر");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setJsonText(text);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6" id="import-view" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button
          onClick={onBackToHome}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowRight size={16} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">استيراد الامتحان وحفظه في قسم مخصص</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mt-1">
            اختر طريقة الاستيراد، حدد المادة والصف الفرعي المسند له، والصفوف التي تريد نشر الامتحان لها فوراً
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs flex items-center gap-2 font-semibold">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 text-xs flex items-center gap-2 font-semibold">
          <CheckCircle size={16} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Target Setup Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-slate-700">1. تصنيف ومكان الامتحان المستورد</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500">القسم الرئيسي (المادة)</label>
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500"
              >
                <option value="">-- اختر المادة --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-slate-500">القسم الفرعي (الصف)</label>
              <select
                value={selectedSubcategoryId}
                onChange={(e) => setSelectedSubcategoryId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500"
              >
                <option value="">-- عام (بدون صف فرعي) --</option>
                {filteredSubcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-extrabold text-slate-700">2. نشر تلقائي للمجموعات الدراسية (الصفوف والطلاب)</h3>
          <div className="flex flex-wrap gap-2">
            {classes.map((c) => {
              const isSelected = selectedClassIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleClassSelect(c.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {isSelected ? <CheckSquare size={13} /> : <Square size={13} />}
                  <span>{c.name}</span>
                </button>
              );
            })}
            {classes.length === 0 && (
              <p className="text-[11px] text-slate-400 font-semibold">لم تقم بإنشاء مجموعات طلابية بعد. يمكنك إنشاؤها لاحقاً ونشر الامتحان إليها.</p>
            )}
          </div>
        </div>
      </div>

      {/* Main Import Workspaces */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs">
        {/* Tabs */}
        <div className="flex border-b border-slate-100 pb-3 gap-2">
          <button
            onClick={() => {
              setActiveTab("json");
              setError(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-all ${
              activeTab === "json"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <FileText size={14} />
            <span>كود JSON خارجي</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("ai");
              setError(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-all ${
              activeTab === "ai"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Sparkles size={14} />
            <span>تحويل نص وأسئلة بـ AI ✨</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("excel");
              setError(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-all ${
              activeTab === "excel"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Table size={14} />
            <span>لصق بيانات إكسيل (Excel)</span>
          </button>
        </div>

        {/* Tab 1: JSON import */}
        {activeTab === "json" && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-right space-y-1.5">
              <h4 className="text-xs font-extrabold text-slate-700">البنية المتوقعة لكود الـ JSON</h4>
              <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                يمكنك لصق كود JSON للامتحان مباشرة، أو تحميل ملف <code className="bg-slate-200 px-1 py-0.5 rounded-sm">.json</code>.
              </p>
              <pre className="bg-slate-900 text-slate-100 text-[10px] p-3 rounded-lg overflow-x-auto text-left" dir="ltr">
{`{
  "title": "عنوان امتحان الحاسب الآلي",
  "questions": [
    {
      "question_text": "ما هي وحدة المعالجة المركزية؟",
      "options": ["CPU", "RAM", "GPU", "SSD"],
      "correct_index": 0,
      "explanation": "CPU هي العقل المدبر للحاسوب المسؤول عن معالجة البيانات."
    }
  ]
}`}
              </pre>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">ملف الـ JSON أو الكود الملصق</label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
              <textarea
                rows={6}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder="الصق كود الـ JSON هنا..."
                className="w-full mt-2 p-3 rounded-xl border border-slate-200 text-xs font-mono focus:outline-hidden focus:border-indigo-500 text-left"
                dir="ltr"
              />
              <button
                type="button"
                onClick={handleParseJSON}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer flex items-center gap-1 shadow-xs"
              >
                <span>تحليل الكود والتحقق ⚙️</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: AI Parse Raw Text Questions */}
        {activeTab === "ai" && (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-right space-y-1">
              <h4 className="text-xs font-extrabold text-amber-800 flex items-center gap-1">
                <Sparkles size={14} />
                <span>محول الأسئلة الذكي بالذكاء الاصطناعي (AI)</span>
              </h4>
              <p className="text-amber-700 text-[11px] leading-relaxed font-semibold">
                انسخ أي قائمة أسئلة عشوائية من ملف وورد أو جروب واتساب أو تليجرام، والصقها هنا.
                الذكاء الاصطناعي سيقوم تلقائياً بتحديد الأسئلة، الخيارات المكتوبة، تحديد الإجابة الصحيحة وصياغة شرح، واستخراج أي روابط صور تحتها لتحويلها لكويز حقيقي في ثوانٍ!
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">الصق الأسئلة العشوائية (مع روابط الصور إن وجدت)</label>
              <textarea
                rows={8}
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                placeholder={`مثال للصق الأسئلة:
س1: ما هو المكون الأساسي للنظام الشمسي؟
أ- كوكب المشتري
ب- الشمس
ج- الأرض
الإجابة الصحيحة هي الشمس
رابط صورة توضيحية: https://example.com/sun.jpg`}
                className="w-full p-4 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={loading}
                onClick={parseRawTextWithAI}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />}
                <span>تحويل بالذكاء الاصطناعي ✨</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Excel Paste */}
        {activeTab === "excel" && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-right space-y-1.5">
              <h4 className="text-xs font-extrabold text-slate-700 flex items-center gap-1">
                <Table size={14} />
                <span>طريقة الترتيب المقترحة لأعمدة إكسيل (Excel / Sheets)</span>
              </h4>
              <p className="text-slate-500 text-[11px] leading-relaxed font-semibold">
                حدد الأعمدة في إكسيل بهذا الترتيب وقم بنسخها (Ctrl+C) ولصقها في المربع بالأسفل:
              </p>
              <div className="text-[10px] font-mono bg-slate-900 text-slate-200 p-2.5 rounded-lg overflow-x-auto text-center font-bold">
                السؤال | الخيار 1 | الخيار 2 | الخيار 3 | الخيار 4 | رقم الإجابة الصحيحة (0 إلى 3) | الشرح (اختياري) | رابط صورة السؤال (اختياري)
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">الصق الخلايا المنسوخة من إكسيل هنا</label>
              <textarea
                rows={6}
                value={excelText}
                onChange={(e) => setExcelText(e.target.value)}
                placeholder="ألصق هنا... (سيظهر كل سؤال في سطر منفصل)"
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500 font-mono text-left"
                dir="ltr"
              />
              <button
                type="button"
                onClick={parseExcelPastedText}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1 shadow-xs"
              >
                <Table size={14} />
                <span>تحليل وتحويل جدول البيانات ⚙️</span>
              </button>
            </div>
          </div>
        )}

        {/* Preview and Confirm Section */}
        {previewQuiz && (
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">معاينة وتأكيد الامتحان الجاهز</h3>
                <p className="text-slate-500 text-[11px] font-semibold mt-0.5">راجع الأسئلة ومطابقة الفهرس الصحيح قبل النشر النهائي</p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleSaveImportedQuiz}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer flex items-center gap-1.5 shadow-md hover:shadow-lg transition-all"
              >
                {loading ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
                <span>حفظ الامتحان ونشره الآن 🚀</span>
              </button>
            </div>

            {/* Quiz Title Preview Editable */}
            <div className="space-y-1 max-w-md">
              <label className="text-[10px] font-extrabold text-slate-500">اسم الامتحان المستورد</label>
              <input
                value={previewQuiz.title}
                onChange={(e) => setPreviewQuiz({ ...previewQuiz, title: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500"
              />
            </div>

            {/* Questions preview mapping */}
            <div className="space-y-3 pt-2">
              {previewQuiz.questions.map((q: any, qIdx: number) => (
                <div key={qIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-right">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="bg-indigo-100 text-indigo-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">السؤال {qIdx + 1}</span>
                      <p className="text-xs font-bold text-slate-800 mt-1.5">{q.question_text}</p>
                    </div>
                    {q.image_url && (
                      <img
                        src={q.image_url}
                        alt="Question visual"
                        className="w-20 h-14 object-cover rounded-lg border border-slate-200 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt: string, oIdx: number) => (
                      <div
                        key={oIdx}
                        className={`p-2 rounded-lg border text-xs font-bold ${
                          q.correct_index === oIdx
                            ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                            : "border-slate-150 bg-white text-slate-600"
                        }`}
                      >
                        {opt} {q.correct_index === oIdx && " (الإجابة الصحيحة)"}
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                    <p className="text-[10px] text-slate-500 font-bold border-t border-slate-150 pt-2">الشرح المساعد: {q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
