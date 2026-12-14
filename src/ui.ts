import { Bot, InlineKeyboard } from "grammy";

function csUrl(csContact?: string | null): string {
  if (!csContact) return "https://t.me/belzzzea";
  if (csContact.startsWith("http")) return csContact;
  return `https://t.me/${csContact.replace(/^@/, "")}`;
}

// Tombol Reseller Bot (+ tombol tersembunyi "panel") — SEMENTARA disembunyikan.
// Untuk menampilkan lagi: ubah jadi `true`, atau set env RESELLER_MENU=1.
const SHOW_RESELLER_MENU = false;

function buildMenu(csContact?: string | null): InlineKeyboard {
  // Warna tombol (Bot API 9.4): success=hijau, primary=biru, danger=merah
  const kb = new InlineKeyboard()
    .text(" Cara Penggunaan", "help").danger()
    .row()
    .text(" Order OTP", "order").success()
    .text(" Order Noktel", "noktel").primary()
    .row()
    .text(" Suntik Sosmed", "suntik_followers").success()
    .text(" Deposit", "deposit").primary()
    .row()
    .text(" Histori Order", "hist_order").success()
    .text(" Histori Deposit", "hist_deposit").primary()
    .row()
    // .text(" Referral", "referral")
    .url(" Contact CS", csUrl(csContact)).success();
  if (SHOW_RESELLER_MENU) {
    kb.row().text(" Reseller Bot", "reseller").primary().text("", "panel");
  }
  kb;
  return kb.text(" Syarat Ketentuan", "tos").danger();
}

export const menu = buildMenu();

export function buildMenuKb(csContact?: string | null): InlineKeyboard {
  return buildMenu(csContact);
}

export const backMenu = new InlineKeyboard().text("↩️ Kembali", "back_menu");

export const resellerText = `👤 *RESELLER / WHITELABEL BOT*

Kelola bot Telegram Anda sendiri untuk menjual layanan ini secara whitelabel — tanpa coding, tanpa modal.

• Harga jual = harga asli bot utama + margin Anda
• Margin minimum 5% per transaksi
• Semua katalog, stok, & transaksi memakai sistem pusat yang sama
• Hasil margin otomatis masuk ke saldo akun Anda di bot ini

_Silakan klik tombol di bawah untuk memulai._`;

export const resellerKb = new InlineKeyboard()
  .text("+ Buat Bot Baru", "rb_new")
  .row()
  .text("⬅ Kembali ke Menu Utama", "back_menu");

export const resellerTokenText = `👤 *CARA MENDAPATKAN TOKEN BOT* (dari @BotFather)

1. Buka @BotFather di Telegram
2. Ketik \`/newbot\` dan ikuti instruksinya
3. Setelah selesai, Anda mendapat token seperti:
\`1234567890:AAHFXHzemLQ4...\`
4. Salin token tersebut lalu tempel/kirim ke chat ini

⚠️ *PENTING:*
• Token hanya milik Anda — jangan gunakan di bot lain
• Anda hanya memiliki satu bot reseller

_Silakan kirim token Anda sekarang._`;

export const resellerTokenKb = new InlineKeyboard().text("⬅ Kembali", "reseller");

export const resellerBackKb = new InlineKeyboard().text("⬅ Kembali", "reseller");

export function resellerMarginMenuText(
  marginPct: number,
  marginType: "PCT" | "AMOUNT",
  marginAmount: number
): string {
  const current =
    marginType === "AMOUNT"
      ? `Rp ${marginAmount.toLocaleString("id-ID")} / nomor`
      : `${marginPct}%`;
  return `💲 *ATUR MARGIN KEUNTUNGAN*

Margin saat ini: ${current}

Pilih tipe, lalu kirim nilai baru:
• *Persen* (minimal 5%) — contoh: \`10\`
• *Nominal Rupiah* (contoh: \`1500\`)`;
}

export const resellerMarginMenuKb = new InlineKeyboard()
  .text("Ubah Margin (Persen)", "rm_margin:p")
  .row()
  .text("Ubah Margin (Rupiah)", "rm_margin:r")
  .row()
  .text("⬅ Kembali", "reseller");

export const resellerMarginPctPromptText =
  "📊 *UBAH MARGIN PERSEN*\n\n" +
  "Kirim persentase margin baru (minimal `5`, tanpa batas maksimal), contoh: `10`.\n" +
  "Harga jual otomatis naik sebesar persen itu dari harga dasar.";

export const resellerMarginAmountPromptText =
  "💵 *UBAH MARGIN RUPIAH*\n\n" +
  "Kirim nominal margin Rupiah (contoh: `1500`) untuk bot Anda.\n" +
  "Nilai ini ditambahkan ke harga setiap nomor.";

export const resellerCreatedText = `✅ *Bot reseller berhasil dibuat!*

⚠️ Satu langkah lagi: atur Contact CS di panel agar bot bisa aktif.
Bot akan langsung menyala setelah Contact CS diatur.`;

export interface ResellerPanelInfo {
  name: string;
  username: string;
  marginPct: number;
  marginType: "PCT" | "AMOUNT";
  marginAmount: number;
  csContact: string | null;
  status: "PENDING" | "ACTIVE" | "STOPPED";
  saldoMargin: number;
  pembeli: number;
  sukses: number;
  engineOnline: boolean;
  engineBots: number;
}

const STATUS_LABEL: Record<ResellerPanelInfo["status"], string> = {
  PENDING: "⚠️ Belum Aktif (Contact CS belum diatur)",
  ACTIVE: "🟢 Aktif",
  STOPPED: "🛑 Dihentikan",
};

const STATUS_NOTE: Record<ResellerPanelInfo["status"], string> = {
  PENDING:
    "⚠️ *Bot belum bisa aktif.*\nTekan Contact CS dan atur jalur komplain pembeli. Bot akan langsung menyala setelah itu.",
  ACTIVE: "✅ Bot berjalan otomatis melayani pembeli 24/7.",
  STOPPED: "🛑 Bot dihentikan. Tekan 🔄 Restart Bot untuk mengaktifkan kembali.",
};

export function resellerPanelText(i: ResellerPanelInfo): string {
  const marginLine =
    i.marginType === "AMOUNT"
      ? `Rp ${i.marginAmount.toLocaleString("id-ID")} / nomor`
      : `${i.marginPct}%`;
  return `🤖 *BOT RESELLER ANDA*

🏷 Nama       : ${i.name}
🆔 Username   : @${i.username}
📊 Status     : ${STATUS_LABEL[i.status]}
💰 Margin     : ${marginLine}${i.csContact ? `\n💬 Contact CS  : ${i.csContact}` : ""}

*Statistik Ringkas:*
👥 Pembeli          : ${i.pembeli}
✅ Transaksi Sukses : ${i.sukses}
🏦 Saldo Margin     : Rp ${i.saldoMargin.toLocaleString("id-ID")}

${STATUS_NOTE[i.status]}`;
}

export const resellerPanelKb = new InlineKeyboard()
  .text("✏️ Ubah Margin", "rm_margin")
  .text("🔄 Restart Bot", "rm_restart")
  .row()
  .text("⬇️ Withdraw", "rm_withdraw")
  .text("📋 Riwayat WD", "rm_rwd")
  .row()
  .text("💬 Contact CS", "rm_cs")
  .text("✏️ Ganti Token", "rm_token")
  .row()
  .text("🛑 Hentikan Bot", "rm_stop")
  .row()
  .text("⬅ Kembali ke Menu Utama", "back_menu");

export const orderServerKb = new InlineKeyboard()
  .text("Server 1", "srv:1")
  .row()
  .text("Server 2", "srv:2")
  .row()
  .text("↩️ Kembali", "back_menu");

export const orderServerText = `🖥 *PILIH SERVER OTP*

⚡ *SERVER 1 — HIGH STOCK*
Server utama layanan dengan stok nomor dalam jumlah besar dan performa stabil.

🪄 *SERVER 2 — MID RATE*
Server dengan layanan stok global dan katalog internasional rate middle.

Silakan pilih server melalui tombol di bawah ini :`;

export const PAGE_SIZE = 18;

export interface ServiceItem {
  id: number;
  name: string;
}

export function serviceListText(
  total: number,
  page: number,
  pages: number,
  query?: string,
  server: string = "server1"
): string {
  const serverLabel =
    server === "server2"
      ? `🖥 *Server :* Server 2

*Katalog Internasional:* Stok global, harga USD. (${total} layanan)`
      : `🖥 *Server :* Server 1

*Server High Stock:* Stok nomor dalam jumlah besar dan performa stabil. (${total} layanan)`;
  const info = query
    ? `🔍 Hasil pencarian: *${query}* (${total} layanan)`
    : serverLabel;

  return `📚 *PILIH LAYANAN OTP*

${info}

Halaman *${page}/${pages}* — ketuk layanan untuk membeli.`;
}

export function serviceListKb(
  list: ServiceItem[],
  page: number,
  pages: number
): InlineKeyboard {
  const kb = new InlineKeyboard();
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  for (let i = 0; i < slice.length; i += 2) {
    kb.text(slice[i].name, `svc:${slice[i].id}`);
    if (slice[i + 1]) kb.text(slice[i + 1].name, `svc:${slice[i + 1].id}`);
    else kb.text(" ", "noop");
    kb.row();
  }
  if (pages > 1) {
    kb.text("‹", `svc:page:${Math.max(1, page - 1)}`)
      .text(`${page}/${pages}`, "noop")
      .text("›", `svc:page:${Math.min(pages, page + 1)}`);
    kb.row();
  } else {
    kb.text(`1/1`, "noop");
    kb.row();
  }
  kb.text("🔍 Search", "svc:search").text("↩️ Kembali", "order");
  return kb;
}

export const searchPromptText = `🔍 *Pencarian Layanan*

Silakan ketik nama layanan yang ingin dicari (Contoh: Shopee, WhatsApp) langsung di obrolan ini:`;

export const searchCancelKb = new InlineKeyboard().text("❌ Batal", "svc:search_cancel");

export function searchResultText(query: string, total: number): string {
  return `✅ Ditemukan ${total} hasil untuk "${query}":`;
}

export function searchResultKb(list: ServiceItem[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const s of list) kb.text(s.name, `svc:${s.id}`).row();
  kb.text("↩️ Kembali", "svc:back_all");
  return kb;
}

export interface CountryItem {
  id: number;
  emoji: string;
  name: string;
}

export function countryListText(
  serviceName: string,
  total: number,
  page: number,
  pages: number
): string {
  return `🏳️ *PILIH NEGARA: ${serviceName.toUpperCase()}* (Hal. ${page})

Menampilkan *${total}* negara yang memiliki stok ketersediaan saat ini:

_Pilih negara tujuan Anda:_`;
}

export function countryListKb(
  list: CountryItem[],
  page: number,
  pages: number,
  svcId: number
): InlineKeyboard {
  const kb = new InlineKeyboard();
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  for (let i = 0; i < slice.length; i += 2) {
    kb.text(`${slice[i].emoji} ${slice[i].name}`, `ctr:${svcId}:${slice[i].id}`);
    if (slice[i + 1])
      kb.text(`${slice[i + 1].emoji} ${slice[i + 1].name}`, `ctr:${svcId}:${slice[i + 1].id}`);
    else kb.text(" ", "noop");
    kb.row();
  }
  if (pages > 1) {
    kb.text("‹", `ctr:page:${Math.max(1, page - 1)}`)
      .text(`${page}/${pages}`, "noop")
      .text("›", `ctr:page:${Math.min(pages, page + 1)}`);
    kb.row();
  }
  kb.text("↩️ Kembali", "ctr:back_svc").text("🔍 Cari Negara", "ctr:search");
  return kb;
}

export const countrySearchPromptText = `🔍 *Pencarian Negara*

Silakan ketik nama negara yang ingin dicari (Contoh: Indonesia, Malaysia) langsung di obrolan ini:`;

export const countrySearchCancelKb = new InlineKeyboard().text("❌ Batal", "ctr:search_cancel");

export function countrySearchResultKb(list: CountryItem[], svcId: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const c of list) kb.text(`${c.emoji} ${c.name}`, `ctr:${svcId}:${c.id}`).row();
  kb.text("↩️ Kembali", "ctr:back_all");
  return kb;
}

export interface OperatorItem {
  id: number | null;
  name: string;
}

export function operatorListText(
  serviceName: string,
  countryEmoji: string,
  countryName: string
): string {
  return `📶 *PILIH OPERATOR: ${serviceName.toUpperCase()}*

Negara: ${countryEmoji} *${countryName}*

_Silakan pilih operator yang diinginkan:_`;
}

export function operatorListKb(list: OperatorItem[], svcId: number, ctrId: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  kb.text("🌐 Semua Operator (Acak)", `opr:${svcId}:${ctrId}:any`).row();
  for (let i = 0; i < list.length; i += 2) {
    kb.text(`📶 ${list[i].name}`, `opr:${svcId}:${ctrId}:${list[i].id ?? "any"}`);
    if (list[i + 1])
      kb.text(`📶 ${list[i + 1].name}`, `opr:${svcId}:${ctrId}:${list[i + 1].id ?? "any"}`);
    else kb.text(" ", "noop");
    kb.row();
  }
  kb.text("↩️ Kembali", "opr:back");
  return kb;
}

export interface PriceItem {
  id: number;
  modal: number;
  sell: number;
  buyerPrice?: number;
  available: number;
}

export function priceListText(
  serviceName: string,
  countryEmoji: string,
  countryName: string,
  operatorName: string,
  page: number,
  pages: number,
  total: number
): string {
  return `✨ *LAYANAN TERPILIH: ${serviceName.toUpperCase()}*

Negara: ${countryEmoji} *${countryName}*
Operator: *${operatorName}*

*(Halaman ${page} dari ${pages})*
Berikut adalah *${total}* pilihan harga yang tersedia saat ini:

_Pilih harga yang menurut Anda paling stabil:_`;
}

export function priceListKb(
  list: PriceItem[],
  page: number,
  pages: number,
  svcId: number,
  ctrId: number,
  oprId: number | null
): InlineKeyboard {
  const kb = new InlineKeyboard();
  const slice = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  for (let i = 0; i < slice.length; i += 2) {
    const fmt = (p: PriceItem) =>
      `Rp. ${(p.buyerPrice ?? p.sell).toLocaleString("id-ID")} | Stok ${p.available}`;
    kb.text(fmt(slice[i]), `beli:${svcId}:${ctrId}:${oprId ?? "any"}:${slice[i].id}`);
    if (slice[i + 1])
      kb.text(fmt(slice[i + 1]), `beli:${svcId}:${ctrId}:${oprId ?? "any"}:${slice[i + 1].id}`);
    else kb.text(" ", "noop");
    kb.row();
  }
  if (pages > 1) {
    kb.text("‹", `plc:page:${Math.max(1, page - 1)}`)
      .text(`${page}/${pages}`, "noop")
      .text("›", `plc:page:${Math.min(pages, page + 1)}`);
    kb.row();
  }
  kb.text("↩️ Kembali", "opr:back");
  return kb;
}

export function buyConfirmText(
  countryEmoji: string,
  countryName: string,
  serviceName: string,
  stock: number,
  sell: number
): string {
  return `Klik beli untuk membeli nomor:
—————————————
• Negara: ${countryEmoji} ${countryName}
• Aplikasi: ${serviceName}
• Stok: ${stock} nomor
• Harga: Rp ${sell.toLocaleString("id-ID")}`;
}

export function buyConfirmKb(
  svcId: number,
  ctrId: number,
  oprId: number | null,
  productId: number
): InlineKeyboard {
  const tag = `${svcId}:${ctrId}:${oprId ?? "any"}:${productId}`;
  return new InlineKeyboard()
    .text("Beli Banyak", `buyn:${tag}`)
    .text("Beli", `buy1:${tag}`)
    .row()
    .text("↩️ Kembali", "buy:back");
}

export function buyManyText(
  countryEmoji: string,
  countryName: string,
  serviceName: string,
  stock: number,
  sell: number,
  qty: number
): string {
  const total = sell * qty;
  return `Pilih jumlah pembelian:
—————————————
• Negara: ${countryEmoji} ${countryName}
• Aplikasi: ${serviceName}
• Stok: ${stock} nomor
• Harga: Rp ${sell.toLocaleString("id-ID")}
• Total: Rp ${total.toLocaleString("id-ID")}`;
}

export function buyManyKb(
  svcId: number,
  ctrId: number,
  oprId: number | null,
  productId: number,
  qty: number,
  stock: number
): InlineKeyboard {
  const tag = `${svcId}:${ctrId}:${oprId ?? "any"}:${productId}`;
  const kb = new InlineKeyboard();
  kb.text("➖", qty > 1 ? `qty:${tag}:${qty}:dec` : "noop")
    .text(String(qty), "noop")
    .text("➕", qty < stock ? `qty:${tag}:${qty}:inc` : "noop");
  kb.row()
    .text("Beli", `buyqty:${tag}:${qty}`)
    .row()
    .text("↩️ Kembali", `buyconf:${tag}`);
  return kb;
}

export function insufficientBalanceText(need: number, have: number): string {
  return `⚠️ *SALDO TIDAK CUKUP*

Dibutuhkan: Rp ${need.toLocaleString("id-ID")}
Saldo Anda: Rp ${have.toLocaleString("id-ID")}
Kurang: Rp ${(need - have).toLocaleString("id-ID")}`;
}

export function systemEmptyText(): string {
  return `⚠️ *SISTEM SEDANG KOSONG*

Saldo sistem di penyedia habis / order gagal dibuat.
Saldo Anda sudah dikembalikan. Silakan coba lagi nanti atau hubungi admin.`;
}

export function orderFailedText(msg: string): string {
  return `⚠️ *ORDER GAGAL*

${msg}
Saldo Anda sudah dikembalikan.`;
}

export function orderCreatedText(
  orders: { phone: string | null; expiresAt: string | null }[],
  total: number
): string {
  const lines = orders
    .map((o, i) => `${i + 1}. \`${o.phone ?? "-"}\`${o.expiresAt ? ` · berlaku s/d ${o.expiresAt}` : ""}`)
    .join("\n");
  return `✅ *ORDER BERHASIL DIBUAT*

Nomor Anda:
${lines}

Total: Rp ${total.toLocaleString("id-ID")}

⏳ *Menunggu kode OTP masuk...*
Kode akan dikirim otomatis ke chat ini.`;
}

export function orderWaitKb() {
  return new InlineKeyboard();
}

function fmtWib(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour12: false }) + " WIB";
}

export function orderCardText(o: {
  idx: number;
  serviceName: string;
  countryEmoji: string;
  countryName: string;
  phone: string | null;
  priceSell: number;
  balanceAfter?: number | null;
  expiresAt: string | null;
  status: "ACTIVE" | "OTP_RECEIVED" | "COMPLETED" | "CANCELED" | "EXPIRED" | "FAILED";
  otpCode?: string | null;
}): string {
  const otpLine =
    o.status === "OTP_RECEIVED" || o.status === "COMPLETED"
      ? `💬 *OTP CODE :* \`${o.otpCode ?? "-"}\``
      : o.status === "CANCELED"
        ? "💬 *OTP CODE :* ❌ Dibatalkan"
        : o.status === "EXPIRED" || o.status === "FAILED"
          ? "💬 *OTP CODE :* ⌛ Kedaluwarsa (saldo dikembalikan)"
          : "💬 *OTP CODE :* ⏳ Waiting For OTP••";
  const saldoLine =
    o.balanceAfter != null
      ? `\n👤 Saldo: Rp ${o.balanceAfter.toLocaleString("id-ID")}`
      : "";
  return `✅ *ORDER BERHASIL*

📶 Layanan: *${o.serviceName.toUpperCase()}*
🌐 Negara: ${o.countryEmoji} *${o.countryName}*
📱 Nomor: \`${o.phone ?? "-"}\`
💲 Harga: Rp ${o.priceSell.toLocaleString("id-ID")}${saldoLine}

${otpLine}
⏰ Nokos Expired Pada: *${fmtWib(o.expiresAt)}*`;
}

export function orderCardKb(
  dbOrderId: number,
  status: "ACTIVE" | "OTP_RECEIVED" | "COMPLETED" | "CANCELED" | "EXPIRED" | "FAILED"
): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (status === "ACTIVE") kb.text("❌ Cancel", `ocancel:${dbOrderId}`);
  if (status === "OTP_RECEIVED") kb.text("✅ Selesai", `ofinish:${dbOrderId}`);
  kb.row().text("🏠 Menu Utama", "back_menu");
  return kb;
}

function fmtWibFull(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { timeZone: "Asia/Jakarta" });
  const time = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour12: false });
  return `${date}, ${time} WIB`;
}

const HISTORY_STATUS: Record<string, { icon: string; label: string }> = {
  PENDING: { icon: "⏳", label: "Menunggu OTP" },
  ACTIVE: { icon: "⏳", label: "Menunggu OTP" },
  OTP_RECEIVED: { icon: "📨", label: "OTP Masuk" },
  COMPLETED: { icon: "✅", label: "Selesai" },
  CANCELED: { icon: "✖️", label: "Batal" },
  EXPIRED: { icon: "⌛", label: "Kedaluwarsa" },
  FAILED: { icon: "⚠️", label: "Gagal" },
};

export const HISTORY_PAGE_SIZE = 6;

export function historyOrderText(o: {
  idx: number;
  serviceName: string;
  phone: string | null;
  priceSell: number;
  status: string;
  otpCode: string | null;
  createdAt: string;
}): string {
  const s = HISTORY_STATUS[o.status] ?? { icon: "❔", label: o.status };
  return `📭 *${o.serviceName}*

📱 No : \`${o.phone ?? "-"}\`
💬 Kode : \`${o.otpCode ?? "-"}\`
💲 Harga : Rp ${o.priceSell.toLocaleString("id-ID")}
${s.icon} Status : ${s.label}
🕐 Waktu : ${fmtWibFull(o.createdAt)}
${"―".repeat(26)}`;
}

export function historyOrderKb(page: number, totalPages: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (totalPages > 1) {
    if (page > 1) kb.text("◀️", `hist:${page - 1}`);
    kb.text(`${page}/${totalPages}`, "hist:p");
    if (page < totalPages) kb.text("▶️", `hist:${page + 1}`);
    kb.row();
  }
  kb.text("🔙 Kembali", "back_menu");
  return kb;
}

// ── HISTORY SUNTIK (SMM) — 1 baris per order, status live dari DB ──────────

const SMM_HIST_STATUS: Record<string, { icon: string; label: string }> = {
  CREATED: { icon: "⏳", label: "Menunggu kirim" },
  WAITING_FUNDS: { icon: "⏳", label: "Antrian" }, // internal — tampil normal ke user
  SENT: { icon: "⏳", label: "Antrian" }, // bz_status memperbarui jadi Diproses/Berjalan
  COMPLETED: { icon: "✅", label: "Selesai" },
  PARTIAL: { icon: "⚠️", label: "Sebagian" },
  CANCELED: { icon: "❌", label: "Dibatalkan" },
  REFUNDED: { icon: "↩️", label: "Refunded" },
  FAILED: { icon: "⚠️", label: "Gagal" },
};

/** Label status mentah buzzerpanel → tampilan user. */
function smmLiveLabel(o: { status: string; bz_status: string | null; refunded: number }): string {
  if (o.status === "SENT" && o.bz_status) {
    const m: Record<string, string> = {
      Pending: "⏳ Antrian",
      Processing: "🔄 Diproses",
      "In progress": "🔄 Berjalan",
    };
    return m[o.bz_status] ?? "⏳ Antrian";
  }
  const s = SMM_HIST_STATUS[o.status] ?? { icon: "❔", label: o.status };
  return `${s.icon} ${s.label}`;
}

export function historySmmOrderText(o: {
  idx: number;
  serviceName: string;
  target: string;
  quantity: number;
  priceSell: number;
  status: string;
  bz_status: string | null;
  refunded: number;
  delivered?: number | null;
  refundAmount?: number | null;
  createdAt: string;
}): string {
  const masuk =
    o.delivered != null ? ` (${o.delivered.toLocaleString("id-ID")}/${o.quantity.toLocaleString("id-ID")} masuk)` : "";
  const refundLine = o.refunded
    ? o.refundAmount
      ? `\n↩️ Refund : Rp ${o.refundAmount.toLocaleString("id-ID")}`
      : `\n↩️ Refund : ✓ dikembalikan`
    : "";
  return `📸 *SUNTIK*

 Layanan : ${o.serviceName.replace(/\s+/g, " ").slice(0, 80)}
🎯 Target : \`${o.target}\`
🔢 Jumlah  : ${o.quantity.toLocaleString("id-ID")}
💰 Harga   : Rp ${o.priceSell.toLocaleString("id-ID")}
🔄 Status  : ${smmLiveLabel(o)}${masuk}${refundLine}
🕐 Waktu   : ${fmtWibFull(o.createdAt)}
${"―".repeat(26)}`;
}

const HISTORY_DEPOSIT_STATUS: Record<string, { icon: string; label: string }> = {
  PENDING: { icon: "•••", label: "Pending" },
  PAID: { icon: "✅", label: "Selesai" },
  EXPIRED: { icon: "✖️", label: "Batal" },
  FAILED: { icon: "⚠️", label: "Gagal" },
};

export function historyDepositText(o: {
  idx: number;
  amount: number;
  externalId: string;
  status: string;
  createdAt: string;
}): string {
  const s = HISTORY_DEPOSIT_STATUS[o.status] ?? { icon: "❔", label: o.status };
  return `💳 Deposit

💳 ID : \`${o.externalId}\`
💰 Nominal : Rp ${o.amount.toLocaleString("id-ID")}
${s.icon} Status : ${s.label}
🕐 Waktu : ${fmtWibFull(o.createdAt)}
${"―".repeat(26)}`;
}

export function historyDepositKb(page: number, totalPages: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (totalPages > 1) {
    if (page > 1) kb.text("◀️", `hdep:${page - 1}`);
    kb.text(`${page}/${totalPages}`, "hdep:p");
    if (page < totalPages) kb.text("▶️", `hdep:${page + 1}`);
    kb.row();
  }
  kb.text(" 🔙Kembali", "back_menu");
  return kb;
}

// ── HISTORY DEPOSIT versi RICH (tabel + ringkasan) ──────────────────────────

/** Ringkasan deposit: jumlah per status. */
export function depositSummary(st: Record<string, number>): {
  masuk: number;
  menunggu: number;
  batal: number;
} {
  const n = (...keys: string[]) => keys.reduce((a, k) => a + (Number(st[k]) || 0), 0);
  return {
    masuk: n("PAID"),
    menunggu: n("PENDING"),
    batal: n("EXPIRED", "FAILED"),
  };
}

/** 1 kartu deposit di history (tanpa nomor #urut). */
export function historyDepositRichHtml(o: {
  amount: number;
  externalId: string;
  status: string;
  createdAt: string;
}): string {
  const s = HISTORY_DEPOSIT_STATUS[o.status] ?? { icon: "❔", label: o.status };
  const badge =
    o.status === "PAID"
      ? `<b>${s.icon} ${escRich(s.label)}</b>`
      : o.status === "PENDING"
        ? `<b>⏳ ${escRich(s.label)}</b>`
        : `<b>${s.icon} ${escRich(s.label)}</b>`;
  return rTable(
    [
      ["💰 Nominal", `<b>Rp ${o.amount.toLocaleString("id-ID")}</b>`],
      ["💳 ID Trx", `<code>${escRich(o.externalId)}</code>`],
      ["🔄 Status", badge],
      ["🕐 Waktu", fmtWibFull(o.createdAt)],
    ],
    "💳 DEPOSIT"
  );
}

/** Halaman Histori Deposit versi rich. */
export function depositHistoryRichHtml(o: {
  page: number;
  totalPages: number;
  total: number;
  totalMasuk: number;
  summary: { masuk: number; menunggu: number; batal: number };
  cards: string[];
}): string {
  const s = o.summary;
  return `<p><b>💳 HISTORY DEPOSIT</b></p>
<blockquote>Halaman ${o.page}/${o.totalPages} · total ${o.total.toLocaleString("id-ID")} transaksi</blockquote>
<p><b>📊 Ringkasan</b></p>
${rTable(
    [
      ["✅ Berhasil", `${s.masuk.toLocaleString("id-ID")} · Rp ${o.totalMasuk.toLocaleString("id-ID")}`],
      ["⏳ Menunggu", s.menunggu.toLocaleString("id-ID")],
      ["❌ Batal / Gagal", s.batal.toLocaleString("id-ID")],
    ],
    undefined,
    "striped compact"
  )}
${o.cards.join("\n")}
<blockquote>Hanya deposit yang masuk ke saldo yang terhitung berhasil.</blockquote>`;
}

export const DEPOSIT_PRESETS = [2_000, 5_000, 10_000, 25_000, 50_000, 100_000];
export const DEPOSIT_MIN = 2_000;
export const DEPOSIT_MAX = 1_000_000;

export const depositNominalText = `💳 *PILIH NOMINAL DEPOSIT*

Silakan pilih nominal deposit instan di bawah ini, atau gunakan *Nominal Kustom:*`;

export function depositNominalKb(): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (let i = 0; i < DEPOSIT_PRESETS.length; i += 2) {
    const a = DEPOSIT_PRESETS[i];
    const b = DEPOSIT_PRESETS[i + 1];
    kb.text(`Rp ${a.toLocaleString("id-ID")}`, `dep:${a}`);
    if (b) kb.text(`Rp ${b.toLocaleString("id-ID")}`, `dep:${b}`);
    kb.row();
  }
  kb.text("✏️ Nominal Kustom", "dep:custom").row().text("🔙 Kembali", "back_menu");
  return kb;
}

export const depositCustomText = `✏️ *NOMINAL KUSTOM*

Silakan ketik angka nominal deposit yang Anda inginkan (tanpa titik/koma).

_Minimal: Rp ${DEPOSIT_MIN.toLocaleString("id-ID")}_
_Maksimal: Rp ${DEPOSIT_MAX.toLocaleString("id-ID")}_`;

export function depositMethodText(nominal: number, available = true): string {
  return `💳 *METODE PEMBAYARAN DEPOSIT*

*Nominal Deposit :* Rp ${nominal.toLocaleString("id-ID")}

${available
    ? "Silakan pilih salah satu metode QRIS di bawah.\nMetode yang tersedia bisa discan dari aplikasi bank / e-wallet apa pun."
    : "⚠️ *Metode QRIS sedang tidak tersedia.*\nHubungi admin bila butuh bantuan."}`;
}

export function depositMethodKb(providers: { code: string; name: string }[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  const multi = providers.length > 1;
  for (const p of providers) {
    kb.text(multi ? `QRIS — ${p.name}` : "QRIS", `dep:pay:${p.code}`).row();
  }
  kb.text("🔙 Kembali", "dep:back");
  return kb;
}

export function depositCreatedText(o: {
  orderId: string;
  method: string;
  totalBayar: number;
  nominal: number;
  uniqueCode: number;
  status: string;
  expiredWib: string;
}): string {
  const rincian = [`🧾 *Rincian :*`, `• Nominal: Rp ${o.nominal.toLocaleString("id-ID")}`];
  if (o.uniqueCode > 0) rincian.push(`• Fee: Rp ${o.uniqueCode.toLocaleString("id-ID")}`);
  return `✅ *DEPOSIT DIBUAT*

🆔 *Order ID :* \`${o.orderId}\`
🏧 *Metode :* ${o.method}
💰 *Total Bayar :* Rp ${o.totalBayar.toLocaleString("id-ID")}

${rincian.join("\n")}

🔄 *Status:* ${o.status}
⏰ *Expired pada :* ${o.expiredWib} WIB`;
}

export const depositWaitKb = new InlineKeyboard().text("🔴 Batalkan Deposit", "dep:cancel");

export function depositPaidText(nominal: number, balanceAfter: number): string {
  return `✅ *PEMBAYARAN DITERIMA*

💰 Nominal: Rp ${nominal.toLocaleString("id-ID")}
🏦 Saldo Anda: Rp ${balanceAfter.toLocaleString("id-ID")}

Saldo sudah masuk. Terima kasih!`;
}

export function depositStatusText(status: "CANCELED" | "EXPIRED" | "FAILED"): string {
  const map = {
    CANCELED: "🔴 *DEPOSIT DIBATALKAN*\n\nDeposit dibatalkan. Tidak ada saldo yang masuk.",
    EXPIRED: "⌛ *DEPOSIT KEDALUWARSA*\n\nWaktu pembayaran habis. Silakan buat deposit baru.",
    FAILED: "⚠️ *DEPOSIT GAGAL*\n\nPembayaran gagal diproses. Silakan coba lagi.",
  };
  return map[status];
}

export const backToMenuKb = new InlineKeyboard().text("🏠 Menu Utama", "back_menu");

// ── SUNTIK FOLLOW/SUBS (SMM buzzerpanel) ───────────────────────────────────

export const suntikText = `💉 *SUNTIK FOLLOW / SUBS*

Belanja followers, subscription, boost, members, likes, dan views media sosial Anda — status dipantau real-time dengan harga termurah.

• Harga transparan per layanan 
• Proses otomatis 24/7, cek status kapan pun
• Order tercatat di History Bot

_Pilih platform yang ingin Anda suntik:_`;

/** Halaman awal suntik versi rich. */
export function suntikHomeRichHtml(): string {
  return `<h3>💉 Suntik Follow / Subs</h3>
<blockquote>Belanja followers, subscription, boost, members, likes, dan views media sosial Anda — status dipantau real-time dengan harga termurah.</blockquote>
<ul>
<li>💰 Harga transparan per layanan</li>
<li>⚙️ Proses otomatis 24/7, cek status kapan pun</li>
<li>📋 Order tercatat di History Bot</li>
</ul>
<hr/>
<footer>Pilih platform yang ingin Anda suntik.</footer>`;
}

/** Tombol platform — daftar dari config (bukan API), bebas tambah kapan pun. */
export function suntikPlatformKb(platforms: { key: string; label: string; emoji: string }[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (let i = 0; i < platforms.length; i += 2) {
    const a = platforms[i];
    const b = platforms[i + 1];
    kb.text(`${a.emoji} ${a.label}`, `suntik:cat:${a.key}`);
    if (b) kb.text(`${b.emoji} ${b.label}`, `suntik:cat:${b.key}`);
    else kb.text(" ", "noop");
    kb.row();
  }
  return kb.text("↩️ Kembali", "back_menu");
}

export function suntikCategoryText(platformEmoji: string, platformLabel: string, total: number): string {
  return `💉 *SUNTIK ${platformLabel.toUpperCase()}*

Pilih kategori layanan yang ingin Anda beli (*${total}* tersedia):

_Klik kategori untuk melihat daftar layanan & harga._`;
}

/** Tombol kategori — hanya yang punya layanan aktif (vertikal, 1 baris). */
export function suntikCategoryKb(platform: string, cats: { key: string; label: string }[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (let i = 0; i < cats.length; i++) {
    kb.text(cats[i].label, `suntik:svc:${platform}:${i}`).row();
  }
  return kb.text("↩️ Kembali", "suntik_followers");
}

export function suntikServiceText(category: string, shown: number, total: number): string {
  return `🛍 <b>${category}</b>

Menampilkan <b>${shown}</b> dari ${total} layanan.

<blockquote>Periksa informasi layanan terlebih dahulu—ketersediaan Refill, Durasi, dan Drop menentukan harga layanan.</blockquote>

<i>Klik layanan untuk membeli:</i>`;
}

/** Halaman kategori versi rich. */
export function suntikCategoryRichHtml(platformEmoji: string, platformLabel: string, total: number): string {
  return `<h3>${platformEmoji} Suntik ${escRich(platformLabel)}</h3>
<p>📂 <b>${total}</b> kategori tersedia</p>
<blockquote>Pilih <b>kategori layanan</b> yang ingin Anda beli.</blockquote>
<hr/>
<footer>Klik kategori untuk melihat daftar layanan &amp; harga.</footer>`;
}

/** Halaman daftar layanan versi rich. */
export function suntikServiceRichHtml(category: string, shown: number, total: number): string {
  return `<h3>🛍 ${escRich(category)}</h3>
<p>📦 Menampilkan <b>${shown}</b> dari ${total} layanan</p>
<blockquote>Periksa informasi layanan terlebih dahulu — ketersediaan <b>Refill</b>, <b>Durasi</b>, dan <b>Drop</b> menentukan harga layanan.</blockquote>
<hr/>
<footer>Klik layanan untuk membeli.</footer>`;
}

/**
 * Tombol layanan: 10 teratas hasil fetch + featured di bawah.
 * Nama dipotong 45 karakter (limit tombol Telegram 64 byte utk callback).
 */
export function suntikServiceKb(
  platform: string,
  catIdx: number,
  items: { service: number; name: string }[]
): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const it of items) {
    kb.text(shortName(it.name), `suntik:buy:${platform}:${catIdx}:${it.service}`).row();
  }
  return kb.text("↩️ Kembali", `suntik:backcat:${platform}`);
}

function shortName(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  // Potong per BYTE (limit tombol Telegram = 64 byte UTF-8), bukan per karakter.
  const max = 60; // sisa aman untuk prefix tombol
  if (Buffer.byteLength(clean, "utf8") <= max) return clean;
  let out = "";
  for (const ch of clean) {
    if (Buffer.byteLength(out + ch, "utf8") > max - 1) break;
    out += ch;
  }
  return out + "…";
}

// ── Halaman detail + alur beli (Tahap 3d) ─────────────────────────────

/** Tombol Kembali di prompt input → kembali ke halaman detail layanan. */
export function suntikPromptKb(platform: string, catIdx: number, svcId: number): InlineKeyboard {
  return new InlineKeyboard().text("↩️ Kembali", `suntik:buy:${platform}:${catIdx}:${svcId}`);
}

export function suntikDetailText(o: {
  name: string;
  category: string;
  sell: number; // harga final per 1000 (modal × margin, sudah dibulatkan)
  min: number;
  max: number;
  refill: boolean;
  refillDays: number | null;
  cancel: boolean;
  avgTime: string | null;
}): string {
  const nm = o.name.replace(/\s+/g, " ").trim();
  return `🧾 *DETAIL LAYANAN*

*${nm}*

📂 Kategori: ${o.category}
💰 Harga: *Rp ${o.sell.toLocaleString("id-ID")}* / 1.000
📦 Min/Max Order: ${o.min.toLocaleString("id-ID")} – ${o.max.toLocaleString("id-ID")}
♻️ Garansi refill: ${o.refill ? `Ya${o.refillDays ? ` (${o.refillDays} hari)` : ""}` : "Tidak"}
🚫 Bisa dibatalkan: ${o.cancel ? "Ya" : "Tidak"}
⏱ Estimasi: ${o.avgTime ?? "-"}

_Klik beli untuk memasukkan target & jumlah:_`;
}

/** Detail layanan versi rich — judul, tabel spesifikasi, harga menonjol. */
export function suntikDetailRichHtml(o: {
  name: string;
  category: string;
  sell: number; // harga final per 1000 (modal × margin, sudah dibulatkan)
  min: number;
  max: number;
  refill: boolean;
  refillDays: number | null;
  cancel: boolean;
  avgTime: string | null;
}): string {
  const nm = o.name.replace(/\s+/g, " ").trim();
  const refill = o.refill
    ? `✅ Ya${o.refillDays ? ` · ${o.refillDays} hari` : ""}`
    : "❌ Tidak";
  return `<h3>🧾 Detail Layanan</h3>
<p><b>${escRich(nm)}</b></p>
${rTable(
    [
      ["📂 Kategori", escRich(o.category)],
      ["📦 Min – Max", `${o.min.toLocaleString("id-ID")} – ${o.max.toLocaleString("id-ID")}`],
      ["♻️ Garansi refill", refill],
      ["🚫 Bisa dibatalkan", o.cancel ? "✅ Ya" : "❌ Tidak"],
      ["⏱️ Estimasi", escRich(o.avgTime ?? "-")],
    ],
    undefined,
    "striped compact"
  )}
<blockquote>💰 <b>Rp ${o.sell.toLocaleString("id-ID")}</b> <i>/ 1.000</i></blockquote>
<footer>Klik <b>Beli</b> untuk memasukkan target &amp; jumlah.</footer>`;
}

export function suntikDetailKb(platform: string, catIdx: number, svcId: number): InlineKeyboard {
  return new InlineKeyboard()
    .text("🛒 Beli", `suntik:req:${platform}:${catIdx}:${svcId}`)
    .row()
    .text("↩️ Kembali", `suntik:svc:${platform}:${catIdx}`);
}

export function suntikTargetPromptText(o: {
  name: string;
  sell: number;
  min: number;
  max: number;
  targetHint: string; // format target sesuai platform yang dipilih
}): string {
  return `🎯 *INPUT DATA / TARGET*

Layanan: *${shortName(o.name)}*
Harga/1000 Suntik: *Rp ${o.sell.toLocaleString("id-ID")}*

Kirim target Anda:
${o.targetHint}`;
}

/** Prompt input target versi rich. */
export function suntikTargetPromptRichHtml(o: {
  name: string;
  sell: number;
  min: number;
  max: number;
  targetHint: string;
}): string {
  return `<h3>🎯 Input Target</h3>
${rTable(
    [
      ["🛒 Layanan", `<b>${escRich(shortName(o.name))}</b>`],
      ["💰 Harga/1.000", `<b>Rp ${o.sell.toLocaleString("id-ID")}</b>`],
      ["📦 Min – Max", `${o.min.toLocaleString("id-ID")} – ${o.max.toLocaleString("id-ID")}`],
    ],
    undefined,
    "striped compact"
  )}
<blockquote>Kirim target Anda:<br/>${escRich(o.targetHint)}</blockquote>
<footer>Balas pesan ini dengan mengirim data target.</footer>`;
}

export function suntikQtyPromptText(o: {
  target: string;
  sell: number;
  min: number;
  max: number;
}): string {
  return `🔢 *INPUT JUMLAH PESAN*

🎯 Data/Target: \`${o.target}\`
💰 Harga/1000: *Rp ${o.sell.toLocaleString("id-ID")}*
📦 Min: *${o.min.toLocaleString("id-ID")}* — Maks: *${o.max.toLocaleString("id-ID")}*

Kirim jumlah pesan (angka saja).`;
}

/** Prompt input jumlah versi rich. */
export function suntikQtyPromptRichHtml(o: {
  target: string;
  sell: number;
  min: number;
  max: number;
}): string {
  return `<h3>🔢 Input Jumlah</h3>
${rTable(
    [
      ["🎯 Target", `<code>${escRich(o.target)}</code>`],
      ["💰 Harga/1.000", `<b>Rp ${o.sell.toLocaleString("id-ID")}</b>`],
      ["📦 Min – Max", `${o.min.toLocaleString("id-ID")} – ${o.max.toLocaleString("id-ID")}`],
    ],
    undefined,
    "striped compact"
  )}
<blockquote>Kirim jumlah pesan — <b>angka saja</b>.</blockquote>
<footer>Contoh: 1000</footer>`;
}

export function suntikSummaryText(o: {
  name: string;
  sell: number; // harga/1000 (readonly)
  target: string;
  qty: number;
  price: number; // total = harga/1000 × qty
}): string {
  const nm = shortName(o.name);
  return `✅ *RINGKASAN ORDER*

 Layanan     : ${nm}
 💰 Harga/1000 : Rp ${o.sell.toLocaleString("id-ID")}
 🎯 Data/Target : \`${o.target}\`
 🔢 Jumlah      : ${o.qty.toLocaleString("id-ID")}
 💰 *Total Harga : Rp ${o.price.toLocaleString("id-ID")}*

Saldo Anda akan dipotong saat order dikirim ke provider.`;
}

/** Ringkasan order versi rich — total menonjol di blockquote. */
export function suntikSummaryRichHtml(o: {
  name: string;
  sell: number; // harga/1000 (readonly)
  target: string;
  qty: number;
  price: number; // total = harga/1000 × qty
}): string {
  const nm = shortName(o.name);
  return `<h3>✅ Ringkasan Order</h3>
${rTable(
    [
      ["🛒 Layanan", `<b>${escRich(nm)}</b>`],
      ["💰 Harga/1.000", `Rp ${o.sell.toLocaleString("id-ID")}`],
      ["🎯 Target", `<code>${escRich(o.target)}</code>`],
      ["🔢 Jumlah", `<b>${o.qty.toLocaleString("id-ID")}</b>`],
    ],
    undefined,
    "striped compact"
  )}
<blockquote>💰 <b>Total : Rp ${o.price.toLocaleString("id-ID")}</b></blockquote>
<footer>Saldo Anda akan dipotong saat order dikirim ke provider.</footer>`;
}

export function suntikSummaryKb(): InlineKeyboard {
  return new InlineKeyboard()
    .text("✅ Bayar", "suntik:pay")
    .text("❌ Batal", "suntik:cancel")
    .row()
    .text("↩️ Kembali", "suntik_followers");
}

export const suntikCancelText = "❌ Order dibatalkan. Tidak ada saldo yang dipotong.";

export function suntikOrderCardText(o: {
  dbId: number;
  bzOrderId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  balanceAfter: number;
}): string {
  return `✅ *ORDER SUNTIK DIBUAT*

🧾 Order ID : provider \`${o.bzOrderId}\`
 Layanan   : ${shortName(o.name)}
 🎯 Target  : \`${o.target}\`
 🔢 Jumlah  : ${o.qty.toLocaleString("id-ID")}
 💰 Dibayar : Rp ${o.price.toLocaleString("id-ID")}
 🏦 Saldo   : Rp ${o.balanceAfter.toLocaleString("id-ID")}

⏳ *Order Sukses (Process)* — status akan dipantau otomatis. Silakan cek status order di menu *History Order*.`;
}

export function suntikPayErrorText(msg: string): string {
  return `⚠️ *ORDER GAGAL*

${msg}
Saldo Anda tidak jadi dipotong / sudah dikembalikan.`;
}

const SMM_STATUS_UI: Record<string, { icon: string; label: string }> = {
  COMPLETED: { icon: "✅", label: "SELESAI" },
  PARTIAL: { icon: "⚠️", label: "SEBAGIAN (PARTIAL)" },
  CANCELED: { icon: "❌", label: "DIBATALKAN" },
  FAILED: { icon: "⚠️", label: "GAGAL" },
  WAITING_FUNDS: { icon: "⏳", label: "ANTRIAN" }, // internal — tampil normal
};

/** Kartu order diedit menjadi status akhir oleh poller. */
export function suntikOrderStatusText(o: {
  dbId: number;
  bzOrderId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  status: string; // COMPLETED | PARTIAL | CANCELED | FAILED
  delivered?: number | null;
  refund?: number;
  balanceAfter?: number | null;
}): string {
  const ui = SMM_STATUS_UI[o.status] ?? { icon: "❔", label: o.status };
  const lines = [
    `${ui.icon} *ORDER SUNTIK: ${ui.label}*`,
    "",
    `🧾 Order ID : provider \`${o.bzOrderId}\``,
    ` Layanan   : ${shortName(o.name)}`,
    ` 🎯 Target  : \`${o.target}\``,
    ` 🔢 Jumlah  : ${o.qty.toLocaleString("id-ID")}`,
    ` 💰 Dibayar : Rp ${o.price.toLocaleString("id-ID")}`,
  ];
  if (o.delivered != null)
    lines.push(` 📦 Masuk   : ${o.delivered.toLocaleString("id-ID")} / ${o.qty.toLocaleString("id-ID")}`);
  if (o.refund && o.refund > 0) lines.push(` ↩️ Refund  : Rp ${o.refund.toLocaleString("id-ID")}`);
  if (o.balanceAfter != null) lines.push(` 🏦 Saldo   : Rp ${o.balanceAfter.toLocaleString("id-ID")}`);
  lines.push("", "Terima kasih sudah memesan!");
  return lines.join("\n");
}

// ── WITHDRAW RESELLER ──────────────────────────────────────────────────────

export function wdRequestText(
  saldoMargin: number,
  paymentMethod: string | null,
  paymentInfo: string | null,
  min = 0
): string {
  const rekening = paymentMethod && paymentInfo
    ? `${paymentMethod} — ${paymentInfo}`
    : "_Belum diatur_";
  return `⬇️ *WITHDRAW SALDO MARGIN*

🏦 Saldo Margin : Rp ${saldoMargin.toLocaleString("id-ID")}
💳 Rekening     : ${rekening}

Kirim nominal withdraw yang diinginkan (contoh: \`50000\`).
Minimal Rp ${min.toLocaleString("id-ID")}.`;
}

export const wdRequestKb = new InlineKeyboard()
  .text("✏️ Ubah Rekening", "wd_set_payment")
  .row()
  .text("⬅ Kembali", "reseller");

export const wdSetPaymentMethodText =
  "💳 *ATUR REKENING WITHDRAW*\n\nKirim nama metode pembayaran, contoh:\n`BCA`, `GoPay`, `Dana`, `OVO`, `BRI`";

export function wdSetPaymentInfoText(method: string): string {
  return `💳 *ATUR REKENING WITHDRAW*\n\nMetode: *${method}*\n\nKirim nomor rekening / nomor HP tujuan:`;
}

export function wdConfirmText(amount: number, method: string, info: string): string {
  return `⬇️ *KONFIRMASI WITHDRAW*

💰 Nominal  : Rp ${amount.toLocaleString("id-ID")}
💳 Tujuan   : ${method} — ${info}

Lanjutkan?`;
}

export function wdConfirmKb(amount: number): InlineKeyboard {
  return new InlineKeyboard()
    .text("✅ Ya, Withdraw", `wd_confirm:${amount}`)
    .row()
    .text("⬅ Batal", "rm_withdraw");
}

export function wdSuccessText(amount: number, saldoAfter: number): string {
  return `✅ *WITHDRAW BERHASIL DIAJUKAN*

💰 Nominal  : Rp ${amount.toLocaleString("id-ID")}
🏦 Sisa Margin : Rp ${saldoAfter.toLocaleString("id-ID")}

Request Anda sudah masuk dengan status *PENDING*.
Admin akan memproses dan mentransfer ke rekening Anda.`;
}

export const WD_HISTORY_PAGE_SIZE = 5;

const WD_STATUS_LABEL: Record<string, { icon: string; label: string }> = {
  PENDING:  { icon: "⏳", label: "Menunggu" },
  APPROVED: { icon: "✅", label: "Disetujui" },
  REJECTED: { icon: "❌", label: "Ditolak" },
};

export function wdHistoryText(
  items: { id: number; amount: number; status: string; note: string | null; created_at: string }[],
  page: number,
  totalPages: number
): string {
  if (!items.length) return `📋 *RIWAYAT WITHDRAW*\n\nBelum ada riwayat withdraw.`;
  const lines = items.map((w, i) => {
    const s = WD_STATUS_LABEL[w.status] ?? { icon: "❔", label: w.status };
    const note = w.note ? `\n   📝 ${w.note}` : "";
    return `${i + 1 + (page - 1) * WD_HISTORY_PAGE_SIZE}. Rp ${w.amount.toLocaleString("id-ID")} — ${s.icon} ${s.label}${note}\n   🕐 ${fmtWibFull(w.created_at)}`;
  });
  return `📋 *RIWAYAT WITHDRAW* (Hal. ${page}/${totalPages})\n\n${lines.join("\n\n")}`;
}

export function wdHistoryKb(page: number, totalPages: number): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (totalPages > 1) {
    if (page > 1) kb.text("◀️", `wd_hist:${page - 1}`);
    kb.text(`${page}/${totalPages}`, "noop");
    if (page < totalPages) kb.text("▶️", `wd_hist:${page + 1}`);
    kb.row();
  }
  kb.text("⬅ Kembali", "reseller");
  return kb;
}

export function menuText(
  name: string,
  id: number,
  username: string,
  balance: number,
  totalUser: number
): string {
  const d = new Date();
  const tanggal = d.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const jam = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour12: false });
  const now = `${tanggal} pukul ${jam} WIB`;
  return ` **
 HI *${name}*,
${now}

 *User Info :*
 *ID:* \`${id}\`
 *Username:* @${username}

 *Balance Info :*
 *Balance :* Rp ${balance.toLocaleString("id-ID")}

 *Bot Stats :*
 *Total User :* ${totalUser.toLocaleString("id-ID")}

 *Shortcuts :*
 /start - Mulai Bot`;
}

// Escape teks untuk Rich HTML (hanya & < > yang wajib)
function escRich(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Versi Rich Message (Bot API 10.1+) dari menu — tabel asli <table>.
// Dikirim via sendRichMessage; kalau gagal, pemanggil fallback ke menuText biasa.
export function menuRichHtml(
  name: string,
  id: number,
  username: string,
  balance: number,
  totalUser: number
): string {
  const d = new Date();
  const tanggal = d.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const jam = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Jakarta", hour12: false });
  const now = `${tanggal} pukul ${jam} WIB`;

  return `<p> <b>🐕 HACHI BOT</b></p>
<p><b>Selamat datang ${escRich(name)}, di HACHI BOT🪄</b></p>
<p>&nbsp; </p>
<p><b>Kami Menyediakan Produk Layanan Login OTP, Akun Telegram, dan SMM yang berkualitas secara Real-Time 24/7 🤖</b></p>
<p>&nbsp;</p>


<b>🦸🏻‍♂️ Ringkasan Akun</b>
<p>⌚️${now} </p>
<table bordered striped compact>
<tr><th>User ID</th><td>${id}</td></tr>
<tr><th>Username</th><td>${username === "-" ? "-" : "@" + escRich(username)}</td></tr>
<tr><th> Saldo</th><td>Rp ${balance.toLocaleString("id-ID")}</td></tr>
<tr><th>Total User</th><td>${totalUser.toLocaleString("id-ID")}</td></tr>
</table>


<blockquote>Tekan menu di bawah untuk memulai.</blockquote>

<p><b> Mulai Bot : /start</b></p>`;
}

// ── RICH MESSAGE (HTML) — kartu order & history ala struk digital ───────────

/** Tabel label|nilai. Dipakai semua kartu rich. */
function rTable(rows: [string, string][], caption?: string, attrs = "bordered striped compact"): string {
  const cap = caption ? `<caption>${caption}</caption>` : "";
  const body = rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("\n");
  return `<table ${attrs}>\n${cap}\n${body}\n</table>`;
}

/** Progress bar teks: ▓▓▓▓▓░░░░ 600/1.000 */
function rProgress(done: number, total: number, width = 10): string {
  const t = Math.max(1, total);
  const filled = Math.max(0, Math.min(width, Math.round((done / t) * width)));
  return `${"▓".repeat(filled)}${"░".repeat(width - filled)} ${done.toLocaleString("id-ID")}/${total.toLocaleString("id-ID")}`;
}

/** Ringkasan history: gabung hitungan status OTP + suntik → 4 bucket. */
export function historySummary(
  otp: Record<string, number>,
  smm: Record<string, number>
): { selesai: number; berjalan: number; sebagian: number; gagal: number } {
  const n = (r: Record<string, number>, ...keys: string[]) =>
    keys.reduce((a, k) => a + (Number(r[k]) || 0), 0);
  return {
    selesai: n(otp, "COMPLETED") + n(smm, "COMPLETED"),
    berjalan:
      n(otp, "PENDING", "ACTIVE", "OTP_RECEIVED") + n(smm, "CREATED", "WAITING_FUNDS", "SENT"),
    sebagian: n(smm, "PARTIAL"),
    gagal:
      n(otp, "CANCELED", "EXPIRED", "FAILED") + n(smm, "CANCELED", "FAILED", "REFUNDED"),
  };
}

/** Halaman Histori Order versi rich (ringkasan + kartu per order). */
export function orderHistoryRichHtml(o: {
  page: number;
  totalPages: number;
  total: number;
  summary: { selesai: number; berjalan: number; sebagian: number; gagal: number };
  cards: string[];
}): string {
  const s = o.summary;
  return `<p><b>📋 HISTORY ORDER</b></p>
<blockquote>Halaman ${o.page}/${o.totalPages} · total ${o.total.toLocaleString("id-ID")} order</blockquote>
<p><b>📊 Ringkasan</b></p>
${rTable(
    [
      ["✅ Selesai", s.selesai.toLocaleString("id-ID")],
      ["🔄 Berjalan", s.berjalan.toLocaleString("id-ID")],
      ["⚠️ Sebagian", s.sebagian.toLocaleString("id-ID")],
      ["❌ Gagal / Batal", s.gagal.toLocaleString("id-ID")],
    ],
    undefined,
    "striped compact"
  )}
${o.cards.join("\n")}
<blockquote>Status mengikuti update terakhir (polling ≤ 45 detik).</blockquote>`;
}

/** 1 kartu order OTP di history (tanpa nomor #urut). */
export function historyOrderRichHtml(o: {
  serviceName: string;
  phone: string | null;
  priceSell: number;
  status: string;
  otpCode: string | null;
  createdAt: string;
}): string {
  const s = HISTORY_STATUS[o.status] ?? { icon: "❔", label: o.status };
  return rTable(
    [
      ["📭 Layanan", escRich(o.serviceName.replace(/\s+/g, " ").slice(0, 60))],
      ["📱 Nomor", `<code>${escRich(o.phone ?? "-")}</code>`],
      ["💬 Kode OTP", o.otpCode ? `<code>${escRich(o.otpCode)}</code>` : "-"],
      ["💲 Harga", `Rp ${o.priceSell.toLocaleString("id-ID")}`],
      ["🔄 Status", `<b>${s.icon} ${escRich(s.label)}</b>`],
      ["🕐 Waktu", fmtWibFull(o.createdAt)],
    ],
    "📭 ORDER OTP"
  );
}

/** 1 kartu order suntik di history (tanpa nomor #urut). */
export function historySmmOrderRichHtml(o: {
  serviceName: string;
  target: string;
  quantity: number;
  priceSell: number;
  status: string;
  bz_status: string | null;
  refunded: number;
  delivered?: number | null;
  refundAmount?: number | null;
  createdAt: string;
}): string {
  const rows: [string, string][] = [
    ["📸 Layanan", escRich(o.serviceName.replace(/\s+/g, " ").slice(0, 60))],
    ["🎯 Target", `<code>${escRich(o.target)}</code>`],
    ["🔢 Jumlah", o.quantity.toLocaleString("id-ID")],
    ["💰 Harga", `Rp ${o.priceSell.toLocaleString("id-ID")}`],
    ["🔄 Status", `<b>${escRich(smmLiveLabel(o))}</b>`],
  ];
  if (o.delivered != null)
    rows.push(["📊 Masuk", `<code>${rProgress(o.delivered, o.quantity)}</code>`]);
  if (o.refunded)
    rows.push([
      "↩️ Refund",
      o.refundAmount
        ? `Rp ${o.refundAmount.toLocaleString("id-ID")}`
        : "✓ dikembalikan",
    ]);
  rows.push(["🕐 Waktu", fmtWibFull(o.createdAt)]);
  return rTable(rows, "📸 ORDER SUNTIK");
}

/** Kartu order OTP aktif (dikirim + diedit poller). */
export function orderCardRichHtml(o: {
  serviceName: string;
  countryEmoji: string;
  countryName: string;
  phone: string | null;
  priceSell: number;
  balanceAfter?: number | null;
  expiresAt: string | null;
  status: "ACTIVE" | "OTP_RECEIVED" | "COMPLETED" | "CANCELED" | "EXPIRED" | "FAILED";
  otpCode?: string | null;
}): string {
  const otp =
    o.status === "OTP_RECEIVED" || o.status === "COMPLETED"
      ? o.otpCode
        ? `<b><code>${escRich(o.otpCode)}</code></b>`
        : "-"
      : o.status === "CANCELED"
        ? "❌ Dibatalkan"
        : o.status === "EXPIRED" || o.status === "FAILED"
          ? "⌛ Kedaluwarsa (saldo dikembalikan)"
          : "⏳ Waiting For OTP••";
  const st =
    o.status === "ACTIVE"
      ? "⏳ Menunggu OTP"
      : HISTORY_STATUS[o.status]?.label ?? o.status;
  const rows: [string, string][] = [
    ["📶 Layanan", `<b>${escRich(o.serviceName.toUpperCase())}</b>`],
    ["🌐 Negara", `${o.countryEmoji} <b>${escRich(o.countryName)}</b>`],
    ["📱 Nomor", `<code>${escRich(o.phone ?? "-")}</code>`],
    ["💲 Harga", `Rp ${o.priceSell.toLocaleString("id-ID")}`],
    ["💬 Kode OTP", otp],
    ["🔄 Status", `<b>${escRich(st)}</b>`],
    ["⏰ Expired", fmtWib(o.expiresAt)],
  ];
  if (o.balanceAfter != null)
    rows.push(["👤 Saldo", `Rp ${o.balanceAfter.toLocaleString("id-ID")}`]);
  return rTable(rows, "✅ ORDER OTP");
}

/** Kartu order suntik baru dibuat (setelah Bayar sukses). */
export function suntikOrderCardRichHtml(o: {
  bzOrderId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  balanceAfter: number;
}): string {
  return `${rTable(
    [
      ["📸 Layanan", escRich(shortName(o.name))],
      ["🎯 Target", `<code>${escRich(o.target)}</code>`],
      ["🔢 Jumlah", o.qty.toLocaleString("id-ID")],
      ["💰 Dibayar", `Rp ${o.price.toLocaleString("id-ID")}`],
      ["🏦 Saldo", `Rp ${o.balanceAfter.toLocaleString("id-ID")}`],
      ["⏳ Status", "<b>🔄 Diproses</b>"],
      ["🧾 Kode provider", `<code>${o.bzOrderId}</code>`],
    ],
    "✅ ORDER SUNTIK DIBUAT"
  )}
<blockquote>Order sukses dikirim ke provider. Status dipantau otomatis — lihat di menu History Order.</blockquote>`;
}

/** Kartu order antri (saldo provider kurang) — tampil normal "Antrian" ke user. */
export function suntikOrderQueuedRichHtml(o: {
  dbId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  balanceAfter: number;
}): string {
  return `${rTable(
    [
      ["📸 Layanan", escRich(shortName(o.name))],
      ["🎯 Target", `<code>${escRich(o.target)}</code>`],
      ["🔢 Jumlah", o.qty.toLocaleString("id-ID")],
      ["💰 Dibayar", `Rp ${o.price.toLocaleString("id-ID")}`],
      ["🏦 Saldo", `Rp ${o.balanceAfter.toLocaleString("id-ID")}`],
      ["⏳ Status", "<b>⏳ Antrian</b>"],
    ],
    "✅ ORDER SUNTIK DITERIMA"
  )}
<blockquote>Order sudah diterima dan sedang menantikan proses. Status dipantau otomatis — lihat di menu History Order.</blockquote>`;
}

/** Versi Markdown fallback kartu antri. */
export function suntikOrderQueuedText(o: {
  dbId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  balanceAfter: number;
}): string {
  return `✅ *ORDER SUNTIK DITERIMA*

📸 Layanan : ${o.name.replace(/\s+/g, " ").slice(0, 60)}
🎯 Target : \`${o.target}\`
🔢 Jumlah : ${o.qty.toLocaleString("id-ID")}
💰 Dibayar : Rp ${o.price.toLocaleString("id-ID")}
🏦 Saldo : Rp ${o.balanceAfter.toLocaleString("id-ID")}
⏳ Status : *Antrian*

_Order sudah diterima dan sedang menantikan proses. Status dipantau otomatis — lihat di menu History Order._`;
}

/** Kartu order suntik diedit jadi status akhir oleh poller. */
export function suntikOrderStatusRichHtml(o: {
  bzOrderId: number;
  name: string;
  target: string;
  qty: number;
  price: number;
  status: string; // COMPLETED | PARTIAL | CANCELED | FAILED
  delivered?: number | null;
  refund?: number;
  balanceAfter?: number | null;
}): string {
  const ui = SMM_STATUS_UI[o.status] ?? { icon: "❔", label: o.status };
  const rows: [string, string][] = [
    ["📸 Layanan", escRich(shortName(o.name))],
    ["🎯 Target", `<code>${escRich(o.target)}</code>`],
    ["🔢 Jumlah", o.qty.toLocaleString("id-ID")],
    ["💰 Dibayar", `Rp ${o.price.toLocaleString("id-ID")}`],
    ["🔄 Status", `<b>${ui.icon} ${escRich(ui.label)}</b>`],
  ];
  if (o.delivered != null)
    rows.push(["📊 Masuk", `<code>${rProgress(o.delivered, o.qty)}</code>`]);
  if (o.refund && o.refund > 0)
    rows.push(["↩️ Refund", `Rp ${o.refund.toLocaleString("id-ID")}`]);
  if (o.balanceAfter != null)
    rows.push(["🏦 Saldo", `Rp ${o.balanceAfter.toLocaleString("id-ID")}`]);
  rows.push(["🧾 Kode provider", `<code>${o.bzOrderId}</code>`]);
  return `${rTable(rows, `${ui.icon} ORDER SUNTIK: ${ui.label}`)}
<blockquote>Terima kasih sudah memesan!</blockquote>`;
}

/** Demo rich message — fitur selain tabel (h2, details, tg-time, tg-button, figure).
 *  Dipakai command sementara /richtest untuk pratinjau di Telegram. */
export function richDemoHtml(): string {
  const exp = Math.floor(Date.now() / 1000) + 300; // +5 menit
  return `<h2>🧪 RICH MESSAGE DEMO</h2>
<p>Ini contoh elemen rich selain <b>tabel</b>.</p>
<hr/>

<h3>1. Judul & garis pemisah</h3>
<p><b>Teks tebal</b>, <i>miring</i>, <u>garis bawah</u>, <s>coret</s>, <code>inline-code</code></p>
<hr/>

<h3>2. Daftar & checklist</h3>
<ul>
<li>Item pertama</li>
<li>Item kedua</li>
</ul>
<ol>
<li>Pertama</li>
<li>Kedua</li>
</ol>
<p>☑️ Sudah dibayar<br/>⬜ Belum dibayar</p>
<hr/>

<h3>3. Waktu otomatis (tg-time)</h3>
<p>OTP berlaku sampai <tg-time unix="${exp}" format="d MMM y, H:mm o"></tg-time></p>
<p>Format singkat: <tg-time unix="${exp}" format="H:mm"></tg-time> WIB</p>
<hr/>

<h3>4. Tombol di dalam teks</h3>
<p>
<tg-button-row align="center">
<tg-button type="callback_data" style="success" data="richtest:ok">✅ Ya, Lanjut</tg-button>
<tg-button type="callback_data" style="danger" data="richtest:no">❌ Batal</tg-button>
<tg-button type="callback_data" style="primary" data="richtest:info">ℹ️ Detail</tg-button>
</tg-button-row>
</p>
<hr/>

<h3>5. Accordion (terlipat)</h3>
<details>
<summary>ℹ️ Klik untuk buka rincian</summary>
<table striped compact>
<tr><th>Provider</th><td>buzzerpanel.id</td></tr>
<tr><th>Garansi</th><td>15 hari refill</td></tr>
<tr><th>Estimasi</th><td>0–2 jam</td></tr>
</table>
</details>
<hr/>

<h3>6. Kutipan & catatan kaki</h3>
<blockquote>Ini blockquote — bagus untuk catatan atau tips.</blockquote>
<footer>Semua informasi bersifat realtime dan dapat berubah.</footer>`;
}

/** Syarat & Ketentuan versi rich — accordion per bab (daftar, tanpa tabel). */
export function tosRichHtml(depositExpireMin: number, csContact?: string | null): string {
  const cs = csContact ? csContact : "@belzzzea";
  const sec = (
    no: string,
    emoji: string,
    title: string,
    body: string[],
    open = false
  ) =>
    `<details${open ? " open" : ""}>
<summary><b>${emoji} ${no}. ${title}</b></summary>
<ul>
${body.map((b) => `<li>${b}</li>`).join("\n")}
</ul>
</details>`;

  return `<h2>📜 Syarat &amp; Ketentuan</h2>
<p><i>Berlaku sejak 22 Oktober 2026</i></p>
<blockquote>Dengan menggunakan bot ini, Anda dianggap telah membaca dan menyetujui ketentuan di bawah ini. Ketuk judul bab untuk membuka rinciannya.</blockquote>
<hr/>

${sec(
    "1",
    "👤",
    "Akun &amp; Saldo",
    [
      "Akun, saldo, dan riwayat terikat pada akun Telegram Anda dan tidak dapat dipindahkan ke akun lain.",
      "Kerahasiaan akun Telegram serta perangkat Anda menjadi tanggung jawab masing-masing pengguna.",
    ],
    true
  )}

${sec(
    "2",
    "💳",
    "Deposit",
    [
      `Nominal minimal Rp ${DEPOSIT_MIN.toLocaleString("id-ID")} dan maksimal Rp ${DEPOSIT_MAX.toLocaleString("id-ID")} per transaksi.`,
      `Saldo dikreditkan hanya setelah pembayaran terkonfirmasi; deposit yang tidak dibayar dalam ${depositExpireMin} menit otomatis kedaluwarsa.`,
      "Kode unik pada nominal deposit merupakan bagian dari biaya layanan dan tidak ditambahkan ke saldo.",
    ]
  )}

${sec(
    "3",
    "🔢",
    "Order Nomor OTP",
    [
      "Nomor disediakan oleh provider pihak ketiga; ketersediaan dan waktu tiba OTP berada di luar kendali kami.",
      "Order yang gagal, dibatalkan, atau kedaluwarsa dikembalikan otomatis ke saldo, penuh atau sebagian sesuai keputusan provider.",
    ]
  )}

${sec(
    "4",
    "📸",
    "Layanan Suntik (SMM)",
    [
      "Harga mengikuti katalog provider dan dapat berubah sewaktu-waktu.",
      "Order yang dibatalkan provider dikembalikan penuh ke saldo; order terkirim sebagian dikembalikan secara proporsional.",
      "Layanan bergaransi refill hanya berlaku selama masa garansi yang tertera di detail layanan.",
    ]
  )}

${sec(
    "5",
    "⚠️",
    "Penggunaan Layanan",
    [
      "Layanan hanya untuk keperluan verifikasi yang sah atas akun milik Anda sendiri.",
      "Penyalahgunaan untuk aktivitas melanggar hukum dapat mengakibatkan penghentian layanan tanpa pemberitahuan.",
    ]
  )}

${sec(
    "6",
    "🔄",
    "Pembaruan",
    ["Ketentuan dapat diperbarui sewaktu-waktu. Penggunaan lanjut setelah pembaruan dianggap sebagai persetujuan baru."],
    true
  )}

<hr/>
<blockquote>💬 <b>Ada pertanyaan?</b><br/>Contact CS : <code>${escRich(cs)}</code></blockquote>
<footer>Syarat &amp; Ketentuan · HACHI BOT</footer>`;
}

export const helpText = `*CARA PENGGUNAAN BOT*

*Deposit Saldo*
Tekan menu *Deposit*, pilih nominal atau ketik nominal kustom, lalu bayar melalui QRIS yang diberikan.

*Pilih Server & Layanan*
Tekan menu *Order OTP*, pilih server:
• *Server 1* — Stok besar, harga variatif
• *Server 2* — Full text (isi SMS utuh)
Lalu pilih layanan yang diinginkan.

*Beli Nomor*
Pilih harga yang tersedia, lalu tekan *Beli* atau *Beli Banyak* untuk membeli lebih dari 1 nomor sekaligus.

*Tunggu Kode OTP*
Masukkan nomor yang diberikan ke aplikasi tujuan. Kode OTP akan muncul otomatis di tiket order Anda.

*Selesai atau Batal*
• Tekan ✅ *Selesai* jika OTP sudah masuk
• Tekan 🔄 *Resend* untuk minta SMS baru
• Tekan ❌ *Cancel* untuk membatalkan (saldo dikembalikan otomatis)

────────────────
💡 *Tips:*
Gunakan nomor segera setelah order agar kemungkinan OTP masuk lebih tinggi.`;

export function helpTextFor(csContact?: string | null): string {
  const cs = csContact ? csContact : "@belzzzea";
  return `${helpText}

────────────────
💬 *Butuh bantuan?*
Contact CS : ${cs}`;
}

/** Cara Penggunaan versi rich — tiap langkah bisa dilipat (accordion). */
export function helpRichHtml(csContact?: string | null): string {
  const cs = csContact ? csContact : "@belzzzea";
  const sec = (title: string, body: string[], open = false) =>
    `<details${open ? " open" : ""}>
<summary>${title}</summary>
<ul>
${body.map((b) => `<li>${b}</li>`).join("\n")}
</ul>
</details>`;
  return `<h2>📖 CARA PENGGUNAAN</h2>
<blockquote>Tekan tiap langkah untuk membuka rinciannya.</blockquote>
<hr/>

${sec(
    "💳 1. Deposit Saldo",
    [
      "Tekan menu <b>Deposit</b>, pilih nominal instan atau ketik nominal kustom.",
      "Bayar melalui QRIS yang diberikan (GoPay).",
      "Saldo masuk otomatis setelah pembayaran terkonfirmasi.",
    ],
    true
  )}

${sec(
    "🔢 2. Pilih Server &amp; Layanan",
    [
      "Tekan menu <b>Order OTP</b>, lalu pilih server.",
      "<b>Server 1</b> — stok besar, harga variatif.",
      "<b>Server 2</b> — full text, isi SMS utuh.",
      "Pilih layanan, negara, dan produk harga yang diinginkan.",
    ]
  )}

${sec(
    "🛒 3. Beli Nomor",
    [
      "Tekan <b>Beli</b> untuk 1 nomor, atau <b>Beli Banyak</b> untuk lebih dari 1 nomor sekaligus.",
      "Saldo dipotong otomatis saat order dibuat.",
    ]
  )}

${sec(
    "⏳ 4. Tunggu Kode OTP",
    [
      "Masukkan nomor yang diberikan ke aplikasi tujuan.",
      "Kode OTP muncul otomatis di kartu order Anda (tanpa perlu buka ulang).",
      "Kartu akan terus diperbarui sampai status selesai.",
    ]
  )}

${sec(
    "✅ 5. Selesai atau Batal",
    [
      "Tekan <b>Selesai</b> jika OTP sudah masuk.",
      "Tekan <b>Resend</b> untuk minta SMS baru.",
      "Tekan <b>Cancel</b> untuk membatalkan — saldo dikembalikan otomatis.",
    ]
  )}

${sec(
    "📸 6. Layanan Suntik (SMM)",
    [
      "Tekan menu <b>Suntik</b>, pilih platform → kategori → layanan.",
      "Isi target (username/link) dan jumlah, lalu tekan <b>Beli</b>.",
      "Order diteruskan ke provider; pantau statusnya di <b>Histori Order</b> (update tiap ±45 detik).",
      "Jika order dibatalkan atau terkirim sebagian, saldo otomatis dikembalikan.",
    ]
  )}

${sec(
    "📋 7. Cek Riwayat",
    [
      "<b>Histori Order</b> — semua order OTP dan suntik dalam satu daftar.",
      "<b>Histori Deposit</b> — riwayat deposit beserta statusnya.",
    ]
  )}

<blockquote>💬 <b>Butuh bantuan?</b><br/>Contact CS : ${escRich(cs)}</blockquote>
<footer>Tekan tombol di bawah untuk kembali ke menu.</footer>`;
}
