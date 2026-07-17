import React, { useState } from "react";
import { Loader2, CheckCircle2, AlertCircle, CheckCircle } from "lucide-react";

export default function ConfirmEnrollmentPage({ teacherId, classId }: { teacherId: string; classId: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch(`/api/public/teachers/${teacherId}/classes/${classId}/confirm-enrollment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage(data.message);
      setStatus("done");
    } catch (err: any) {
      setMessage(err.message || "حصل خطأ، حاول ثانيًا");
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4" dir="rtl">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-600 flex items-center justify-center text-white text-2xl shadow-md">
            ✅
          </div>
          <h1 className="text-xl font-extrabold text-slate-800">تأكيد التسجيل في المجموعة</h1>
          <p className="text-xs text-slate-500 font-semibold">اللينك مخصص لطلاب الكورس المشتركين فعلياً</p>
        </div>

        {status === "done" ? (
          <div className="text-center space-y-3 py-6 animate-in fade-in duration-300">
            <CheckCircle className="mx-auto text-emerald-500" size={48} />
            <p className="text-sm text-slate-700 font-extrabold leading-relaxed">{message}</p>
            <p className="text-xs text-slate-400 font-bold">
              إذا كنت قد أكملت الخطوة الأولى أيضاً، تم تفعيل حسابك وإرسال كلمة المرور إلى بريدك الإلكتروني!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {status === "error" && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{message}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">الاسم بالكامل (اختياري)</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm"
                placeholder="أدخل اسمك كما سجلته سابقاً"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">البريد الإلكتروني الذي سجلت به</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm"
                placeholder="student@example.com"
                required
              />
            </div>
            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md shadow-emerald-100"
            >
              {status === "loading" && <Loader2 className="animate-spin" size={16} />}
              <span>تأكيد والالتحاق فوراً</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
