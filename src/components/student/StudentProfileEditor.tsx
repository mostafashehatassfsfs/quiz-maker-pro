import React, { useEffect, useState } from "react";
import { User, Camera, Save, Loader2, AlertCircle, ChevronRight } from "lucide-react";

interface ForumProfile {
  id: string; name: string; email: string; avatar_url: string; username: string; bio: string;
}

export default function StudentProfileEditor({ onBack, previewToken }: { onBack: () => void; previewToken?: string }) {
  const [profile, setProfile] = useState<ForumProfile | null>(null);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const token = previewToken || localStorage.getItem("quiz_student_token");
  const authHeaders = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetch("/api/forum/profile", { headers: authHeaders })
      .then((r) => r.json())
      .then((p) => {
        setProfile(p);
        setUsername(p.username || p.name || "");
        setBio(p.bio || "");
        setAvatarUrl(p.avatar_url || "");
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/forum/profile", {
        method: "PUT", headers: authHeaders,
        body: JSON.stringify({ username: username.trim(), bio: bio.trim(), avatar_url: avatarUrl.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "فشل الحفظ");
      setSuccess(true);
    } catch (err: any) { setError(err.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <button onClick={onBack} className="flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer hover:underline">
        <ChevronRight size={14} /> العودة
      </button>
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex items-center gap-2">
          <User size={18} className="text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800">الملف الشخصي</h3>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </div>
        )}
        {success && (
          <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700">تم حفظ الملف الشخصي بنجاح!</div>
        )}

        {/* Avatar */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-24 h-24 rounded-full bg-indigo-50 border-2 border-indigo-100 flex items-center justify-center overflow-hidden">
            {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : <Camera size={32} className="text-indigo-300" />}
          </div>
          <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="رابط الصورة الرمزية (URL)"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-center" dir="ltr" />
        </div>

        {/* Username */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 block mb-1">اسم المستخدم</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm" />
        </div>

        {/* Bio */}
        <div>
          <label className="text-[10px] font-bold text-slate-500 block mb-1">نبذة عني</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)}
            rows={4} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs resize-none" />
        </div>

        <button onClick={handleSave} disabled={saving}
          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          حفظ التغييرات
        </button>
      </div>
    </div>
  );
}
