import React, { useEffect, useState } from "react";
import { Eye, Loader2, AlertCircle, Search, User, GraduationCap, X, ArrowLeft } from "lucide-react";
import StudentDashboard from "../student/StudentDashboard";
import { decryptForTeacher, hasEncryptionKey } from "../../lib/crypto";

interface Student {
  id: string; name: string; teacher_encrypted_name?: string | null; email: string; class_name?: string; attempts_count?: number;
}

export default function StudentPreview({ onBack }: { onBack?: () => void }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);
  const [decryptedNames, setDecryptedNames] = useState<Record<string, string>>({});

  const token = localStorage.getItem("quiz_teacher_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const loadStudents = async () => {
    setLoading(true);
    try {
      const [studentsRes, classesRes] = await Promise.all([
        fetch("/api/teacher/students", { headers: authHeaders }),
        fetch("/api/teacher/classes", { headers: authHeaders }),
      ]);
      const studentsData = studentsRes.ok ? await studentsRes.json() : [];
      const classesData = classesRes.ok ? await classesRes.json() : [];
      const classMap = Object.fromEntries(classesData.map((c: any) => [c.id, c.name]));
      const mapped = studentsData.map((s: any) => ({ ...s, class_name: classMap[s.class_id] || "بدون مجموعة" }));
      setStudents(mapped);
      if (hasEncryptionKey()) {
        const map: Record<string, string> = {};
        for (const s of mapped) {
          if (s.teacher_encrypted_name) {
            try { map[s.id] = await decryptForTeacher(s.teacher_encrypted_name); } catch { map[s.id] = s.name; }
          }
        }
        setDecryptedNames(map);
      }
    } catch { setError("فشل تحميل الطلاب"); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadStudents(); }, []);

  const handlePreview = async (student: Student) => {
    setGenerating(student.id);
    setError(null);
    try {
      const res = await fetch(`/api/teacher/preview-student/${student.id}`, {
        method: "POST", headers: authHeaders,
      });
      if (!res.ok) throw new Error("فشل");
      const data = await res.json();
      setPreviewToken(data.token);
      setPreviewStudent(student);
    } catch { setError("فشل فتح معاينة الطالب"); }
    finally { setGenerating(null); }
  };

  const exitPreview = () => {
    setPreviewToken(null);
    setPreviewStudent(null);
  };

  // Inline preview mode — render the real StudentDashboard
  if (previewToken && previewStudent) {
    return (
      <div className="space-y-3" dir="rtl">
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={exitPreview}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer">
              <ArrowLeft size={16} />
            </button>
            <div>
              <h2 className="text-xs font-extrabold text-slate-800">معاينة: {decryptedNames[previewStudent.id] || previewStudent.name}</h2>
              <p className="text-[9px] text-amber-600 font-bold">وضع المعاينة — لا يمكن إجراء تغييرات</p>
            </div>
          </div>
          <button onClick={exitPreview}
            className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[10px] font-bold cursor-pointer hover:bg-rose-100">
            إنهاء المعاينة
          </button>
        </div>
        <StudentDashboard previewToken={previewToken} />
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-center gap-2">
        <Eye size={18} className="text-indigo-600" />
        <h2 className="text-sm font-extrabold text-slate-800">معاينة الطالب</h2>
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-xs text-amber-800 flex items-start gap-2">
        <AlertCircle size={14} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">معاينة حقيقية داخل المنصة</p>
          <p className="text-[10px] text-amber-600 mt-1">اختر أي طالب لترى المنصة تماماً كما يراها — الامتحانات، النتائج، المنتدى، كل شيء.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}

      <div className="relative">
        <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث عن طالب بالاسم أو البريد..."
          className="w-full px-8 py-2.5 rounded-xl border border-slate-200 text-xs bg-white" />
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>
      ) : (
        <div className="space-y-1.5">
          {students
            .filter((s) => {
              const q = search.toLowerCase();
              const displayName = (decryptedNames[s.id] || s.name).toLowerCase();
              return displayName.includes(q) || s.email.toLowerCase().includes(q);
            })
            .map((s) => (
              <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-indigo-200 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                    <User size={16} className="text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{decryptedNames[s.id] || s.name}</p>
                    <p className="text-[10px] text-slate-400">{s.email} · {s.class_name}</p>
                  </div>
                </div>
                <button onClick={() => handlePreview(s)} disabled={generating === s.id}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1">
                  {generating === s.id ? <Loader2 size={12} className="animate-spin" /> : <Eye size={12} />}
                  معاينة
                </button>
              </div>
            ))}
          {students.length > 0 && search && !students.some((s) => (decryptedNames[s.id] || s.name).toLowerCase().includes(search.toLowerCase())) && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <GraduationCap size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs text-slate-400 font-semibold">لا توجد نتائج للبحث</p>
            </div>
          )}
          {students.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <GraduationCap size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs text-slate-400 font-semibold">لا يوجد طلاب بعد. أضف طلاباً أولاً.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
