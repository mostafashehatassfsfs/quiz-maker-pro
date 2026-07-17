import React, { useEffect, useState } from "react";
import { FileText, Search, Loader2, AlertTriangle, Download } from "lucide-react";
import { fetchAuditLogs } from "../../../lib/adminApi";

export default function AuditLogTab() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [resourceFilter, setResourceFilter] = useState("");
  const limit = 20;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAuditLogs({ page, limit, search, action: actionFilter, resource: resourceFilter });
      setLogs(res.items);
      setTotal(res.total);
      setPages(res.pages);
    } catch (err: any) {
      setError(err.message || "فشل تحميل سجل التدقيق");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, search, actionFilter, resourceFilter]);

  const handleExport = () => {
    const csv = ["التاريخ,المشرف,الإجراء,المورد,المعرف"];
    logs.forEach((l) => {
      csv.push(`"${new Date(l.created_at).toLocaleString("ar-EG")}","${l.admin_email}","${l.action}","${l.resource}","${l.resource_id || ""}"`);
    });
    const blob = new Blob([csv.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><FileText size={14} /> سجل التدقيق ({total})</h3>
        <button onClick={handleExport} disabled={logs.length === 0} className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer flex items-center gap-1 disabled:opacity-40">
          <Download size={12} /> CSV
        </button>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="بحث..." className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-300" />
        </div>
        <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="p-2 rounded-xl border border-slate-200 text-xs">
          <option value="">جميع الإجراءات</option>
          <option value="approve">موافقة</option>
          <option value="reject">رفض</option>
          <option value="create">إنشاء</option>
          <option value="update">تحديث</option>
          <option value="delete">حذف</option>
          <option value="assign_role">إسناد دور</option>
          <option value="revoke_role">إلغاء دور</option>
          <option value="export_data">تصدير</option>
          <option value="import_data">استيراد</option>
          <option value="broadcast">إعلان</option>
        </select>
        <select value={resourceFilter} onChange={(e) => { setResourceFilter(e.target.value); setPage(1); }} className="p-2 rounded-xl border border-slate-200 text-xs">
          <option value="">جميع الموارد</option>
          <option value="demo_requests">طلبات الديمو</option>
          <option value="database">قاعدة البيانات</option>
          <option value="role">الأدوار</option>
          <option value="admin_user">مستخدمي الإدارة</option>
          <option value="system_settings">الإعدادات</option>
          <option value="feature_flags">Feature Flags</option>
          <option value="quizzes">الاختبارات</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-indigo-600" size={20} /></div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                  <th className="py-2.5 px-3">التاريخ</th>
                  <th className="py-2.5 px-3">المشرف</th>
                  <th className="py-2.5 px-3">الإجراء</th>
                  <th className="py-2.5 px-3">المورد</th>
                  <th className="py-2.5 px-3">المعرف</th>
                  <th className="py-2.5 px-3">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id} className="text-slate-700 hover:bg-slate-50/50">
                    <td className="py-3 px-3 font-mono text-[10px] text-slate-500">{new Date(l.created_at).toLocaleString("ar-EG")}</td>
                    <td className="py-3 px-3 font-bold">{l.admin_email}</td>
                    <td className="py-3 px-3"><span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 text-[9px] font-bold">{l.action}</span></td>
                    <td className="py-3 px-3 text-slate-500">{l.resource}</td>
                    <td className="py-3 px-3 font-mono text-[10px] text-slate-400">{l.resource_id || "—"}</td>
                    <td className="py-3 px-3">
                      {l.details && Object.keys(l.details).length > 0 ? (
                        <details>
                          <summary className="text-[10px] text-indigo-500 cursor-pointer">عرض</summary>
                          <pre className="text-[9px] text-slate-400 mt-1 max-w-40 overflow-x-auto">{JSON.stringify(l.details, null, 1)}</pre>
                        </details>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-slate-400">لا توجد سجلات</td></tr>}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>صفحة {page} من {pages}</span>
              <div className="flex gap-1">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer">السابق</button>
                <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 cursor-pointer">التالي</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}