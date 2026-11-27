import type { PgAdapter } from "./types.js";
import { GopayQrAdapter } from "./qris/index.js";

// Registry provider pembayaran yang terpasang.
// Saat ini hanya GoPay Merchant QRIS (mayar & tripay dihapus; DOKU menyusul).
const registry: Record<string, () => PgAdapter> = {
  gopayqris: () => new GopayQrAdapter(),
};

export function getPgAdapter(): PgAdapter {
  const name = (process.env.PG_PROVIDER ?? "gopayqris").toLowerCase();
  const make = registry[name];
  if (!make) throw new Error(`PG_PROVIDER "${name}" tidak dikenal (tersedia: ${Object.keys(registry).join(", ")})`);
  return make();
}

/** Adapter untuk kode provider tertentu (dari tb_provider). null = backend belum terpasang. */
export function getPgAdapterFor(code: string): PgAdapter | null {
  const make = registry[code.toLowerCase()];
  return make ? make() : null;
}

export * from "./types.js";
