"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Contact, ContactOwner, Deal, PipelineStage } from "@/types";

const labelClass = "text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5 block";
const selectClass =
  "w-full h-11 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40";

interface Props {
  deal: Deal | null;
  stages: PipelineStage[];
  owners: ContactOwner[];
  onClose: () => void;
  onSaved: () => void;
}

export function DealForm({ deal, stages, owners, onClose, onSaved }: Props) {
  const { user, hasPermission } = useAuthStore();
  const canAssign = hasPermission("contact.assign");

  const [title, setTitle] = useState(deal?.title || "");
  const [value, setValue] = useState(deal ? String(Number(deal.value)) : "");
  const [stageId, setStageId] = useState(deal?.stage_id || stages[0]?.id || "");
  const [ownerId, setOwnerId] = useState(deal ? deal.owner_id || "" : user?.id || "");
  const [closeDate, setCloseDate] = useState(deal?.expected_close_date || "");
  const [contactId, setContactId] = useState(deal?.contact_id || "");
  const [contactSearch, setContactSearch] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Kontak hanya bisa dipilih saat membuat deal baru
  useEffect(() => {
    if (deal) return;
    let stale = false;
    const t = setTimeout(() => {
      api
        .get("/api/contacts", { params: { search: contactSearch.trim() || undefined, limit: 20 } })
        .then((res) => {
          if (stale) return;
          setContacts(res.data.data || []);
          setContactId("");
        })
        .catch((err) => !stale && setError(err.response?.data?.message || "Gagal memuat kontak"));
    }, 300);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [contactSearch, deal]);

  const handleSave = async () => {
    if (!contactId) return setError("Pilih kontak dulu");
    if (!title.trim()) return setError("Judul wajib diisi");
    setSaving(true);
    setError("");
    const payload = {
      title: title.trim(),
      value: Number(value || 0),
      stage_id: stageId,
      expected_close_date: closeDate || null,
      ...(canAssign && { owner_id: ownerId || null }),
    };
    try {
      if (deal) await api.put(`/api/deals/${deal.id}`, payload);
      else await api.post("/api/deals", { ...payload, contact_id: contactId });
      onSaved();
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menyimpan deal");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-stone-950/50 backdrop-blur-sm" onClick={() => !saving && onClose()} />
      <div className="relative w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50">
            {deal ? "Edit deal" : "Tambah deal"}
          </h3>
          <button
            aria-label="Tutup"
            onClick={() => !saving && onClose()}
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <div>
          <label className={labelClass}>Kontak *</label>
          {deal ? (
            <p className="text-sm text-stone-900 dark:text-stone-100">{deal.contact?.name}</p>
          ) : (
            <div className="space-y-2">
              <Input
                placeholder="Cari nama atau perusahaan"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
              />
              <select aria-label="Kontak" className={selectClass} value={contactId} onChange={(e) => setContactId(e.target.value)}>
                <option value="">{contacts.length ? "Pilih kontak" : "Kontak tidak ditemukan"}</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <Input id="deal-title" label="Judul *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Paket Website" />
        <Input id="deal-value" label="Nilai (Rp)" type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} placeholder="5000000" />

        <div>
          <label className={labelClass}>Tahap</label>
          <select className={selectClass} value={stageId} onChange={(e) => setStageId(e.target.value)}>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <Input id="deal-date" label="Perkiraan closing" type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />

        {canAssign && (
          <div>
            <label className={labelClass}>Owner</label>
            <select className={selectClass} value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
              <option value="">Tanpa owner</option>
              {deal?.owner && !owners.some((o) => o.id === deal.owner_id) && (
                <option value={deal.owner.id}>{deal.owner.full_name || "Tanpa nama"} (nonaktif)</option>
              )}
              {owners.map((o) => (
                <option key={o.id} value={o.id}>{o.full_name || "Tanpa nama"}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} isLoading={saving}>{deal ? "Simpan" : "Tambah"}</Button>
        </div>
      </div>
    </div>
  );
}
