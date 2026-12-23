"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { useAuthStore } from "@/lib/auth-store";
import { Sidebar } from "@/components/layout/sidebar";
import { Menu } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, fetchMe } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    (async () => {
      await fetchMe();
      setChecking(false);
    })();
  }, []);

  useEffect(() => {
    // Cookie masih ada = server yang bermasalah, jangan lempar ke login (bisa loop)
    if (!checking && !isAuthenticated && !Cookies.get("access_token")) router.replace("/login");
  }, [isAuthenticated, checking, router]);

  if (!checking && !isAuthenticated && Cookies.get("access_token")) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p>Server tidak bisa dihubungi.</p>
        <button className="underline" onClick={() => window.location.reload()}>Coba lagi</button>
      </div>
    );
  }

  if (checking || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="animate-spin w-7 h-7 border-2 border-stone-300 border-t-brand-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-stone-100 dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden h-14 flex items-center gap-3 px-4 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-sm tracking-tight">CRM Dashboard</span>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
