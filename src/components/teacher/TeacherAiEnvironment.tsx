import React, { useEffect, useState } from "react";
import { Sparkles, FileText, Image, MessageSquareText, Key, Brain, Bot, ChevronRight, Bell, BookOpen, Check, X, AlertCircle, Loader2, Wifi, WifiOff, Server, Send, Upload, Copy, Trash2 } from "lucide-react";
import TeacherApiKeysManager from "./TeacherApiKeysManager";
import TeacherNotificationSender from "./TeacherNotificationSender";

type AiEnvTab = "keys" | "notifications" | "tools";

interface AiTool {
  id: string; title: string; desc: string; icon: React.ReactNode; color: string;
}

const PREFERRED_LABELS: Record<string, string> = {
  gemini: "Google Gemini", openai: "OpenAI", deepseek: "DeepSeek",
  groq: "Groq", pollinations: "Pollinations AI", auto: "تلقائي",
};

export default function TeacherAiEnvironment({ onTabChange }: { onTabChange?: (tab: string) => void }) {
  const [activeTab, setActiveTab] = useState<AiEnvTab>("tools");
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [keyStatus, setKeyStatus] = useState<{ configured: number; total: number } | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [preferredProvider, setPreferredProvider] = useState("gemini");
  const [preferredOpen, setPreferredOpen] = useState(false);

  const token = localStorage.getItem("quiz_teacher_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  useEffect(() => {
    const fetchStatus = async () => {
      setLoadingStatus(true);
      try {
        const [keysRes, prefRes] = await Promise.all([
          fetch("/api/teacher/provider-keys", { headers: authHeaders }),
          fetch("/api/teacher/preferred-provider", { headers: authHeaders }),
        ]);
        if (keysRes.ok) {
          const data = await keysRes.json();
          setKeyStatus({ configured: data.filter((p: any) => p.configured).length, total: data.length });
        }
        if (prefRes.ok) {
          const data = await prefRes.json();
          setPreferredProvider(data.provider || "gemini");
        }
      } catch {} finally { setLoadingStatus(false); }
    };
    fetchStatus();
  }, []);

  const handleSetPreferred = async (provider: string) => {
    try {
      const res = await fetch("/api/teacher/preferred-provider", {
        method: "PUT", headers: authHeaders,
        body: JSON.stringify({ provider }),
      });
      if (res.ok) setPreferredProvider(provider);
    } catch {}
    setPreferredOpen(false);
  };

  const tabs: { id: AiEnvTab; label: string; icon: React.ReactNode }[] = [
    { id: "tools", label: "أدوات AI", icon: <Bot size={14} /> },
    { id: "keys", label: "مفاتيح API", icon: <Key size={14} /> },
    { id: "notifications", label: "الإشعارات", icon: <Bell size={14} /> },
  ];

  const renderTabBar = () => (
    <div className="flex gap-2 mb-4 flex-wrap">
      {tabs.map((tab) => (
        <button key={tab.id} onClick={() => { setActiveTab(tab.id); setActiveTool(null); }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeTab === tab.id && !activeTool ? "bg-indigo-600 text-white shadow-xs" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}>
          {tab.icon} {tab.label}
        </button>
      ))}
    </div>
  );

  if (activeTab === "keys") return (
    <div className="space-y-4">
      {renderTabBar()}
      <TeacherApiKeysManager />
    </div>
  );

  if (activeTab === "notifications") return (
    <div className="space-y-4">
      {renderTabBar()}
      <TeacherNotificationSender />
    </div>
  );

  const tools: (AiTool & { render: () => React.ReactNode })[] = [
    {
      id: "generate-quiz", title: "توليد امتحان من موضوع",
      desc: "اكتب موضوعاً واختر الصعوبة ليولد لك AI امتحاناً كاملاً",
      icon: <Brain size={22} />, color: "amber",
      render: () => <InlineQuizGenerator token={token!} authHeaders={authHeaders} />,
    },
    {
      id: "generate-image", title: "توليد وصف صور للأسئلة",
      desc: "أنشئ أوصافاً دقيقة للصور لتوضيح أسئلتك الدراسية",
      icon: <Image size={22} />, color: "emerald",
      render: () => <InlineImagePrompt token={token!} authHeaders={authHeaders} />,
    },
    {
      id: "parse-questions", title: "تحليل نصوص الأسئلة",
      desc: "الصق نصوص أسئلة من أي مصدر لتحويلها لامتحان منظم",
      icon: <MessageSquareText size={22} />, color: "blue",
      render: () => <InlineQuestionParser token={token!} authHeaders={authHeaders} />,
    },
    {
      id: "ocr", title: "استخراج أسئلة من الصور",
      desc: "ارفع صور الأسئلة لاستخراج النص وتحويله لامتحان",
      icon: <Image size={22} />, color: "rose",
      render: () => <InlineOcr token={token!} authHeaders={authHeaders} />,
    },
    {
      id: "generate-from-sources", title: "توليد امتحان من المصادر",
      desc: "إنشاء امتحانات متعددة من ملفات PDF وصور ونصوص قمت برفعها",
      icon: <FileText size={22} />, color: "violet",
      render: () => (
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-2xl p-6 text-center">
          <FileText size={32} className="mx-auto text-violet-400 mb-2" />
          <p className="text-sm font-bold text-violet-800">هذه الأداة متاحة من صفحة المصادر</p>
          <p className="text-[10px] text-violet-600 mt-1">اذهب لصفحة المصادر لإنشاء امتحانات من ملفاتك المرفوعة</p>
          <button onClick={() => onTabChange?.("sources")}
            className="mt-3 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer hover:bg-violet-700">
            الذهاب للمصادر
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4" dir="rtl">
      {renderTabBar()}

      {/* Key Status Banner */}
      {loadingStatus ? (
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-2 text-xs text-slate-400">
          <Loader2 size={14} className="animate-spin" /> جاري التحقق من حالة المفاتيح...
        </div>
      ) : keyStatus && keyStatus.configured === 0 ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
              <WifiOff size={18} className="text-rose-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-rose-900">لم يتم إعداد مفاتيح API</h3>
              <p className="text-[10px] text-rose-700 mt-1 leading-relaxed">
                جميع أدوات الذكاء الاصطناعي غير مفعلة حالياً لأنك لم تضف مفتاح API خاص بك.
                أضف مفتاح Gemini على الأقل من مزودي الخدمة لتفعيل كامل الإمكانيات.
              </p>
              <button onClick={() => setActiveTab("keys")}
                className="mt-2 px-4 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-bold cursor-pointer hover:bg-rose-700">
                الانتقال لإضافة مفتاح
              </button>
            </div>
          </div>
        </div>
      ) : keyStatus && keyStatus.configured > 0 ? (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
            <Wifi size={16} className="text-emerald-600" />
          </div>
          <div className="flex-1">
            <span className="text-xs font-bold text-emerald-800">
              تم إعداد {keyStatus.configured} من {keyStatus.total} مزود
            </span>
            {keyStatus.configured < keyStatus.total && (
              <p className="text-[10px] text-emerald-600 mt-0.5">بعض المزودين غير مقترنين — أضف المزيد من المفاتيح من إدارة المفاتيح</p>
            )}
          </div>
          <button onClick={() => setActiveTab("keys")}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-bold cursor-pointer hover:bg-emerald-700 shrink-0">
            إدارة
          </button>
        </div>
      ) : null}

      {/* Preferred Provider */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain size={15} className="text-indigo-600" />
            <div>
              <span className="text-[10px] font-bold text-slate-500">المزود الأساسي للذكاء الاصطناعي</span>
              <p className="text-xs font-bold text-slate-800">{PREFERRED_LABELS[preferredProvider] || preferredProvider}</p>
            </div>
          </div>
          <button onClick={() => setPreferredOpen(!preferredOpen)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer hover:bg-slate-50">
            تغيير
          </button>
        </div>
        {preferredOpen && (
          <div className="grid grid-cols-2 gap-1.5 mt-3 pt-3 border-t border-slate-100">
            {Object.entries(PREFERRED_LABELS).map(([id, name]) => (
              <button key={id} onClick={() => handleSetPreferred(id)}
                className={`px-2.5 py-2 rounded-xl text-[10px] font-bold cursor-pointer text-right ${
                  preferredProvider === id ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}>
                {name}
              </button>
            ))}
            <button onClick={() => setPreferredOpen(false)}
              className="px-2.5 py-2 rounded-xl text-[10px] font-bold text-rose-600 cursor-pointer bg-rose-50 hover:bg-rose-100 border border-rose-200">
              إلغاء
            </button>
          </div>
        )}
        <p className="text-[9px] text-slate-400 mt-2">
          المزود المستخدم في توليد الاختبارات، تحليل النصوص، توليد أوصاف الصور، وجميع مهام الذكاء الاصطناعي النصية.
        </p>
      </div>

      {/* Tool in use or tool grid */}
      {activeTool ? (
        <div className="space-y-3">
          <button onClick={() => setActiveTool(null)}
            className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 cursor-pointer hover:underline">
            → العودة للأدوات
          </button>
          {tools.find((t) => t.id === activeTool)?.render()}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tools.map((tool) => (
            <button key={tool.id} onClick={() => setActiveTool(tool.id)}
              className="bg-white border border-slate-200 rounded-2xl p-5 text-right hover:border-indigo-300 hover:shadow-md cursor-pointer transition-all group shadow-xs">
              <div className={`w-11 h-11 rounded-xl bg-${tool.color}-50 text-${tool.color}-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                {tool.icon}
              </div>
              <h3 className="text-sm font-bold text-slate-800">{tool.title}</h3>
              <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{tool.desc}</p>
              <div className="flex items-center gap-1 mt-2 text-[10px] font-bold text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity">
                افتح الأداة <ChevronRight size={12} />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ============ Inline Tools ============

function InlineQuizGenerator({ token, authHeaders }: { token: string; authHeaders: Record<string, string> }) {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [numQuestions, setNumQuestions] = useState(5);
  const [language, setLanguage] = useState("arabic");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true); setError(""); setQuestions(null);
    try {
      const res = await fetch("/api/ai/generate-quiz", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ topic: topic.trim(), difficulty, numQuestions, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التوليد");
      setQuestions(data.questions || data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="bg-white border border-amber-200 rounded-2xl p-5 shadow-xs space-y-4">
      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Brain size={16} className="text-amber-500" /> توليد امتحان من موضوع</h3>
      <div className="space-y-3">
        <div>
          <label className="text-[10px] font-bold text-slate-500 block mb-1">الموضوع</label>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="مثال: الجهاز الهضمي - الصف الثالث الإعدادي"
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-right" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">الصعوبة</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}
              className="w-full px-2 py-2.5 rounded-xl border border-slate-200 text-xs">
              <option>سهل</option><option>متوسط</option><option>صعب</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">عدد الأسئلة</label>
            <select value={numQuestions} onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full px-2 py-2.5 rounded-xl border border-slate-200 text-xs">
              {[3,5,10,15,20].map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">اللغة</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-2 py-2.5 rounded-xl border border-slate-200 text-xs">
              <option value="arabic">عربي</option><option value="english">English</option>
            </select>
          </div>
        </div>
        <button onClick={handleGenerate} disabled={loading || !topic.trim()}
          className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {loading ? "جاري التوليد..." : "توليد الامتحان"}
        </button>
      </div>
      {error && <p className="text-[10px] font-bold text-rose-600">{error}</p>}
      {questions && (
        <div className="space-y-2">
          <p className="text-[10px] font-bold text-emerald-600">✅ تم توليد {questions.length} سؤال</p>
          {questions.map((q, i) => (
            <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
              <p className="font-bold text-slate-800">{i + 1}. {q.question}</p>
              {q.options?.map((opt: string, j: number) => (
                <p key={j} className={`pr-4 ${opt.startsWith("*") || opt === q.correct ? "text-emerald-600 font-bold" : "text-slate-500"}`}>
                  {opt.startsWith("*") ? opt.slice(1) : opt} {opt.startsWith("*") || opt === q.correct ? "✓" : ""}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const IMAGE_PROVIDERS = [
  { id: "free", name: "مجاني (بدون مفتاح)", icon: "⚪" },
  { id: "openai", name: "OpenAI DALL-E 3", icon: "🟢", needsKey: true },
  { id: "fluxapi", name: "FluxAPI Kontext Pro", icon: "🔵", needsKey: true },
  { id: "pollinations", name: "Pollinations gptimage", icon: "🟣", needsKey: true },
  { id: "auto", name: "تلقائي (الأفضل فالأقل)", icon: "🤖" },
];

function InlineImagePrompt({ authHeaders }: { token: string; authHeaders: Record<string, string> }) {
  const [questionText, setQuestionText] = useState("");
  const [promptLoading, setPromptLoading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [generatedImage, setGeneratedImage] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("auto");

  const handleGeneratePrompt = async () => {
    if (!questionText.trim()) return;
    setPromptLoading(true); setError(""); setPrompt(""); setGeneratedImage("");
    try {
      const res = await fetch("/api/ai/generate-image-prompt", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ question_text: questionText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التوليد");
      setPrompt(data.prompt);
    } catch (err: any) { setError(err.message); }
    finally { setPromptLoading(false); }
  };

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setImageLoading(true); setError(""); setGeneratedImage("");
    try {
      const res = await fetch("/api/ai/generate-image", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ prompt, provider: selectedProvider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل توليد الصورة");
      setGeneratedImage(data.image);
    } catch (err: any) { setError(err.message); }
    finally { setImageLoading(false); }
  };

  const handleCopy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  return (
    <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs space-y-4">
      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Image size={16} className="text-emerald-500" /> توليد وصف الصورة وتوليدها</h3>
      <div>
        <label className="text-[10px] font-bold text-slate-500 block mb-1">نص السؤال</label>
        <textarea value={questionText} onChange={(e) => setQuestionText(e.target.value)} rows={3} placeholder="اكتب نص السؤال الذي تريد توليد صورة له..."
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-right resize-none" />
      </div>
      <button onClick={handleGeneratePrompt} disabled={promptLoading || !questionText.trim()}
        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
        {promptLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
        {promptLoading ? "جاري التوليد..." : "توليد وصف الصورة"}
      </button>
      {error && <p className="text-[10px] font-bold text-rose-600">{error}</p>}
      {prompt && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-bold text-emerald-600">✅ تم توليد الوصف</p>
              <button onClick={() => handleCopy(prompt)} className="text-[10px] text-indigo-600 cursor-pointer hover:underline flex items-center gap-1">
                {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? "تم النسخ" : "نسخ"}
              </button>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{prompt}</p>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1.5">مزود التوليد</label>
              <div className="grid grid-cols-2 gap-1.5">
                {IMAGE_PROVIDERS.map((p) => (
                  <button key={p.id} onClick={() => setSelectedProvider(p.id)}
                    className={`px-2.5 py-2 rounded-xl text-[10px] font-bold cursor-pointer transition-all text-right flex items-center gap-1.5 ${
                      selectedProvider === p.id
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}>
                    <span>{p.icon}</span> {p.name}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={handleGenerateImage} disabled={imageLoading}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
              {imageLoading ? <Loader2 size={14} className="animate-spin" /> : <Image size={14} />}
              {imageLoading ? "جاري توليد الصورة..." : "توليد الصورة من الوصف"}
            </button>
          </div>

          {generatedImage && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">✅ تم توليد الصورة بنجاح</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                <img src={generatedImage} alt="الصورة المولدة" className="w-full object-contain max-h-96" />
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleCopy(generatedImage)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer hover:bg-slate-50 flex items-center justify-center gap-1">
                  <Copy size={11} /> {copied ? "تم النسخ" : "نسخ الرابط"}
                </button>
                <a href={generatedImage} download="generated-image.png"
                  className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-[10px] font-bold cursor-pointer hover:bg-indigo-700 flex items-center justify-center gap-1">
                  <Image size={11} /> تحميل الصورة
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InlineQuestionParser({ authHeaders }: { token: string; authHeaders: Record<string, string> }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  const handleParse = async () => {
    if (!text.trim()) return;
    setLoading(true); setError(""); setQuestions(null);
    try {
      const res = await fetch("/api/ai/parse-questions", {
        method: "POST", headers: authHeaders,
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التحليل");
      setQuestions(data.questions || data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="bg-white border border-blue-200 rounded-2xl p-5 shadow-xs space-y-4">
      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><MessageSquareText size={16} className="text-blue-500" /> تحليل نصوص الأسئلة</h3>
      <div>
        <label className="text-[10px] font-bold text-slate-500 block mb-1">الصق النص</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="الصق نصوص الأسئلة هنا..."
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-right resize-none" />
      </div>
      <button onClick={handleParse} disabled={loading || !text.trim()}
        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
        {loading ? "جاري التحليل..." : "تحليل النص"}
      </button>
      {error && <p className="text-[10px] font-bold text-rose-600">{error}</p>}
      {questions && (
        <div className="space-y-2">
          <p className="text-[10px] font-bold text-emerald-600">✅ تم تحليل {questions.length} سؤال</p>
          {questions.map((q, i) => (
            <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
              <p className="font-bold text-slate-800">{i + 1}. {q.question}</p>
              {q.options?.map((opt: string, j: number) => (
                <p key={j} className={`pr-4 ${opt === q.correct ? "text-emerald-600 font-bold" : "text-slate-500"}`}>
                  {opt} {opt === q.correct ? "✓" : ""}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InlineOcr({ authHeaders }: { token: string; authHeaders: Record<string, string> }) {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setImage(file); setPreview(URL.createObjectURL(file)); setResult(""); }
  };

  const handleOcr = async () => {
    if (!image) return;
    setLoading(true); setError(""); setResult("");
    const formData = new FormData();
    formData.append("image", image);
    try {
      const res = await fetch("/api/ai/ocr", {
        method: "POST", headers: { Authorization: authHeaders.Authorization },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "فشل التعرف");
      setResult(data.text || data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  const handleCopy = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  return (
    <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-xs space-y-4">
      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Image size={16} className="text-rose-500" /> استخراج أسئلة من الصور</h3>
      <div className="flex items-center gap-3">
        <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 cursor-pointer hover:border-rose-300 text-xs text-slate-500">
          <Upload size={14} />
          {image ? image.name : "اختر صورة"}
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
        {preview && <img src={preview} className="w-16 h-16 rounded-xl object-cover border border-slate-200" />}
      </div>
      {image && (
        <button onClick={handleOcr} disabled={loading}
          className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {loading ? "جاري المعالجة..." : "استخراج النص"}
        </button>
      )}
      {error && <p className="text-[10px] font-bold text-rose-600">{error}</p>}
      {result && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-emerald-600">✅ تم الاستخراج</p>
            <button onClick={handleCopy} className="text-[10px] text-indigo-600 cursor-pointer hover:underline flex items-center gap-1">
              {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? "تم النسخ" : "نسخ"}
            </button>
          </div>
          <p className="text-xs text-slate-700 whitespace-pre-wrap">{result}</p>
        </div>
      )}
    </div>
  );
}
