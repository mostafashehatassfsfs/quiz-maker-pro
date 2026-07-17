import React, { useEffect, useState } from "react";
import { Key, CheckCircle, XCircle, Loader2, ExternalLink, Wifi, WifiOff, RefreshCw, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface Provider {
  id: string;
  name_ar: string;
  name_en: string;
  docs_url: string;
  enabled: boolean;
  configured: boolean;
  key_preview: string;
}

export default function ProvidersManager() {
  const { teacherUser } = useAuth();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; success: boolean; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit state per provider
  const [editKeys, setEditKeys] = useState<Record<string, string>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  const token = teacherUser ? localStorage.getItem("quiz_teacher_token") : null;
  const authHeaders = (method: string, body?: any) => ({
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const loadProviders = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/providers", authHeaders("GET"));
      if (res.ok) {
        const data = await res.json();
        setProviders(data);
        const keys: Record<string, string> = {};
        data.forEach((p: Provider) => { keys[p.id] = ""; });
        setEditKeys(keys);
      }
    } catch { setError("فشل تحميل مزودي الخدمة"); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadProviders(); }, []);

  const handleSaveKey = async (id: string) => {
    if (!editKeys[id]?.trim()) return;
    setSaving(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/providers/${id}`, authHeaders("PUT", { api_key: editKeys[id].trim(), enabled: true }));
      if (!res.ok) throw new Error();
      setSuccess(`تم حفظ مفتاح ${providers.find(p => p.id === id)?.name_ar}`);
      setEditKeys(prev => ({ ...prev, [id]: "" }));
      loadProviders();
      setTimeout(() => setSuccess(null), 3000);
    } catch { setError("فشل حفظ المفتاح"); }
    finally { setSaving(null); }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    setSaving(id);
    try {
      const res = await fetch(`/api/admin/providers/${id}`, authHeaders("PUT", { enabled }));
      if (!res.ok) throw new Error();
      setSuccess(enabled ? "تم التفعيل" : "تم التعطيل");
      loadProviders();
      setTimeout(() => setSuccess(null), 3000);
    } catch { setError("فشل التحديث"); }
    finally { setSaving(null); }
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    setTestResult(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/providers/${id}/test`, authHeaders("POST"));
      const data = await res.json();
      setTestResult({ id, success: data.success, message: data.message || (data.success ? "اتصال ناجح" : "فشل") });
    } catch (err: any) {
      setTestResult({ id, success: false, message: err.message || "فشل الاتصال" });
    }
    finally { setTesting(null); }
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={28} /></div>;
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Key size={20} className="text-indigo-600" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-slate-800">إدارة مزودي الخدمة (Providers)</h2>
          <p className="text-xs text-slate-500 font-semibold">تحكم في مفاتيح API لمزودي الذكاء الاصطناعي واختبر الاتصال</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <XCircle size={14} /><span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle size={14} /><span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {providers.map((provider) => (
          <div key={provider.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${provider.configured ? "bg-emerald-100" : "bg-slate-100"}`}>
                  {provider.configured ? <Wifi size={20} className="text-emerald-600" /> : <WifiOff size={20} className="text-slate-400" />}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">{provider.name_ar}</h3>
                  <p className="text-[10px] text-slate-400">{provider.name_en}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a href={provider.docs_url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-indigo-600 hover:underline font-bold flex items-center gap-0.5">
                  <ExternalLink size={10} />الحصول على مفتاح
                </a>
                <button
                  onClick={() => handleToggle(provider.id, !provider.enabled)}
                  disabled={saving === provider.id}
                  className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${provider.enabled ? "bg-emerald-500" : "bg-slate-300"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${provider.enabled ? "translate-x-5" : "translate-x-0.5"}`} />
                </button>
              </div>
            </div>

            {/* Status Badge */}
            <div className="flex items-center gap-4 text-[11px]">
              <span className={`px-2 py-0.5 rounded-full font-extrabold ${provider.configured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                {provider.configured ? "مفعل ✓" : "غير مهيأ"}
              </span>
              {provider.configured && provider.key_preview && (
                <span className="text-slate-400 font-mono text-[10px]">{provider.key_preview}</span>
              )}
            </div>

            {/* Test Connection */}
            {provider.configured && (
              <button
                onClick={() => handleTest(provider.id)}
                disabled={testing === provider.id}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {testing === provider.id ? <Loader2 className="animate-spin" size={12} /> : <RefreshCw size={12} />}
                اختبار الاتصال
              </button>
            )}

            {testResult && testResult.id === provider.id && (
              <div className={`p-3 rounded-xl text-[11px] font-bold flex items-center gap-2 ${testResult.success ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                {testResult.success ? <CheckCircle size={14} /> : <XCircle size={14} />}
                {testResult.message}
              </div>
            )}

            {/* Set Key */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[10px] font-extrabold text-slate-500">تحديث مفتاح API</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showKeys[provider.id] ? "text" : "password"}
                    value={editKeys[provider.id] || ""}
                    onChange={(e) => setEditKeys(prev => ({ ...prev, [provider.id]: e.target.value }))}
                    placeholder="أدخل المفتاح الجديد..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <button
                    onClick={() => setShowKeys(prev => ({ ...prev, [provider.id]: !prev[provider.id] }))}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showKeys[provider.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <button
                  onClick={() => handleSaveKey(provider.id)}
                  disabled={saving === provider.id || !editKeys[provider.id]?.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1"
                >
                  {saving === provider.id ? <Loader2 className="animate-spin" size={12} /> : <CheckCircle size={12} />}
                  حفظ
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {providers.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-8">لا يوجد مزودو خدمة متاحون</p>
      )}
    </div>
  );
}
