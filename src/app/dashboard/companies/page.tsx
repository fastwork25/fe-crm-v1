"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { apiError } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cardClass, ErrorBox, Modal, Pager } from "@/components/crm/ui";
import { Company } from "@/types";

const LIMIT = 20;
const FIELDS = [
  ["name", "Nama"],
  ["industry", "Industri"],
  ["phone", "Telepon"],
  ["email", "Email"],
  ["website", "Website"],
  ["address", "Alamat"],
  ["notes", "Catatan"],
] as const;

export default function CompaniesPage() {
  const { hasPermission } = useAuthStore();
  const canManage = hasPermission("contact.manage");
  const [items, setItems] = useState<Company[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Company | "new" | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const res = await api.get("/api/companies", { params: { search: search.trim() || undefined, page, limit: LIMIT } });
      if (id !== requestId.current) return;
      const last = Math.max(1, Math.ceil(res.data.total / LIMIT));
      if (page > last) return setPage(last);
      setItems(res.data.data || []);
      setTotal(res.data.total || 0);
      setError("");
    } catch (err: any) {
      if (id === requestId.current) setError(apiError(err, "Gagal memuat perusahaan"));
    }
  }, [search, page]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const open = (company: Company | "new") => {
    setForm(Object.fromEntries(FIELDS.map(([key]) => [key, company === "new" ? "" : company[key] || ""])));
    setFormError("");
    setEditing(company);
  };

  const save = async () => {
    if (!form.name?.trim()) return setFormError("Nama wajib diisi");
    setSaving(true);
    const payload = Object.fromEntries(FIELDS.map(([key]) => [key, form[key]?.trim() || null]));
    try {
      if (editing === "new") await api.post("/api/companies", payload);
      else await api.put(`/api/companies/${editing!.id}`, payload);
      setEditing(null);
      load();
    } catch (err: any) {
      setFormError(apiError(err, "Gagal menyimpan perusahaan"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Company) => {
    if (!confirm(`Hapus "${c.name}"? Kontaknya tidak ikut terhapus.`)) return;
    try {
      await api.delete(`/api/companies/${c.id}`);
      load();
    } catch (err: any) {
      setError(apiError(err, "Gagal menghapus perusahaan"));
    }
  };

  if (!hasPermission("contact.view", "contact.manage")) {
    return <p className="p-8 text-red-600">Anda tidak memiliki akses ke halaman ini.</p>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl">
      <div className="flex items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold">Perusahaan</h1>
        {canManage && (
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="w-4 h-4" />
            Tambah perusahaan
          </Button>
        )}
      </div>
      <ErrorBox message={error} />
      <Input placeholder="Cari nama perusahaan" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      <ul className={`${cardClass} mt-4 divide-y divide-stone-100 dark:divide-stone-800`}>
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-3 p-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{c.name}</p>
              <p className="text-xs text-stone-500 truncate">
                {c.contact_count ?? 0} kontak{c.industry ? `, ${c.industry}` : ""}
              </p>
            </div>
            {canManage && (
              <>
                <Button variant="ghost" size="sm" aria-label={`Edit ${c.name}`} onClick={() => open(c)}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="sm" aria-label={`Hapus ${c.name}`} className="text-red-600" onClick={() => remove(c)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </>
            )}
          </li>
        ))}
        {!items.length && <li className="p-8 text-center text-sm text-stone-500">Belum ada perusahaan.</li>}
      </ul>
      <Pager page={page} total={total} limit={LIMIT} onPage={setPage} />

      {editing && (
        <Modal title={editing === "new" ? "Tambah perusahaan" : "Edit perusahaan"} onClose={() => !saving && setEditing(null)}>
          <ErrorBox message={formError} />
          {FIELDS.map(([key, label]) => (
            <Input key={key} id={`company-${key}`} label={label} value={form[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Batal</Button>
            <Button onClick={save} isLoading={saving}>Simpan</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
