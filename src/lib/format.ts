export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

/** ISO -> nilai untuk <input type="datetime-local"> (zona waktu lokal) */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const apiError = (err: any, fallback: string): string => {
  const data = err.response?.data;
  const field = data?.errors && (Object.values(data.errors)[0] as string[] | undefined)?.[0];
  return field || data?.message || fallback;
};
