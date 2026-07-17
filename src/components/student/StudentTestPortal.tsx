import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import StudentDashboard from "./StudentDashboard";

export default function StudentTestPortal() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
      setError("رابط غير صالح - لا يوجد رمز دخول");
      return;
    }

    // Verify the token works
    fetch("/api/student/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("رمز الدخول غير صالح أو منتهي الصلاحية");
        localStorage.setItem("quiz_student_token", token);
        setReady(true);
      })
      .catch((err) => {
        setError(err.message || "فشل التحقق من رمز الدخول");
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50" dir="rtl">
        <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-md w-full mx-4 shadow-xs text-center space-y-3">
          <AlertCircle size={36} className="mx-auto text-rose-500" />
          <h2 className="text-sm font-extrabold text-slate-800">خطأ في الدخول</h2>
          <p className="text-xs text-slate-500">{error}</p>
          <button onClick={() => window.close()} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">
            إغلاق
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return <StudentDashboard />;
}
