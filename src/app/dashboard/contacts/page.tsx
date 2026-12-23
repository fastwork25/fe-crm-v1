"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import api from "@/lib/api";
import Link from "next/link";
import { parseCsvRows } from "@/lib/csv";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Contact, ContactLabel, ContactOwner } from "@/types";
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Search,
  Upload,
  X,
  Download,
  Tag,
  Check,
  Phone,
  Building2,
  Mail,
} from "lucide-react";
import {
  getPusher,
  importChannel,
  createImportJobId,
  ImportProgressEvent,
} from "@/lib/pusher";

const EMPTY_FORM = {
  name: "",
  phone: "",
  email: "",
  company: "",
  notes: "",
  label_ids: [] as string[],
  owner_id: "",
};

export default function ContactsPage() {
  const { user, hasPermission } = useAuthStore();
  const canAssign = hasPermission("contact.assign");
  const canManage = hasPermission("contact.manage");
  const canView = hasPermission("contact.view") || canManage;
  const canEdit = (c: Contact) => canManage && (hasPermission("contact.manage_all") || c.owner_id === user?.id);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [labels, setLabels] = useState<ContactLabel[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterLabelId, setFilterLabelId] = useState("");
  const [filterOwnerId, setFilterOwnerId] = useState("");
  const [owners, setOwners] = useState<ContactOwner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [showImport, setShowImport] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importProgress, setImportProgress] = useState<ImportProgressEvent | null>(null);
  const pusherUnsubRef = useRef<(() => void) | null>(null);

  const cleanupPusher = useCallback(() => {
    if (pusherUnsubRef.current) {
      pusherUnsubRef.current();
      pusherUnsubRef.current = null;
    }
  }, []);

  const [showLabelForm, setShowLabelForm] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#6366f1");

  const requestId = useRef(0);

  const fetchContacts = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const params: any = { page, limit };
      if (search) params.search = search;
      if (filterLabelId) params.label_id = filterLabelId;
      if (filterOwnerId) params.owner_id = filterOwnerId;

      const res = await api.get("/api/contacts", { params });
      if (id !== requestId.current) return;
      const lastPage = Math.max(1, Math.ceil((res.data.total || 0) / limit));
      if (page > lastPage) return setPage(lastPage);
      setContacts(res.data.data || []);
      setTotal(res.data.total || 0);
      setSelected(new Set());
    } catch (err: any) {
      if (id === requestId.current) setError(err.response?.data?.message || "Gagal memuat kontak");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page, limit, search, filterLabelId, filterOwnerId]);

  const fetchLabels = async () => {
    try {
      const res = await api.get("/api/contacts/labels");
      setLabels(res.data.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  useEffect(() => {
    fetchLabels();
    api
      .get("/api/contacts/owners")
      .then((res) => setOwners(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      cleanupPusher();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, owner_id: user?.id || "" });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone,
      email: c.email || "",
      company: c.company || "",
      notes: c.notes || "",
      label_ids: (c.labels || []).map((l) => l.id),
      owner_id: c.owner_id || "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Nama dan nomor telepon wajib diisi");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        notes: form.notes.trim(),
        label_ids: form.label_ids,
        // Hanya dikirim kalau punya izin, backend tetap memvalidasi
        ...(canAssign && { owner_id: form.owner_id || null }),
      };

      if (editing) {
        await api.put(`/api/contacts/${editing.id}`, payload);
        setSuccess("Kontak berhasil diupdate");
      } else {
        await api.post("/api/contacts", payload);
        setSuccess("Kontak berhasil ditambahkan");
      }
      setShowForm(false);
      fetchContacts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menyimpan kontak");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kontak "${name}"?`)) return;
    try {
      await api.delete(`/api/contacts/${id}`);
      setSuccess("Kontak berhasil dihapus");
      fetchContacts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menghapus kontak");
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Hapus ${selected.size} kontak terpilih?`)) return;
    try {
      const res = await api.post("/api/contacts/bulk-delete", { ids: Array.from(selected) });
      setSuccess(res.data.message);
      setSelected(new Set());
      fetchContacts();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menghapus kontak");
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleSelectAll = () => {
    const editable = contacts.filter(canEdit);
    if (selected.size === editable.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(editable.map((c) => c.id)));
    }
  };

  const toggleFormLabel = (id: string) => {
    setForm((prev) => ({
      ...prev,
      label_ids: prev.label_ids.includes(id)
        ? prev.label_ids.filter((x) => x !== id)
        : [...prev.label_ids, id],
    }));
  };

  // ---- CSV ----
  const parseCSV = (text: string): any[] => {
    const [headerRow, ...dataRows] = parseCsvRows(text);
    if (!dataRows.length) return [];

    const headers = headerRow.map((h) => h.toLowerCase().replace(/\s+/g, "_"));
    const nameIdx = headers.findIndex((h) => ["name", "nama", "full_name", "fullname"].includes(h));
    const phoneIdx = headers.findIndex((h) =>
      ["phone", "telepon", "no_hp", "nomor", "whatsapp", "wa", "mobile", "hp"].includes(h)
    );
    const emailIdx = headers.findIndex((h) => ["email", "e-mail", "mail"].includes(h));
    const companyIdx = headers.findIndex((h) =>
      ["company", "perusahaan", "instansi", "organization"].includes(h)
    );
    const notesIdx = headers.findIndex((h) => ["notes", "catatan", "note", "keterangan"].includes(h));
    const labelsIdx = headers.findIndex((h) => ["labels", "label", "tags", "tag"].includes(h));

    if (nameIdx < 0 || phoneIdx < 0) {
      throw new Error("CSV harus punya kolom name/nama dan phone/telepon.");
    }

    const rows: any[] = [];
    for (const cols of dataRows) {
      rows.push({
        name: cols[nameIdx] || "",
        phone: cols[phoneIdx] || "",
        email: emailIdx >= 0 ? cols[emailIdx] || "" : "",
        company: companyIdx >= 0 ? cols[companyIdx] || "" : "",
        notes: notesIdx >= 0 ? cols[notesIdx] || "" : "",
        labels: labelsIdx >= 0 ? cols[labelsIdx] || "" : "",
      });
    }
    return rows;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length === 0) {
        setError("Tidak ada data valid di file CSV");
        return;
      }
      if (rows.length > 5000) {
        setError("Maksimal 5000 baris per import. Pecah file-nya dulu.");
        return;
      }
      setImportRows(rows);
      setImportPreview(rows.slice(0, 8));
    } catch (err: any) {
      setError(err.message || "Gagal parse CSV");
      setImportRows([]);
      setImportPreview([]);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleImport = async () => {
    if (importRows.length === 0) return;
    setImporting(true);
    setError("");
    setSuccess("");
    setImportProgress({
      job_id: "",
      status: "processing",
      current: 0,
      total: importRows.length,
      percent: 0,
      success: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      message: "Menyiapkan import...",
    });

    const jobId = createImportJobId();
    cleanupPusher();

    try {
      const pusher = getPusher();
      const channelName = importChannel(jobId);
      const channel = pusher.subscribe(channelName);

      const onProgress = (data: ImportProgressEvent) => {
        setImportProgress(data);
      };

      channel.bind("progress", onProgress);

      pusherUnsubRef.current = () => {
        channel.unbind("progress", onProgress);
        pusher.unsubscribe(channelName);
      };

      // Give a short moment for subscription to be ready
      await new Promise((r) => setTimeout(r, 300));

      const res = await api.post("/api/contacts/import", {
        contacts: importRows,
        skip_duplicates: true,
        update_existing: updateExisting,
        job_id: jobId,
      });

      const d = res.data.data;
      setImportProgress((prev) =>
        prev
          ? {
              ...prev,
              status: "done",
              percent: 100,
              current: d?.total ?? prev.total,
              success: d?.success ?? prev.success,
              updated: d?.updated ?? prev.updated,
              skipped: d?.skipped ?? prev.skipped,
              failed: d?.failed ?? prev.failed,
              message: "Import selesai",
            }
          : prev
      );

      setSuccess(
        res.data.message ||
          `Import: ${d?.success || 0} baru, ${d?.updated || 0} update, ${d?.skipped || 0} skip, ${d?.failed || 0} gagal`
      );

      // Keep progress visible briefly, then close
      setTimeout(() => {
        setShowImport(false);
        setImportRows([]);
        setImportPreview([]);
        setImportProgress(null);
        cleanupPusher();
        fetchContacts();
        fetchLabels();
      }, 800);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal import kontak");
      setImportProgress((prev) =>
        prev
          ? { ...prev, status: "error", message: err.response?.data?.message || "Gagal import" }
          : prev
      );
      cleanupPusher();
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const csv =
      "name,phone,email,company,notes,labels\n" +
      "Budi Santoso,+6281234567890,budi@email.com,PT Contoh,Pelanggan setia,\"Customer,VIP\"\n" +
      "Siti Aminah,081298765432,siti@email.com,,Lead baru,Lead\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contacts_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateLabel = async () => {
    if (!newLabelName.trim()) return;
    try {
      await api.post("/api/contacts/labels", {
        name: newLabelName.trim(),
        color: newLabelColor,
      });
      setNewLabelName("");
      setShowLabelForm(false);
      fetchLabels();
      setSuccess("Label berhasil dibuat");
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal membuat label");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (!canView) {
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
            <Users className="w-6 h-6 text-brand-600 dark:text-brand-400" />
            Contacts
          </h1>
          <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
            Kelola kontak · {total} kontak
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Template</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowImport(true);
                setError("");
                setSuccess("");
                setImportRows([]);
                setImportPreview([]);
                setImportProgress(null);
                cleanupPusher();
              }}
            >
              <Upload className="w-4 h-4" />
              Import
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Tambah Kontak
            </Button>
          </div>
        )}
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

      {/* Toolbar: search + filter + bulk */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <Input
            placeholder="Cari nama, telepon, email, company..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={filterLabelId}
          onChange={(e) => {
            setFilterLabelId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        >
          <option value="">Semua label</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter owner"
          value={filterOwnerId}
          onChange={(e) => {
            setFilterOwnerId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        >
          <option value="">Semua owner</option>
          <option value="me">Kontak saya</option>
          {owners
            .filter((o) => o.id !== user?.id)
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.full_name || "Tanpa nama"}
              </option>
            ))}
        </select>
        {canManage && selected.size > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleBulkDelete}
            className="text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-950/30"
          >
            <Trash2 className="w-4 h-4" />
            Hapus ({selected.size})
          </Button>
        )}
      </div>

      {/* Table card */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-500 dark:text-stone-500">
            Loading...
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-12 text-center text-stone-500 dark:text-stone-500">
            <p className="mb-3">Belum ada kontak</p>
            {canManage && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                Tambah Kontak
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-stone-800 text-left text-stone-500 dark:text-stone-400">
                    {canManage && (
                      <th className="px-4 py-3 w-10">
                        <input
                          type="checkbox"
                          checked={selected.size > 0 && selected.size === contacts.filter(canEdit).length}
                          onChange={toggleSelectAll}
                          className="rounded border-stone-300 dark:border-stone-600"
                        />
                      </th>
                    )}
                    <th className="px-4 py-3 font-medium">Kontak</th>
                    <th className="px-4 py-3 font-medium hidden sm:table-cell">Telepon</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Email</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Company</th>
                    <th className="px-4 py-3 font-medium">Label</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Owner</th>
                    {canManage && (
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {contacts.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-stone-50 dark:hover:bg-stone-800/40 transition-colors"
                    >
                      {canManage && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            disabled={!canEdit(c)}
                            checked={selected.has(c.id)}
                            onChange={() => toggleSelect(c.id)}
                            className="rounded border-stone-300 dark:border-stone-600"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-600 dark:text-brand-300 font-semibold text-sm shrink-0">
                            {c.name?.[0]?.toUpperCase() || "?"}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/dashboard/contacts/${c.id}`}
                              className="block font-medium text-stone-900 dark:text-stone-50 truncate hover:underline"
                            >
                              {c.name}
                            </Link>
                            {/* Mobile extras */}
                            <div className="sm:hidden mt-0.5 space-y-0.5">
                              <p className="text-xs text-stone-500 font-mono flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {c.phone}
                              </p>
                              {c.email && (
                                <p className="text-xs text-stone-400 truncate">{c.email}</p>
                              )}
                            </div>
                            {c.notes && (
                              <p className="text-xs text-stone-400 truncate max-w-[200px] mt-0.5 hidden sm:block">
                                {c.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="text-stone-700 dark:text-stone-300 font-mono text-[13px]">
                          {c.phone}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-stone-500 dark:text-stone-400">
                        {c.email || "—"}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-stone-500 dark:text-stone-400">
                        {c.company || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(c.labels || []).length === 0 ? (
                            <span className="text-xs text-stone-400 dark:text-stone-500">—</span>
                          ) : (
                            (c.labels || []).map((l) => (
                              <span
                                key={l.id}
                                className="text-xs px-2 py-0.5 rounded-full font-medium text-white"
                                style={{ backgroundColor: l.color }}
                              >
                                {l.name}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-stone-500 dark:text-stone-400">
                        {c.owner ? c.owner.full_name || "Tanpa nama" : "—"}
                      </td>
                      {canManage && (
                        <td className="px-4 py-3 text-right">
                          {canEdit(c) && <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEdit(c)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Edit</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(c.id, c.name)}
                              className="text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 dark:border-stone-800">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Halaman {page} dari {totalPages} · {total} kontak
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Labels card */}
      <div className="mt-6 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-semibold text-stone-900 dark:text-stone-50 text-sm flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            Labels
          </h2>
          {canManage && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLabelForm(!showLabelForm)}
            >
              <Plus className="w-3.5 h-3.5" />
              Label
            </Button>
          )}
        </div>
        <div className="p-4">
          {showLabelForm && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <Input
                placeholder="Nama label"
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                className="max-w-[200px]"
              />
              <input
                type="color"
                value={newLabelColor}
                onChange={(e) => setNewLabelColor(e.target.value)}
                className="w-10 h-10 rounded-lg border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent"
              />
              <Button size="sm" onClick={handleCreateLabel}>
                <Check className="w-4 h-4" />
                Simpan
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowLabelForm(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {labels.length === 0 ? (
              <p className="text-sm text-stone-400 dark:text-stone-500">Belum ada label</p>
            ) : (
              labels.map((l) => (
                <span
                  key={l.id}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium text-white"
                  style={{ backgroundColor: l.color }}
                >
                  {l.name}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-950/50 backdrop-blur-sm"
            onClick={() => !saving && setShowForm(false)}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50">
                {editing ? "Edit Kontak" : "Tambah Kontak"}
              </h3>
              <button
                onClick={() => !saving && setShowForm(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Nama *
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Nama lengkap"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Telepon *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+6281234567890"
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="email@example.com"
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Company
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <Input
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="Nama perusahaan"
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Catatan
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Catatan tambahan..."
                  rows={2}
                  className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Labels
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {labels.length === 0 ? (
                    <span className="text-xs text-stone-400">Belum ada label</span>
                  ) : (
                    labels.map((l) => {
                      const active = form.label_ids.includes(l.id);
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => toggleFormLabel(l.id)}
                          className={`text-xs px-2.5 py-1 rounded-full font-medium transition-all ${
                            active
                              ? "text-white ring-2 ring-offset-1 ring-stone-300 dark:ring-offset-stone-900 dark:ring-stone-600"
                              : "bg-stone-100 dark:bg-stone-800 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-700"
                          }`}
                          style={active ? { backgroundColor: l.color } : undefined}
                        >
                          {l.name}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {canAssign && (
              <div>
                <label className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block">
                  Owner
                </label>
                <select
                  value={form.owner_id}
                  onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
                  className="w-full h-10 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                >
                  <option value="">Tanpa owner</option>
                  {/* Owner lama yang sudah nonaktif tetap ditampilkan */}
                  {editing?.owner && !owners.some((o) => o.id === editing.owner_id) && (
                    <option value={editing.owner.id}>
                      {editing.owner.full_name || "Tanpa nama"} (nonaktif)
                    </option>
                  )}
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.full_name || "Tanpa nama"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={saving}>
                Batal
              </Button>
              <Button onClick={handleSave} isLoading={saving}>
                {editing ? "Simpan" : "Tambah"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-stone-950/50 backdrop-blur-sm"
            onClick={() => !importing && setShowImport(false)}
          />
          <div className="relative w-full max-w-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50">
                Import Kontak
              </h3>
              <button
                onClick={() => !importing && setShowImport(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm text-stone-500 dark:text-stone-400 space-y-1">
              <p>
                Upload CSV dengan header:{" "}
                <code className="text-xs bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded">
                  name, phone, email, company, notes, labels
                </code>
              </p>
              <p>
                Wajib: <strong>name</strong> &amp; <strong>phone</strong>. Labels dipisah koma.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:text-sm file:font-medium hover:file:bg-brand-100 dark:file:bg-brand-950 dark:file:text-brand-300"
              />
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download className="w-4 h-4" />
                Template
              </Button>
            </div>

            <label className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={updateExisting}
                onChange={(e) => setUpdateExisting(e.target.checked)}
                className="rounded border-stone-300"
              />
              Update kontak yang sudah ada (berdasarkan nomor telepon)
            </label>

            {importPreview.length > 0 && !importing && (
              <div>
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
                  Preview · {importRows.length} baris
                </p>
                <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-700">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-stone-50 dark:bg-stone-800 text-left text-stone-500">
                        <th className="px-3 py-2 font-medium">Name</th>
                        <th className="px-3 py-2 font-medium">Phone</th>
                        <th className="px-3 py-2 font-medium">Email</th>
                        <th className="px-3 py-2 font-medium">Labels</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {importPreview.map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 text-stone-800 dark:text-stone-200">{r.name}</td>
                          <td className="px-3 py-2 font-mono text-stone-600 dark:text-stone-300">
                            {r.phone}
                          </td>
                          <td className="px-3 py-2 text-stone-500">{r.email || "—"}</td>
                          <td className="px-3 py-2 text-stone-500">{r.labels || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Progress bar (Pusher realtime) */}
            {(importing || importProgress) && importProgress && (
              <div className="space-y-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-stone-800 dark:text-stone-100">
                    {importProgress.status === "done"
                      ? "Selesai"
                      : importProgress.status === "error"
                        ? "Gagal"
                        : "Mengimpor..."}
                  </span>
                  <span className="tabular-nums font-semibold text-brand-600 dark:text-brand-400">
                    {importProgress.percent}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-out ${
                      importProgress.status === "error"
                        ? "bg-red-500"
                        : importProgress.status === "done"
                          ? "bg-emerald-500"
                          : "bg-brand-500"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, importProgress.percent))}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                  <span>
                    {importProgress.current} / {importProgress.total} baris
                  </span>
                  <span>· Baru: {importProgress.success}</span>
                  <span>· Update: {importProgress.updated}</span>
                  <span>· Skip: {importProgress.skipped}</span>
                  <span>· Gagal: {importProgress.failed}</span>
                </div>
                {importProgress.message && (
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {importProgress.message}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (!importing) {
                    setShowImport(false);
                    setImportProgress(null);
                    cleanupPusher();
                  }
                }}
                disabled={importing}
              >
                Batal
              </Button>
              <Button
                onClick={handleImport}
                isLoading={importing}
                disabled={importRows.length === 0 || importing}
              >
                <Upload className="w-4 h-4" />
                Import{importRows.length > 0 ? ` (${importRows.length})` : ""}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}