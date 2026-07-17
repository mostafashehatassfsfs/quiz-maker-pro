import React, { useEffect, useState } from "react";
import { Plus, X, Loader2, Layers, GraduationCap, ArrowLeft, BookOpen, Users } from "lucide-react";
import ClassDetailView from "./ClassDetailView";

interface ClassItem {
  id: string; name: string; sections?: { id: string; name: string }[]; teacher_id?: string;
}

function authHeaders() {
  const token = localStorage.getItem("quiz_teacher_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

interface ClassesManagerProps {
  categories: any[];
  subcategories: any[];
}

export default function ClassesManager({ categories, subcategories }: ClassesManagerProps) {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState("");
  const [sectionsInput, setSectionsInput] = useState("");
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [addingSection, setAddingSection] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    try {
      const [cRes, sRes, aRes] = await Promise.all([
        fetch("/api/teacher/classes", { headers: authHeaders() }),
        fetch("/api/teacher/students", { headers: authHeaders() }),
        fetch("/api/teacher/classes/assigned-quizzes", { headers: authHeaders() }),
      ]);
      if (cRes.ok) { const d = await cRes.json(); if (Array.isArray(d)) setClasses(d); }
      if (sRes.ok) { const d = await sRes.json(); if (Array.isArray(d)) setAllStudents(d); }
      if (aRes.ok) { const d = await aRes.json(); if (Array.isArray(d)) setAssignments(d); }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleCreateClass() {
    if (!className.trim()) return;
    const sections = sectionsInput.split(",").map((s) => s.trim()).filter(Boolean);
    await fetch("/api/teacher/classes", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: className.trim(), sections }),
    });
    setClassName("");
    setSectionsInput("");
    await load();
  }

  async function handleAddSection(classId: string) {
    const name = addingSection[classId]?.trim();
    if (!name) return;
    try {
      const res = await fetch(`/api/teacher/classes/${classId}/sections`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name }),
      });
      if (!res.ok) { const err = await res.json(); alert(err.error || "فشل إضافة الشعبة"); return; }
      const section = await res.json();
      setAddingSection((prev) => ({ ...prev, [classId]: "" }));
      setClasses((prev) => prev.map((c) => c.id === classId ? { ...c, sections: [...(c.sections || []), section] } : c));
    } catch (e) { console.error(e); alert("حدث خطأ في الاتصال"); }
  }

  async function handleDeleteSection(classId: string, sectionId: string) {
    await fetch(`/api/teacher/classes/${classId}/sections/${sectionId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    await load();
  }

  if (activeClassId) {
    return <ClassDetailView classId={activeClassId} onBack={() => setActiveClassId(null)} categories={categories} subcategories={subcategories} />;
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-indigo-600" size={28} /></div>;

  return (
    <div className="space-y-5" dir="rtl">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
          <GraduationCap className="text-indigo-500" size={22} />
          <span>الصفوف الدراسية</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">اختر صفاً للدخول وإدارة الامتحانات والطلاب والنتائج</p>
      </div>

      {/* Create class */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600">إنشاء صف جديد</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="اسم الصف (مثال: الصف العاشر)" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={sectionsInput} onChange={(e) => setSectionsInput(e.target.value)} placeholder="الشعب (مفصولة بفواصل، مثال: أ, ب, علمي)" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" />
        </div>
        <button onClick={handleCreateClass} className="flex items-center gap-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 cursor-pointer">
          <Plus size={14} />
          <span>إنشاء الصف</span>
        </button>
      </div>

      {/* Classes grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {classes.map((c) => {
          const studentCount = allStudents.filter((s) => s.class_id === c.id).length;
          const quizCount = assignments.filter((a) => a.class_id === c.id).length;
          return (
            <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-5 text-right hover:border-indigo-300 hover:shadow-md transition-all group">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center group-hover:bg-indigo-200 transition-colors">
                  <GraduationCap size={20} className="text-indigo-600" />
                </div>
                <button onClick={() => setActiveClassId(c.id)} className="flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-[10px] font-bold hover:bg-indigo-100 transition-all cursor-pointer">
                  <span>الدخول</span>
                  <ArrowLeft size={13} />
                </button>
              </div>
              <h3 className="text-base font-extrabold text-slate-800">{c.name}</h3>
              <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400">
                <span className="flex items-center gap-1"><Layers size={12} />{(c.sections || []).length} شعب</span>
                <span className="flex items-center gap-1"><BookOpen size={12} />{quizCount} امتحان</span>
                <span className="flex items-center gap-1"><Users size={12} />{studentCount} طالب</span>
              </div>
              {/* Sections with add/delete */}
              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                {(c.sections || []).map((sec) => (
                  <div key={sec.id} className="flex items-center gap-1 bg-slate-100 rounded-md px-2 py-0.5">
                    <span className="text-[9px] font-bold text-slate-600">{sec.name}</span>
                    <button onClick={(e) => { e.stopPropagation(); if (window.confirm(`حذف شعبة "${sec.name}"؟`)) handleDeleteSection(c.id, sec.id); }}
                      className="text-rose-400 hover:text-rose-600 cursor-pointer">
                      <X size={10} />
                    </button>
                  </div>
                ))}
                {/* Add section inline */}
                <div className="flex items-center gap-1">
                  <input
                    value={addingSection[c.id] || ""}
                    onChange={(e) => setAddingSection((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder="إضافة شعبة"
                    className="w-20 border border-slate-200 dark:border-slate-600 rounded-md px-1.5 py-0.5 text-[9px] text-slate-800 dark:text-slate-200 bg-transparent dark:bg-slate-700 outline-none focus:border-indigo-400"
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddSection(c.id); } }}
                  />
                  <button onClick={() => handleAddSection(c.id)} disabled={!addingSection[c.id]?.trim()}
                    className="text-emerald-500 hover:text-emerald-600 disabled:text-slate-300 dark:disabled:text-slate-600 cursor-pointer">
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {classes.length === 0 && (
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <GraduationCap size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm text-slate-400 font-semibold">لا توجد صفوف بعد</p>
            <p className="text-xs text-slate-300 mt-1">أنشئ أول صف دراسي للبدء</p>
          </div>
        )}
      </div>
    </div>
  );
}
