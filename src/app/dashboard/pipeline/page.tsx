"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { History, Pencil, Plus, Settings2, SquareKanban, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DealHistory } from "@/components/crm/deal-history";
import { DealForm } from "@/components/pipeline/deal-form";
import { PipelineSettings } from "@/components/pipeline/pipeline-settings";
import { ContactOwner, Deal, Pipeline } from "@/types";

type Column = { deals: Deal[]; total: number };

const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

/** Tanggal lokal YYYY-MM-DD */
const today = () => new Date().toLocaleDateString("en-CA");

const formatDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function PipelinePage() {
  const { user, hasPermission } = useAuthStore();
  const canManage = hasPermission("deal.manage");
  const canEdit = (d: Deal) => canManage && (hasPermission("deal.manage_all") || d.owner_id === user?.id);
  const canView = hasPermission("deal.view") || canManage;

  const canConfigure = hasPermission("pipeline.manage");

  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState(() =>
    typeof window === "undefined" ? "" : localStorage.getItem("pipeline-id") || ""
  );
  const [showSettings, setShowSettings] = useState(false);
  // Kalau pipeline tersimpan sudah dihapus, pakai yang pertama
  const pipeline = pipelines.find((p) => p.id === pipelineId) || pipelines[0];
  const stages = pipeline?.stages || [];
  const [columns, setColumns] = useState<Record<string, Column>>({});
  const [owners, setOwners] = useState<ContactOwner[]>([]);
  const [ownerFilter, setOwnerFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Deal | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [dragging, setDragging] = useState<Deal | null>(null);
  const [overStage, setOverStage] = useState("");
  const [historyOf, setHistoryOf] = useState<Deal | null>(null);
  const requestId = useRef(0);

  const loadBoard = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const list: Pipeline[] = (await api.get("/api/pipeline")).data.data || [];
      const stageList = (list.find((p) => p.id === pipelineId) || list[0])?.stages || [];
      const results = await Promise.all(
        stageList.map((s) =>
          api.get("/api/deals", {
            params: { stage_id: s.id, owner_id: ownerFilter || undefined, limit: 100 },
          })
        )
      );
      // Abaikan respons lama kalau filter sudah diganti
      if (id !== requestId.current) return;
      setPipelines(list);
      setColumns(
        Object.fromEntries(stageList.map((s, i) => [s.id, { deals: results[i].data.data, total: results[i].data.total }]))
      );
    } catch (err: any) {
      if (id === requestId.current) setError(err.response?.data?.message || "Gagal memuat pipeline");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [ownerFilter, pipelineId]);

  useEffect(() => {
    if (canView) loadBoard();
  }, [canView, loadBoard]);

  useEffect(() => {
    api.get("/api/contacts/owners").then((res) => setOwners(res.data.data || [])).catch(() => {});
  }, []);

  const moveDeal = async (deal: Deal, stageId: string) => {
    if (deal.stage_id === stageId) return;
    setError("");
    try {
      await api.put(`/api/deals/${deal.id}`, { stage_id: stageId });
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal memindahkan deal");
    }
    loadBoard();
  };

  const handleDelete = async (deal: Deal) => {
    if (!confirm(`Hapus deal "${deal.title}"?`)) return;
    setError("");
    try {
      await api.delete(`/api/deals/${deal.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menghapus deal");
    }
    loadBoard();
  };

  const selectPipeline = (id: string) => {
    localStorage.setItem("pipeline-id", id);
    setPipelineId(id);
    setError("");
  };

  const openForm = (deal: Deal | null) => {
    setEditing(deal);
    setShowForm(true);
  };

  if (!canView) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <p className="text-red-600 dark:text-red-400">Anda tidak memiliki akses ke halaman ini.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-3.5rem)] lg:h-dvh min-h-[480px] p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2">
          <SquareKanban className="w-6 h-6 text-brand-600 dark:text-brand-400" />
          Pipeline
        </h1>
        <div className="flex items-center gap-2 flex-wrap">
          {pipeline && (
            <select
              aria-label="Pilih pipeline"
              value={pipeline.id}
              onChange={(e) => selectPipeline(e.target.value)}
              className="h-9 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm font-medium text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          {canConfigure && pipeline && (
            <Button variant="outline" size="sm" onClick={() => setShowSettings(true)}>
              <Settings2 className="w-4 h-4" />
              Atur stage
            </Button>
          )}
          <select
            aria-label="Filter owner"
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="h-9 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 text-sm text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          >
            <option value="">Semua owner</option>
            <option value="me">Deal saya</option>
            {owners.filter((o) => o.id !== user?.id).map((o) => (
              <option key={o.id} value={o.id}>{o.full_name || "Tanpa nama"}</option>
            ))}
          </select>
          {canManage && (
            <Button size="sm" onClick={() => openForm(null)} disabled={!stages.length}>
              <Plus className="w-4 h-4" />
              Tambah deal
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="p-12 text-center text-stone-500">Loading...</p>
      ) : (
        <div className="flex-1 min-h-0 flex gap-3 overflow-x-auto pb-2">
          {stages.map((stage) => {
            const column = columns[stage.id] || { deals: [], total: 0 };
            const sum = column.deals.reduce((acc, d) => acc + Number(d.value), 0);
            return (
              <section
                key={stage.id}
                onDragOver={(e) => {
                  if (!dragging) return;
                  e.preventDefault();
                  setOverStage(stage.id);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragging) moveDeal(dragging, stage.id);
                  setDragging(null);
                  setOverStage("");
                }}
                className={cn(
                  "w-[272px] shrink-0 flex flex-col min-h-0 rounded-2xl bg-stone-200/60 dark:bg-stone-900/60 p-2 border-t-4",
                  stage.outcome === "won" ? "border-brand-500" : stage.outcome === "lost" ? "border-red-400" : "border-stone-300 dark:border-stone-700",
                  overStage === stage.id && "ring-2 ring-brand-500/60"
                )}
              >
                <div className="px-2 py-1.5">
                  <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">
                    {stage.name} <span className="font-normal text-stone-500">{column.total}</span>
                  </h2>
                  <p className="text-xs text-stone-500 tabular-nums">
                    {rupiah(sum)}
                    {column.total > column.deals.length && ` (dari ${column.deals.length} terbaru)`}
                  </p>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
                  {column.deals.map((deal) => {
                    const late = deal.status === "open" && !!deal.expected_close_date && deal.expected_close_date < today();
                    return (
                      <article
                        key={deal.id}
                        draggable={canEdit(deal)}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", deal.id);
                          setDragging(deal);
                        }}
                        onDragEnd={() => {
                          setDragging(null);
                          setOverStage("");
                        }}
                        className={cn(
                          "rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-3 shadow-soft",
                          canEdit(deal) && "cursor-grab active:cursor-grabbing"
                        )}
                      >
                        <p className="text-sm font-medium text-stone-900 dark:text-stone-50 break-words">{deal.title}</p>
                        <p className="text-xs text-stone-500 truncate">
                          {deal.contact?.name}
                          {deal.contact?.company ? `, ${deal.contact.company}` : ""}
                        </p>
                        <p className="mt-2 text-sm font-semibold tabular-nums text-brand-700 dark:text-brand-300">
                          {rupiah(Number(deal.value))}
                        </p>
                        {deal.expected_close_date && (
                          <p className={cn("text-xs", late ? "text-red-600 dark:text-red-400" : "text-stone-500")}>
                            {late ? "Lewat target " : "Target "}
                            {formatDate(deal.expected_close_date)}
                          </p>
                        )}
                        <p className="text-xs text-stone-500 truncate">
                          {deal.owner ? deal.owner.full_name || "Tanpa nama" : "Tanpa owner"}
                        </p>

                        <button
                          onClick={() => setHistoryOf(deal)}
                          className="mt-1 inline-flex items-center gap-1 text-xs text-stone-500 underline"
                        >
                          <History className="w-3 h-3" />
                          Riwayat
                        </button>

                        {canEdit(deal) && (
                          <div className="mt-2 flex items-center gap-1">
                            {/* Alternatif drag untuk layar sentuh dan keyboard */}
                            <select
                              aria-label={`Pindahkan ${deal.title}`}
                              value={deal.stage_id}
                              onChange={(e) => moveDeal(deal, e.target.value)}
                              className="flex-1 min-w-0 h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent dark:bg-stone-900 px-2 text-xs"
                            >
                              {stages.map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                              ))}
                            </select>
                            <Button variant="ghost" size="sm" aria-label="Edit deal" className="h-8 px-2" onClick={() => openForm(deal)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" aria-label="Hapus deal" className="h-8 px-2 text-red-600 dark:text-red-400" onClick={() => handleDelete(deal)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                  {!column.deals.length && <p className="px-2 py-6 text-center text-xs text-stone-500">Belum ada deal</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {showSettings && pipeline && (
        <PipelineSettings
          pipeline={pipeline}
          canDeletePipeline={pipelines.length > 1}
          onClose={() => setShowSettings(false)}
          onChanged={loadBoard}
          onSelect={selectPipeline}
        />
      )}

      {historyOf && <DealHistory deal={historyOf} onClose={() => setHistoryOf(null)} />}

      {showForm && (
        <DealForm
          deal={editing}
          stages={stages}
          owners={owners}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            loadBoard();
          }}
        />
      )}
    </div>
  );
}
