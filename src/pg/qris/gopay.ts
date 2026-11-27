// Adapter deposit QRIS statis + auto-deteksi pembayaran via GoPay Merchant
// (library tidak resmi di-vendor: ./vendor/gobiz.js — github.com/kavionn/gobiz-payment, MIT).
//
// Alur:
//   createInvoice → QRIS dinamis (emv.ts) dengan nominal + kode unik → dikirim ke user.
//   getStatus     → baca feed transaksi merchant (cache 6 detik), cocokkan
//                   nominal (amount + unique_code) + jendela waktu + status SETTLEMENT/CAPTURE,
//                   klaim atomik matched_tx_id (satu transaksi = satu deposit, anti kredit ganda).

import type { PgAdapter, PgCreateOpts, PgInvoice, PgStatus } from "../types.js";
import { DEPOSIT_EXPIRE_MIN } from "../types.js";
import { buildDynamicQris } from "./emv.js";
import GoPayMerchant, { type GopayHistoryItem, CACHE_FILE } from "./vendor/gobiz.js";
import { q1, qExec } from "../../db/index.js";
import type { DbDeposit } from "../../db/deposits.js";
import fs from "node:fs";

const FEED_TTL_MS = 6_000;
const CLOCK_SKEW_MS = 60_000; // toleransi jam server vs GoPay
const LOGIN_COOLDOWN_MS = 10 * 60_000; // anti-spam: setelah gagal, tahan feed dulu

let merchantSingleton: GoPayMerchant | null = null;
let feedCache: { at: number; items: GopayHistoryItem[] } | null = null;
const warnedTx = new Set<string>();
let lastLoginFailAt = 0;
let cooldownWarnedAt = 0;
let expiredNotified = false; // notif expired hanya SEKALI per sesi
let lastFeedError: { at: number; msg: string } | null = null; // untuk status panel
let otpNotifier: ((msg: string) => Promise<void>) | null = null;

/** Dipanggil dari index.ts: kirim pesan Telegram (notif expired / gagal login). */
export function setOtpNotifier(fn: (msg: string) => Promise<void>): void {
  otpNotifier = fn;
}

// ── Reload sesi dari .gopay_cache.json (jembatan bot ↔ panel) ──────────
// Bot & panel proses terpisah: panel menulis file, bot deteksi perubahan
// via mtime → buang sesi lama di memori → pakai token baru ≤6 detik.
let lastCacheMtime = 0;

function syncCacheSession(): void {
  let mt = 0;
  try {
    mt = fs.statSync(CACHE_FILE).mtimeMs;
  } catch {}
  if (mt === lastCacheMtime) return;
  const hadMerchant = merchantSingleton !== null;
  lastCacheMtime = mt;
  if (!hadMerchant) return; // belum pernah dipakai — tidak ada state lama
  merchantSingleton = null; // dibuat ulang → init() baca token baru dari file
  feedCache = null;
  lastLoginFailAt = 0; // buka jendela anti-spam → feed baru langsung jalan
  expiredNotified = false;
  console.log("[qris] 🔄 .gopay_cache.json berubah — memuat sesi GoPay baru");
}

function getMerchant(): GoPayMerchant {
  if (!merchantSingleton) {
    // Bot TIDAK PERNAH auto-login: request SMS OTP hanya dari panel (1 jalur).
    // autoLogin:false → init() melempar TOKEN_EXPIRED alih-alih kirim OTP sendiri.
    merchantSingleton = new GoPayMerchant({ autoLogin: false });
  }
  return merchantSingleton;
}

/** Feed transaksi hari ini (SETTLEMENT/CAPTURE/REFUND) — di-cache agar hemat request. */
async function getFeed(): Promise<GopayHistoryItem[]> {
  syncCacheSession(); // reload sesi bila panel menulis .gopay_cache.json
  if (feedCache && Date.now() - feedCache.at < FEED_TTL_MS) return feedCache.items;
  // Anti-spam: setelah gagal/expired, tahan dulu — bot TIDAK coba login sendiri.
  if (Date.now() - lastLoginFailAt < LOGIN_COOLDOWN_MS) {
    const menit = Math.ceil((LOGIN_COOLDOWN_MS - (Date.now() - lastLoginFailAt)) / 60_000);
    throw new Error(`login GoPay ditahan (${menit} menit lagi) — selesaikan via panel`);
  }
  const m = getMerchant();
  try {
    const res = await m.getHistory({ days: 1, size: 50 });
    if (!res.status) throw new Error(res.message ?? "Gagal membaca feed transaksi GoPay");
    const items = res.data?.histories ?? [];
    feedCache = { at: Date.now(), items };
    lastFeedError = null;
    return items;
  } catch (e) {
    const msg = (e as Error).message;
    lastFeedError = { at: Date.now(), msg };

    if (/TOKEN_EXPIRED/i.test(msg)) {
      // Token expired → NOTIF SAJA. Bot tidak pernah kirim SMS OTP sendiri.
      lastLoginFailAt = Date.now();
      if (!expiredNotified && otpNotifier) {
        expiredNotified = true;
        otpNotifier(
          "⚠️ <b>Token GoPay expired</b> — deposit QRIS nonaktif sementara.\n\n" +
            "Buka panel → menu QRIS Provider → <b>🔁 Minta OTP</b> → masukkan kode.\n" +
            "Sesi baru otomatis dipakai bot (≤6 detik)."
        ).catch(() => {});
      }
      throw new Error("token GoPay expired — selesaikan login via panel");
    }

    if (/otp|login|verifikasi|kode/i.test(msg)) {
      lastLoginFailAt = Date.now(); // kegagalan login → jangan ulangi
      if (otpNotifier)
        otpNotifier(`❌ <b>Login GoPay gagal</b>: ${msg}\nCoba lagi setelah jendela anti-spam selesai.`).catch(() => {});
    }
    throw e;
  }
}

/** Untuk panel: ping feed sekali → kembalikan waktu terakhir feed OK + error terakhir. */
export async function gopayHealth(): Promise<{ lastFeedOk: string | null; lastError: string | null }> {
  try {
    await getFeed();
    lastFeedError = null;
  } catch (e) {
    lastFeedError = { at: Date.now(), msg: (e as Error).message };
  }
  return {
    lastFeedOk: feedCache ? new Date(feedCache.at).toISOString() : null,
    lastError: lastFeedError
      ? `${new Date(lastFeedError.at).toISOString()} — ${lastFeedError.msg}`
      : null,
  };
}

export class GopayQrAdapter implements PgAdapter {
  readonly name = "gopayqris";

  configError(): string | null {
    if (!process.env.GOPAY_QRIS_STATIC?.trim())
      return "Deposit QRIS belum dikonfigurasi — hubungi admin";
    return null;
  }

  async createInvoice(opts: PgCreateOpts): Promise<PgInvoice> {
    const staticQris = process.env.GOPAY_QRIS_STATIC!.trim();
    const payload = buildDynamicQris(staticQris, opts.amount);
    const expiresAt = new Date(
      Date.now() + (opts.expiresInMin ?? DEPOSIT_EXPIRE_MIN) * 60_000
    );
    return {
      ref: opts.displayRef,
      displayRef: opts.displayRef,
      link: "",
      qrString: payload,
      amount: opts.amount,
      expiresAt,
    };
  }

  async getStatus(ref: string): Promise<PgStatus> {
    const d = await q1<DbDeposit>(
      "SELECT * FROM tb_deposits WHERE external_id = ?",
      [ref]
    );
    if (!d) return "PENDING"; // tidak ada di list pending → aman
    if (d.status !== "PENDING") return d.status;
    // Sudah diklaim siklus sebelumnya (crash tepat setelah klaim) → lunas.
    if (d.matched_tx_id) return "PAID";

    const expected = d.amount + d.unique_code;
    const createdMs = new Date(d.created_at).getTime();
    const windowStart = createdMs - CLOCK_SKEW_MS;
    const windowEnd = createdMs + DEPOSIT_EXPIRE_MIN * 60_000 + CLOCK_SKEW_MS;

    let items: GopayHistoryItem[];
    try {
      items = await getFeed();
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes("ditahan") || msg.includes("expired")) {
        // Token expired / jendela anti-spam — deposit tetap menunggu.
        // Notif ke admin sudah dikirim sekali oleh getFeed(); cukup log sesekali.
        if (Date.now() - cooldownWarnedAt > 10 * 60_000) {
          cooldownWarnedAt = Date.now();
          console.warn(`[qris] ⏳ ${msg}`);
        }
        return "PENDING";
      }
      throw e;
    }
    // Urutkan dari terlama agar deposit lama diprioritaskan.
    const sorted = [...items].sort(
      (a, b) =>
        new Date(a.raw.transaction_time ?? 0).getTime() -
        new Date(b.raw.transaction_time ?? 0).getTime()
    );

    for (const it of sorted) {
      const tx = it.raw;
      const status = (tx.transaction_status ?? "").toUpperCase();
      if (status !== "SETTLEMENT" && status !== "CAPTURE") continue; // buang REFUND
      if ((tx.payment_type ?? "").toUpperCase() !== "QRIS") continue;
      if (typeof tx.gross_amount !== "number") continue;
      if (Math.round(tx.gross_amount / 100) !== expected) continue;

      const txMs = new Date(tx.transaction_time ?? 0).getTime();
      const txId = tx.id;
      if (!txId || Number.isNaN(txMs)) continue;

      if (txMs < windowStart || txMs > windowEnd) {
        // Nominal cocok di luar jendela deposit → uang tidak cocok siapa pun.
        if (!warnedTx.has(txId)) {
          warnedTx.add(txId);
          console.warn(
            `[qris] ⚠️ transaksi Rp ${expected} (${txId}) di luar jendela deposit — periksa manual`
          );
        }
        continue;
      }

      // Transaksi sudah dipakai deposit lain?
      const used = await q1<{ id: number }>(
        "SELECT id FROM tb_deposits WHERE matched_tx_id = ?",
        [txId]
      );
      if (used) continue;

      // Klaim atomik: hanya menang bila deposit masih PENDING & belum diklaim.
      const claim = await qExec(
        "UPDATE tb_deposits SET matched_tx_id = ? WHERE external_id = ? AND status = 'PENDING' AND matched_tx_id IS NULL",
        [txId, ref]
      );
      if (claim.affectedRows === 1) {
        console.log(
          `[qris] ✅ deposit ${ref} cocok transaksi ${txId} (Rp ${expected})`
        );
        return "PAID";
      }
      // Kandidat dipakai proses lain → lanjut transaksi berikutnya.
    }
    return "PENDING";
  }
}
