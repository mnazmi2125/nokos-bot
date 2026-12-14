// Notifikasi publik (history transaksi & deposit) ke channel/grup Telegram.
// Aktif bila NOTIFY_CHANNEL_ID diisi di .env — kosong = fitur mati.
// Nomor HP pembeli disensor (4 digit awal + **** + 4 digit akhir) demi keamanan publik.
import { Bot, InlineKeyboard } from "grammy";
import type { DbOrder } from "./db/orders.js";
import type { DbDeposit } from "./db/deposits.js";

const HR = "━━━━━";

let channelBot: Bot | null = null;

/** Bot pengirim notifikasi channel: pakai NOTIFY_BOT_TOKEN (token bot utama)
 *  bila diisi — semua proses (termasuk bot reseller) mengirim lewat bot yang
 *  sama, jadi cukup bot utama yang jadi admin grup sekali setel. */
function resolveSender(fallback: Bot): Bot {
  const t = process.env.NOTIFY_BOT_TOKEN?.trim();
  if (!t || t === fallback.token) return fallback;
  if (!channelBot) channelBot = new Bot(t);
  return channelBot;
}

/** Label pengirim: nama bot reseller (RESELLER_LABEL, di-set orchestrator) atau "Bot Utama". */
function senderLabel(): string {
  return esc(process.env.RESELLER_LABEL?.trim() || "Bot Utama");
}

function esc(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Sensor nomor: 4 digit awal + **** + 4 digit akhir (contoh: 6285****9340). */
export function maskPhone(p: string | null): string {
  if (!p) return "-";
  const s = p.replace(/\D/g, "");
  if (s.length <= 8) return "****";
  return `${s.slice(0, 4)}****${s.slice(-4)}`;
}

function header(): string {
  return esc(process.env.NOTIFY_HEADER?.trim() || "HISTORY TRANSAKSI");
}

/** Fitur notifikasi aktif? (NOTIFY_CHANNEL_ID terisi & format benar) */
export function notifyEnabled(): boolean {
  const t = process.env.NOTIFY_CHANNEL_ID?.trim();
  if (!t) return false;
  if (t.startsWith("-") || t.startsWith("@")) return true;
  console.warn("[notify] NOTIFY_CHANNEL_ID tidak valid (pakai -100xxx atau @username)");
  return false;
}

async function send(bot: Bot, text: string): Promise<void> {
  try {
    await resolveSender(bot).api.sendMessage(process.env.NOTIFY_CHANNEL_ID!.trim(), text, {
      parse_mode: "HTML",
    });
  } catch (e) {
    console.warn("[notify] gagal kirim ke channel (cek ID & bot sudah admin?):", (e as Error).message);
  }
}

/** Notifikasi transaksi OTP berhasil (nomor disensor, kode SMS ditampilkan). */
export async function notifyOrder(
  bot: Bot | null,
  o: DbOrder,
  otpMessage: string | null
): Promise<void> {
  if (!bot || !notifyEnabled()) return;
  try {
    const sms = otpMessage ?? o.otp_message ?? "-";
    const text = [
      `🔐 <b>${header()} — REAL TIME OTP</b>`,
      HR,
      `🤖 BOT: ${senderLabel()}`,
      `🖥 SERVER: ${esc(o.server)}`,
      `🆔 ID: <code>${o.provider_order_id}</code>`,
      `📱 LAYANAN: ${esc(o.service_name)}`,
      `🌍 NEGARA: ${esc(o.country_emoji)} ${esc(o.country_name)}`,
      `📱 NOMOR: <code>${maskPhone(o.phone_number)}</code>`,
      `💵 HARGA: Rp ${(o.price_reseller ?? o.price_sell).toLocaleString("id-ID")}`,
      HR,
      `📩 SMS:`,
      `<pre>${esc(sms)}</pre>`,
    ].join("\n");
    await send(bot, text);
  } catch (e) {
    console.warn("[notify] order gagal dikirim:", (e as Error).message);
  }
}

/**
 * Notifikasi INTERNAL khusus owner (channel terpisah dari notif publik).
 * Dipicu saat saldo provider kurang → order antri (WAITING_FUNDS).
 * Sertakan nama user pembeli (boleh — channel ini private owner, bukan publik).
 * Tombol: Kirim Sekarang (T3) / Batalkan + refund user.
 *
 * .env: OWNER_ALERT_CHANNEL_ID=-100xxxx  (kosong = fitur mati)
 */
export function ownerAlertEnabled(): boolean {
  const t = process.env.OWNER_ALERT_CHANNEL_ID?.trim();
  if (!t) return false;
  if (t.startsWith("-") || t.startsWith("@")) return true;
  console.warn("[notify] OWNER_ALERT_CHANNEL_ID tidak valid (pakai -100xxx atau @username)");
  return false;
}

/** Nama tampil user pembeli: "Nama (@username)" atau "Nama". */
function userLabel(u: { firstName?: string | null; lastName?: string | null; username?: string | null }): string {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || "User";
  return u.username ? `${name} (@${u.username})` : name;
}

export async function notifySmmWaitingFunds(
  bot: Bot | null,
  o: {
    id: number;
    service_name: string;
    quantity: number;
    price_sell: number;
    price_modal?: number;
    balanceProvider?: number;
    user: { firstName?: string | null; lastName?: string | null; username?: string | null };
  }
): Promise<void> {
  if (!bot || !ownerAlertEnabled()) return;
  try {
    const lines = [
      `⚠️ <b>ORDER ANTRI — SALDO PROVIDER KURANG</b>`,
      HR,
      `🤖 BOT: ${senderLabel()}`,
      `👤 USER: ${esc(userLabel(o.user))}`,
      `🆔 ORDER ID: <code>#${o.id}</code>`,
      `📸 LAYANAN: ${esc(o.service_name)}`,
      `🔢 JUMLAH: ${o.quantity.toLocaleString("id-ID")}`,
      `💰 HARGA JUAL: Rp ${o.price_sell.toLocaleString("id-ID")}`,
      `🏦 HARGA PROVIDER: Rp ${(o.price_modal ?? 0).toLocaleString("id-ID")}`,
      o.balanceProvider != null
        ? `💳 SALDO PROVIDER: Rp ${o.balanceProvider.toLocaleString("id-ID")}`
        : `💳 SALDO PROVIDER: tidak terbaca`,
      HR,
      `Saldo provider belum mencukupi — deposit dulu, lalu kirim ulang (FIFO).`,
    ];
    const kb = new InlineKeyboard()
      .text("▶️ Kirim Sekarang", `smmq:send:${o.id}`).success()
      .row()
      .text("❌ Batalkan (refund user)", `smmq:cancel:${o.id}`).danger();
    // WAJIB pakai bot yang sama dengan yang memproses callback (BOT_TOKEN) —
    // kalau pakai resolveSender(NOTIFY_BOT_TOKEN), tombol dikirim ke bot lain
    // sehingga callback tidak pernah sampai ke handler di bot ini.
    await bot.api.sendMessage(process.env.OWNER_ALERT_CHANNEL_ID!.trim(), lines.join("\n"), {
      parse_mode: "HTML",
      reply_markup: kb,
    });
  } catch (e) {
    console.warn("[notify] notif owner (kurang saldo) gagal:", (e as Error).message);
  }
}

/** Notifikasi deposit berhasil masuk. */
export async function notifyDeposit(bot: Bot | null, d: DbDeposit): Promise<void> {
  if (!bot || !notifyEnabled()) return;
  try {
    const lines = [
      `💳 <b>${header()} — DEPOSIT BERHASIL</b>`,
      HR,
      `🆔 ORDER ID: <code>${esc(d.external_id)}</code>`,
      `💰 NOMINAL: Rp ${d.amount.toLocaleString("id-ID")}`,
    ];
    if (d.unique_code > 0) lines.push(`🧾 FEE: Rp ${d.unique_code.toLocaleString("id-ID")}`);
    lines.push(`💳 METODE: ${esc(d.method)}`);
    lines.push(`🤖 BOT: ${senderLabel()}`);
    await send(bot, lines.join("\n"));
  } catch (e) {
    console.warn("[notify] deposit gagal dikirim:", (e as Error).message);
  }
}
