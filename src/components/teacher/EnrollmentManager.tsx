import React, { useEffect, useState } from "react";
import { Link2, Copy, Check, Loader2, Users2, XCircle, UserCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface ClassItem {
  id: string;
  name: string;
}

interface PendingReg {
  id: string;
  name: string;
  email: string;
  step_a_at: string | null;
  step_b_class_id: string | null;
  step_b_at: string | null;
  status: "pending" | "issued" | "rejected";
}

export default function EnrollmentManager() {
  const { teacherUser } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [pending, setPending] = useState<PendingReg[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function authedFetch(url: string, options: RequestInit = {}) {
    const token = await teacherUser?.getIdToken();
    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
  }

  async function load() {
    setLoading(true);
    try {
      const [classesRes, pendingRes] = await Promise.all([
        authedFetch("/api/teacher/classes"),
        authedFetch("/api/teacher/pending-registrations"),
      ]);
      setClasses(await classesRes.json());
      setPending(await pendingRes.json());
    } catch (e) {
      console.error("Error loading enrollment data", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (teacherUser) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherUser]);

  const teacherId = teacherUser?.uid;

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleApprove = async (id: string) => {
    await authedFetch(`/api/teacher/pending-registrations/${id}/approve`, { method: "POST" });
    await load();
  };

  const handleReject = async (id: string) => {
    if (!window.confirm("هل تريد إرسال إيميل لهذا الشخص بأنه غير مشترك معك؟")) return;
    await authedFetch(`/api/teacher/pending-registrations/${id}/reject`, { method: "POST" });
    await load();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" size={28} />
      </div>
    );
  }

  const pendingOnly = pending.filter((p) => p.status === "pending");

  return (
    <div className="space-y-6" dir="rtl">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
          <Link2 className="text-indigo-500" size={22} />
          <span>روابط التسجيل التلقائي</span>
        </h2>
        <p className="text-xs text-slate-500 font-bold mt-1">
          شارك الرابط الأول مع أي طالب مهتم، والرابط الثاني فقط مع طلاب كل مجموعة فعلياً
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600">رابط التسجيل العام (الفورم الأولى)</h3>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs truncate" dir="ltr">
            {window.location.origin}/join/{teacherId}
          </code>
          <button
            onClick={() => copy(`${window.location.origin}/join/${teacherId}`, "join")}
            className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-xs"
          >
            {copiedKey === "join" ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600">روابط تأكيد الالتحاق (لكل مجموعة على حدة)</h3>
        {classes.length === 0 && <p className="text-xs text-slate-400">أنشئ مجموعة أولاً من تبويب "الصفوف والطلاب"</p>}
        {classes.map((c) => {
          const link = `${window.location.origin}/confirm/${teacherId}/${c.id}`;
          return (
            <div key={c.id} className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 w-32 truncate">{c.name}</span>
              <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs truncate" dir="ltr">
                {link}
              </code>
              <button
                onClick={() => copy(link, c.id)}
                className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs"
              >
                {copiedKey === c.id ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <Users2 size={15} />
          <span>طلبات التسجيل المعلّقة ({pendingOnly.length})</span>
        </h3>
        <div className="divide-y divide-slate-100">
          {pendingOnly.map((p) => (
            <div key={p.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {p.name} — {p.email}
                </p>
                <p className="text-[10px] text-slate-400 font-semibold">
                  {p.step_a_at ? "✅ سجل الاهتمام" : "⏳ لم يملأ الفورم الأولى"} ·{" "}
                  {p.step_b_class_id ? "✅ أكّد الالتحاق" : "⏳ لم يملأ فورم التأكيد"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {p.step_a_at && (
                  <button
                    onClick={() => handleApprove(p.id)}
                    className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                  >
                    <UserCheck size={13} />
                    <span>قبول</span>
                  </button>
                )}
                {p.step_a_at && !p.step_b_class_id && (
                  <button
                    onClick={() => handleReject(p.id)}
                    className="flex items-center gap-1 text-[10px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
                  >
                    <XCircle size={13} />
                    <span>مش مشترك معايا</span>
                  </button>
                )}
              </div>
            </div>
          ))}
          {pendingOnly.length === 0 && <p className="text-xs text-slate-400 py-3 font-semibold">لا يوجد طلبات معلّقة حالياً</p>}
        </div>
      </div>
    </div>
  );
}
