import React, { useEffect, useState, useRef, useCallback } from "react";
import { MessageSquare, MessageCircle, Send, AtSign, Image, User, ChevronLeft, ChevronRight, Loader2, AlertCircle, Plus, X, Camera, Clock, Award } from "lucide-react";

interface ForumExam {
  id: string; title: string; question_count: number; attempt_count: number; best_percentage: number; category_name: string;
}

interface ForumThread {
  id: string; quiz_id: string; question_index: number | null; title: string; content: string;
  student_id: string; student_name: string; created_at: string; reply_count: number;
  author_name: string; author_avatar: string;
}

interface ForumReply {
  id: string; thread_id: string; content: string; student_id: string; student_name: string;
  mentions: string[]; created_at: string; author_name: string; author_avatar: string;
}

interface StudentSearchResult {
  id: string; name: string; avatar_url: string;
}

interface ForumProfile {
  id: string; name: string; email: string; avatar_url: string; username: string; bio: string;
}

type ForumView = "exams" | "threads" | "thread" | "new-thread" | "profile";

export default function SmartForum({ studentId, classId, previewToken }: { studentId: string; classId?: string; previewToken?: string }) {
  const [view, setView] = useState<ForumView>("exams");
  const [exams, setExams] = useState<ForumExam[]>([]);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [activeThread, setActiveThread] = useState<ForumThread | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [profile, setProfile] = useState<ForumProfile | null>(null);
  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [selectedExam, setSelectedExam] = useState<ForumExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New thread form
  const [threadTitle, setThreadTitle] = useState("");
  const [threadContent, setThreadContent] = useState("");
  const [threadQuestionIndex, setThreadQuestionIndex] = useState<number>(-1);

  // Reply
  const [replyContent, setReplyContent] = useState("");
  const [mentionSearch, setMentionSearch] = useState("");
  const [mentionResults, setMentionResults] = useState<StudentSearchResult[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [cursorPos, setCursorPos] = useState(-1);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  // Profile edit
  const [editUsername, setEditUsername] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatar, setEditAvatar] = useState("");

  const [posting, setPosting] = useState(false);

  const token = previewToken || localStorage.getItem("quiz_student_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  const fetchJson = async (url: string) => {
    const res = await fetch(url, { headers: authHeaders });
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || "خطأ"); }
    return res.json();
  };

  const loadProfile = useCallback(async () => {
    try {
      const p = await fetchJson("/api/forum/profile");
      setProfile(p);
      setEditUsername(p.username || p.name);
      setEditBio(p.bio || "");
      setEditAvatar(p.avatar_url || "");
    } catch { /* ignore */ }
  }, []);

  const loadExams = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson("/api/forum/exams");
      setExams(data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  const loadThreads = useCallback(async (examId: string) => {
    setLoading(true);
    try {
      const data = await fetchJson(`/api/forum/exam/${examId}/threads`);
      setThreads(data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  const loadThread = useCallback(async (threadId: string) => {
    setLoading(true);
    try {
      const data = await fetchJson(`/api/forum/threads/${threadId}`);
      setActiveThread(data.thread);
      setReplies(data.replies || []);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadProfile(); loadExams(); }, []);

  const selectExam = (exam: ForumExam) => {
    setSelectedExam(exam);
    setSelectedExamId(exam.id);
    loadThreads(exam.id);
    setView("threads");
  };

  const openThread = (thread: ForumThread) => {
    loadThread(thread.id);
    setView("thread");
  };

  const handleCreateThread = async () => {
    if (!threadTitle.trim() || !threadContent.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/forum/threads", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({
          quiz_id: selectedExamId,
          question_index: threadQuestionIndex >= 0 ? threadQuestionIndex : undefined,
          title: threadTitle.trim(),
          content: threadContent.trim(),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "خطأ");
      setThreadTitle(""); setThreadContent(""); setThreadQuestionIndex(-1);
      loadThreads(selectedExamId);
      setView("threads");
    } catch (err: any) { setError(err.message); }
    finally { setPosting(false); }
  };

  const handleReply = async () => {
    if (!replyContent.trim() || !activeThread) return;
    setPosting(true);
    try {
      const mentions = extractMentions(replyContent);
      const res = await fetch(`/api/forum/threads/${activeThread.id}/replies`, {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ content: replyContent.trim(), mentions }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "خطأ");
      setReplyContent("");
      loadThread(activeThread.id);
    } catch (err: any) { setError(err.message); }
    finally { setPosting(false); }
  };

  const extractMentions = (text: string): string[] => {
    const matches = text.match(/@(\w+)/g);
    return matches ? matches.map(m => m.slice(1)) : [];
  };

  const handleReplyChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setReplyContent(val);
    const pos = e.target.selectionStart || 0;
    setCursorPos(pos);
    const before = val.slice(0, pos);
    const atMatch = before.match(/@(\w*)$/);
    if (atMatch) {
      const q = atMatch[1];
      setMentionSearch(q);
      setShowMentions(true);
      try {
        const results = await fetchJson(`/api/forum/students/search?q=${encodeURIComponent(q)}`);
        setMentionResults(results);
      } catch { setMentionResults([]); }
    } else {
      setShowMentions(false);
    }
  };

  const insertMention = (student: StudentSearchResult) => {
    const before = replyContent.slice(0, cursorPos);
    const after = replyContent.slice(cursorPos);
    const newBefore = before.replace(/@(\w*)$/, `@${student.name} `);
    setReplyContent(newBefore + after);
    setShowMentions(false);
    replyRef.current?.focus();
  };

  const handleSaveProfile = async () => {
    setPosting(true);
    try {
      const res = await fetch("/api/forum/profile", {
        method: "PUT", headers: authHeaders,
        body: JSON.stringify({ username: editUsername, bio: editBio, avatar_url: editAvatar }),
      });
      if (!res.ok) throw new Error("فشل");
      await loadProfile();
      setView("exams");
    } catch (err: any) { setError(err.message); }
    finally { setPosting(false); }
  };

  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
    catch { return d; }
  };

  if (view === "profile") {
    return (
      <div className="space-y-4" dir="rtl">
        <button onClick={() => setView("exams")} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer hover:underline">
          <ChevronRight size={14} /> العودة
        </button>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold text-slate-700">الملف الشخصي</h3>
          <div className="flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden">
              {editAvatar ? <img src={editAvatar} alt="" className="w-full h-full object-cover" /> : <Camera size={28} className="text-indigo-400" />}
            </div>
            <input value={editAvatar} onChange={(e) => setEditAvatar(e.target.value)} placeholder="رابط الصورة (URL)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">اسم المستخدم</label>
            <input value={editUsername} onChange={(e) => setEditUsername(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs mt-1" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500">نبذة عني</label>
            <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs mt-1 resize-none" />
          </div>
          <button onClick={handleSaveProfile} disabled={posting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
            {posting ? "جاري الحفظ..." : "حفظ الملف الشخصي"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-indigo-600" />
          <h2 className="text-lg font-extrabold text-slate-800">منتدى المناقشات الذكي</h2>
        </div>
        <button onClick={() => setView("profile")} className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer">
          <User size={14} /> {profile?.username || profile?.name || "الملف"}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle size={14} /><span>{error}</span>
        </div>
      )}

      {/* Exam Selection */}
      {view === "exams" && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 font-semibold">اختر امتحاناً لمناقشة أسئلته (تظهر فقط الامتحانات التي امتحنتها)</p>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>
          ) : exams.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <MessageCircle size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-400">لا توجد امتحانات متاحة للمناقشة</p>
              <p className="text-[10px] text-slate-300 mt-1">امتحن أي اختبار من لوحة التحكم أولاً لتظهر هنا</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {exams.map((exam) => (
                <div key={exam.id} onClick={() => selectExam(exam)}
                  className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-300 cursor-pointer transition-all space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{exam.title}</h3>
                      <p className="text-[10px] text-slate-400">{exam.category_name}</p>
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-indigo-600">{exam.best_percentage}%</p>
                      <p className="text-[9px] text-slate-400">أفضل نسبة</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><MessageCircle size={12} /> {exam.question_count} سؤال</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {exam.attempt_count} محاولة</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Threads List */}
      {view === "threads" && selectedExam && (
        <div className="space-y-3">
          <button onClick={() => { setView("exams"); setSelectedExam(null); }} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer hover:underline">
            <ChevronRight size={14} /> العودة للامتحانات
          </button>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">مناقشات: {selectedExam.title}</h3>
            <button onClick={() => setView("new-thread")}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1">
              <Plus size={12} /> مناقشة جديدة
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin" size={24} /></div>
          ) : threads.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <MessageCircle size={28} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">لا توجد مناقشات بعد. كن أول من يبدأ!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {threads.map((t) => (
                <div key={t.id} onClick={() => openThread(t)}
                  className="bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-300 cursor-pointer transition-all">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 overflow-hidden">
                      {t.author_avatar ? <img src={t.author_avatar} alt="" className="w-full h-full object-cover" /> : <User size={14} className="text-indigo-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800">{t.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {t.author_name} · {t.question_index !== null && t.question_index !== undefined ? `سؤال ${t.question_index + 1} · ` : ""}{formatDate(t.created_at)}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{t.content}</p>
                    </div>
                    <div className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1">
                      <MessageCircle size={11} /> {t.reply_count}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* New Thread */}
      {view === "new-thread" && selectedExam && (
        <div className="space-y-3">
          <button onClick={() => setView("threads")} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer hover:underline">
            <ChevronRight size={14} /> العودة للمناقشات
          </button>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-slate-700">مناقشة جديدة في: {selectedExam.title}</h3>
            <div>
              <label className="text-[10px] font-bold text-slate-500">رقم السؤال (اختياري)</label>
              <select value={threadQuestionIndex} onChange={(e) => setThreadQuestionIndex(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs mt-1 bg-white">
                <option value={-1}>مناقشة عامة</option>
                {Array.from({ length: selectedExam.question_count }, (_, i) => (
                  <option key={i} value={i}>سؤال {i + 1}</option>
                ))}
              </select>
            </div>
            <input value={threadTitle} onChange={(e) => setThreadTitle(e.target.value)}
              placeholder="عنوان المناقشة" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <textarea value={threadContent} onChange={(e) => setThreadContent(e.target.value)}
              placeholder="اكتب مناقشتك… يمكنك استخدام @اسم_الطالب للإشارة لزملائك"
              rows={5} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs resize-none" />
            <button onClick={handleCreateThread} disabled={posting || !threadTitle.trim() || !threadContent.trim()}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
              {posting ? <Loader2 className="animate-spin inline" size={14} /> : <Send size={14} className="inline ml-1" />}
              نشر المناقشة
            </button>
          </div>
        </div>
      )}

      {/* Thread Detail */}
      {view === "thread" && activeThread && (
        <div className="space-y-3">
          <button onClick={() => { setView("threads"); setActiveThread(null); }} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer hover:underline">
            <ChevronRight size={14} /> العودة للمناقشات
          </button>

          {/* Main thread */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden shrink-0">
                {activeThread.author_avatar ? <img src={activeThread.author_avatar} alt="" className="w-full h-full object-cover" /> : <User size={18} className="text-indigo-500" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">{activeThread.title}</h3>
                <p className="text-[10px] text-slate-400">
                  {activeThread.author_name} · {formatDate(activeThread.created_at)}
                  {activeThread.question_index !== null && activeThread.question_index !== undefined ? ` · سؤال ${activeThread.question_index + 1}` : ""}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed" dir="auto">{activeThread.content}</p>
          </div>

          {/* Replies */}
          <div className="space-y-2">
            {replies.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">لا توجد ردود بعد</p>
            )}
            {replies.map((r) => (
              <div key={r.id} className="bg-white border border-slate-100 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                    {r.author_avatar ? <img src={r.author_avatar} alt="" className="w-full h-full object-cover" /> : <User size={12} className="text-slate-400" />}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-700">{r.author_name}</p>
                    <p className="text-[9px] text-slate-400">{formatDate(r.created_at)}</p>
                  </div>
                  {r.mentions?.length > 0 && (
                    <span className="text-[9px] text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                      <AtSign size={9} className="inline" /> {r.mentions.length}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600" dir="auto">{r.content}</p>
              </div>
            ))}
          </div>

          {/* Reply box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
            <div className="relative">
              <textarea ref={replyRef} value={replyContent} onChange={handleReplyChange}
                placeholder="اكتب ردك… استخدم @ لذكر زميل"
                rows={3} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs resize-none" />
              {showMentions && mentionResults.length > 0 && (
                <div className="absolute bottom-full mb-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg p-1 max-h-32 overflow-y-auto">
                  {mentionResults.map((s) => (
                    <button key={s.id} onClick={() => insertMention(s)}
                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-indigo-50 text-xs cursor-pointer">
                      <div className="w-5 h-5 rounded-full bg-slate-100 overflow-hidden">
                        {s.avatar_url ? <img src={s.avatar_url} alt="" className="w-full h-full object-cover" /> : <User size={10} className="m-1 text-slate-400" />}
                      </div>
                      <span className="font-bold text-slate-700">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={handleReply} disabled={posting || !replyContent.trim()}
              className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
              {posting ? <Loader2 className="animate-spin inline" size={14} /> : <Send size={14} className="inline ml-1" />}
              إرسال الرد
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
