import "dotenv/config";
import { Api, Bot, Context, InlineKeyboard } from "grammy";
import {
  menu,
  buildMenuKb,
  backMenu,
  resellerText,
  resellerKb,
  resellerTokenText,
  resellerTokenKb,
  resellerCreatedText,
  resellerPanelText,
  resellerPanelKb,
  resellerMarginMenuText,
  resellerMarginMenuKb,
  resellerMarginPctPromptText,
  resellerMarginAmountPromptText,
  resellerBackKb,
  menuText,
  menuRichHtml,
  helpTextFor,
  orderServerKb,
  orderServerText,
  serviceListText,
  serviceListKb,
  searchPromptText,
  searchCancelKb,
  searchResultText,
  searchResultKb,
  countryListText,
  countryListKb,
  countrySearchPromptText,
  countrySearchCancelKb,
  countrySearchResultKb,
  operatorListText,
  operatorListKb,
  priceListText,
  priceListKb,
  buyConfirmText,
  buyConfirmKb,
  buyManyText,
  buyManyKb,
  PriceItem,
  PAGE_SIZE,
  ServiceItem,
  CountryItem,
  OperatorItem,
  historyOrderText,
  historyOrderKb,
  historySmmOrderText,
  historyOrderRichHtml,
  historySmmOrderRichHtml,
  orderHistoryRichHtml,
  historySummary,
  orderCardRichHtml,
  suntikOrderCardRichHtml,
  suntikOrderQueuedRichHtml,
  suntikOrderQueuedText,
  suntikOrderStatusRichHtml,
  richDemoHtml,
  tosRichHtml,
  helpRichHtml,
  historyDepositText,
  historyDepositKb,
  historyDepositRichHtml,
  depositHistoryRichHtml,
  depositSummary,
  HISTORY_PAGE_SIZE,
  insufficientBalanceText,
  systemEmptyText,
  orderFailedText,
  orderCardText,
  orderCardKb,
  backToMenuKb,
  suntikText,
  suntikHomeRichHtml,
  suntikPlatformKb,
  suntikCategoryText,
  suntikCategoryKb,
  suntikServiceText,
  suntikServiceKb,
  suntikDetailText,
  suntikDetailRichHtml,
  suntikCategoryRichHtml,
  suntikServiceRichHtml,
  suntikDetailKb,
  suntikTargetPromptText,
  suntikTargetPromptRichHtml,
  suntikQtyPromptText,
  suntikQtyPromptRichHtml,
  suntikSummaryText,
  suntikSummaryRichHtml,
  suntikSummaryKb,
  suntikCancelText,
  suntikPromptKb,
  suntikOrderCardText,
  suntikPayErrorText,
  suntikOrderStatusText,
  wdRequestText,
  wdRequestKb,
  wdSetPaymentMethodText,
  wdSetPaymentInfoText,
  wdConfirmText,
  wdConfirmKb,
  wdSuccessText,
  wdHistoryText,
  wdHistoryKb,
  WD_HISTORY_PAGE_SIZE,
  depositNominalText,
  depositNominalKb,
  depositCustomText,
  depositMethodText,
  depositMethodKb,
  depositCreatedText,
  depositWaitKb,
  depositPaidText,
  depositStatusText,
  DEPOSIT_MIN,
  DEPOSIT_MAX,
} from "./ui.js";
import { orderServiceList } from "./config/top-services.js";
// Registry provider — semua panggilan katalog kini membawa `server`
// (server1=smscodegg, server2=tiger-sms). Lihat src/providers/index.ts.
import {
  getServices,
  getCountries,
  getProducts,
  filterProducts,
  getOperators,
  getProviderBalance,
  createOrder,
} from "./providers/index.js";
import type { SmsService, SmsCountry, SmsProduct } from "./providers/smscode/catalog.js";
import { calcPrice, loadTiers } from "./pricing.js";
import { getOrCreateUser, changeBalance, getBalance } from "./db/users.js";
import { q1 } from "./db/index.js";
import {
  getResellerByTelegram,
  getResellerByUserId,
  upsertResellerToken,
  updateResellerCs,
  updateResellerMargin,
  setResellerStatus,
  updateResellerPayment,
  deductResellerMargin,
} from "./db/resellers.js";
import { getSetting, setSetting } from "./db/settings.js";
import { listEnabledProviders, type DbProvider } from "./db/providers.js";
import { ttlCache } from "./cache.js";
import { newBatchId, insertOrder, countUserOrders, getUserOrdersPaged, countUserOrdersByStatus } from "./db/orders.js";
import { insertWithdrawal, getWithdrawalsPaged, countWithdrawals, hasPendingWithdrawal } from "./db/withdrawals.js";
import {
  insertDeposit,
  setDepositMessage,
  markDeposit,
  DbDeposit,
  countUserDeposits,
  getUserDepositsPaged,
  countUserDepositsByStatus,
  sumUserDepositsByStatus,
} from "./db/deposits.js";
import { getPgAdapter, getPgAdapterFor, DEPOSIT_EXPIRE_MIN } from "./pg/index.js";
import { setOtpNotifier, gopayHealth } from "./pg/qris/gopay.js";
import {
  listPlatforms,
  listCategories,
  listServices,
  getService,
  sellPrice,
  PLATFORMS,
} from "./providers/buzzerpanel/catalog.js";
import {
  insertSmmOrder,
  markSmmSent,
  markSmmRefunded,
  markSmmWaitingFunds,
  claimWaitingFunds,
  getWaitingFundsOrders,
  updateSmmStatus,
  finalizeSmmStatus,
  getPollableSmmOrders,
  getSmmOrder,
  countUserSmmOrders,
  getUserSmmOrdersPaged,
  countUserSmmByStatus,
  type DbSmmOrder,
  type SmmStatus,
} from "./db/smm.js";
import {
  bzAdd,
  bzBalance,
  bzStatusMany,
  type BzOrderStatus,
  type BzError,
} from "./providers/buzzerpanel/client.js";
import { randomUUID } from "node:crypto";
import { notifySmmWaitingFunds } from "./notify.js";
import { qrPhotoSource } from "./pg/qr.js";
import { startPoller, cancelOrderHandler, finishOrderHandler } from "./poller.js";

const token = process.env.BOT_TOKEN;
if (!token) throw new Error("BOT_TOKEN belum diisi di .env");

const bot = new Bot(token);

// Notif status GoPay (expired/gagal) → DM admin. Login OTP HANYA dari panel.
setOtpNotifier(async (msg) => {
  const admin = Number(process.env.GOPAY_OTP_ADMIN ?? 0);
  if (admin) await bot.api.sendMessage(admin, msg, { parse_mode: "HTML" });
});

const RESELLER_MODE = process.env.RESELLER_MODE === "1";
const OWNER_ID: number | null = process.env.RESELLER_OWNER_ID
  ? Number(process.env.RESELLER_OWNER_ID)
  : null;
if (RESELLER_MODE && !OWNER_ID)
  console.warn("[mode] RESELLER_MODE aktif tapi RESELLER_OWNER_ID kosong");
console.log(`[mode] ${OWNER_ID ? `bot reseller (owner_id=${OWNER_ID})` : "bot utama"}`);

let resellerCsCache: { at: number; cs: string | null } | null = null;

async function activeCsContact(): Promise<string | null> {
  if (OWNER_ID == null) return null;
  if (resellerCsCache && Date.now() - resellerCsCache.at < 60_000) return resellerCsCache.cs;
  try {
    const rs = await getResellerByUserId(OWNER_ID);
    resellerCsCache = { at: Date.now(), cs: rs?.cs_contact ?? null };
  } catch {
    resellerCsCache = { at: Date.now(), cs: null };
  }
  return resellerCsCache.cs;
}

async function menuKb(): Promise<InlineKeyboard> {
  return OWNER_ID == null ? menu : buildMenuKb(await activeCsContact());
}

// Cache per-server — server1 & server2 TIDAK boleh ketuker.
const svcCache = new Map<string, { at: number; services: SmsService[] }>();
const countryCache = new Map<string, { at: number; countries: SmsCountry[] }>();
const PROD_TTL = 15 * 60_000;
const prodCache = new Map<string, { at: number; products: SmsProduct[] }>(); // key: `${server}:${platformId}`

const userView = new Map<
  number,
  {
    list: ServiceItem[];
    page: number;
    query?: string;
    chatId: number;
    msgId: number;
    server: string;
  }
>();

interface CountryViewState {
  server: string;
  service: ServiceItem;
  list: CountryItem[];
  page: number;
}
const countryView = new Map<number, CountryViewState>();

interface OperatorViewState {
  server: string;
  service: ServiceItem;
  country: CountryItem;
  list: OperatorItem[];
}
const operatorView = new Map<number, OperatorViewState>();

const awaitingSearch = new Set<number>();
// State alur beli SMM (suntik) — tahap: input target → input qty → ringkasan
interface SuntikBuyState {
  platform: string;
  catIdx: number;
  svcId: number;
  name: string;
  rate: number; // modal per 1000
  sell: number; // harga jual per 1000
  min: number;
  max: number;
  stage: "target" | "qty" | "summary";
  target?: string;
  qty?: number;
  price?: number;
}
const suntikBuy = new Map<number, SuntikBuyState>();
const awaitingCountrySearch = new Set<number>();
const awaitingResellerToken = new Set<number>();
const replacingResellerToken = new Set<number>();
const awaitingMargin = new Map<number, "PCT" | "AMOUNT">();
const awaitingCs = new Set<number>();
const awaitingWdAmount = new Set<number>();
// Minimal withdraw saldo margin — atur di .env: WITHDRAW_MIN (default 0)
const WITHDRAW_MIN = Number(process.env.WITHDRAW_MIN || 0);
const awaitingWdPaymentMethod = new Set<number>();
const awaitingWdPaymentInfo = new Map<number, string>(); // telegramId -> method

function clearResellerInput(id: number): void {
  awaitingResellerToken.delete(id);
  replacingResellerToken.delete(id);
  awaitingMargin.delete(id);
  awaitingCs.delete(id);
  awaitingWdAmount.delete(id);
  awaitingWdPaymentMethod.delete(id);
  awaitingWdPaymentInfo.delete(id);
}

async function loadServices(server: string = "server1"): Promise<SmsService[]> {
  const hit = svcCache.get(server);
  if (hit && Date.now() - hit.at < 300_000) return hit.services;
  const data = (await getServices(server)).filter((s) => s.active);
  svcCache.set(server, { at: Date.now(), services: data });
  return data;
}

async function loadCountries(server: string = "server1"): Promise<SmsCountry[]> {
  const hit = countryCache.get(server);
  if (hit && Date.now() - hit.at < 600_000) return hit.countries;
  const data = await getCountries(server);
  countryCache.set(server, { at: Date.now(), countries: data });
  return data;
}

// Provider QRIS aktif dari panel (tb_provider) — cache 60 detik.
let provCache: { at: number; list: DbProvider[] } | null = null;
async function enabledQrProviders(): Promise<DbProvider[]> {
  if (provCache && Date.now() - provCache.at < 60_000) return provCache.list;
  const list = await listEnabledProviders();
  provCache = { at: Date.now(), list };
  return list;
}

async function loadProducts(server: string, platformId: number): Promise<SmsProduct[]> {
  const key = `${server}:${platformId}`;
  const cached = prodCache.get(key);
  if (cached && Date.now() - cached.at < PROD_TTL) return cached.products;
  const data = await getProducts(server, platformId);
  prodCache.set(key, { at: Date.now(), products: data });
  return data;
}

async function refreshAllProducts(server: string, services: SmsService[]): Promise<void> {
  for (const s of services) {
    try {
      const data = await getProducts(server, s.id);
      prodCache.set(`${server}:${s.id}`, { at: Date.now(), products: data });
    } catch (e) {
      console.warn(`[refresh] produk ${s.name} gagal:`, (e as Error).message);
    }
  }
}

async function warmup() {
  try {
    const services = await loadServices("server1");
    await loadCountries("server1");
    console.log(`[warmup] ${services.length} layanan, negara siap — mulai prefetch produk...`);
    await refreshAllProducts("server1", services);
    console.log(`[warmup] semua produk siap`);
    // Proactive refresh: perbarui cache 2 menit sebelum expired, tanpa tunggu user klik
    // Hanya server1 (smscodegg). Server2 (tiger) sengaja TIDAK diprefetch —
    // 986 layanan, cukup getOffers on-demand per layanan saat user klik.
    setInterval(async () => {
      try {
        const svcs = await loadServices("server1");
        await loadCountries("server1");
        await refreshAllProducts("server1", svcs);
        console.log(`[refresh] cache produk diperbarui (${new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })})`);
      } catch (e) {
        console.warn("[refresh] gagal:", (e as Error).message);
      }
    }, PROD_TTL - 2 * 60_000);
  } catch (e) {
    console.warn("[warmup] gagal:", (e as Error).message);
  }
}

async function loadCountryStock(server: string, platformId: number): Promise<CountryItem[]> {
  const [products, countries] = await Promise.all([
    loadProducts(server, platformId),
    loadCountries(server),
  ]);
  const byCountry = new Map<number, number>();
  for (const p of products) {
    if (!p.active || p.available <= 0) continue;
    byCountry.set(p.country_id, (byCountry.get(p.country_id) ?? 0) + p.available);
  }
  const emojiById = new Map(countries.map((c) => [c.id, c.emoji]));
  return countries
    .filter((c) => c.active && byCountry.has(Number(c.id)))
    .map((c) => ({ id: Number(c.id), emoji: emojiById.get(Number(c.id)) ?? c.emoji, name: c.name }))
    .sort((a, b) => {
      if (a.name === "Indonesia") return -1;
      if (b.name === "Indonesia") return 1;
      return a.name.localeCompare(b.name);
    });
}

async function showServicePage(ctx: Context, userId: number) {
  const view = userView.get(userId);
  if (!view) return;
  const pages = Math.max(1, Math.ceil(view.list.length / PAGE_SIZE));
  await ctx
    .editMessageText(
      serviceListText(view.list.length, view.page, pages, view.query, view.server),
      {
        parse_mode: "Markdown",
        reply_markup: serviceListKb(view.list, view.page, pages),
      }
    )
    .catch(() => {});
}

// Cache total user — COUNT(*) tidak perlu di-query di setiap render menu (cukup segar tiap 60 dtk)
const totalUserCache = ttlCache<number>(60_000);

async function menuData(from: {
  id: number;
  first_name?: string | undefined;
  username?: string | undefined;
}): Promise<{ name: string; balance: number; totalUser: number }> {
  let balance = 0;
  let totalUser = 0;
  if (process.env.DATABASE_URL) {
    try {
      const u = await getOrCreateUser(from);
      balance = u.balance;
      totalUser = await totalUserCache("all", async () => {
        const c = await q1<{ n: number }>("SELECT COUNT(*) AS n FROM tb_users");
        return c?.n ?? 0;
      });
    } catch (e) {
      console.error("[db] renderMenu gagal:", (e as Error).message);
    }
  }
  return { name: from.first_name || from.username || "Pengguna", balance, totalUser };
}

async function renderMenu(from: {
  id: number;
  first_name?: string | undefined;
  username?: string | undefined;
}): Promise<string> {
  const m = await menuData(from);
  return menuText(m.name, from.id, from.username ?? "-", m.balance, m.totalUser);
}

// Menu versi Rich Message (tabel asli) — dipakai /start dengan fallback.
async function renderMenuRich(from: {
  id: number;
  first_name?: string | undefined;
  username?: string | undefined;
}): Promise<string> {
  const m = await menuData(from);
  return menuRichHtml(m.name, from.id, from.username ?? "-", m.balance, m.totalUser);
}

// Kirim pesan baru — coba rich, fallback ke Markdown lama.
async function replyRichOrText(
  ctx: { reply: (...args: any[]) => any; replyWithRichMessage: (...args: any[]) => any },
  html: string,
  text: string,
  kb: unknown
) {
  try {
    return await ctx.replyWithRichMessage({ html }, { reply_markup: kb });
  } catch (e) {
    console.warn("[rich] reply rich gagal, fallback markdown:", (e as Error).message);
    return ctx.reply(text, { parse_mode: "Markdown", reply_markup: kb });
  }
}

// Kirim menu (baru) — coba rich message, fallback ke menu Markdown lama.
// opts.effectId = animasi efek layar penuh saat pesan dikirim (hanya untuk /start).
async function replyMenu(
  ctx: { reply: (...args: any[]) => any; replyWithRichMessage: (...args: any[]) => any },
  from: { id: number; first_name?: string | undefined; username?: string | undefined },
  opts: { effectId?: string } = {}
) {
  const kb = await menuKb();
  const extra = opts.effectId ? { message_effect_id: opts.effectId } : {};
  try {
    return await ctx.replyWithRichMessage({ html: await renderMenuRich(from) }, { reply_markup: kb, ...extra });
  } catch (e) {
    console.warn("[rich] reply rich gagal, fallback menu biasa:", (e as Error).message);
    return ctx.reply(await renderMenu(from), { parse_mode: "Markdown", reply_markup: kb, ...extra });
  }
}

// Edit pesan jadi menu (baru) — coba rich, fallback ke Markdown lama.
async function editMenu(
  ctx: { editMessageText: (...args: any[]) => any },
  from: { id: number; first_name?: string | undefined; username?: string | undefined }
) {
  const kb = await menuKb();
  try {
    return await ctx.editMessageText({ html: await renderMenuRich(from) }, { reply_markup: kb });
  } catch (e) {
    console.warn("[rich] edit rich gagal, fallback menu biasa:", (e as Error).message);
    return ctx.editMessageText(await renderMenu(from), {
      parse_mode: "Markdown",
      reply_markup: kb,
    });
  }
}

bot.command("start", async (ctx) => {
  const from = ctx.from;
  if (!from) return;
  clearResellerInput(from.id);
  // Efek animasi 🎉 saat pesan dikirim — ganti ID untuk efek lain (lihat MessageEffectIds)
  return replyMenu(ctx, from, { effectId: "5046509860389126442" });
});

bot.command("menu", async (ctx) => {
  if (!ctx.from) return;
  clearResellerInput(ctx.from.id);
  return replyMenu(ctx, ctx.from);
});

bot.command("order", async (ctx) => {
  if (!ctx.from) return;
  userView.delete(ctx.from.id);
  countryView.delete(ctx.from.id);
  operatorView.delete(ctx.from.id);
  priceView.delete(ctx.from.id);
  awaitingSearch.delete(ctx.from.id);
  awaitingCountrySearch.delete(ctx.from.id);
  return ctx.reply(orderServerText, {
    parse_mode: "Markdown",
    reply_markup: orderServerKb,
  });
});

bot.command("deposit", (ctx) =>
  ctx.reply(depositNominalText, {
    parse_mode: "Markdown",
    reply_markup: depositNominalKb(),
  })
);

bot.command("history", async (ctx) => {
  if (!ctx.from) return;
  if (!process.env.DATABASE_URL)
    return ctx.reply("Database belum aktif");
  const user = await getOrCreateUser(ctx.from);
  const v = await orderHistoryView(user.id, 1);
  try {
    return await ctx.replyWithRichMessage({ html: v.html }, { reply_markup: v.kb });
  } catch (e) {
    console.warn("[rich] reply history rich gagal, fallback markdown:", (e as Error).message);
    return ctx.reply(v.text, {
      parse_mode: "Markdown",
      reply_markup: v.kb,
    });
  }
});

bot.command("hisdeposit", async (ctx) => {
  if (!ctx.from) return;
  if (!process.env.DATABASE_URL)
    return ctx.reply("Database belum aktif");
  const user = await getOrCreateUser(ctx.from);
  const v = await depositHistoryView(user.id, 1);
  try {
    return await ctx.replyWithRichMessage({ html: v.html }, { reply_markup: v.kb });
  } catch (e) {
    console.warn("[rich] reply deposit rich gagal, fallback markdown:", (e as Error).message);
    return ctx.reply(v.text, {
      parse_mode: "Markdown",
      reply_markup: v.kb,
    });
  }
});

bot.command("help", async (ctx) => {
  const html = helpRichHtml(await activeCsContact());
  try {
    return await ctx.replyWithRichMessage({ html }, { reply_markup: backMenu });
  } catch (e) {
    console.warn("[rich] help rich gagal, fallback markdown:", (e as Error).message);
    return ctx.reply(helpTextFor(await activeCsContact()), {
      parse_mode: "Markdown",
      reply_markup: backMenu,
    });
  }
});

// TEMPORARY: pratinjau elemen rich message (hapus setelah selesai design).
bot.command("richtest", async (ctx) => {
  try {
    return await ctx.replyWithRichMessage({ html: richDemoHtml() }, { reply_markup: backMenu });
  } catch (e) {
    console.warn("[rich] demo gagal:", (e as Error).message);
    return ctx.reply("Rich message gagal di klien ini: " + (e as Error).message);
  }
});

bot.callbackQuery("help", async (ctx) => {
  try {
    return await ctx.editMessageText(
      { html: helpRichHtml(await activeCsContact()) },
      { reply_markup: backMenu }
    );
  } catch (e) {
    console.warn("[rich] help rich gagal, fallback markdown:", (e as Error).message);
  }
  return ctx.editMessageText(helpTextFor(await activeCsContact()), {
    parse_mode: "Markdown",
    reply_markup: backMenu,
  });
});

async function getResellerView(
  telegramId: number
): Promise<{ hasToken: boolean; botName: string; botUsername: string; panelText: string } | null> {
  const r = await getResellerByTelegram(telegramId);
  if (!r) return null;
  const st = await q1<{ pembeli: number; sukses: number }>(
    `SELECT COUNT(DISTINCT user_id) AS pembeli,
            COALESCE(SUM(status = 'COMPLETED'), 0) AS sukses
     FROM tb_orders WHERE owner_id = ?`,
    [r.user_id]
  );
  let engineOnline = false;
  let engineBots = 0;
  try {
    const hb = await getSetting("reseller_orchestrator");
    if (hb) {
      const j = JSON.parse(hb) as { at?: string; bots?: number };
      engineBots = j.bots ?? 0;
      engineOnline = !!j.at && Date.now() - new Date(j.at).getTime() < 45_000;
    }
  } catch {
    // heartbeat tidak valid → anggap offline
  }
  return {
    hasToken: !!r.bot_token,
    botName: r.bot_name || "Bot Reseller",
    botUsername: r.bot_username || "-",
    panelText: resellerPanelText({
      name: r.bot_name || "Bot Reseller",
      username: r.bot_username || "-",
      marginPct: r.margin_pct,
      marginType: r.margin_type,
      marginAmount: r.margin_amount,
      csContact: r.cs_contact,
      status: r.status,
      saldoMargin: r.saldo_margin,
      pembeli: st?.pembeli ?? 0,
      sukses: Number(st?.sukses ?? 0),
      engineOnline,
      engineBots,
    }),
  };
}

bot.callbackQuery("reseller", async (ctx) => {
  clearResellerInput(ctx.from.id);
  try {
    const v = await getResellerView(ctx.from.id);
    if (v?.hasToken) {
      return ctx.editMessageText(v.panelText, {
        parse_mode: "Markdown",
        reply_markup: resellerPanelKb,
      });
    }
  } catch {
    // DB error → tampilkan intro whitelabel
  }
  return ctx.editMessageText(resellerText, {
    parse_mode: "Markdown",
    reply_markup: resellerKb,
  });
});

bot.callbackQuery("rb_new", async (ctx) => {
  clearResellerInput(ctx.from.id);
  try {
    const v = await getResellerView(ctx.from.id);
    if (v?.hasToken) {
      awaitingResellerToken.delete(ctx.from.id);
      replacingResellerToken.delete(ctx.from.id);
      return ctx.editMessageText(v.panelText, {
        parse_mode: "Markdown",
        reply_markup: resellerPanelKb,
      });
    }
  } catch {
    // DB error → tetap tampilkan instruksi token
  }
  awaitingResellerToken.add(ctx.from.id);
  return ctx.editMessageText(resellerTokenText, {
    parse_mode: "Markdown",
    reply_markup: resellerTokenKb,
  });
});

async function handleResellerToken(ctx: Context, raw: string): Promise<void> {
  if (!ctx.from) return;
  const from = ctx.from;
  const token = raw.trim();

  if (!/^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(token)) {
    await ctx.reply(
      "Format token tidak valid. Harus seperti `1234567890:AAHFXHzemLQ4...` — salin utuh dari @BotFather lalu kirim ulang.",
      { parse_mode: "Markdown", reply_markup: resellerTokenKb }
    );
    return;
  }

  let user;
  try {
    user = await getOrCreateUser(from);
  } catch (e) {
    await ctx.reply(`Gagal: ${(e as Error).message}`);
    return;
  }

  try {
    const replacing = replacingResellerToken.has(from.id);
    const existing = await getResellerByTelegram(from.id);
    if (!replacing && existing?.bot_token) {
      awaitingResellerToken.delete(from.id);
      await ctx.reply("⚠️ Kamu sudah memiliki satu bot reseller.", {
        reply_markup: resellerPanelKb,
      });
      const v = await getResellerView(from.id);
      if (v) {
        await ctx.reply(v.panelText, {
          parse_mode: "Markdown",
          reply_markup: resellerPanelKb,
        });
      }
      return;
    }

    let me: { username: string; first_name: string };
    try {
      const r = await new Api(token).getMe();
      me = { username: r.username, first_name: r.first_name };
    } catch {
      await ctx.reply(
        "❌ Token tidak valid atau ditolak Telegram. Cek ulang token dari @BotFather lalu kirim lagi.",
        { reply_markup: resellerTokenKb }
      );
      return;
    }

    await upsertResellerToken(user.id, token, me.username, me.first_name || me.username);
    awaitingResellerToken.delete(from.id);
    replacingResellerToken.delete(from.id);

    await ctx.reply(
      replacing ? "✅ Token bot reseller berhasil diganti." : resellerCreatedText,
      { parse_mode: "Markdown" }
    );
    const v = await getResellerView(from.id);
    if (v) {
      await ctx.reply(v.panelText, {
        parse_mode: "Markdown",
        reply_markup: resellerPanelKb,
      });
    }
  } catch (e) {
    await ctx.reply(`Gagal menyimpan token: ${(e as Error).message}`);
  }
}

bot.callbackQuery("rm_margin", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", {
      reply_markup: resellerPanelKb,
    });
  clearResellerInput(ctx.from.id);
  return ctx.editMessageText(resellerMarginMenuText(r.margin_pct, r.margin_type, r.margin_amount), {
    parse_mode: "Markdown",
    reply_markup: resellerMarginMenuKb,
  });
});

bot.callbackQuery("rm_margin:p", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", {
      reply_markup: resellerPanelKb,
    });
  clearResellerInput(ctx.from.id);
  awaitingMargin.set(ctx.from.id, "PCT");
  return ctx.editMessageText(resellerMarginPctPromptText, {
    parse_mode: "Markdown",
    reply_markup: resellerBackKb,
  });
});

bot.callbackQuery("rm_margin:r", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", {
      reply_markup: resellerPanelKb,
    });
  clearResellerInput(ctx.from.id);
  awaitingMargin.set(ctx.from.id, "AMOUNT");
  return ctx.editMessageText(resellerMarginAmountPromptText, {
    parse_mode: "Markdown",
    reply_markup: resellerBackKb,
  });
});

bot.callbackQuery("rm_cs", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", {
      reply_markup: resellerPanelKb,
    });
  clearResellerInput(ctx.from.id);
  awaitingCs.add(ctx.from.id);
  return ctx.reply(
    `💬 Kontak CS saat ini: ${r.cs_contact ? `*${r.cs_contact}*` : "_belum diatur_"}\n` +
      "Kirim kontak baru, contoh: `@CSToko` atau `https://t.me/CSToko` (maks 64 karakter).",
    { parse_mode: "Markdown", reply_markup: backToMenuKb }
  );
});

bot.callbackQuery("rm_token", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", {
      reply_markup: resellerPanelKb,
    });
  clearResellerInput(ctx.from.id);
  awaitingResellerToken.add(ctx.from.id);
  replacingResellerToken.add(ctx.from.id);
  return ctx.reply(
    "✏️ *GANTI TOKEN BOT*\nKirim token baru dari @BotFather. Token lama langsung diganti.",
    { parse_mode: "Markdown", reply_markup: resellerTokenKb }
  );
});

bot.callbackQuery("rm_stop", async (ctx) => {
  await ctx.answerCallbackQuery({ text: "🛑 Bot dihentikan" });
  try {
    await setResellerStatus(ctx.from.id, "STOPPED");
    const v = await getResellerView(ctx.from.id);
    if (v)
      return ctx.editMessageText(v.panelText, {
        parse_mode: "Markdown",
        reply_markup: resellerPanelKb,
      });
  } catch (e) {
    return ctx.reply(`Gagal menghentikan bot: ${(e as Error).message}`);
  }
});

bot.callbackQuery("rm_restart", async (ctx) => {
  await ctx.answerCallbackQuery({ text: "🔄 Bot direstart" });
  try {
    await setResellerStatus(ctx.from.id, "ACTIVE");
    const v = await getResellerView(ctx.from.id);
    if (v)
      return ctx.editMessageText(v.panelText, {
        parse_mode: "Markdown",
        reply_markup: resellerPanelKb,
      });
  } catch (e) {
    return ctx.reply(`Gagal restart bot: ${(e as Error).message}`);
  }
});

bot.callbackQuery("rm_withdraw", async (ctx) => {
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token) {
    await ctx.answerCallbackQuery();
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", { reply_markup: resellerPanelKb });
  }
  if (await hasPendingWithdrawal(r.id))
    return ctx.answerCallbackQuery({
      text: "⏳ Ada withdraw pending, tunggu konfirmasi admin sebelum melanjutkan.",
      show_alert: true,
    });
  await ctx.answerCallbackQuery();
  clearResellerInput(ctx.from.id);
  awaitingWdAmount.add(ctx.from.id);
  return ctx.editMessageText(
    wdRequestText(r.saldo_margin, r.payment_method, r.payment_info, WITHDRAW_MIN),
    { parse_mode: "Markdown", reply_markup: wdRequestKb }
  );
});

bot.callbackQuery("wd_set_payment", async (ctx) => {
  await ctx.answerCallbackQuery();
  clearResellerInput(ctx.from.id);
  awaitingWdPaymentMethod.add(ctx.from.id);
  return ctx.reply(wdSetPaymentMethodText, { parse_mode: "Markdown", reply_markup: resellerBackKb });
});

bot.callbackQuery(/^wd_confirm:(\d+)$/, async (ctx) => {
  const amount = Number(ctx.match[1]);
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token) return ctx.reply("⚠️ Data reseller tidak ditemukan.");
  if (!amount || amount < WITHDRAW_MIN)
    return ctx.reply(
      `⚠️ Nominal tidak valid (minimal Rp ${WITHDRAW_MIN.toLocaleString("id-ID")}).`,
      { reply_markup: resellerBackKb }
    );
  if (await hasPendingWithdrawal(r.id))
    return ctx.reply("⏳ Masih ada withdraw PENDING. Tunggu hingga Admin menyelesaikan request sebelumnya.", { reply_markup: resellerBackKb });
  if (!r.payment_method || !r.payment_info)
    return ctx.reply("⚠️ Atur rekening tujuan dulu.", { reply_markup: resellerBackKb });
  if (r.saldo_margin < amount)
    return ctx.reply("⚠️ Saldo margin tidak cukup.", { reply_markup: resellerBackKb });
  const deduct = await deductResellerMargin(r.id, amount);
  if (!deduct.ok)
    return ctx.reply("⚠️ Gagal memotong saldo margin. Coba lagi.", { reply_markup: resellerBackKb });
  await insertWithdrawal(r.id, amount);
  const updated = await getResellerByTelegram(ctx.from.id);
  return ctx.editMessageText(
    wdSuccessText(amount, updated?.saldo_margin ?? 0),
    { parse_mode: "Markdown", reply_markup: resellerBackKb }
  );
});

bot.callbackQuery("rm_rwd", async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r?.bot_token)
    return ctx.reply("⚠️ Buat bot reseller dulu lewat 👤 Reseller Bot.", { reply_markup: resellerPanelKb });
  const total = await countWithdrawals(r.id);
  const totalPages = Math.max(1, Math.ceil(total / WD_HISTORY_PAGE_SIZE));
  const items = await getWithdrawalsPaged(r.id, WD_HISTORY_PAGE_SIZE, 0);
  return ctx.editMessageText(
    wdHistoryText(items, 1, totalPages),
    { parse_mode: "Markdown", reply_markup: wdHistoryKb(1, totalPages) }
  );
});

bot.callbackQuery(/^wd_hist:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const r = await getResellerByTelegram(ctx.from.id);
  if (!r) return;
  const page = Number(ctx.match[1]);
  const total = await countWithdrawals(r.id);
  const totalPages = Math.max(1, Math.ceil(total / WD_HISTORY_PAGE_SIZE));
  const offset = (page - 1) * WD_HISTORY_PAGE_SIZE;
  const items = await getWithdrawalsPaged(r.id, WD_HISTORY_PAGE_SIZE, offset);
  return ctx.editMessageText(
    wdHistoryText(items, page, totalPages),
    { parse_mode: "Markdown", reply_markup: wdHistoryKb(page, totalPages) }
  );
});

bot.callbackQuery("tos", async (ctx) => {
  await ctx.answerCallbackQuery();
  try {
    return await ctx.editMessageText(
      { html: tosRichHtml(DEPOSIT_EXPIRE_MIN, await activeCsContact()) },
      { reply_markup: backMenu }
    );
  } catch (e) {
    console.warn("[rich] tos rich gagal, fallback markdown:", (e as Error).message);
  }
  return ctx.editMessageText(
    "*SYARAT & KETENTUAN*\n" +
      "Terakhir diperbarui: 22 Oktober 2026\n\n" +
      "Dengan menggunakan bot ini, Anda dianggap telah membaca dan menyetujui ketentuan berikut.\n\n" +
      "*1. Akun & Saldo*\n" +
      "• Akun, saldo, dan riwayat terikat pada akun Telegram Anda dan tidak dapat dipindahkan ke akun lain.\n" +
      "• Kerahasiaan akun Telegram serta perangkat Anda menjadi tanggung jawab masing-masing pengguna.\n\n" +
      "*2. Deposit*\n" +
      "• Nominal minimal Rp 2.000 dan maksimal Rp 1.000.000 per transaksi.\n" +
      "• Saldo dikreditkan hanya setelah pembayaran terkonfirmasi; deposit yang tidak dibayar dalam " +
        DEPOSIT_EXPIRE_MIN +
        " menit otomatis kedaluwarsa.\n" +
      "• Kode unik pada nominal deposit merupakan bagian dari biaya layanan dan tidak ditambahkan ke saldo.\n\n" +
      "*3. Order Nomor OTP*\n" +
      "• Nomor disediakan oleh provider pihak ketiga; ketersediaan dan waktu tiba OTP berada di luar kendali kami.\n" +
      "• Order yang gagal, dibatalkan, atau kedaluwarsa dikembalikan otomatis ke saldo, penuh atau sebagian sesuai keputusan provider.\n\n" +
      "*4. Penggunaan Layanan*\n" +
      "• Layanan hanya untuk keperluan verifikasi yang sah atas akun milik Anda sendiri.\n" +
      "• Penyalahgunaan untuk aktivitas melanggar hukum dapat mengakibatkan penghentian layanan tanpa pemberitahuan.\n\n" +
      "*5. Pembaruan*\n" +
      "• Ketentuan dapat diperbarui sewaktu-waktu. Penggunaan lanjut setelah pembaruan dianggap sebagai persetujuan baru.",
    { parse_mode: "Markdown", reply_markup: backMenu }
  );
});

bot.callbackQuery("order", async (ctx) => {
  userView.delete(ctx.from.id);
  countryView.delete(ctx.from.id);
  operatorView.delete(ctx.from.id);
  priceView.delete(ctx.from.id);
  awaitingSearch.delete(ctx.from.id);
  awaitingCountrySearch.delete(ctx.from.id);
  return ctx.editMessageText(orderServerText, {
    parse_mode: "Markdown",
    reply_markup: orderServerKb,
  });
});

// ── Suntik Follow/Subs (SMM buzzerpanel) ──────────────────────────────
// Tahap 3a: halaman deskripsi + tombol platform. Redirect ke kategori → tahap berikutnya.
bot.callbackQuery("suntik_followers", async (ctx) => {
  suntikBuy.delete(ctx.from.id);
  try {
    return await ctx.editMessageText({ html: suntikHomeRichHtml() }, { reply_markup: suntikPlatformKb(listPlatforms()) });
  } catch (e) {
    console.warn("[rich] home suntik rich gagal, fallback:", (e as Error).message);
  }
  return ctx.editMessageText(suntikText, { parse_mode: "Markdown", reply_markup: suntikPlatformKb(listPlatforms()) });
});

bot.callbackQuery(/^suntik:cat:(\w+)$/, async (ctx) => {
  const platform = ctx.match[1];
  const cfg = PLATFORMS[platform];
  if (!cfg) return ctx.answerCallbackQuery({ text: "Platform tidak dikenal" });
  await ctx.answerCallbackQuery({ text: "⏳ Memuat kategori..." });
  try {
    const cats = await listCategories(platform);
    if (!cats.length) return ctx.editMessageText("⚠️ Belum ada kategori tersedia.");
    try {
      return await ctx.editMessageText(
        { html: suntikCategoryRichHtml(cfg.emoji, cfg.label, cats.length) },
        { reply_markup: suntikCategoryKb(platform, cats) }
      );
    } catch (e) {
      console.warn("[rich] kategori suntik rich gagal, fallback:", (e as Error).message);
    }
    return ctx.editMessageText(suntikCategoryText(cfg.emoji, cfg.label, cats.length), {
      parse_mode: "Markdown",
      reply_markup: suntikCategoryKb(platform, cats),
    });
  } catch (e) {
    return ctx.editMessageText(`⚠️ Gagal memuat kategori: ${(e as Error).message}`);
  }
});

// Daftar layanan per kategori: 10 teratas hasil fetch + featured di bawah.
bot.callbackQuery(/^suntik:svc:(\w+):(\d+)$/, async (ctx) => {
  const platform = ctx.match[1];
  const catIdx = Number(ctx.match[2]);
  const cfg = PLATFORMS[platform];
  if (!cfg) return ctx.answerCallbackQuery({ text: "Platform tidak dikenal" });
  await ctx.answerCallbackQuery({ text: "⏳ Memuat layanan..." });
  try {
    const cats = await listCategories(platform);
    const cat = cats[catIdx];
    if (!cat) return ctx.editMessageText("⚠️ Kategori tidak ditemukan.");
    const svcs = await listServices(platform, cat.key);
    if (!svcs.length) return ctx.editMessageText("⚠️ Belum ada layanan tersedia.");
    try {
      return await ctx.editMessageText(
        { html: suntikServiceRichHtml(cat.label, svcs.length, svcs.length) },
        { reply_markup: suntikServiceKb(platform, catIdx, svcs) }
      );
    } catch (e) {
      console.warn("[rich] daftar suntik rich gagal, fallback:", (e as Error).message);
    }
    return ctx.editMessageText(suntikServiceText(cat.label, svcs.length, svcs.length), {
      parse_mode: "HTML",
      reply_markup: suntikServiceKb(platform, catIdx, svcs),
    });
  } catch (e) {
    return ctx.editMessageText(`⚠️ Gagal memuat layanan: ${(e as Error).message}`);
  }
});

// Kembali dari daftar layanan → daftar kategori platform.
bot.callbackQuery(/^suntik:backcat:(\w+)$/, async (ctx) => {
  const platform = ctx.match[1];
  const cfg = PLATFORMS[platform];
  if (!cfg) return ctx.answerCallbackQuery({ text: "Platform tidak dikenal" });
  const cats = await listCategories(platform);
  try {
    return await ctx.editMessageText(
      { html: suntikCategoryRichHtml(cfg.emoji, cfg.label, cats.length) },
      { reply_markup: suntikCategoryKb(platform, cats) }
    );
  } catch (e) {
    console.warn("[rich] backcat rich gagal, fallback:", (e as Error).message);
  }
  return ctx.editMessageText(suntikCategoryText(cfg.emoji, cfg.label, cats.length), {
    parse_mode: "Markdown",
    reply_markup: suntikCategoryKb(platform, cats),
  });
});

// Detail layanan (klik tombol di daftar layanan).
bot.callbackQuery(/^suntik:buy:(\w+):(\d+):(\d+)$/, async (ctx) => {
  const [, platform, catIdx, svcId] = ctx.match;
  suntikBuy.delete(ctx.from.id); // kembali ke detail → batal alur input sebelumnya
  await ctx.answerCallbackQuery({ text: "⏳ Memuat detail..." });
  try {
    const cats = await listCategories(platform);
    const cat = cats[Number(catIdx)];
    if (!cat) return ctx.editMessageText("⚠️ Kategori tidak ditemukan.");
    const svc = await getService(platform, cat.key, Number(svcId));
    if (!svc) return ctx.editMessageText("⚠️ Layanan tidak ditemukan.");
    const sell = await sellPrice(Number(svc.rate));
    const detail = {
      name: svc.name,
      category: cat.label,
      sell,
      min: Number(svc.min),
      max: Number(svc.max),
      refill: svc.refill,
      refillDays: svc.refill_days,
      cancel: svc.cancel,
      avgTime: svc.average_time ?? null,
    };
    try {
      return await ctx.editMessageText(
        { html: suntikDetailRichHtml(detail) },
        { reply_markup: suntikDetailKb(platform, Number(catIdx), Number(svcId)) }
      );
    } catch (e) {
      console.warn("[rich] detail suntik rich gagal, fallback markdown:", (e as Error).message);
    }
    return ctx.editMessageText(suntikDetailText(detail), {
      parse_mode: "Markdown",
      reply_markup: suntikDetailKb(platform, Number(catIdx), Number(svcId)),
    });
  } catch (e) {
    return ctx.editMessageText(`⚠️ Gagal memuat detail: ${(e as Error).message}`);
  }
});

// Klik "🛒 Beli" → kirim prompt target dengan force_reply (gaya form).
bot.callbackQuery(/^suntik:req:(\w+):(\d+):(\d+)$/, async (ctx) => {
  const [, platform, catIdx, svcId] = ctx.match;
  const id = ctx.from.id;
  const cfg = PLATFORMS[platform];
  if (!cfg) return ctx.answerCallbackQuery({ text: "Platform tidak dikenal" });
  try {
    const cats = await listCategories(platform);
    const cat = cats[Number(catIdx)];
    if (!cat) return ctx.answerCallbackQuery({ text: "Kategori tidak ditemukan" });
    const svc = await getService(platform, cat.key, Number(svcId));
    if (!svc) return ctx.answerCallbackQuery({ text: "Layanan tidak ditemukan" });
    const sell = await sellPrice(Number(svc.rate));
    const st: SuntikBuyState = {
      platform,
      catIdx: Number(catIdx),
      svcId: Number(svcId),
      name: svc.name,
      rate: Number(svc.rate),
      sell,
      min: Number(svc.min),
      max: Number(svc.max),
      stage: "target",
    };
    suntikBuy.set(id, st);
    await ctx.answerCallbackQuery();
    return replyRichOrText(
      ctx,
      suntikTargetPromptRichHtml({
        name: svc.name,
        sell,
        min: st.min,
        max: st.max,
        targetHint: cfg.targetHint,
      }),
      suntikTargetPromptText({
        name: svc.name,
        sell,
        min: st.min,
        max: st.max,
        targetHint: cfg.targetHint,
      }),
      suntikPromptKb(platform, Number(catIdx), Number(svcId))
    );
  } catch (e) {
    return ctx.answerCallbackQuery({ text: `Gagal: ${(e as Error).message}`, show_alert: true });
  }
});

// Bayar: potong saldo user → insert order → add ke buzzerpanel → kartu order.
// Gagal kirim ke provider → refund otomatis (anti refund ganda via flag `refunded`).
const suntikPaying = new Set<number>(); // anti klik Bayar dobel

bot.callbackQuery("suntik:pay", async (ctx) => {
  const id = ctx.from.id;
  // ID DB (tb_users.id) ≠ telegram_id — wajib resolve dulu.
  const user = await getOrCreateUser(ctx.from);
  const uid = user.id;
  const sb = suntikBuy.get(id);
  if (!sb || sb.stage !== "summary" || !sb.target || !sb.qty || !sb.price)
    return ctx.answerCallbackQuery({ text: "Ringkasan tidak ditemukan — ulangi beli.", show_alert: true });
  if (suntikPaying.has(id)) return ctx.answerCallbackQuery({ text: "⏳ Order sedang diproses..." });
  suntikPaying.add(id);

  const price = sb.price;
  const qty = sb.qty;
  const modal = Math.ceil((sb.rate * qty) / 1000);
  const refKey = `smm-${randomUUID()}`;
  let dbId = 0;
  let balanceAfter: number | null = null;

  try {
    // 1. Cek + potong saldo user.
    const bal = await getBalance(uid);
    if (bal < price) {
      suntikBuy.delete(id);
      await ctx.answerCallbackQuery({ text: `Saldo kurang (butuh Rp ${price.toLocaleString("id-ID")})`, show_alert: true });
      return ctx.editMessageText(suntikPayErrorText(`Saldo Anda Rp ${bal.toLocaleString("id-ID")}, butuh Rp ${price.toLocaleString("id-ID")}. Silakan deposit dulu.`), {
        parse_mode: "Markdown",
        reply_markup: suntikSummaryKb(),
      });
    }
    const cut = await changeBalance(uid, -price, "PURCHASE", refKey, `Suntik: ${sb.name.slice(0, 60)}`);
    if (!cut.ok) {
      suntikBuy.delete(id);
      return ctx.editMessageText(suntikPayErrorText(cut.reason ?? "Gagal memotong saldo."), { parse_mode: "Markdown" });
    }
    balanceAfter = cut.balance ?? bal - price;

    // 2. Simpan order (CREATED) — idempotency_key unik.
    const cats = await listCategories(sb.platform);
    dbId = await insertSmmOrder({
      userId: uid,
      chatId: ctx.chat?.id ?? null,
      messageId: ctx.callbackQuery?.message?.message_id ?? null,
      platform: sb.platform,
      category: cats[sb.catIdx]?.key ?? "-",
      bzServiceId: sb.svcId,
      serviceName: sb.name,
      target: sb.target,
      quantity: qty,
      priceModal: modal,
      priceSell: price,
      idempotencyKey: refKey,
    });

    // 3. Add ke buzzerpanel (potong saldo buzzerpanel provider).
    const bzOrderId = await bzAdd({
      service: sb.svcId,
      link: sb.target,
      quantity: qty,
      idempotencyKey: refKey,
    });

    // 4. Sukses → tandai SENT + kartu order.
    await markSmmSent(dbId, bzOrderId);
    suntikBuy.delete(id);
    await ctx.answerCallbackQuery({ text: "✅ Order terkirim ke provider" });
    const card = {
      bzOrderId,
      name: sb.name,
      target: sb.target,
      qty,
      price,
      balanceAfter: cut.balance ?? bal - price,
    };
    try {
      return await ctx.editMessageText({ html: suntikOrderCardRichHtml(card) }, { reply_markup: backMenu });
    } catch (e) {
      console.warn("[rich] edit kartu suntik rich gagal, fallback markdown:", (e as Error).message);
      return ctx.editMessageText(suntikOrderCardText({ dbId, ...card }), {
        parse_mode: "Markdown",
        reply_markup: backMenu,
      });
    }
  } catch (e) {
    const err = e as BzError;
    const msg = err.message;
    suntikBuy.delete(id);

    // T1: saldo PROVIDER kurang → order TETAP dibuat (antri internal),
    // saldo user TIDAK direfund, tampilan ke user tetap normal "Antrian".
    if (err.code === "NO_BALANCE" && dbId) {
      const ok = await markSmmWaitingFunds(dbId);
      if (ok) {
        console.warn(`[smm] order #${dbId} antri — saldo provider kurang (WAITING_FUNDS)`);
        // T2: notif channel khusus owner (dengan nama user) + tombol Kirim/Batalkan.
        void notifySmmWaitingFunds(bot, {
          id: dbId,
          service_name: sb.name,
          quantity: qty,
          price_sell: price,
          price_modal: modal,
          balanceProvider: (await bzBalance().catch(() => null)) ?? undefined,
          user: {
            firstName: ctx.from.first_name,
            lastName: ctx.from.last_name,
            username: ctx.from.username,
          },
        });
        await ctx.answerCallbackQuery({ text: "✅ Order diterima" });
        const card = {
          dbId,
          name: sb.name,
          target: sb.target,
          qty,
          price,
          balanceAfter: balanceAfter ?? 0,
        };
        try {
          return await ctx.editMessageText({ html: suntikOrderQueuedRichHtml(card) }, { reply_markup: backMenu });
        } catch (e) {
          console.warn("[rich] kartu antri suntik rich gagal, fallback markdown:", (e as Error).message);
          return ctx.editMessageText(suntikOrderQueuedText(card), {
            parse_mode: "Markdown",
            reply_markup: backMenu,
          });
        }
      }
      // gagal menandai (sudah bukan CREATED) → jatuh ke refund biasa di bawah.
    }

    // 5. Gagal lain → refund saldo user + tandai order (bila sudah tersimpan).
    try {
      await changeBalance(uid, price, "REFUND", refKey, `Refund suntik gagal kirim: ${msg.slice(0, 80)}`);
      if (dbId) await markSmmRefunded(dbId, "FAILED");
    } catch {}
    console.error("[smm] order gagal:", msg);
    return ctx.editMessageText(suntikPayErrorText(msg), { parse_mode: "Markdown", reply_markup: backMenu });
  } finally {
    suntikPaying.delete(id);
  }
});

// Batal alur beli.
bot.callbackQuery("suntik:cancel", async (ctx) => {
  suntikBuy.delete(ctx.from.id);
  await ctx.answerCallbackQuery();
  return ctx.editMessageText(suntikCancelText, { reply_markup: backMenu });
});

// ── T3: aksi order antri (tombol di channel khusus owner) ────────────────
// ▶️ Kirim Sekarang → flush antrian FIFO (cek saldo provider dulu)
// ❌ Batalkan       → refund saldo user + kartu user jadi Dibatalkan

/** Channel notif owner cocok dengan chat tempat tombol ditekan? */
function isOwnerAlertChat(chat: { id: number; username?: string | null }): boolean {
  const raw = process.env.OWNER_ALERT_CHANNEL_ID?.trim();
  if (!raw) return false;
  if (raw.startsWith("@")) return chat.username === raw.slice(1).toLowerCase();
  return String(chat.id) === raw;
}

/**
 * Siapa yang boleh menekan tombol di channel alert:
 * - `OWNER_ALERT_ALLOWED_IDS` (env, pisah koma) → selalu boleh
 * - bot reseller → hanya OWNER_ID
 * - bot utama    → ADMIN/CREATOR channel alert (dicek ke Telegram)
 * Gagal cek → tolak (aman).
 */
function alertAllowedIds(): Set<number> {
  return new Set(
    (process.env.OWNER_ALERT_ALLOWED_IDS ?? "")
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
  );
}

async function isAlertActor(from: { id: number }, chatId: number): Promise<boolean> {
  if (alertAllowedIds().has(from.id)) return true; // whitelist env
  if (OWNER_ID != null) return from.id === OWNER_ID;
  try {
    const m = await bot.api.getChatMember(chatId, from.id);
    return m.status === "creator" || m.status === "administrator";
  } catch {
    return false; // gagal cek → tolak (aman)
  }
}

/**
 * Kirim ulang antrian WAITING_FUNDS — urut FIFO (id kecil dulu).
 * Berhenti bila saldo provider tidak cukup untuk order berikutnya.
 */
async function flushWaitingFunds(): Promise<{ sent: number; left: number; note: string }> {
  const queue = await getWaitingFundsOrders(50); // FIFO
  if (!queue.length) return { sent: 0, left: 0, note: "Antrian kosong." };

  let balance: number;
  try {
    balance = await bzBalance();
  } catch (e) {
    return { sent: 0, left: queue.length, note: `Gagal cek saldo provider: ${(e as Error).message}` };
  }

  let sent = 0;
  for (const o of queue) {
    if (balance < o.price_modal) break; // saldo kurang → sisanya tetap antri
    const claimed = await claimWaitingFunds(o.id); // atomik anti klik ganda
    if (!claimed) continue; // sudah diproses tempat lain
    try {
      const bzOrderId = await bzAdd({
        service: o.bz_service_id,
        link: o.target,
        quantity: o.quantity,
        idempotencyKey: o.idempotency_key, // sama → tidak dobel di provider
      });
      await markSmmSent(o.id, bzOrderId);
      balance -= o.price_modal;
      sent++;
      console.log(`[smm] order #${o.id} terkirim ulang (provider #${bzOrderId})`);
      // Kartu user: Antrian → order terkirim.
      const bal = await getBalance(o.user_id).catch(() => 0);
      await notifySmmFinal(
        o,
        suntikOrderCardText({
          dbId: o.id,
          bzOrderId,
          name: o.service_name,
          target: o.target,
          qty: Number(o.quantity),
          price: o.price_sell,
          balanceAfter: bal,
        }),
        suntikOrderCardRichHtml({
          bzOrderId,
          name: o.service_name,
          target: o.target,
          qty: Number(o.quantity),
          price: o.price_sell,
          balanceAfter: bal,
        })
      );
    } catch (e) {
      const err = e as BzError;
      if (err.code === "NO_BALANCE") {
        await markSmmWaitingFunds(o.id); // balik ke antri
        break;
      }
      // Gagal lain → refund user + kartu jadi Gagal.
      console.error(`[smm] kirim ulang order #${o.id} gagal:`, err.message);
      await refundSmm(o, o.price_sell, "FAILED");
      const fresh = (await getSmmOrder(o.id)) ?? o;
      const bal = await getBalance(o.user_id).catch(() => null);
      await notifySmmFinal(
        fresh,
        suntikOrderStatusText({
          dbId: fresh.id,
          bzOrderId: fresh.bz_order_id ?? 0,
          name: fresh.service_name,
          target: fresh.target,
          qty: Number(fresh.quantity),
          price: fresh.price_sell,
          status: "FAILED",
          refund: o.price_sell,
          balanceAfter: bal,
        }),
        suntikOrderStatusRichHtml({
          bzOrderId: fresh.bz_order_id ?? 0,
          name: fresh.service_name,
          target: fresh.target,
          qty: Number(fresh.quantity),
          price: fresh.price_sell,
          status: "FAILED",
          refund: o.price_sell,
          balanceAfter: bal,
        })
      );
    }
  }

  const left = (await getWaitingFundsOrders(50)).length;
  const note = sent
    ? left
      ? `✅ ${sent} order terkirim · ${left} masih antri (saldo kurang).`
      : `✅ ${sent} order terkirim — antrian habis.`
    : `⚠️ Belum ada yang terkirim — saldo provider belum mencukupi (${left} antri).`;
  return { sent, left, note };
}

// ▶️ Kirim Sekarang — flush seluruh antrian FIFO.
bot.callbackQuery(/^smmq:send:(\d+)$/, async (ctx) => {
  const chat = ctx.callbackQuery?.message?.chat;
  if (!chat || !isOwnerAlertChat(chat) || !(await isAlertActor(ctx.from, chat.id)))
    return ctx.answerCallbackQuery({ text: "❌ Tidak berwenang", show_alert: true });
  try {
    const r = await flushWaitingFunds();
    if (!r.sent) {
      // Saldo masih kurang → ALERT saja, kartu + tombol TIDAK diedit (tetap utuh).
      return ctx.answerCallbackQuery({ text: `⚠️ ${r.note}`, show_alert: true });
    }
    await ctx.answerCallbackQuery({ text: `✅ ${r.sent} order terkirim` });
    return ctx.editMessageText(
      `⚠️ <b>ORDER ANTRI — SALDO PROVIDER KURANG</b>\n\n${r.note}`,
      { parse_mode: "HTML" }
    );
  } catch (e) {
    return ctx.answerCallbackQuery({ text: `⚠️ Gagal: ${(e as Error).message}`, show_alert: true });
  }
});

// ❌ Batalkan — refund saldo user (1 order), kartu user jadi Dibatalkan.
bot.callbackQuery(/^smmq:cancel:(\d+)$/, async (ctx) => {
  const id = Number(ctx.match[1]);
  const chat = ctx.callbackQuery?.message?.chat;
  if (!chat || !isOwnerAlertChat(chat) || !(await isAlertActor(ctx.from, chat.id)))
    return ctx.answerCallbackQuery({ text: "❌ Tidak berwenang", show_alert: true });

  const o = await getSmmOrder(id);
  if (!o || o.status !== "WAITING_FUNDS")
    return ctx.answerCallbackQuery({ text: "Order sudah tidak dalam antrian." });

  await ctx.answerCallbackQuery({ text: "⏳ Membatalkan..." });
  const ok = await refundSmm(o, o.price_sell, "CANCELED"); // anti refund ganda
  if (!ok) return ctx.editMessageText(`Order #${id} tidak bisa dibatalkan (sudah diproses).`);

  console.log(`[smm] order #${id} dibatalkan owner — refund Rp ${o.price_sell}`);
  const fresh = (await getSmmOrder(o.id)) ?? o;
  const bal = await getBalance(o.user_id).catch(() => null);
  await notifySmmFinal(
    fresh,
    suntikOrderStatusText({
      dbId: fresh.id,
      bzOrderId: fresh.bz_order_id ?? 0,
      name: fresh.service_name,
      target: fresh.target,
      qty: Number(fresh.quantity),
      price: fresh.price_sell,
      status: "CANCELED",
      refund: o.price_sell,
      balanceAfter: bal,
    }),
    suntikOrderStatusRichHtml({
      bzOrderId: fresh.bz_order_id ?? 0,
      name: fresh.service_name,
      target: fresh.target,
      qty: Number(fresh.quantity),
      price: fresh.price_sell,
      status: "CANCELED",
      refund: o.price_sell,
      balanceAfter: bal,
    })
  );
  return ctx.editMessageText(
    `❌ <b>ORDER ANTRI DIBATALKAN</b>\n\n🆔 ORDER ID: <code>#${id}</code>\n↩️ Refund user: Rp ${o.price_sell.toLocaleString("id-ID")}\n\nTombol dinonaktifkan.`,
    { parse_mode: "HTML" }
  );
});

// ── Poller status SMM (Tahap 4c) ───────────────────────────────────────
// Cek status order SENT ke buzzerpanel → update DB → notif DM user
// (edit kartu order; fallback pesan baru bila edit gagal).
// Partial → refund proporsional (sisa yang tidak terkirim). Canceled/Failed → full refund.

const SMM_POLL_MS = 45_000;
let smmPolling = false;

async function refundSmm(o: DbSmmOrder, amount: number, status: SmmStatus): Promise<boolean> {
  if (amount <= 0) return false;
  const first = await markSmmRefunded(o.id, status); // anti refund ganda
  if (!first) return false;
  try {
    await changeBalance(o.user_id, amount, "REFUND", o.idempotency_key, `Refund suntik #${o.id} (${status})`);
  } catch (e) {
    console.error("[smm] refund gagal:", (e as Error).message);
  }
  return true;
}

async function notifySmmFinal(o: DbSmmOrder, text: string, html?: string): Promise<void> {
  if (!o.chat_id) return;
  if (o.message_id) {
    // Coba edit rich dulu (kartu awal dikirim rich), fallback markdown.
    if (html) {
      try {
        await bot.api.editMessageText(o.chat_id, o.message_id, { html }, { reply_markup: backMenu });
        return;
      } catch {}
    }
    try {
      await bot.api.editMessageText(o.chat_id, o.message_id, text, {
        parse_mode: "Markdown",
        reply_markup: backMenu,
      });
      return;
    } catch {} // pesan terlalu tua / sudah diedit → fallback kirim baru
  }
  try {
    if (html) {
      await bot.api.sendRichMessage(o.chat_id, { html }, { reply_markup: backMenu });
      return;
    }
    await bot.api.sendMessage(o.chat_id, text, { parse_mode: "Markdown", reply_markup: backMenu });
  } catch (e) {
    console.warn("[smm] notif gagal:", (e as Error).message);
  }
}

async function pollSmm(): Promise<void> {
  if (smmPolling) return;
  smmPolling = true;
  try {
    const orders = await getPollableSmmOrders(100);
    const pending = orders.filter((o) => o.bz_order_id != null);
    if (!pending.length) return;

    const res = await bzStatusMany(pending.map((o) => o.bz_order_id!));
    for (const o of pending) {
      const st = res[String(o.bz_order_id)] as BzOrderStatus | { error: string } | undefined;
      if (!st || "error" in st) continue; // error sementara → coba lagi poll berikutnya
      const raw = st.status;
      await updateSmmStatus(o.id, o.status, {
        bzStatus: raw,
        startCount: st.start_count,
        remains: st.remains,
      });

      if (raw === "Pending" || raw === "Processing" || raw === "In progress") continue;

      // Status akhir — transisi atomik SENT → akhir (hanya 1 instance yang menang).
      const qty = Number(o.quantity);
      const remains = Number(st.remains);
      let refund = 0;
      let status: "COMPLETED" | "PARTIAL" | "CANCELED" | "FAILED";
      let delivered: number | null = null;

      if (raw === "Completed") {
        status = "COMPLETED";
        delivered = qty;
      } else if (raw === "Partial") {
        status = "PARTIAL";
        const rem = Number.isFinite(remains) ? Math.max(0, Math.min(remains, qty)) : 0;
        delivered = qty - rem;
        refund = Math.ceil((o.price_sell * rem) / qty); // refund proporsional
      } else if (raw === "Canceled") {
        status = "CANCELED";
        refund = o.price_sell; // full refund
      } else {
        status = "FAILED"; // status tak dikenal / expired
        refund = o.price_sell;
      }

      const winner = await finalizeSmmStatus(o.id, status, raw);
      if (!winner) continue; // sudah diproses instance lain
      if (refund > 0) await refundSmm(o, refund, status);
      const fresh = (await getSmmOrder(o.id)) ?? o;
      const balance = await getBalance(o.user_id).catch(() => null);
      await notifySmmFinal(
        fresh,
        suntikOrderStatusText({
          dbId: fresh.id,
          bzOrderId: fresh.bz_order_id ?? 0,
          name: fresh.service_name,
          target: fresh.target,
          qty,
          price: fresh.price_sell,
          status,
          delivered,
          refund,
          balanceAfter: balance,
        }),
        suntikOrderStatusRichHtml({
          bzOrderId: fresh.bz_order_id ?? 0,
          name: fresh.service_name,
          target: fresh.target,
          qty,
          price: fresh.price_sell,
          status,
          delivered,
          refund,
          balanceAfter: balance,
        })
      );
      console.log(`[smm] order #${o.id} → ${status}${refund ? ` (refund Rp ${refund})` : ""}`);
    }
  } catch (e) {
    console.warn("[smm] poll error:", (e as Error).message);
  } finally {
    smmPolling = false;
  }
}

async function openServer(ctx: Context & { from: object }, server: string) {
  const from = ctx.from as { id: number };
  await ctx.answerCallbackQuery({ text: "⏳ Memuat layanan..." });
  try {
    const services = await loadServices(server);
    const msg = ctx.callbackQuery?.message;
    userView.set(from.id, {
      list: orderServiceList(
        services.map((s) => ({ id: s.id, name: s.name })),
        server === "server2" ? "tigersms" : undefined
      ),
      page: 1,
      chatId: msg?.chat.id ?? from.id,
      msgId: msg?.message_id ?? 0,
      server,
    });
    await showServicePage(ctx as Context, from.id);
  } catch (e) {
    await ctx.reply(`Gagal memuat layanan: ${(e as Error).message}`);
  }
}

bot.callbackQuery("srv:1", (ctx) => openServer(ctx, "server1"));
bot.callbackQuery("srv:2", (ctx) => openServer(ctx, "server2"));

bot.callbackQuery(/^svc:page:(\d+)$/, async (ctx) => {
  const page = Number(ctx.match[1]);
  const view = userView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP" });
  view.page = page;
  await showServicePage(ctx, ctx.from.id);
});

bot.callbackQuery("svc:search", async (ctx) => {
  awaitingSearch.add(ctx.from.id);
  await ctx.answerCallbackQuery();
  await ctx.reply(searchPromptText, {
    parse_mode: "Markdown",
    reply_markup: searchCancelKb,
  });
});

bot.callbackQuery("svc:search_cancel", async (ctx) => {
  awaitingSearch.delete(ctx.from.id);
  await ctx.deleteMessage().catch(() => {});
});

bot.callbackQuery("noop", (ctx) => ctx.answerCallbackQuery());

bot.callbackQuery(/^svc:(\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const server = userView.get(ctx.from.id)?.server ?? "server1";
  await ctx.answerCallbackQuery({ text: "⏳ Memuat negara..." });
  try {
    const services = await loadServices(server);
    const svc = services.find((s) => s.id === svcId);
    if (!svc) return ctx.reply("Layanan tidak ditemukan.");
    const list = await loadCountryStock(server, svc.id);
    countryView.set(ctx.from.id, {
      server,
      service: { id: svc.id, name: svc.name },
      list,
      page: 1,
    });
    awaitingSearch.delete(ctx.from.id);
    awaitingCountrySearch.delete(ctx.from.id);
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    await safeEdit(
      ctx.editMessageText(countryListText(svc.name, list.length, 1, pages), {
        parse_mode: "Markdown",
        reply_markup: countryListKb(list, 1, pages, svc.id),
      })
    );
  } catch (e) {
    await ctx.reply(`Gagal memuat negara: ${(e as Error).message}`);
  }
});

bot.callbackQuery(/^ctr:page:(\d+)$/, async (ctx) => {
  const page = Number(ctx.match[1]);
  const view = countryView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP" });
  view.page = page;
  const pages = Math.max(1, Math.ceil(view.list.length / PAGE_SIZE));
  await ctx.editMessageText(countryListText(view.service.name, view.list.length, page, pages), {
    parse_mode: "Markdown",
    reply_markup: countryListKb(view.list, page, pages, view.service.id),
  });
});

bot.callbackQuery("ctr:search", async (ctx) => {
  awaitingCountrySearch.add(ctx.from.id);
  await ctx.answerCallbackQuery();
  await ctx.reply(countrySearchPromptText, {
    parse_mode: "Markdown",
    reply_markup: countrySearchCancelKb,
  });
});

bot.callbackQuery("ctr:search_cancel", async (ctx) => {
  awaitingCountrySearch.delete(ctx.from.id);
  await ctx.deleteMessage().catch(() => {});
});

bot.callbackQuery("ctr:back_svc", async (ctx) => {
  countryView.delete(ctx.from.id);
  awaitingCountrySearch.delete(ctx.from.id);
  const view = userView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP" });
  const pages = Math.max(1, Math.ceil(view.list.length / PAGE_SIZE));
  view.page = 1;
  await ctx.editMessageText(
    serviceListText(view.list.length, 1, pages, undefined, view.server),
    {
      parse_mode: "Markdown",
      reply_markup: serviceListKb(view.list, 1, pages),
    }
  );
});

bot.callbackQuery("ctr:back_all", async (ctx) => {
  const view = countryView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP", show_alert: true });
  const list = await loadCountryStock(view.server, view.service.id);
  countryView.set(ctx.from.id, { ...view, list, page: 1 });
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  await ctx.editMessageText(countryListText(view.service.name, list.length, 1, pages), {
    parse_mode: "Markdown",
    reply_markup: countryListKb(list, 1, pages, view.service.id),
  });
});

bot.callbackQuery(/^ctr:(\d+):(\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const server =
    countryView.get(ctx.from.id)?.server ?? userView.get(ctx.from.id)?.server ?? "server1";
  await ctx.answerCallbackQuery({ text: "⏳ Memuat operator..." });
  try {
    const services = await loadServices(server);
    const svc = services.find((s) => s.id === svcId);
    if (!svc) return ctx.reply("Layanan tidak ditemukan.");
    const countries = await loadCountries(server);
    const c = countries.find((x) => Number(x.id) === ctrId);
    if (!c) return ctx.reply("Negara tidak ditemukan.");
    const country: CountryItem = { id: Number(c.id), emoji: c.emoji, name: c.name };
    const ops = await getOperators(server, country.id, svc.id);
    const list: OperatorItem[] = ops
      .filter((o) => o.operator_id !== null)
      .map((o) => ({ id: Number(o.operator_id), name: o.local_name ?? o.name }));
    operatorView.set(ctx.from.id, {
      server,
      service: { id: svc.id, name: svc.name },
      country,
      list,
    });
    countryView.set(ctx.from.id, {
      server,
      service: { id: svc.id, name: svc.name },
      list: [country],
      page: 1,
    });
    await safeEdit(
      ctx.editMessageText(operatorListText(svc.name, country.emoji, country.name), {
        parse_mode: "Markdown",
        reply_markup: operatorListKb(list, svc.id, country.id),
      })
    );
  } catch (e) {
    await ctx.reply(`Gagal memuat operator: ${(e as Error).message}`);
  }
});

bot.callbackQuery("opr:back", async (ctx) => {
  const uid = ctx.from.id;
  const pv = priceView.get(uid);
  if (pv) {
    priceView.delete(uid);
    try {
      const ops = await getOperators(pv.server, pv.country.id, pv.service.id);
      const list: OperatorItem[] = ops
        .filter((o) => o.operator_id !== null)
        .map((o) => ({ id: Number(o.operator_id), name: o.local_name ?? o.name }));
      operatorView.set(uid, { server: pv.server, service: pv.service, country: pv.country, list });
      return safeEdit(
        ctx.editMessageText(
          operatorListText(pv.service.name, pv.country.emoji, pv.country.name),
          { parse_mode: "Markdown", reply_markup: operatorListKb(list, pv.service.id, pv.country.id) }
        )
      );
    } catch {}
  }
  operatorView.delete(uid);
  const view = countryView.get(uid);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP", show_alert: true });
  const list = await loadCountryStock(view.server, view.service.id).catch(() => view.list);
  countryView.set(uid, { ...view, list, page: 1 });
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  await ctx.editMessageText(countryListText(view.service.name, list.length, 1, pages), {
    parse_mode: "Markdown",
    reply_markup: countryListKb(list, 1, pages, view.service.id),
  });
});

interface PriceViewState {
  server: string;
  service: ServiceItem;
  country: CountryItem;
  operatorName: string;
  oprId: number | null;
  list: PriceItem[];
  page: number;
}
const priceView = new Map<number, PriceViewState>();

// Kurs USD→IDR untuk server2 (tiger-sms harga mentah USD) — atur di .env
const USD_IDR_RATE = Number(process.env.USD_IDR_RATE || 16500);

async function loadPrices(
  server: string,
  svcId: number,
  ctrId: number,
  oprId: number | null
): Promise<PriceItem[]> {
  const all = await loadProducts(server, svcId);
  const products = filterProducts(server, all, ctrId, oprId);
  let rs: Awaited<ReturnType<typeof getResellerByUserId>> = null;
  if (OWNER_ID != null) {
    try {
      rs = await getResellerByUserId(OWNER_ID);
    } catch {
      rs = null;
    }
  }
  const tiers = await loadTiers(server); // tier dari tb_price_tiers (edit via panel)
  return products
    .filter((p) => p.active && p.available > 0)
    .map((p) => {
      // server2: modal mentah USD → IDR dulu, baru masuk tier & kalkulasi jual
      const modalIdr = server === "server2" ? Math.round(p.price * USD_IDR_RATE) : p.price;
      const calc = calcPrice(modalIdr, tiers);
      const margin = !rs
        ? 0
        : rs.margin_type === "AMOUNT"
          ? rs.margin_amount
          : rs.margin_pct > 0
            ? Math.round((calc.sell * rs.margin_pct) / 100)
            : 0;
      return {
        id: p.id,
        modal: modalIdr,
        sell: calc.sell,
        buyerPrice: calc.sell + margin,
        available: p.available,
      };
    })
    .sort((a, b) => a.sell - b.sell);
}

async function safeEdit(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (!(e as Error).message.includes("message is not modified")) throw e;
  }
}

async function showPricePage(ctx: Context, userId: number) {
  const view = priceView.get(userId);
  if (!view) return;
  const pages = Math.max(1, Math.ceil(view.list.length / PAGE_SIZE));
  await safeEdit(
    ctx.editMessageText(
      priceListText(
        view.service.name,
        view.country.emoji,
        view.country.name,
        view.operatorName,
        view.page,
        pages,
        view.list.length
      ),
      {
        parse_mode: "Markdown",
        reply_markup: priceListKb(view.list, view.page, pages, view.service.id, view.country.id, view.oprId),
      }
    )
  );
}

bot.callbackQuery(/^opr:(\d+):(\d+):(any|\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const oprRaw = ctx.match[3];
  const oprId = oprRaw === "any" ? null : Number(oprRaw);
  const server =
    countryView.get(ctx.from.id)?.server ?? userView.get(ctx.from.id)?.server ?? "server1";
  await ctx.answerCallbackQuery({ text: "⏳ Memuat harga..." });
  try {
    const services = await loadServices(server);
    const svc = services.find((s) => s.id === svcId);
    if (!svc) return ctx.answerCallbackQuery({ text: "Layanan tidak ditemukan", show_alert: true });
    const countries = await loadCountries(server);
    const c = countries.find((x) => Number(x.id) === ctrId);
    if (!c) return ctx.answerCallbackQuery({ text: "Negara tidak ditemukan", show_alert: true });
    const country: CountryItem = { id: Number(c.id), emoji: c.emoji, name: c.name };
    let operatorName = "Semua Operator (Acak)";
    if (oprId != null) {
      const ops = await getOperators(server, country.id, svc.id);
      const op = ops.find((o) => Number(o.operator_id) === oprId);
      operatorName = op ? (op.local_name ?? op.name) : `Operator ${oprId}`;
    }
    const list = await loadPrices(server, svc.id, country.id, oprId);
    priceView.set(ctx.from.id, {
      server,
      service: { id: svc.id, name: svc.name },
      country,
      operatorName,
      oprId,
      list,
      page: 1,
    });
    await showPricePage(ctx, ctx.from.id);
  } catch (e) {
    await ctx.reply(`Gagal memuat harga: ${(e as Error).message}`);
  }
});

bot.callbackQuery(/^plc:page:(\d+)$/, async (ctx) => {
  const page = Number(ctx.match[1]);
  const view = priceView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP", show_alert: true });
  view.page = page;
  await showPricePage(ctx, ctx.from.id);
});

bot.callbackQuery(/^beli:(\d+):(\d+):(any|\d+):(\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const oprRaw = ctx.match[3];
  const oprId = oprRaw === "any" ? null : Number(oprRaw);
  const productId = Number(ctx.match[4]);
  const view = priceView.get(ctx.from.id);
  const item = view?.list.find((p) => p.id === productId);
  if (!view || !item)
    return ctx.answerCallbackQuery({
      text: "Sesi berakhir, buka ulang menu Order OTP",
      show_alert: true,
    });
  await safeEdit(
    ctx.editMessageText(
      buyConfirmText(view.country.emoji, view.country.name, view.service.name, item.available, item.buyerPrice ?? item.sell),
      { reply_markup: buyConfirmKb(svcId, ctrId, oprId, productId) }
    )
  );
});

bot.callbackQuery(/^buy1:(\d+):(\d+):(any|\d+):(\d+)$/, (ctx) =>
  executePurchase(ctx, ctx.match as RegExpMatchArray, 1)
);

bot.callbackQuery(/^buyqty:(\d+):(\d+):(any|\d+):(\d+):(\d+)$/, (ctx) =>
  executePurchase(ctx, ctx.match as RegExpMatchArray, Number(ctx.match[5]))
);

async function executePurchase(
  ctx: Context,
  match: RegExpMatchArray,
  qty: number
): Promise<void> {
  const svcId = Number(match[1]);
  const ctrId = Number(match[2]);
  const oprId = match[3] === "any" ? null : Number(match[3]);
  const productId = Number(match[4]);
  const from = ctx.from!;

  const view = priceView.get(from.id);
  const item = view?.list.find((p) => p.id === productId);
  if (!view || !item) {
    await ctx.answerCallbackQuery({
      text: "Sesi berakhir, buka ulang menu Order OTP",
      show_alert: true,
    });
    return;
  }
  qty = Math.min(item.available, Math.max(1, qty));

  if (!process.env.DATABASE_URL) {
    await ctx.answerCallbackQuery({
      text: "Database belum aktif — hubungi admin",
      show_alert: true,
    });
    return;
  }

  await ctx.answerCallbackQuery({ text: "⏳ Memproses order..." });

  const unitPrice = item.buyerPrice ?? item.sell;
  const total = unitPrice * qty;
  const modalTotal = item.modal * qty;

  let user;
  try {
    user = await getOrCreateUser(from);
  } catch (e) {
    await ctx.reply(`Gagal memuat data user: ${(e as Error).message}`);
    return;
  }

  const have = user.balance;
  if (have < total) {
    await ctx.reply(insufficientBalanceText(total, have), {
      parse_mode: "Markdown",
      reply_markup: backToMenuKb,
    });
    return;
  }

  try {
    const pb = await getProviderBalance(view.server);
    // server2: saldo provider USD → bandingkan setara IDR
    const pbIdr = view.server === "server2" ? pb.balance * USD_IDR_RATE : pb.balance;
    if (pbIdr < modalTotal) {
      await ctx.reply(systemEmptyText(), {
        parse_mode: "Markdown",
        reply_markup: backToMenuKb,
      });
      return;
    }
  } catch {
    // cek saldo provider gagal → lanjut, biar create order yang menentukan
  }

  const batchId = newBatchId();
  const deduct = await changeBalance(
    user.id,
    -total,
    "PURCHASE",
    batchId,
    `Order ${qty}x ${view.service.name} (${view.country.name})`
  );
  if (!deduct.ok) {
    await ctx.reply(insufficientBalanceText(total, have), {
      parse_mode: "Markdown",
      reply_markup: backToMenuKb,
    });
    return;
  }

  let created: Awaited<ReturnType<typeof createOrder>>;
  try {
    created = await createOrder(view.server, item.id, qty, batchId);
  } catch (e) {
    const err = e as Error & { code?: string };
    await changeBalance(
      user.id,
      total,
      "REFUND",
      batchId,
      `Refund order gagal: ${err.message}`
    );
    const text =
      err.code === "INSUFFICIENT_BALANCE" ? systemEmptyText() : orderFailedText(err.message);
    await ctx.reply(text, { parse_mode: "Markdown", reply_markup: backToMenuKb });
    return;
  }

  if (created.orders.length === 0) {
    await changeBalance(user.id, total, "REFUND", batchId, "Refund: provider tidak memberi nomor");
    await ctx.reply(orderFailedText("Tidak ada nomor tersedia saat ini."), {
      parse_mode: "Markdown",
      reply_markup: backToMenuKb,
    });
    return;
  }

  const gotTotal = created.orders.length * unitPrice;
  const refundFailed = total - gotTotal;
  if (refundFailed > 0) {
    await changeBalance(user.id, refundFailed, "REFUND", batchId, `Refund ${created.failedCount} nomor gagal`);
  }

  let balanceAfter = have;
  let idx = 0;
  for (const o of created.orders) {
    idx += 1;
    balanceAfter -= unitPrice;
    const dbId = await insertOrder(
      batchId,
      {
        userId: user.id,
        server: view.server,
        providerOrderId: o.id,
        productId: o.product_id,
        serviceId: svcId,
        serviceName: view.service.name,
        countryId: ctrId,
        countryName: view.country.name,
        countryEmoji: view.country.emoji,
        operatorId: oprId,
        operatorName: view.operatorName,
        phoneNumber: o.phone_number,
        // server1: amount provider sudah IDR; server2: mentah USD → IDR (kurs)
        priceModal:
          view.server === "server2" ? Math.round(o.amount * USD_IDR_RATE) : o.amount,
        priceSell: item.sell,
        priceReseller: OWNER_ID != null ? unitPrice : null,
        status: o.status === "ACTIVE" ? "ACTIVE" : "PENDING",
        expiresAt: o.expires_at,
      },
      undefined,
      OWNER_ID
    );
    // Kirim kartu dengan tombol Cancel langsung (dbId sudah tersedia)
    const cardFields = {
      serviceName: view.service.name,
      countryEmoji: view.country.emoji,
      countryName: view.country.name,
      phone: o.phone_number,
      priceSell: unitPrice,
      balanceAfter,
      expiresAt: o.expires_at,
      status: "ACTIVE" as const,
    };
    let msg: { chat: { id: number }; message_id: number };
    try {
      msg = await ctx.replyWithRichMessage(
        { html: orderCardRichHtml(cardFields) },
        { reply_markup: orderCardKb(dbId, "ACTIVE") }
      );
    } catch (e) {
      console.warn("[rich] reply kartu OTP rich gagal, fallback markdown:", (e as Error).message);
      msg = await ctx.reply(orderCardText({ idx, ...cardFields }), {
        parse_mode: "Markdown",
        reply_markup: orderCardKb(dbId, "ACTIVE"),
      });
    }
    // Simpan chat_id & message_id ke DB agar poller bisa update kartu
    await import("./db/index.js").then(({ qExec }) =>
      qExec("UPDATE tb_orders SET chat_id = ?, message_id = ? WHERE id = ?", [
        msg.chat.id, msg.message_id, dbId,
      ])
    );
  }

  console.log(
    `[order] batch=${batchId} user=${user.id} qty=${created.orders.length} total=${gotTotal} provider_ids=${created.orders.map((o) => o.id).join(",")}`
  );
}

bot.callbackQuery(/^buyn:(\d+):(\d+):(any|\d+):(\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const oprId = ctx.match[3] === "any" ? null : Number(ctx.match[3]);
  const productId = Number(ctx.match[4]);
  const view = priceView.get(ctx.from.id);
  const item = view?.list.find((p) => p.id === productId);
  if (!view || !item)
    return ctx.answerCallbackQuery({
      text: "Sesi berakhir, buka ulang menu Order OTP",
      show_alert: true,
    });
  await safeEdit(
    ctx.editMessageText(
      buyManyText(view.country.emoji, view.country.name, view.service.name, item.available, item.buyerPrice ?? item.sell, 1),
      { reply_markup: buyManyKb(svcId, ctrId, oprId, productId, 1, item.available) }
    )
  );
});

bot.callbackQuery(/^qty:(\d+):(\d+):(any|\d+):(\d+):(\d+):(dec|inc)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const oprId = ctx.match[3] === "any" ? null : Number(ctx.match[3]);
  const productId = Number(ctx.match[4]);
  const cur = Number(ctx.match[5]);
  const action = ctx.match[6];
  const view = priceView.get(ctx.from.id);
  const item = view?.list.find((p) => p.id === productId);
  if (!view || !item)
    return ctx.answerCallbackQuery({
      text: "Sesi berakhir, buka ulang menu Order OTP",
      show_alert: true,
    });
  const qty = Math.min(item.available, Math.max(1, action === "inc" ? cur + 1 : cur - 1));
  await safeEdit(
    ctx.editMessageText(
      buyManyText(view.country.emoji, view.country.name, view.service.name, item.available, item.buyerPrice ?? item.sell, qty),
      { reply_markup: buyManyKb(svcId, ctrId, oprId, productId, qty, item.available) }
    )
  );
});

bot.callbackQuery(/^buyconf:(\d+):(\d+):(any|\d+):(\d+)$/, async (ctx) => {
  const svcId = Number(ctx.match[1]);
  const ctrId = Number(ctx.match[2]);
  const oprId = ctx.match[3] === "any" ? null : Number(ctx.match[3]);
  const productId = Number(ctx.match[4]);
  const view = priceView.get(ctx.from.id);
  const item = view?.list.find((p) => p.id === productId);
  if (!view || !item)
    return ctx.answerCallbackQuery({
      text: "Sesi berakhir, buka ulang menu Order OTP",
      show_alert: true,
    });
  await safeEdit(
    ctx.editMessageText(
      buyConfirmText(view.country.emoji, view.country.name, view.service.name, item.available, item.buyerPrice ?? item.sell),
      { reply_markup: buyConfirmKb(svcId, ctrId, oprId, productId) }
    )
  );
});

bot.callbackQuery("buy:back", async (ctx) => {
  const view = priceView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP", show_alert: true });
  await showPricePage(ctx, ctx.from.id);
});

const awaitingDepCustom = new Set<number>();
const depState = new Map<number, { nominal: number }>();

bot.callbackQuery("deposit", async (ctx) => {
  if (!process.env.DATABASE_URL)
    return ctx.answerCallbackQuery({ text: "Database belum aktif — hubungi admin", show_alert: true });
  await ctx.answerCallbackQuery();
  return ctx.editMessageText(depositNominalText, {
    parse_mode: "Markdown",
    reply_markup: depositNominalKb(),
  });
});

bot.callbackQuery(/^dep:(\d+)$/, async (ctx) => {
  const nominal = Number(ctx.match[1]);
  if (nominal < DEPOSIT_MIN || nominal > DEPOSIT_MAX)
    return ctx.answerCallbackQuery({ text: "Nominal di luar batas", show_alert: true });
  depState.set(ctx.from.id, { nominal });
  await ctx.answerCallbackQuery();
  const provs = await enabledQrProviders();
  return ctx.editMessageText(depositMethodText(nominal, provs.length > 0), {
    parse_mode: "Markdown",
    reply_markup: depositMethodKb(provs),
  });
});

bot.callbackQuery("dep:custom", async (ctx) => {
  awaitingDepCustom.add(ctx.from.id);
  await ctx.answerCallbackQuery();
  return ctx.editMessageText(depositCustomText, {
    parse_mode: "Markdown",
    reply_markup: new InlineKeyboard().text("🔙 Kembali", "dep:list"),
  });
});

bot.callbackQuery("dep:list", async (ctx) => {
  await ctx.answerCallbackQuery();
  return ctx.editMessageText(depositNominalText, {
    parse_mode: "Markdown",
    reply_markup: depositNominalKb(),
  });
});

bot.callbackQuery("dep:back", async (ctx) => {
  const st = depState.get(ctx.from.id);
  await ctx.answerCallbackQuery();
  if (st) return ctx.editMessageText(depositNominalText, {
    parse_mode: "Markdown",
    reply_markup: depositNominalKb(),
  });
  return editMenu(ctx, ctx.from);
});

bot.callbackQuery(/^dep:pay(?::([\w-]+))?$/, async (ctx) => {
  const st = depState.get(ctx.from.id);
  if (!st) return ctx.answerCallbackQuery({ text: "Sesi berakhir, pilih nominal ulang", show_alert: true });
  // Provider dipilih dari tombol (tb_provider) — default provider aktif pertama
  const reqCode = ctx.match[1] ?? null;
  const provs = await enabledQrProviders();
  const p = reqCode ? provs.find((x) => x.code === reqCode) : provs[0];
  if (!p)
    return ctx.answerCallbackQuery({ text: "⚠️ QRIS sedang maintenance — metode tidak tersedia", show_alert: true });
  const pg = getPgAdapterFor(p.code);
  if (!pg)
    return ctx.answerCallbackQuery({ text: `⚠️ QRIS ${p.name} sedang maintenance — backend belum terpasang`, show_alert: true });
  const cfgErr = pg.configError();
  if (cfgErr)
    return ctx.answerCallbackQuery({ text: `⚠️ QRIS ${p.name} sedang maintenance: ${cfgErr}`, show_alert: true });
  await ctx.answerCallbackQuery({ text: "⏳ Membuat QRIS..." });

  const from = ctx.from;
  let user;
  try {
    user = await getOrCreateUser(from);
  } catch (e) {
    return ctx.reply(`Gagal: ${(e as Error).message}`);
  }

  // Fee deposit: on/off via DEPOSIT_FEE di .env (default aktif; "off"/"0" = tanpa fee)
  const feeEnv = (process.env.DEPOSIT_FEE ?? "").trim().toLowerCase();
  const feeOn = feeEnv !== "off" && feeEnv !== "0" && feeEnv !== "false";
  const uniqueCode = feeOn ? Math.floor(Math.random() * 200) + 1 : 0;
  const totalBayar = st.nominal + uniqueCode;
  const merchantRef = `DEP-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1000)}`;

  let inv;
  try {
    inv = await pg.createInvoice({
      displayRef: merchantRef,
      amount: totalBayar,
      telegramId: from.id,
      customerName: from.first_name || from.username || "Pengguna",
      description: `Deposit Nokos ${merchantRef} (nominal Rp ${st.nominal.toLocaleString("id-ID")})`,
      expiresInMin: DEPOSIT_EXPIRE_MIN,
    });
  } catch (e) {
    return ctx.reply(`Gagal membuat invoice: ${(e as Error).message}`);
  }

  const dbId = await insertDeposit({
    userId: user.id,
    amount: st.nominal,
    uniqueCode,
    externalId: inv.ref,
    ownerId: OWNER_ID,
  });

  const expiredWib = inv.expiresAt.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour12: false,
  });

  const caption = depositCreatedText({
    orderId: merchantRef,
    method: "QRIS",
    totalBayar: inv.amount || totalBayar,
    nominal: st.nominal,
    uniqueCode,
    status: "Menunggu Pembayaran",
    expiredWib,
  });

  const photo = await qrPhotoSource(inv);
  const waitKb = !photo && inv.link
    ? new InlineKeyboard().url("🔗 Buka Halaman Bayar", inv.link).row().text("🔴 Batalkan Deposit", "dep:cancel")
    : depositWaitKb;
  let msg;
  if (photo) {
    msg = await ctx
      .replyWithPhoto(photo, {
        caption,
        parse_mode: "Markdown",
        reply_markup: waitKb,
      })
      .catch(async () => {
        const m = await ctx.reply(caption, { parse_mode: "Markdown", reply_markup: waitKb });
        return m;
      });
  } else {
    msg = await ctx.reply(caption, { parse_mode: "Markdown", reply_markup: waitKb });
  }
  await setDepositMessage(dbId, msg.chat.id, msg.message_id);
  console.log(`[deposit] id=${dbId} ref=${inv.ref} pg=${pg.name} nominal=${st.nominal} total=${totalBayar}`);
});

bot.callbackQuery("dep:cancel", async (ctx) => {
  const d = await q1<DbDeposit>("SELECT * FROM tb_deposits WHERE chat_id = ? AND message_id = ? AND status = 'PENDING'", [
    ctx.chat?.id ?? -1,
    ctx.callbackQuery.message?.message_id ?? -1,
  ]);
  if (d) await markDeposit(d.id, "EXPIRED");

  const text = depositStatusText("CANCELED");
  // Kartu deposit berupa foto — QR harus HAPUS saat sesi selesai.
  // Hapus pesan dulu; fallback edit caption/teks bila penghapusan gagal.
  let deleted = false;
  let ok = true;
  try {
    await ctx.deleteMessage();
    deleted = true;
  } catch {
    try {
      await ctx.editMessageCaption({ caption: text, parse_mode: "Markdown", reply_markup: backToMenuKb });
    } catch {
      try {
        await ctx.editMessageText(text, { parse_mode: "Markdown", reply_markup: backToMenuKb });
      } catch {
        ok = false;
      }
    }
  }
  if (deleted) {
    await ctx.reply(text, { parse_mode: "Markdown", reply_markup: backToMenuKb }).catch(() => {});
  }

  if (d) {
    await ctx.answerCallbackQuery({ text: "🔴 Deposit dibatalkan" });
    console.log(`[deposit] id=${d.id} dibatalkan user`);
  } else {
    await ctx.answerCallbackQuery({
      text: ok ? "Deposit ini sudah tidak aktif" : "Gagal memperbarui pesan",
      show_alert: !ok,
    });
  }
});

bot.on("message:text", async (ctx) => {
  const id = ctx.from.id;

  // ── Alur beli SMM (ketik biasa): target → jumlah → ringkasan ────────
  const sb = suntikBuy.get(id);
  if (sb && (sb.stage === "target" || sb.stage === "qty")) {
    const txt = ctx.message.text.trim();
    const kb = suntikPromptKb(sb.platform, sb.catIdx, sb.svcId);
    if (sb.stage === "target") {
      // Validasi ringan target sesuai platform.
      if (txt.length < 5 || txt.length > 300) {
        await ctx.reply("⚠️ Target tidak valid (5–300 karakter). Kirim ulang.", { reply_markup: kb });
        return;
      }
      sb.target = txt;
      sb.stage = "qty";
      return replyRichOrText(
        ctx,
        suntikQtyPromptRichHtml({ target: txt, sell: sb.sell, min: sb.min, max: sb.max }),
        suntikQtyPromptText({ target: txt, sell: sb.sell, min: sb.min, max: sb.max }),
        kb
      );
    }
    // Tahap JUMLAH — wajib dalam batas min/max layanan.
    const qty = Number(txt.replace(/[^\d]/g, ""));
    if (!Number.isInteger(qty) || qty < sb.min || qty > sb.max) {
      await ctx.reply(
        `⚠️ Jumlah harus angka ${sb.min.toLocaleString("id-ID")} – ${sb.max.toLocaleString("id-ID")}. Kirim ulang.`,
        { reply_markup: kb }
      );
      return;
    }
    const price = Math.ceil((sb.sell * qty) / 1000);
    sb.stage = "summary"; // state dipertahankan sampai Bayar/Batal
    sb.qty = qty;
    sb.price = price;
    return replyRichOrText(
      ctx,
      suntikSummaryRichHtml({ name: sb.name, sell: sb.sell, target: sb.target ?? "-", qty, price }),
      suntikSummaryText({ name: sb.name, sell: sb.sell, target: sb.target ?? "-", qty, price }),
      suntikSummaryKb()
    );
  }

  if (awaitingResellerToken.has(id)) {
    await handleResellerToken(ctx, ctx.message.text);
    return;
  }

  if (awaitingMargin.has(id)) {
    const type = awaitingMargin.get(id)!;
    if (type === "PCT") {
      const pct = Number(ctx.message.text.trim().replace("%", ""));
      if (!Number.isInteger(pct) || pct < 5) {
        await ctx.reply("⚠️ Persen harus angka bulat minimal 5 (contoh: 10). Kirim ulang.", {
          reply_markup: resellerBackKb,
        });
        return;
      }
      awaitingMargin.delete(id);
      try {
        await updateResellerMargin(id, "PCT", pct);
        await ctx.reply(`✅ Margin diatur ke ${pct}%.`);
        const v = await getResellerView(id);
        if (v)
          await ctx.reply(v.panelText, { parse_mode: "Markdown", reply_markup: resellerPanelKb });
      } catch (e) {
        await ctx.reply(`Gagal menyimpan margin: ${(e as Error).message}`);
      }
      return;
    }
    const amt = Number(ctx.message.text.replace(/[^\d]/g, ""));
    if (!Number.isInteger(amt) || amt < 0 || amt > 10_000_000) {
      await ctx.reply("⚠️ Nominal harus angka 0–10.000.000 (contoh: 1500). Kirim ulang.", {
        reply_markup: resellerBackKb,
      });
      return;
    }
    awaitingMargin.delete(id);
    try {
      await updateResellerMargin(id, "AMOUNT", amt);
      await ctx.reply(
        `✅ Margin diatur ke Rp ${amt.toLocaleString("id-ID")} / nomor.`
      );
      const v = await getResellerView(id);
      if (v)
        await ctx.reply(v.panelText, { parse_mode: "Markdown", reply_markup: resellerPanelKb });
    } catch (e) {
      await ctx.reply(`Gagal menyimpan margin: ${(e as Error).message}`);
    }
    return;
  }

  if (awaitingCs.has(id)) {
    const contact = ctx.message.text.trim();
    if (contact.length < 3 || contact.length > 64) {
      await ctx.reply("⚠️ Kontak CS minimal 3 dan maksimal 64 karakter. Kirim ulang.", {
        reply_markup: backToMenuKb,
      });
      return;
    }
    awaitingCs.delete(id);
    try {
      await updateResellerCs(id, contact);
      await ctx.reply("✅ Contact CS disimpan. Bot akan menyala otomatis bila sebelumnya belum aktif.");
      const v = await getResellerView(id);
      if (v)
        await ctx.reply(v.panelText, { parse_mode: "Markdown", reply_markup: resellerPanelKb });
    } catch (e) {
      await ctx.reply(`Gagal menyimpan Contact CS: ${(e as Error).message}`);
    }
    return;
  }

  if (awaitingWdPaymentMethod.has(id)) {
    awaitingWdPaymentMethod.delete(id);
    const method = ctx.message.text.trim();
    if (method.length < 2 || method.length > 32) {
      await ctx.reply("⚠️ Nama metode tidak valid. Contoh: `BCA`, `GoPay`. Kirim ulang.", { parse_mode: "Markdown", reply_markup: resellerBackKb });
      return;
    }
    awaitingWdPaymentInfo.set(id, method);
    await ctx.reply(wdSetPaymentInfoText(method), { parse_mode: "Markdown", reply_markup: resellerBackKb });
    return;
  }

  if (awaitingWdPaymentInfo.has(id)) {
    const method = awaitingWdPaymentInfo.get(id)!;
    awaitingWdPaymentInfo.delete(id);
    const info = ctx.message.text.trim();
    if (info.length < 3 || info.length > 64) {
      await ctx.reply("⚠️ Nomor rekening tidak valid (3-64 karakter). Kirim ulang.", { reply_markup: resellerBackKb });
      return;
    }
    await updateResellerPayment(id, method, info);
    await ctx.reply(`✅ Rekening disimpan: *${method}* — ${info}`, { parse_mode: "Markdown" });
    const r = await getResellerByTelegram(id);
    if (r) {
      awaitingWdAmount.add(id);
      await ctx.reply(wdRequestText(r.saldo_margin, method, info, WITHDRAW_MIN), { parse_mode: "Markdown", reply_markup: wdRequestKb });
    }
    return;
  }

  if (awaitingWdAmount.has(id)) {
    const amount = Number(ctx.message.text.replace(/[^\d]/g, ""));
    const r = await getResellerByTelegram(id);
    if (!r) {
      awaitingWdAmount.delete(id);
      return;
    }
    if (!amount || amount <= 0) {
      await ctx.reply("⚠️ Nominal tidak valid. Kirim angka, contoh: `50000`.", { parse_mode: "Markdown", reply_markup: resellerBackKb });
      return; // state tetap aktif → user boleh ulangi input
    }
    if (amount < WITHDRAW_MIN) {
      await ctx.reply(
        `⚠️ Minimal withdraw Rp ${WITHDRAW_MIN.toLocaleString("id-ID")}.`,
        { reply_markup: resellerBackKb }
      );
      return; // state tetap aktif → user boleh ulangi input
    }
    if (amount > r.saldo_margin) {
      await ctx.reply(`⚠️ Saldo margin tidak cukup (Rp ${r.saldo_margin.toLocaleString("id-ID")}).`, { reply_markup: resellerBackKb });
      return; // state tetap aktif → user boleh ulangi input
    }
    if (!r.payment_method || !r.payment_info) {
      await ctx.reply("⚠️ Atur rekening tujuan dulu.", { reply_markup: wdRequestKb });
      return; // state tetap aktif → setelah atur rekening, langsung lanjut
    }
    awaitingWdAmount.delete(id); // nominal lolos semua validasi → keluar dari mode input
    await ctx.reply(wdConfirmText(amount, r.payment_method, r.payment_info), { parse_mode: "Markdown", reply_markup: wdConfirmKb(amount) });
    return;
  }

  if (awaitingDepCustom.has(id)) {
    awaitingDepCustom.delete(id);
    const n = Number(ctx.message.text.replace(/[^\d]/g, ""));
    if (!n || n < DEPOSIT_MIN || n > DEPOSIT_MAX) {
      await ctx.reply(
        `⚠️ Nominal minimal Rp ${DEPOSIT_MIN.toLocaleString("id-ID")} dan maksimal Rp ${DEPOSIT_MAX.toLocaleString("id-ID")}.`,
        { reply_markup: depositNominalKb() }
      );
      return;
    }
    depState.set(id, { nominal: n });
    const provs = await enabledQrProviders();
    await ctx.reply(depositMethodText(n, provs.length > 0), {
      parse_mode: "Markdown",
      reply_markup: depositMethodKb(provs),
    });
    return;
  }

  if (awaitingCountrySearch.has(id)) {
    awaitingCountrySearch.delete(id);
    const q = ctx.message.text.trim();
    if (!q) return;
    const view = countryView.get(id);
    if (!view) return ctx.reply("Buka ulang menu Order OTP.");
    const list = view.list.filter((c) =>
      c.name.toLowerCase().includes(q.toLowerCase())
    );
    await ctx.reply(searchResultText(q, list.length), {
      parse_mode: "Markdown",
      reply_markup: countrySearchResultKb(list, view.service.id),
    });
    return;
  }

  if (!awaitingSearch.has(id)) return;
  awaitingSearch.delete(id);
  const q = ctx.message.text.trim();
  if (!q) return;
  const all = await loadServices(userView.get(id)?.server ?? "server1");
  const list = all
    .filter((s) => s.name.toLowerCase().includes(q.toLowerCase()))
    .map((s) => ({ id: s.id, name: s.name }));
  await ctx.reply(searchResultText(q, list.length), {
    parse_mode: "Markdown",
    reply_markup: searchResultKb(list),
  });
});

bot.callbackQuery("svc:back_all", async (ctx) => {
  const view = userView.get(ctx.from.id);
  if (!view) return ctx.answerCallbackQuery({ text: "Buka ulang menu Order OTP" });
  view.list = orderServiceList(
    (await loadServices(view.server)).map((s) => ({ id: s.id, name: s.name })),
    view.server === "server2" ? "tigersms" : undefined
  );
  view.page = 1;
  view.query = undefined;
  await ctx
    .editMessageText(
      serviceListText(
        view.list.length,
        1,
        Math.max(1, Math.ceil(view.list.length / PAGE_SIZE)),
        undefined,
        view.server
      ),
      {
        parse_mode: "Markdown",
        reply_markup: serviceListKb(view.list, 1, Math.max(1, Math.ceil(view.list.length / PAGE_SIZE))),
      }
    )
    .catch(() => {});
});

bot.callbackQuery(/^ocancel:(\d+)$/, async (ctx) => {
  const id = Number(ctx.match[1]);
  await ctx.answerCallbackQuery();
  const r = await cancelOrderHandler(id);
  if (!r.ok)
    await ctx.reply(r.reason ?? "Gagal cancel order").catch(() => {});
});

bot.callbackQuery(/^ofinish:(\d+)$/, async (ctx) => {
  const id = Number(ctx.match[1]);
  await ctx.answerCallbackQuery();
  const r = await finishOrderHandler(id);
  if (!r.ok)
    await ctx.reply(r.reason ?? "Gagal menyelesaikan order").catch(() => {});
});

async function orderHistoryView(userId: number, page: number) {
  const [otpTotal, smmTotal, otpByStatus, smmByStatus] = await Promise.all([
    countUserOrders(userId, OWNER_ID),
    countUserSmmOrders(userId),
    countUserOrdersByStatus(userId, OWNER_ID),
    countUserSmmByStatus(userId),
  ]);
  const total = otpTotal + smmTotal;
  if (!total)
    return {
      text: "📭 *HISTORY ORDER*\n\nBelum ada order.",
      html: "<p>📭 <b>HISTORY ORDER</b></p>\n<blockquote>Belum ada order.</blockquote>",
      kb: backMenu,
    };
  const totalPages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  page = Math.min(Math.max(1, page), totalPages);
  const offset = (page - 1) * HISTORY_PAGE_SIZE;

  // Merge 2 tabel (OTP + suntik) → urut waktu terbaru.
  // Ambil offset+size dari masing-masing, gabung, lalu potong halaman ini.
  const fetchN = offset + HISTORY_PAGE_SIZE;
  const [otpRows, smmRows] = await Promise.all([
    getUserOrdersPaged(userId, fetchN, 0, OWNER_ID),
    getUserSmmOrdersPaged(userId, fetchN, 0),
  ]);

  type Merged =
    | { kind: "otp"; at: string; o: (typeof otpRows)[number] }
    | { kind: "smm"; at: string; o: (typeof smmRows)[number] };
  const merged: Merged[] = [
    ...otpRows.map((o) => ({ kind: "otp" as const, at: o.created_at, o })),
    ...smmRows.map((o) => ({ kind: "smm" as const, at: o.created_at, o })),
  ].sort((a, b) => (a.at === b.at ? b.kind === "smm" ? 1 : -1 : a.at < b.at ? 1 : -1));

  const pageRows = merged.slice(offset, offset + HISTORY_PAGE_SIZE);
  const texts: string[] = [];
  const cards: string[] = [];
  for (const m of pageRows) {
    if (m.kind === "otp") {
      const o = m.o;
      const fields = {
        serviceName: o.service_name,
        phone: o.phone_number,
        priceSell: o.price_reseller ?? o.price_sell,
        status: o.status,
        otpCode: o.otp_code,
        createdAt: o.created_at,
      };
      texts.push(historyOrderText({ idx: 0, ...fields }));
      cards.push(historyOrderRichHtml(fields));
      continue;
    }
    const o = m.o;
    // Jumlah yang masuk: Completed = penuh; Partial = qty − sisa;
    // masih berjalan (SENT) → pakai `remains` dari provider bila ada.
    let delivered: number | null = null;
    if (o.status === "COMPLETED") delivered = o.quantity;
    else if (o.status === "PARTIAL" || o.status === "SENT") {
      const rem = Number(o.remains);
      delivered = Number.isFinite(rem) && o.remains != null
        ? Math.max(0, o.quantity - Math.min(rem, o.quantity))
        : null;
    }
    const fields = {
      serviceName: o.service_name,
      target: o.target,
      quantity: o.quantity,
      priceSell: o.price_sell,
      status: o.status,
      bz_status: o.bz_status,
      refunded: o.refunded,
      delivered,
      createdAt: o.created_at,
    };
    texts.push(historySmmOrderText({ idx: o.id, ...fields }));
    cards.push(historySmmOrderRichHtml(fields));
  }
  return {
    text: `📋 *HISTORY ORDER*\n\n${texts.join("\n\n")}`,
    html: orderHistoryRichHtml({
      page,
      totalPages,
      total,
      summary: historySummary(otpByStatus, smmByStatus),
      cards,
    }),
    kb: historyOrderKb(page, totalPages),
  };
}

async function showOrderHistory(ctx: Context, page: number): Promise<void> {
  if (!ctx.from) return;
  const user = await getOrCreateUser(ctx.from);
  const v = await orderHistoryView(user.id, page);
  try {
    await ctx.editMessageText({ html: v.html }, { reply_markup: v.kb });
    return;
  } catch (e) {
    console.warn("[rich] edit history rich gagal, fallback markdown:", (e as Error).message);
  }
  await ctx.editMessageText(v.text, {
    parse_mode: "Markdown",
    reply_markup: v.kb,
  });
}

bot.callbackQuery("hist_order", async (ctx) => {
  if (!process.env.DATABASE_URL)
    return ctx.answerCallbackQuery({ text: "Database belum aktif", show_alert: true });
  await ctx.answerCallbackQuery();
  try {
    await showOrderHistory(ctx, 1);
  } catch (e) {
    console.error("[hist] gagal:", (e as Error).message);
  }
});

bot.callbackQuery(/^hist:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  try {
    await showOrderHistory(ctx, Number(ctx.match[1]));
  } catch (e) {
    console.error("[hist] gagal:", (e as Error).message);
  }
});

bot.callbackQuery("hist:p", (ctx) => ctx.answerCallbackQuery());

async function depositHistoryView(userId: number, page: number) {
  const [total, byStatus, totalMasuk] = await Promise.all([
    countUserDeposits(userId, OWNER_ID),
    countUserDepositsByStatus(userId, OWNER_ID),
    sumUserDepositsByStatus(userId, OWNER_ID, "PAID"),
  ]);
  if (!total)
    return {
      text: "💳 *HISTORY DEPOSIT*\n\nBelum ada deposit.",
      html: "<p>💳 <b>HISTORY DEPOSIT</b></p>\n<blockquote>Belum ada deposit.</blockquote>",
      kb: backMenu,
    };
  const totalPages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  page = Math.min(Math.max(1, page), totalPages);
  const offset = (page - 1) * HISTORY_PAGE_SIZE;
  const rows = await getUserDepositsPaged(userId, HISTORY_PAGE_SIZE, offset, OWNER_ID);
  const texts: string[] = [];
  const cards: string[] = [];
  for (const d of rows) {
    const fields = {
      amount: d.amount,
      externalId: d.external_id,
      status: d.status,
      createdAt: d.created_at,
    };
    texts.push(historyDepositText({ idx: 0, ...fields }));
    cards.push(historyDepositRichHtml(fields));
  }
  return {
    text: `💷 *HISTORY DEPOSIT*\n\n${texts.join("\n\n")}`,
    html: depositHistoryRichHtml({
      page,
      totalPages,
      total,
      totalMasuk,
      summary: depositSummary(byStatus),
      cards,
    }),
    kb: historyDepositKb(page, totalPages),
  };
}

async function showDepositHistory(ctx: Context, page: number): Promise<void> {
  if (!ctx.from) return;
  const user = await getOrCreateUser(ctx.from);
  const v = await depositHistoryView(user.id, page);
  try {
    await ctx.editMessageText({ html: v.html }, { reply_markup: v.kb });
    return;
  } catch (e) {
    console.warn("[rich] edit deposit rich gagal, fallback markdown:", (e as Error).message);
  }
  await ctx.editMessageText(v.text, {
    parse_mode: "Markdown",
    reply_markup: v.kb,
  });
}

bot.callbackQuery("hist_deposit", async (ctx) => {
  if (!process.env.DATABASE_URL)
    return ctx.answerCallbackQuery({ text: "Database belum aktif", show_alert: true });
  await ctx.answerCallbackQuery();
  try {
    await showDepositHistory(ctx, 1);
  } catch (e) {
    console.error("[hdep] gagal:", (e as Error).message);
  }
});

bot.callbackQuery(/^hdep:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  try {
    await showDepositHistory(ctx, Number(ctx.match[1]));
  } catch (e) {
    console.error("[hdep] gagal:", (e as Error).message);
  }
});

bot.callbackQuery("hdep:p", (ctx) => ctx.answerCallbackQuery());

bot.callbackQuery("back_menu", async (ctx) => {
  clearResellerInput(ctx.from.id);
  suntikBuy.delete(ctx.from.id);
  return editMenu(ctx, ctx.from);
});

bot.on("callback_query:data", async (ctx) => {
  if (["help", "back_menu"].includes(ctx.callbackQuery.data)) return;
  await ctx.answerCallbackQuery({ text: "Menu belum aktif" });
});

bot.catch((err) => console.error(err.error));

if (process.env.DATABASE_URL) {
  const { migrate } = await import("./db/migrate.js");
  migrate().catch((e) => console.error("[db] migrate gagal:", e.message));
} else {
  console.warn("[db] DATABASE_URL kosong — skip migrate, mode tanpa DB");
}

void bot.api
  .setMyCommands([
    { command: "start", description: "Mulai bot & menu utama" },
    { command: "menu", description: "Menu utama" },
    { command: "order", description: "Order nomor OTP" },
    { command: "deposit", description: "Isi saldo deposit" },
    { command: "history", description: "Histori order" },
    { command: "hisdeposit", description: "Histori deposit" },
    { command: "help", description: "Cara penggunaan" },
  ])
  .then(() => console.log("[cmd] shortcut menu terpasang"))
  .catch((e) => console.error("[cmd] setMyCommands gagal:", e.message));

// Re-alert order yang masih antri (WAITING_FUNDS) saat bot start —
// kartu lama bisa saja mati (dikirim bot salah / pesan hilang).
async function resendWaitingAlerts(): Promise<void> {
  if (!process.env.OWNER_ALERT_CHANNEL_ID?.trim()) return;
  try {
    const rows = await getWaitingFundsOrders(50);
    for (const o of rows) {
      const u = await q1<{ username: string | null; first_name: string | null }>(
        "SELECT username, first_name FROM tb_users WHERE id = ?",
        [o.user_id]
      );
      await notifySmmWaitingFunds(bot, {
        id: o.id,
        service_name: o.service_name,
        quantity: Number(o.quantity),
        price_sell: o.price_sell,
        price_modal: o.price_modal,
        balanceProvider: (await bzBalance().catch(() => null)) ?? undefined,
        user: { firstName: u?.first_name ?? null, username: u?.username ?? null },
      });
    }
    if (rows.length) console.log(`[smm] ${rows.length} order antri → alert dikirim ulang`);
  } catch (e) {
    console.warn("[smm] re-alert antrian gagal:", (e as Error).message);
  }
}

void warmup();
void resendWaitingAlerts();
startPoller(bot, OWNER_ID); // owner wajib diisi: bot utama → owner_id IS NULL, bot reseller → owner_id sendiri

// Poller status order suntik (SMM) — aman dijalankan di beberapa instance:
// transisi status atomik (hanya 1 yang menang) + refund anti ganda.
void pollSmm();
setInterval(() => void pollSmm(), SMM_POLL_MS);

// Heartbeat untuk panel (hanya bot utama): status hidup + status GoPay tiap 60 detik.
// GoPay hanya diping bila ada deposit PENDING (tanpa itu feed tidak dibaca → tanpa side-effect OTP).
if (OWNER_ID == null && process.env.DATABASE_URL) {
  const hb = async () => {
    try {
      await setSetting("bot_heartbeat", new Date().toISOString());
      if (process.env.PG_PROVIDER === "gopayqris") {
        const r = await q1<{ c: number }>(
          "SELECT COUNT(*) AS c FROM tb_deposits WHERE status='PENDING'"
        );
        if ((r?.c ?? 0) > 0) {
          const h = await gopayHealth();
          await setSetting("gopay_status", JSON.stringify(h));
        }
      }
    } catch {}
  };
  void hb();
  setInterval(() => void hb(), 60_000);
}
bot.start();


