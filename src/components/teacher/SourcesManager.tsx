import React, { useState, useEffect, useRef } from "react";
import { Upload, Trash2, FileText, Image, Plus, Loader2, AlertCircle, CheckCircle, File, Download } from "lucide-react";

interface Source {
  id: string;
  name: string;
  type: string;
  file_type?: string;
  file_url?: string;
  created_at: string;
}

export default function SourcesManager() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"text" | "image" | "pdf">("text");
  const [sourceName, setSourceName] = useState("");
  const [textContent, setTextContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const getHeaders = () => {
    const token = localStorage.getItem("quiz_teacher_token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const loadSources = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/sources", { headers: getHeaders() });
      if (res.ok) setSources(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSources(); }, []);

  const handleUploadText = async () => {
    if (!sourceName.trim() || !textContent.trim()) {
      setError("اسم المصدر والمحتوى مطلوبان");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/sources", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ name: sourceName.trim(), type: "text", content: textContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطأ في الحفظ");
      setSuccess("تم حفظ المصدر بنجاح");
      setSourceName("");
      setTextContent("");
      loadSources();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!sourceName.trim()) {
      setError("اكتب اسم المصدر أولاً");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        try {
          const res = await fetch("/api/teacher/sources", {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ name: sourceName.trim(), type: "image", content: base64, file_type: file.type }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "خطأ في الرفع");
          setSuccess("تم رفع الصورة بنجاح");
          setSourceName("");
          loadSources();
          setTimeout(() => setSuccess(null), 3000);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError(err.message);
      setUploading(false);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!sourceName.trim()) {
      setError("اكتب اسم المصدر أولاً");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("حجم الملف يتجاوز 50 ميغابايت");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("name", sourceName.trim());
      formData.append("file", file);
      const token = localStorage.getItem("quiz_teacher_token");
      const res = await fetch("/api/teacher/sources/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطأ في رفع الملف");
      setSuccess("تم رفع ملف PDF بنجاح");
      setSourceName("");
      loadSources();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
    if (pdfInputRef.current) pdfInputRef.current.value = "";
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا المصدر؟")) return;
    try {
      await fetch(`/api/teacher/sources/${id}`, { method: "DELETE", headers: getHeaders() });
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const typeLabel = (type: string, file_type?: string) => {
    if (type === "image") return "صورة";
    if (type === "pdf") return "PDF";
    return "نص";
  };

  const typeIcon = (type: string) => {
    if (type === "image") return <Image size={16} className="text-blue-500" />;
    if (type === "pdf") return <File size={16} className="text-rose-500" />;
    return <FileText size={16} className="text-emerald-500" />;
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
          <Upload size={20} className="text-violet-600" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">مصادر التعلم</h2>
          <p className="text-xs text-slate-500 font-semibold">ارفع نصوصاً أو صوراً أو ملفات PDF لتوليد امتحانات منها بالذكاء الاصطناعي</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle size={14} />
          <span>{success}</span>
        </div>
      )}

      {/* Upload Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-700">إضافة مصدر جديد</h3>

        <div className="flex gap-2">
          <button
            onClick={() => setTab("text")}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              tab === "text" ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <FileText size={14} className="inline ml-1" />
            نص
          </button>
          <button
            onClick={() => setTab("image")}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              tab === "image" ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <Image size={14} className="inline ml-1" />
            صورة
          </button>
          <button
            onClick={() => setTab("pdf")}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
              tab === "pdf" ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <File size={14} className="inline ml-1" />
            PDF
          </button>
        </div>

        <input
          value={sourceName}
          onChange={(e) => setSourceName(e.target.value)}
          placeholder="اسم المصدر (مثلاً: كتاب العلوم - الفصل الثالث)"
          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-sm"
        />

        {tab === "text" ? (
          <>
            <textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="الصق النص التعليمي هنا (مقالات، فقرات، أسئلة سابقة...)"
              rows={8}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 text-sm resize-none"
            />
            <button
              onClick={handleUploadText}
              disabled={uploading}
              className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {uploading ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />}
              حفظ المصدر
            </button>
          </>
        ) : tab === "image" ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadImage}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-violet-400 hover:bg-violet-50/30 transition-colors cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="animate-spin mx-auto text-violet-600" size={24} />
              ) : (
                <>
                  <Upload className="mx-auto text-slate-400 mb-2" size={24} />
                  <p className="text-xs text-slate-500 font-semibold">اضغط لاختيار صورة</p>
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              onChange={handleUploadPdf}
              className="hidden"
            />
            <button
              onClick={() => pdfInputRef.current?.click()}
              disabled={uploading}
              className="w-full border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-rose-400 hover:bg-rose-50/30 transition-colors cursor-pointer"
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="animate-spin mx-auto text-rose-600" size={24} />
                  <p className="text-xs text-slate-500">جارٍ رفع الملف واستخراج النص...</p>
                </div>
              ) : (
                <>
                  <File className="mx-auto text-rose-400 mb-2" size={32} />
                  <p className="text-xs text-slate-500 font-semibold">اضغط لاختيار ملف PDF</p>
                  <p className="text-[10px] text-slate-400 mt-1">الحد الأقصى 50 ميغابايت - سيتم استخراج النص تلقائياً</p>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Sources List */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold text-slate-700">المصادر المحفوظة ({sources.length})</h3>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-violet-600" size={24} />
          </div>
        ) : sources.length === 0 ? (
          <p className="text-xs text-slate-400 font-semibold text-center py-8">لم تتم إضافة أي مصادر بعد</p>
        ) : (
          <div className="space-y-2">
            {sources.map((source) => (
              <div key={source.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex items-center gap-3">
                  {typeIcon(source.type)}
                  <div>
                    <p className="text-xs font-bold text-slate-700">{source.name}</p>
                    <p className="text-[10px] text-slate-400">{typeLabel(source.type, source.file_type)} - {new Date(source.created_at).toLocaleDateString("ar-EG")}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(source.id)}
                  className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
