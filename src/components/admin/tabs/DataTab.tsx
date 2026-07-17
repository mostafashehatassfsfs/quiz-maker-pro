import React, { useState } from "react";
import { Download, Upload, Loader2, AlertTriangle, Check, FileText } from "lucide-react";
import { exportData, importData } from "../../../lib/adminApi";

const COLLECTIONS = ["all", "teachers", "students", "quizzes", "attempts", "classes", "categories", "subcategories", "plans", "demo_requests", "package_purchases"];

export default function DataTab() {
  const [exporting, setExporting] = useState(false);
  const [exportCollection, setExportCollection] = useState("all");
  const [importing, setImporting] = useState(false);
  const [importCollection, setImportCollection] = useState("teachers");
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    setSuccess(null);
    try {
      const data = await exportData(exportCollection);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `export-${exportCollection}-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      URL.revokeObjectURL(url);
      setSuccess(`تم تصدير ${exportCollection} بنجاح ✅`);
    } catch (err: any) {
      setError(err.message || "فشل التصدير");
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (!importFile) { setError("يرجى اختيار ملف JSON"); return; }
    setImporting(true);
    setError(null);
    setSuccess(null);
    setResult(null);
    try {
      const text = await importFile.text();
      const parsed = JSON.parse(text);
      const data = parsed.data?.[importCollection] || parsed[importCollection] || [];
      if (!Array.isArray(data)) throw new Error("الملف لا يحتوي على مصفوفة بيانات صالحة");
      const res = await importData(importCollection, data, importMode);
      setSuccess(`تم استيراد ${res.imported} سجل بنجاح ✅`);
      setResult(res);
    } catch (err: any) {
      setError(err.message || "فشل الاستيراد");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2"><Check size={14} /><span>{success}</span></div>}

      {/* Export */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Download size={14} /> تصدير البيانات</h3>
        <div className="flex items-center gap-3">
          <select value={exportCollection} onChange={(e) => setExportCollection(e.target.value)} className="p-2 rounded-xl border border-slate-200 text-xs">
            {COLLECTIONS.map((c) => <option key={c} value={c}>{c === "all" ? "جميع البيانات" : c}</option>)}
          </select>
          <button onClick={handleExport} disabled={exporting} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40">
            {exporting ? <Loader2 className="animate-spin" size={14} /> : <Download size={14} />}
            {exporting ? "جاري..." : "تصدير"}
          </button>
        </div>
      </div>

      {/* Import */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Upload size={14} /> استيراد البيانات</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <select value={importCollection} onChange={(e) => setImportCollection(e.target.value)} className="p-2 rounded-xl border border-slate-200 text-xs">
              {COLLECTIONS.filter((c) => c !== "all").map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={importMode} onChange={(e) => setImportMode(e.target.value as any)} className="p-2 rounded-xl border border-slate-200 text-xs">
              <option value="merge">دمج (إضافة جديدة فقط)</option>
              <option value="replace">استبدال (حذف القديم)</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <label className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-extrabold cursor-pointer hover:bg-slate-200 flex items-center gap-1">
              <FileText size={14} />
              {importFile ? importFile.name : "اختر ملف JSON"}
              <input type="file" accept=".json" onChange={(e) => setImportFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            <button onClick={handleImport} disabled={importing || !importFile} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40">
              {importing ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
              {importing ? "جاري..." : "استيراد"}
            </button>
          </div>
          {result && (
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-700">
              تم استيراد {result.imported} سجل بنجاح (وضع: {result.mode === "merge" ? "دمج" : "استبدال"})
            </div>
          )}
        </div>
      </div>
    </div>
  );
}