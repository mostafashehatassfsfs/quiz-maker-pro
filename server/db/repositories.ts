import { query } from "./pool.js";

// ─── Teachers ───────────────────────────────────────────────
export const teachersRepo = {
  async findById(id: string) {
    const { rows } = await query("SELECT * FROM teachers WHERE id = $1", [id]);
    return rows[0] || null;
  },
  async findByEmail(email: string) {
    const { rows } = await query("SELECT * FROM teachers WHERE email = $1", [email.toLowerCase().trim()]);
    return rows[0] || null;
  },
  async create(data: {
    id: string; name: string; email: string; password_hash: string; subscription_status?: string;
  }) {
    await query(
      `INSERT INTO teachers (id,name,email,password_hash,subscription_status,created_at,updated_at)
       VALUES ($1,$2,$3,$4,$5,NOW(),NOW())`,
      [data.id, data.name, data.email.toLowerCase().trim(), data.password_hash, data.subscription_status || "trial"]
    );
    return this.findById(data.id);
  },
  async update(id: string, fields: Record<string, any>) {
    const keys = Object.keys(fields);
    if (!keys.length) return;
    const setClauses = keys.map((k, i) => `"${k}" = $${i + 2}`);
    await query(`UPDATE teachers SET ${setClauses.join(", ")}, updated_at = NOW() WHERE id = $1`,
      [id, ...keys.map((k) => fields[k])]);
  },
  async findAll() {
    const { rows } = await query("SELECT * FROM teachers ORDER BY created_at DESC");
    return rows;
  },
};

// ─── Students ───────────────────────────────────────────────
export const studentsRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM students WHERE teacher_id = $1 ORDER BY name", [teacherId]);
    return rows;
  },
  async findById(id: string) {
    const { rows } = await query("SELECT * FROM students WHERE id = $1", [id]);
    return rows[0] || null;
  },
  async create(data: {
    id: string; teacher_id: string; name: string; email: string;
    password_hash: string; class_id?: string; section_id?: string;
  }) {
    const { rows } = await query(
      `INSERT INTO students (id,teacher_id,name,email,password_hash,class_id,section_id,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW()) RETURNING *`,
      [data.id, data.teacher_id, data.name, data.email, data.password_hash,
       data.class_id || null, data.section_id || null]
    );
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM students WHERE id = $1", [id]);
  },
};

// ─── Classes ────────────────────────────────────────────────
export const classesRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM classes WHERE teacher_id = $1 ORDER BY name", [teacherId]);
    return rows;
  },
  async create(data: { id: string; teacher_id: string; name: string }) {
    const { rows } = await query(
      "INSERT INTO classes (id,teacher_id,name,created_at) VALUES ($1,$2,$3,NOW()) RETURNING *",
      [data.id, data.teacher_id, data.name]);
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM classes WHERE id = $1", [id]);
  },
};

// ─── Sections ───────────────────────────────────────────────
export const sectionsRepo = {
  async findByClass(classId: string) {
    const { rows } = await query("SELECT * FROM class_sections WHERE class_id = $1 ORDER BY name", [classId]);
    return rows;
  },
  async create(data: { id: string; class_id: string; name: string }) {
    const { rows } = await query(
      "INSERT INTO class_sections (id,class_id,name,created_at) VALUES ($1,$2,$3,NOW()) RETURNING *",
      [data.id, data.class_id, data.name]);
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM class_sections WHERE id = $1", [id]);
  },
};

// ─── Categories ─────────────────────────────────────────────
export const categoriesRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM categories WHERE teacher_id = $1 ORDER BY sort_order, name", [teacherId]);
    return rows;
  },
  async create(data: { id: string; teacher_id: string; name: string; icon?: string; color?: string }) {
    const { rows } = await query(
      "INSERT INTO categories (id,teacher_id,name,icon,color,sort_order,created_at) VALUES ($1,$2,$3,$4,$5,0,NOW()) RETURNING *",
      [data.id, data.teacher_id, data.name, data.icon || null, data.color || null]);
    return rows[0];
  },
  async update(id: string, fields: { name?: string; icon?: string; color?: string }) {
    const keys = Object.keys(fields);
    if (!keys.length) return;
    const setClauses = keys.map((k, i) => `"${k}" = $${i + 2}`);
    await query(`UPDATE categories SET ${setClauses.join(", ")} WHERE id = $1`, [id, ...keys.map((k) => (fields as any)[k])]);
  },
  async delete(id: string) {
    await query("DELETE FROM categories WHERE id = $1", [id]);
  },
};

// ─── Subcategories ──────────────────────────────────────────
export const subcategoriesRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM subcategories WHERE teacher_id = $1 ORDER BY name", [teacherId]);
    return rows;
  },
  async create(data: { id: string; teacher_id: string; category_id: string; name: string }) {
    const { rows } = await query(
      "INSERT INTO subcategories (id,teacher_id,category_id,name,created_at) VALUES ($1,$2,$3,$4,NOW()) RETURNING *",
      [data.id, data.teacher_id, data.category_id, data.name]);
    return rows[0];
  },
  async update(id: string, name: string) {
    await query("UPDATE subcategories SET name = $1 WHERE id = $2", [name, id]);
  },
  async delete(id: string) {
    await query("DELETE FROM subcategories WHERE id = $1", [id]);
  },
};

// ─── Quizzes ────────────────────────────────────────────────
export const quizzesRepo = {
  async findByTeacher(teacherId: string, includeQuestions = false) {
    const select = includeQuestions ? "*" : "id,teacher_id,category_id,subcategory_id,title,duration_minutes,created_at";
    const { rows } = await query(`SELECT ${select} FROM quizzes WHERE teacher_id = $1 ORDER BY created_at DESC`, [teacherId]);
    return rows;
  },
  async findById(id: string) {
    const { rows } = await query("SELECT * FROM quizzes WHERE id = $1", [id]);
    return rows[0] || null;
  },
  async create(data: {
    id: string; teacher_id: string; category_id: string; subcategory_id?: string;
    title: string; duration_minutes: number; questions: any[];
  }) {
    const { rows } = await query(
      `INSERT INTO quizzes (id,teacher_id,category_id,subcategory_id,title,duration_minutes,questions,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,NOW()) RETURNING *`,
      [data.id, data.teacher_id, data.category_id, data.subcategory_id || null,
       data.title, data.duration_minutes, JSON.stringify(data.questions)]);
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM quizzes WHERE id = $1", [id]);
  },
};

// ─── Attempts ───────────────────────────────────────────────
export const attemptsRepo = {
  async findByTeacher(teacherId: string, limit = 200) {
    const { rows } = await query(
      "SELECT * FROM attempts WHERE teacher_id = $1 ORDER BY date_taken DESC LIMIT $2", [teacherId, limit]);
    return rows;
  },
  async create(data: {
    id: string; teacher_id: string; quiz_id?: string; quiz_title: string;
    category_name?: string; subcategory_name?: string; class_id?: string;
    student_id?: string; student_name: string; is_external?: boolean;
    duration_minutes_allotted: number; score: number; total_questions: number;
    percentage: number; time_taken_seconds: number; auto_submitted?: boolean; answers: any[];
  }) {
    const { rows } = await query(
      `INSERT INTO attempts (id,teacher_id,quiz_id,quiz_title,category_name,subcategory_name,
        class_id,student_id,student_name,is_external,duration_minutes_allotted,
        score,total_questions,percentage,time_taken_seconds,auto_submitted,answers,date_taken)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,NOW()) RETURNING *`,
      [data.id, data.teacher_id, data.quiz_id || null, data.quiz_title,
       data.category_name || "", data.subcategory_name || null, data.class_id || null,
       data.student_id || null, data.student_name, data.is_external || false,
       data.duration_minutes_allotted, data.score, data.total_questions,
       data.percentage, data.time_taken_seconds, data.auto_submitted || false,
       JSON.stringify(data.answers)]);
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM attempts WHERE id = $1", [id]);
  },
  async countByTeacher(teacherId: string) {
    const { rows } = await query("SELECT COUNT(*)::int AS count FROM attempts WHERE teacher_id = $1", [teacherId]);
    return rows[0].count;
  },
};

// ─── Pending Registrations ──────────────────────────────────
export const pendingRegRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM pending_registrations WHERE teacher_id = $1 ORDER BY created_at DESC", [teacherId]);
    return rows;
  },
  async create(data: { id: string; teacher_id: string; name: string; email: string; class_id?: string }) {
    const { rows } = await query(
      "INSERT INTO pending_registrations (id,teacher_id,name,email,class_id,status,created_at) VALUES ($1,$2,$3,$4,$5,'pending',NOW()) RETURNING *",
      [data.id, data.teacher_id, data.name, data.email, data.class_id || null]);
    return rows[0];
  },
  async updateStatus(id: string, status: string) {
    await query("UPDATE pending_registrations SET status = $1 WHERE id = $2", [status, id]);
  },
  async delete(id: string) {
    await query("DELETE FROM pending_registrations WHERE id = $1", [id]);
  },
};

// ─── Leaderboard ────────────────────────────────────────────
export const leaderboardRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM leaderboard_entries WHERE teacher_id = $1 ORDER BY sort_order", [teacherId]);
    return rows;
  },
  async create(data: {
    id: string; teacher_id: string; student_name: string;
    photo_url?: string; achievement_text?: string; score_label?: string; sort_order?: number;
  }) {
    const { rows } = await query(
      `INSERT INTO leaderboard_entries (id,teacher_id,student_name,photo_url,achievement_text,score_label,sort_order,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW()) RETURNING *`,
      [data.id, data.teacher_id, data.student_name, data.photo_url || null,
       data.achievement_text || null, data.score_label || null, data.sort_order || 0]);
    return rows[0];
  },
  async update(id: string, fields: Record<string, any>) {
    const keys = Object.keys(fields);
    if (!keys.length) return;
    const setClauses = keys.map((k, i) => `"${k}" = $${i + 2}`);
    await query(`UPDATE leaderboard_entries SET ${setClauses.join(", ")} WHERE id = $1`,
      [id, ...keys.map((k) => fields[k])]);
  },
  async delete(id: string) {
    await query("DELETE FROM leaderboard_entries WHERE id = $1", [id]);
  },
};

// ─── Plans ──────────────────────────────────────────────────
export const plansRepo = {
  async findAll() {
    const { rows } = await query("SELECT * FROM plans WHERE is_active = true ORDER BY sort_order");
    return rows;
  },
  async seed() {
    const { rows } = await query("SELECT COUNT(*)::int AS count FROM plans");
    if (rows[0].count > 0) return;
    const defaults = [
      { id:"free", name:"نسخة تجريبية مجانية", price:0, tokens_included:0, max_quizzes:3, max_questions:30, duration_value:14, duration_unit:"day", duration_days:14, sort_order:1, description:"جرّب المنصة مجاناً لمدة 14 يوماً" },
      { id:"basic", name:"الباقة الأساسية - شهري", price:99, tokens_included:50, max_quizzes:20, max_questions:200, duration_value:1, duration_unit:"month", duration_days:30, sort_order:2, description:"للمعلمين المستقلين" },
      { id:"pro", name:"الباقة الاحترافية - شهري", price:199, tokens_included:150, max_quizzes:100, max_questions:2000, duration_value:1, duration_unit:"month", duration_days:30, sort_order:3, description:"الأكثر طلباً" },
      { id:"pro-year", name:"الباقة الاحترافية - سنوي", price:1599, tokens_included:2000, max_quizzes:99999, max_questions:99999, duration_value:1, duration_unit:"year", duration_days:365, sort_order:4, description:"وفر 33%" },
      { id:"school", name:"باقة المؤسسات", price:4999, tokens_included:5000, max_quizzes:99999, max_questions:99999, duration_value:1, duration_unit:"year", duration_days:365, sort_order:5, description:"للمدارس والمؤسسات" },
    ];
    for (const p of defaults) {
      await query(
        `INSERT INTO plans (id,name,price,tokens_included,max_quizzes,max_questions,duration_value,duration_unit,duration_days,sort_order,description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [p.id,p.name,p.price,p.tokens_included,p.max_quizzes,p.max_questions,p.duration_value,p.duration_unit,p.duration_days,p.sort_order,p.description]);
    }
  },
};

// ─── Sources ────────────────────────────────────────────────
export const sourcesRepo = {
  async findByTeacher(teacherId: string) {
    const { rows } = await query("SELECT * FROM sources WHERE teacher_id = $1 ORDER BY created_at DESC", [teacherId]);
    return rows;
  },
  async create(data: {
    id: string; teacher_id: string; name: string; type?: string;
    content?: string; file_type?: string; file_url?: string;
  }) {
    const { rows } = await query(
      `INSERT INTO sources (id,teacher_id,name,type,content,file_type,file_url,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW()) RETURNING *`,
      [data.id, data.teacher_id, data.name, data.type || "file",
       data.content || null, data.file_type || null, data.file_url || null]);
    return rows[0];
  },
  async delete(id: string) {
    await query("DELETE FROM sources WHERE id = $1", [id]);
  },
};
