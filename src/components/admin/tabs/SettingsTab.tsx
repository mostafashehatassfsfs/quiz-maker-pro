import React, { useEffect, useState } from "react";
import { Settings2, Plus, Save, Trash2, Loader2, AlertTriangle, Check } from "lucide-react";
import { fetchSettings, updateSettings, deleteSetting } from "../../../lib/adminApi";
import ConfirmDialog from "../shared/ConfirmDialog";

const PRESETS = [
  { key: "maintenance_mode", value: "false", description: "تفعيل وضع الصيانة (يمنع وصول المستخدمين)" },
  { key: "registration_enabled", value: "true", description: "السماح بتسجيل معلمين جدد" },
  { key: "ai_enabled", value: "true", description: "تفعيل ميزات الذكاء الاصطناعي" },
  { key: "max_upload_size_mb", value: "10", description: "الحد الأقصى لرفع الملفات (MB)" },
  { key: "default_quiz_duration", value: "30", description: "مدة الاختبار الافتراضية (دقائق)" },
];

export default function SettingsTab() {
  const [settings, setSettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editDescriptions, setEditDescriptions] = useState<Record<string, string>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSettings();
      setSettings(data);
      const vals: Record<string, string> = {};
      const descs: Record<string, string> = {};
      data.forEach((s: any) => { vals[s.key] = s.value; descs[s.key] = s.description || ""; });
      setEditValues(vals);
      setEditDescriptions(descs);
    } catch (err: any) {
      setError(err.message || "فشل تحميل الإعدادات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (key: string) => {
    setActionLoading(true);
    try {
      await updateSettings({ key, value: editValues[key], description: editDescriptions[key] });
      setSuccess(`تم حفظ الإعداد ${key} ✅`);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (key: string) => {
    setActionLoading(true);
    try {
      await deleteSetting(key);
      setSuccess(`تم حذف الإعداد ${key}`);
      setDeleteConfirm(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddPreset = async () => {
    if (!newKey.trim()) return;
    setActionLoading(true);
    try {
      await updateSettings({ key: newKey, value: newValue, description: newDesc });
      setSuccess(`تمت إضافة الإعداد ${newKey} ✅`);
      setShowAdd(false);
      setNewKey(""); setNewValue(""); setNewDesc("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Settings2 size={14} /> إعدادات النظام</h3>
        <button onClick={() => setShowAdd(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-extrabold cursor-pointer flex items-center gap-1">
          <Plus size={12} /> إضافة إعداد
        </button>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2"><Check size={14} /><span>{success}</span></div>}

      {showAdd && (
        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.filter((p) => !settings.find((s) => s.key === p.key)).map((p) => (
              <button key={p.key} onClick={() => { setNewKey(p.key); setNewValue(p.value); setNewDesc(p.description); }} className="px-2 py-1 rounded-lg bg-white border border-indigo-200 text-[9px] font-bold text-indigo-600 cursor-pointer hover:bg-indigo-100">
                {p.key}
              </button>
            ))}
          </div>
          <input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="المفتاح" className="w-full p-2 rounded-lg border border-slate-200 text-xs font-bold" />
          <input value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="القيمة" className="w-full p-2 rounded-lg border border-slate-200 text-xs" />
          <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="الوصف" className="w-full p-2 rounded-lg border border-slate-200 text-xs" />
          <div className="flex gap-2">
            <button onClick={handleAddPreset} disabled={actionLoading || !newKey.trim()} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-40">
              {actionLoading ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />} حفظ
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer">إلغاء</button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-right text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
              <th className="py-2.5 px-3">المفتاح</th>
              <th className="py-2.5 px-3">القيمة</th>
              <th className="py-2.5 px-3">الوصف</th>
              <th className="py-2.5 px-3 text-left">التحكم</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {settings.map((s) => (
              <tr key={s.key || s.id} className="text-slate-700">
                <td className="py-3 px-3 font-mono font-bold text-[10px]">{s.key}</td>
                <td className="py-3 px-3">
                  <input value={editValues[s.key] || ""} onChange={(e) => setEditValues((prev) => ({ ...prev, [s.key]: e.target.value }))} className="w-full p-1.5 rounded border border-slate-200 text-xs" />
                </td>
                <td className="py-3 px-3">
                  <input value={editDescriptions[s.key] || ""} onChange={(e) => setEditDescriptions((prev) => ({ ...prev, [s.key]: e.target.value }))} className="w-full p-1.5 rounded border border-slate-200 text-xs" placeholder="الوصف" />
                </td>
                <td className="py-3 px-3 text-left">
                  <div className="flex items-center gap-1 justify-end">
                    <button onClick={() => handleSave(s.key)} disabled={actionLoading} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer disabled:opacity-40"><Save size={12} /></button>
                    <button onClick={() => setDeleteConfirm(s.key)} className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"><Trash2 size={12} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog open={!!deleteConfirm} title="حذف الإعداد" message={`هل أنت متأكد من حذف الإعداد "${deleteConfirm}"؟`} variant="danger" loading={actionLoading} onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)} onCancel={() => setDeleteConfirm(null)} />
    </div>
  );
}