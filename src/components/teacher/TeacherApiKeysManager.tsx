import React, { useEffect, useState } from "react";
import { Key, Check, X, ExternalLink, Loader2, Eye, EyeOff, AlertCircle, Server, Wifi, WifiOff, RefreshCw } from "lucide-react";

interface ProviderConfig {
  id: string; name_ar: string; name_en: string; docs_url: string;
  models: string[]; configured: boolean; key_preview: string;
}

export default function TeacherApiKeysManager() {
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKey, setEditKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string; testing: boolean }>>({});

  const token = localStorage.getItem("quiz_teacher_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const loadKeys = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/provider-keys", { headers: authHeaders });
      if (!res.ok) throw new Error("فشل التحميل");
      setProviders(await res.json());
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadKeys(); }, []);

  const handleSave = async (providerId: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/provider-keys", {
        method: "PUT", headers: authHeaders,
        body: JSON.stringify({ provider_id: providerId, api_key: editKey }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "فشل الحفظ");
      await loadKeys();
      setEditingId(null);
      setEditKey("");
    } catch (err: any) { setError(err.message); }
    finally { setSaving(false); }
  };

  const handleTest = async (providerId: string) => {
    setTestResults((prev) => ({ ...prev, [providerId]: { success: false, message: "", testing: true } }));
    try {
      const res = await fetch(`/api/teacher/provider-keys/${providerId}/test`, {
        method: "POST", headers: authHeaders,
      });
      const data = await res.json();
      setTestResults((prev) => ({ ...prev, [providerId]: { success: data.success, message: data.message || "تم", testing: false } }));
    } catch {
      setTestResults((prev) => ({ ...prev, [providerId]: { success: false, message: "فشل الاتصال", testing: false } }));
    }
  };

  const configuredCount = providers.filter((p) => p.configured).length;

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Key size={18} className="text-indigo-600" />
          <h2 className="text-sm font-extrabold text-slate-800">مفاتيح API الخاصة بي</h2>
        </div>
        {!loading && (
          <span className="text-[10px] text-slate-400">
            {configuredCount}/{providers.length} مزود مقترن
          </span>
        )}
      </div>

      {!loading && configuredCount === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800">
          <p className="font-bold">⚠️ لم تقم بإضافة أي مفتاح API بعد</p>
          <p className="text-[10px] text-amber-600 mt-1">ميزات الذكاء الاصطناعي لن تعمل بدون مفتاح. أضف مفتاح Gemini على الأقل من المزودين أدناه.</p>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>
      ) : (
        <div className="space-y-3">
          {providers.map((p) => {
            const test = testResults[p.id];
            return (
              <div key={p.id} className={`bg-white border rounded-2xl p-5 shadow-xs space-y-3 ${
                p.configured ? "border-emerald-200" : "border-slate-200"
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server size={16} className={p.configured ? "text-emerald-500" : "text-slate-400"} />
                    <h3 className="text-sm font-bold text-slate-800">{p.name_ar}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1 ${
                      p.configured ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"
                    }`}>
                      {p.configured ? <><Check size={10} /> مقترن</> : "غير مقترن"}
                    </span>
                  </div>
                  <a href={p.docs_url} target="_blank" rel="noopener noreferrer"
                    className="text-[10px] text-indigo-600 hover:underline flex items-center gap-1">
                    <ExternalLink size={10} /> الحصول على مفتاح
                  </a>
                </div>

                {p.models?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {p.models.map((m) => (
                      <span key={m} className="px-2 py-0.5 rounded-md bg-slate-50 text-[9px] text-slate-500 border border-slate-100">{m}</span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {p.configured ? (
                      <span className="text-xs font-mono text-slate-500" dir="ltr">{p.key_preview}</span>
                    ) : (
                      <span className="text-xs text-slate-400">لم يتم تعيين مفتاح بعد</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {p.configured && (
                      <button onClick={() => handleTest(p.id)} disabled={test?.testing}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer hover:bg-slate-50 flex items-center gap-1 disabled:opacity-50">
                        {test?.testing ? <Loader2 size={11} className="animate-spin" /> : <Wifi size={11} />}
                        اختبار
                      </button>
                    )}
                    <button onClick={() => { setEditingId(p.id); setEditKey(p.configured ? "" : ""); setShowKey(false); }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[10px] font-bold cursor-pointer hover:bg-indigo-700">
                      {p.configured ? "تغيير" : "إضافة مفتاح"}
                    </button>
                  </div>
                </div>

                {test && !test.testing && (
                  <div className={`p-2.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 ${
                    test.success ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                  }`}>
                    {test.success ? <Wifi size={12} /> : <WifiOff size={12} />}
                    {test.message}
                  </div>
                )}

                {editingId === p.id && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="text-[10px] font-bold text-slate-500">الصق مفتاح API الخاص بـ {p.name_ar}:</p>
                    <div className="relative">
                      <input type={showKey ? "text" : "password"} value={editKey} onChange={(e) => setEditKey(e.target.value)}
                        placeholder="AIza..."
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono ltr:text-left" dir="ltr" />
                      <button onClick={() => setShowKey(!showKey)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                        {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleSave(p.id)} disabled={saving || !editKey.trim()}
                        className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
                        {saving ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                        حفظ المفتاح
                      </button>
                      <button onClick={() => { setEditingId(null); setEditKey(""); }}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-50">
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
