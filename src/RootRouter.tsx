import React from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import LoginView from "./components/auth/LoginView";
import StudentDashboard from "./components/student/StudentDashboard";
import StudentTestPortal from "./components/student/StudentTestPortal";
import JoinFormPage from "./components/public/JoinFormPage";
import ConfirmEnrollmentPage from "./components/public/ConfirmEnrollmentPage";
import PublicQuizTakePage from "./components/public/PublicQuizTakePage";
import QuizLinkPage from "./components/public/QuizLinkPage";
import StudentRegisterPage from "./components/student/StudentRegisterPage";
import App from "./App";

type PublicRoute =
  | { type: "join"; teacherId: string }
  | { type: "confirm"; teacherId: string; classId: string }
  | { type: "exam"; token: string }
  | { type: "quiz-link"; token: string };

function matchPublicRoute(pathname: string): PublicRoute | null {
  const joinMatch = pathname.match(/^\/join\/([^/]+)\/?$/);
  if (joinMatch) return { type: "join", teacherId: joinMatch[1] };

  const confirmMatch = pathname.match(/^\/confirm\/([^/]+)\/([^/]+)\/?$/);
  if (confirmMatch) return { type: "confirm", teacherId: confirmMatch[1], classId: confirmMatch[2] };

  const examMatch = pathname.match(/^\/exam\/([^/]+)\/?$/);
  if (examMatch) return { type: "exam", token: examMatch[1] };

  const quizLinkMatch = pathname.match(/^\/q\/([^/]+)\/?$/);
  if (quizLinkMatch) return { type: "quiz-link", token: quizLinkMatch[1] };

  return null;
}

export default function RootRouter() {
  const { role, loading, teacherUser, isAdmin } = useAuth();

  const publicRoute = matchPublicRoute(window.location.pathname);
  if (publicRoute?.type === "join") return <JoinFormPage teacherId={publicRoute.teacherId} />;
  if (publicRoute?.type === "confirm") {
    return <ConfirmEnrollmentPage teacherId={publicRoute.teacherId} classId={publicRoute.classId} />;
  }
  if (publicRoute?.type === "exam") return <PublicQuizTakePage token={publicRoute.token} />;
  if (publicRoute?.type === "quiz-link") return <QuizLinkPage token={publicRoute.token} />;

  // Student self-registration page
  if (window.location.pathname === "/student-register") return <StudentRegisterPage />;

  // Student test portal (admin impersonation)
  if (window.location.pathname === "/student-test") return <StudentTestPortal />;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="animate-spin text-indigo-600" size={36} />
      </div>
    );
  }

  if (role === "student") return <StudentDashboard />;
  if (role === "teacher" && teacherUser) return <App />;

  return <LoginView />;
}
