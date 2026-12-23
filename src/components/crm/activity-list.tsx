"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckSquare, Pencil, Phone, Plus, StickyNote, Trash2, Users } from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { apiError, dateTime, toLocalInput } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Activity, ActivityType, ContactOwner, Deal } from "@/types";
import { cardClass, ErrorBox, fieldClass, Modal, Pager, selectClass } from "./ui";

const TYPES = {
  note: { label: "Catatan", icon: StickyNote },
  call: { label: "Telepon", icon: Phone },
  meeting: { label: "Meeting", icon: Users },
  task: { label: "Task", icon: CheckSquare },
};
const LIMIT = 20;

interface Props {
  /** Kalau diisi, bisa menambah aktivitas untuk kontak ini */
  contactId?: string;
  deals?: Deal[];
  ownerMe?: boolean;
  status?: "" | "open" | "done" | "overdue";
  type?: string;
}

export function ActivityList({ contactId, deals = [], ownerMe, status, type }: Props) {
  const { user, hasPermission } = useAuthStore();
  const canManage = hasPermission("activity.manage");
  const manageAll = hasPermission("activity.manage_all");

  const [items, setItems] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Activity | "new" | null>(null);
  const requestId = useRef(0);

  useEffect(() => setPage(1), [contactId, ownerMe, status, type]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const res = await api.get("/api/activities", {
        params: {
          contact_id: contactId,
          owner_id: ownerMe ? "me" : undefined,
          status: status || undefined,
          type: type || undefined,
          page,
          limit: LIMIT,
        },
      });
      if (id !== requestId.current) return;
      // Halaman terakhir jadi kosong (habis dihapus / selesai): mundur
      const last = Math.max(1, Math.ceil(res.data.total / LIMIT));
      if (page > last) return setPage(last);
      setItems(res.data.data || []);
      setTotal(res.data.total || 0);
      setError("");
    } catch (err: any) {
      if (id === requestId.current) setError(apiError(err, "Gagal memuat aktivitas"));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [contactId, ownerMe, status, type, page]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
    } catch (err: any) {
      setError(apiError(err, "Gagal menyimpan aktivitas"));
    }
  };

  return (
    <div>
      {contactId && canManage && (
        <Button size="sm" className="mb-3" onClick={() => setForm("new")}>
          <Plus className="w-4 h-4" />
          Tambah aktivitas
        </Button>
      )}
      <ErrorBox message={error} />

      {loading ? (
        <p className="py-8 text-center text-sm text-stone-500">Memuat...</p>
      ) : !items.length ? (
        <p className={cn(cardClass, "p-8 text-center text-sm text-stone-500")}>
          {contactId ? "Belum ada aktivitas. Catat telepon atau buat task follow-up pertama." : "Tidak ada aktivitas untuk filter ini."}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((a) => {
            const { label, icon: Icon } = TYPES[a.type];
            const mine = a.owner_id === user?.id || a.created_by === user?.id;
            const canEdit = canManage && (manageAll || mine);
            const canDelete = canManage && (manageAll || a.created_by === user?.id);
            const late = !a.completed_at && !!a.due_at && new Date(a.due_at) < new Date();
            // Hanya task atau yang punya jatuh tempo yang bisa ditandai selesai
            const checkable = a.type === "task" || !!a.due_at;
            return (
              <li key={a.id} className={cn(cardClass, "p-3 flex gap-3")}>
                <Icon className="w-4 h-4 mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" aria-label={label} />
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-medium break-words", a.completed_at && "line-through text-stone-400")}>{a.subject}</p>
                  {a.body && <p className="text-sm text-stone-500 whitespace-pre-wrap break-words">{a.body}</p>}
                  <p className="text-xs text-stone-500 mt-1">
                    {!contactId && a.contact && (
                      <>
                        <Link href={`/dashboard/contacts/${a.contact.id}`} className="underline">{a.contact.name}</Link>
                        {", "}
                      </>
                    )}
                    {a.deal && `${a.deal.title}, `}
                    {a.owner?.full_name || "Tanpa penanggung jawab"}
                  </p>
                  <p className={cn("text-xs", late ? "text-red-600 dark:text-red-400" : "text-stone-500")}>
                    {a.due_at ? `${late ? "Lewat jatuh tempo" : "Jatuh tempo"} ${dateTime(a.due_at)}` : dateTime(a.created_at)}
                  </p>
                </div>
                <div className="flex items-start gap-1">
                  {canEdit && checkable && (
                    <Button
                      variant={a.completed_at ? "secondary" : "outline"}
                      size="sm"
                      className="h-8 px-2"
                      aria-label={a.completed_at ? "Buka lagi" : "Tandai selesai"}
                      title={a.completed_at ? "Buka lagi" : "Tandai selesai"}
                      onClick={() => run(() => api.put(`/api/activities/${a.id}`, { completed: !a.completed_at }))}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {canEdit && (
                    <Button variant="ghost" size="sm" className="h-8 px-2" aria-label="Edit" onClick={() => setForm(a)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-red-600 dark:text-red-400"
                      aria-label="Hapus"
                      onClick={() => confirm(`Hapus "${a.subject}"?`) && run(() => api.delete(`/api/activities/${a.id}`))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager page={page} total={total} limit={LIMIT} onPage={setPage} />

      {form && (
        <ActivityForm
          activity={form === "new" ? null : form}
          contactId={contactId}
          deals={deals}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function ActivityForm({ activity, contactId, deals, onClose, onSaved }: {
  activity: Activity | null;
  contactId?: string;
  deals: Deal[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user, hasPermission } = useAuthStore();
  const manageAll = hasPermission("activity.manage_all");
  const [type, setType] = useState<ActivityType>(activity?.type || "task");
  const [subject, setSubject] = useState(activity?.subject || "");
  const [body, setBody] = useState(activity?.body || "");
  const [due, setDue] = useState(activity?.due_at ? toLocalInput(activity.due_at) : "");
  const [dealId, setDealId] = useState(activity?.deal_id || "");
  const [ownerId, setOwnerId] = useState(activity ? activity.owner_id || "" : user?.id || "");
  const [owners, setOwners] = useState<ContactOwner[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (manageAll) api.get("/api/contacts/owners").then((r) => setOwners(r.data.data || [])).catch(() => {});
  }, [manageAll]);

  const save = async () => {
    if (!subject.trim()) return setError("Judul wajib diisi");
    if (type === "task" && !due) return setError("Task wajib punya jatuh tempo");
    setSaving(true);
    setError("");
    const payload = {
      type,
      subject: subject.trim(),
      body: body.trim() || null,
      due_at: due ? new Date(due).toISOString() : null,
      ...(deals.length > 0 && { deal_id: dealId || null }),
      ...(manageAll && { owner_id: ownerId || null }),
    };
    try {
      if (activity) await api.put(`/api/activities/${activity.id}`, payload);
      else await api.post("/api/activities", { ...payload, contact_id: contactId });
      onSaved();
    } catch (err: any) {
      setError(apiError(err, "Gagal menyimpan aktivitas"));
      setSaving(false);
    }
  };

  return (
    <Modal title={activity ? "Edit aktivitas" : "Tambah aktivitas"} onClose={() => !saving && onClose()}>
      <ErrorBox message={error} />
      <select aria-label="Jenis" className={selectClass} value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
        {Object.entries(TYPES).map(([value, t]) => (
          <option key={value} value={value}>{t.label}</option>
        ))}
      </select>
      <Input id="act-subject" label="Judul" value={subject} onChange={(e) => setSubject(e.target.value)} />
      <textarea aria-label="Isi" placeholder="Detail (opsional)" rows={3} className={`${fieldClass} py-2`} value={body} onChange={(e) => setBody(e.target.value)} />
      <Input id="act-due" label={type === "task" ? "Jatuh tempo" : "Jatuh tempo (opsional)"} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      {deals.length > 0 && (
        <select aria-label="Deal" className={selectClass} value={dealId} onChange={(e) => setDealId(e.target.value)}>
          <option value="">Tanpa deal</option>
          {deals.map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
      )}
      {manageAll && (
        <select aria-label="Penanggung jawab" className={selectClass} value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
          <option value="">Tanpa penanggung jawab</option>
          {activity?.owner && !owners.some((o) => o.id === activity.owner_id) && (
            <option value={activity.owner.id}>{activity.owner.full_name || "Tanpa nama"}</option>
          )}
          {owners.map((o) => (
            <option key={o.id} value={o.id}>{o.full_name || "Tanpa nama"}</option>
          ))}
        </select>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
        <Button onClick={save} isLoading={saving}>Simpan</Button>
      </div>
    </Modal>
  );
}
