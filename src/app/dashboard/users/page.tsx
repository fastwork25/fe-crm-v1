"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Role } from "@/types";
import {
  UserCog,
  Plus,
  X,
  Shield,
  User as UserIcon,
  Power,
  PowerOff,
} from "lucide-react";
import { validatePassword } from "@/lib/validation";

interface UserItem {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  roles: { id: string; name: string }[];
}

export default function UsersPage() {
  const { hasPermission, hasRole, user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create User Modal
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    role_ids: [] as string[],
  });
  const [saving, setSaving] = useState(false);

  // Assign Role Modal
  const [assignUser, setAssignUser] = useState<UserItem | null>(null);
  const [assignRoleIds, setAssignRoleIds] = useState<string[]>([]);

  // Toggle status loading per user
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const canManage = hasPermission("user.manage");
  const isSuperAdmin = hasRole("Super Admin");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get("/api/roles/users/list"),
        api.get("/api/roles"),
      ]);
      setUsers(usersRes.data.data || []);
      setRoles(rolesRes.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal memuat data user");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setForm({ email: "", password: "", full_name: "", role_ids: [] });
  };

  const handleCreate = async () => {
    if (!form.email || !form.password) {
      setError("Email dan password wajib diisi");
      return;
    }
    const passError = validatePassword(form.password);
    if (passError) {
      setError(passError);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      // 1. Create user
      const res = await api.post("/api/auth/register", {
        email: form.email,
        password: form.password,
        full_name: form.full_name || undefined,
      });

      const newUserId = res.data.data?.id;

      // 2. Assign roles if selected
      if (newUserId && form.role_ids.length > 0) {
        await api.post("/api/roles/assign", {
          user_id: newUserId,
          role_ids: form.role_ids,
        });
      }

      setSuccess("User berhasil dibuat");
      setShowCreate(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal membuat user");
    } finally {
      setSaving(false);
    }
  };

  const openAssign = (user: UserItem) => {
    setAssignUser(user);
    setAssignRoleIds(user.roles.map((r) => r.id));
    setError("");
    setSuccess("");
  };

  const handleAssign = async () => {
    if (!assignUser) return;
    setSaving(true);
    setError("");
    try {
      await api.post("/api/roles/assign", {
        user_id: assignUser.id,
        role_ids: assignRoleIds,
      });
      setSuccess("Role berhasil diupdate");
      setAssignUser(null);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal assign role");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (user: UserItem) => {
    if (!isSuperAdmin) {
      setError("Hanya Super Admin yang dapat mengubah status user");
      return;
    }

    if (currentUser?.id === user.id) {
      setError("Anda tidak bisa menonaktifkan akun sendiri");
      return;
    }

    const nextStatus = !user.is_active;
    const confirmMsg = nextStatus
      ? `Aktifkan user "${user.full_name || user.email}"?`
      : `Nonaktifkan user "${user.full_name || user.email}"? User tidak akan bisa login.`;

    if (!window.confirm(confirmMsg)) return;

    setTogglingId(user.id);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/api/roles/users/${user.id}/status`, {
        is_active: nextStatus,
      });

      // Optimistic update
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, is_active: nextStatus } : u
        )
      );

      setSuccess(
        nextStatus
          ? `User ${user.full_name || user.email} berhasil diaktifkan`
          : `User ${user.full_name || user.email} berhasil dinonaktifkan`
      );
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal mengubah status user");
      // Refresh on error to sync state
      fetchData();
    } finally {
      setTogglingId(null);
    }
  };

  const toggleRole = (
    roleId: string,
    list: string[],
    setter: (v: string[]) => void
  ) => {
    setter(
      list.includes(roleId)
        ? list.filter((id) => id !== roleId)
        : [...list, roleId]
    );
  };

  if (!canManage) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <p className="text-red-600 dark:text-red-400">
          Anda tidak memiliki akses ke halaman ini.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2">
            <UserCog className="w-6 h-6 text-brand-600 dark:text-brand-400" />
            Users
          </h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
            Kelola user, assign role, dan status aktif
          </p>
        </div>
        <Button
          onClick={() => {
            setShowCreate(true);
            setError("");
            setSuccess("");
          }}
          size="sm"
        >
          <Plus className="w-4 h-4" />
          Create User
        </Button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-900 text-brand-600 dark:text-brand-400 text-sm rounded-lg px-4 py-3">
          {success}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-500 dark:text-stone-500">
            Loading...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-stone-500 dark:text-stone-500">
            Belum ada user
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800 text-left text-stone-500 dark:text-stone-400">
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">
                    Roles
                  </th>
                  <th className="px-4 py-3 font-medium hidden md:table-cell">
                    Status
                  </th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">
                    Created
                  </th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {users.map((user) => {
                  const isSelf = currentUser?.id === user.id;
                  const isToggling = togglingId === user.id;

                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-stone-50 dark:hover:bg-stone-800/40 transition-colors ${
                        !user.is_active ? "opacity-60" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-600 dark:text-brand-300 font-semibold text-sm shrink-0">
                            {user.full_name?.[0] ||
                              user.email[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-stone-900 dark:text-stone-50 truncate">
                              {user.full_name || "—"}
                              {isSelf && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-500">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-stone-500 dark:text-stone-500 truncate">
                              {user.email}
                            </p>
                            {/* Mobile: show roles + status under name */}
                            <div className="flex flex-wrap gap-1 mt-1 sm:hidden">
                              {user.roles.length === 0 ? (
                                <span className="text-xs text-stone-400 dark:text-stone-500">
                                  No role
                                </span>
                              ) : (
                                user.roles.map((r) => (
                                  <span
                                    key={r.id}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300"
                                  >
                                    {r.name}
                                  </span>
                                ))
                              )}
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded ${
                                  user.is_active
                                    ? "bg-green-500/20 text-green-700 dark:text-green-400"
                                    : "bg-red-500/20 text-red-600 dark:text-red-400"
                                }`}
                              >
                                {user.is_active ? "Active" : "Inactive"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {user.roles.length === 0 ? (
                            <span className="text-xs text-stone-400 dark:text-stone-500">
                              No role
                            </span>
                          ) : (
                            user.roles.map((r) => (
                              <span
                                key={r.id}
                                className="text-xs px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300"
                              >
                                {r.name}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            user.is_active
                              ? "bg-green-500/20 text-green-700 dark:text-green-400"
                              : "bg-red-500/20 text-red-600 dark:text-red-400"
                          }`}
                        >
                          {user.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-stone-500 dark:text-stone-500 text-xs">
                        {new Date(user.created_at).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Toggle Status — Super Admin only */}
                          {isSuperAdmin && !isSelf && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleStatus(user)}
                              disabled={isToggling}
                              title={
                                user.is_active
                                  ? "Nonaktifkan user"
                                  : "Aktifkan user"
                              }
                              className={
                                user.is_active
                                  ? "text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-950/30"
                                  : "text-green-700 border-green-200 hover:bg-green-50 dark:text-green-400 dark:border-green-900 dark:hover:bg-green-950/30"
                              }
                            >
                              {isToggling ? (
                                <span className="text-xs">...</span>
                              ) : user.is_active ? (
                                <>
                                  <PowerOff className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">
                                    Nonaktifkan
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Power className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">
                                    Aktifkan
                                  </span>
                                </>
                              )}
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openAssign(user)}
                          >
                            <Shield className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Roles</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========== Create User Modal ========== */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50 flex items-center gap-2">
                <Plus className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                Create User
              </h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 dark:text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <Input
                id="create-email"
                label="Email"
                type="email"
                placeholder="user@company.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Input
                id="create-password"
                label="Password"
                type="password"
                placeholder="Min 8, huruf besar, kecil, angka"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
              <Input
                id="create-name"
                label="Full Name (optional)"
                type="text"
                placeholder="John Doe"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
              />

              {/* Select Roles */}
              <div>
                <label className="block text-sm font-medium text-stone-600 dark:text-stone-300 mb-2">
                  Assign Roles
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {roles.map((role) => (
                    <label
                      key={role.id}
                      className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        form.role_ids.includes(role.id)
                          ? "border-brand-500/50 bg-brand-600/10"
                          : "border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.role_ids.includes(role.id)}
                        onChange={() =>
                          toggleRole(role.id, form.role_ids, (v) =>
                            setForm({ ...form, role_ids: v })
                          )
                        }
                        className="rounded border-stone-300 dark:border-stone-600 text-brand-500 focus:ring-brand-500"
                      />
                      <div>
                        <p className="text-sm text-stone-900 dark:text-stone-50">
                          {role.name}
                        </p>
                        {role.description && (
                          <p className="text-xs text-stone-500 dark:text-stone-500">
                            {role.description}
                          </p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleCreate}
                  isLoading={saving}
                >
                  Create
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== Assign Role Modal ========== */}
      {assignUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50 flex items-center gap-2">
                <Shield className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                Assign Roles
              </h3>
              <button
                onClick={() => setAssignUser(null)}
                className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 dark:text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4 flex items-center gap-3 p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50">
              <div className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-600 dark:text-brand-300 font-semibold text-sm">
                {assignUser.full_name?.[0] ||
                  assignUser.email[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-stone-900 dark:text-stone-50 truncate">
                  {assignUser.full_name || "—"}
                </p>
                <p className="text-xs text-stone-500 truncate">
                  {assignUser.email}
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto mb-6">
              {roles.map((role) => (
                <label
                  key={role.id}
                  className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    assignRoleIds.includes(role.id)
                      ? "border-brand-500/50 bg-brand-600/10"
                      : "border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={assignRoleIds.includes(role.id)}
                    onChange={() =>
                      toggleRole(role.id, assignRoleIds, setAssignRoleIds)
                    }
                    className="rounded border-stone-300 dark:border-stone-600 text-brand-500 focus:ring-brand-500"
                  />
                  <div>
                    <p className="text-sm text-stone-900 dark:text-stone-50">
                      {role.name}
                    </p>
                    {role.description && (
                      <p className="text-xs text-stone-500 dark:text-stone-500">
                        {role.description}
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setAssignUser(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleAssign}
                isLoading={saving}
              >
                Save Roles
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
