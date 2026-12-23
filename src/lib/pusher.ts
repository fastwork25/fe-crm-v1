import Pusher from "pusher-js";

const key = process.env.NEXT_PUBLIC_PUSHER_KEY || "f35da9a60bb1d5dc95c7";
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "ap1";

let client: Pusher | null = null;

export function getPusher(): Pusher {
  if (typeof window === "undefined") {
    throw new Error("Pusher client only available in browser");
  }
  if (!client) {
    client = new Pusher(key, {
      cluster,
      forceTLS: true,
    });
  }
  return client;
}

export type ImportProgressEvent = {
  job_id: string;
  status: "processing" | "done" | "error";
  current: number;
  total: number;
  percent: number;
  success: number;
  updated: number;
  skipped: number;
  failed: number;
  message?: string;
};

export function importChannel(jobId: string) {
  return `contact-import-${jobId}`;
}

/** Generate a short unique job id for one import session */
export function createImportJobId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
