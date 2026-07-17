import React, { useEffect, useState } from "react";
import { ShieldCheck, Loader2, LogOut, RefreshCw, Users, BookOpen, FileText, CreditCard, Gift, TrendingUp, TrendingDown, Activity, Database, Server, Clock, AlertTriangle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAdminPolling } from "../../hooks/useAdminPolling";
import { fetchAdminStats, fetchAdminHealth, fetchAuditLogs } from "../../lib/adminApi";
import AdminKpiCard from "./shared/AdminKpiCard";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function AdminDashboard() {
  const { teacherUser, logoutTeacher } = useAuth();
  const [activeView, setActiveView] = useState<"dashboard" | "health">("dashboard");

  const { data: stats, loading: statsLoading, error: statsError, lastUpdated, refresh: refreshStats } = useAdminPolling({
    fetcher: fetchAdminStats,
    interval: 30000,
  });

  const { data: health, loading: healthLoading, refresh: refreshHealth } = useAdminPolling({
    fetcher: fetchAdminHealth,
    interval: 30000,
  });

  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  useEffect(() => {
    if (teacherUser) {
      fetchAuditLogs({ page: 1, limit: 10 })
        .then((res) => setRecentLogs(res.items))
        .catch(() => {})
        .finally(() => setLogsLoading(false));
    }
  }, [teacherUser]);

  const attemptsChartData = stats?.attempts?.by_day
    ? Object.entries(stats.attempts.by_day).map(([date, count]) => ({ date: date.slice(5), attempts: count }))
    : [];

  const userGrowthData = stats?.teachers?.new_by_day
    ? Object.entries(stats.teachers.new_by_day).map(([date, teachers]) => ({
        date: date.slice(5),
        معلمون: teachers,
        طلاب: stats.students?.new_by_day?.[date] || 0,
      }))
    : [];

  const revenueData = stats?.revenue?.by_month
    ? Object.entries(stats.revenue.by_month).map(([month, amount]) => ({ month, الإيرادات: amount }))
    : [];

  const subDistData = stats?.subscription_dist
    ? [
        { name: "نشط", value: stats.subscription_dist.active },
        { name: "تجريبي", value: stats.subscription_dist.trial },
        { name: "منتهي", value: stats.subscription_dist.expired },
      ]
    : [];

  const topTeachersData = stats?.top_teachers?.slice(0, 5) || [];

  const healthStatusColor = (val: number, thresholds: [number, number]) => {
    if (val < thresholds[0]) return "text-emerald-500";
    if (val < thresholds[1]) return "text-amber-500";
    return "text-rose-500";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white" dir="rtl">
      <header className="border-b border-slate-800 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 font-extrabold">
          <ShieldCheck className="text-rose-400" size={20} />
          <span>لوحة تحكم المالك</span>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500">آخر تحديث: {lastUpdated.toLocaleTimeString("ar-EG")}</span>
          )}
          <button onClick={() => { refreshStats(); refreshHealth(); }} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
            <RefreshCw size={14} />
          </button>
          <button
            onClick={logoutTeacher}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
          >
            <LogOut size={14} />
            <span>خروج</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* View Toggle */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setActiveView("dashboard")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              activeView === "dashboard" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Activity size={14} className="inline ml-1" />
            لوحة الإحصائيات
          </button>
          <button
            onClick={() => setActiveView("health")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              activeView === "health" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Server size={14} className="inline ml-1" />
            صحة النظام
          </button>
        </div>

        {statsError && (
          <div className="p-3 bg-rose-900/30 border border-rose-800 text-rose-300 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle size={14} />
            <span>{statsError}</span>
          </div>
        )}

        {activeView === "dashboard" && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <AdminKpiCard
                title="إجمالي المعلمين"
                value={stats?.teachers?.total ?? "—"}
                subtitle={`نشط: ${stats?.teachers?.active ?? 0}`}
                icon={Users}
                color="indigo"
                loading={statsLoading}
              />
              <AdminKpiCard
                title="إجمالي الطلاب"
                value={stats?.students?.total ?? "—"}
                subtitle={`جدد (30 يوم): ${stats?.students?.new_last_30 ?? 0}`}
                icon={Users}
                color="emerald"
                loading={statsLoading}
              />
              <AdminKpiCard
                title="الاختبارات"
                value={stats?.quizzes?.total ?? "—"}
                subtitle={`${stats?.quizzes?.total_questions ?? 0} سؤال`}
                icon={BookOpen}
                color="sky"
                loading={statsLoading}
              />
              <AdminKpiCard
                title="المحاولات"
                value={stats?.attempts?.total ?? "—"}
                subtitle={`آخر 7 أيام: ${stats?.attempts?.last_7 ?? 0}`}
                icon={FileText}
                color="violet"
                loading={statsLoading}
              />
              <AdminKpiCard
                title="الإيرادات"
                value={stats?.revenue?.total ? `${stats.revenue.total} ج.م` : "—"}
                subtitle={`هذا الشهر: ${stats?.revenue?.this_month ?? 0} ج.م`}
                icon={CreditCard}
                color="amber"
                loading={statsLoading}
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* User Growth Chart */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">نمو المستخدمين (آخر 30 يوم)</h3>
                {userGrowthData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={userGrowthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }} />
                      <Area type="monotone" dataKey="معلمون" stackId="1" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                      <Area type="monotone" dataKey="طلاب" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا توجد بيانات كافية</div>
                )}
              </div>

              {/* Attempts Trend */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">المحاولات اليومية (آخر 7 أيام)</h3>
                {attemptsChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={attemptsChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }} />
                      <Line type="monotone" dataKey="attempts" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: "#8b5cf6", r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا توجد محاولات بعد</div>
                )}
              </div>

              {/* Subscription Distribution */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">توزيع الاشتراكات</h3>
                {subDistData.some((d) => d.value > 0) ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={subDistData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {subDistData.map((_, idx) => (
                          <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا توجد بيانات</div>
                )}
              </div>

              {/* Revenue Trend */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">الإيرادات الشهرية (آخر 6 أشهر)</h3>
                {revenueData.some((d: any) => Number(d.الإيرادات) > 0) ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="الإيرادات" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا توجد إيرادات بعد</div>
                )}
              </div>
            </div>

            {/* Top Teachers & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">أفضل 5 معلمين</h3>
                {topTeachersData.length > 0 ? (
                  <div className="space-y-2">
                    {topTeachersData.map((t: any, idx: number) => (
                      <div key={t.teacher_id} className="flex items-center justify-between py-2 border-b border-slate-800 last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-500 w-5">{idx + 1}.</span>
                          <span className="text-xs font-bold text-slate-200">{t.name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-slate-400">
                          <span>{t.quiz_count} اختبار</span>
                          <span>{t.student_count} طالب</span>
                          <span>{t.attempt_count} محاولة</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا يوجد معلمون بعد</div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <h3 className="text-xs font-extrabold text-slate-300 mb-3">آخر النشاطات</h3>
                {logsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="animate-spin" size={16} /></div>
                ) : recentLogs.length > 0 ? (
                  <div className="space-y-1 max-h-[250px] overflow-y-auto">
                    {recentLogs.map((log: any) => (
                      <div key={log.id} className="flex items-center justify-between py-1.5 border-b border-slate-800/50 last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-500">{new Date(log.created_at).toLocaleTimeString("ar-EG")}</span>
                          <span className="text-[11px] text-slate-300">{log.admin_email?.split("@")[0]}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">{log.action}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-slate-600 text-xs">لا توجد نشاطات بعد</div>
                )}
              </div>
            </div>
          </>
        )}

        {activeView === "health" && (
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-slate-300">مؤشرات صحة النظام</h3>
            {healthLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" size={24} /></div>
            ) : health ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Database size={16} />
                    <span className="text-xs font-extrabold">قاعدة البيانات</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">حجم الملف</span>
                      <span className={`font-bold ${healthStatusColor(health.db.size_bytes, [10485760, 52428800])}`}>{health.db.size_formatted}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">إجمالي السجلات</span>
                      <span className={`font-bold ${healthStatusColor(health.db.total_records, [10000, 50000])}`}>{health.db.total_records.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">آخر حفظ</span>
                      <span className="text-slate-300 font-bold">{new Date(health.db.last_save_at).toLocaleTimeString("ar-EG")}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <Server size={16} />
                    <span className="text-xs font-extrabold">الخادم</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">مدة التشغيل</span>
                      <span className="text-slate-300 font-bold">{health.server.uptime_formatted}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">استهلاك الذاكرة</span>
                      <span className={`font-bold ${healthStatusColor(health.server.memory_usage_mb, [200, 500])}`}>{health.server.memory_usage_mb} MB</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-amber-400">
                    <Activity size={16} />
                    <span className="text-xs font-extrabold">API</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">الطلبات/الدقيقة</span>
                      <span className="text-slate-300 font-bold">{health.api.requests_last_minute}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">متوسط زمن الاستجابة</span>
                      <span className="text-slate-300 font-bold">{health.api.avg_latency_ms} ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">معدل الأخطاء</span>
                      <span className="text-slate-300 font-bold">{health.api.error_rate_last_hour}%</span>
                    </div>
                  </div>
                </div>

                {/* Collections Breakdown */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 lg:col-span-3">
                  <h4 className="text-xs font-extrabold text-slate-300 mb-3">تفاصيل المجموعات</h4>
                  <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
                    {Object.entries(health.db.collections).map(([key, count]) => (
                      <div key={key} className="bg-slate-800/50 rounded-xl p-3 text-center">
                        <p className="text-lg font-extrabold text-white">{count as number}</p>
                        <p className="text-[9px] text-slate-400 mt-1">{key}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs">تعذر تحميل معلومات الصحة</div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}