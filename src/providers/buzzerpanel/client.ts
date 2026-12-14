// Klien BuzzerPanel API v2 — https://buzzerpanel.id/api/v2
// Format standar SMM panel: POST satu endpoint, semua action di body.
// Dokumentasi lengkap: buzzerpanel-api-v2.json (root proyek).
//
// Aturan penting (dari docs):
//   - Key HANYA di body (`key`) — key di URL tidak diterima.
//   - action=add memotong saldo buzzerpanel → WAJIB idempotency_key unik per order
//     (kirim ulang dengan key yang sama = order yang sama, anti dobel).
//   - Error selalu berbentuk { "error": "pesan" } — cek di SETIAP respons.
//   - Rate limit: 3000 req/mnt, 600 add/mnt, HTTP 429.

const BASE = "https://buzzerpanel.id/api/v2";

export interface BzError extends Error {
  code?: string;
}

// ── Tipe data ──────────────────────────────────────────────────────────

export interface BzService {
  service: number;
  name: string;
  category: string;
  type: string; // Default, Package, Custom Comments, Web Traffic, Poll, dll
  rate: string; // harga per 1.000 (IDR, string desimal)
  min: string;
  max: string;
  refill: boolean;
  refill_days: number | null;
  cancel: boolean;
  description?: string | null;
  average_time?: string | null; // "2 jam 15 menit"
  average_time_per_1000?: number | null;
}

export interface BzOrderStatus {
  charge: string;
  start_count: string;
  status: "Pending" | "Processing" | "In progress" | "Completed" | "Partial" | "Canceled";
  remains: string;
  currency: "IDR";
}

export interface BzAddOpts {
  service: number;
  link: string;
  quantity?: number;
  /** Unik per order — simpan ke DB, dipakai ulang bila add timeout. */
  idempotencyKey?: string;
  /** Field tambahan untuk type layanan tertentu (comments, usernames, dll). */
  extra?: Record<string, string | number | undefined>;
}

// ── Inti request ───────────────────────────────────────────────────────

/** Kirim action ke API. Melempar Error bila ada field `error` di respons. */
export async function bzPost<T>(
  params: Record<string, string | number | undefined>
): Promise<T> {
  const key = process.env.BUZZERPANEL_API_KEY?.trim();
  if (!key) throw bzErr("BUZZERPANEL_API_KEY belum diisi di .env", "NO_KEY");

  const res = await fetch(BASE, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(
      Object.entries({ key, ...params }).reduce<Record<string, string>>((acc, [k, v]) => {
        if (v !== undefined && v !== null && v !== "") acc[k] = String(v);
        return acc;
      }, {})
    ),
  });

  const text = (await res.text()).trim();

  if (res.status === 429)
    throw bzErr("Rate limit BuzzerPanel — coba lagi sebentar", "RATE_LIMIT");
  if (res.status === 503) throw bzErr("BuzzerPanel sedang maintenance", "MAINTENANCE");

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw bzErr(`Respons bukan JSON (HTTP ${res.status}): ${text.slice(0, 200)}`, "BAD_JSON");
  }

  const obj = data as Record<string, unknown>;
  if (typeof obj?.error === "string") {
    throw bzErr(obj.error, classifyError(obj.error));
  }
  if (!res.ok) throw bzErr(`HTTP ${res.status}: ${text.slice(0, 200)}`, `HTTP_${res.status}`);

  return data as T;
}

// ── 7 Action ───────────────────────────────────────────────────────────

/** Daftar semua layanan aktif (harga, min/max, garansi). */
export async function bzServices(): Promise<BzService[]> {
  const data = await bzPost<BzService[] | { services?: BzService[] }>({ action: "services" });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.services)) return data.services;
  throw bzErr("Respons services tidak sesuai format", "BAD_SHAPE");
}

/** Saldo buzzerpanel (IDR). */
export async function bzBalance(): Promise<number> {
  const data = await bzPost<{ balance?: string | number }>({ action: "balance" });
  const n = Number(data.balance);
  if (!Number.isFinite(n)) throw bzErr(`Saldo tidak terbaca: ${JSON.stringify(data)}`, "BAD_BALANCE");
  return n;
}

/**
 * Buat order baru — MEMOTONG SALDO buzzerpanel.
 * Simpan `idempotencyKey` ke DB; bila timeout, ulangi dengan key yang sama
 * (bukan membuat order baru).
 */
export async function bzAdd(opts: BzAddOpts): Promise<number> {
  const params: Record<string, string | number | undefined> = {
    action: "add",
    service: opts.service,
    link: opts.link,
    quantity: opts.quantity,
    idempotency_key: opts.idempotencyKey,
    ...opts.extra,
  };
  const data = await bzPost<{ order?: number }>(params);
  const id = Number(data.order);
  if (!Number.isFinite(id))
    throw bzErr(`Order ID tidak terbaca: ${JSON.stringify(data)}`, "BAD_ORDER");
  return id;
}

/** Cek status SATU order. */
export async function bzStatus(order: number): Promise<BzOrderStatus> {
  // bzPost sudah melempar bila respons berbentuk { error } — cek ulang untuk tipe aman.
  const data = await bzPost<BzOrderStatus & { error?: string }>({ action: "status", order });
  if (typeof data?.error === "string") throw bzErr(data.error, classifyError(data.error));
  return data;
}

/** Cek status banyak order sekaligus (≤100). Key = id order (string). */
export async function bzStatusMany(
  orders: number[]
): Promise<Record<string, BzOrderStatus | { error: string }>> {
  if (orders.length === 0) return {};
  if (orders.length > 100) throw bzErr("Maksimal 100 order per cek status", "TOO_MANY");
  return bzPost({ action: "status", orders: orders.join(",") });
}

/** Minta refill (hanya layanan bergaransi `refill: true`). */
export async function bzRefill(order: number): Promise<number> {
  const data = await bzPost<{ refill?: number | { error?: string } }>({
    action: "refill",
    order,
  });
  const r = data.refill;
  if (typeof r === "object" && r?.error) throw bzErr(r.error, classifyError(r.error));
  const id = Number(r);
  if (!Number.isFinite(id)) throw bzErr(`Refill ID tidak terbaca: ${JSON.stringify(data)}`, "BAD_REFILL");
  return id;
}

/** Status permintaan refill. */
export async function bzRefillStatus(refill: number): Promise<string> {
  const data = await bzPost<{ status?: string | { error?: string } }>({
    action: "refill_status",
    refill,
  });
  const s = data.status;
  if (typeof s === "object" && s?.error) throw bzErr(s.error, classifyError(s.error));
  if (typeof s !== "string") throw bzErr(`Status refill tidak terbaca: ${JSON.stringify(data)}`, "BAD_REFILL_STATUS");
  return s;
}

/** Minta batal order (hanya layanan `cancel: true`) — saldo buzzerpanel kembali. */
export async function bzCancel(order: number): Promise<boolean> {
  const data = await bzPost<Array<{ order: number; cancel: number | { error?: string } }> | { error?: string }>({
    action: "cancel",
    order,
  });
  if (Array.isArray(data)) {
    const item = data.find((d) => d.order === order);
    if (item && typeof item.cancel === "object" && item.cancel?.error)
      throw bzErr(item.cancel.error, classifyError(item.cancel.error));
    return !!item && item.cancel === 1;
  }
  if (typeof (data as { error?: string }).error === "string")
    throw bzErr((data as { error: string }).error, classifyError((data as { error: string }).error));
  return false;
}

// ── Util ───────────────────────────────────────────────────────────────

function bzErr(message: string, code: string): BzError {
  const e = new Error(message) as BzError;
  e.code = code;
  return e;
}

/** Klasifikasi pesan error → kode (untuk keputusan handler di Tahap berikutnya). */
function classifyError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("api key")) return "BAD_KEY";
  if (m.includes("saldo tidak cukup")) return "NO_BALANCE";
  if (m.includes("jumlah minimal")) return "MIN_QTY";
  if (m.includes("jumlah maksimal")) return "MAX_QTY";
  if (m.includes("tidak ditemukan")) return "SERVICE_NOT_FOUND";
  if (m.includes("tidak tersedia")) return "SERVICE_UNAVAILABLE";
  if (m.includes("check your order list")) return "INTERNAL_DUP";
  if (m.includes("too many")) return "RATE_LIMIT";
  if (m.includes("maintenance")) return "MAINTENANCE";
  return "API_ERROR";
}
