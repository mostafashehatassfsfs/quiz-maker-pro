import React, { useState } from "react";
import { Megaphone, Send, Loader2, AlertTriangle, Check } from "lucide-react";
import { sendBroadcast } from "../../../lib/adminApi";

export default function BroadcastTab() {
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSend = async () => {
    if (!message.trim()) return;
    setSending(true);
    setError(null);
    setSuccess(null);
    try {
      await sendBroadcast(message.trim(), type);
      setSuccess("تم إرسال الإعلان بنجاح ✅");
      setMessage("");
    } catch (err: any) {
      setError(err.message || "فشل إرسال الإعلان");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4" dir="rtl">
      <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Megaphone size={14} /> إرسال إعلان للمنصة</h3>

      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2"><Check size={14} /><span>{success}</span></div>}

      <div className="space-y-3">
        <select value={type} onChange={(e) => setType(e.target.value)} className="w-full p-2 rounded-xl border border-slate-200 text-xs">
          <option value="info">معلومات</option>
          <option value="warning">تحذير</option>
          <option value="success">نجاح</option>
          <option value="error">خطأ</option>
        </select>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب رسالة الإعلان هنا..."
          rows={5}
          className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-300 resize-none"
        />

        <div className="flex items-center justify-between">
          <p className="text-[10px] text-slate-400">سيظهر الإعلان لجميع المستخدمين في المنصة</p>
          <button
            onClick={handleSend}
            disabled={sending || !message.trim()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40"
          >
            {sending ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />}
            {sending ? "جاري الإرسال..." : "إرسال الإعلان"}
          </button>
        </div>
      </div>
    </div>
  );
}