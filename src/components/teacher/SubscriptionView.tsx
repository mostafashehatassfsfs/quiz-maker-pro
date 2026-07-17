import React, { useEffect, useState } from "react";
import { CreditCard, Sparkles, AlertCircle, CheckCircle, Loader2, Send, PhoneCall, Gift, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface Plan {
  id: string;
  name: string;
  price: number;
  tokens_included: number;
  duration_value: number;
  duration_unit: string;
  duration_days: number;
  sort_order: number;
  is_active: boolean;
  is_visible: boolean;
  description?: string;
  image_url?: string;
}

function formatDuration(durationValue: number, durationUnit: string): string {
  const unitLabels: Record<string, string> = { day: "يوم", week: "أسبوع", month: "شهر", year: "سنة" };
  const pluralLabels: Record<string, string> = { day: "أيام", week: "أسابيع", month: "أشهر", year: "سنوات" };
  if (durationValue === 1) return `${durationValue} ${unitLabels[durationUnit] || durationUnit}`;
  return `${durationValue} ${pluralLabels[durationUnit] || durationUnit}`;
}

interface DemoRequest {
  id: string;
  type: "demo" | "payment";
  plan_id?: string;
  status: "pending" | "approved" | "rejected";
  phone?: string;
  vodafone_number?: string;
  amount?: number;
  created_at: string;
}

interface SubscriptionData {
  subscription_status: string;
  subscription_plan: string;
  subscription_plan_name: string;
  subscription_expires_at: string | null;
  token_balance: number;
  quizzes_used: number;
  questions_used: number;
  max_quizzes: number;
  max_questions: number;
  plans: Plan[];
  requests: DemoRequest[];
}

export default function SubscriptionView() {
  const { teacherUser } = useAuth();
  const [data, setData] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Demo Request State
  const [demoPhone, setDemoPhone] = useState("");
  const [submittingDemo, setSubmittingDemo] = useState(false);

  // Payment Proof State
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [paidToNumber, setPaidToNumber] = useState("01554463293");
  const [paidAmount, setPaidAmount] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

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

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await authedFetch("/api/teacher/subscription-status");
      if (!res.ok) throw new Error();
      const statusData = await res.json();
      setData(statusData);
      if (statusData.plans && statusData.plans.length > 0) {
        setSelectedPlanId(statusData.plans.find((p: Plan) => p.id !== "trial")?.id || statusData.plans[0].id);
      }
    } catch {
      setError("فشل تحميل بيانات الاشتراك");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (teacherUser) loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherUser]);

  const handleRequestDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoPhone.trim()) {
      setError("يرجى إدخال رقم الهاتف لطلب التفعيل");
      return;
    }
    setSubmittingDemo(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authedFetch("/api/teacher/request-demo", {
        method: "POST",
        body: JSON.stringify({ phone: demoPhone.trim() }),
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error);

      setSuccess("تم إرسال طلب تفعيل الديمو بنجاح! سيقوم الأدمن بمراجعته وتفعيل حسابك خلال دقائق.");
      setDemoPhone("");
      await loadStatus();
    } catch (err: any) {
      setError(err.message || "فشل إرسال طلب الديمو");
    } finally {
      setSubmittingDemo(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderNumber.trim() || !paidAmount.trim()) {
      setError("يرجى إدخال جميع البيانات لتأكيد الدفع");
      return;
    }
    setSubmittingPayment(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await authedFetch("/api/teacher/submit-payment-proof", {
        method: "POST",
        body: JSON.stringify({
          plan_id: selectedPlanId,
          vodafone_number: paidToNumber,
          sender_number: senderNumber.trim(),
          amount: Number(paidAmount),
        }),
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error);

      setSuccess("تم إرسال إثبات الدفع بنجاح! سيقوم الأدمن بمطابقة التحويل وتنشيط باقتك فوراً.");
      setSenderNumber("");
      setPaidAmount("");
      await loadStatus();
    } catch (err: any) {
      setError(err.message || "فشل إرسال إثبات الدفع");
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  if (!data) return null;

  // Calculate percentages
  const quizPercent = Math.min(100, (data.quizzes_used / data.max_quizzes) * 100);
  const questionPercent = Math.min(100, (data.questions_used / data.max_questions) * 100);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <CreditCard className="text-indigo-500" size={22} />
            <span>باقات الاشتراك والأسعار للشركاء المعلمين</span>
          </h2>
          <p className="text-xs text-slate-500 font-bold mt-1">تتبع استهلاك باقتك الحالية أو اشترك في باقات المعلمين اللامحدودة</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2 font-bold">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2 font-bold">
          <CheckCircle size={15} />
          <span>{success}</span>
        </div>
      )}

      {/* Grid: 1. Current Stats & 2. Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Status Card & Previous Requests */}
        <div className="space-y-6">
          {/* Status Card */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white border border-indigo-950 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-200">الباقة النشطة حالياً</span>
                <h3 className="text-xl font-extrabold mt-1">{data.subscription_plan_name}</h3>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold capitalize ${
                data.subscription_status === "active" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}>
                {data.subscription_status === "active" ? "نشط ومفعل" : "تجريبية / غير مفعل"}
              </span>
            </div>

            <div className="space-y-4 pt-2 border-t border-indigo-800/60">
              {/* Quizzes Usage */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-indigo-200">
                  <span>الاختبارات المنشأة</span>
                  <span>{data.quizzes_used} / {data.max_quizzes}</span>
                </div>
                <div className="w-full h-2 bg-indigo-950 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-400 rounded-full transition-all" style={{ width: `${quizPercent}%` }}></div>
                </div>
              </div>

              {/* Questions Usage */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-indigo-200">
                  <span>الأسئلة المستهلكة شهرياً</span>
                  <span>{data.questions_used} / {data.max_questions}</span>
                </div>
                <div className="w-full h-2 bg-indigo-950 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${questionPercent}%` }}></div>
                </div>
              </div>

              <div className="rounded-2xl border border-indigo-800/60 bg-indigo-950/50 p-3">
                <p className="text-[10px] text-indigo-200 font-bold">رصيد التوكنات المتاح</p>
                <p className="text-xl font-extrabold text-white">{data.token_balance}</p>
              </div>

              {data.subscription_expires_at && (
                <p className="text-[10px] text-indigo-200 font-bold mt-2">
                  تاريخ انتهاء الباقة: {new Date(data.subscription_expires_at).toLocaleDateString("ar-EG")}
                </p>
              )}
            </div>
          </div>

          {/* Previous Requests list */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h4 className="text-xs font-extrabold text-slate-700">سجل طلبات التفعيل والتواصل</h4>
            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {data.requests.map((r) => (
                <div key={r.id} className="p-3 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-between text-xs font-bold">
                  <div>
                    <p className="text-slate-800">
                      {r.type === "demo" ? "طلب تجربة مجانية (Demo)" : `إثبات دفع بـ ${r.amount} ج.م`}
                    </p>
                    <p className="text-[9px] text-slate-400 mt-0.5">
                      {new Date(r.created_at).toLocaleDateString("ar-EG")}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold ${
                    r.status === "approved" ? "bg-emerald-50 text-emerald-700" :
                    r.status === "rejected" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    {r.status === "approved" ? "مقبول" :
                     r.status === "rejected" ? "مرفوض" : "قيد المراجعة"}
                  </span>
                </div>
              ))}
              {data.requests.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">لا يوجد طلبات تفعيل سابقة</p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Action Panel & Forms */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Option A: Request Free Demo */}
          {data.subscription_status !== "active" && (
            <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-amber-500/10 text-amber-700 rounded-2xl">
                  <Gift size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">طلب تفعيل الديمو / التجربة المجانية (Request Demo) 🎁</h3>
                  <p className="text-slate-500 text-xs font-bold mt-1 leading-relaxed">
                    هل ترغب في تجربة المنصة ومميزات توليد الامتحانات بالذكاء الاصطناعي مجاناً قبل الدفع؟
                    قدم طلب ديمو وسيقوم الأدمن بتفعيل حسابك فوراً بـ 50 سؤالاً مجانياً للبدء!
                  </p>
                </div>
              </div>

              <form onSubmit={handleRequestDemo} className="flex gap-2 max-w-md pt-2">
                <input
                  type="text"
                  required
                  value={demoPhone}
                  onChange={(e) => setDemoPhone(e.target.value)}
                  placeholder="رقم هاتفك (للتواصل السريع)"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white focus:outline-hidden focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={submittingDemo}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 flex items-center gap-1 shadow-xs"
                >
                  {submittingDemo ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />}
                  <span>طلب التفعيل</span>
                </button>
              </form>
            </div>
          )}

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.plans.filter((p) => p.id !== "trial").map((plan) => (
              <div key={plan.id} className="bg-white border border-slate-200 rounded-2xl shadow-xs relative overflow-hidden">
                {plan.image_url && (
                  <div className="w-full h-32 overflow-hidden bg-slate-100">
                    <img src={plan.image_url} alt={plan.name} className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />
                  </div>
                )}
                <div className="p-5 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm">{plan.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">صلاحية الباقة: {formatDuration(plan.duration_value || 1, plan.duration_unit || "month")}</p>
                    <p className="text-[10px] text-emerald-600 mt-1 font-bold">+{plan.tokens_included} توكن</p>
                  </div>
                  <div className="text-left">
                    <span className="text-lg font-extrabold text-indigo-600">{plan.price}</span>
                    <span className="text-[10px] text-slate-400 font-bold"> ج.م</span>
                  </div>
                </div>

                <ul className="space-y-2 border-t border-slate-100 pt-3">
                  <li className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-500" />
                    <span>متاح حتى {plan.max_quizzes === 9999 ? "عدد غير محدود" : `${plan.max_quizzes} امتحانات`}</span>
                  </li>
                  <li className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-500" />
                    <span>سعة باقة {plan.max_questions === 9999 ? "عدد غير محدود من الأسئلة" : `${plan.max_questions} أسئلة شهرياً`}</span>
                  </li>
                  <li className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-500" />
                    <span>{plan.description || "توكنات قابلة للاستخدام لحسابات الطلاب المقبولة"}</span>
                  </li>
                  <li className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-500" />
                    <span>توليد وتصحيح تلقائي فوري للمجموعات والطلاب</span>
                  </li>
                </ul>
                </div>
              </div>
            ))}
          </div>

          {/* Payment form */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
              <PhoneCall className="text-indigo-600" size={18} />
              <span>طريقة تحويل فودافون كاش وتأكيد الاشتراك 📱</span>
            </h3>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 text-xs font-bold">
              <p className="text-slate-700">يمكنك الدفع والتحويل لأي من محافظ فودافون كاش التالية المعتمدة للمنصة:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-white border border-slate-150 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">رقم فودافون كاش المعتمد 1</span>
                  <span className="text-sm font-mono text-indigo-600 font-extrabold">01554463293</span>
                </div>
                <div className="p-3 bg-white border border-slate-150 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">رقم فودافون كاش المعتمد 2</span>
                  <span className="text-sm font-mono text-indigo-600 font-extrabold">01223759592</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed font-semibold mt-1">
                * بعد تحويل قيمة الباقة، املأ النموذج بالأسفل برقم المحول منه والقيمة والوقت للتحقق الفوري وتنشيط الباقة.
              </p>
            </div>

            <form onSubmit={handleSubmitPayment} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500">اختر الباقة المراد تفعيلها</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500"
                >
                  {data.plans.filter((p) => p.id !== "trial").map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - {p.price} ج.م
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500">تم التحويل إلى رقم محفظة</label>
                <select
                  value={paidToNumber}
                  onChange={(e) => setPaidToNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500"
                >
                  <option value="01554463293">01554463293</option>
                  <option value="01223759592">01223759592</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500">رقم المحفظة التي قمت بالتحويل منها</label>
                <input
                  type="text"
                  required
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="مثال: 01012345678"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500 text-left"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-extrabold text-slate-500">القيمة المالية المحولة بالجنيه</label>
                <input
                  type="number"
                  required
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="المبلغ ج.م"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-hidden focus:border-indigo-500 text-left"
                  dir="ltr"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-md"
                >
                  {submittingPayment ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                  <span>تأكيد التحويل وإرسال طلب التفعيل 🚀</span>
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
}
