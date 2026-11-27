// Order Tiger SMS (Server 2) — bentuk data disamakan dengan smscode/orders.ts
// agar poller bisa merutekan per `o.server` tanpa duplikasi logika.
//
// Alur: buyNumbers (getNumberV2) → getOrder (getStatusV2, polling OTP)
//       → cancelOrder (setStatusV2 status=8) / finishOrder (setStatusV2 status=6).
// Catatan: nominal refund TIDAK dikembalikan API → poller memakai harga dari DB.

import { tigerJson } from "./client.js";

export interface TigerOrder {
  id: number;
  status: "ACTIVE" | "OTP_RECEIVED" | "COMPLETED" | "CANCELED" | "EXPIRED";
  product_id: number;
  catalog_product_id: number;
  /** Biaya provider MENTAH dalam USD (bukan IDR) — jangan langsung dipakai di DB. */
  amount: number;
  phone_number: string | null;
  otp_code: string | null;
  otp_message?: string | null;
  otp_received_at: string | null;
  expires_at: string | null;
  failed_reason: string | null;
  operator_id: number | null;
  operator_name: string | null;
}

interface GetNumberOk {
  activationId: string;
  phoneNumber: string;
  activationCost: number;
  activationTime?: string;
  activationEndTime?: string;
  activationOperator?: string;
}

interface StatusOk {
  verificationType?: number;
  sms?: { dateTime?: string; code?: string; text?: string } | null;
}

function baseOrder(id: number | string, patch: Partial<TigerOrder>): TigerOrder {
  return {
    id: Number(id),
    status: "ACTIVE",
    product_id: 0,
    catalog_product_id: 0,
    amount: 0,
    phone_number: null,
    otp_code: null,
    otp_message: null,
    otp_received_at: null,
    expires_at: null,
    failed_reason: null,
    operator_id: null,
    operator_name: null,
    ...patch,
  };
}

function fmtPhone(raw: string): string {
  const p = (raw ?? "").trim();
  if (!p) return p;
  return p.startsWith("+") ? p : `+${p}`;
}

/**
 * Beli nomor (getNumberV2) — qty dipanggil satu per satu karena API tidak
 * punya parameter jumlah. Berhenti di gagal pertama (stok habis / saldo kurang).
 */
export async function buyNumbers(opts: {
  serviceCode: string;
  countryId: number;
  maxPrice: number;
  quantity: number;
  productId?: number;
}): Promise<{ orders: TigerOrder[]; failedCount: number }> {
  const orders: TigerOrder[] = [];
  for (let i = 0; i < opts.quantity; i++) {
    let r: GetNumberOk;
    try {
      r = await tigerJson<GetNumberOk>("getNumberV2", {
        service: opts.serviceCode,
        country: opts.countryId,
        maxPrice: opts.maxPrice,
      });
    } catch (e) {
      // NO_NUMBERS / NO_BALANCE / BAD_SERVICE dst — sisa qty pasti ikut gagal
      console.warn(`[tiger] beli nomor ke-${i + 1} gagal:`, (e as Error).message);
      break;
    }
    if (!r?.activationId) {
      console.warn("[tiger] getNumberV2 tanpa activationId:", JSON.stringify(r).slice(0, 200));
      break;
    }
    orders.push(
      baseOrder(r.activationId, {
        status: "ACTIVE",
        product_id: opts.productId ?? 0,
        catalog_product_id: opts.productId ?? 0,
        amount: Number(r.activationCost) || 0,
        phone_number: fmtPhone(r.phoneNumber),
        expires_at: r.activationEndTime ?? null,
      })
    );
  }
  return { orders, failedCount: opts.quantity - orders.length };
}

/**
 * Cek status activation (getStatusV2).
 * - sms masuk           → OTP_RECEIVED (+ kode & teks)
 * - belum ada sms       → ACTIVE
 * - NOT_FOUND (habis/refund otomatis) → EXPIRED (poller me-refund ke user)
 */
export async function getOrder(id: number | string): Promise<TigerOrder> {
  try {
    const r = await tigerJson<StatusOk>("getStatusV2", { id: String(id) });
    const code = r?.sms?.code;
    if (code) {
      return baseOrder(id, {
        status: "OTP_RECEIVED",
        otp_code: code,
        otp_message: r.sms?.text ?? null,
        otp_received_at: r.sms?.dateTime ?? null,
      });
    }
    return baseOrder(id, { status: "ACTIVE" });
  } catch (e) {
    if ((e as { code?: string }).code === "NOT_FOUND") {
      // Activation hilang dari sisi provider (expired/refund) — poller refund user
      return baseOrder(id, { status: "EXPIRED" });
    }
    throw e;
  }
}

/** Batalkan activation (setStatusV2 status=8). Refund dihitung dari harga DB. */
export async function cancelOrder(id: number | string): Promise<{ refund: number }> {
  await tigerJson("setStatusV2", { id: String(id), status: 8 });
  return { refund: 0 };
}

/** Tandai selesai/activated (setStatusV2 status=6) — setelah OTP dipakai user. */
export async function finishOrder(id: number | string): Promise<void> {
  await tigerJson("setStatusV2", { id: String(id), status: 6 });
}
