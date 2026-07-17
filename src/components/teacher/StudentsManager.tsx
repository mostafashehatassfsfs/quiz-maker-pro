import React, { useEffect, useState, useCallback } from "react";
import { Plus, Users, Copy, Check, Loader2, AlertCircle, Trash2, GraduationCap, CheckSquare, Square, Download } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { encryptForTeacher, decryptForTeacher, hasEncryptionKey } from "../../lib/crypto";

interface ClassItem {
  id: string;
  name: string;
}

interface StudentItem {
  id: string;
  name: string;
  teacher_encrypted_name?: string | null;
  email: string;
  class_id: string;
}

interface QuizItem {
  id: string;
  title: string;
  assigned_class_ids?: string[];
  questions?: any[];
}

export default function StudentsManager() {
  const { teacherUser } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newClassName, setNewClassName] = useState("");
  const [isAddingClass, setIsAddingClass] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [generatedCreds, setGeneratedCreds] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [decryptedNames, setDecryptedNames] = useState<Record<string, string>>({});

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

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      await authedFetch("/api/teacher/bootstrap", { method: "POST", body: JSON.stringify({}) });
      const [classesRes, studentsRes, quizzesRes] = await Promise.all([
        authedFetch("/api/teacher/classes"),
        authedFetch("/api/teacher/students"),
        authedFetch("/api/quizzes"),
      ]);
      const classesData = await classesRes.json();
      const studentsData = await studentsRes.json();
      const quizzesData = await quizzesRes.json();

      setClasses(classesData);
      setStudents(studentsData);
      setQuizzes(quizzesData);
      setSelectedClassId((prev) => prev || (classesData[0]?.id ?? null));
    } catch (err: any) {
      setError("حصل خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (teacherUser) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherUser]);

  useEffect(() => {
    async function decryptAll() {
      if (!hasEncryptionKey()) return;
      const map: Record<string, string> = {};
      for (const s of students) {
        if (s.teacher_encrypted_name) {
          try { map[s.id] = await decryptForTeacher(s.teacher_encrypted_name); } catch { map[s.id] = s.name; }
        }
      }
      setDecryptedNames(map);
    }
    decryptAll();
  }, [students]);

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setIsAddingClass(true);
    setError(null);
    try {
      const res = await authedFetch("/api/teacher/classes", {
        method: "POST",
        body: JSON.stringify({ name: newClassName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setClasses((prev) => [...prev, data]);
      setSelectedClassId(data.id);
      setNewClassName("");
    } catch (err: any) {
      setError(err.message || "فشل إنشاء المجموعة");
    } finally {
      setIsAddingClass(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentEmail.trim() || !selectedClassId) {
      setError("يجب اختيار مجموعة وكتابة اسم وبريد الطالب");
      return;
    }
    setIsAddingStudent(true);
    setError(null);
    try {
      const body: any = { name: studentName.trim(), email: studentEmail.trim(), class_id: selectedClassId };
      if (hasEncryptionKey()) {
        body.teacher_encrypted_name = await encryptForTeacher(studentName.trim());
      }
      const res = await authedFetch("/api/teacher/students", {
        method: "POST",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGeneratedCreds({ email: data.email, password: data.temp_password });
      setStudentName("");
      setStudentEmail("");
      await loadData();
    } catch (err: any) {
      setError(err.message || "فشل إنشاء حساب الطالب");
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الطالب؟ سيتم حذف حساب الدخول الخاص به نهائياً.")) return;
    try {
      await authedFetch(`/api/teacher/students/${id}`, { method: "DELETE" });
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } catch {
      alert("فشل حذف الطالب");
    }
  };

  const handleToggleQuizAssignment = async (quizId: string) => {
    if (!selectedClassId) return;
    const quiz = quizzes.find((q) => q.id === quizId);
    if (!quiz) return;

    const currentlyAssigned = quiz.assigned_class_ids || [];
    let newAssigned: string[];
    if (currentlyAssigned.includes(selectedClassId)) {
      newAssigned = currentlyAssigned.filter((id) => id !== selectedClassId);
    } else {
      newAssigned = [...currentlyAssigned, selectedClassId];
    }

    try {
      const res = await authedFetch(`/api/quizzes/${quizId}/sharing`, {
        method: "PATCH",
        body: JSON.stringify({ assigned_class_ids: newAssigned }),
      });
      if (!res.ok) throw new Error();
      const updatedQuiz = await res.json();
      setQuizzes((prev) => prev.map((q) => (q.id === quizId ? updatedQuiz : q)));
    } catch {
      setError("فشل تحديث إسناد الامتحان للمجموعة");
    }
  };

  const copyCreds = () => {
    if (!generatedCreds) return;
    navigator.clipboard.writeText(`الإيميل: ${generatedCreds.email}\nكلمة المرور: ${generatedCreds.password}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const studentsInClass = students.filter((s) => s.class_id === selectedClassId);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Users className="text-indigo-500" size={22} />
            <span>الصفوف والطلاب</span>
          </h2>
          <p className="text-xs text-slate-500 font-bold mt-1">أنشئ مجموعاتك، أضف طلابك، وأسند امتحاناتك وموادك مباشرة</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Groups / Classes */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <h3 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
            <GraduationCap size={15} className="text-indigo-500" />
            <span>المجموعات / الصفوف الدراسية</span>
          </h3>
          <div className="space-y-2 max-h-[350px] overflow-y-auto">
            {classes.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedClassId(c.id)}
                className={`w-full text-right px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  selectedClassId === c.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {c.name}
              </button>
            ))}
            {classes.length === 0 && <p className="text-xs text-slate-400">لم تقم بإنشاء أي مجموعة بعد</p>}
          </div>
          <form onSubmit={handleAddClass} className="flex gap-2 pt-2 border-t border-slate-100">
            <input
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="اسم مجموعة جديدة"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={isAddingClass}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
            >
              <Plus size={14} />
            </button>
          </form>
        </div>

        {/* Right Column: Students & Quiz Assignments */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Students list */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5 justify-between">
              <span>الطلاب {selectedClassId ? `(${studentsInClass.length})` : ""}</span>
              <span className="text-[10px] text-slate-400">إدارة حسابات الدخول</span>
            </h3>

            {!selectedClassId ? (
              <p className="text-xs text-slate-400">اختر أو أنشئ مجموعة أولاً</p>
            ) : (
              <>
                <form onSubmit={handleAddStudent} className="space-y-2">
                  <input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="اسم الطالب"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500"
                  />
                  <input
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="إيميل الطالب"
                    type="email"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-hidden focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={isAddingStudent}
                    className="w-full px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1 shadow-xs"
                  >
                    {isAddingStudent ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />}
                    <span>إضافة طالب</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-100 max-h-[250px] overflow-y-auto">
                  {studentsInClass.map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-800">{decryptedNames[s.id] || s.name}</p>
                        <p className="text-[10px] text-slate-400">{s.email}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteStudent(s.id)}
                        className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                  {studentsInClass.length === 0 && (
                    <p className="text-xs text-slate-400 py-4 text-center">لا يوجد طلاب في هذه المجموعة بعد</p>
                  )}
                </div>

                {studentsInClass.length > 0 && (
                  <button
                    onClick={async () => {
                      const BOM = "\uFEFF";
                      const rows = [["الاسم", "الإيميل", "الصف"]];
                      const clsName = classes.find((c) => c.id === selectedClassId)?.name || "";
                      for (const s of studentsInClass) {
                        const displayName = decryptedNames[s.id] || s.name;
                        rows.push([displayName, s.email, clsName]);
                      }
                      const csv = BOM + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a"); a.href = url; a.download = `students_${clsName || "all"}.csv`; a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-bold hover:bg-emerald-100 transition-all cursor-pointer"
                  >
                    <Download size={13} />
                    <span>تصدير Excel</span>
                  </button>
                )}
              </>
            )}
          </div>

          {/* Quizzes Assignment Column */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
              <CheckSquare size={15} className="text-indigo-500" />
              <span>الامتحانات المسندة لهذه المجموعة</span>
            </h3>

            {!selectedClassId ? (
              <p className="text-xs text-slate-400">اختر صفاً لرؤية الامتحانات المسندة إليه</p>
            ) : (
              <>
                <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">
                  حدد الامتحانات التي تريد تمكين طلاب هذه المجموعة من دخولها وحلها. سيتم نشرها لهم فوراً.
                </p>
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto pt-2">
                  {quizzes.map((q) => {
                    const isAssigned = (q.assigned_class_ids || []).includes(selectedClassId);
                    return (
                      <button
                        key={q.id}
                        onClick={() => handleToggleQuizAssignment(q.id)}
                        className={`w-full text-right px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer hover:bg-slate-50 ${
                          isAssigned
                            ? "border-indigo-100 bg-indigo-50/50 text-indigo-900"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        <div className="flex flex-col items-start">
                          <span>{q.title}</span>
                          <span className="text-[10px] text-slate-400 mt-0.5">({q.questions?.length || 0} سؤال)</span>
                        </div>
                        <div>
                          {isAssigned ? (
                            <CheckSquare size={16} className="text-indigo-600" />
                          ) : (
                            <Square size={16} className="text-slate-300" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                  {quizzes.length === 0 && (
                    <p className="text-xs text-slate-400 py-6 text-center">لا توجد امتحانات متاحة للإسناد بعد</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {generatedCreds && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 text-center animate-in fade-in zoom-in-95 duration-150 shadow-2xl">
            <h3 className="font-bold text-slate-800">تم إنشاء حساب الطالب ✅</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              انسخ البيانات التالية وأرسلها للطالب — لن تظهر مجدداً بعد إغلاق هذه النافذة.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-right space-y-1.5" dir="ltr">
              <p className="text-xs font-mono text-slate-700">Email: {generatedCreds.email}</p>
              <p className="text-xs font-mono text-slate-700">Password: {generatedCreds.password}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={copyCreds}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "تم النسخ" : "نسخ البيانات"}</span>
              </button>
              <button
                onClick={() => setGeneratedCreds(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
