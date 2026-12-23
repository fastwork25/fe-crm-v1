"use client";

import { useAuthStore } from "@/lib/auth-store";
import { Inbox, Shield, KeyRound } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuthStore();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
          Inbox
        </h1>
        <p className="text-stone-500 dark:text-stone-400 mt-1">
          Selamat datang, {user?.full_name || user?.email}
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-soft">
          <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center mb-3">
            <Inbox className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="text-sm text-stone-500">Status</p>
          <p className="text-lg font-semibold text-stone-900 dark:text-stone-50 mt-0.5">Coming soon</p>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-soft">
          <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center mb-3">
            <Shield className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="text-sm text-stone-500">Role</p>
          <p className="text-lg font-semibold text-stone-900 dark:text-stone-50 mt-0.5 truncate">
            {user?.roles?.join(", ") || "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 shadow-soft">
          <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center mb-3">
            <KeyRound className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          </div>
          <p className="text-sm text-stone-500">Permissions</p>
          <p className="text-lg font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
            {user?.permissions?.length ?? 0}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-10 text-center shadow-soft">
        <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mx-auto mb-4">
          <Inbox className="w-6 h-6 text-stone-400" />
        </div>
        <p className="font-medium text-stone-900 dark:text-stone-50">Inbox masih dalam development</p>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
          Fitur percakapan akan muncul di sini.
        </p>
      </div>
    </div>
  );
}
