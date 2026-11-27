// Registry provider OTP — merutekan berdasarkan kolom `tb_orders.server`.
//   server1 = smscodegg (lama)    server2 = tiger-sms (baru)
// Semua fungsi = thin wrapper; perilaku Server 1 TIDAK berubah sama sekali.
// Dipakai oleh: index.ts (Tahap 5-6) dan poller.ts (Tahap 7).

import * as sms from "./smscode/catalog.js";
import * as tiger from "./tigertms/catalog.js";
import * as smsOrders from "./smscode/orders.js";
import * as tigerOrders from "./tigertms/orders.js";
import type {
  SmsService,
  SmsCountry,
  SmsProduct,
  SmsOperator,
} from "./smscode/catalog.js";
import type { ProviderOrder } from "./smscode/orders.js";

export type { ProviderOrder };

/** Nilai server yang dikenal. */
export type ServerId = "server1" | "server2";

/** Normalisasi string server dari DB/panel → ServerId (default: server1). */
export function asServer(s: string | null | undefined): ServerId {
  return s === "server2" ? "server2" : "server1";
}

export function isServer2(server: string | null | undefined): boolean {
  return asServer(server) === "server2";
}

// ── Katalog (layanan / negara / harga / operator / saldo) ──────────────
// Tipe dikembalikan memakai tipe smscode — structurally identik dengan
// tipe tiger (TigerService/SmsService dst. saling assignable).

export function getServices(server: string): Promise<SmsService[]> {
  return isServer2(server) ? tiger.getServices() : sms.getServices();
}

export function getCountries(server: string): Promise<SmsCountry[]> {
  return isServer2(server) ? tiger.getCountries() : sms.getCountries();
}

export function getProducts(server: string, platformId: number): Promise<SmsProduct[]> {
  return isServer2(server) ? tiger.getProducts(platformId) : sms.getProducts(platformId);
}

export function filterProducts(
  server: string,
  products: SmsProduct[],
  countryId: number,
  operatorId?: number | null
): SmsProduct[] {
  return isServer2(server)
    ? tiger.filterProducts(products, countryId, operatorId)
    : sms.filterProducts(products, countryId, operatorId);
}

export function getOperators(
  server: string,
  countryId: number,
  platformId: number
): Promise<SmsOperator[]> {
  return isServer2(server)
    ? tiger.getOperators(countryId, platformId)
    : sms.getOperators(countryId, platformId);
}

export function getProviderBalance(
  server: string
): Promise<{ currency: string; balance: number }> {
  return isServer2(server) ? tiger.getProviderBalance() : sms.getProviderBalance();
}

// ── Order (beli / cek OTP / batal / selesai) ───────────────────────────

/**
 * Beli nomor. Signature disatukan — server1 memakai productId provider,
 * server2 me-resolve productId (hash bucket harga) → serviceCode/country/maxPrice.
 */
export async function createOrder(
  server: string,
  productId: number,
  quantity: number,
  idempotencyKey: string
): Promise<{ orders: ProviderOrder[]; failedCount: number }> {
  if (!isServer2(server)) return smsOrders.createOrder(productId, quantity, idempotencyKey);

  const p = tiger.resolveProduct(productId);
  if (!p) throw new Error("Harga kedaluwarsa — buka ulang menu Order OTP");
  return tigerOrders.buyNumbers({
    serviceCode: p.serviceCode,
    countryId: p.countryId,
    maxPrice: p.price,
    quantity,
    productId,
  });
}

/** Cek status order provider (poller). NOT_FOUND server2 → EXPIRED (auto-refund). */
export function getOrder(server: string, id: number): Promise<ProviderOrder> {
  return isServer2(server) ? tigerOrders.getOrder(id) : smsOrders.getOrder(id);
}

export function cancelOrder(server: string, id: number): Promise<{ refund: number }> {
  return isServer2(server) ? tigerOrders.cancelOrder(id) : smsOrders.cancelOrder(id);
}

export function finishOrder(server: string, id: number): Promise<void> {
  return isServer2(server) ? tigerOrders.finishOrder(id) : smsOrders.finishOrder(id);
}
