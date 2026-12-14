// Katalog SMM — filter layanan buzzerpanel sesuai pilihan admin.
// Platform = daftar TETAP di kode (bebas tampil apa saja di bot);
// kategori = nama persis kolom `category` di API buzzerpanel.
//
// Data services (33rb baris) diambil dari API lalu di-cache — jangan berulang.

import { bzServices, type BzService } from "./client.js";
import { getSetting } from "../../db/settings.js";

// ── Konfigurasi platform → kategori ───────────────────────────────────
// key   = nama ASLI kolom `category` di API (wajib persis — dipakai query)
// label = nama yang TAMPIL di tombol/teks bot (bebas, boleh dipendekkan/emoji)
//         bila label kosong → tampil pakai key
// featured = ID layanan pilihan admin (hardcode) → di PALING BAWAH
// limit    = jumlah layanan hasil fetch yang tampil (urutan asli API).

export interface CategoryCfg {
  label?: string; // nama tampilan (opsional)
  featured?: number[]; // id layanan unggulan — tampil di bawah, urut sesuai daftar
  limit?: number; // default = DEFAULT_LIMIT
}

/** Item kategori untuk tombol/tampilan bot. */
export interface CategoryItem {
  key: string; // nama asli di API — jangan diubah
  label: string; // nama tampil
}

export const PLATFORMS: Record<
  string,
  { label: string; emoji: string; targetHint: string; categories: Record<string, CategoryCfg> }
> = {
  instagram: {
    label: "Instagram",
    emoji: "",
    targetHint:
      "• Instagram: `@username` atau link post `https://www.instagram.com/p/xxxx`",
    categories: {
      //Contoh: label tampil + featured + limit
      // "Instagram Followers Indonesia": { label: "🇲🇨 Followers Indonesia", featured: [39632], limit: 6 },
      "Instagram Followers Indonesia": {limit: 7},
      "Instagram Likes Indonesia": {},
      "Instagram Followers [Targeted]": { label : " Instagram Followers Targeted Negara" },
      "Instagram Followers [Guaranteed]": { label : " Instagram Followers Garansi Global" },
    },
  },
  tiktok: {
    label: "TikTok",
    emoji: "",
    targetHint:
      "• TikTok: `@username` atau link video `https://www.tiktok.com/@user/video/xxxx`",
    categories: {
      //Contoh: label tampil + featured + limit
      // "TikTok Follower": { label: "👥 Followers TikTok", featured: [12345], limit: 6 },
      "TikTok Follower": {featured:[86912, 86115, 69908 ], limit: 8},
      "TikTok Likes": {},
      "TikTok Views": {},
      "TikTok Share": {},
      "TikTok Comment": {},
      "TikTok Story": {},
      "Tiktok Indonesia": {},
    },
  },
  youtube: {
    label: "YouTube",
    emoji: "",
    targetHint:
      "• YouTube: link video `https://youtu.be/xxxx` atau `https://www.youtube.com/watch?v=xxxx`",
    categories: {
      "Youtube Views": {},
      "Youtube Subscribers Natural": {},
      "Youtube Likes / Dislike": {},
      "Youtube Comment": {},
      "Youtube Shares": {},
      "Youtube Short Views": {},
      "Youtube Indonesia": {},
    },
  },
  telegram: {
    label: "Telegram",
    emoji: "",
    targetHint: "• Telegram: link `https://t.me/channel` atau post link `https://t.me/channel/xxxx`",
    categories: {
      "Telegram - Members [Premium Accounts]": {},
      "Telegram - Reaction [ Premium Accounts ]": {},
      "Telegram - Views [ Premium Accounts ]": {},
      "Telegram PREMIUM Members": {label : "Telegram Members Standard"},
      "Telegram Post Views": {label : "Telegram Views Standard"},
      "Telegram Reaction": {label : "Telegram Reaction Standard", limit : 15},
    },
  },
};

export const DEFAULT_LIMIT = 10;

// ── Blokir layanan ────────────────────────────────────────────────────
// ID di sini TIDAK tampil di bot (untuk head `limit` maupun `featured`).
// Yang terblokir digantikan layanan berikutnya sesuai urutan asli API.
// Berlaku untuk semua kategori. Contoh: [47664, 43406]
export const BLOCKED_SERVICES: number[] = [78124, 80890, 83254, 87938, 83252, 83251, 83255 ];

// ── Alias nama layanan (hardcode) ──────────────────────────────────────
// Ganti nama tampilan layanan tertentu di bot — key = ID layanan (service).
// Contoh: 47664: "IG Followers 100K (Murah)",
// Nama yang tidak ada di sini tetap tampil apa adanya dari API.
export const SERVICE_ALIASES: Record<number, string> = {
  47664: "🇲🇨 IG Followers Indo Instant (High Drop)",
  43406 : "🇲🇨 IG Followers Indo Refill 7H",
  84862 : "🇲🇨 IG Followers Indo Aktif Instant",
  61065 : "🇲🇨 IG Followers Indo Aktif Ref 15H",
  84861 : "🇲🇨 IG Followers Indo Aktif Ref 7H Less Drop",
  39632 : "🇲🇨 IG Followers Indo Super Instant Ref 30H ",
  84860 : "🇲🇨 IG Followers Indo Instant Ref 15H Less Drop",
  84518 : "Telegram Standard Member High Drop Cheap",
  7988 : "Telegram Post Views [1 Post] [Refill: No Drop] [Speed: 500K/Day] [Start Time: Instant]",

};

export const PLATFORM_KEYS = Object.keys(PLATFORMS);

// ── Cache katalog ──────────────────────────────────────────────────────

const CATALOG_TTL_MS = 10 * 60_000; // katalog jarang berubah → 10 menit
let cache: { at: number; all: BzService[] } | null = null;

async function allServices(): Promise<BzService[]> {
  if (cache && Date.now() - cache.at < CATALOG_TTL_MS) return cache.all;
  const all = await bzServices();
  cache = { at: Date.now(), all };
  return all;
}

// ── API katalog untuk bot ──────────────────────────────────────────────

/** Daftar platform yang tampil sebagai tombol di bot. */
export function listPlatforms(): { key: string; label: string; emoji: string }[] {
  return PLATFORM_KEYS.map((key) => ({ key, label: PLATFORMS[key].label, emoji: PLATFORMS[key].emoji }));
}

/** Kategori satu platform — hanya yang punya layanan aktif (key + label tampil). */
export async function listCategories(platform: string): Promise<CategoryItem[]> {
  const cfg = PLATFORMS[platform];
  if (!cfg) return [];
  const all = await allServices();
  const tersedia = new Set(all.map((s) => s.category));
  return Object.entries(cfg.categories)
    .filter(([key]) => tersedia.has(key))
    .map(([key, c]) => ({ key, label: (c.label ?? key).trim() || key }));
}

/** Cari label tampil untuk sebuah key API (fallback = key itu sendiri). */
export function categoryLabel(platform: string, key: string): string {
  const c = PLATFORMS[platform]?.categories[key];
  return (c?.label ?? key).trim() || key;
}

/**
 * Layanan satu kategori untuk ditampilkan di bot:
 *   0. Layanan terblokir (BLOCKED_SERVICES) dibuang dulu
 *   1. `limit` teratas hasil fetch (URUTAN ASLI API — bukan urut harga)
 *   2. featured (ID pilihan admin) di PALING BAWAH, urut sesuai daftar config
 * Duplikat dibuang (featured yang sudah ada di head tidak ditampilkan dua kali).
 */
export async function listServices(platform: string, category: string): Promise<BzService[]> {
  const cfg = PLATFORMS[platform];
  const catCfg = cfg?.categories[category];
  if (!catCfg) return []; // kategori di luar daftar = tolak
  const all = await allServices();

  // Buang layanan terblokir → slotnya otomatis diisi layanan berikutnya.
  const blocked = new Set<number>(BLOCKED_SERVICES);
  const inCat = all.filter((s) => s.category === category && !blocked.has(s.service));

  const limit = catCfg.limit ?? DEFAULT_LIMIT;
  const head = inCat.slice(0, limit);
  const headIds = new Set(head.map((s) => s.service));

  const featured: BzService[] = [];
  for (const id of catCfg.featured ?? []) {
    if (blocked.has(id)) continue; // featured terblokir → tidak tampil
    const s = inCat.find((x) => x.service === id);
    if (s && !headIds.has(s.service)) featured.push(s);
  }
  return [...head, ...featured].map(withAlias);
}

/** Ganti nama dengan alias bila ID terdaftar di SERVICE_ALIASES. */
function withAlias(s: BzService): BzService {
  const alias = SERVICE_ALIASES[s.service];
  return alias ? { ...s, name: alias } : s;
}

/** Detail satu layanan by ID — dengan validasi platform/kategori (cari di SELURUH kategori). */
export async function getService(
  platform: string,
  category: string,
  serviceId: number
): Promise<BzService | null> {
  const cfg = PLATFORMS[platform];
  if (!cfg?.categories[category]) return null;
  if (BLOCKED_SERVICES.includes(serviceId)) return null; // layanan terblokir → tidak bisa dibuka
  const all = await allServices();
  const s = all.find((x) => x.category === category && x.service === serviceId);
  return s ? withAlias(s) : null;
}

// ── Harga jual = modal × (1 + margin%) ─────────────────────────────────
// Margin disimpan di settings (di-edit dari panel OTP — Tahap 5).
// Default 50% bila belum diatur.

export const MARGIN_KEY = "smm_margin_pct";
export const DEFAULT_MARGIN_PCT = 50;


export async function getMarginPct(): Promise<number> {
  try {
    const raw = await getSetting(MARGIN_KEY);
    if (raw == null || raw.trim() === "") return DEFAULT_MARGIN_PCT; // belum diatur → default
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : DEFAULT_MARGIN_PCT;
  } catch {
    return DEFAULT_MARGIN_PCT; // DB mati/error → pakai default, jangan gagalkan order
  }
}

/** Harga jual per 1.000 (modal rate buzzerpanel + margin, dibulatkan psikologis). */
export async function sellPrice(ratePer1000: number): Promise<number> {
  const margin = await getMarginPct();
  const raw = ratePer1000 * (1 + margin / 100);
  if (raw < 1_000) return Math.ceil(raw / 10) * 10;
  if (raw < 10_000) return Math.ceil(raw / 50) * 50;
  return Math.ceil(raw / 100) * 100;
}
