import React, { useEffect, useState } from "react";
import { ToggleLeft, Plus, Trash2, Loader2, AlertTriangle, Check } from "lucide-react";
import { fetchFeatureFlags, updateFeatureFlag, createFeatureFlag, deleteFeatureFlag } from "../../../lib/adminApi";
import ConfirmDialog from "../shared/ConfirmDialog";

export default function FeatureFlagsTab() {
  const [flags, setFlags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFeatureFlags();
      setFlags(data);
    } catch (err: any) {
      setError(err.message || "فشل تحميل Feature Flags");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (flag: any) => {
    setActionLoading(flag.id);
    try {
      await updateFeatureFlag(flag.id, { enabled: !flag.enabled });
      setSuccess(`${flag.key}: ${!flag.enabled ? "مفعل" : "معطل"} ✅`);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreate = async () => {
    if (!newKey.trim()) return;
    setActionLoading("new");
    try {
      await createFeatureFlag({ key: newKey, description: newDesc, enabled: true });
      setSuccess(`تم إنشاء ${newKey} ✅`);
      setShowAdd(false);
      setNewKey(""); setNewDesc("");
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    setActionLoading(id);
    try {
      await deleteFeatureFlag(id);
      setSuccess("تم حذف العلم ✅");
      setDeleteConfirm(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><ToggleLeft size={14} /> Feature Flags</h3>
        <button onClick={() => setShowAdd(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-extrabold cursor-pointer flex items-center gap-1">
          <Plus size={12} /> إضافة
        </button>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2"><Check size={14} /><span>{success}</span></div>}

      {showAdd && (
        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3">
          <input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="المفتاح (مثال: ai_generation_enabled)" className="w-full p-2 rounded-lg border border-slate-200 text-xs font-bold" />
          <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="الوصف" className="w-full p-2 rounded-lg border border-slate-200 text-xs" />
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={actionLoading === "new" || !newKey.trim()} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-40">
              {actionLoading === "new" ? <Loader2 className="animate-spin" size={12} /> : <Check size={12} />} إنشاء
            </button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer">إلغاء</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {flags.map((flag) => (
          <div key={flag.id} className="flex items-center justify-between border border-slate-200 rounded-xl p-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-800">{flag.key}</span>
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold ${flag.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {flag.enabled ? "مفعل" : "معطل"}
                </span>
              </div>
              {flag.description && <p className="text-[10px] text-slate-500 mt-0.5">{flag.description}</p>}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggle(flag)}
                disabled={actionLoading === flag.id}
                className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-40 ${flag.enabled ? "bg-emerald-500" : "bg-slate-300"}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${flag.enabled ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
              <button onClick={() => setDeleteConfirm(flag.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 size={12} /></button>
            </div>
          </div>
        ))}
        {flags.length === 0 && <p className="text-center py-8 text-slate-400 text-xs">لا توجد Feature Flags</p>}
      </div>

      <ConfirmDialog open={!!deleteConfirm} title="حذف Feature Flag" message="هل أنت متأكد؟" variant="danger" loading={actionLoading === deleteConfirm} onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)} onCancel={() => setDeleteConfirm(null)} />
    </div>
  );
}