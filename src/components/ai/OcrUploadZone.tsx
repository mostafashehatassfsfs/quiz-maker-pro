import React, { useState, useRef } from "react";
import { Upload, Loader2, Check, AlertTriangle, Scan, ExternalLink, Plus, Trash2, Layers } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface OcrUploadZoneProps {
  onOcrComplete: (quizData: { title: string; questions: any[] }) => void;
}

type OcrMode = "extract" | "generate";

export default function OcrUploadZone({ onOcrComplete }: OcrUploadZoneProps) {
  const { teacherUser } = useAuth();
  const [ocrMode, setOcrMode] = useState<OcrMode>("extract");
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<{ title: string; questions: any[] } | null>(null);
  const [questionCount, setQuestionCount] = useState(5);
  // Accumulated questions for generate mode
  const [accumulatedQuestions, setAccumulatedQuestions] = useState<any[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    processFiles(e.dataTransfer.files);
  };

  const handlePicker = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) processFiles(e.target.files);
  };

  const processFiles = (fileList: FileList) => {
    const list = Array.from(fileList).filter((f) => f.type.startsWith("image/") || f.name.match(/\.(jpg|jpeg|png|gif|webp)$/i));
    if (list.length === 0) { setOcrError("يرجى اختيار صور فقط"); return; }
    setOcrError(null);
    setOcrResult(null);
    setFiles((prev) => [...prev, ...list]);
    list.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews((prev) => [...prev, e.target?.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const readFileBase64 = (file: File): Promise<string> => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.readAsDataURL(file);
  });

  const runOcr = async () => {
    if (files.length === 0) return;
    setOcrLoading(true);
    setOcrError(null);
    try {
      const token = await teacherUser?.getIdToken();
      const results: any[] = [];
      let title = "اختبار من الصور";

      for (const file of files) {
        const base64 = await readFileBase64(file);
        const res = await fetch("/api/ai/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            image_url: base64,
            file_type: file.type,
            mode: ocrMode,
            questionCount: ocrMode === "extract" ? questionCount : 1,
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`فشل تحليل الصورة (${res.status}): ${text.substring(0, 100)}`);
        }
        const data = await res.json();
        if (data.title) title = data.title;
        if (data.questions?.length) results.push(...data.questions);
      }

      if (ocrMode === "generate") {
        setAccumulatedQuestions((prev) => [...prev, ...results]);
        setOcrResult({ title, questions: results });
      } else {
        const final = { title, questions: results };
        setOcrResult(final);
        if (results.length > 0) onOcrComplete(final);
      }
    } catch (err: any) {
      setOcrError(err.message || "فشل تحليل الصور");
    } finally {
      setOcrLoading(false);
    }
  };

  const removeAccumulated = (idx: number) => {
    setAccumulatedQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveAccumulated = () => {
    if (accumulatedQuestions.length === 0) return;
    onOcrComplete({ title: "اختبار من الصور", questions: accumulatedQuestions });
  };

  const clearAll = () => {
    setFiles([]);
    setPreviews([]);
    setOcrResult(null);
    setOcrError(null);
    setAccumulatedQuestions([]);
  };

  return (
    <div className="space-y-4">

      {/* Mode tabs */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { key: "extract" as OcrMode, label: "استخراج أسئلة", desc: "صورة تحتوي على أسئلة بإجاباتها", icon: <Layers size={15} /> },
          { key: "generate" as OcrMode, label: "إنشاء أسئلة", desc: "صورة فيها سؤال بدون إجابة والـ AI يفكر ويجاوب", icon: <Scan size={15} /> },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => { setOcrMode(item.key); setOcrError(null); }}
            className={`rounded-2xl border p-3 text-right transition-colors cursor-pointer ${ocrMode === item.key ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:border-slate-300"}`}
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-700">
              {item.icon}
              <span>{item.label}</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1 pr-7">{item.desc}</p>
          </button>
        ))}
      </div>

      {/* Question count (extract mode) */}
      {ocrMode === "extract" && (
        <div className="flex items-center gap-4 bg-slate-50 rounded-xl p-3">
          <label className="text-xs font-bold text-slate-600 shrink-0">عدد الأسئلة المطلوبة:</label>
          <input
            type="range"
            min={1}
            max={20}
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm font-extrabold text-indigo-600 w-8 text-center">{questionCount}</span>
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); processFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${dragOver ? "border-indigo-500 bg-indigo-50" : "border-slate-300 hover:border-indigo-400 bg-slate-50"}`}
      >
        <input ref={fileRef} type="file" multiple accept="image/*" className="hidden" onChange={handlePicker} />
        <Upload size={32} className="mx-auto text-slate-400 mb-2" />
        <p className="text-sm font-bold text-slate-600">اسحب الصور هنا أو اضغط لاختيار ملفات</p>
        <p className="text-xs text-slate-400 mt-1">يدعم JPEG, PNG, GIF, WebP</p>
      </div>

      {/* Google Drive */}
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => {}} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
          <ExternalLink size={14} />
          <span>Google Drive</span>
        </button>
      </div>

      {/* Previews */}
      {previews.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {previews.map((p, i) => (
            <div key={i} className="relative rounded-xl border border-slate-200 overflow-hidden group">
              <img src={p} alt="" className="w-full h-24 object-cover" />
              <button type="button" onClick={() => removeFile(i)} className="absolute top-1 right-1 bg-rose-500 text-white rounded-full w-5 h-5 text-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">✕</button>
            </div>
          ))}
        </div>
      )}

      {/* Run OCR button */}
      {previews.length > 0 && (
        <button type="button" onClick={runOcr} disabled={ocrLoading} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer">
          <Scan size={15} />
          <span>{ocrLoading ? "جاري التحليل..." : ocrMode === "extract" ? "تحليل الصور واستخراج الأسئلة" : "قراءة السؤال وتوليد الإجابة"}</span>
        </button>
      )}

      {ocrLoading && (
        <div className="flex items-center justify-center gap-2 text-slate-500 text-xs">
          <Loader2 size={14} className="animate-spin" />
          <span>جاري المعالجة...</span>
        </div>
      )}

      {ocrError && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs flex items-center gap-2 font-semibold">
          <AlertTriangle size={14} />
          <span>{ocrError}</span>
        </div>
      )}

      {/* OCR result (extract mode) */}
      {ocrMode === "extract" && ocrResult && ocrResult.questions?.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <Check size={16} />
            <span>تم استخراج {ocrResult.questions.length} سؤال</span>
          </div>
          {ocrResult.questions.map((q, i) => (
            <div key={i} className="bg-white rounded-xl p-3 border border-emerald-100 text-xs">
              <p className="font-bold text-slate-800">{q.question_text}</p>
              <p className="text-slate-500 mt-1">الإجابة: {q.options?.[q.correct_index] || "-"}</p>
            </div>
          ))}
        </div>
      )}

      {/* Generate mode: accumulated questions */}
      {ocrMode === "generate" && (
        <>
          {accumulatedQuestions.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-emerald-700 font-bold text-sm flex items-center gap-2">
                  <Check size={16} />
                  تمت إضافة {accumulatedQuestions.length} سؤال
                </span>
                <button type="button" onClick={saveAccumulated} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <Check size={13} />
                  <span>حفظ الكل</span>
                </button>
              </div>
              {accumulatedQuestions.map((q, i) => (
                <div key={i} className="bg-white rounded-xl p-3 border border-emerald-100 text-xs flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="font-bold text-slate-800">{q.question_text}</p>
                    <p className="text-slate-500 mt-1">الإجابة: {q.options?.[q.correct_index] || "-"}</p>
                  </div>
                  <button type="button" onClick={() => removeAccumulated(i)} className="p-1 rounded-lg text-rose-400 hover:bg-rose-50 cursor-pointer shrink-0">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Last OCR result (latest single question) */}
          {ocrResult && ocrResult.questions?.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs space-y-2">
              <p className="font-bold text-indigo-700 text-sm">آخر سؤال تمت قراءته:</p>
              {ocrResult.questions.map((q, i) => (
                <div key={i}>
                  <p className="font-bold text-slate-800">{q.question_text}</p>
                  <div className="mt-1 space-y-0.5 text-slate-600">
                    {q.options?.map((opt: string, oi: number) => (
                      <p key={oi} className={oi === q.correct_index ? "text-emerald-700 font-bold" : ""}>
                        {oi === q.correct_index ? "✓ " : ""}{opt}
                      </p>
                    ))}
                  </div>
                  {q.explanation && <p className="text-slate-400 mt-1 italic">{q.explanation}</p>}
                </div>
              ))}
              <button
                type="button"
                onClick={() => { setFiles([]); setPreviews([]); setOcrResult(null); }}
                className="mt-2 px-3 py-1.5 rounded-xl bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
              >
                + إضافة سؤال آخر
              </button>
            </div>
          )}
        </>
      )}

      {/* Clear all */}
      {(previews.length > 0 || accumulatedQuestions.length > 0) && (
        <button type="button" onClick={clearAll} className="text-xs text-slate-400 hover:text-rose-500 underline cursor-pointer">
          مسح الكل
        </button>
      )}
    </div>
  );
}