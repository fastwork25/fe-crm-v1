"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SquareKanban, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    setLoading(true);
    try {
      const res = await api.post("/api/auth/forgot-password", { email });
      setSent(true);
      setMessage({ type: "success", text: res.data.message || "Link reset telah dikirim ke email Anda." });
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.message || "Gagal mengirim link reset" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 dark:bg-stone-950">
      <header className="flex items-center justify-between px-5 h-14">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <SquareKanban className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-stone-900 dark:text-stone-50">CRM Dashboard</span>
        </div>
        <ThemeToggle size="sm" />
      </header>

      <main className="flex-1 flex items-center justify-center px-5 pb-16">
        <div className="w-full max-w-[400px]">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">Reset password</h1>
            <p className="mt-1.5 text-stone-500 dark:text-stone-400 text-[15px]">Kami akan kirim link ke email kamu</p>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 shadow-soft">
            {message.text && (
              <div className={`mb-4 rounded-xl px-4 py-3 text-sm border ${
                message.type === "success"
                  ? "bg-brand-50 dark:bg-brand-950/40 border-brand-200 dark:border-brand-900 text-brand-700 dark:text-brand-300"
                  : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400"
              }`}>
                {message.text}
              </div>
            )}

            {!sent ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input id="email" label="Email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
                <Button type="submit" className="w-full" size="lg" isLoading={loading}>Kirim link reset</Button>
              </form>
            ) : (
              <p className="text-sm text-stone-500 dark:text-stone-400 text-center leading-relaxed">
                Cek inbox atau folder spam. Link berlaku terbatas.
              </p>
            )}
          </div>

          <div className="mt-6 text-center">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100">
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke login
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
