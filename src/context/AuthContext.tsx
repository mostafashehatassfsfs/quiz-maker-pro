import React, { createContext, useContext, useEffect, useState } from "react";
import { StudentProfile } from "../types";

interface TeacherMockUser {
  uid: string;
  id: string;
  name: string;
  email: string;
  getIdToken: () => Promise<string>;
}

interface AuthContextValue {
  role: "teacher" | "student" | null;
  loading: boolean;
  teacherUser: TeacherMockUser | null;
  isAdmin: boolean;
  student: StudentProfile | null;
  loginTeacher: (email: string, password: string) => Promise<void>;
  signupTeacher: (name: string, email: string, password: string) => Promise<void>;
  logoutTeacher: () => Promise<void>;
  loginStudent: (email: string, password: string) => Promise<void>;
  logoutStudent: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STUDENT_TOKEN_KEY = "quiz_student_token";
const TEACHER_TOKEN_KEY = "quiz_teacher_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [teacherUser, setTeacherUser] = useState<TeacherMockUser | null>(null);
  const [teacherAuthResolved, setTeacherAuthResolved] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [studentAuthResolved, setStudentAuthResolved] = useState(false);

  // Restore teacher session
  useEffect(() => {
    async function restoreTeacher() {
      const token = localStorage.getItem(TEACHER_TOKEN_KEY);
      if (!token) {
        setTeacherAuthResolved(true);
        return;
      }
      try {
        const res = await fetch("/api/auth/teacher-me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("invalid");
        const data = await res.json();
        setTeacherUser({
          uid: data.id,
          id: data.id,
          name: data.name,
          email: data.email,
          getIdToken: async () => localStorage.getItem(TEACHER_TOKEN_KEY) || "",
        });
        setIsAdmin(!!data.is_admin);
      } catch {
        localStorage.removeItem(TEACHER_TOKEN_KEY);
        setTeacherUser(null);
        setIsAdmin(false);
      } finally {
        setTeacherAuthResolved(true);
      }
    }
    restoreTeacher();
  }, []);

  // Restore student session
  useEffect(() => {
    async function restoreStudent() {
      const token = localStorage.getItem(STUDENT_TOKEN_KEY);
      if (!token) {
        setStudentAuthResolved(true);
        return;
      }
      try {
        const res = await fetch("/api/student/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("invalid session");
        setStudent(await res.json());
      } catch {
        localStorage.removeItem(STUDENT_TOKEN_KEY);
        setStudent(null);
      } finally {
        setStudentAuthResolved(true);
      }
    }
    restoreStudent();
  }, []);

  const loginTeacher = async (email: string, password: string) => {
    const res = await fetch("/api/auth/teacher-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "فشل تسجيل الدخول");

    localStorage.setItem(TEACHER_TOKEN_KEY, data.token);
    setTeacherUser({
      uid: data.teacher.id,
      id: data.teacher.id,
      name: data.teacher.name,
      email: data.teacher.email,
      getIdToken: async () => localStorage.getItem(TEACHER_TOKEN_KEY) || "",
    });
    setIsAdmin(!!data.teacher.is_admin);
  };

  const signupTeacher = async (name: string, email: string, password: string) => {
    const res = await fetch("/api/auth/teacher-signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "فشل إنشاء الحساب");

    localStorage.setItem(TEACHER_TOKEN_KEY, data.token);
    setTeacherUser({
      uid: data.teacher.id,
      id: data.teacher.id,
      name: data.teacher.name,
      email: data.teacher.email,
      getIdToken: async () => localStorage.getItem(TEACHER_TOKEN_KEY) || "",
    });
    setIsAdmin(!!data.teacher.is_admin);
  };

  const logoutTeacher = async () => {
    localStorage.removeItem(TEACHER_TOKEN_KEY);
    setTeacherUser(null);
    setIsAdmin(false);
  };

  const loginStudent = async (email: string, password: string) => {
    const res = await fetch("/api/auth/student-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "فشل تسجيل الدخول");
    localStorage.setItem(STUDENT_TOKEN_KEY, data.token);
    setStudent(data.student);
  };

  const logoutStudent = async () => {
    const token = localStorage.getItem(STUDENT_TOKEN_KEY);
    if (token) {
      try {
        await fetch("/api/auth/student-logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(STUDENT_TOKEN_KEY);
    setStudent(null);
  };

  const role: "teacher" | "student" | null = student ? "student" : teacherUser ? "teacher" : null;
  const loading = !teacherAuthResolved || !studentAuthResolved;

  return (
    <AuthContext.Provider
      value={{
        role,
        loading,
        teacherUser,
        isAdmin,
        student,
        loginTeacher,
        signupTeacher,
        logoutTeacher,
        loginStudent,
        logoutStudent,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export function getStudentToken(): string | null {
  return localStorage.getItem(STUDENT_TOKEN_KEY);
}
