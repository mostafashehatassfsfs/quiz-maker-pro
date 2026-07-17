import React, { createContext, useContext, useState, useCallback } from "react";

export type Lang = "ar" | "en";

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  dir: "rtl" | "ltr";
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const translations: Record<string, { ar: string; en: string }> = {
  "app.title": { ar: "Quiz Maker", en: "Quiz Maker" },
  "app.subtitle": { ar: "أنشئ الامتحانات الاحترافية في دقائق", en: "Create professional exams in minutes" },

  // Navigation
  "nav.home": { ar: "الرئيسية", en: "Home" },
  "nav.create": { ar: "إنشاء", en: "Create" },
  "nav.students": { ar: "الطلاب", en: "Students" },
  "nav.enrollment": { ar: "التسجيل", en: "Enrollment" },
  "nav.leaderboard": { ar: "الأوائل", en: "Leaderboard" },
  "nav.history": { ar: "السجل", en: "History" },
  "nav.import": { ar: "استيراد", en: "Import" },
  "nav.subscriptions": { ar: "الباقات", en: "Subscriptions" },
  "nav.admin": { ar: "الإدارة", en: "Admin" },
  "nav.logout": { ar: "خروج", en: "Logout" },
  "nav.profile": { ar: "الملف الشخصي", en: "Profile" },
  "nav.search": { ar: "بحث...", en: "Search..." },
  "nav.wipe": { ar: "مسح البيانات", en: "Wipe Data" },
  "nav.wipeData": { ar: "مسح جميع البيانات", en: "Wipe All Data" },

  // Landing
  "landing.hero.title": { ar: "الامتحانات الاحترافية عبر الإنترنت بأبسط صورة", en: "Professional Online Exams Made Simple" },
  "landing.hero.subtitle": { ar: "أنشئ الامتحانات، شاركها مع طلابك، راقب أداءهم، وحلل النتائج — كل ذلك من منصة واحدة.", en: "Create exams, share with students, monitor performance, and analyze results — all from one platform." },
  "landing.hero.cta": { ar: "ابدأ مجاناً", en: "Start Free" },
  "landing.hero.demo": { ar: "شاهد العرض", en: "Watch Demo" },
  "landing.features.title": { ar: "كل ما تحتاجه في منصة واحدة", en: "Everything you need in one platform" },
  "landing.features.create": { ar: "إنشاء امتحانات", en: "Create Exams" },
  "landing.features.create.desc": { ar: "ولّد امتحانات كاملة بالذكاء الاصطناعي أو أنشئها يدوياً", en: "Generate full exams with AI or create manually" },
  "landing.features.share": { ar: "مشاركة فورية", en: "Instant Sharing" },
  "landing.features.share.desc": { ar: "شارك روابط التسجيل مع طلابك بنقرة واحدة", en: "Share enrollment links with students in one click" },
  "landing.features.monitor": { ar: "مراقبة الأداء", en: "Performance Monitoring" },
  "landing.features.monitor.desc": { ar: "تابع تقدم طلابك وتحليلات النتائج آنياً", en: "Track student progress and analytics in real-time" },
  "landing.features.secure": { ar: "آمن وموثوق", en: "Secure & Reliable" },
  "landing.features.secure.desc": { ar: "بيانات مشفّعة وجلسات آمنة لكل مستخدم", en: "Encrypted data and secure sessions for every user" },
  "landing.pricing.title": { ar: "اختر باقتك المناسبة", en: "Choose Your Plan" },
  "landing.pricing.subtitle": { ar: "ابدأ مجاناً وطوّر تجربتك", en: "Start free and upgrade anytime" },
  "landing.footer.copyright": { ar: "© 2026 Quiz Maker. جميع الحقوق محفوظة.", en: "© 2026 Quiz Maker. All rights reserved." },
  "landing.footer.privacy": { ar: "سياسة الخصوصية", en: "Privacy Policy" },
  "landing.footer.terms": { ar: "شروط الاستخدام", en: "Terms of Service" },

  // Auth
  "auth.teacher.login": { ar: "تسجيل دخول المعلم", en: "Teacher Login" },
  "auth.teacher.signup": { ar: "إنشاء حساب معلم", en: "Teacher Sign Up" },
  "auth.student.login": { ar: "تسجيل دخول الطالب", en: "Student Login" },
  "auth.email": { ar: "البريد الإلكتروني", en: "Email" },
  "auth.password": { ar: "كلمة المرور", en: "Password" },
  "auth.name": { ar: "الاسم الكامل", en: "Full Name" },
  "auth.login": { ar: "تسجيل الدخول", en: "Log In" },
  "auth.signup": { ar: "إنشاء حساب", en: "Sign Up" },
  "auth.no_account": { ar: "ليس لديك حساب؟", en: "Don't have an account?" },
  "auth.has_account": { ar: "لديك حساب بالفعل؟", en: "Already have an account?" },
  "auth.demo": { ar: "احجز تجربة المنصة", en: "Book a Demo" },
  "auth.book_demo.title": { ar: "احجز تجربة المنصة", en: "Book a Demo" },
  "auth.book_demo.desc": { ar: "املأ بياناتك وسيتم مراجعة طلبك من الإدارة", en: "Fill in your details and admin will review your request" },
  "auth.book_demo.name": { ar: "الاسم", en: "Name" },
  "auth.book_demo.email": { ar: "البريد الإلكتروني", en: "Email" },
  "auth.book_demo.phone": { ar: "رقم الهاتف (اختياري)", en: "Phone (optional)" },
  "auth.book_demo.message": { ar: "رسالة (اختياري)", en: "Message (optional)" },
  "auth.book_demo.submit": { ar: "إرسال الطلب", en: "Submit Request" },
  "auth.book_demo.success": { ar: "تم إرسال طلبك بنجاح! سنتواصل معك قريباً.", en: "Your request has been submitted! We'll contact you soon." },
  "auth.book_demo.error": { ar: "حدث خطأ، حاول مرة أخرى", en: "An error occurred, please try again" },
  "auth.switch_teacher": { ar: "معلم", en: "Teacher" },
  "auth.switch_student": { ar: "طالب", en: "Student" },
  "auth.student.notice": { ar: "تسجيل الدخول من جهاز جديد سيسجل خروجك من الأجهزة الأخرى.", en: "Logging in from a new device will log you out from other devices." },
  "auth.error.required": { ar: "من فضلك أدخل البريد الإلكتروني وكلمة المرور", en: "Please enter email and password" },
  "auth.error.name": { ar: "من فضلك أدخل اسمك الكامل", en: "Please enter your full name" },

  // Dashboard sidebar
  "sidebar.categories": { ar: "المواد والامتحانات", en: "Categories & Exams" },
  "sidebar.create": { ar: "إنشاء اختبار جديد", en: "Create New Quiz" },
  "sidebar.students": { ar: "الصفوف والطلاب", en: "Classes & Students" },
  "sidebar.enrollment": { ar: "روابط التسجيل التلقائي", en: "Enrollment Links" },
  "sidebar.leaderboard": { ar: "لوحة الأوائل", en: "Leaderboard" },
  "sidebar.analytics": { ar: "تحليلات المنصة", en: "Analytics" },
  "sidebar.history": { ar: "سجل المحاولات", en: "Attempt History" },
  "sidebar.import": { ar: "استيراد امتحان", en: "Import Exam" },
  "sidebar.subscriptions": { ar: "باقات الاشتراك", en: "Subscriptions" },
  "sidebar.admin": { ar: "بوابة الإدارة", en: "Admin Portal" },
  "sidebar.menu": { ar: "القائمة الرئيسية", en: "Main Menu" },
  "sidebar.content": { ar: "المحتوى", en: "Content" },
  "sidebar.classes": { ar: "الصفوف", en: "Classes" },
  "sidebar.sources": { ar: "المصادر", en: "Sources" },
  "sidebar.students_tab": { ar: "الطلاب", en: "Students" },
  "sidebar.registrations": { ar: "تسجيل الطلاب", en: "Registrations" },
  "sidebar.preview": { ar: "معاينة الطالب", en: "Student Preview" },
  "sidebar.results": { ar: "النتائج", en: "Results" },
  "sidebar.tools": { ar: "الأدوات", en: "Tools" },
  "sidebar.ai": { ar: "بيئة AI", en: "AI Environment" },
   "sidebar.admin_portal": { ar: "الإدارة", en: "Admin Portal" },

  "dashboard.title": { ar: "لوحة تحكم المعلم", en: "Teacher Dashboard" },
  "dashboard.subtitle": { ar: "Quiz Maker", en: "Quiz Maker" },
  "dashboard.wipe": { ar: "حذف الكل", en: "Wipe All" },
  "dashboard.theme": { ar: "المظهر", en: "Theme" },
};

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");

  const dir = lang === "ar" ? "rtl" : "ltr";

  const t = (key: string): string => {
    const entry = translations[key];
    if (!entry) return key;
    return entry[lang];
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, dir, t }}>
      <div dir={dir}>
        {children}
      </div>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}