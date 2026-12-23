import Link from "next/link";
import { cookies } from "next/headers";
import { SquareKanban } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { APP_NAME } from "@/lib/brand";

const BOARD = [
  { stage: "Prospek", deals: [["Paket website", "PT Sinar Jaya", "Rp12.000.000"], ["Sewa server", "CV Maju", "Rp4.500.000"]] },
  { stage: "Penawaran", deals: [["Aplikasi kasir", "Toko Berkah", "Rp18.000.000"]] },
  { stage: "Deal", deals: [["Maintenance 1 tahun", "PT Arta", "Rp9.000.000"]] },
];

const FEATURES = [
  ["Kontak dan perusahaan", "Simpan data pelanggan, beri label, tentukan penanggung jawab, dan impor sekaligus dari CSV."],
  ["Pipeline penjualan", "Geser deal antar tahap, atur tahap sesuai alur tim, dan lihat riwayat perpindahannya."],
  ["Aktivitas dan follow-up", "Catat telepon dan meeting, buat task dengan jatuh tempo, lalu pantau yang terlambat."],
  ["Laporan", "Lihat win rate, konversi per tahap, dan performa tiap anggota tim."],
  ["Hak akses", "Buat role sendiri dan atur siapa yang boleh melihat atau mengubah data."],
];

const STEPS = [
  ["Masukkan kontak", "Tambah satu per satu atau impor file CSV."],
  ["Buat deal", "Hubungkan ke kontak, isi nilai dan target closing."],
  ["Follow up sampai selesai", "Jadwalkan task dan pindahkan deal saat ada kemajuan."],
];

const primary = "inline-flex h-11 items-center rounded-xl bg-brand-700 px-5 font-medium text-white hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2";

export default function LandingPage() {
  const loggedIn = cookies().has("access_token");
  const href = loggedIn ? "/dashboard" : "/login";
  const cta = loggedIn ? "Buka dashboard" : "Masuk";

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <span className="flex items-center gap-2 font-semibold">
          <SquareKanban className="h-5 w-5 text-brand-600" /> {APP_NAME}
        </span>
        <div className="flex items-center gap-3">
          <ThemeToggle size="sm" />
          <Link href={href} className="text-sm font-medium hover:underline">{cta}</Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-14">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Semua prospek tim, kelihatan sampai closing
          </h1>
          <p className="mt-5 max-w-xl text-lg text-stone-600 dark:text-stone-400">
            Kelola kontak, deal, dan follow-up di satu tempat, jadi tidak ada pelanggan yang terlewat.
          </p>
          <Link href={href} className={`${primary} mt-8`}>{cta}</Link>

          <figure className="mt-14 rounded-2xl bg-brand-900 p-3 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {BOARD.map((col) => (
                <div key={col.stage} className="rounded-xl bg-stone-100 p-2 dark:bg-stone-950">
                  <p className="px-1 pb-2 text-sm font-semibold">{col.stage}</p>
                  {col.deals.map(([title, client, value]) => (
                    <div key={title} className="mb-2 rounded-lg bg-white p-3 text-sm dark:bg-stone-900">
                      <p className="font-medium">{title}</p>
                      <p className="text-stone-500">{client}</p>
                      <p className="mt-2 font-semibold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <figcaption className="mt-3 text-sm text-brand-100">Contoh tampilan pipeline, data ilustrasi.</figcaption>
          </figure>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-3xl font-bold">Yang bisa dikerjakan</h2>
          <dl className="mt-8 divide-y divide-stone-300 dark:divide-stone-800">
            {FEATURES.map(([name, text]) => (
              <div key={name} className="grid gap-2 py-5 md:grid-cols-[1fr_2fr]">
                <dt className="text-lg font-semibold">{name}</dt>
                <dd className="max-w-xl text-stone-600 dark:text-stone-400">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-3xl font-bold">Cara mulainya</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="border-t-4 border-brand-600 pt-4">
                <p className="text-lg font-semibold">{i + 1}. {name}</p>
                <p className="mt-1 text-stone-600 dark:text-stone-400">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="text-3xl font-bold">Sudah punya akun?</h2>
          <p className="mt-2 text-stone-600 dark:text-stone-400">Akun dibuat oleh admin tim kamu.</p>
          <Link href={href} className={`${primary} mt-6`}>{cta}</Link>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 py-6 text-sm text-stone-500">© {new Date().getFullYear()} {APP_NAME}</footer>
    </div>
  );
}
