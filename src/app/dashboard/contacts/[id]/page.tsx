"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { apiError, rupiah } from "@/lib/format";
import { ActivityList } from "@/components/crm/activity-list";
import { cardClass, ErrorBox } from "@/components/crm/ui";
import { Contact, Deal } from "@/types";

const STATUS = { open: "Berjalan", won: "Menang", lost: "Kalah" };

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuthStore();
  const canSeeDeals = hasPermission("deal.view", "deal.manage");
  const canSeeActivities = hasPermission("activity.view", "activity.manage");
  const [contact, setContact] = useState<Contact | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/api/contacts/${id}`)
      .then((r) => setContact(r.data.data))
      .catch((err) => setError(apiError(err, "Gagal memuat kontak")));
    if (canSeeDeals) {
      api
        .get("/api/deals", { params: { contact_id: id, limit: 100 } })
        .then((r) => setDeals(r.data.data || []))
        .catch((err) => setError(apiError(err, "Gagal memuat deal")));
    }
  }, [id, canSeeDeals]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
      <Link href="/dashboard/contacts" className="text-sm text-stone-500 underline">Kembali ke daftar kontak</Link>
      <ErrorBox message={error} />
      {contact && (
        <>
          <h1 className="text-2xl font-bold mt-3">{contact.name}</h1>
          <p className="text-sm text-stone-500 mb-6">{contact.company}</p>
          <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
            <div className="space-y-4">
              <dl className={`${cardClass} p-4 text-sm space-y-2`}>
                {[
                  ["Telepon", contact.phone],
                  ["Email", contact.email],
                  ["Owner", contact.owner?.full_name],
                  ["Label", contact.labels?.map((l) => l.name).join(", ")],
                  ["Catatan", contact.notes],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <dt className="text-xs text-stone-500">{label}</dt>
                    <dd className="break-words whitespace-pre-wrap">{value || "-"}</dd>
                  </div>
                ))}
              </dl>
              {canSeeDeals && (
                <section>
                  <h2 className="font-semibold mb-2">Deal</h2>
                  {!deals.length && <p className="text-sm text-stone-500">Belum ada deal.</p>}
                  <ul className="space-y-2">
                    {deals.map((d) => (
                      <li key={d.id} className={`${cardClass} p-3 text-sm`}>
                        <p className="font-medium break-words">{d.title}</p>
                        <p className="text-stone-500">{rupiah(Number(d.value))}, {STATUS[d.status]}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            {canSeeActivities && (
              <section>
                <h2 className="font-semibold mb-2">Aktivitas</h2>
                <ActivityList contactId={id} deals={deals} />
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
