import React, { useRef, useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from "recharts";
import { Download, BarChart3, TrendingUp, Users, FileText, Award, Clock } from "lucide-react";
import { Quiz, QuizAttempt } from "../../types";

interface Props {
  quizzes: Quiz[];
  attempts: QuizAttempt[];
}

const COLORS = ["#2563EB", "#7C3AED", "#059669", "#D97706", "#DC2626", "#0891B2", "#DB2777", "#65A30D"];

export default function TeacherAnalyticsDashboard({ quizzes, attempts }: Props) {
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const stats = useMemo(() => {
    const totalQuizzes = quizzes.length;
    const totalAttempts = attempts.length;
    const avgScore = totalAttempts > 0 ? attempts.reduce((s, a) => s + a.percentage, 0) / totalAttempts : 0;
    const avgTime = totalAttempts > 0 ? attempts.reduce((s, a) => s + a.time_taken_seconds, 0) / totalAttempts : 0;
    const studentNames = new Set(attempts.map(a => a.student_name).filter(Boolean));
    const totalStudents = studentNames.size;
    return { totalQuizzes, totalAttempts, avgScore, avgTime, totalStudents };
  }, [quizzes, attempts]);

  const perQuizData = useMemo(() => {
    const map = new Map<string, { quiz_title: string; attempts: number; avg_score: number; total: number }>();
    attempts.forEach(a => {
      const key = a.quiz_id || a.quiz_title;
      if (!map.has(key)) map.set(key, { quiz_title: a.quiz_title, attempts: 0, avg_score: 0, total: 0 });
      const entry = map.get(key)!;
      entry.attempts++;
      entry.total += a.percentage;
      entry.avg_score = Math.round(entry.total / entry.attempts);
    });
    return Array.from(map.values()).sort((a, b) => b.attempts - a.attempts);
  }, [attempts]);

  const attemptsOverTime = useMemo(() => {
    const map = new Map<string, { date: string; count: number }>();
    attempts.forEach(a => {
      const day = a.date_taken?.slice(0, 10);
      if (!day) return;
      if (!map.has(day)) map.set(day, { date: day, count: 0 });
      map.get(day)!.count++;
    });
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [attempts]);

  const scoreDistribution = useMemo(() => {
    const ranges = [
      { name: "0-25%", min: 0, max: 25, count: 0 },
      { name: "26-50%", min: 26, max: 50, count: 0 },
      { name: "51-75%", min: 51, max: 75, count: 0 },
      { name: "76-100%", min: 76, max: 100, count: 0 },
    ];
    attempts.forEach(a => {
      const r = ranges.find(r => a.percentage >= r.min && a.percentage <= r.max);
      if (r) r.count++;
    });
    return ranges;
  }, [attempts]);

  const topStudents = useMemo(() => {
    const map = new Map<string, { name: string; avg_score: number; count: number; total: number }>();
    attempts.filter(a => a.student_name).forEach(a => {
      const name = a.student_name!;
      if (!map.has(name)) map.set(name, { name, avg_score: 0, count: 0, total: 0 });
      const entry = map.get(name)!;
      entry.count++;
      entry.total += a.percentage;
      entry.avg_score = Math.round(entry.total / entry.count);
    });
    return Array.from(map.values()).sort((a, b) => b.avg_score - a.avg_score).slice(0, 10);
  }, [attempts]);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const html2canvas = (await import("html2canvas")).default;
      const el = printRef.current;
      if (!el) return;
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: "#f8fafc" });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = (canvas.height * pdfW) / canvas.width;
      let heightLeft = pdfH;
      let position = 0;
      pdf.addImage(imgData, "PNG", 0, position, pdfW, pdfH);
      heightLeft -= pdf.internal.pageSize.getHeight();
      while (heightLeft > 0) {
        position = heightLeft - pdfH;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfW, pdfH);
        heightLeft -= pdf.internal.pageSize.getHeight();
      }
      pdf.save("quiz-analytics.pdf");
    } catch (err) {
      console.error("PDF export error", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <BarChart3 className="text-indigo-600" size={22} />
            <span>تحليلات المنصة</span>
          </h2>
          <p className="text-xs text-slate-500 font-bold mt-1">إحصائيات شاملة عن الامتحانات والطلاب</p>
        </div>
        <button
          onClick={handleExportPDF}
          disabled={exporting}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
        >
          <Download size={15} />
          <span>{exporting ? "جاري التصدير..." : "تصدير PDF"}</span>
        </button>
      </div>

      <div ref={printRef} className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-indigo-600 mb-2">
              <FileText size={16} />
              <span className="text-[10px] font-extrabold text-slate-500">إجمالي الامتحانات</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-800">{stats.totalQuizzes}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-emerald-600 mb-2">
              <Users size={16} />
              <span className="text-[10px] font-extrabold text-slate-500">إجمالي المحاولات</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-800">{stats.totalAttempts}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-amber-600 mb-2">
              <Award size={16} />
              <span className="text-[10px] font-extrabold text-slate-500">متوسط الدرجات</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-800">{stats.avgScore.toFixed(1)}%</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <Users size={16} />
              <span className="text-[10px] font-extrabold text-slate-500">عدد الطلاب</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-800">{stats.totalStudents}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-cyan-600 mb-2">
              <Clock size={16} />
              <span className="text-[10px] font-extrabold text-slate-500">متوسط الوقت</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-800">{Math.round(stats.avgTime / 60)} د</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">متوسط الدرجات لكل امتحان</h3>
            {perQuizData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={perQuizData}>
                  <XAxis dataKey="quiz_title" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="avg_score" fill="#2563EB" radius={[4, 4, 0, 0]} name="المتوسط %" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">المحاولات عبر الوقت</h3>
            {attemptsOverTime.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={attemptsOverTime}>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#2563EB" strokeWidth={2} dot={{ r: 3 }} name="محاولات" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">توزيع الدرجات</h3>
            {scoreDistribution.some(r => r.count > 0) ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={scoreDistribution} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, count }) => `${name}: ${count}`}>
                    {scoreDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">أفضل 10 طلاب</h3>
            {topStudents.length > 0 ? (
              <div className="space-y-2">
                {topStudents.map((s, i) => (
                  <div key={s.name} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-extrabold ${i < 3 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                        {i + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-700">{s.name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px]">
                      <span className="font-bold text-indigo-600">{s.avg_score}%</span>
                      <span className="text-slate-400">{s.count} محاولة</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات</p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h3 className="text-xs font-extrabold text-slate-700 mb-4">تفاصيل الامتحانات</h3>
          {perQuizData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-right py-2 px-2 font-extrabold text-slate-500">الامتحان</th>
                    <th className="text-right py-2 px-2 font-extrabold text-slate-500">عدد المحاولات</th>
                    <th className="text-right py-2 px-2 font-extrabold text-slate-500">متوسط الدرجة</th>
                  </tr>
                </thead>
                <tbody>
                  {perQuizData.map((q, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="py-2.5 px-2 font-bold text-slate-700">{q.quiz_title}</td>
                      <td className="py-2.5 px-2 font-bold text-slate-600">{q.attempts}</td>
                      <td className="py-2.5 px-2">
                        <span className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold ${q.avg_score >= 75 ? "bg-emerald-50 text-emerald-700" : q.avg_score >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                          {q.avg_score}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-6">لا توجد محاولات بعد</p>
          )}
        </div>
      </div>
    </div>
  );
}