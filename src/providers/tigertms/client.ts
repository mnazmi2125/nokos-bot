// Klien Tiger SMS (Server 2) — https://tiger-sms.com/api
// Dispatcher satu endpoint: GET /stubs/handler_api.php?action=<name>&api_key=<key>
// Respons umumnya plain-text token (gaya sms-activate); varian V2 memakai JSON.

const BASE = "https://api.tiger-sms.com/stubs/handler_api.php";

export interface TigerError extends Error {
  code?: string;
}

/** Panggil action tiger-sms, kembalikan body mentah (plain-text atau JSON string). */
export async function tigerRaw(
  action: string,
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<string> {
  const api_key = process.env.TIGERSMS_API_KEY;
  if (!api_key) throw new Error("TIGERSMS_API_KEY belum diisi di .env");

  const url = new URL(BASE);
  url.searchParams.set("action", action);
  url.searchParams.set("api_key", api_key);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }

  const res = await fetch(url);
  const text = (await res.text()).trim();

  // Error protokol (plain-text, dikenali dari docs)
  if (res.status === 401 || text === "BAD_KEY")
    throw tigerErr("API key tiger-sms tidak valid", "BAD_KEY");
  if (text === "BAD_ACTION") throw tigerErr(`Action tidak dikenal: ${action}`, "BAD_ACTION");
  if (res.status === 429 || text === "Too Many Requests")
    throw tigerErr("Rate limit tiger-sms — coba lagi sebentar", "RATE_LIMIT");
  if (!res.ok) {
    // Error resmi berbentuk JSON: { "title": "NO_BALANCE", "details": "..." }
    let parsed: { title?: string; details?: string } | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (parsed?.title) throw tigerErr(parsed.details || parsed.title, parsed.title);
    throw tigerErr(`HTTP ${res.status}: ${text.slice(0, 200)}`, `HTTP_${res.status}`);
  }

  return text;
}

/** Panggil action yang responsnya JSON. */
export async function tigerJson<T>(
  action: string,
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<T> {
  const text = await tigerRaw(action, params);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw tigerErr(`Respons bukan JSON: ${text.slice(0, 200)}`, "BAD_JSON");
  }
}

/** Saldo akun (USD). Pakai format=json agar tidak perlu parse token plain-text. */
export async function tigerBalance(): Promise<number> {
  const data = await tigerJson<{ balance?: number | string } | string>("getBalance", {
    format: "json",
  });
  const bal =
    typeof data === "object" && data !== null ? data.balance : String(data).replace(/[^\d.-]/g, "");
  const n = Number(bal);
  if (!Number.isFinite(n)) throw tigerErr(`Saldo tidak terbaca: ${String(data)}`, "BAD_BALANCE");
  return n;
}

function tigerErr(message: string, code: string): TigerError {
  const e = new Error(message) as TigerError;
  e.code = code;
  return e;
}
