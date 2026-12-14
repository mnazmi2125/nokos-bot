// Helper DB order suntik follow/subs (SMM buzzerpanel) — tb_smm_orders.
//
// Alur status:
//   CREATED        → saldo user sudah dipotong, menunggu add ke buzzerpanel
//   WAITING_FUNDS  → saldo PROVIDER kurang saat add → order antri, menunggu
//                    owner deposit lalu kirim ulang (FIFO). Internal saja —
//                    ke user tetap tampil "Antrian" (normal).
//   SENT           → terkirim (bz_order_id terisi), dipantau poller
//   COMPLETED / PARTIAL / CANCELED → status akhir dari provider
//   REFUNDED       → saldo user sudah dikembalikan (gagal kirim / provider batal)
//   FAILED         → gagal total (sudah refund)

import { q, q1, qExec } from "./index.js";

export type SmmStatus =
  | "CREATED"
  | "WAITING_FUNDS"
  | "SENT"
  | "COMPLETED"
  | "PARTIAL"
  | "CANCELED"
  | "REFUNDED"
  | "FAILED";

export interface DbSmmOrder {
  id: number;
  user_id: number;
  chat_id: number | null;
  message_id: number | null;
  platform: string;
  category: string;
  bz_service_id: number;
  service_name: string;
  target: string;
  quantity: number;
  price_modal: number;
  price_sell: number;
  idempotency_key: string;
  bz_order_id: number | null;
  status: SmmStatus;
  bz_status: string | null;
  refunded: number;
  start_count: string | null;
  remains: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewSmmOrder {
  userId: number;
  chatId?: number | null;
  messageId?: number | null;
  platform: string;
  category: string;
  bzServiceId: number;
  serviceName: string;
  
  target: string;
  quantity: number;
  priceModal: number;
  priceSell: number;
  idempotencyKey: string;
}

/** Simpan order baru (status CREATED). idempotency_key unik anti dobel. */
export async function insertSmmOrder(o: NewSmmOrder): Promise<number> {
  const r = await qExec(
    `INSERT INTO tb_smm_orders
     (user_id, chat_id, message_id, platform, category, bz_service_id, service_name,
      target, quantity, price_modal, price_sell, idempotency_key, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'CREATED')`,
    [
      o.userId, o.chatId ?? null, o.messageId ?? null, o.platform, o.category,
      o.bzServiceId, o.serviceName, o.target, o.quantity, o.priceModal, o.priceSell,
      o.idempotencyKey,
    ]
  );
  return r.insertId;
}

/** Tandai order antri karena saldo provider kurang (hanya bila masih CREATED). */
export async function markSmmWaitingFunds(id: number): Promise<boolean> {
  const r = await qExec(
    "UPDATE tb_smm_orders SET status = 'WAITING_FUNDS' WHERE id = ? AND status = 'CREATED'",
    [id]
  );
  return r.affectedRows > 0;
}

/** Order antri menunggu saldo provider — urut FIFO (id kecil dulu). */
export async function getWaitingFundsOrders(limit = 50): Promise<DbSmmOrder[]> {
  return q<DbSmmOrder>(
    "SELECT * FROM tb_smm_orders WHERE status = 'WAITING_FUNDS' ORDER BY id ASC LIMIT ?",
    [limit]
  );
}

/**
 * Klaim 1 order antri untuk dikirim ulang (atomik — aman dari klik ganda
 * panel + bot bersamaan). Berhasil = order siap di-add lagi (status CREATED).
 */
export async function claimWaitingFunds(id: number): Promise<boolean> {
  const r = await qExec(
    "UPDATE tb_smm_orders SET status = 'CREATED' WHERE id = ? AND status = 'WAITING_FUNDS'",
    [id]
  );
  return r.affectedRows > 0;
}

/** Tandai sudah terkirim ke buzzerpanel + simpan ID order provider. */
export async function markSmmSent(id: number, bzOrderId: number): Promise<void> {
  await q("UPDATE tb_smm_orders SET bz_order_id = ?, status = 'SENT', bz_status = 'Pending' WHERE id = ?", [
    bzOrderId,
    id,
  ]);
}

/** Update status internal + status mentah provider (untuk ditampilkan). */
export async function updateSmmStatus(
  id: number,
  status: SmmStatus,
  extra: { bzStatus?: string | null; startCount?: string | null; remains?: string | null } = {}
): Promise<void> {
  await q(
    `UPDATE tb_smm_orders SET status = ?,
      bz_status = COALESCE(?, bz_status),
      start_count = COALESCE(?, start_count),
      remains = COALESCE(?, remains)
     WHERE id = ?`,
    [status, extra.bzStatus ?? null, extra.startCount ?? null, extra.remains ?? null, id]
  );
}

/** Tandai status akhir — hanya bila masih 'SENT' (anti dobel notif antar instance). */
export async function finalizeSmmStatus(
  id: number,
  status: SmmStatus,
  bzStatus: string
): Promise<boolean> {
  const r = await qExec(
    "UPDATE tb_smm_orders SET status = ?, bz_status = ? WHERE id = ? AND status = 'SENT'",
    [status, bzStatus, id]
  );
  return r.affectedRows > 0;
}

/** Tandai saldo user sudah dikembalikan (sekali saja — cek refunded). */
export async function markSmmRefunded(id: number, status: SmmStatus = "REFUNDED"): Promise<boolean> {
  const r = await qExec(
    "UPDATE tb_smm_orders SET status = ?, refunded = 1 WHERE id = ? AND refunded = 0",
    [status, id]
  );
  return r.affectedRows > 0; // false = sudah pernah refund (anti refund ganda)
}

export async function getSmmOrder(id: number): Promise<DbSmmOrder | null> {
  return q1<DbSmmOrder>("SELECT * FROM tb_smm_orders WHERE id = ?", [id]);
}

export async function getSmmByIdempotencyKey(key: string): Promise<DbSmmOrder | null> {
  return q1<DbSmmOrder>("SELECT * FROM tb_smm_orders WHERE idempotency_key = ?", [key]);
}

/** Order yang sedang dipantau poller (terkirim, belum status akhir). */
export async function getPollableSmmOrders(limit = 100): Promise<DbSmmOrder[]> {
  return q<DbSmmOrder>(
    "SELECT * FROM tb_smm_orders WHERE status = 'SENT' ORDER BY id ASC LIMIT ?",
    [limit]
  );
}

/** Riwayat order SMM milik user. */
export async function getUserSmmOrders(userId: number, limit = 10): Promise<DbSmmOrder[]> {
  return q<DbSmmOrder>(
    "SELECT * FROM tb_smm_orders WHERE user_id = ? ORDER BY id DESC LIMIT ?",
    [userId, limit]
  );
}

/** Total order SMM user (untuk gabung pagination history). */
export async function countUserSmmOrders(userId: number): Promise<number> {
  const r = await q1<{ c: number }>(
    "SELECT COUNT(*) AS c FROM tb_smm_orders WHERE user_id = ?",
    [userId]
  );
  return r?.c ?? 0;
}

/** Hitung order suntik per status (untuk ringkasan history rich). */
export async function countUserSmmByStatus(userId: number): Promise<Record<string, number>> {
  const rows = await q<{ status: string; c: number }>(
    "SELECT status, COUNT(*) AS c FROM tb_smm_orders WHERE user_id = ? GROUP BY status",
    [userId]
  );
  return Object.fromEntries(rows.map((r) => [r.status, Number(r.c)]));
}

/** Ambil `limit` order terbaru (offset 0) — dipakai merge history OTP + suntik. */
export async function getUserSmmOrdersPaged(
  userId: number,
  limit: number,
  offset = 0
): Promise<DbSmmOrder[]> {
  return q<DbSmmOrder>(
    "SELECT * FROM tb_smm_orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    [userId, limit, offset]
  );
}
