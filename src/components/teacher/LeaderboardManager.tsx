import React, { useEffect, useState, useRef } from "react";
import { Trophy, Plus, Loader2, Trash2, Edit3, ChevronUp, ChevronDown, X, Upload } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchLeaderboardEntries,
  addLeaderboardEntry,
  updateLeaderboardEntry,
  deleteLeaderboardEntry,
  reorderLeaderboardEntries,
} from "../../lib/db";
import { LeaderboardEntry } from "../../types";
import LeaderboardCard from "../shared/LeaderboardCard";

const emptyForm = { student_name: "", photo_url: "", achievement_text: "", score_label: "" };

export default function LeaderboardManager() {
  const { teacherUser } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    if (!teacherUser) return;
    setLoading(true);
    try {
      setEntries(await fetchLeaderboardEntries(teacherUser.uid));
    } catch (e) {
      console.error("Error loading leaderboard", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherUser]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const openEditForm = (entry: LeaderboardEntry) => {
    setEditingId(entry.id);
    setForm({
      student_name: entry.student_name,
      photo_url: entry.photo_url || "",
      achievement_text: entry.achievement_text || "",
      score_label: entry.score_label || "",
    });
    setIsFormOpen(true);
  };

  const handleUploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("فشل الرفع");
      const data = await res.json();
      setForm(prev => ({ ...prev, photo_url: data.url }));
    } catch {
      alert("فشل رفع الصورة");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherUser || !form.student_name.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateLeaderboardEntry(editingId, form);
      } else {
        await addLeaderboardEntry(teacherUser.uid, form, entries.length);
      }
      setIsFormOpen(false);
      await load();
    } catch (e) {
      console.error("Error saving leaderboard entry", e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل تريد حذف هذا الطالب من لوحة الأوائل؟")) return;
    await deleteLeaderboardEntry(id);
    await load();
  };

  const move = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= entries.length) return;
    const reordered = [...entries];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setEntries(reordered);
    await reorderLeaderboardEntries(reordered.map((e, idx) => ({ id: e.id, order: idx })));
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Trophy className="text-amber-500" size={22} />
            <span>لوحة الأوائل</span>
          </h2>
          <p className="text-xs text-slate-500 font-bold mt-1">أضف طلابك المتفوقين، كل واحد بكارت مستقل خاص به</p>
        </div>
        <button
          onClick={openAddForm}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
        >
          <Plus size={15} />
          <span>إضافة طالب متفوق</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-indigo-600" size={28} />
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
          <Trophy className="mx-auto text-slate-300 mb-4" size={32} />
          <p className="text-sm font-bold text-slate-700">لسه مفيش طلاب في لوحة الأوائل</p>
          <p className="text-xs text-slate-400 mt-1">ابدأ بإضافة أول طالب متفوق ليظهر لباقي طلابك كتحفيز</p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, index) => (
            <LeaderboardCard
              key={entry.id}
              rank={index + 1}
              studentName={entry.student_name}
              photoUrl={entry.photo_url}
              achievementText={entry.achievement_text}
              scoreLabel={entry.score_label}
              actions={
                <>
                  <button
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    onClick={() => move(index, 1)}
                    disabled={index === entries.length - 1}
                    className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown size={14} />
                  </button>
                  <button
                    onClick={() => openEditForm(entry)}
                    className="p-2 rounded-lg border border-slate-200 text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-base">
                {editingId ? "تعديل بيانات الطالب" : "إضافة طالب متفوق"}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">اسم الطالب *</label>
                <input
                  value={form.student_name}
                  onChange={(e) => setForm({ ...form, student_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">صورة الطالب (اختياري)</label>
                <div className="flex gap-2">
                  <input
                    value={form.photo_url}
                    onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
                    placeholder="رابط صورة أو ارفع من جهازك"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    dir="ltr"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadPhoto(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                  </button>
                </div>
                {form.photo_url && (
                  <div className="mt-2 w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                    <img
                      src={form.photo_url.startsWith("/uploads/") ? form.photo_url : form.photo_url}
                      alt="preview"
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                    />
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">تسمية الدرجة (اختياري)</label>
                <input
                  value={form.score_label}
                  onChange={(e) => setForm({ ...form, score_label: e.target.value })}
                  placeholder="مثال: 98% في امتحان الشهر"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">ملاحظة/إنجاز (اختياري)</label>
                <textarea
                  value={form.achievement_text}
                  onChange={(e) => setForm({ ...form, achievement_text: e.target.value })}
                  rows={2}
                  placeholder="مثال: تفوق مستمر طوال الترم في مادة الكيمياء"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "إضافة للوحة"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
