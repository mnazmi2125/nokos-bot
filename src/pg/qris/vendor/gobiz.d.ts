// Deklarasi tipe untuk gobiz.js (di-vendor dari github.com/kavionn/gobiz-payment, MIT).

/** Path file .gopay_cache.json di root proyek. */
export const CACHE_FILE: string;

export interface GopayHistoryItem {
  type: string;
  amount: { displayed_text: string };
  time: string;
  raw: Record<string, unknown> & {
    id?: string;
    transaction_status?: string;
    payment_type?: string;
    transaction_time?: string;
    gross_amount?: number;
    order_id?: string;
  };
}

declare class GoPayMerchant {
  constructor(options?: {
    token?: string | null;
    merchantId?: string | null;
    loginMethod?: "otp" | "password" | null;
    phone?: string | null;
    otpCallback?: ((phoneNumber: string) => Promise<string>) | null;
    /** false = init() tidak pernah auto-login; lempar TOKEN_EXPIRED (dipakai bot). Default true. */
    autoLogin?: boolean;
  });
  token: string | null;
  merchantId: string | null;
  init(): Promise<void>;
  /** Fase 1 — kirim request SMS OTP (tanpa mengubah sesi berjalan). */
  requestOtpLogin(): Promise<{ phone: string; pending: boolean; requestedAt: number }>;
  /** Fase 2 — verifikasi kode OTP → token baru → tulis .gopay_cache.json. */
  completeOtpLogin(code: string): Promise<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  }>;
  /** Status sesi untuk panel — tanpa memicu login otomatis. */
  sessionStatus(): Promise<{
    hasToken: boolean;
    valid: boolean;
    merchantId: string | null;
    pendingOtp: boolean;
    pendingPhone: string | null;
    pendingAgeSec: number | null;
  }>;
  getHistory(opts?: { days?: number; size?: number }): Promise<{
    status: boolean;
    message?: string;
    data?: { histories: GopayHistoryItem[] };
  }>;
}

export default GoPayMerchant;
