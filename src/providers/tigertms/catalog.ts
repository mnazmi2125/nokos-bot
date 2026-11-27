// Katalog Tiger SMS (Server 2) — bentuk data disamakan dengan smscode/catalog.ts
// agar alur order UI yang sama bisa dipakai tanpa duplikasi halaman.
//
// Perbedaan penting vs smscodegg:
// - Layanan berkode string ("tg", "go") → di-hash jadi number untuk UI.
// - Harga per (layanan, negara) berupa bucket USD dari getOffers (satu panggilan
//   untuk semua negara) — angka mentah, konversi IDR dilakukan di Tahap 6.
// - Tidak ada konsep operator → getOperators() selalu kosong.

import { tigerJson, tigerBalance } from "./client.js";
import { ttlCache } from "../../cache.js";
import { flagFromIso, iso2FromName } from "./country.js";

const MIN = 60_000;

export interface TigerService {
  id: number;
  code: string;
  name: string;
  active: boolean;
}

export interface TigerCountry {
  id: number;
  code: string;
  name: string;
  dial_code: string;
  emoji: string;
  active: boolean;
}

export interface TigerProduct {
  id: number;
  name: string;
  country_id: number;
  platform_id: number;
  catalog_product_id: number;
  operator_id: number | null;
  operator_name: string | null;
  available: number;
  /** Harga modal MENTAH dalam USD (konversi IDR di Tahap 6). */
  price: number;
  active: boolean;
}

export interface TigerOperator {
  operator_id: number | null;
  code: string;
  name: string;
  local_name: string | null;
}

/** Hash stabil (FNV-1a) — id layanan di UI = hash dari kode string tiger. */
function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

// Indeks untuk resolve balik saat order (id → data asli)
const codeById = new Map<number, string>();
const prodIndex = new Map<number, { countryId: number; serviceCode: string; price: number }>();

const svcCache = ttlCache<TigerService[]>(10 * MIN);
const countryCache = ttlCache<TigerCountry[]>(10 * MIN);

interface TigerSvcRaw {
  code: string;
  name: string;
}

export async function getServices(): Promise<TigerService[]> {
  return svcCache("svc", async () => {
    const raw = await tigerJson<{ services?: TigerSvcRaw[] } | TigerSvcRaw[]>("getServicesList", {
      lang: "en",
    });
    const list = Array.isArray(raw) ? raw : (raw.services ?? []);
    codeById.clear();
    return list.map((s) => {
      const id = hashId(s.code);
      codeById.set(id, s.code);
      return { id, code: s.code, name: s.name, active: true };
    });
  });
}

/** Kode tiger dari id layanan (untuk routing order). */
export function serviceCodeOf(platformId: number): string | null {
  return codeById.get(platformId) ?? null;
}

interface TigerCountryRaw {
  id: number;
  rus: string;
  eng: string;
  chn: string;
  visible?: number;
  retry?: number;
}

export async function getCountries(): Promise<TigerCountry[]> {
  return countryCache("ctr", async () => {
    const raw = await tigerJson<TigerCountryRaw[] | { countries?: TigerCountryRaw[] }>(
      "getCountries"
    );
    const list = Array.isArray(raw) ? raw : (raw.countries ?? []);
    return list.map((c) => ({
      id: c.id,
      code: String(c.id),
      name: c.eng,
      dial_code: "",
      emoji: flagFromIso(iso2FromName(c.eng)),
      active: c.visible !== 0,
    }));
  });
}

interface OfferBucket {
  price: number;
  cum: number; // kumulatif: jumlah nomor dengan harga <= price
}

/**
 * Semua harga untuk satu layanan (semua negara) dari getOffers — satu panggilan.
 * Bucket kumulatif diubah jadi jumlah per-bucket (selisih dengan sebelumnya).
 */
export async function getProducts(platformId: number): Promise<TigerProduct[]> {
  const services = await getServices();
  const svc = services.find((s) => s.id === platformId);
  if (!svc) throw new Error("Layanan tiger-sms tidak dikenal");

  const offers = await tigerJson<Record<string, any>>("getOffers", { services: svc.code });
  const root: Record<string, any> = offers?.data ?? offers ?? {};
  // Bentuk respons: data[service][country] = { prices, counts, map }
  const byCountry: Record<string, any> =
    root[svc.code] && typeof root[svc.code] === "object" ? root[svc.code] : root;
  const out: TigerProduct[] = [];

  for (const [countryId, entryRaw] of Object.entries(byCountry)) {
    if (!entryRaw || typeof entryRaw !== "object") continue;
    const map: Record<string, number> | undefined = entryRaw.map;
    if (!map) continue;

    const buckets: OfferBucket[] = Object.entries(map)
      .map(([k, v]) => ({ price: Number(k), cum: Number(v) }))
      .filter((b) => Number.isFinite(b.price) && Number.isFinite(b.cum))
      .sort((a, b) => a.price - b.price);

    let prev = 0;
    for (const b of buckets) {
      const avail = b.cum - prev;
      prev = b.cum;
      if (avail <= 0) continue;
      const id = hashId(`${svc.code}:${countryId}:${b.price}`);
      prodIndex.set(id, { countryId: Number(countryId), serviceCode: svc.code, price: b.price });
      out.push({
        id,
        name: `${svc.name} · $${b.price}`,
        country_id: Number(countryId),
        platform_id: platformId,
        catalog_product_id: id,
        operator_id: null,
        operator_name: null,
        available: avail,
        price: b.price,
        active: true,
      });
    }
  }
  return out;
}

/** Resolve data order dari id produk yang dipilih user. */
export function resolveProduct(
  id: number
): { countryId: number; serviceCode: string; price: number } | null {
  return prodIndex.get(id) ?? null;
}

export function filterProducts(
  products: TigerProduct[],
  countryId: number,
  _operatorId?: number | null
): TigerProduct[] {
  return products.filter((p) => p.country_id === countryId);
}

/** tiger-sms tidak punya konsep operator selain provider internal. */
export function getOperators(_countryId: number, _platformId: number): Promise<TigerOperator[]> {
  return Promise.resolve([]);
}

export async function getProviderBalance(): Promise<{ currency: string; balance: number }> {
  return { currency: "USD", balance: await tigerBalance() };
}
