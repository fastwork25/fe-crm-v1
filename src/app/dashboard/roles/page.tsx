"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Role, Permission } from "@/types";
import { Shield, Plus, Pencil, Trash2, Check, X } from "lucide-react";

export default function RolesPage() {
  const { hasPermission } = useAuthStore();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Create role modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const canManage = hasPermission("role.manage");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        api.get("/api/roles"),
        api.get("/api/roles/permissions"),
      ]);
      setRoles(rolesRes.data.data || []);
      setPermissions(permsRes.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectRole = async (role: Role) => {
    setSelectedRole(role);
    setSuccess("");
    setError("");
    try {
      const res = await api.get(`/api/roles/${role.id}`);
      const fullRole = res.data.data;
      setSelectedRole(fullRole);
      setSelectedKeys((fullRole.permissions || []).map((p: Permission) => p.key));
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal memuat detail role");
    }
  };

  const togglePermission = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const savePermissions = async () => {
    if (!selectedRole) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.put(`/api/roles/${selectedRole.id}`, {
        permission_keys: selectedKeys,
      });
      setSuccess("Permission berhasil disimpan");
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  };

  const createRole = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await api.post("/api/roles", {
        name: newName.trim(),
        description: newDesc.trim() || undefined,
      });
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
      setSuccess("Role berhasil dibuat");
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal membuat role");
    } finally {
      setSaving(false);
    }
  };

  const deleteRole = async (role: Role) => {
    if (role.is_system) {
      setError("Role system tidak boleh dihapus");
      return;
    }
    if (!confirm(`Hapus role "${role.name}"?`)) return;
    try {
      await api.delete(`/api/roles/${role.id}`);
      if (selectedRole?.id === role.id) setSelectedRole(null);
      setSuccess("Role berhasil dihapus");
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menghapus role");
    }
  };

  // Group permissions
  const grouped = permissions.reduce<Record<string, Permission[]>>((acc, p) => {
    const group = p.group_name || "Other";
    if (!acc[group]) acc[group] = [];
    acc[group].push(p);
    return acc;
  }, {});

  if (!canManage) {
    return (
      <div className="p-8">
        <p className="text-red-600 dark:text-red-400">Anda tidak memiliki akses ke halaman ini.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2">
            <Shield className="w-6 h-6 text-brand-600 dark:text-brand-400" />
            Roles & Permissions
          </h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
            Kelola role dan permission secara dinamis
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} size="sm">
          <Plus className="w-4 h-4" />
          Create Role
        </Button>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Role List */}
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-800">
            <h2 className="font-semibold text-stone-900 dark:text-stone-50 text-sm">Roles</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-stone-500 dark:text-stone-500">Loading...</div>
          ) : (
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {roles.map((role) => (
                <div
                  key={role.id}
                  onClick={() => selectRole(role)}
                  className={`px-4 py-3 cursor-pointer transition-colors flex items-center justify-between group ${
                    selectedRole?.id === role.id
                      ? "bg-brand-50 dark:bg-brand-950/40"
                      : "hover:bg-stone-50 dark:hover:bg-stone-800/50"
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-50">{role.name}</p>
                    <p className="text-xs text-stone-500 dark:text-stone-500">
                      {role.is_system ? "System" : "Custom"}
                    </p>
                  </div>
                  {!role.is_system && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRole(role);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-red-500/20 text-stone-500 dark:text-stone-400 hover:text-red-600 dark:text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Permission Matrix */}
        <div className="lg:col-span-2 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <h2 className="font-semibold text-stone-900 dark:text-stone-50 text-sm">
              {selectedRole
                ? `Permissions — ${selectedRole.name}`
                : "Pilih role untuk mengatur permission"}
            </h2>
            {selectedRole && (
              <Button size="sm" onClick={savePermissions} isLoading={saving}>
                <Check className="w-4 h-4" />
                Save
              </Button>
            )}
          </div>

          {!selectedRole ? (
            <div className="p-12 text-center text-stone-500 dark:text-stone-500">
              Pilih role di sebelah kiri
            </div>
          ) : (
            <div className="p-4 space-y-6 max-h-[60vh] overflow-y-auto">
              {Object.entries(grouped).map(([group, perms]) => (
                <div key={group}>
                  <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-3">
                    {group}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {perms.map((perm) => {
                      const checked = selectedKeys.includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                            checked
                              ? "border-brand-500/50 bg-brand-600/10"
                              : "border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:border-stone-600"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePermission(perm.key)}
                            className="mt-0.5 rounded border-stone-300 dark:border-stone-600 text-brand-500 focus:ring-brand-500"
                          />
                          <div>
                            <p className="text-sm text-stone-900 dark:text-stone-50 font-medium">{perm.key}</p>
                            <p className="text-xs text-stone-500 dark:text-stone-500">{perm.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Role Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50">Create New Role</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 rounded hover:bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-stone-600 dark:text-stone-300 mb-1.5">Name</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 px-3 py-2 text-sm text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="e.g. Supervisor"
                />
              </div>
              <div>
                <label className="block text-sm text-stone-600 dark:text-stone-300 mb-1.5">Description</label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 px-3 py-2 text-sm text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Optional"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={createRole} isLoading={saving}>
                  Create
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
