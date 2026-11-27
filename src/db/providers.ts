import { q } from "./index.js";

export interface DbProvider {
  id: number;
  code: string;
  name: string;
  enabled: number;
  sort: number;
}

// Provider QRIS yang diaktifkan di panel (tb_provider).
// Kalau query gagal (tabel belum ada / DB error) → fallback provider bawaan
// supaya deposit tetap jalan (bukan kosong).
export async function listEnabledProviders(): Promise<DbProvider[]> {
  try {
    return await q<DbProvider>(
      "SELECT id, code, name, enabled, sort FROM tb_provider WHERE enabled = 1 ORDER BY sort ASC, id ASC"
    );
  } catch {
    return [{ id: 0, code: "gopayqris", name: "GoPay Merchant QRIS", enabled: 1, sort: 0 }];
  }
}
