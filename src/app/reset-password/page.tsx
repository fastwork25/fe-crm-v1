"use client";

import { useState, useEffect, useRef, FormEvent, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { validatePassword } from "@/lib/validation";
import { SquareKanban, ArrowLeft } from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [done, setDone] = useState(false);
  const tokenRead = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || tokenRead.current) return;
    tokenRead.current = true;
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const token = params.get("access_token");
    const type = params.get("type");
    const search = new URLSearchParams(window.location.search);
    const tokenFromQuery = search.get("access_token");
    if (token && (type === "recovery" || !type)) setAccessToken(token);
    else if (tokenFromQuery) setAccessToken(tokenFromQuery);
    else setMessage({ type: "error", text: "Link reset tidak valid atau sudah expired. Minta link baru." });
    // Jangan biarkan token tertinggal di address bar / riwayat browser
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    if (!accessToken) { setMessage({ type: "error", text: "Token tidak ditemukan" }); return; }
    if (newPassword !== confirmPassword) { setMessage({ type: "error", text: "Konfirmasi password tidak cocok" }); return; }
    const passError = validatePassword(newPassword);
    if (passError) { setMessage({ type: "error", text: passError }); return; }
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { access_token: accessToken, new_password: newPassword });
      setDone(true);
      setMessage({ type: "success", text: "Password berhasil direset. Silakan login." });
      setTimeout(() => router.push("/login"), 2500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.response?.data?.message || "Gagal reset password" });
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
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">Password baru</h1>
            <p className="mt-1.5 text-stone-500 dark:text-stone-400 text-[15px]">Pilih password yang kuat</p>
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

            {!done && accessToken && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input id="new_password" label="Password baru" type="password" placeholder="Min 8 karakter" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required autoFocus />
                <Input id="confirm_password" label="Konfirmasi password" type="password" placeholder="Ulangi password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                <Button type="submit" className="w-full" size="lg" isLoading={loading}>Simpan password</Button>
              </form>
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-950">
        <div className="animate-spin w-7 h-7 border-2 border-stone-300 border-t-brand-600 rounded-full" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
