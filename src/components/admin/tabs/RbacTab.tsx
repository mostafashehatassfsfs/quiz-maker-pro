import React, { useEffect, useState } from "react";
import { Shield, Users, Key, Plus, Trash2, Save, X, Loader2, Check, AlertTriangle } from "lucide-react";
import { fetchAdminRoles, fetchAdminPermissions, fetchAdminUsers, createAdminRole, updateAdminRole, deleteAdminRole, assignRoleToUser, revokeRoleFromUser } from "../../../lib/adminApi";
import ConfirmDialog from "../shared/ConfirmDialog";

export default function RbacTab() {
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [showNewRole, setShowNewRole] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPerms, setNewPerms] = useState<string[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [assignModal, setAssignModal] = useState<{ userId: string; userName: string } | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, p, u] = await Promise.all([fetchAdminRoles(), fetchAdminPermissions(), fetchAdminUsers()]);
      setRoles(r);
      setPermissions(p);
      setUsers(u);
    } catch (err: any) {
      setError(err.message || "فشل تحميل بيانات RBAC");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleCreateRole = async () => {
    if (!newName.trim()) return;
    setActionLoading("new");
    try {
      await createAdminRole({ name: newName, description: newDesc, permissions: newPerms });
      setSuccess("تم إنشاء الدور بنجاح ✅");
      setShowNewRole(false);
      setNewName(""); setNewDesc(""); setNewPerms([]);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateRole = async (roleId: string) => {
    setActionLoading(roleId);
    try {
      await updateAdminRole(roleId, { name: editName, description: editDesc, permissions: editPerms });
      setSuccess("تم تحديث الدور ✅");
      setEditingRole(null);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    setActionLoading(roleId);
    try {
      await deleteAdminRole(roleId);
      setSuccess("تم حذف الدور ✅");
      setDeleteConfirm(null);
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleAssignRole = async () => {
    if (!assignModal || !selectedRoleId) return;
    setActionLoading("assign");
    try {
      await assignRoleToUser(assignModal.userId, selectedRoleId);
      setSuccess("تم إسناد الدور ✅");
      setAssignModal(null);
      setSelectedRoleId("");
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevokeRole = async (userId: string, roleId: string) => {
    setActionLoading(`revoke-${userId}-${roleId}`);
    try {
      await revokeRoleFromUser(userId, roleId);
      setSuccess("تم إلغاء الدور ✅");
      await loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;

  return (
    <div className="space-y-6" dir="rtl">
      {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs flex items-center gap-2"><AlertTriangle size={14} /><span>{error}</span></div>}
      {success && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs flex items-center gap-2"><Check size={14} /><span>{success}</span></div>}

      {/* Roles Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Shield size={14} /> الأدوار والصلاحيات</h3>
          <button onClick={() => setShowNewRole(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-extrabold cursor-pointer flex items-center gap-1">
            <Plus size={12} /> دور جديد
          </button>
        </div>

        {showNewRole && (
          <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3">
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="اسم الدور" className="w-full p-2 rounded-lg border border-slate-200 text-xs font-bold" />
            <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="وصف الدور" className="w-full p-2 rounded-lg border border-slate-200 text-xs" />
            <div className="flex flex-wrap gap-2">
              {permissions.map((p) => (
                <label key={p.id} className="flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={newPerms.includes(p.key)} onChange={(e) => setNewPerms(e.target.checked ? [...newPerms, p.key] : newPerms.filter((k) => k !== p.key))} />
                  {p.key}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={handleCreateRole} disabled={actionLoading === "new"} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-40">
                {actionLoading === "new" ? <Loader2 className="animate-spin" size={12} /> : <Check size={12} />} حفظ
              </button>
              <button onClick={() => setShowNewRole(false)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer">إلغاء</button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {roles.map((role) => (
            <div key={role.id} className="border border-slate-200 rounded-xl p-4">
              {editingRole === role.id ? (
                <div className="space-y-3">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200 text-xs font-bold" />
                  <input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200 text-xs" />
                  <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                    {permissions.map((p) => (
                      <label key={p.id} className="flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer">
                        <input type="checkbox" checked={editPerms.includes(p.key)} onChange={(e) => setEditPerms(e.target.checked ? [...editPerms, p.key] : editPerms.filter((k) => k !== p.key))} />
                        {p.key}
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleUpdateRole(role.id)} disabled={actionLoading === role.id} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-40">
                      {actionLoading === role.id ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />} حفظ
                    </button>
                    <button onClick={() => setEditingRole(null)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-extrabold cursor-pointer"><X size={12} /> إلغاء</button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-800">{role.name}</span>
                      {role.is_super && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[8px] font-extrabold">Super</span>}
                      <span className="text-[10px] text-slate-400">{role.user_count || 0} مستخدم</span>
                    </div>
                    {!role.is_super && (
                      <div className="flex gap-1">
                        <button onClick={() => { setEditingRole(role.id); setEditName(role.name); setEditDesc(role.description || ""); setEditPerms(role.permissions || []); }} className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"><Key size={12} /></button>
                        <button onClick={() => setDeleteConfirm(role.id)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 size={12} /></button>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">{role.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(role.permissions || []).slice(0, 8).map((perm: string) => (
                      <span key={perm} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[8px] font-bold">{perm}</span>
                    ))}
                    {(role.permissions || []).length > 8 && <span className="text-[8px] text-slate-400">+{role.permissions.length - 8}</span>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Users Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <h3 className="text-xs font-extrabold text-slate-700 flex items-center gap-2"><Users size={14} /> مستخدمي الإدارة</h3>
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <div>
                <span className="font-bold text-xs text-slate-800">{u.email}</span>
                {u.is_super && <span className="mr-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[8px] font-extrabold">Super</span>}
                <div className="flex gap-1 mt-1">
                  {(u.roles || []).map((r: any) => (
                    <span key={r.id} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 text-[8px] font-bold flex items-center gap-1">
                      {r.name}
                      <button onClick={() => handleRevokeRole(u.id, r.id)} disabled={actionLoading === `revoke-${u.id}-${r.id}`} className="hover:text-rose-600 cursor-pointer">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <button onClick={() => setAssignModal({ userId: u.id, userName: u.email })} className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-[10px] font-extrabold cursor-pointer hover:bg-indigo-100">
                + إسناد دور
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Assign Role Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full mx-4 p-6 space-y-4" dir="rtl">
            <h3 className="text-sm font-extrabold text-slate-800">إسناد دور لـ {assignModal.userName}</h3>
            <select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)} className="w-full p-2 rounded-lg border border-slate-200 text-xs">
              <option value="">اختر دور...</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setAssignModal(null)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-extrabold cursor-pointer">إلغاء</button>
              <button onClick={handleAssignRole} disabled={!selectedRoleId || actionLoading === "assign"} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-40">
                {actionLoading === "assign" ? <Loader2 className="animate-spin" size={12} /> : "تأكيد"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!deleteConfirm} title="حذف الدور" message="هل أنت متأكد من حذف هذا الدور؟" variant="danger" loading={actionLoading === deleteConfirm} onConfirm={() => deleteConfirm && handleDeleteRole(deleteConfirm)} onCancel={() => setDeleteConfirm(null)} />
    </div>
  );
}