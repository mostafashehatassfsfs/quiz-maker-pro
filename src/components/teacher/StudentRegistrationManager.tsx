import React, { useEffect, useState } from "react";
import { UserPlus, Loader2, CheckCircle, XCircle, Users, Trash2, Download } from "lucide-react";
import { encryptForTeacher, decryptForTeacher, hasEncryptionKey, getEncryptionKeyId } from "../../lib/crypto";

interface ClassItem {
  id: string;
  name: string;
  sections?: { id: string; name: string }[];
}

interface PendingReg {
  id: string;
  name: string;
  teacher_encrypted_name?: string | null;
  email: string;
  class_id: string;
  section_id?: string | null;
  status: string;
  created_at: string;
}

function authHeaders() {
  const token = localStorage.getItem("quiz_teacher_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function StudentRegistrationManager() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [registrations, setRegistrations] = useState<PendingReg[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentsText, setStudentsText] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [decryptedNames, setDecryptedNames] = useState<Record<string, string>>({});

  async function decryptNames(regs: PendingReg[]) {
    if (!hasEncryptionKey()) return;
    const map: Record<string, string> = {};
    for (const r of regs) {
      if (r.teacher_encrypted_name) {
        try { map[r.id] = await decryptForTeacher(r.teacher_encrypted_name); } catch { map[r.id] = r.name; }
      }
    }
    setDecryptedNames(map);
  }

  async function load() {
    setLoading(true);
    try {
      const [cRes, rRes] = await Promise.all([
        fetch("/api/teacher/classes", { headers: authHeaders() }),
        fetch("/api/teacher/student-registrations", { headers: authHeaders() }),
      ]);
      const regs: PendingReg[] = await rRes.json();
      setClasses(await cRes.json());
      setRegistrations(regs);
      await decryptNames(regs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleBulkAdd() {
    if (!studentsText.trim() || !selectedClassId) {
      setMessage({ type: "error", text: "يرجى إدخال الطلاب واختيار الصف" });
      return;
    }
    const lines = studentsText.split("\n").filter(Boolean);
    const students = await Promise.all(lines.map(async (line) => {
      const parts = line.split(",").map((p) => p.trim());
      const name = parts[0] || "";
      const email = parts[1] || "";
      if (!name || !email) return null;
      const entry: any = { name, email };
      if (hasEncryptionKey()) {
        entry.teacher_encrypted_name = await encryptForTeacher(name);
      }
      return entry;
    }));
    const filtered = students.filter(Boolean);
    if (filtered.length === 0) {
      setMessage({ type: "error", text: "لم يتم العثور على بيانات طلاب صالحة. استخدم التنسيق: الاسم, الإيميل" });
      return;
    }

    try {
      const res = await fetch("/api/teacher/student-registrations", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ students: filtered, class_id: selectedClassId, section_id: selectedSectionId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ type: "success", text: `تم إنشاء ${data.created} تسجيل بنجاح` });
      setStudentsText("");
      await load();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message || "خطأ في إنشاء التسجيلات" });
    }
  }

  async function handleApprove(id: string) {
    try {
      const plainName = decryptedNames[id];
      const body: any = {};
      if (plainName) body.plain_name = plainName;
      const res = await fetch(`/api/teacher/student-registrations/${id}/approve`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ type: "success", text: "تمت الموافقة على التسجيل وإرسال بيانات الدخول" });
      await load();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message });
    }
  }

  async function handleReject(id: string) {
    try {
      await fetch(`/api/teacher/student-registrations/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      setMessage({ type: "success", text: "تم حذف التسجيل" });
      await load();
    } catch (e: any) {
      setMessage({ type: "error", text: e.message });
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" size={28} />
      </div>
    );
  }

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
          <UserPlus className="text-indigo-500" size={22} />
          <span>تسجيل الطلاب</span>
        </h2>
      </div>

      {message && (
        <div className={`px-4 py-3 rounded-xl text-xs font-bold ${
          message.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"
        }`}>
          {message.text}
        </div>
      )}

      {/* Bulk add */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600">إضافة طلاب جدد</h3>
        <p className="text-[10px] text-slate-400">أدخل طالباً واحداً في كل سطر بالتنسيق: الاسم, الإيميل</p>
        <textarea
          value={studentsText}
          onChange={(e) => setStudentsText(e.target.value)}
          placeholder="أحمد, ahmed@example.com&#10;محمد, mohamed@example.com&#10;سارة, sara@example.com"
          rows={5}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <select
          value={selectedClassId}
          onChange={(e) => { setSelectedClassId(e.target.value); setSelectedSectionId(""); }}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">اختر الصف</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {selectedClass && selectedClass.sections && selectedClass.sections.length > 0 && (
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">كل الشعب</option>
            {selectedClass.sections.map((sec) => (
              <option key={sec.id} value={sec.id}>{sec.name}</option>
            ))}
          </select>
        )}
        <button
          onClick={handleBulkAdd}
          className="flex items-center gap-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 cursor-pointer"
        >
          <UserPlus size={14} />
          <span>إضافة الطلاب</span>
        </button>
      </div>

      {/* Pending registrations */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
        <h3 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <Users size={15} />
          <span>التسجيلات المعلقة ({registrations.length})</span>
        </h3>
        {registrations.length === 0 && <p className="text-xs text-slate-400">لا توجد تسجيلات معلقة</p>}
        {registrations.map((r) => {
          const displayName = decryptedNames[r.id] || r.name;
          return (
          <div key={r.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
            <div>
              <p className="text-xs font-bold text-slate-800">
                {displayName} — {r.email}
              </p>
              <p className="text-[10px] text-slate-400">
                {classes.find((c) => c.id === r.class_id)?.name || r.class_id}
                {r.section_id && selectedClass?.sections?.find((s) => s.id === r.section_id) ? ` - شعبة ${selectedClass.sections.find((s) => s.id === r.section_id)?.name}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleApprove(r.id)}
                className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                <CheckCircle size={13} />
                <span>قبول</span>
              </button>
              <button
                onClick={() => { if (window.confirm("هل تريد حذف هذا التسجيل؟")) handleReject(r.id); }}
                className="flex items-center gap-1 text-[10px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>حذف</span>
              </button>
            </div>
          </div>);
        })}
        {registrations.length > 0 && (
          <button
            onClick={async () => {
              const BOM = "\uFEFF";
              const rows = [["الاسم", "الإيميل", "الصف", "الشعبة"]];
              for (const r of registrations) {
                const displayName = decryptedNames[r.id] || r.name;
                const clsName = classes.find((c) => c.id === r.class_id)?.name || r.class_id;
                const secName = r.section_id && selectedClass?.sections?.find((s) => s.id === r.section_id)?.name || "";
                rows.push([displayName, r.email, clsName, secName]);
              }
              const csv = BOM + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
              const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = "pending_registrations.csv"; a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-bold hover:bg-emerald-100 transition-all cursor-pointer"
          >
            <Download size={13} />
            <span>تصدير Excel</span>
          </button>
        )}
      </div>
    </div>
  );
}
