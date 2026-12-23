"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SquareKanban } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading } = useAuthStore();
  const [email, setEmail] = useState("admin@example.com"); // akun demo
  const [password, setPassword] = useState("Admin123"); // akun demo
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) router.replace("/dashboard");
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login gagal");
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-stone-50 dark:bg-stone-950">
      {/* Left brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between p-10 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] rounded-full bg-brand-400/20 blur-3xl" />
        </div>
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
            <SquareKanban className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg tracking-tight">CRM Dashboard</span>
        </div>
        <div className="relative space-y-4 max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Kelola pelanggan dan penjualan dalam satu tempat
          </h2>
          <p className="text-brand-100 text-[15px] leading-relaxed">
            Kontak, pipeline, aktivitas, dan laporan, semua terpusat untuk tim kamu.
          </p>
        </div>
        <p className="relative text-sm text-brand-200/80">© 2026 CRM Dashboard</p>
      </div>

      {/* Right form */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:p-6">
          <div className="flex items-center gap-2.5 lg:invisible">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <SquareKanban className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-stone-900 dark:text-stone-50">CRM Dashboard</span>
          </div>
          <ThemeToggle size="sm" />
        </div>

        <div className="flex-1 flex items-center justify-center px-5 pb-12">
          <div className="w-full max-w-[400px]">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
                Masuk ke akun
              </h1>
              <p className="mt-1.5 text-stone-500 dark:text-stone-400 text-[15px]">
                Masukkan email dan password kamu
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <Input
                id="email"
                label="Email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus
              />

              <Input
                id="password"
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
                >
                  Lupa password?
                </Link>
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                {isLoading ? "Masuk..." : "Masuk"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
