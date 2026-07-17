import React, { useState } from "react";
import { UserPlus, Loader2, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";

export default function StudentRegisterPage() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; student_id?: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !name.trim() || !password) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/public/student/complete-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التسجيل");
      setResult({ success: true, message: "تم التسجيل بنجاح!", student_id: data.student_id });
    } catch (e: any) {
      setResult({ success: false, message: e.message || "حدث خطأ أثناء التسجيل" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <UserPlus className="text-indigo-600" size={28} />
            </div>
            <h1 className="text-xl font-extrabold text-slate-800">إكمال تسجيل الطالب</h1>
            <p className="text-xs text-slate-500 mt-1">أدخل بياناتك لإكمال عملية التسجيل</p>
          </div>

          {result ? (
            <div className={`p-5 rounded-2xl border text-center ${
              result.success
                ? "bg-emerald-50 border-emerald-200"
                : "bg-rose-50 border-rose-200"
            }`}>
              {result.success ? (
                <CheckCircle className="mx-auto mb-3 text-emerald-500" size={36} />
              ) : (
                <AlertCircle className="mx-auto mb-3 text-rose-500" size={36} />
              )}
              <p className={`text-sm font-bold ${result.success ? "text-emerald-700" : "text-rose-700"}`}>
                {result.message}
              </p>
              {result.student_id && (
                <p className="text-xs text-slate-500 mt-2">
                  رقم الطالب: <span dir="ltr" className="font-mono font-bold text-indigo-600">{result.student_id}</span>
                </p>
              )}
              <button
                onClick={() => { setResult(null); setEmail(""); setName(""); setPassword(""); }}
                className="mt-4 flex items-center gap-1 mx-auto text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>تسجيل طالب آخر</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  required
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">الاسم</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم الكامل"
                  required
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">كلمة المرور (6 أحرف على الأقل)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="كلمة المرور"
                  required
                  minLength={6}
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <UserPlus size={18} />}
                <span>{loading ? "جاري التسجيل..." : "إكمال التسجيل"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
