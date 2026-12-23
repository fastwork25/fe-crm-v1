"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { apiError, rupiah } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { cardClass, ErrorBox, selectClass } from "@/components/crm/ui";
import { Pipeline } from "@/types";

type Row = Record<string, any>;
const percent = (v: unknown) => (v === null || v === undefined ? "-" : `${Number(v)}%`);

function Table({ title, note, head, rows }: { title: string; note: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <section className="mb-8">
      <h2 className="font-semibold">{title}</h2>
      <p className="text-xs text-stone-500 mb-2">{note}</p>
      <div className={`${cardClass} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500 border-b border-stone-200 dark:border-stone-800">
              {head.map((h) => (
                <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, j) => (
                  <td key={j} className="px-3 py-2 tabular-nums whitespace-nowrap">{cell}</td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={head.length} className="px-3 py-6 text-center text-stone-500">Belum ada data.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ReportsPage() {
  const { hasPermission } = useAuthStore();
  const allowed = hasPermission("analytics.view");
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipelineId, setPipelineId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<{ stages: Row[]; win: Row; owners: Row[]; flow: Row[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!allowed) return;
    api
      .get("/api/pipeline")
      .then((r) => {
        setPipelines(r.data.data || []);
        setPipelineId(r.data.data?.[0]?.id || "");
      })
      .catch((err) => setError(apiError(err, "Gagal memuat pipeline")));
  }, [allowed]);

  useEffect(() => {
    if (!pipelineId) return;
    let stale = false;
    const params = { pipeline_id: pipelineId, from: from || undefined, to: to || undefined };
    const get = (path: string) => api.get(`/api/reports/${path}`, { params }).then((r) => r.data.data);
    Promise.all([get("pipeline"), get("win-rate"), get("owners"), get("stage-flow")])
      .then(([stages, win, owners, flow]) => {
        if (stale) return;
        setData({ stages, win, owners, flow });
        setError("");
      })
      .catch((err) => !stale && setError(apiError(err, "Gagal memuat laporan")));
    return () => {
      stale = true;
    };
  }, [pipelineId, from, to]);

  if (!allowed) return <p className="p-8 text-red-600">Anda tidak memiliki akses ke halaman ini.</p>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
      <h1 className="text-2xl font-bold mb-6">Laporan</h1>
      <div className="grid sm:grid-cols-3 gap-3 mb-6 items-end">
        <select aria-label="Pipeline" className={`${selectClass} h-11`} value={pipelineId} onChange={(e) => setPipelineId(e.target.value)}>
          {pipelines.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <Input id="from" label="Dari tanggal" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input id="to" label="Sampai tanggal" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <ErrorBox message={error} />
      {data && (
        <>
          <div className={`${cardClass} p-5 mb-8`}>
            <p className="text-sm text-stone-500">Win rate</p>
            <p className="text-3xl font-semibold tabular-nums">{percent(data.win.win_rate)}</p>
            <p className="text-sm text-stone-500">
              {data.win.won_count} menang ({rupiah(data.win.won_value)}), {data.win.lost_count} kalah ({rupiah(data.win.lost_value)})
            </p>
          </div>
          <Table
            title="Nilai per tahap"
            note="Kondisi saat ini, tidak terpengaruh tanggal."
            head={["Tahap", "Jumlah deal", "Total nilai"]}
            rows={data.stages.map((s) => [s.name, s.deal_count, rupiah(Number(s.total_value))])}
          />
          <Table
            title="Konversi dan lama per tahap"
            note="Deal yang masuk tahap tersebut dalam periode. Rata-rata hari hanya dari deal yang sudah pindah."
            head={["Tahap", "Masuk", "Lanjut", "Konversi", "Rata-rata hari"]}
            rows={data.flow.map((s) => [s.name, s.entered, s.advanced, percent(s.conversion_rate), s.avg_days ?? "-"])}
          />
          <Table
            title="Performa per owner"
            note="Menang dan kalah dihitung dari tanggal ditutup. Deal berjalan adalah kondisi saat ini."
            head={["Owner", "Berjalan", "Nilai berjalan", "Menang", "Nilai menang", "Kalah", "Win rate"]}
            rows={data.owners.map((o) => [o.owner_name || "Tanpa owner", o.open_count, rupiah(Number(o.open_value)), o.won_count, rupiah(Number(o.won_value)), o.lost_count, percent(o.win_rate)])}
          />
        </>
      )}
    </div>
  );
}
