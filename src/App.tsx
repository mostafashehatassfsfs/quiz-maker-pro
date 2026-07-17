import React, { useEffect, useState } from "react";
import {
  Loader2, Sparkles, Users, History,
  CreditCard, ShieldAlert, BarChart3, Upload, GraduationCap, Medal, UserPlus, Brain, Eye, Layers, ClipboardList, BookOpen
} from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { useI18n } from "./context/I18nContext";
import Navigation from "./components/Navigation";
import ExamView from "./components/ExamView";
import ResultsView from "./components/ResultsView";
import HistoryView from "./components/HistoryView";
import StudentsManager from "./components/teacher/StudentsManager";
import EnrollmentManager from "./components/teacher/EnrollmentManager";
import LeaderboardManager from "./components/teacher/LeaderboardManager";
import SubscriptionView from "./components/teacher/SubscriptionView";
import AdminPortalView from "./components/admin/AdminPortalView";
import TeacherAnalyticsDashboard from "./components/teacher/TeacherAnalyticsDashboard";
import QuizResultsAnalytics from "./components/teacher/QuizResultsAnalytics";
import SourcesManager from "./components/teacher/SourcesManager";
import AiSourceExamGenerator from "./components/teacher/AiSourceExamGenerator";
import TeacherAiEnvironment from "./components/teacher/TeacherAiEnvironment";
import StudentPreview from "./components/teacher/StudentPreview";
import ClassesManager from "./components/teacher/ClassesManager";
import StudentRegistrationManager from "./components/teacher/StudentRegistrationManager";
import StudentRegisterPage from "./components/student/StudentRegisterPage";

import { Category, Subcategory, Quiz, QuizAttempt } from "./types";
import {
  fetchCategories, addCategory, updateCategory, deleteCategory,
  fetchSubcategories, addSubcategory, updateSubcategory, deleteSubcategory,
  fetchAllQuizzes, addQuiz, deleteQuiz,
  fetchQuizAttempts, addQuizAttempt, deleteQuizAttempt,
  wipeAllData,
} from "./lib/db";

type MainTab = "sources" | "students" | "results" | "subscriptions" | "admin-portal" | "ai-environment" | "student-preview" | "classes" | "student-registrations" | "student-register-page";

export default function App() {
  const { teacherUser, logoutTeacher, isAdmin } = useAuth();
  const { dir, t } = useI18n();

  const [currentMainTab, setCurrentMainTab] = useState<MainTab>("classes");

  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeSubcategoryId, setActiveSubcategoryId] = useState<string | null>(null);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeExamQuizId, setActiveExamQuizId] = useState<string | null>(null);
  const [activeResultAttemptId, setActiveResultAttemptId] = useState<string | null>(null);
  const [analyticsQuizId, setAnalyticsQuizId] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const [loading, setLoading] = useState(true);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);

  // Sub-tabs for merged sections
  const [studentsSubTab, setStudentsSubTab] = useState<"students" | "enrollment" | "leaderboard">("students");
  const [resultsSubTab, setResultsSubTab] = useState<"history" | "analytics">("history");
  const [sourcesSubTab, setSourcesSubTab] = useState<"upload" | "generate">("upload");

  const loadTeacherData = async () => {
    if (!teacherUser) return;
    setLoading(true);
    try {
      const [cats, subs, qzs, atts] = await Promise.all([
        fetchCategories(teacherUser.uid),
        fetchSubcategories(teacherUser.uid),
        fetchAllQuizzes(teacherUser.uid),
        fetchQuizAttempts(teacherUser.uid),
      ]);
      setCategories(cats);
      setSubcategories(subs);
      setQuizzes(qzs);
      setAttempts(atts);
    } catch (err) {
      console.error("Error fetching teacher dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTeacherData(); }, [teacherUser]);

  const handleAddCategory = async (name: string, icon?: string, color?: string) => {
    if (!teacherUser) return;
    const cat = await addCategory(teacherUser.uid, name, icon, color);
    setCategories((prev) => [...prev, cat]);
  };

  const handleEditCategory = async (id: string, name: string, icon?: string, color?: string) => {
    await updateCategory(id, name, icon, color);
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name, icon, color } : c)));
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setSubcategories((prev) => prev.filter((s) => s.category_id !== id));
    setQuizzes((prev) => prev.filter((q) => q.category_id !== id));
    setActiveCategoryId(null);
  };

  const handleAddSubcategory = async (categoryId: string, name: string) => {
    if (!teacherUser) return;
    const sub = await addSubcategory(teacherUser.uid, categoryId, name);
    setSubcategories((prev) => [...prev, sub]);
  };

  const handleEditSubcategory = async (id: string, name: string) => {
    await updateSubcategory(id, name);
    setSubcategories((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  };

  const handleDeleteSubcategory = async (id: string) => {
    await deleteSubcategory(id);
    setSubcategories((prev) => prev.filter((s) => s.id !== id));
    setQuizzes((prev) => prev.filter((q) => q.subcategory_id !== id));
    setActiveSubcategoryId(null);
  };

  const handleSaveGeneratedQuiz = async (quizData: {
    title: string;
    category_id: string;
    subcategory_id: string | null;
    duration_minutes: number;
    questions: any[];
  }) => {
    if (!teacherUser) return;
    const quiz = await addQuiz(teacherUser.uid, {
      title: quizData.title,
      category_id: quizData.category_id,
      subcategory_id: quizData.subcategory_id,
      duration_minutes: quizData.duration_minutes,
      questions: quizData.questions,
      created_at: new Date().toISOString(),
    });
    setQuizzes((prev) => [...prev, quiz]);
  };

  const handleDeleteQuiz = async (id: string) => {
    await deleteQuiz(id);
    setQuizzes((prev) => prev.filter((q) => q.id !== id));
    setActiveQuizId(null);
  };

  const handleMockExamSubmit = async (answers: (number | null)[], timeSpentSeconds: number, autoSubmitted: boolean) => {
    if (!teacherUser || !activeExamQuizId) return;
    const quiz = quizzes.find((q) => q.id === activeExamQuizId);
    if (!quiz) return;

    let score = 0;
    const gradedAnswers = quiz.questions.map((q, idx) => {
      const selectedIdx = answers[idx];
      const isCorrect = selectedIdx === q.correct_index;
      if (isCorrect) score++;
      return {
        question_text: q.question_text, image_url: q.image_url, options: q.options,
        correct_index: q.correct_index, selected_index: selectedIdx ?? -1,
        is_correct: isCorrect, explanation: q.explanation,
      };
    });

    const percentage = (score / quiz.questions.length) * 100;
    const attempt = await addQuizAttempt(teacherUser.uid, {
      quiz_id: quiz.id, quiz_title: quiz.title,
      category_name: categories.find((c) => c.id === quiz.category_id)?.name || "",
      subcategory_name: subcategories.find((s) => s.id === quiz.subcategory_id)?.name || null,
      teacher_id: teacherUser.uid, class_id: null, student_id: null,
      student_name: "المعلم (تجربة)", is_external: false,
      duration_minutes_allotted: quiz.duration_minutes, score,
      total_questions: quiz.questions.length, percentage,
      time_taken_seconds: timeSpentSeconds, auto_submitted: autoSubmitted,
      answers: gradedAnswers, date_taken: new Date().toISOString(),
    });

    setAttempts((prev) => [attempt, ...prev]);
    setActiveResultAttemptId(attempt.id);
    setActiveExamQuizId(null);
  };

  const handleDeleteAttempt = async (id: string) => {
    await deleteQuizAttempt(id);
    setAttempts((prev) => prev.filter((a) => a.id !== id));
    if (activeResultAttemptId === id) setActiveResultAttemptId(null);
  };

  const handleWipeData = async () => {
    if (!window.confirm("تحذير ⚠️: هل أنت متأكد من مسح كافة المواد والأسئلة والنتائج؟ لا يمكن التراجع عن هذا الإجراء.")) return;
    if (!teacherUser) return;
    await wipeAllData(teacherUser.uid);
    await loadTeacherData();
    setActiveCategoryId(null); setActiveSubcategoryId(null); setActiveQuizId(null);
    setActiveExamQuizId(null); setActiveResultAttemptId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="animate-spin text-indigo-600" size={36} />
      </div>
    );
  }

  const navigateTab = (tab: MainTab) => {
    setCurrentMainTab(tab);
    setActiveCategoryId(null); setActiveSubcategoryId(null); setActiveQuizId(null);
    setActiveExamQuizId(null); setActiveResultAttemptId(null); setAnalyticsQuizId(null);
  };

  const activeCategory = categories.find((c) => c.id === activeCategoryId);
  const activeSubcategory = subcategories.find((s) => s.id === activeSubcategoryId);
  const activeQuiz = quizzes.find((q) => q.id === activeQuizId);
  const activeExamQuiz = quizzes.find((q) => q.id === activeExamQuizId);
  const activeResultAttempt = attempts.find((a) => a.id === activeResultAttemptId);

  const sidebarBtnClass = (tab: MainTab) =>
    `w-full ${dir === "rtl" ? "text-right" : "text-left"} px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs font-bold transition-all cursor-pointer ${
      currentMainTab === tab
        ? "bg-indigo-600 text-white shadow-md shadow-indigo-100 dark:shadow-none"
        : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
    }`;

  const subTabBtnClass = (active: boolean) =>
    `px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
      active ? "bg-indigo-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <Navigation
        currentMainTab={currentMainTab}
        onTabChange={navigateTab}
        user={teacherUser}
        onLogin={async () => {}}
        onLogout={logoutTeacher}
        onWipeData={handleWipeData}
        onAddCategory={() => setIsCatModalOpen(true)}
        isAdmin={isAdmin}
      />

      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <aside className="hidden sm:flex flex-col w-56 border-l border-slate-200 dark:border-slate-800 p-4 space-y-1 shrink-0">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase px-4 pb-1">{t("sidebar.content")}</p>

          <button onClick={() => navigateTab("classes")} className={sidebarBtnClass("classes")}>
            <GraduationCap size={16} className="text-indigo-500" />
            <span>{t("sidebar.classes")}</span>
          </button>

          <button onClick={() => { navigateTab("sources"); setSourcesSubTab("upload"); }} className={sidebarBtnClass("sources")}>
            <Upload size={16} className="text-violet-500" />
            <span>{t("sidebar.sources")}</span>
          </button>

          <div className="border-t border-slate-100 dark:border-slate-800 my-2" />

          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase px-4 pb-1">{t("sidebar.students_tab")}</p>

          <button onClick={() => { navigateTab("students"); setStudentsSubTab("students"); }} className={sidebarBtnClass("students")}>
            <Users size={16} />
            <span>{t("sidebar.students_tab")}</span>
          </button>

          <button onClick={() => navigateTab("student-registrations")} className={sidebarBtnClass("student-registrations")}>
            <ClipboardList size={16} className="text-emerald-500" />
            <span>{t("sidebar.registrations")}</span>
          </button>

          <button onClick={() => navigateTab("student-preview")} className={sidebarBtnClass("student-preview")}>
            <Eye size={16} className="text-cyan-500" />
            <span>{t("sidebar.preview")}</span>
          </button>

          <button onClick={() => { navigateTab("results"); setResultsSubTab("history"); }} className={sidebarBtnClass("results")}>
            <BarChart3 className="text-violet-500" size={16} />
            <span>{t("sidebar.results")}</span>
          </button>

          <div className="border-t border-slate-100 dark:border-slate-800 my-2" />

          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase px-4 pb-1">{t("sidebar.tools")}</p>

          <button onClick={() => navigateTab("ai-environment")} className={sidebarBtnClass("ai-environment")}>
            <Brain size={16} className="text-purple-500" />
            <span>{t("sidebar.ai")}</span>
          </button>

          <button onClick={() => navigateTab("subscriptions")} className={sidebarBtnClass("subscriptions")}>
            <CreditCard size={16} className="text-emerald-500" />
            <span>{t("sidebar.subscriptions")}</span>
          </button>

          {isAdmin && (
            <button onClick={() => navigateTab("admin-portal")} className={sidebarBtnClass("admin-portal")}>
              <ShieldAlert size={16} className="text-rose-500" />
              <span className="text-rose-600 font-extrabold">{t("sidebar.admin_portal")}</span>
            </button>
          )}
        </aside>

        <main className="flex-1 p-4 sm:p-6 pb-24 sm:pb-8 overflow-y-auto">
          {activeExamQuiz && (
            <ExamView
              quiz={activeExamQuiz}
              category={categories.find((c) => c.id === activeExamQuiz.category_id)!}
              subcategory={subcategories.find((s) => s.id === activeExamQuiz.subcategory_id) || null}
              onSubmitExam={handleMockExamSubmit}
              onCancelExam={() => setActiveExamQuizId(null)}
            />
          )}

          {activeResultAttempt && !activeExamQuiz && (
            <ResultsView
              attempt={activeResultAttempt}
              quizExists={quizzes.some((q) => q.id === activeResultAttempt.quiz_id)}
              onBackToQuiz={() => { setActiveResultAttemptId(null); setActiveQuizId(activeResultAttempt.quiz_id); }}
              onBackToHome={() => { setActiveResultAttemptId(null); setActiveCategoryId(null); setActiveSubcategoryId(null); setActiveQuizId(null); }}
            />
          )}

          {!activeExamQuiz && !activeResultAttempt && (
            <>
              {currentMainTab === "sources" && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <button onClick={() => setSourcesSubTab("upload")} className={subTabBtnClass(sourcesSubTab === "upload")}>
                      <Upload size={14} className="inline ml-1" />رفع المصادر
                    </button>
                    <button onClick={() => setSourcesSubTab("generate")} className={subTabBtnClass(sourcesSubTab === "generate")}>
                      <Sparkles size={14} className="inline ml-1" />توليد امتحان
                    </button>
                  </div>
                  {sourcesSubTab === "upload" ? <SourcesManager /> : (
                    <AiSourceExamGenerator categories={categories} subcategories={subcategories} onGenerateQuiz={handleSaveGeneratedQuiz} />
                  )}
                </div>
              )}

              {currentMainTab === "students" && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <button onClick={() => setStudentsSubTab("students")} className={subTabBtnClass(studentsSubTab === "students")}>
                      <Users size={14} className="inline ml-1" />الطلاب
                    </button>
                    <button onClick={() => setStudentsSubTab("enrollment")} className={subTabBtnClass(studentsSubTab === "enrollment")}>
                      <UserPlus size={14} className="inline ml-1" />التسجيل
                    </button>
                    <button onClick={() => setStudentsSubTab("leaderboard")} className={subTabBtnClass(studentsSubTab === "leaderboard")}>
                      <Medal size={14} className="inline ml-1" />الأوائل
                    </button>
                  </div>
                  {studentsSubTab === "students" && <StudentsManager />}
                  {studentsSubTab === "enrollment" && <EnrollmentManager />}
                  {studentsSubTab === "leaderboard" && <LeaderboardManager />}
                </div>
              )}

              {currentMainTab === "results" && (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <button onClick={() => setResultsSubTab("history")} className={subTabBtnClass(resultsSubTab === "history")}>
                      <History size={14} className="inline ml-1" />سجل المحاولات
                    </button>
                    <button onClick={() => setResultsSubTab("analytics")} className={subTabBtnClass(resultsSubTab === "analytics")}>
                      <BarChart3 size={14} className="inline ml-1" />الإحصائيات
                    </button>
                  </div>
                  {resultsSubTab === "history" && (
                    <HistoryView
                      attempts={attempts}
                      onViewAttemptDetails={(att) => setActiveResultAttemptId(att.id)}
                      onDeleteAttempt={handleDeleteAttempt}
                      onBackToHome={() => navigateTab("classes")}
                    />
                  )}
                  {resultsSubTab === "analytics" && <TeacherAnalyticsDashboard quizzes={quizzes} attempts={attempts} />}
                </div>
              )}

              {currentMainTab === "ai-environment" && (
                <TeacherAiEnvironment onTabChange={(tab) => {
                  if (tab === "sources") { navigateTab("sources"); setSourcesSubTab("upload"); }
                }} />
              )}

              {currentMainTab === "classes" && <ClassesManager categories={categories} subcategories={subcategories} />}

              {currentMainTab === "student-registrations" && <StudentRegistrationManager />}

              {currentMainTab === "student-register-page" && <StudentRegisterPage />}

              {currentMainTab === "student-preview" && <StudentPreview />}

              {currentMainTab === "subscriptions" && <SubscriptionView />}

              {currentMainTab === "admin-portal" && isAdmin && <AdminPortalView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
