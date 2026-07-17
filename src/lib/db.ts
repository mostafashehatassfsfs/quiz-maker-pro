import { Category, Subcategory, Quiz, QuizAttempt, LeaderboardEntry } from "../types";

function getHeaders() {
  const token = localStorage.getItem("quiz_teacher_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiRequest<T>(url: string, method = "GET", body?: any): Promise<T> {
  const options: RequestInit = {
    method,
    headers: getHeaders(),
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "API Request Failed");
  }
  return data as T;
}

// ============================================================
// Categories
// ============================================================
export async function fetchCategories(teacherId: string): Promise<Category[]> {
  return apiRequest<Category[]>("/api/categories");
}

export async function addCategory(teacherId: string, name: string, icon?: string, color?: string): Promise<Category> {
  return apiRequest<Category>("/api/categories", "POST", { name, icon, color });
}

export async function updateCategory(id: string, name: string, icon?: string, color?: string): Promise<void> {
  await apiRequest<void>(`/api/categories/${id}`, "PATCH", { name, icon, color });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest<void>(`/api/categories/${id}`, "DELETE");
}

// ============================================================
// Subcategories
// ============================================================
export async function fetchSubcategories(teacherId: string): Promise<Subcategory[]> {
  return apiRequest<Subcategory[]>("/api/subcategories");
}

export async function addSubcategory(teacherId: string, categoryId: string, name: string): Promise<Subcategory> {
  return apiRequest<Subcategory>("/api/subcategories", "POST", { category_id: categoryId, name });
}

export async function updateSubcategory(id: string, name: string): Promise<void> {
  await apiRequest<void>(`/api/subcategories/${id}`, "PATCH", { name });
}

export async function deleteSubcategory(id: string): Promise<void> {
  await apiRequest<void>(`/api/subcategories/${id}`, "DELETE");
}

// ============================================================
// Quizzes
// ============================================================
export async function fetchAllQuizzes(teacherId: string): Promise<Quiz[]> {
  return apiRequest<Quiz[]>("/api/quizzes");
}

export async function addQuiz(
  teacherId: string,
  quiz: {
    category_id: string;
    subcategory_id: string | null;
    title: string;
    duration_minutes: number;
    questions: Quiz["questions"];
    created_at: string;
  }
): Promise<Quiz> {
  return apiRequest<Quiz>("/api/quizzes", "POST", quiz);
}

export async function deleteQuiz(id: string): Promise<void> {
  await apiRequest<void>(`/api/quizzes/${id}`, "DELETE");
}

// Internal sharing: publish/unpublish a quiz to a set of classes.
export async function updateQuizAssignedClasses(quizId: string, classIds: string[]): Promise<void> {
  await apiRequest<void>(`/api/quizzes/${quizId}/sharing`, "PATCH", { assigned_class_ids: classIds });
}

// External sharing: turn the public link on/off. Returns the token to display.
export async function setQuizPublicSharing(
  quizId: string,
  enabled: boolean,
  existingToken: string | null
): Promise<string | null> {
  const data = await apiRequest<{ public_share_token: string | null }>(`/api/quizzes/${quizId}/public`, "PATCH", {
    enabled,
    existingToken,
  });
  return data.public_share_token;
}

// ============================================================
// Attempts
// ============================================================
export async function addQuizAttempt(teacherId: string, attempt: Omit<QuizAttempt, "id">): Promise<QuizAttempt> {
  return apiRequest<QuizAttempt>("/api/attempts", "POST", attempt);
}

export async function fetchQuizAttempts(teacherId: string): Promise<QuizAttempt[]> {
  return apiRequest<QuizAttempt[]>("/api/attempts");
}

export async function deleteQuizAttempt(id: string): Promise<void> {
  await apiRequest<void>(`/api/attempts/${id}`, "DELETE");
}

export async function wipeAllData(teacherId: string): Promise<void> {
  await apiRequest<void>("/api/teacher/wipe", "POST");
}

// ============================================================
// Leaderboard
// ============================================================
export async function fetchLeaderboardEntries(teacherId: string): Promise<LeaderboardEntry[]> {
  return apiRequest<LeaderboardEntry[]>("/api/teacher/leaderboard");
}

export async function addLeaderboardEntry(
  teacherId: string,
  entry: { student_name: string; photo_url?: string | null; achievement_text?: string | null; score_label?: string | null },
  order: number
): Promise<LeaderboardEntry> {
  return apiRequest<LeaderboardEntry>("/api/teacher/leaderboard", "POST", entry);
}

export async function updateLeaderboardEntry(
  id: string,
  updates: { student_name?: string; photo_url?: string | null; achievement_text?: string | null; score_label?: string | null }
): Promise<void> {
  await apiRequest<void>(`/api/teacher/leaderboard/${id}`, "PATCH", updates);
}

export async function deleteLeaderboardEntry(id: string): Promise<void> {
  await apiRequest<void>(`/api/teacher/leaderboard/${id}`, "DELETE");
}

export async function reorderLeaderboardEntries(entries: { id: string; order: number }[]): Promise<void> {
  await apiRequest<void>("/api/teacher/leaderboard/reorder", "POST", { orders: entries });
}

// ============================================================
// OCR: Extract text from image using Gemini Vision
// ============================================================
export async function ocrFromImage(imageBase64: string, mimeType: string): Promise<{ title: string; questions: any[] }> {
  return apiRequest<{ title: string; questions: any[] }>("/api/ai/ocr", "POST", { image_url: imageBase64, file_type: mimeType });
}
