import React, { useEffect, useState } from "react";
import { BookOpen, CheckCircle, Loader2, Trash2, GraduationCap, Users, Filter, X } from "lucide-react";

interface ClassItem {
  id: string;
  name: string;
  sections?: { id: string; name: string }[];
}

interface QuizItem {
  id: string;
  title: string;
}

interface Assignment {
  id: string;
  class_id: string;
  section_id: string | null;
  quiz_id: string;
  class_name: string;
  section_name: string | null;
  quiz_title: string;
}

function authHeaders() {
  const token = localStorage.getItem("quiz_teacher_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function ExamAssignments() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [filterClassId, setFilterClassId] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [cRes, qRes, aRes] = await Promise.all([
        fetch("/api/teacher/classes", { headers: authHeaders() }),
        fetch("/api/quizzes", { headers: authHeaders() }),
        fetch("/api/teacher/classes/assigned-quizzes", { headers: authHeaders() }),
      ]);
      setClasses(await cRes.json());
      setQuizzes(await qRes.json());
      setAssignments(await aRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleAssign() {
    if (!selectedClassId || !selectedQuizId) {
      setMessage({ type: "error", text: "يرجى اختيار الصف والامتحان" });
      return;
    }
    try {
      const res = await fetch("/api/teacher/classes/assign-quiz", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ class_id: selectedClassId, section_id: selectedSectionId || null, quiz_id: selectedQuizId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ type: "success", text: `تم إسناد "${data.quiz_title}" إلى ${data.class_name}${data.section_name ? ` - شعبة ${data.section_name}` : ""}` });
      setSelectedClassId("");
      setSelectedSectionId("");
      setSelectedQuizId("");
      await load();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "فشل الإسناد" });
    }
  }

  async function handleDeleteAssignment(id: string) {
    try {
      await fetch(`/api/teacher/classes/assigned-quizzes/${id}`, { method: "DELETE", headers: authHeaders() });
      await load();
    } catch (e) {
      console.error(e);
    }
  }

  const filteredAssignments = filterClassId
    ? assignments.filter((a) => a.class_id === filterClassId)
    : assignments;

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
          <BookOpen className="text-indigo-500" size={22} />
          <span>إسناد الامتحانات</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">إسناد أي امتحان لأي صف أو شعبة</p>
      </div>

      {message && (
        <div className={`px-4 py-3 rounded-xl text-xs font-bold ${
          message.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"
        }`}>
          {message.text}
        </div>
      )}

      {/* Assign form */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <GraduationCap size={15} />
          <span>إسناد جديد</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">الامتحان</label>
            <select
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            >
              <option value="">اختر الامتحان</option>
              {quizzes.map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">الصف</label>
            <select
              value={selectedClassId}
              onChange={(e) => { setSelectedClassId(e.target.value); setSelectedSectionId(""); }}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
            >
              <option value="">اختر الصف</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">الشعبة (اختياري)</label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
              disabled={!selectedClassId}
            >
              <option value="">كل الشعب</option>
              {(selectedClass?.sections || []).map((sec) => (
                <option key={sec.id} value={sec.id}>{sec.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleAssign}
          disabled={!selectedClassId || !selectedQuizId}
          className="flex items-center gap-1 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all cursor-pointer"
        >
          <CheckCircle size={14} />
          <span>إسناد الامتحان</span>
        </button>
      </div>

      {/* Assigned list */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Users size={15} />
            <span>الامتحانات المسندة ({assignments.length})</span>
          </h3>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <Filter size={13} className="text-slate-400" />
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="">كل الصفوف</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {filterClassId && (
              <button onClick={() => setFilterClassId("")} className="text-rose-400 hover:text-rose-600 cursor-pointer">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {filteredAssignments.length === 0 && (
          <p className="text-xs text-slate-400 py-4 text-center">
            {assignments.length === 0 ? "لا توجد امتحانات مسندة بعد" : "لا توجد امتحانات مسندة لهذا الصف"}
          </p>
        )}

        <div className="space-y-2">
          {filteredAssignments.map((a) => (
            <div key={a.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <BookOpen size={16} className="text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{a.quiz_title}</p>
                  <p className="text-[10px] text-slate-400">
                    {a.class_name}
                    {a.section_name ? ` - شعبة ${a.section_name}` : ""}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { if (window.confirm("هل تريد حذف هذا الإسناد؟")) handleDeleteAssignment(a.id); }}
                className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                title="حذف الإسناد"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
