import React, { useEffect, useState } from "react";
import {
  Users, CreditCard, ShieldAlert, BadgePercent, Check, X, Trash2, Edit,
  Loader2, Save, Gift, CheckCircle, BookOpen, Search, Megaphone,
  Database, Plus, Eye, EyeOff, Image, Settings2, ToggleLeft, ArrowUpDown,
  BarChart3, Copy
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAdminPolling } from "../../hooks/useAdminPolling";
import DataTab from "./tabs/DataTab";
import BroadcastTab from "./tabs/BroadcastTab";
import ProvidersManager from "./ProvidersManager";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

interface Teacher {
  id: string; name: string; email: string; subscription_status: string;
  subscription_plan: string; subscription_expires_at: string | null;
  token_balance?: number; quizzes_count?: number; students_count?: number;
}

interface DemoRequest {
  id: string; teacher_id?: string; teacher_name?: string; teacher_email?: string;
  name?: string; email?: string; source?: string; type: "demo" | "payment";
  status: "pending" | "approved" | "rejected";
  phone?: string; amount?: number; plan_id?: string; created_at: string; message?: string;
}

interface Plan {
  id: string; name: string; price: number; tokens_included: number;
  duration_value: number; duration_unit: string; duration_days: number;
  max_quizzes: number; max_questions: number; sort_order: number;
  is_active: boolean; is_visible: boolean; description?: string; image_url?: string;
}

interface FeatureConfig {
  key: string;
  label_ar: string;
  label_en: string;
  enabled: boolean;
  group: "teacher" | "student" | "admin" | "system";
}

type AdminTab = "overview" | "requests" | "teachers" | "students" | "pricing" | "features" | "appearance" | "content" | "data" | "broadcast" | "providers";

export default function AdminPortalView() {
  const { teacherUser } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [requests, setRequests] = useState<DemoRequest[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [features, setFeatures] = useState<FeatureConfig[]>([]);

  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [editPlan, setEditPlan] = useState("");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editTokenBalance, setEditTokenBalance] = useState(0);

  const [impersonateToken, setImpersonateToken] = useState<string | null>(null);

  const [appearance, setAppearance] = useState<Record<string, any>>({});

  const { data: stats, loading: statsLoading } = useAdminPolling({
    fetcher: async () => fetch("/api/admin/stats", { headers: { Authorization: `Bearer ${await teacherUser?.getIdToken()}` } }).then(r => r.json()),
    interval: 30000,
    enabled: activeTab === "overview",
  });

  async function authedFetch(url: string, options: RequestInit = {}) {
    const token = await teacherUser?.getIdToken();
    return fetch(url, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
  }

  const loadData = async () => {
    setLoading(true); setError(null);
    try {
      const [reqRes, teachRes, studRes, planRes, purchaseRes, classRes, featRes, appRes] = await Promise.all([
        authedFetch("/api/admin/demo-requests"),
        authedFetch("/api/admin/teachers"),
        authedFetch("/api/admin/students"),
        authedFetch("/api/admin/plans"),
        authedFetch("/api/admin/package-purchases"),
        authedFetch("/api/admin/classes"),
        authedFetch("/api/admin/settings"),
        authedFetch("/api/admin/settings"),
      ]);
      setRequests(await reqRes.json());
      setTeachers(await teachRes.json());
      setStudents(await studRes.json());
      setPlans(await planRes.json());
      setPurchases(await purchaseRes.json());
      try { setClasses(await classRes.json()); } catch { setClasses([]); }

      const allSettings = await featRes.json();
      const featSettings = allSettings.filter((s: any) => s.key.startsWith("feature_"));
      const appSettings = allSettings.filter((s: any) => s.key.startsWith("appearance_") || s.key === "gemini_api_key");

      const defaultFeatures: FeatureConfig[] = [
        { key: "feature_teacher_dashboard", label_ar: "لوحة تحكم المعلم", label_en: "Teacher Dashboard", enabled: true, group: "teacher" },
        { key: "feature_create_quiz", label_ar: "إنشاء امتحانات", label_en: "Create Quizzes", enabled: true, group: "teacher" },
        { key: "feature_students_manager", label_ar: "إدارة الطلاب", label_en: "Students Manager", enabled: true, group: "teacher" },
        { key: "feature_enrollment", label_ar: "روابط التسجيل", label_en: "Enrollment Links", enabled: true, group: "teacher" },
        { key: "feature_leaderboard", label_ar: "لوحة الأوائل", label_en: "Leaderboard", enabled: true, group: "teacher" },
        { key: "feature_history", label_ar: "سجل المحاولات", label_en: "Attempt History", enabled: true, group: "teacher" },
        { key: "feature_subscriptions", label_ar: "باقات الاشتراك", label_en: "Subscriptions", enabled: true, group: "teacher" },
        { key: "feature_import", label_ar: "استيراد امتحان", label_en: "Import Quizzes", enabled: true, group: "teacher" },
        { key: "feature_student_portal", label_ar: "بوابة الطالب", label_en: "Student Portal", enabled: true, group: "student" },
        { key: "feature_public_join", label_ar: "انضمام عام", label_en: "Public Join", enabled: true, group: "system" },
      ];
      setFeatures(defaultFeatures.map(f => {
        const saved = featSettings.find((s: any) => s.key === f.key);
        return saved ? { ...f, enabled: saved.value === true || saved.value === "true" } : f;
      }));

      const defaultAppearance: Record<string, any> = {
        appearance_primary_color: "#2563EB",
        appearance_secondary_color: "#1E40AF",
        appearance_font_family: "Inter",
        appearance_logo_text_ar: "Quiz Maker",
        appearance_logo_text_en: "Quiz Maker",
        gemini_api_key: "",
      };
      const merged: Record<string, any> = { ...defaultAppearance };
      appSettings.forEach((s: any) => { merged[s.key] = s.value; });
      setAppearance(merged);
    } catch { setError("فشل تحميل البيانات"); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (teacherUser) loadData(); }, [teacherUser]);

  const saveSetting = async (key: string, value: any) => {
    await authedFetch("/api/admin/settings", { method: "PUT", body: JSON.stringify({ key, value }) });
  };

  const handleToggleFeature = async (feat: FeatureConfig) => {
    setActionLoading(feat.key);
    const newEnabled = !feat.enabled;
    setFeatures(prev => prev.map(f => f.key === feat.key ? { ...f, enabled: newEnabled } : f));
    await saveSetting(feat.key, newEnabled);
    setSuccess(`${feat.label_ar}: ${newEnabled ? "مفعل ✅" : "معطل ❌"}`);
    setActionLoading(null);
  };

  const handleAppearanceChange = async (key: string, value: any) => {
    setAppearance(prev => ({ ...prev, [key]: value }));
    await saveSetting(key, value);
  };

  const handleApproveRequest = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await authedFetch(`/api/admin/demo-requests/${id}/approve`, { method: "POST" });
      if (!res.ok) throw new Error();
      setSuccess("تمت الموافقة على الطلب!");
      await loadData();
    } catch { setError("فشل الموافقة"); }
    finally { setActionLoading(null); }
  };

  const handleRejectRequest = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await authedFetch(`/api/admin/demo-requests/${id}/reject`, { method: "POST" });
      if (!res.ok) throw new Error();
      setSuccess("تم رفض الطلب.");
      await loadData();
    } catch { setError("فشل الرفض"); }
    finally { setActionLoading(null); }
  };

  const handleSaveTeacherEdit = async (teacherId: string) => {
    setActionLoading(teacherId);
    try {
      const res = await authedFetch(`/api/admin/teachers/${teacherId}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editName, email: editEmail, subscription_status: editStatus, subscription_plan: editPlan, token_balance: editTokenBalance })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التحديث");
      setSuccess("تم تحديث المعلم!");
      setEditingTeacherId(null);
      await loadData();
    } catch (err: any) { setError(err.message || "فشل التحديث"); }
    finally { setActionLoading(null); }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    if (!window.confirm("هل تريد حذف هذا المعلم بالكامل؟")) return;
    setActionLoading(teacherId);
    try {
      const res = await authedFetch(`/api/admin/teachers/${teacherId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSuccess("تم حذف المعلم.");
      await loadData();
    } catch { setError("فشل الحذف"); }
    finally { setActionLoading(null); }
  };

  const handleDeleteStudent = async (studentId: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا الطالب؟")) return;
    setActionLoading(studentId);
    try {
      const res = await authedFetch(`/api/admin/students/${studentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSuccess("تم حذف الطالب.");
      setStudents(prev => prev.filter(s => s.id !== studentId));
    } catch { setError("فشل حذف الطالب"); }
    finally { setActionLoading(null); }
  };

  const handleImpersonateStudent = async (studentId: string, studentName: string) => {
    if (!window.confirm(`هل تريد الدخول كطالب "${studentName}" لتجربة المنصة؟`)) return;
    setActionLoading(`imp-${studentId}`);
    try {
      const res = await authedFetch("/api/admin/impersonate-student", {
        method: "POST",
        body: JSON.stringify({ student_id: studentId }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setImpersonateToken(data.token);
      setSuccess(`تم إنشاء جلسة تجربة للطالب ${studentName}. يمكنك فتح الرابط في نافذة متصفح جديدة.`);
    } catch { setError("فشل إنشاء جلسة التجربة"); }
    finally { setActionLoading(null); }
  };

  const handleUpdatePlans = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading("plans");
    try {
      const res = await authedFetch("/api/admin/plans", { method: "PUT", body: JSON.stringify({ plans }) });
      if (!res.ok) throw new Error();
      setSuccess("تم حفظ الباقات بنجاح!");
    } catch { setError("فشل التحديث"); }
    finally { setActionLoading(null); }
  };

  const handlePlanFieldChange = (id: string, field: string, val: any) => {
    setPlans(prev => prev.map(p => p.id === id ? { ...p, [field]: val } : p));
  };

  const handleAddPlan = () => {
    setPlans(prev => [...prev, {
      id: `plan-${Date.now()}`, name: "باقة جديدة", price: 0, tokens_included: 0,
      duration_value: 1, duration_unit: "month", duration_days: 30,
      max_quizzes: 10, max_questions: 100, sort_order: prev.length,
      is_active: true, is_visible: true, description: "", image_url: ""
    }]);
  };

  const handleRemovePlan = (id: string) => setPlans(prev => prev.filter(p => p.id !== id));

  const attemptsChartData = stats?.attempts?.by_day
    ? Object.entries(stats.attempts.by_day).map(([date, count]) => ({ date: date.slice(5), attempts: count })) : [];

  const userGrowthData = stats?.teachers?.new_by_day
    ? Object.entries(stats.teachers.new_by_day).map(([date, teachers]) => ({ date: date.slice(5), معلمون: teachers, طلاب: stats.students?.new_by_day?.[date] || 0 })) : [];

  const revenueData = stats?.revenue?.by_month
    ? Object.entries(stats.revenue.by_month).map(([month, amount]) => ({ month, الإيرادات: amount })) : [];

  const subDistData = stats?.subscription_dist
    ? [{ name: "نشط", value: stats.subscription_dist.active }, { name: "تجريبي", value: stats.subscription_dist.trial }, { name: "منتهي", value: stats.subscription_dist.expired }] : [];

  const showSuccess = (msg: string) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };
  const showError = (msg: string) => { setError(msg); setTimeout(() => setError(null), 3000); };

  const tabs: { id: AdminTab; label_ar: string; label_en: string; icon: any }[] = [
    { id: "overview", label_ar: "نظرة عامة", label_en: "Overview", icon: BarChart3 },
    { id: "requests", label_ar: "طلبات التفعيل", label_en: "Activation Requests", icon: Gift },
    { id: "teachers", label_ar: "المعلمون", label_en: "Teachers", icon: Users },
    { id: "students", label_ar: "الطلاب", label_en: "Students", icon: Users },
    { id: "pricing", label_ar: "الباقات", label_en: "Pricing", icon: BadgePercent },
    { id: "features", label_ar: "المميزات", label_en: "Features", icon: ToggleLeft },
    { id: "appearance", label_ar: "الإعدادات", label_en: "Settings", icon: Settings2 },
    { id: "content", label_ar: "المحتوى", label_en: "Content", icon: BookOpen },
    { id: "data", label_ar: "البيانات", label_en: "Data", icon: Database },
    { id: "broadcast", label_ar: "الإعلانات", label_en: "Broadcast", icon: Megaphone },
    { id: "providers", label_ar: "مزودي الخدمة", label_en: "Providers", icon: ShieldAlert },
  ];

  if (loading && activeTab !== "overview") {
    return <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>;
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-gray-800 flex items-center gap-2">
            <ShieldAlert className="text-indigo-600" size={24} />
            <span>بوابة الإدارة الشاملة</span>
          </h2>
          <p className="text-xs text-gray-500 font-bold mt-1">تحكم كامل بكل خيارات المنصة</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs flex items-center gap-2 font-bold">
          <ShieldAlert size={15} /><span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl text-xs flex items-center gap-2 font-bold">
          <CheckCircle size={15} /><span>{success}</span>
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex flex-wrap border-b border-gray-100 pb-3 gap-2">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-all ${activeTab === tab.id ? "bg-indigo-600 text-white shadow-xs" : "text-gray-500 hover:bg-gray-50"}`}>
            <tab.icon size={14} /><span>{tab.label_ar}</span>
          </button>
        ))}
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {activeTab === "overview" && stats && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: "إجمالي المعلمين", value: stats.teachers?.total ?? 0, sub: `نشط: ${stats.teachers?.active ?? 0}` },
              { label: "إجمالي الطلاب", value: stats.students?.total ?? 0, sub: `جدد: ${stats.students?.new_last_30 ?? 0}` },
              { label: "الاختبارات", value: stats.quizzes?.total ?? 0, sub: `${stats.quizzes?.total_questions ?? 0} سؤال` },
              { label: "الإيرادات", value: `${stats.revenue?.total ?? 0} ج.م`, sub: `هذا الشهر: ${stats.revenue?.this_month ?? 0}` },
            ].map((kpi, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-2xl p-5 text-center">
                <p className="text-[10px] font-extrabold text-gray-400">{kpi.label}</p>
                <p className="mt-2 text-3xl font-extrabold text-gray-800">{kpi.value}</p>
                <p className="text-[11px] text-gray-500 mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <h3 className="text-xs font-extrabold text-gray-700 mb-3">نمو المستخدمين (آخر 30 يوم)</h3>
              {userGrowthData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={userGrowthData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="معلم" stackId="1" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                    <Area type="monotone" dataKey="students" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="h-[200px] flex items-center justify-center text-gray-400 text-xs">لا توجد بيانات</div>}
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <h3 className="text-xs font-extrabold text-gray-700 mb-3">المحاولات اليومية</h3>
              {attemptsChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={attemptsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="attempts" stroke="#8b5cf6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <div className="h-[200px] flex items-center justify-center text-gray-400 text-xs">لا توجد بيانات</div>}
            </div>
          </div>
        </div>
      )}

      {activeTab === "overview" && !stats && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-indigo-600" size={32} />
        </div>
      )}

      {/* ===== REQUESTS TAB ===== */}
      {activeTab === "requests" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-gray-700">طلبات التفعيل والتحويلات</h3>
          <div className="divide-y divide-gray-100">
            {requests.map(r => (
              <div key={r.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-gray-800">{r.name || r.teacher_name}</span>
                    <span className="text-[10px] text-gray-400">({r.email || r.teacher_email})</span>
                    {r.phone && <span className="text-[10px] text-gray-400">· {r.phone}</span>}
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold ${r.source === "public" ? "bg-purple-50 text-purple-700" : r.type === "demo" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                      {r.source === "public" ? "حجز تجربة" : r.type === "demo" ? "طلب ديمو" : "تحويل"}
                    </span>
                  </div>
                  {r.message && <p className="text-[9px] text-gray-500 mt-0.5">"{r.message}"</p>}
                  <p className="text-[9px] text-gray-400">{new Date(r.created_at).toLocaleString("ar-EG")}</p>
                </div>
                <div className="flex items-center gap-2 self-start md:self-auto">
                  {r.status === "pending" ? (
                    <>
                      <button onClick={() => handleApproveRequest(r.id)} disabled={actionLoading !== null}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40">
                        {actionLoading === r.id ? <Loader2 className="animate-spin" size={12} /> : <Check size={12} />}
                        <span>موافقة</span>
                      </button>
                      <button onClick={() => handleRejectRequest(r.id)} disabled={actionLoading !== null}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40">
                        <X size={12} /><span>رفض</span>
                      </button>
                    </>
                  ) : (
                    <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-md ${r.status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {r.status === "approved" ? "مقبول ✅" : "مرفوض ❌"}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {requests.length === 0 && <p className="text-xs text-gray-400 text-center py-8">لا يوجد طلبات</p>}
          </div>
        </div>
      )}

      {/* ===== TEACHERS TAB ===== */}
      {activeTab === "teachers" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-gray-700">قائمة المعلمين</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-bold">
                  <th className="py-2.5">الاسم</th><th className="py-2.5">البريد</th><th className="py-2.5">الباقة</th>
                  <th className="py-2.5">الحالة</th><th className="py-2.5">الإحصائيات</th><th className="py-2.5 text-left">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {teachers.map(t => (
                  <tr key={t.id} className="text-gray-700">
                    <td className="py-3 font-bold">{editingTeacherId === t.id ? <input value={editName} onChange={e => setEditName(e.target.value)} className="w-full p-1 rounded border border-gray-200 text-xs" /> : t.name}</td>
                    <td className="py-3 font-mono text-[11px]">{editingTeacherId === t.id ? <input value={editEmail} onChange={e => setEditEmail(e.target.value)} className="w-full p-1 rounded border border-gray-200 text-xs" /> : t.email}</td>
                    <td className="py-3">
                      {editingTeacherId === t.id ? (
                        <div className="space-y-1">
                          <select value={editPlan} onChange={e => setEditPlan(e.target.value)} className="w-full p-1 rounded border border-gray-200 text-xs">
                            {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <input type="number" value={editTokenBalance} onChange={e => setEditTokenBalance(Number(e.target.value))} className="w-full p-1 rounded border border-gray-200 text-xs" placeholder="التوكنات" />
                        </div>
                      ) : <span className="font-bold text-indigo-600">{t.subscription_plan || "تجريبية"} ({t.token_balance ?? 0} توكن)</span>}
                    </td>
                    <td className="py-3">
                      {editingTeacherId === t.id ? (
                        <select value={editStatus} onChange={e => setEditStatus(e.target.value)} className="p-1 rounded border border-gray-200 text-xs">
                          <option value="active">نشط</option><option value="trial">تجريبي</option>
                        </select>
                      ) : (
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${t.subscription_status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {t.subscription_status === "active" ? "نشط" : "ديمو"}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-[10px] text-gray-500">{t.quizzes_count ?? 0} اختبار / {t.students_count ?? 0} طالب</td>
                    <td className="py-3 text-left">
                      <div className="flex items-center gap-2 justify-end">
                        {editingTeacherId === t.id ? (
                          <button onClick={() => handleSaveTeacherEdit(t.id)} disabled={actionLoading !== null} className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer disabled:opacity-40"><Save size={12} /></button>
                        ) : (
                          <button onClick={() => { setEditingTeacherId(t.id); setEditStatus(t.subscription_status || "trial"); setEditPlan(t.subscription_plan || "trial"); setEditName(t.name); setEditEmail(t.email); setEditTokenBalance(t.token_balance ?? 0); }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-50 rounded-lg cursor-pointer"><Edit size={12} /></button>
                        )}
                        <button onClick={() => handleDeleteTeacher(t.id)} disabled={actionLoading === t.id} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer disabled:opacity-40"><Trash2 size={12} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== STUDENTS TAB ===== */}
      {activeTab === "students" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-gray-700">إدارة الطلاب</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-bold">
                  <th className="py-2.5">الاسم</th><th className="py-2.5">البريد</th><th className="py-2.5">المعلم</th>
                  <th className="py-2.5">المجموعة</th><th className="py-2.5">المحاولات</th><th className="py-2.5 text-left">التحكم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {students.map(s => (
                  <tr key={s.id} className="text-gray-700">
                    <td className="py-3 font-bold">{s.name}</td>
                    <td className="py-3 font-mono text-[11px]">{s.email}</td>
                    <td className="py-3 text-gray-500">{s.teacher_name}</td>
                    <td className="py-3"><span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">{s.class_name}</span></td>
                    <td className="py-3 font-bold text-gray-600">{s.attempts_count}</td>
                    <td className="py-3 text-left flex items-center gap-1 justify-end">
                      <button onClick={() => handleImpersonateStudent(s.id, s.name)} disabled={actionLoading === `imp-${s.id}`}
                        className="p-1.5 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer" title="تجربة المنصة كطالب">
                        {actionLoading === `imp-${s.id}` ? <Loader2 className="animate-spin" size={12} /> : <Eye size={12} />}
                      </button>
                      <button onClick={() => handleDeleteStudent(s.id)} disabled={actionLoading === s.id} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer">
                        {actionLoading === s.id ? <Loader2 className="animate-spin" size={12} /> : <Trash2 size={12} />}
                      </button>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && <tr><td colSpan={6} className="text-center py-6 text-gray-400">لا يوجد طلاب</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===== IMPERSONATION TOKEN DISPLAY ===== */}
      {impersonateToken && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setImpersonateToken(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <Eye size={18} className="text-indigo-600" />
              <h3 className="text-sm font-extrabold text-slate-800">جلسة تجربة الطالب</h3>
            </div>
            <p className="text-[11px] text-slate-600">انسخ الرابط التالي وافتحه في نافذة متصفح جديدة (InPrivate/Incognito) لتجربة المنصة كطالب:</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[10px] font-mono break-all text-slate-700" dir="ltr">
              {`${window.location.origin}/student-test?token=${impersonateToken}`}
            </div>
            <div className="flex gap-2">
              <button onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/student-test?token=${impersonateToken}`);
                setSuccess("تم نسخ الرابط!");
              }} className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1">
                <Copy size={14} /> نسخ الرابط
              </button>
              <button onClick={() => setImpersonateToken(null)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-50">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== PRICING TAB ===== */}
      {activeTab === "pricing" && (
        <div className="space-y-4">
          <form onSubmit={handleUpdatePlans} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-6">
            <div className="border-b border-gray-100 pb-3">
              <h3 className="text-xs font-extrabold text-gray-700">إدارة الباقات — تحكم كامل بالسعر والصورة والتفاصيل</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map(p => (
                <div key={p.id} className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="bg-indigo-100 text-indigo-800 text-[9px] font-extrabold px-2 py-0.5 rounded-full">{p.id}</span>
                    <button type="button" onClick={() => handleRemovePlan(p.id)} className="text-[10px] font-bold text-red-500 hover:text-red-600 cursor-pointer">حذف</button>
                  </div>

                  {/* Image URL */}
                  <div>
                    <label className="text-[10px] font-extrabold text-gray-500">رابط صورة الباقة</label>
                    <input type="text" value={p.image_url || ""} onChange={e => handlePlanFieldChange(p.id, "image_url", e.target.value)}
                      className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" placeholder="https://example.com/image.png" />
                  </div>

                  <div className="space-y-3">
                    <div><label className="text-[10px] font-extrabold text-gray-500">الاسم</label>
                      <input type="text" value={p.name} onChange={e => handlePlanFieldChange(p.id, "name", e.target.value)} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                    <div><label className="text-[10px] font-extrabold text-gray-500">الوصف</label>
                      <textarea value={p.description || ""} onChange={e => handlePlanFieldChange(p.id, "description", e.target.value)} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" rows={2} /></div>
                    <div><label className="text-[10px] font-extrabold text-gray-500">السعر (ج.م)</label>
                      <input type="number" value={p.price} onChange={e => handlePlanFieldChange(p.id, "price", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-extrabold text-gray-500">التوكنات</label>
                        <input type="number" value={p.tokens_included} onChange={e => handlePlanFieldChange(p.id, "tokens_included", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                      <div><label className="text-[10px] font-extrabold text-gray-500">قيمة المدة</label>
                        <input type="number" value={p.duration_value} onChange={e => handlePlanFieldChange(p.id, "duration_value", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-extrabold text-gray-500">وحدة المدة</label>
                        <select value={p.duration_unit} onChange={e => handlePlanFieldChange(p.id, "duration_unit", e.target.value)} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white">
                          <option value="day">يوم</option><option value="week">أسبوع</option><option value="month">شهر</option><option value="year">سنة</option>
                        </select>
                      </div>
                      <div><label className="text-[10px] font-extrabold text-gray-500">أيام (محسوبة)</label>
                        <input type="number" value={p.duration_days} onChange={e => handlePlanFieldChange(p.id, "duration_days", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[10px] font-extrabold text-gray-500">الامتحانات</label>
                        <input type="number" value={p.max_quizzes} onChange={e => handlePlanFieldChange(p.id, "max_quizzes", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                      <div><label className="text-[10px] font-extrabold text-gray-500">الأسئلة</label>
                        <input type="number" value={p.max_questions} onChange={e => handlePlanFieldChange(p.id, "max_questions", Number(e.target.value))} className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold bg-white" /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 text-[10px] font-extrabold text-gray-500 cursor-pointer">
                        <input type="checkbox" checked={p.is_active} onChange={e => handlePlanFieldChange(p.id, "is_active", e.target.checked)} /> مفعل</label>
                      <label className="flex items-center gap-2 text-[10px] font-extrabold text-gray-500 cursor-pointer">
                        <input type="checkbox" checked={p.is_visible} onChange={e => handlePlanFieldChange(p.id, "is_visible", e.target.checked)} /> ظاهر</label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center">
              <button type="button" onClick={handleAddPlan} className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-extrabold cursor-pointer flex items-center gap-1">
                <Plus size={14} /> إضافة باقة</button>
              <button type="submit" disabled={actionLoading === "plans"}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer flex items-center gap-1 shadow-md disabled:opacity-40">
                {actionLoading === "plan" ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                <span>حفظ الباقات</span>
              </button>
            </div>
          </form>
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-extrabold text-gray-700">سجل المشتريات</h3>
            <div className="divide-y divide-gray-100">
              {purchases.map(p => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-gray-800">الباقة: {p.plan_id} · {p.tokens_granted} توكن</p>
                    <p className="text-[10px] text-gray-400">{p.amount_paid} ج.م</p>
                  </div>
                  <span className="text-[10px] font-extrabold text-emerald-600">{p.status}</span>
                </div>
              ))}
              {purchases.length === 0 && <p className="text-xs text-gray-400 py-4">لا توجد مشتريات</p>}
            </div>
          </div>
        </div>
      )}

      {/* ===== FEATURES TAB ===== */}
      {activeTab === "features" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-6">
          <h3 className="text-xs font-extrabold text-gray-700">تفعيل/تعطيل ميزات المنصة</h3>
          <p className="text-[10px text-gray-400">يمكنك إظهار أو إخفاء أي جزء من التطبيق للمستخدمين</p>

          {["teacher", "student", "system"].map(group => (
            <div key={group}>
              <h4 className="text-[11px] font-extrabold text-gray-500 mb-3 uppercase tracking-wider">
                {group === "teacher" ? "المعلمين" : group === "student" ? "الطلاب" : "النظام"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {features.filter(f => f.group === group).map(feat => (
                  <div key={feat.key} className={`p-4 rounded-xl border transition-colors ${feat.enabled ? "bg-emerald-50 border-emerald-100" : "bg-gray-50 border-gray-100"}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-gray-800">{feat.label_ar}</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">{feat.label_en}</p>
                      </div>
                      <button onClick={() => handleToggleFeature(feat)} disabled={actionLoading === feat.key}
                        className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${feat.enabled ? "bg-emerald-500" : "bg-gray-300"}`}>
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${feat.enabled ? "translate-x-5" : "translate-x-0.5"}`} />
                      </button>
                    </div>
                    <p className="mt-2 text-[9px] font-bold">
                      <span className={feat.enabled ? "text-emerald-600" : "text-gray-400"}>{feat.enabled ? "مفعل" : "معطل"}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ===== SETTINGS TAB ===== */}
      {activeTab === "appearance" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-6">
            <h3 className="text-xs font-extrabold text-gray-700">إعدادات المنصة</h3>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-extrabold text-gray-500">مفتاح Gemini API (للذكاء الاصطناعي)</label>
                <input type="password" value={appearance.appearance_gemini_key || ""}
                  onChange={e => handleAppearanceChange("gemini_api_key", e.target.value)}
                  className="w-full p-2 rounded-lg border border-gray-200 text-xs font-mono mt-1" placeholder="AIza..." />
                <p className="text-[9px] text-gray-400 mt-1">يمكنك أيضاً تعيينه في ملف .env على السيرفر كـ GEMINI_API_KEY</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-6">
            <h3 className="text-xs font-extrabold text-gray-700">تخصيص المظهر</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500">اللون الأساسي</label>
                  <div className="flex gap-2 mt-1">
                    <input type="color" value={appearance.appearance_primary_color || "#2563EB"}
                      onChange={e => handleAppearanceChange("appearance_primary_color", e.target.value)}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                    <input type="text" value={appearance.appearance_primary_color || "#2563EB"}
                      onChange={e => handleAppearanceChange("appearance_primary_color", e.target.value)}
                      className="flex-1 p-2 rounded-lg border border-gray-200 text-xs font-bold" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500">اللون الثانوي</label>
                  <div className="flex gap-2 mt-1">
                    <input type="color" value={appearance.appearance_secondary_color || "#1E40AF"}
                      onChange={e => handleAppearanceChange("appearance_secondary_color", e.target.value)}
                      className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                    <input type="text" value={appearance.appearance_secondary_color || "#1E40AF"}
                      onChange={e => handleAppearanceChange("appearance_secondary_color", e.target.value)}
                      className="flex-1 p-2 rounded-lg border border-gray-200 text-xs font-bold" />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500">نص الشعار (عربي)</label>
                  <input type="text" value={appearance.appearance_logo_text_ar || "Quiz Maker"}
                    onChange={e => handleAppearanceChange("appearance_logo_text_ar", e.target.value)}
                    className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold mt-1" />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-gray-500">نص الشعار (إنجليزي)</label>
                  <input type="text" value={appearance.appearance_logo_text_en || "Quiz Maker"}
                    onChange={e => handleAppearanceChange("appearance_logo_text_en", e.target.value)}
                    className="w-full p-2 rounded-lg border border-gray-200 text-xs font-bold mt-1" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== CONTENT TAB ===== */}
      {activeTab === "content" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-gray-700">إدارة المحتوى العام</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {[
              { label: "المعلمين", value: teachers.length, color: "indigo" },
              { label: "الطلاب", value: students.length, color: "emerald" },
              { label: "الباقات", value: plans.length, color: "amber" },
              { label: "المشتريات", value: purchases.length, color: "rose" },
            ].map((item, i) => (
              <div key={i} className={`rounded-xl border border-gray-200 p-4 bg-${item.color}-50`}>
                <p className={`font-bold text-${item.color}-700 text-lg`}>{item.value}</p>
                <p className="text-[11px] text-gray-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "data" && <DataTab />}
      {activeTab === "broadcast" && <BroadcastTab />}
      {activeTab === "providers" && <ProvidersManager />}
    </div>
  );
}