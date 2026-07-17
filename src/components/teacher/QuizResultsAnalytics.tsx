import React, { useRef, useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, TrendingUp, Users, Award, Clock, CheckCircle, XCircle } from "lucide-react";
import { Quiz, QuizAttempt } from "../../types";

interface Props {
  quiz: Quiz;
  attempts: QuizAttempt[];
  onClose: () => void;
}

const COLORS = ["#2563EB", "#7C3AED", "#059669", "#D97706", "#DC2626", "#0891B2", "#DB2777", "#65A30D"];

export default function QuizResultsAnalytics({ quiz, attempts, onClose }: Props) {
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const quizAttempts = useMemo(() => attempts.filter(a => a.quiz_id === quiz.id), [attempts, quiz.id]);

  const stats = useMemo(() => {
    const total = quizAttempts.length;
    if (total === 0) return null;
    const avgScore = quizAttempts.reduce((s, a) => s + a.percentage, 0) / total;
    const best = Math.max(...quizAttempts.map(a => a.percentage));
    const worst = Math.min(...quizAttempts.map(a => a.percentage));
    const avgTime = quizAttempts.reduce((s, a) => s + a.time_taken_seconds, 0) / total;
    const passed = quizAttempts.filter(a => a.percentage >= 50).length;
    const studentNames = new Set(quizAttempts.map(a => a.student_name).filter(Boolean));
    return { total, avgScore, best, worst, avgTime, passed, failed: total - passed, totalStudents: studentNames.size };
  }, [quizAttempts]);

  const questionStats = useMemo(() => {
    return quiz.questions.map((q, idx) => {
      let correct = 0;
      let wrong = 0;
      quizAttempts.forEach(a => {
        const answer = a.answers[idx];
        if (answer) {
          if (answer.is_correct) correct++;
          else wrong++;
        }
      });
      const total = correct + wrong;
      return {
        idx: idx + 1,
        text: q.question_text.length > 50 ? q.question_text.slice(0, 50) + "..." : q.question_text,
        correct,
        wrong,
        total,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      };
    });
  }, [quiz, quizAttempts]);

  const scoreDistribution = useMemo(() => {
    const ranges = [
      { name: "0-25%", min: 0, max: 25, count: 0 },
      { name: "26-50%", min: 26, max: 50, count: 0 },
      { name: "51-75%", min: 51, max: 75, count: 0 },
      { name: "76-100%", min: 76, max: 100, count: 0 },
    ];
    quizAttempts.forEach(a => {
      const r = ranges.find(r => a.percentage >= r.min && a.percentage <= r.max);
      if (r) r.count++;
    });
    return ranges;
  }, [quizAttempts]);

  const handleExportPDF = async () => {
    if (!stats) return;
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
      pdf.save(`analytics-${quiz.title}.pdf`);
    } catch (err) {
      console.error("PDF export error", err);
    } finally {
      setExporting(false);
    }
  };

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800">تحليل الامتحان: {quiz.title}</h2>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer font-bold">رجوع</button>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
          <p className="text-sm font-bold text-slate-500">لا توجد محاولات لهذا الامتحان</p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
            <TrendingUp className="text-indigo-600" size={20} />
            <span>تحليل: {quiz.title}</span>
          </h2>
          <p className="text-[10px] text-slate-500 font-bold mt-0.5">{quizAttempts.length} محاولة | {stats.students} طالب</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPDF}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Download size={14} />
            <span>{exporting ? "..." : "PDF"}</span>
          </button>
          <button onClick={onClose} className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-[11px] hover:bg-slate-50 cursor-pointer">
            رجوع
          </button>
        </div>
      </div>

      <div ref={printRef} className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-[10px] font-extrabold text-slate-500">المتوسط</p>
            <p className="text-xl font-extrabold text-slate-800 mt-1">{stats.avgScore.toFixed(1)}%</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-[10px] font-extrabold text-slate-500">الأعلى</p>
            <p className="text-xl font-extrabold text-emerald-600 mt-1">{stats.best.toFixed(0)}%</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-[10px] font-extrabold text-slate-500">الأدنى</p>
            <p className="text-xl font-extrabold text-rose-600 mt-1">{stats.worst.toFixed(0)}%</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <p className="text-[10px] font-extrabold text-slate-500">ناجح / راسب</p>
            <p className="text-xl font-extrabold text-slate-800 mt-1">{stats.passed} / {stats.failed}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">توزيع الدرجات</h3>
            {scoreDistribution.some(r => r.count > 0) ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={scoreDistribution} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, count }) => `${name}: ${count}`}>
                    {scoreDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات</p>}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-extrabold text-slate-700 mb-4">أداء كل سؤال</h3>
            <div className="space-y-2 max-h-[240px] overflow-y-auto">
              {questionStats.map(q => (
                <div key={q.idx} className="flex items-center gap-2 text-[10px]">
                  <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center font-extrabold text-slate-600 shrink-0">{q.idx}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-700 truncate">{q.text}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${q.accuracy}%` }} />
                      </div>
                      <span className={`font-extrabold ${q.accuracy >= 70 ? "text-emerald-600" : q.accuracy >= 40 ? "text-amber-600" : "text-rose-600"}`}>
                        {q.accuracy}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h3 className="text-xs font-extrabold text-slate-700 mb-4">تحليل الأسئلة بالتفصيل</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">السؤال</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">صحيح</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">خطأ</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">الدقة</th>
                </tr>
              </thead>
              <tbody>
                {questionStats.map(q => (
                  <tr key={q.idx} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2 px-2 font-bold text-slate-700">{q.idx}. {q.text}</td>
                    <td className="py-2 px-2"><span className="text-emerald-600 font-bold">{q.correct}</span></td>
                    <td className="py-2 px-2"><span className="text-rose-600 font-bold">{q.wrong}</span></td>
                    <td className="py-2 px-2">
                      <span className={`inline-block px-2 py-0.5 rounded-lg font-bold ${q.accuracy >= 70 ? "bg-emerald-50 text-emerald-700" : q.accuracy >= 40 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                        {q.accuracy}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h3 className="text-xs font-extrabold text-slate-700 mb-4">كل المحاولات</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">الطالب</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">الدرجة</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">النسبة</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">الوقت</th>
                  <th className="text-right py-2 px-2 font-extrabold text-slate-500">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {quizAttempts.map(a => (
                  <tr key={a.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2 px-2 font-bold text-slate-700">{a.student_name || "طالب خارجي"}</td>
                    <td className="py-2 px-2 font-bold text-slate-600">{a.score}/{a.total_questions}</td>
                    <td className="py-2 px-2">
                      <span className={`inline-block px-2 py-0.5 rounded-lg font-bold ${a.percentage >= 75 ? "bg-emerald-50 text-emerald-700" : a.percentage >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                        {a.percentage.toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-2 px-2 text-slate-500 font-bold">{Math.round(a.time_taken_seconds / 60)} د</td>
                    <td className="py-2 px-2 text-slate-500">{new Date(a.date_taken).toLocaleDateString("ar-EG")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}