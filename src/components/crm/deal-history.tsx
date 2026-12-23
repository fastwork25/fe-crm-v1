"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { apiError, dateTime } from "@/lib/format";
import { Deal, StageHistory } from "@/types";
import { ErrorBox, Modal } from "./ui";

export function DealHistory({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const [rows, setRows] = useState<StageHistory[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/api/deals/${deal.id}/history`)
      .then((r) => setRows(r.data.data || []))
      .catch((err) => setError(apiError(err, "Gagal memuat riwayat")));
  }, [deal.id]);

  return (
    <Modal title={`Riwayat ${deal.title}`} onClose={onClose}>
      <ErrorBox message={error} />
      {!rows && !error && <p className="text-sm text-stone-500">Memuat...</p>}
      {rows && !rows.length && <p className="text-sm text-stone-500">Belum ada riwayat.</p>}
      <ol className="space-y-3">
        {rows?.map((r) => (
          <li key={r.id} className="border-l-2 border-brand-500 pl-3 text-sm">
            <p className="font-medium">{r.from_stage_name ? `${r.from_stage_name} ke ${r.to_stage_name}` : r.to_stage_name}</p>
            <p className="text-xs text-stone-500">
              {dateTime(r.changed_at)}
              {r.changed_by_user?.full_name ? ` oleh ${r.changed_by_user.full_name}` : ""}
            </p>
            <p className="text-xs text-stone-500">{r.days_in_stage} hari di tahap ini</p>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
