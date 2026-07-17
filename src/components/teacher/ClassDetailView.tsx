import React, { useEffect, useState } from "react";
import { ArrowRight, Plus, Loader2, BookOpen, Users, BarChart3, Trash2, GraduationCap, Sparkles, UserPlus, Clock, HelpCircle } from "lucide-react";
import CreateQuizHub from "../quiz/CreateQuizHub";

interface ClassItem {
  id: string; name: string; sections?: { id: string; name: string }[]; teacher_id?: string;
}

interface QuizItem {
  id: string; title: string; questions?: any[]; duration_minutes?: number;
}

interface StudentItem {
  id: string; name: string; email: string; class_id: string; teacher_encrypted_name?: string | null;
}

interface Assignment {
  id: string; class_id: string; section_id: string | null; quiz_id: string; quiz_title: string; class_name: string; section_name: string | null;
}

interface AttemptItem {
  id: string; quiz_id: string; quiz_title: string; student_name: string; score: number; total_questions: number; percentage: number; date_taken: string;
}

function authHeaders() {
  const token = localStorage.getItem("quiz_teacher_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

interface ClassDetailViewProps {
  classId: string;
  onBack: () => void;
  categories: any[];
  subcategories: any[];
}

export default function ClassDetailView({ classId, onBack, categories, subcategories }: ClassDetailViewProps) {
  const [cls, setCls] = useState<ClassItem | null>(null);
  const [allQuizzes, setAllQuizzes] = useState<QuizItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [allStudents, setAllStudents] = useState<StudentItem[]>([]);
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"quizzes" | "students" | "results">("quizzes");
  const [loading, setLoading] = useState(true);
  const [showCreateQuiz, setShowCreateQuiz] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newSectionName, setNewSectionName] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [cRes, qRes, aRes, sRes, attRes] = await Promise.all([
        fetch("/api/teacher/classes", { headers: authHeaders() }),
        fetch("/api/quizzes", { headers: authHeaders() }),
        fetch("/api/teacher/classes/assigned-quizzes", { headers: authHeaders() }),
        fetch("/api/teacher/students", { headers: authHeaders() }),
        fetch("/api/attempts", { headers: authHeaders() }),
      ]);
      const classes: ClassItem[] = await cRes.json();
      const found = classes.find((c) => c.id === classId);
      if (!found) { setError("الصف غير موجود"); setLoading(false); return; }
      setCls(found);
      setAllQuizzes(await qRes.json());
      setAllStudents(await sRes.json());
      setAttempts(await attRes.json());
      const allAssignments: Assignment[] = await aRes.json();
      setAssignments(allAssignments.filter((a) => a.class_id === classId));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleAddSection() {
    const name = newSectionName.trim();
    if (!name) return;
    try {
      const res = await fetch(`/api/teacher/classes/${classId}/sections`, {
        method: "POST", headers: authHeaders(), body: JSON.stringify({ name }),
      });
      if (!res.ok) { const err = await res.json(); alert(err.error || "فشل"); return; }
      const section = await res.json();
      setCls((prev) => prev ? { ...prev, sections: [...(prev.sections || []), section] } : prev);
      setNewSectionName("");
    } catch (e) { console.error(e); alert("خطأ في الاتصال"); }
  }

  async function handleDeleteSection(sectionId: string) {
    const confirmed = window.confirm("حذف هذه الشعبة؟");
    if (!confirmed) return;
    const res = await fetch(`/api/teacher/classes/${classId}/sections/${sectionId}`, {
      method: "DELETE", headers: authHeaders(),
    });
    if (res.ok) setCls((prev) => prev ? { ...prev, sections: (prev.sections || []).filter((s) => s.id !== sectionId) } : prev);
  }

  useEffect(() => { load(); }, [classId]);

  const sectionId = activeSection === "all" ? null : activeSection;

  const filteredQuizzes = allQuizzes.filter((q) =>
    assignments.some((a) => a.quiz_id === q.id && (sectionId ? a.section_id === sectionId : true))
  );

  const filteredStudents = allStudents.filter((s) => s.class_id === classId);
  const filteredAttempts = attempts.filter((a) =>
    assignments.some((as) => as.quiz_id === a.quiz_id && (sectionId ? as.section_id === sectionId : true))
  );

  async function handleCreateQuiz(quizData: { title: string; category_id: string; subcategory_id: string | null; duration_minutes: number; questions: any[] }) {
    try {
      const token = localStorage.getItem("quiz_teacher_token");
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: quizData.title,
          category_id: quizData.category_id,
          subcategory_id: quizData.subcategory_id,
          duration_minutes: quizData.duration_minutes,
          questions: quizData.questions,
          teacher_id: cls?.teacher_id,
        }),
      });
      const quiz = await res.json();
      if (!res.ok) throw new Error(quiz.error);

      // Auto-assign to this class/section
      await fetch("/api/teacher/classes/assign-quiz", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ class_id: classId, section_id: sectionId, quiz_id: quiz.id }),
      });

      setShowCreateQuiz(false);
      await load();
    } catch (e: any) {
      alert(e.message || "فشل إنشاء الامتحان");
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-indigo-600" size={28} /></div>;
  if (error || !cls) return <div className="text-center py-16 text-rose-600 text-sm">{error || "خطأ"}</div>;

  const sections = cls.sections || [];

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
        <button onClick={onBack} className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer">
          <ArrowRight size={16} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <GraduationCap className="text-indigo-500" size={22} />
            <span>{cls.name}</span>
          </h2>
        </div>
      </div>

      {/* Section pills */}
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={() => setActiveSection(null)} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${activeSection === null ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
          كل الشعب
        </button>
        {sections.map((sec) => (
          <div key={sec.id} className="flex items-center gap-1">
            <button onClick={() => setActiveSection(sec.id)} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${activeSection === sec.id ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {sec.name}
            </button>
            <button onClick={() => handleDeleteSection(sec.id)} className="p-1 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer" title="حذف الشعبة">
              <Trash2 size={12} />
            </button>
          </div>
        ))}
        {/* Add section inline */}
        <div className="flex items-center gap-1 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl px-2 py-1">
          <input value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddSection(); } }}
            placeholder="إضافة شعبة" className="w-16 text-[11px] text-slate-800 dark:text-slate-200 outline-none bg-transparent" />
          <button onClick={handleAddSection} disabled={!newSectionName.trim()} className="text-emerald-500 hover:text-emerald-600 disabled:text-slate-300 dark:disabled:text-slate-600 cursor-pointer">
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-2">
        <button onClick={() => setShowCreateQuiz(true)} className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer">
          <Sparkles size={14} />
          <span>إنشاء اختبار</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {(["quizzes", "students", "results"] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-t-xl text-xs font-bold cursor-pointer transition-all border-b-2 ${activeTab === tab ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {tab === "quizzes" && <BookOpen size={14} className="inline ml-1" />}
            {tab === "students" && <Users size={14} className="inline ml-1" />}
            {tab === "results" && <BarChart3 size={14} className="inline ml-1" />}
            {tab === "quizzes" && "الامتحانات"}
            {tab === "students" && "الطلاب"}
            {tab === "results" && "النتائج"}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "quizzes" && (
        <div className="space-y-3">
          {filteredQuizzes.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <BookOpen size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-sm text-slate-400 font-semibold">لا توجد امتحانات في هذا القسم</p>
              <p className="text-xs text-slate-300 mt-1">اضغط 'إنشاء اختبار' لإنشاء أول امتحان</p>
            </div>
          )}
          {filteredQuizzes.map((q) => {
            const atts = filteredAttempts.filter((a) => a.quiz_id === q.id);
            const avg = atts.length ? Math.round(atts.reduce((s, a) => s + a.percentage, 0) / atts.length) : 0;
            const qAssignments = assignments.filter((a) => a.quiz_id === q.id);
            return (
              <div key={q.id} className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-indigo-200 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{q.title}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1"><HelpCircle size={11} />{q.questions?.length || 0} أسئلة</span>
                      <span className="flex items-center gap-1"><Clock size={11} />{q.duration_minutes || 0} دقيقة</span>
                      <span className="flex items-center gap-1"><Users size={11} />{atts.length} طالب حل</span>
                      {atts.length > 0 && <span className="text-amber-600 font-bold">متوسط {avg}%</span>}
                    </p>
                  </div>
                  <button onClick={() => { if (window.confirm("هل تريد حذف هذا الامتحان؟")) fetch(`/api/quizzes/${q.id}`, { method: "DELETE", headers: authHeaders() }).then(() => load()); }}
                    className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                </div>
                {qAssignments.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {qAssignments.map((a) => (
                      <span key={a.id} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md text-[9px] font-bold">
                        {a.section_name || `كل الشعب`}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "students" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Users size={15} />
              <span>الطلاب المسجلون ({filteredStudents.length})</span>
            </h3>
          </div>
          {filteredStudents.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">لا يوجد طلاب في هذا الصف بعد</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredStudents.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{s.name}</p>
                    <p className="text-[10px] text-slate-400">{s.email}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "results" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <BarChart3 size={15} />
            <span>نتائج الامتحانات</span>
          </h3>
          {filteredAttempts.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">لا توجد نتائج بعد</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredAttempts.slice(0, 50).map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{a.quiz_title}</p>
                    <p className="text-[10px] text-slate-400">{a.student_name} · {new Date(a.date_taken).toLocaleDateString("ar-EG")}</p>
                  </div>
                  <span className={`text-xs font-bold ${a.percentage >= 70 ? "text-emerald-600" : a.percentage >= 50 ? "text-amber-600" : "text-rose-600"}`}>
                    {a.score}/{a.total_questions}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Quiz Modal */}
      {showCreateQuiz && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowCreateQuiz(false)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-extrabold text-slate-800">إنشاء اختبار جديد</h3>
              <button onClick={() => setShowCreateQuiz(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer text-xs">إلغاء</button>
            </div>
            <CreateQuizHub categories={categories} subcategories={subcategories} onCreateQuiz={handleCreateQuiz} onBackToHome={() => setShowCreateQuiz(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
