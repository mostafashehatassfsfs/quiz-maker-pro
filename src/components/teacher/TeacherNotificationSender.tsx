import React, { useEffect, useState } from "react";
import { Bell, Send, Loader2, AlertCircle, Check, Trash2, Clock, MessageSquare, BookOpen } from "lucide-react";

interface ClassGroup {
  id: string; name: string;
}

interface Notification {
  id: string; teacher_id: string; class_id: string | null; title: string;
  message: string; quiz_id: string | null; type: string; created_at: string;
}

interface Quiz {
  id: string; title: string;
}

export default function TeacherNotificationSender() {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [classId, setClassId] = useState<string>("");
  const [quizId, setQuizId] = useState<string>("");
  const [type, setType] = useState<"general" | "exam-reminder">("general");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const token = localStorage.getItem("quiz_teacher_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const loadData = async () => {
    try {
      const [classesRes, quizzesRes, notifsRes] = await Promise.all([
        fetch("/api/teacher/classes", { headers: authHeaders }),
        fetch("/api/quizzes", { headers: authHeaders }),
        fetch("/api/teacher/notifications", { headers: authHeaders }),
      ]);
      if (classesRes.ok) setClasses(await classesRes.json());
      if (quizzesRes.ok) setQuizzes(await quizzesRes.json());
      if (notifsRes.ok) setNotifications(await notifsRes.json());
    } catch {}
  };

  useEffect(() => { loadData(); }, []);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/teacher/send-notification", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({
          title: title.trim(), message: message.trim(),
          class_id: classId || undefined, quiz_id: quizId || undefined, type,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "فشل الإرسال");
      setSuccess(true);
      setTitle(""); setMessage(""); setClassId(""); setQuizId(""); setType("general");
      loadData();
    } catch (err: any) { setError(err.message); }
    finally { setSending(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/teacher/notifications/${id}`, { method: "DELETE", headers: authHeaders });
      loadData();
    } catch {}
  };

  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
    catch { return d; }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center gap-2">
        <Bell size={18} className="text-indigo-600" />
        <h2 className="text-sm font-extrabold text-slate-800">إرسال إشعار للطلاب</h2>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 flex items-center gap-2">
          <Check size={14} /> تم إرسال الإشعار بنجاح
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">نوع الإشعار</label>
            <select value={type} onChange={(e) => setType(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
              <option value="general">إشعار عام</option>
              <option value="exam-reminder">تذكير بامتحان</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">المجموعة (اختياري - الكل إذا تركت)</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
              <option value="">جميع الطلاب</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {type === "exam-reminder" && (
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">الامتحان المرتبط</label>
            <select value={quizId} onChange={(e) => setQuizId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
              <option value="">اختر امتحاناً</option>
              {quizzes.map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="text-[10px] font-bold text-slate-500 block mb-1">عنوان الإشعار</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder={type === "exam-reminder" ? "تذكير: موعد الامتحان غداً" : "عنوان الإشعار"}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-500 block mb-1">الرسالة</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder={type === "exam-reminder" ? "تذكير طلابي الأعزاء، غداً موعد امتحان..." : "اكتب رسالتك هنا..."}
            rows={4} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs resize-none" />
        </div>

        <button onClick={handleSend} disabled={sending || !title.trim() || !message.trim()}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
          {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          إرسال الإشعار
        </button>
      </div>

      {/* Sent Notifications */}
      {notifications.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-700">الإشعارات المرسلة</h3>
          {notifications.map((n) => (
            <div key={n.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {n.type === "exam-reminder" ? <BookOpen size={12} className="text-amber-500" /> : <Bell size={12} className="text-indigo-500" />}
                  <span className="text-xs font-bold text-slate-800">{n.title}</span>
                  {n.type === "exam-reminder" && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-[9px] text-amber-600">تذكير</span>}
                </div>
                <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{n.message}</p>
                <div className="flex items-center gap-2 mt-1 text-[9px] text-slate-400">
                  <Clock size={9} /> {formatDate(n.created_at)}
                  {n.class_id && <span>· لمجموعة محددة</span>}
                </div>
              </div>
              <button onClick={() => handleDelete(n.id)} className="text-slate-300 hover:text-rose-500 cursor-pointer shrink-0">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
