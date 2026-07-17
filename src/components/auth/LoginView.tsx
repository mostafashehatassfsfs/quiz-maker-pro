import React, { useState } from "react";
import { Loader2, AlertCircle, Sparkles, User, Globe, Menu, X, Check, ArrowLeft, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useI18n } from "../../context/I18nContext";
import QuizMakerLogo from "../shared/QuizMakerLogo";

export default function LoginView() {
  const { loginTeacher, signupTeacher, loginStudent } = useAuth();
  const { lang, setLang, dir, t } = useI18n();

  const [activeSection, setActiveSection] = useState<"hero" | "features" | "pricing" | "auth">("hero");
  const [authTab, setAuthTab] = useState<"teacher" | "student">("teacher");
  const [teacherMode, setTeacherMode] = useState<"login" | "signup">("login");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Book Demo state
  const [showBookDemo, setShowBookDemo] = useState(false);
  const [demoName, setDemoName] = useState("");
  const [demoEmail, setDemoEmail] = useState("");
  const [demoPhone, setDemoPhone] = useState("");
  const [demoMessage, setDemoMessage] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoSuccess, setDemoSuccess] = useState(false);

  const Ar = lang === "ar";
  const Arrow = Ar ? ArrowLeft : ArrowRight;

  const handleTeacherAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) { setError(t("auth.error.required")); return; }
    setLoading(true);
    try {
      if (teacherMode === "signup") {
        if (!name.trim()) { setError(t("auth.error.name")); setLoading(false); return; }
        await signupTeacher(name.trim(), email.trim(), password);
      } else {
        await loginTeacher(email.trim(), password);
      }
    } catch (err: any) { setError(err.message || "Error"); }
    finally { setLoading(false); }
  };

  const handleBookDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoError(null);
    if (!demoName.trim() || !demoEmail.trim()) { setDemoError(t("auth.error.required")); return; }
    setDemoLoading(true);
    try {
      const res = await fetch("/api/public/book-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: demoName.trim(), email: demoEmail.trim(), phone: demoPhone.trim(), message: demoMessage.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t("auth.book_demo.error"));
      setDemoSuccess(true);
    } catch (err: any) { setDemoError(err.message || t("auth.book_demo.error")); }
    finally { setDemoLoading(false); }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) { setError(t("auth.error.required")); return; }
    setLoading(true);
    try { await loginStudent(email.trim(), password); }
    catch (err: any) { setError(err.message || "Login failed"); }
    finally { setLoading(false); }
  };

  const plans = [
    { name: Ar ? "تجربة مجانية" : "Free Trial", price: "0", period: Ar ? "لمدة 30 يوماً" : "30 days", features: [Ar ? "50 سؤال" : "50 questions", Ar ? "امتحانات غير محدودة" : "Unlimited exams", Ar ? "دعم أساسي" : "Basic support"], popular: false },
    { name: Ar ? "الباقة الفضية" : "Silver", price: "150", period: Ar ? "شهرياً" : "/month", features: [Ar ? "500 سؤال" : "500 questions", Ar ? "15 امتحان" : "15 exams", Ar ? "دعم عبر الواتساب" : "WhatsApp support"], popular: true },
    { name: Ar ? "الباقة الذهبية" : "Gold", price: "300", period: Ar ? "شهرياً" : "/month", features: [Ar ? "أسئلة غير محدودة" : "Unlimited questions", Ar ? "امتحانات غير محدودة" : "Unlimited exams", Ar ? "دعم ممتاز" : "Priority support"], popular: false },
  ];

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white" dir={dir}>
      {/* === NAVIGATION === */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <QuizMakerLogo size={32} />

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-8">
              <button onClick={() => scrollTo("features")} className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer">
                {Ar ? "المميزات" : "Features"}
              </button>
              <button onClick={() => scrollTo("pricing")} className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer">
                {Ar ? "الباقات" : "Pricing"}
              </button>
              <button onClick={() => setActiveSection("auth")} className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer">
                {Ar ? "تسجيل الدخول" : "Sign In"}
              </button>
              <button
                onClick={() => setLang(lang === "ar" ? "en" : "ar")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <Globe size={14} />
                {lang === "ar" ? "EN" : "AR"}
              </button>
              <button
                onClick={() => setActiveSection("auth")}
                className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer"
              >
                {Ar ? "ابدأ مجاناً" : "Get Started"}
              </button>
            </nav>

            {/* Mobile Menu Button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 text-gray-600 cursor-pointer">
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* Mobile Nav */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-100 py-4 space-y-3">
              <button onClick={() => scrollTo("features")} className="block w-full text-right px-2 py-2 text-sm font-medium text-gray-600 cursor-pointer">{Ar ? "المميزات" : "Features"}</button>
              <button onClick={() => scrollTo("pricing")} className="block w-full text-right px-2 py-2 text-sm font-medium text-gray-600 cursor-pointer">{Ar ? "الباقات" : "Pricing"}</button>
              <button onClick={() => { setActiveSection("auth"); setMobileMenuOpen(false); }} className="block w-full text-right px-2 py-2 text-sm font-medium text-gray-600 cursor-pointer">{Ar ? "تسجيل الدخول" : "Sign In"}</button>
              <button onClick={() => setLang(lang === "ar" ? "en" : "ar")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 cursor-pointer">{lang === "ar" ? "English" : "العربية"}</button>
              <button onClick={() => { setActiveSection("auth"); setMobileMenuOpen(false); }} className="w-full px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold cursor-pointer">{Ar ? "ابدأ مجاناً" : "Get Started"}</button>
            </div>
          )}
        </div>
      </header>

      {/* ===== HERO SECTION ===== */}
      <section id="hero" className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Text */}
            <div className={Ar ? "order-2 lg:order-1" : "order-2 lg:order-1"}>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#2563EB]/5 border border-[#2563EB]/10 text-xs font-semibold text-[#2563EB] mb-6">
                <Sparkles size={14} />
                {Ar ? "أنشئ امتحانات احترافية في دقائق" : "Create professional exams in minutes"}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#111827] leading-tight tracking-tight mb-6">
                {Ar ? "الامتحانات الاحترافية" : "Professional Online"}
                <br />
                <span className="text-[#2563EB]">
                  {Ar ? "بأبسط صورة" : "Exams Made Simple"}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-gray-500 leading-relaxed mb-10 max-w-lg" style={{ lineHeight: "1.8" }}>
                {Ar
                  ? "أنشئ الامتحانات، شاركها مع طلابك، راقب أداءهم، وحلل النتائج — كل ذلك من منصة واحدة."
                  : "Create exams, share with students, monitor performance, and analyze results — all from one platform."}
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setActiveSection("auth")}
                  className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-all shadow-xs hover:shadow-md cursor-pointer"
                >
                  {Ar ? "ابدأ مجاناً" : "Start Free"}
                </button>
                <button
                  onClick={() => scrollTo("features")}
                  className="px-6 py-3 rounded-xl border border-gray-200 hover:border-gray-300 text-gray-700 text-sm font-semibold transition-all cursor-pointer flex items-center gap-2"
                >
                  {Ar ? "شاهد المميزات" : "View Features"}
                  <ArrowRight size={16} />
                </button>
              </div>

              {/* Social proof */}
              <div className="flex items-center gap-4 mt-10 pt-8 border-t border-gray-100">
                <div className="flex -space-x-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white" />
                  ))}
                </div>
                <p className="text-xs text-gray-400 font-medium">
                  {Ar ? "أكثر من ١٠٠ معلم يثقون بنا" : "Trusted by 100+ teachers"}
                </p>
              </div>
            </div>

            {/* Right: Dashboard Mockup */}
            <div className={Ar ? "order-1 lg:order-2" : "order-1 lg:order-2"}>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-br from-[#2563EB]/5 via-transparent to-transparent rounded-3xl" />
                <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                  {/* Mockup Browser Bar */}
                  <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-rose-400" />
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      <div className="w-3 h-3 rounded-full bg-emerald-400" />
                    </div>
                    <div className="flex-1 max-w-md mx-auto">
                      <div className="bg-white rounded-md px-3 py-1.5 text-xs text-gray-400 border border-gray-100 text-center">
                        app.quizmaker.com/dashboard
                      </div>
                    </div>
                  </div>

                  {/* Mockup Content */}
                  <div className="p-5 space-y-4">
                    {/* Top Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: Ar ? "الطلاب" : "Students", value: "128", color: "bg-[#2563EB]" },
                        { label: Ar ? "الامتحانات" : "Exams", value: "24", color: "bg-emerald-500" },
                        { label: Ar ? "المحاولات" : "Attempts", value: "356", color: "bg-amber-500" },
                      ].map((stat, i) => (
                        <div key={i} className="bg-gray-50 rounded-xl p-3">
                          <div className={`w-8 h-8 ${stat.color} rounded-lg mb-2 opacity-20`} />
                          <p className="text-lg font-bold text-gray-900">{stat.value}</p>
                          <p className="text-[10px] text-gray-400 font-medium">{stat.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Chart Area */}
                    <div className="bg-gray-50 rounded-xl p-4">
                      <div className="flex justify-between items-center mb-3">
                        <p className="text-xs font-semibold text-gray-600">{Ar ? "الأداء الأسبوعي" : "Weekly Performance"}</p>
                        <p className="text-[10px] text-gray-400">{Ar ? "آخر ٧ أيام" : "Last 7 days"}</p>
                      </div>
                      <div className="flex items-end gap-2 h-20">
                        {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                          <div key={i} className="flex-1 bg-[#2563EB]/20 rounded-t-md relative" style={{ height: `${h}%` }}>
                            <div className="absolute bottom-0 left-0 right-0 bg-[#2563EB] rounded-t-md" style={{ height: `${Math.min(h - 10, 70)}%` }} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Recent Quizzes Table */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-gray-600">{Ar ? "أحدث الامتحانات" : "Recent Quizzes"}</p>
                        <p className="text-[10px] text-[#2563EB] font-medium cursor-pointer">{Ar ? "عرض الكل" : "View All"}</p>
                      </div>
                      {[
                        { title: Ar ? "امتحان الجبر" : "Algebra Exam", students: "24", status: Ar ? "نشط" : "Active" },
                        { title: Ar ? "اختبار اللغة" : "Language Test", students: "18", status: Ar ? "مغلق" : "Closed" },
                      ].map((q, i) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                          <p className="text-xs font-medium text-gray-700">{q.title}</p>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-gray-400">{q.students} {Ar ? "طالب" : "students"}</span>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${q.status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-gray-50 text-gray-400"}`}>
                              {q.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section id="features" className="py-16 sm:py-24 bg-gray-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111827] mb-4">
              {Ar ? "كل ما تحتاجه في منصة واحدة" : "Everything you need in one platform"}
            </h2>
            <p className="text-gray-500 leading-relaxed">
              {Ar
                ? "صممنا المنصة لتكون سهلة وقوية — أدوات متكاملة لإنشاء وإدارة الامتحانات"
                : "Built to be powerful yet simple — complete tools for exam creation and management"}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: "📝", title: Ar ? "إنشاء ذكي" : "Smart Creation", desc: Ar ? "ولّد امتحانات كاملة بالذكاء الاصطناعي في ثوان" : "Generate complete exams with AI in seconds" },
              { icon: "🔗", title: Ar ? "مشاركة فورية" : "Instant Share", desc: Ar ? "شارك روابط التسجيل مع طلابك بنقرة واحدة" : "Share enrollment links with one click" },
              { icon: "📊", title: Ar ? "تحليلات متقدمة" : "Advanced Analytics", desc: Ar ? "راقب أداء الطلاب وحلل النتائج آنياً" : "Monitor performance and analyze results live" },
              { icon: "🔒", title: Ar ? "آمن وموثوق" : "Secure & Safe", desc: Ar ? "بيانات مشفّعة وجلسات آمنة لكل مستخدم" : "Encrypted data and secure user sessions" },
            ].map((f, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-xl bg-[#2563EB]/5 flex items-center justify-center text-lg mb-4">{f.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRICING SECTION ===== */}
      <section id="pricing" className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111827] mb-4">
              {Ar ? "اختر باقتك المناسبة" : "Choose Your Plan"}
            </h2>
            <p className="text-gray-500">
              {Ar ? "ابدأ مجاناً وطوّر تجربتك" : "Start free and upgrade anytime"}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {plans.map((plan, i) => (
              <div key={i} className={`relative bg-white rounded-2xl border p-6 transition-shadow hover:shadow-md ${plan.popular ? "border-[#2563EB] ring-1 ring-[#2563EB]/20" : "border-gray-100"}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#2563EB] text-white text-[10px] font-semibold px-4 py-1 rounded-full">
                    {Ar ? "الأكثر طلباً" : "Most Popular"}
                  </div>
                )}
                <div className="mt-2">
                  <h3 className="font-bold text-gray-900">{plan.name}</h3>
                  <div className="flex items-baseline gap-1 mt-3">
                    <span className="text-3xl font-extrabold text-gray-900">{plan.price === "0" ? (Ar ? "مجاناً" : "Free") : `${plan.price}`}</span>
                    {plan.price !== "0" && <span className="text-sm text-gray-400">{Ar ? "ج.م" : "EGP"}</span>}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{plan.period}</p>
                </div>
                <ul className="mt-6 space-y-3">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-center gap-2 text-xs text-gray-600">
                      <Check size={14} className="text-emerald-500 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => setActiveSection("auth")}
                  className={`w-full mt-6 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${plan.popular ? "bg-[#2563EB] hover:bg-[#1E40AF] text-white" : "border border-gray-200 hover:border-gray-300 text-gray-700"}`}
                >
                  {Ar ? "ابدأ الآن" : "Get Started"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== AUTH SECTION ===== */}
      <section id="auth" className="py-16 sm:py-24 bg-gray-50/50">
        <div className="max-w-lg mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Auth Header */}
            <div className="p-8 pb-4 text-center space-y-2">
              <QuizMakerLogo size={36} />
              <h2 className="text-lg font-extrabold text-gray-900 mt-4">
                {Ar ? "مرحباً بك" : "Welcome"}
              </h2>
              <p className="text-xs text-gray-400 font-medium">
                {Ar ? "سجل الدخول لبدء إنشاء الامتحانات" : "Sign in to start creating exams"}
              </p>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100">
              <button
                onClick={() => { setAuthTab("teacher"); setError(null); }}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${authTab === "teacher" ? "border-[#2563EB] text-[#2563EB]" : "border-transparent text-gray-400 hover:text-gray-600"}`}
              >
                <User size={14} />
                <span>{t("auth.switch_teacher")}</span>
              </button>
              <button
                onClick={() => { setAuthTab("student"); setError(null); }}
                className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${authTab === "student" ? "border-[#2563EB] text-[#2563EB]" : "border-transparent text-gray-400 hover:text-gray-600"}`}
              >
                <User size={14} />
                <span>{t("auth.switch_student")}</span>
              </button>
            </div>

            <div className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs flex items-center gap-2 font-medium">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {authTab === "teacher" ? (
                <form onSubmit={handleTeacherAction} className="space-y-4">
                  {teacherMode === "signup" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-700">{t("auth.name")}</label>
                      <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                        placeholder={Ar ? "مثال: أ. أحمد محمد" : "e.g. Mr. Ahmed"} />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">{t("auth.email")}</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                      placeholder="teacher@example.com" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">{t("auth.password")}</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                      placeholder="••••••••" />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1E40AF] text-white font-bold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                    {loading ? <Loader2 className="animate-spin" size={16} /> : null}
                    <span>{teacherMode === "signup" ? t("auth.signup") : t("auth.login")}</span>
                  </button>
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-400 pt-2 border-t border-gray-100">
                    {teacherMode === "login" ? (
                      <>
                        <span>{t("auth.no_account")}</span>
                        <button type="button" onClick={() => setTeacherMode("signup")} className="text-[#2563EB] hover:underline cursor-pointer">{t("auth.signup")}</button>
                      </>
                    ) : (
                      <>
                        <span>{t("auth.has_account")}</span>
                        <button type="button" onClick={() => setTeacherMode("login")} className="text-[#2563EB] hover:underline cursor-pointer">{t("auth.login")}</button>
                      </>
                    )}
                  </div>
                  <button type="button" onClick={() => { setShowBookDemo(true); setDemoSuccess(false); setDemoError(null); }}
                    className="w-full py-2.5 rounded-xl border border-emerald-200 hover:bg-emerald-50 text-emerald-700 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2">
                    <Sparkles size={14} />
                    <span>{t("auth.demo")}</span>
                  </button>
                  <p className="text-[10px] text-gray-400 text-center font-medium pt-1">
                    {Ar ? "المشرفون يسجلون الدخول من نفس نموذج المعلم" : "Admins log in using the teacher form"}
                  </p>
                </form>
              ) : (
                <form onSubmit={handleStudentLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">{t("auth.email")}</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                      placeholder="student@example.com" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-700">{t("auth.password")}</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                      placeholder="••••••••" />
                  </div>
                  <button type="submit" disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1E40AF] text-white font-bold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                    {loading ? <Loader2 className="animate-spin" size={16} /> : null}
                    <span>{t("auth.student.login")}</span>
                  </button>
                  <p className="text-[10px] text-gray-400 text-center leading-relaxed font-medium">{t("auth.student.notice")}</p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===== BOOK A DEMO MODAL ===== */}
      {showBookDemo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setShowBookDemo(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 pb-2 flex items-center justify-between">
              <h3 className="font-extrabold text-gray-900">{t("auth.book_demo.title")}</h3>
              <button onClick={() => setShowBookDemo(false)} className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"><X size={18} /></button>
            </div>
            <p className="px-6 text-xs text-gray-400 font-medium">{t("auth.book_demo.desc")}</p>

            {demoSuccess ? (
              <div className="p-6 space-y-4">
                <div className="flex flex-col items-center gap-3 py-8">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
                    <Check size={24} className="text-emerald-500" />
                  </div>
                  <p className="text-sm font-semibold text-gray-700 text-center">{t("auth.book_demo.success")}</p>
                </div>
                <button onClick={() => setShowBookDemo(false)}
                  className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1E40AF] text-white font-bold text-sm cursor-pointer">
                  {Ar ? "حسناً" : "OK"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookDemo} className="p-6 space-y-3">
                {demoError && (
                  <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs flex items-center gap-2 font-medium">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{demoError}</span>
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">{t("auth.book_demo.name")}</label>
                  <input type="text" value={demoName} onChange={(e) => setDemoName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">{t("auth.book_demo.email")}</label>
                  <input type="email" value={demoEmail} onChange={(e) => setDemoEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">{t("auth.book_demo.phone")}</label>
                  <input type="text" value={demoPhone} onChange={(e) => setDemoPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">{t("auth.book_demo.message")}</label>
                  <textarea value={demoMessage} onChange={(e) => setDemoMessage(e.target.value)} rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm resize-none" />
                </div>
                <button type="submit" disabled={demoLoading}
                  className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1E40AF] text-white font-bold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                  {demoLoading ? <Loader2 className="animate-spin" size={16} /> : null}
                  <span>{t("auth.book_demo.submit")}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <QuizMakerLogo size={24} showText={false} />
          <p className="text-xs text-gray-400">{t("landing.footer.copyright")}</p>
          <div className="flex items-center gap-4">
            <button className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">{t("landing.footer.privacy")}</button>
            <button className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer">{t("landing.footer.terms")}</button>
          </div>
        </div>
      </footer>
    </div>
  );
}