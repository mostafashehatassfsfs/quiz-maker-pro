export interface Subject {
  id: string;
  name: string;
  icon?: string;
  color?: string;
  created_at: string;
}

export interface Category {
  id: string;
  teacher_id: string;
  subject_id?: string | null;
  name: string;
  icon?: string;
  color?: string;
  created_at: string;
}

export interface Subcategory {
  id: string;
  teacher_id: string;
  category_id: string;
  name: string;
  created_at: string;
}

export interface Question {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation?: string;
  image_url?: string;
}

export interface Quiz {
  id: string;
  teacher_id: string;
  category_id: string;
  subcategory_id: string | null;
  title: string;
  duration_minutes: number;
  questions: Question[];
  assigned_class_ids: string[];
  public_share_enabled: boolean;
  public_share_token: string | null;
  created_at: string;
}

export interface Answer {
  question_text: string;
  options: string[];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  explanation?: string;
  image_url?: string;
}

export interface QuizAttempt {
  id: string;
  quiz_id: string | null;
  quiz_title: string;
  category_name: string;
  subcategory_name: string | null;
  teacher_id: string | null;
  class_id: string | null;
  student_id: string | null;
  student_name: string | null;
  is_external: boolean;
  date_taken: string;
  duration_minutes_allotted: number;
  time_taken_seconds: number;
  auto_submitted: boolean;
  score: number;
  total_questions: number;
  percentage: number;
  answers: Answer[];
}

// ============================================================
// Phase 1: Teacher / Student roles & auth
// ============================================================

export type UserRole = "teacher" | "student";

export interface TeacherProfile {
  id: string;
  name: string;
  email: string;
  country?: string | null;
  subscription_status: "trial" | "active" | "expired";
  subscription_plan?: string | null;
  subscription_expires_at?: string | null;
  token_balance?: number;
  active_package_id?: string | null;
  active_package_expires_at?: string | null;
  created_at: string;
}

export interface SchoolClass {
  id: string;
  teacher_id: string;
  name: string;
  created_at: string;
}

export interface StudentProfile {
  id: string;
  teacher_id: string;
  class_id: string;
  section_id?: string | null;
  name: string;
  email: string;
  country?: string | null;
  registration_status?: "pending" | "approved";
  first_login_completed?: boolean;
  first_login_at?: string | null;
  created_at?: string;
}

export interface StudentLoginResponse {
  token: string;
  student: StudentProfile;
}

// ============================================================
// Phase 1B: automated enrollment + admin
// ============================================================

export interface PendingRegistration {
  id: string;
  teacher_id: string;
  name: string;
  email: string;
  step_a_at: string | null;
  step_b_class_id: string | null;
  step_b_at: string | null;
  status: "pending" | "issued" | "rejected";
  approval_status?: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface AdminTeacherSummary {
  id: string;
  name: string;
  email: string;
  subscription_status: "trial" | "active" | "expired";
  subscription_plan?: string | null;
  subscription_expires_at?: string | null;
  token_balance?: number;
}

// ============================================================
// Phase 2: quiz sharing (internal + external) & student exam-taking
// ============================================================

export interface StudentQuizSummary {
  id: string;
  title: string;
  duration_minutes: number;
  question_count: number;
  category_name: string;
  subcategory_name: string | null;
  already_attempted: boolean;
  best_percentage: number | null;
}

export interface StudentExamQuestion {
  question_text: string;
  options: string[];
  image_url?: string;
}

export interface StudentExamData {
  id: string;
  title: string;
  duration_minutes: number;
  questions: StudentExamQuestion[];
}

export interface GradedAnswer {
  question_text: string;
  options: string[];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  explanation?: string;
  image_url?: string;
}

export interface GradedAttemptResult {
  id: string;
  quiz_title: string;
  score: number;
  total_questions: number;
  percentage: number;
  answers: GradedAnswer[];
}

// ============================================================
// Phase 3: Leaderboard
// ============================================================

export interface LeaderboardEntry {
  id: string;
  teacher_id: string;
  student_name: string;
  photo_url?: string | null;
  achievement_text?: string | null;
  score_label?: string | null;
  order: number;
  created_at: string;
}

// ============================================================
// Phase 4: Admin Portal & Dashboard Types
// ============================================================

export interface AdminStats {
  teachers: {
    total: number;
    active: number;
    new_last_30: number;
    new_last_7: number;
    new_by_day: Record<string, number>;
  };
  students: {
    total: number;
    new_last_30: number;
    new_last_7: number;
    new_by_day: Record<string, number>;
    by_country: Record<string, number>;
  };
  quizzes: {
    total: number;
    total_questions: number;
    by_category: Record<string, number>;
    public_share_enabled: number;
  };
  attempts: {
    total: number;
    last_7: number;
    avg_score: number;
    avg_duration_seconds: number;
    by_day: Record<string, number>;
    by_quiz: Array<{
      quiz_id: string;
      title: string;
      count: number;
      avg_score: number;
    }>;
  };
  requests: {
    pending: number;
    total: number;
    by_type: { demo: number; payment: number };
  };
  revenue: {
    total: number;
    this_month: number;
    purchases_count: number;
    by_month: Record<string, number>;
  };
  subscription_dist: { active: number; trial: number; expired: number };
  top_teachers: Array<{
    teacher_id: string;
    name: string;
    quiz_count: number;
    student_count: number;
    attempt_count: number;
  }>;
}

export interface SystemHealth {
  db: {
    size_bytes: number;
    collections: Record<string, number>;
    last_save_at: string;
  };
  server: {
    uptime_seconds: number;
    memory_usage_mb: number;
    cpu_load: number;
  };
  api: {
    requests_last_minute: number;
    avg_latency_ms: number;
    error_rate_last_hour: number;
  };
}

export interface AuditLogEntry {
  id: string;
  admin_email: string;
  action: string;
  resource: string;
  resource_id: string | null;
  details: Record<string, any>;
  created_at: string;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  is_super: boolean;
  created_at: string;
  permissions?: string[];
  permissions_count?: number;
  user_count?: number;
}

export interface AdminPermission {
  id: string;
  key: string;
  created_at: string;
}

export interface AdminUser {
  id: string;
  teacher_id: string;
  email: string;
  is_legacy: boolean;
  is_super: boolean;
  created_at: string;
  roles?: AdminRole[];
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  enabled: boolean;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface DemoRequest {
  id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_email: string;
  type: "demo" | "payment";
  status: "pending" | "approved" | "rejected";
  phone?: string;
  vodafone_number?: string;
  amount?: number;
  plan_id?: string;
  created_at: string;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  subscription_status: string;
  subscription_plan: string;
  subscription_expires_at: string | null;
  token_balance?: number;
  active_package_id?: string | null;
  active_package_expires_at?: string | null;
  quizzes_count?: number;
  questions_count?: number;
  students_count?: number;
  country?: string | null;
}

export interface StudentStats {
  id: string;
  name: string;
  email: string;
  teacher_name: string;
  class_name: string;
  attempts_count: number;
  created_at: string;
  country?: string | null;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  tokens_included: number;
  duration_value: number;
  duration_unit: "day" | "week" | "month" | "year";
  duration_days: number;
  max_quizzes: number;
  max_questions: number;
  sort_order: number;
  is_active: boolean;
  is_visible: boolean;
  description?: string;
}

export interface PurchaseRecord {
  id: string;
  teacher_id: string;
  plan_id: string;
  amount_paid: number;
  tokens_granted: number;
  status: string;
  purchased_at: string;
  expires_at: string;
}

export interface Source {
  id: string;
  teacher_id: string;
  name: string;
  type: "text" | "image";
  content?: string;
  file_type?: string | null;
  created_at: string;
}