"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pipeline, PipelineStage } from "@/types";

const selectClass =
  "h-11 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40";

const OUTCOMES = [
  { value: "open", label: "Berjalan" },
  { value: "won", label: "Menang" },
  { value: "lost", label: "Kalah" },
];

interface Props {
  pipeline: Pipeline;
  canDeletePipeline: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onSelect: (id: string) => void;
}

export function PipelineSettings({ pipeline, canDeletePipeline, onClose, onChanged, onSelect }: Props) {
  const [newStage, setNewStage] = useState("");
  const [newPipeline, setNewPipeline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Dinaikkan setelah gagal simpan supaya input kembali ke nilai dari server
  const [version, setVersion] = useState(0);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
      await onChanged();
      return true;
    } catch (err: any) {
      setError(err.response?.data?.message || "Gagal menyimpan perubahan");
      setVersion((v) => v + 1);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const move = (index: number, step: number) => {
    const ids = pipeline.stages.map((s) => s.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    run(() => api.put(`/api/pipeline/${pipeline.id}/order`, { stage_ids: ids }));
  };

  const saveStage = (stage: PipelineStage, change: Partial<PipelineStage>) =>
    run(() => api.put(`/api/pipeline/stages/${stage.id}`, change));

  const addStage = async () => {
    if (!newStage.trim()) return;
    const ok = await run(() => api.post(`/api/pipeline/${pipeline.id}/stages`, { name: newStage }));
    if (ok) setNewStage("");
  };

  const addPipeline = async () => {
    if (!newPipeline.trim()) return;
    let id = "";
    const ok = await run(async () => {
      id = (await api.post("/api/pipeline", { name: newPipeline })).data.data.id;
    });
    if (ok) {
      setNewPipeline("");
      onSelect(id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-stone-950/50 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <div className="relative w-full max-w-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-50">Atur pipeline</h3>
          <button aria-label="Tutup" onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <Input
          key={`${pipeline.id}-${version}`}
          id="pipeline-name"
          label="Nama pipeline"
          defaultValue={pipeline.name}
          onBlur={(e) => {
            const name = e.target.value.trim();
            if (name && name !== pipeline.name) run(() => api.put(`/api/pipeline/${pipeline.id}`, { name }));
          }}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium text-stone-700 dark:text-stone-300">Stage</p>
          {pipeline.stages.map((stage, i) => (
            <div key={`${stage.id}-${version}`} className="flex items-center gap-1.5">
              <Input
                aria-label="Nama stage"
                defaultValue={stage.name}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (name && name !== stage.name) saveStage(stage, { name });
                }}
              />
              <select
                aria-label={`Tipe ${stage.name}`}
                className={selectClass}
                value={stage.outcome}
                disabled={busy}
                onChange={(e) => saveStage(stage, { outcome: e.target.value as PipelineStage["outcome"] })}
              >
                {OUTCOMES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <Button variant="ghost" size="sm" className="px-1.5" aria-label="Naikkan" disabled={busy || i === 0} onClick={() => move(i, -1)}>
                <ArrowUp className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="px-1.5" aria-label="Turunkan" disabled={busy || i === pipeline.stages.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="px-1.5 text-red-600 dark:text-red-400"
                aria-label={`Hapus ${stage.name}`}
                disabled={busy}
                onClick={() => confirm(`Hapus stage "${stage.name}"?`) && run(() => api.delete(`/api/pipeline/stages/${stage.id}`))}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          <div className="flex gap-2">
            <Input placeholder="Nama stage baru" value={newStage} onChange={(e) => setNewStage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !busy && addStage()} />
            <Button variant="outline" className="h-11" disabled={busy || !newStage.trim()} onClick={addStage}>
              <Plus className="w-4 h-4" />
              Stage
            </Button>
          </div>
        </div>

        <div className="space-y-2 border-t border-stone-200 dark:border-stone-800 pt-4">
          <div className="flex gap-2">
            <Input placeholder="Nama pipeline baru" value={newPipeline} onChange={(e) => setNewPipeline(e.target.value)} />
            <Button className="h-11 shrink-0" disabled={busy || !newPipeline.trim()} onClick={addPipeline}>Buat pipeline</Button>
          </div>
          {canDeletePipeline && (
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 dark:text-red-400"
              disabled={busy}
              onClick={async () => {
                if (!confirm(`Hapus pipeline "${pipeline.name}" beserta stage-nya?`)) return;
                if (await run(() => api.delete(`/api/pipeline/${pipeline.id}`))) onClose();
              }}
            >
              <Trash2 className="w-4 h-4" />
              Hapus pipeline ini
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
