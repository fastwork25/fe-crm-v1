"use client";

import { useState } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { ActivityList } from "@/components/crm/activity-list";
import { selectClass } from "@/components/crm/ui";

export default function ActivitiesPage() {
  const { hasPermission } = useAuthStore();
  const [mine, setMine] = useState(true);
  const [status, setStatus] = useState<"" | "open" | "done" | "overdue">("open");
  const [type, setType] = useState("");

  if (!hasPermission("activity.view", "activity.manage")) {
    return <p className="p-8 text-red-600">Anda tidak memiliki akses ke halaman ini.</p>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl">
      <h1 className="text-2xl font-bold mb-1">Aktivitas</h1>
      <p className="text-sm text-stone-500 mb-6">Tambah aktivitas baru dari halaman detail kontak.</p>
      <div className="grid sm:grid-cols-3 gap-2 mb-4">
        <select aria-label="Pemilik" className={selectClass} value={mine ? "me" : ""} onChange={(e) => setMine(e.target.value === "me")}>
          <option value="me">Punya saya</option>
          <option value="">Semua orang</option>
        </select>
        <select aria-label="Status" className={selectClass} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
          <option value="open">Belum selesai</option>
          <option value="overdue">Lewat jatuh tempo</option>
          <option value="done">Selesai</option>
          <option value="">Semua status</option>
        </select>
        <select aria-label="Jenis" className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Semua jenis</option>
          <option value="task">Task</option>
          <option value="call">Telepon</option>
          <option value="meeting">Meeting</option>
          <option value="note">Catatan</option>
        </select>
      </div>
      <ActivityList ownerMe={mine} status={status} type={type} />
    </div>
  );
}
